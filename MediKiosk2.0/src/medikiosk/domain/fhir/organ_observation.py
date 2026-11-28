"""FHIR R4 Observation mapping for clinical laboratory analytes and organ findings.

Conforms to HL7 FHIR R4 Observation Specification with:
- Standard LOINC concept coding
- UCUM normalized unit representations
- HL7 v3 ObservationInterpretation codes
- SNOMED-CT bodySite anatomical structure coding
- Strict domain purity: deterministic, zero filesystem/network/database dependencies.
"""

from __future__ import annotations

import hashlib
from typing import Any

from medikiosk.domain.contracts.report_organ import AnalyteSeverity, ExtractedAnalyte

LOINC_CODE_SYSTEM = "http://loinc.org"
UCUM_SYSTEM = "http://unitsofmeasure.org"
HL7_OBS_CATEGORY_SYSTEM = "http://terminology.hl7.org/CodeSystem/observation-category"
HL7_INTERPRETATION_SYSTEM = "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation"
SNOMED_SYSTEM = "http://snomed.info/sct"

# Authoritative analyte metadata linking LOINC, UCUM, and SNOMED organ structures
ANALYTE_FHIR_METADATA: dict[str, dict[str, str]] = {
    "ALT": {
        "loinc_code": "1742-6",
        "display": "Alanine aminotransferase [Enzymatic activity/volume] in Serum or Plasma",
        "snomed_site_code": "10200004",
        "snomed_site_display": "Liver structure",
        "target_organ": "liver",
    },
    "AST": {
        "loinc_code": "1920-8",
        "display": "Aspartate aminotransferase [Enzymatic activity/volume] in Serum or Plasma",
        "snomed_site_code": "10200004",
        "snomed_site_display": "Liver structure",
        "target_organ": "liver",
    },
    "BILIRUBIN_TOTAL": {
        "loinc_code": "1975-2",
        "display": "Bilirubin.total [Mass/volume] in Serum or Plasma",
        "snomed_site_code": "10200004",
        "snomed_site_display": "Liver structure",
        "target_organ": "liver",
    },
    "ALKALINE_PHOSPHATASE": {
        "loinc_code": "6768-6",
        "display": "Alkaline phosphatase [Enzymatic activity/volume] in Serum or Plasma",
        "snomed_site_code": "10200004",
        "snomed_site_display": "Liver structure",
        "target_organ": "liver",
    },
    "CREATININE": {
        "loinc_code": "2160-0",
        "display": "Creatinine [Mass/volume] in Serum or Plasma",
        "snomed_site_code": "64033007",
        "snomed_site_display": "Kidney structure",
        "target_organ": "kidneys",
    },
    "EGFR": {
        "loinc_code": "98979-8",
        "display": "Glomerular filtration rate/1.73 sq M.predicted",
        "snomed_site_code": "64033007",
        "snomed_site_display": "Kidney structure",
        "target_organ": "kidneys",
    },
    "BUN": {
        "loinc_code": "3094-0",
        "display": "Urea nitrogen [Mass/volume] in Serum or Plasma",
        "snomed_site_code": "64033007",
        "snomed_site_display": "Kidney structure",
        "target_organ": "kidneys",
    },
    "TROPONIN_I": {
        "loinc_code": "89579-7",
        "display": "Troponin I.cardiac [Mass/volume] in Serum or Plasma by High sensitivity method",
        "snomed_site_code": "80891009",
        "snomed_site_display": "Heart structure",
        "target_organ": "heart",
    },
    "BNP": {
        "loinc_code": "42637-9",
        "display": "Natriuretic peptide.B prohormone N-Terminal [Mass/volume] in Serum or Plasma",
        "snomed_site_code": "80891009",
        "snomed_site_display": "Heart structure",
        "target_organ": "heart",
    },
    "HBA1C": {
        "loinc_code": "4548-4",
        "display": "Hemoglobin A1c/Hemoglobin.total in Blood",
        "snomed_site_code": "15776009",
        "snomed_site_display": "Pancreas structure",
        "target_organ": "pancreas",
    },
    "GLUCOSE_FASTING": {
        "loinc_code": "1558-6",
        "display": "Fasting glucose [Mass/volume] in Serum or Plasma",
        "snomed_site_code": "15776009",
        "snomed_site_display": "Pancreas structure",
        "target_organ": "pancreas",
    },
    "LIPASE": {
        "loinc_code": "25428-4",
        "display": "Lipase [Enzymatic activity/volume] in Serum or Plasma",
        "snomed_site_code": "15776009",
        "snomed_site_display": "Pancreas structure",
        "target_organ": "pancreas",
    },
    "TSH": {
        "loinc_code": "3016-3",
        "display": "Thyrotropin [Units/volume] in Serum or Plasma",
        "snomed_site_code": "69748006",
        "snomed_site_display": "Thyroid structure",
        "target_organ": "thyroid",
    },
    "FREE_T4": {
        "loinc_code": "3024-7",
        "display": "Thyroxine (T4) free [Mass/volume] in Serum or Plasma",
        "snomed_site_code": "69748006",
        "snomed_site_display": "Thyroid structure",
        "target_organ": "thyroid",
    },
    "SPO2": {
        "loinc_code": "59408-5",
        "display": "Oxygen saturation in Arterial blood by Pulse oximetry",
        "snomed_site_code": "39607008",
        "snomed_site_display": "Lung structure",
        "target_organ": "lungs",
    },
    "D_DIMER": {
        "loinc_code": "48065-7",
        "display": "Fibrin D-dimer FEU [Mass/volume] in Platelet poor plasma",
        "snomed_site_code": "39607008",
        "snomed_site_display": "Lung structure",
        "target_organ": "lungs",
    },
    "HEMOGLOBIN": {
        "loinc_code": "718-7",
        "display": "Hemoglobin [Mass/volume] in Blood",
        "snomed_site_code": "78961009",
        "snomed_site_display": "Splenic structure",
        "target_organ": "spleen",
    },
    "PLATELETS": {
        "loinc_code": "777-3",
        "display": "Platelets [#/volume] in Blood by Automated count",
        "snomed_site_code": "78961009",
        "snomed_site_display": "Splenic structure",
        "target_organ": "spleen",
    },
}


def build_fhir_observation(
    analyte: ExtractedAnalyte,
    session_id: str | None = None,
    observation_id: str | None = None,
) -> dict[str, Any]:
    """Transforms an ExtractedAnalyte into a valid HL7 FHIR R4 Observation dictionary."""
    meta = ANALYTE_FHIR_METADATA.get(
        analyte.analyte_key,
        {
            "loinc_code": "UNKNOWN",
            "display": analyte.raw_name,
            "snomed_site_code": "38266002",
            "snomed_site_display": "Entire body as a whole",
            "target_organ": "general",
        },
    )

    raw_hash = hashlib.sha256(analyte.raw_name.encode("utf-8")).hexdigest()[:8]
    obs_id = observation_id or f"obs-{analyte.analyte_key.lower()}-{raw_hash}"

    eff_min = (
        analyte.printed_range_min
        if analyte.printed_range_min is not None
        else analyte.sourced_range_min
    )
    is_low = eff_min is not None and analyte.normalized_value < eff_min

    # Interpretation mapping
    interp_code = "N"
    interp_display = "Normal"
    if analyte.severity == AnalyteSeverity.CRITICAL:
        if analyte.is_critical_red_flag:
            interp_code = "LL" if is_low else "HH"
            interp_display = "Critical Low" if is_low else "Critical High"
        else:
            interp_code = "AA"
            interp_display = "Critical abnormal"
    elif analyte.severity == AnalyteSeverity.OUT_OF_RANGE:
        interp_code = "L" if is_low else "H"
        interp_display = "Low" if is_low else "High"
    elif analyte.severity == AnalyteSeverity.BORDERLINE:
        interp_code = "A"
        interp_display = "Abnormal"

    observation: dict[str, Any] = {
        "resourceType": "Observation",
        "id": obs_id,
        "status": "final",
        "category": [
            {
                "coding": [
                    {
                        "system": HL7_OBS_CATEGORY_SYSTEM,
                        "code": "laboratory",
                        "display": "Laboratory",
                    }
                ]
            }
        ],
        "code": {
            "coding": [
                {
                    "system": LOINC_CODE_SYSTEM,
                    "code": meta["loinc_code"],
                    "display": meta["display"],
                }
            ],
            "text": analyte.raw_name,
        },
        "valueQuantity": {
            "value": analyte.normalized_value,
            "unit": analyte.normalized_unit,
            "system": UCUM_SYSTEM,
            "code": analyte.normalized_unit,
        },
        "interpretation": [
            {
                "coding": [
                    {
                        "system": HL7_INTERPRETATION_SYSTEM,
                        "code": interp_code,
                        "display": interp_display,
                    }
                ]
            }
        ],
        "bodySite": {
            "coding": [
                {
                    "system": SNOMED_SYSTEM,
                    "code": meta["snomed_site_code"],
                    "display": meta["snomed_site_display"],
                }
            ],
            "text": meta["target_organ"].capitalize(),
        },
    }

    if session_id:
        observation["subject"] = {"reference": f"urn:uuid:{session_id}"}

    # Reference range attached if present
    min_range = (
        analyte.printed_range_min
        if analyte.printed_range_min is not None
        else analyte.sourced_range_min
    )
    max_range = (
        analyte.printed_range_max
        if analyte.printed_range_max is not None
        else analyte.sourced_range_max
    )
    if min_range is not None or max_range is not None:
        ref_range: dict[str, Any] = {}
        if min_range is not None:
            ref_range["low"] = {
                "value": min_range,
                "unit": analyte.normalized_unit,
                "system": UCUM_SYSTEM,
            }
        if max_range is not None:
            ref_range["high"] = {
                "value": max_range,
                "unit": analyte.normalized_unit,
                "system": UCUM_SYSTEM,
            }
        observation["referenceRange"] = [ref_range]

    return observation


def build_fhir_organ_observation_bundle(
    analytes: list[ExtractedAnalyte],
    session_id: str,
    bundle_id: str,
) -> dict[str, Any]:
    """Packages a list of extracted analytes into a FHIR R4 Bundle resource."""
    entries = []
    for idx, analyte in enumerate(analytes):
        obs = build_fhir_observation(
            analyte=analyte,
            session_id=session_id,
            observation_id=f"obs-{bundle_id[:8]}-{idx}",
        )
        entries.append(
            {
                "fullUrl": f"urn:uuid:{obs['id']}",
                "resource": obs,
            }
        )

    return {
        "resourceType": "Bundle",
        "id": bundle_id,
        "type": "collection",
        "total": len(entries),
        "entry": entries,
    }
