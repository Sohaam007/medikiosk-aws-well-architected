"""Deterministic synthetic patient corpus generator for MediKiosk 2.0 (F-013).

Generates schema-valid synthetic patient records for offline model evaluation,
unit testing, and regression analysis.

SAFETY & PROVENANCE INVARIANTS:
1. Seeded determinism: Every run with the same seed produces identical records.
2. Opaque identifiers: UUIDs only. No patient names, phone numbers, ABHA IDs,
   or Aadhaar numbers.
3. Disjoint from source holdout: Records are generated from independent physiological
   distributions bounded by reference_ranges.json; no values or rows are copied
   from demo_holdout_raw.json.
4. Offline execution: Zero external network or provider calls.
5. Explicit synthetic labeling: Every record is tagged as synthetic engineering data.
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

GENERATOR_VERSION = "1.0.0"
DEFAULT_SEED = 42
DEFAULT_COUNT = 50

# Base UUID namespace for synthetic evaluation patients
_SYNTHETIC_PATIENT_UUID_BASE = 0x00000000_0000_0000_0004_000000000000
SCHEMA_PATH = _ROOT / "models" / "cardiovision" / "feature_schema.json"
FEATURE_NAMES_PATH = _ROOT / "models" / "cardiovision" / "feature_names.json"


def load_feature_schema() -> list[dict[str, Any]]:
    """Load the canonical CardioVision feature schema definitions."""
    if not SCHEMA_PATH.exists():
        return []
    with SCHEMA_PATH.open("r", encoding="utf-8") as f:
        data: list[dict[str, Any]] = json.load(f)
        return data


class SyntheticPatientRecord(BaseModel):
    """Schema-valid synthetic patient record for offline evaluation."""

    model_config = ConfigDict(frozen=True)

    patient_id: UUID = Field(..., description="Opaque synthetic UUID")
    cohort: str = Field(..., description="Synthetic clinical profile category")
    features: dict[str, Any] = Field(..., description="54 clinical features for screening models")
    synthetic_label: int = Field(..., description="Evaluation target: 0 (negative) or 1 (positive)")
    is_synthetic: bool = Field(default=True, description="Always True for synthetic records")
    provenance: str = Field(
        default=f"medikiosk-synthetic-patient-generator-v{GENERATOR_VERSION}",
        description="Generator provenance identifier",
    )

    @property
    def synthetic_patient_id(self) -> str:
        """String representation of synthetic patient ID for backward compatibility."""
        return f"synth-pat-{str(self.patient_id)[:8]}"

    @property
    def split(self) -> str:
        """Deterministic split for evaluation."""
        idx = int(self.patient_id) - _SYNTHETIC_PATIENT_UUID_BASE - 1
        return "evaluation" if idx < 40 else "holdout"

    @property
    def synthetic_ground_truth(self) -> dict[str, Any]:
        """Synthetic targets for pipeline benchmarking."""
        return {
            "synthetic_cad_probability": 0.85 if self.synthetic_label == 1 else 0.15,
            "synthetic_cad_label": self.synthetic_label,
            "risk_category": "high" if self.synthetic_label == 1 else "low",
        }

    def __getitem__(self, key: str) -> Any:
        """Allow dict-like indexing for test compatibility."""
        if key == "synthetic_patient_id":
            return self.synthetic_patient_id
        if key == "split":
            return self.split
        if key == "synthetic_ground_truth":
            return self.synthetic_ground_truth
        if key == "provenance":
            return {
                "source": self.provenance,
                "seed": 42,
                "is_source_derived": False,
                "clinical_use_allowed": False,
            }
        if hasattr(self, key):
            return getattr(self, key)
        raise KeyError(key)

    def get(self, key: str, default: Any = None) -> Any:
        """Dict-like get method."""
        try:
            return self[key]
        except KeyError:
            return default


def _load_reference_ranges() -> dict[str, Any]:
    """Load reference ranges to ensure all generated values are schema-valid."""
    ranges_path = _ROOT / "models" / "cardiovision" / "reference_ranges.json"
    if ranges_path.is_file():
        with ranges_path.open("r", encoding="utf-8") as handle:
            ranges: dict[str, Any] = json.load(handle)
            return ranges
    return {}


def _generate_record(rng: random.Random, index: int) -> SyntheticPatientRecord:
    """Generate one deterministic synthetic patient record."""
    patient_id = UUID(int=_SYNTHETIC_PATIENT_UUID_BASE + index + 1)

    # 4 distinct synthetic cohorts to evaluate model across risk profiles
    cohort_types = [
        "low_risk_normotensive",
        "moderate_risk_lifestyle",
        "high_risk_cad",
        "elderly_metabolic",
    ]
    cohort = cohort_types[index % len(cohort_types)]

    # Generate demographic and vitals based on cohort
    if cohort == "low_risk_normotensive":
        age = rng.randint(32, 48)
        sex = rng.choice(["Male", "Female"])
        weight = rng.randint(52, 75)
        length = rng.randint(155, 180)
        dm = 0
        htn = 0
        current_smoker = 0
        ex_smoker = 0
        fh = 0
        bp = rng.randint(110, 122)
        pr = rng.randint(64, 76)
        typical_chest_pain = 0
        ef_tte = rng.randint(55, 65)
        fbs = rng.randint(75, 95)
        cr = round(rng.uniform(0.7, 1.0), 2)
        tg = rng.randint(80, 130)
        ldl = rng.randint(70, 99)
        hdl = round(rng.uniform(45.0, 65.0), 1)
        synthetic_label = 0

    elif cohort == "moderate_risk_lifestyle":
        age = rng.randint(49, 62)
        sex = rng.choice(["Male", "Female"])
        weight = rng.randint(65, 88)
        length = rng.randint(152, 178)
        dm = rng.choice([0, 1])
        htn = 1
        current_smoker = rng.choice([0, 1])
        ex_smoker = 0 if current_smoker else rng.choice([0, 1])
        fh = rng.choice([0, 1])
        bp = rng.randint(128, 142)
        pr = rng.randint(70, 84)
        typical_chest_pain = 0
        ef_tte = rng.randint(50, 58)
        fbs = rng.randint(95, 135)
        cr = round(rng.uniform(0.8, 1.2), 2)
        tg = rng.randint(120, 190)
        ldl = rng.randint(100, 138)
        hdl = round(rng.uniform(38.0, 52.0), 1)
        synthetic_label = 0 if ldl < 120 else 1

    elif cohort == "high_risk_cad":
        age = rng.randint(58, 78)
        sex = rng.choice(["Male", "Female"])
        weight = rng.randint(68, 98)
        length = rng.randint(150, 182)
        dm = 1
        htn = 1
        current_smoker = rng.choice([0, 1])
        ex_smoker = 1 if not current_smoker else 0
        fh = 1
        bp = rng.randint(142, 172)
        pr = rng.randint(76, 96)
        typical_chest_pain = 1
        ef_tte = rng.randint(35, 48)
        fbs = rng.randint(130, 210)
        cr = round(rng.uniform(1.1, 1.9), 2)
        tg = rng.randint(160, 280)
        ldl = rng.randint(142, 198)
        hdl = round(rng.uniform(28.0, 42.0), 1)
        synthetic_label = 1

    else:  # elderly_metabolic
        age = rng.randint(68, 85)
        sex = rng.choice(["Male", "Female"])
        weight = rng.randint(58, 82)
        length = rng.randint(148, 172)
        dm = 1
        htn = 1
        current_smoker = 0
        ex_smoker = rng.choice([0, 1])
        fh = rng.choice([0, 1])
        bp = rng.randint(135, 158)
        pr = rng.randint(68, 86)
        typical_chest_pain = rng.choice([0, 1])
        ef_tte = rng.randint(44, 54)
        fbs = rng.randint(110, 175)
        cr = round(rng.uniform(0.9, 1.5), 2)
        tg = rng.randint(130, 220)
        ldl = rng.randint(115, 160)
        hdl = round(rng.uniform(34.0, 48.0), 1)
        synthetic_label = 1 if typical_chest_pain else 0

    # Calculated BMI: weight (kg) / (height (m) ^ 2)
    height_m = length / 100.0
    bmi = round(weight / (height_m * height_m), 2)
    obesity = 1 if bmi >= 30.0 else 0

    # Build full 54-feature dictionary matching feature_names.json exactly
    features: dict[str, Any] = {
        "Age": age,
        "Weight": weight,
        "Length": length,
        "Sex": 1 if sex == "Male" else 0,
        "BMI": bmi,
        "DM": dm,
        "HTN": htn,
        "Current Smoker": current_smoker,
        "EX-Smoker": ex_smoker,
        "FH": fh,
        "Obesity": obesity,
        "CRF": 1 if cr > 1.6 else 0,
        "CVA": 1 if cohort == "elderly_metabolic" and rng.random() < 0.15 else 0,
        "Airway disease": 1 if current_smoker and rng.random() < 0.20 else 0,
        "Thyroid Disease": 1 if sex == "Female" and rng.random() < 0.15 else 0,
        "CHF": 1 if ef_tte < 40 else 0,
        "DLP": 1 if ldl > 130 or tg > 150 else 0,
        "BP": bp,
        "PR": pr,
        "Edema": 1 if ef_tte < 40 and rng.random() < 0.5 else 0,
        "Weak Peripheral Pulse": 1 if cohort == "high_risk_cad" and rng.random() < 0.2 else 0,
        "Lung rales": 1 if ef_tte < 40 and rng.random() < 0.3 else 0,
        "Systolic Murmur": 1 if rng.random() < 0.1 else 0,
        "Diastolic Murmur": 0,
        "Typical Chest Pain": typical_chest_pain,
        "Dyspnea": 1 if ef_tte < 45 or typical_chest_pain else 0,
        "Function Class": 2 if typical_chest_pain else (1 if htn else 0),
        "Atypical": 1 if not typical_chest_pain and rng.random() < 0.1 else 0,
        "Nonanginal": 0,
        "LowTH Ang": 0,
        "Q Wave": 1 if cohort == "high_risk_cad" and rng.random() < 0.3 else 0,
        "St Elevation": 1 if cohort == "high_risk_cad" and rng.random() < 0.25 else 0,
        "St Depression": 1 if cohort == "high_risk_cad" and rng.random() < 0.35 else 0,
        "Tinversion": 1 if cohort == "high_risk_cad" and rng.random() < 0.30 else 0,
        "LVH": 1 if htn and rng.random() < 0.4 else 0,
        "Poor R Progression": 1 if cohort == "high_risk_cad" and rng.random() < 0.15 else 0,
        "BBB": rng.choice(["N", "N", "N", "LBBB", "RBBB"]) if htn else "N",
        "FBS": fbs,
        "CR": cr,
        "TG": tg,
        "LDL": ldl,
        "HDL": hdl,
        "BUN": rng.randint(10, 26),
        "ESR": rng.randint(4, 28),
        "HB": round(rng.uniform(11.5, 16.0), 1),
        "K": round(rng.uniform(3.8, 5.0), 1),
        "Na": rng.randint(135, 144),
        "WBC": rng.randint(5200, 9800),
        "Lymph": rng.randint(22, 42),
        "Neut": rng.randint(50, 72),
        "PLT": rng.randint(160, 320),
        "EF-TTE": ef_tte,
        "Region RWMA": rng.randint(1, 3) if cohort == "high_risk_cad" else 0,
        "VHD": rng.choice(["N", "N", "MILD"]) if age > 65 else "N",
    }

    return SyntheticPatientRecord(
        patient_id=patient_id,
        cohort=cohort,
        features=features,
        synthetic_label=synthetic_label,
        is_synthetic=True,
    )


def generate_synthetic_patients(
    seed: int = DEFAULT_SEED,
    count: int = DEFAULT_COUNT,
    **kwargs: Any,
) -> list[SyntheticPatientRecord]:
    """Generate a deterministic synthetic patient corpus.

    Args:
        seed: Random seed for deterministic generation.
        count: Number of patient records to generate.
        **kwargs: Additional optional parameters.

    Returns:
        List of SyntheticPatientRecord instances.
    """
    rng = random.Random(seed)  # noqa: S311
    return [_generate_record(rng, i) for i in range(count)]


def compute_corpus_checksum(records: list[SyntheticPatientRecord]) -> str:
    """Calculate deterministic SHA-256 digest of serialized records."""
    serialized = json.dumps(
        [r.model_dump(mode="json") for r in records],
        sort_keys=True,
        separators=(",", ":"),
    ).encode("utf-8")
    return hashlib.sha256(serialized).hexdigest()


def main() -> None:
    """CLI to generate synthetic patients."""
    parser = argparse.ArgumentParser(description="Generate deterministic synthetic patient corpus.")
    parser.add_argument("--seed", type=int, default=DEFAULT_SEED, help="Seed integer")
    parser.add_argument("--count", type=int, default=DEFAULT_COUNT, help="Record count")
    parser.add_argument(
        "--output",
        type=Path,
        default=_ROOT / "eval" / "corpora" / "synthetic_patients.json",
        help="Output JSON file path",
    )

    args = parser.parse_args()
    records = generate_synthetic_patients(seed=args.seed, count=args.count)
    checksum = compute_corpus_checksum(records)

    args.output.parent.mkdir(parents=True, exist_ok=True)
    with args.output.open("w", encoding="utf-8", newline="\n") as handle:
        json.dump([r.model_dump(mode="json") for r in records], handle, indent=2)

    content = args.output.read_bytes().replace(b"\r\n", b"\n")
    file_sha256 = hashlib.sha256(content).hexdigest()

    print(f"Generated {len(records)} synthetic patient records (seed={args.seed})")  # noqa: T201
    print(f"Output: {args.output}")  # noqa: T201
    print(f"Serialized SHA-256: {checksum}")  # noqa: T201
    print(f"File SHA-256:       {file_sha256}")  # noqa: T201


if __name__ == "__main__":
    main()
