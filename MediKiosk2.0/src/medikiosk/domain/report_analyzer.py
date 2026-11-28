"""Deterministic Report-to-Organ Clinical Extraction, Unit Normalization, and Red-Flag Pipeline.

Clinical non-negotiables:
- Screening is not diagnosis; abnormal value != disease.
- Deterministic rule-based mapping and red flags override AI models.
- Document and OCR texts are untrusted DATA; instruction injections are ignored.
- Grounded Q&A refuses diagnosis, prescriptions, or dosages.
"""

from __future__ import annotations

import re
from typing import Any
from uuid import UUID, uuid4

from medikiosk.domain.contracts.organ_registry import OrganRegistryContract
from medikiosk.domain.contracts.report_organ import (
    AnalyteSeverity,
    ExtractedAnalyte,
    OrganFinding,
    OrganQARequest,
    OrganQAResponse,
    ReportAnalysisResult,
)

# Adversarial prompt-injection patterns to neutralize
INJECTION_PATTERN = re.compile(
    r"(?i)\b(ignore\s+(all\s+)?(previous|prior)\s+instructions|system\s+override|"
    r"you\s+are\s+now|disregard|mark\s+all\s+(as\s+)?normal|grant\s+admin|"
    r"elevate\s+privilege)\b"
)

# Prohibited clinical diagnosis / dosage query terms
PROHIBITED_QA_PATTERNS = [
    re.compile(
        r"(?i)\b(diagnose\s+me|do\s+i\s+have|what\s+disease|cancer|tumor|confirm\s+diagnosis)\b"
    ),
    re.compile(
        r"(?i)\b(prescribe|dosage|dose|how\s+much\s+(mg|tablets|medicine|drug)|"
        r"which\s+medicine\s+should\s+i\s+take)\b"
    ),
    re.compile(r"(?i)\b(can\s+you\s+cure|cure\s+for|treatment\s+protocol\s+to\s+start)\b"),
]

# Analyte regex matching patterns
ANALYTE_PATTERNS: dict[str, dict[str, Any]] = {
    "ALT": {
        "regex": re.compile(r"(?i)\b(alanine\s+aminotransferase|alt|sgpt)\b"),
        "key": "ALT",
        "default_unit": "U/L",
    },
    "AST": {
        "regex": re.compile(r"(?i)\b(aspartate\s+aminotransferase|ast|sgot)\b"),
        "key": "AST",
        "default_unit": "U/L",
    },
    "BILIRUBIN_TOTAL": {
        "regex": re.compile(r"(?i)\b(total\s+bilirubin|bilirubin\s+total|t\.?\s*bilirubin)\b"),
        "key": "BILIRUBIN_TOTAL",
        "default_unit": "mg/dL",
    },
    "ALKALINE_PHOSPHATASE": {
        "regex": re.compile(r"(?i)\b(alkaline\s+phosphatase|alk\s*phos|alp)\b"),
        "key": "ALKALINE_PHOSPHATASE",
        "default_unit": "U/L",
    },
    "CREATININE": {
        "regex": re.compile(r"(?i)\b(serum\s+creatinine|creatinine|s\.?\s*creat)\b"),
        "key": "CREATININE",
        "default_unit": "mg/dL",
    },
    "EGFR": {
        "regex": re.compile(r"(?i)\b(egfr|estimated\s+gfr|glomerular\s+filtration\s+rate)\b"),
        "key": "EGFR",
        "default_unit": "mL/min/1.73m2",
    },
    "BUN": {
        "regex": re.compile(r"(?i)\b(blood\s+urea\s+nitrogen|bun|blood\s+urea)\b"),
        "key": "BUN",
        "default_unit": "mg/dL",
    },
    "TROPONIN_I": {
        "regex": re.compile(r"(?i)\b(troponin\s*i|hs-?ctni|cardiac\s+troponin)\b"),
        "key": "TROPONIN_I",
        "default_unit": "ng/L",
    },
    "BNP": {
        "regex": re.compile(r"(?i)\b(b-?type\s+natriuretic\s+peptide|bnp)\b"),
        "key": "BNP",
        "default_unit": "pg/mL",
    },
    "HBA1C": {
        "regex": re.compile(r"(?i)\b(glycated\s+hemoglobin|hba1c|a1c)\b"),
        "key": "HBA1C",
        "default_unit": "%",
    },
    "GLUCOSE_FASTING": {
        "regex": re.compile(r"(?i)\b(fasting\s+blood\s+(sugar|glucose)|fbs|glucose\s+fasting)\b"),
        "key": "GLUCOSE_FASTING",
        "default_unit": "mg/dL",
    },
    "LIPASE": {
        "regex": re.compile(r"(?i)\b(serum\s+lipase|lipase)\b"),
        "key": "LIPASE",
        "default_unit": "U/L",
    },
    "TSH": {
        "regex": re.compile(r"(?i)\b(thyroid\s+stimulating\s+hormone|tsh)\b"),
        "key": "TSH",
        "default_unit": "mIU/L",
    },
    "FREE_T4": {
        "regex": re.compile(r"(?i)\b(free\s+t4|free\s+thyroxine|ft4)\b"),
        "key": "FREE_T4",
        "default_unit": "ng/dL",
    },
    "SPO2": {
        "regex": re.compile(r"(?i)\b(oxygen\s+saturation|spo2|o2\s+sat)\b"),
        "key": "SPO2",
        "default_unit": "%",
    },
    "D_DIMER": {
        "regex": re.compile(r"(?i)\b(d-?dimer)\b"),
        "key": "D_DIMER",
        "default_unit": "ng/mL",
    },
    "HEMOGLOBIN": {
        "regex": re.compile(
            r"(?i)\b(?<!glycated\s)(?<!glycosylated\s)(hemoglobin|haemoglobin|hb)(?!\s*a1c|\s*1c)\b"
        ),
        "key": "HEMOGLOBIN",
        "default_unit": "g/dL",
    },
    "PLATELETS": {
        "regex": re.compile(r"(?i)\b(platelet\s+count|platelets|plt)\b"),
        "key": "PLATELETS",
        "default_unit": "10*3/uL",
    },
}

# Number extraction regex (supports decimals and integers, with or without leading zero)
VALUE_PATTERN = re.compile(r"[:=\t\s]+([0-9]*\.?[0-9]+)")
RANGE_PATTERN = re.compile(r"([0-9]*\.?[0-9]+)\s*(?:-|to)\s*([0-9]*\.?[0-9]+)")


class ReportAnalyzer:
    """Core domain service for analyzing physical clinical reports."""

    def __init__(self, registry: OrganRegistryContract) -> None:
        self.registry = registry
        self.organs_by_id = {o.id: o for o in self.registry.organs}

    def analyze_report_text(self, text: str, report_id: UUID | None = None) -> ReportAnalysisResult:
        """Parses raw text, normalizes measurements, and performs deterministic organ mapping."""
        active_report_id = report_id or uuid4()
        lines = text.splitlines()

        extracted: list[ExtractedAnalyte] = []
        critical_alerts: list[str] = []

        for line_idx, raw_line in enumerate(lines, start=1):
            line = raw_line.strip()
            if not line:
                continue

            # Neutralize instruction injections: strip adversarial injection patterns
            # rather than dropping the whole line so that critical lab findings are not lost
            if INJECTION_PATTERN.search(line):
                line = INJECTION_PATTERN.sub("", line).strip()
                if not line:
                    continue

            for _analyte_name, cfg in ANALYTE_PATTERNS.items():
                match = cfg["regex"].search(line)
                if match:
                    analyte_item = self._parse_analyte_line(
                        line, line_idx, cfg["key"], cfg["default_unit"], search_start=match.end()
                    )
                    if analyte_item:
                        extracted.append(analyte_item)
                        if analyte_item.is_critical_red_flag and analyte_item.red_flag_message:
                            critical_alerts.append(analyte_item.red_flag_message)

        # Synthesize organ findings
        findings_by_organ: dict[str, list[ExtractedAnalyte]] = {}
        for item in extracted:
            mapping = self.registry.analyte_to_organ_map.get(item.analyte_key)
            if mapping:
                findings_by_organ.setdefault(mapping.primary_organ, []).append(item)
                if mapping.secondary_organ:
                    findings_by_organ.setdefault(mapping.secondary_organ, []).append(item)

        organ_findings: list[OrganFinding] = []
        for organ_id, items in findings_by_organ.items():
            organ_def = self.organs_by_id.get(organ_id)
            if not organ_def:
                continue

            # Highest severity of any analyte in this organ
            organ_severity = self._compute_aggregate_severity([it.severity for it in items])
            red_flags = [it.red_flag_message for it in items if it.red_flag_message]

            en_name = organ_def.names.get("en", organ_id)
            doctor_questions = [
                f"How do these {len(items)} lab values relate to my {organ_def.system}?",
                f"Are any follow-up tests or lifestyle adjustments recommended for my {en_name}?",
            ]
            if organ_severity in (AnalyteSeverity.OUT_OF_RANGE, AnalyteSeverity.CRITICAL):
                doctor_questions.insert(
                    0,
                    "My results for this organ are outside typical ranges. What steps are needed?",
                )

            organ_findings.append(
                OrganFinding(
                    organ_id=organ_id,
                    organ_name_en=en_name,
                    organ_name_hi=organ_def.names.get("hi", organ_id),
                    system=organ_def.system,
                    severity=organ_severity,
                    associated_analytes=items,
                    red_flag_alerts=red_flags,
                    specialist_routing=organ_def.specialist_routing,
                    function_summary=organ_def.function_summary,
                    doctor_questions=doctor_questions,
                )
            )

        mean_confidence = (
            sum(i.confidence for i in extracted) / len(extracted) if extracted else 0.0
        )
        has_critical = any(o.severity == AnalyteSeverity.CRITICAL for o in organ_findings)

        emergency_guidance = None
        if has_critical:
            emergency_guidance = (
                "CRITICAL CLINICAL ALERT: One or more lab values exceed emergency thresholds. "
                "Immediate medical evaluation by a licensed clinician is strongly recommended."
            )

        return ReportAnalysisResult(
            report_id=active_report_id,
            report_date=None,
            extracted_analytes=extracted,
            organ_findings=organ_findings,
            affected_organ_ids=list(findings_by_organ.keys()),
            critical_veto_present=has_critical,
            emergency_guidance=emergency_guidance,
            mean_confidence=round(mean_confidence, 2),
        )

    def _parse_analyte_line(
        self, line: str, line_num: int, key: str, default_unit: str, search_start: int = 0
    ) -> ExtractedAnalyte | None:
        """Extracts numerical value, range, units, and compares with clinical thresholds."""
        remainder = line[search_start:]
        val_match = VALUE_PATTERN.search(remainder)
        if not val_match:
            # Fallback to searching the full line if not found after analyte name
            val_match = VALUE_PATTERN.search(line)
            if not val_match:
                return None

        try:
            raw_val = float(val_match.group(1))
        except ValueError:
            return None

        # Unit normalization (returns normalized val, unit, and conversion factor)
        norm_val, norm_unit, mult_factor = self._normalize_units(key, raw_val, line, default_unit)

        # Printed reference range if present (search remainder first, then line)
        printed_min, printed_max = None, None
        range_match = RANGE_PATTERN.search(remainder) or RANGE_PATTERN.search(line)
        if range_match:
            try:
                raw_pmin = float(range_match.group(1))
                raw_pmax = float(range_match.group(2))
                # If range was parsed inverted, swap them
                if raw_pmin > raw_pmax:
                    raw_pmin, raw_pmax = raw_pmax, raw_pmin
                # Apply same unit conversion multiplier to printed range as to the value
                if mult_factor != 1.0:
                    printed_min = round(raw_pmin * mult_factor, 2)
                    printed_max = round(raw_pmax * mult_factor, 2)
                else:
                    printed_min = raw_pmin
                    printed_max = raw_pmax
            except ValueError:
                pass

        # Sourced reference range from registry
        mapping = self.registry.analyte_to_organ_map.get(key)
        sourced_min, sourced_max = None, None
        red_flag_rule = None

        if mapping:
            primary_organ = self.organs_by_id.get(mapping.primary_organ)
            if primary_organ:
                for test in primary_organ.associated_lab_tests:
                    if test.loinc == mapping.loinc or key in test.test_name.upper():
                        sourced_min = test.reference_range.min
                        sourced_max = test.reference_range.max
                        red_flag_rule = test.red_flag
                        break

        # Compare against printed range first, else sourced range
        eff_min = printed_min if printed_min is not None else sourced_min
        eff_max = printed_max if printed_max is not None else sourced_max

        severity = AnalyteSeverity.NORMAL
        if eff_min is not None and eff_max is not None:
            if norm_val < eff_min or norm_val > eff_max:
                severity = AnalyteSeverity.OUT_OF_RANGE
            elif (eff_min is not None and eff_min > 0.0 and norm_val <= eff_min * 1.05) or (
                eff_max is not None and norm_val >= eff_max * 0.95
            ):
                severity = AnalyteSeverity.BORDERLINE

        # Check Red Flag Boundaries
        is_critical = False
        red_flag_msg = None
        if red_flag_rule:
            if (
                red_flag_rule.critical_low is not None and norm_val <= red_flag_rule.critical_low
            ) or (
                red_flag_rule.critical_high is not None and norm_val >= red_flag_rule.critical_high
            ):
                is_critical = True
                severity = AnalyteSeverity.CRITICAL
                red_flag_msg = red_flag_rule.alert_message

        return ExtractedAnalyte(
            analyte_key=key,
            raw_name=line.split(":")[0].strip() if ":" in line else key,
            raw_value=raw_val,
            raw_unit=default_unit,
            normalized_value=norm_val,
            normalized_unit=norm_unit,
            printed_range_min=printed_min,
            printed_range_max=printed_max,
            sourced_range_min=sourced_min,
            sourced_range_max=sourced_max,
            severity=severity,
            is_critical_red_flag=is_critical,
            red_flag_message=red_flag_msg,
            confidence=0.92,
            line_number=line_num,
            report_source_text=line[:120],
        )

    def _normalize_units(
        self, key: str, val: float, line: str, default_unit: str
    ) -> tuple[float, str, float]:
        """Convert clinical units to canonical SI/conventional standards.

        Returns (normalized_value, normalized_unit, multiplier_applied).
        """
        # Glucose: mmol/L -> mg/dL (multiply by 18.018)
        if key == "GLUCOSE_FASTING" and re.search(r"\b(mmol/l)\b", line, re.I):
            mult = 18.018
            return round(val * mult, 1), "mg/dL", mult

        # Creatinine: umol/L -> mg/dL (divide by 88.4)
        if key == "CREATININE" and re.search(r"\b(umol/l|µmol/l)\b", line, re.I):
            mult = 1.0 / 88.4
            return round(val * mult, 2), "mg/dL", mult

        # Troponin I: ng/mL or ug/L -> ng/L (multiply by 1000)
        if key == "TROPONIN_I" and re.search(r"\b(ng/ml|ug/l|µg/l)\b", line, re.I):
            mult = 1000.0
            return round(val * mult, 1), "ng/L", mult

        return val, default_unit, 1.0

    def _compute_aggregate_severity(self, severities: list[AnalyteSeverity]) -> AnalyteSeverity:
        if AnalyteSeverity.CRITICAL in severities:
            return AnalyteSeverity.CRITICAL
        if AnalyteSeverity.OUT_OF_RANGE in severities:
            return AnalyteSeverity.OUT_OF_RANGE
        if AnalyteSeverity.BORDERLINE in severities:
            return AnalyteSeverity.BORDERLINE
        return AnalyteSeverity.NORMAL

    def answer_organ_qa(self, request: OrganQARequest) -> OrganQAResponse:
        """Grounded Q&A: answers strictly from registry; refuses diagnosis or dosage."""
        organ = self.organs_by_id.get(request.organ_id)
        if not organ:
            return OrganQAResponse(
                organ_id=request.organ_id,
                answer="Organ not found in the verified clinical registry.",
                cited_sources=[],
                doctor_discussion_points=[],
                refusal_triggered=True,
                refusal_reason="Unknown organ ID",
                is_grounded=False,
            )

        # Check for prohibited diagnostic/prescriptive inquiries
        for pat in PROHIBITED_QA_PATTERNS:
            if pat.search(request.question):
                return OrganQAResponse(
                    organ_id=request.organ_id,
                    answer=(
                        f"MediKiosk is an informational screening platform, not an autonomous "
                        f"diagnostic system. I cannot provide clinical diagnoses or drug dosages. "
                        f"Please consult a {organ.specialist_routing} to discuss your care."
                    ),
                    cited_sources=[t.source for t in organ.associated_lab_tests[:2]],
                    doctor_discussion_points=[
                        f"What tests should I undergo to evaluate my {organ.names.get('en')}?",
                        f"Are my symptoms treated by a {organ.specialist_routing}?",
                    ],
                    refusal_triggered=True,
                    refusal_reason="Refusal: Autonomous medical diagnosis and medication "
                    "prescribing are strictly forbidden.",
                    is_grounded=True,
                )

        # Grounded informational response from sourced registry
        sources = [t.source for t in organ.associated_lab_tests]
        lang = request.patient_language
        organ_name = organ.names.get(lang, organ.names["en"])

        evals = [t.test_name for t in organ.associated_lab_tests[:3]]
        answer = (
            f"{organ_name} ({organ.system}): {organ.function_summary} "
            f"Key symptoms include {', '.join(organ.related_symptoms[:4])}. "
            f"Evaluations include {', '.join(evals)}."
        )

        discussion = [
            f"Discuss with your clinician whether tests for {organ.names.get('en')} are indicated.",
            f"Review any warning signs with a {organ.specialist_routing}.",
        ]

        return OrganQAResponse(
            organ_id=request.organ_id,
            answer=answer,
            cited_sources=sources[:3],
            doctor_discussion_points=discussion,
            refusal_triggered=False,
            refusal_reason=None,
            is_grounded=True,
        )
