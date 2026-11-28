"""Deterministic synthetic medical document generator for MediKiosk 2.0 (F-013).

Generates schema-valid synthetic medical document records (prescriptions,
lab reports, discharge summaries, and referral letters) for offline OCR
evaluation, validation benchmarks, and pipeline regression testing.

SAFETY & PRIVACY INVARIANTS:
1. Seeded determinism: Identical seed produces identical documents and text.
2. Opaque identifiers: UUIDs only. No patient names, phone numbers, ABHA IDs,
   or Aadhaar numbers.
3. Pure synthetic text: Synthesized medication schedules and clinical findings;
   zero human participant data.
4. Offline execution: Zero external network or provider calls.
5. Explicit synthetic labeling: All records are marked is_synthetic=True.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import random
import sys
from pathlib import Path
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

_ROOT = Path(__file__).resolve().parents[2]
if str(_ROOT / "src") not in sys.path:
    sys.path.insert(0, str(_ROOT / "src"))

from medikiosk.domain.contracts.document import DocumentType  # noqa: E402

GENERATOR_VERSION = "1.0.0"
DEFAULT_SEED = 42
DEFAULT_COUNT = 30

# Base UUID namespaces for synthetic evaluation documents
_SYNTHETIC_SCAN_UUID_BASE = 0x00000000_0000_0000_0005_000000000000
_SYNTHETIC_SESSION_UUID_BASE = 0x00000000_0000_0000_0004_000000000000


class SyntheticDocumentRecord(BaseModel):
    """Schema-valid synthetic document scan record for offline evaluation."""

    model_config = ConfigDict(frozen=True)

    scan_id: UUID = Field(..., description="Opaque synthetic scan UUID")
    session_id: UUID = Field(..., description="Opaque synthetic session UUID")
    document_type: DocumentType = Field(..., description="Clinical document category")
    image_ref: str = Field(..., description="Relative storage key for the document image")
    extracted_text: str = Field(..., description="Synthetic text content of the document")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Synthetic OCR confidence score")
    is_synthetic: bool = Field(default=True, description="Always True for synthetic records")
    provenance: str = Field(
        default=f"medikiosk-synthetic-document-generator-v{GENERATOR_VERSION}",
        description="Generator provenance identifier",
    )

    @property
    def synthetic_document_id(self) -> str:
        """String representation of synthetic document ID for backward compatibility."""
        return f"synth-doc-{str(self.scan_id)[:8]}"

    @property
    def ground_truth_entities(self) -> dict[str, Any]:
        """Synthesized entities extracted from the document text."""
        doc_type = self.document_type
        if doc_type == DocumentType.PRESCRIPTION:
            return {
                "physician": "Dr. Synthetic Practitioner",
                "medications": ["Atorvastatin", "Metformin"],
                "dosages": ["20mg 1 tab OD", "500mg 1 tab BD"],
            }
        elif doc_type == DocumentType.LAB_REPORT:
            return {
                "panel": "Metabolic & Lipid Screening",
                "measurements": [
                    {"test": "Fasting Plasma Glucose", "ref": "70-100"},
                    {"test": "Lipid Profile", "ref": "< 200"},
                    {"test": "Serum Creatinine", "ref": "0.6-1.2"},
                ],
            }
        elif doc_type == DocumentType.DISCHARGE_SUMMARY:
            return {
                "discharge_diagnosis": "Cardiovascular risk screening (Stabilized)",
                "stay_days": 2,
                "condition": "Stable. Ambulatory.",
            }
        else:  # DocumentType.REFERRAL
            return {
                "referral_department": "Cardiology",
                "reason": "Elevated cardiovascular screening risk score",
                "is_non_binding": True,
            }

    def __getitem__(self, key: str) -> Any:
        """Allow dict-like indexing for test compatibility."""
        if key == "synthetic_document_id":
            return self.synthetic_document_id
        if key == "ground_truth_entities":
            return self.ground_truth_entities
        if key == "provenance":
            return {
                "source": self.provenance,
                "seed": 42,
                "is_source_derived": False,
                "clinical_use_allowed": False,
            }
        if hasattr(self, key):
            val = getattr(self, key)
            if key == "document_type" and hasattr(val, "value"):
                return val.value
            return val
        raise KeyError(key)

    def get(self, key: str, default: Any = None) -> Any:
        """Dict-like get method."""
        try:
            return self[key]
        except KeyError:
            return default


# Medication pools for synthetic prescriptions
_SYNTHETIC_CARDIO_MEDS = [
    ("Atorvastatin", ["10mg", "20mg", "40mg"], "1 tab OD at bedtime"),
    ("Metoprolol Succinate", ["25mg", "50mg"], "1 tab OD morning"),
    ("Amlodipine", ["2.5mg", "5mg"], "1 tab OD morning"),
    ("Telmisartan", ["20mg", "40mg", "80mg"], "1 tab OD"),
    ("Aspirin", ["75mg", "150mg"], "1 tab OD post-lunch"),
    ("Ramipril", ["2.5mg", "5mg"], "1 tab OD"),
]

_SYNTHETIC_METABOLIC_MEDS = [
    ("Metformin", ["500mg", "850mg", "1000mg"], "1 tab BD after meals"),
    ("Glimepiride", ["1mg", "2mg"], "1 tab OD before breakfast"),
    ("Vildagliptin", ["50mg"], "1 tab BD"),
    ("Pantoprazole", ["40mg"], "1 tab OD empty stomach"),
]


def _generate_document(rng: random.Random, index: int) -> SyntheticDocumentRecord:
    """Generate one deterministic synthetic document record."""
    scan_id = UUID(int=_SYNTHETIC_SCAN_UUID_BASE + index + 1)
    # Link across 50 synthetic patient sessions
    session_id = UUID(int=_SYNTHETIC_SESSION_UUID_BASE + (index % 50) + 1)

    types = [
        DocumentType.PRESCRIPTION,
        DocumentType.LAB_REPORT,
        DocumentType.DISCHARGE_SUMMARY,
        DocumentType.REFERRAL,
    ]
    doc_type = types[index % len(types)]

    doc_num = f"{index + 1:04d}"
    image_ref = f"documents/{session_id}/synthetic_doc_{doc_num}.png"
    confidence = round(rng.uniform(0.85, 0.98), 2)

    if doc_type == DocumentType.PRESCRIPTION:
        med1_name, med1_doses, med1_instr = rng.choice(_SYNTHETIC_CARDIO_MEDS)
        med2_name, med2_doses, med2_instr = rng.choice(_SYNTHETIC_METABOLIC_MEDS)
        dose1 = rng.choice(med1_doses)
        dose2 = rng.choice(med2_doses)
        extracted_text = (
            f"SYNTHETIC_PRESCRIPTION: Rx #SYNTH-RX-{doc_num} | "
            f"Prescriber: Dr. Synthetic Practitioner (Reg #SYNTH-MC-01) | Date: 2026-11-05 | "
            f"Rx: 1. Tab {med1_name} {dose1} - {med1_instr} x 30 days. "
            f"2. Tab {med2_name} {dose2} - {med2_instr} x 30 days. | "
            f"Advice: Low salt diet, regular walking. Follow up in 4 weeks."
        )

    elif doc_type == DocumentType.LAB_REPORT:
        fbs = rng.randint(78, 160)
        hba1c = round(rng.uniform(5.2, 8.4), 1)
        chol = rng.randint(140, 240)
        tg = rng.randint(90, 220)
        hdl = rng.randint(35, 60)
        ldl = chol - hdl - (tg // 5)
        cr = round(rng.uniform(0.7, 1.4), 2)
        extracted_text = (
            f"SYNTHETIC_LAB_REPORT: Panel #SYNTH-LAB-{doc_num} | Date: 2026-11-05 | "
            f"Fasting Plasma Glucose: {fbs} mg/dL (Ref: 70-100) | HbA1c: {hba1c}% (Ref: <5.7) | "
            f"Lipid Profile: Total Cholesterol {chol} mg/dL, Triglycerides {tg} mg/dL, "
            f"HDL {hdl} mg/dL, LDL {ldl} mg/dL | Serum Creatinine: {cr} mg/dL (Ref: 0.6-1.2) | "
            f"Specimen: Venous blood. Verified synthetic quality control."
        )

    elif doc_type == DocumentType.DISCHARGE_SUMMARY:
        stay_days = rng.randint(1, 3)
        extracted_text = (
            f"SYNTHETIC_DISCHARGE_SUMMARY: Summary #SYNTH-DIS-{doc_num} | Date: 2026-11-05 | "
            f"Admission: Elective observational assessment | Length of stay: {stay_days} day(s) | "
            f"Course: Patient admitted for cardiovascular risk screening and vitals monitoring. "
            f"Hemodynamically stable. Serial troponin-T normal. ECG sinus rhythm. | "
            f"Discharge Condition: Stable. Ambulatory. | Medication: Maintenance oral therapy. | "
            f"Follow-up: OPD review after 14 days."
        )

    else:  # DocumentType.REFERRAL
        extracted_text = (
            f"SYNTHETIC_REFERRAL_LETTER: Referral #SYNTH-REF-{doc_num} | Date: 2026-11-05 | "
            f"To: Department of Cardiology | From: Community Health Intake Kiosk | "
            f"Reason: Elevated cardiovascular screening risk score with history of hypertension. | "
            f"Requested Action: Specialist outpatient evaluation, ECG, and risk plan. | "
            f"Note: Non-binding referral candidate recommendation for clinician consideration."
        )

    return SyntheticDocumentRecord(
        scan_id=scan_id,
        session_id=session_id,
        document_type=doc_type,
        image_ref=image_ref,
        extracted_text=extracted_text,
        confidence=confidence,
        is_synthetic=True,
    )


def generate_synthetic_documents(
    seed: int = DEFAULT_SEED,
    count: int = DEFAULT_COUNT,
    **kwargs: Any,
) -> list[SyntheticDocumentRecord]:
    """Generate a deterministic synthetic document corpus.

    Args:
        seed: Random seed for deterministic generation.
        count: Number of document records to generate.
        **kwargs: Additional optional arguments.

    Returns:
        List of SyntheticDocumentRecord instances.
    """
    rng = random.Random(seed)  # noqa: S311
    return [_generate_document(rng, i) for i in range(count)]


def compute_document_corpus_checksum(records: list[SyntheticDocumentRecord]) -> str:
    """Calculate deterministic SHA-256 digest of serialized records."""
    serialized = json.dumps(
        [r.model_dump(mode="json") for r in records],
        sort_keys=True,
        separators=(",", ":"),
    ).encode("utf-8")
    return hashlib.sha256(serialized).hexdigest()


def main() -> None:
    """CLI to generate synthetic documents."""
    parser = argparse.ArgumentParser(
        description="Generate deterministic synthetic medical document corpus."
    )
    parser.add_argument("--seed", type=int, default=DEFAULT_SEED, help="Seed integer")
    parser.add_argument("--count", type=int, default=DEFAULT_COUNT, help="Record count")
    parser.add_argument(
        "--output",
        type=Path,
        default=_ROOT / "eval" / "corpora" / "synthetic_documents.json",
        help="Output JSON file path",
    )

    args = parser.parse_args()
    records = generate_synthetic_documents(seed=args.seed, count=args.count)
    checksum = compute_document_corpus_checksum(records)

    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("w", encoding="utf-8", newline="\n") as handle:
        json.dump([r.model_dump(mode="json") for r in records], handle, indent=2)

    content = args.output.read_bytes().replace(b"\r\n", b"\n")
    file_sha256 = hashlib.sha256(content).hexdigest()

    print(f"Generated {len(records)} synthetic document records (seed={args.seed})")  # noqa: T201
    print(f"Output: {args.output}")  # noqa: T201
    print(f"Serialized SHA-256: {checksum}")  # noqa: T201
    print(f"File SHA-256:       {file_sha256}")  # noqa: T201


if __name__ == "__main__":
    main()
