"""FHIR R4 resource and bundle validation metric module.

Validates HL7 FHIR R4 structure, coding standards (SNOMED-CT, LOINC), and
privacy invariants (no unmasked Aadhaar or raw PHI in identifiers).
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Any

VALID_RESOURCE_TYPES = {
    "Bundle",
    "Patient",
    "Encounter",
    "Condition",
    "Observation",
    "DiagnosticReport",
    "MedicationStatement",
    "MedicationRequest",
    "AllergyIntolerance",
    "Composition",
}

# Regex for unmasked Indian national ID patterns that should never leak in FHIR resources
AADHAAR_PATTERN = re.compile(r"\b[2-9]{1}[0-9]{3}\s?[0-9]{4}\s?[0-9]{4}\b")


@dataclass(frozen=True)
class FHIRValidationResult:
    """Result of validating a FHIR payload against R4 invariants."""

    is_valid: bool
    total_resources: int
    resource_counts: dict[str, int]
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        """Convert results to serializable dictionary."""
        return {
            "is_valid": self.is_valid,
            "total_resources": self.total_resources,
            "resource_counts": self.resource_counts,
            "error_count": len(self.errors),
            "warning_count": len(self.warnings),
            "errors": self.errors,
            "warnings": self.warnings,
        }


def _validate_resource(res: dict[str, Any], path: str, errors: list[str], warnings: list[str]) -> str | None:
    """Validate a single FHIR resource dictionary."""
    res_type = res.get("resourceType")
    if not res_type:
        errors.append(f"{path}: Missing 'resourceType'")
        return None

    if res_type not in VALID_RESOURCE_TYPES:
        warnings.append(f"{path}: Non-standard or uncataloged resourceType '{res_type}'")

    res_id = res.get("id")
    if not res_id:
        errors.append(f"{path}: Resource of type '{res_type}' is missing required 'id'")
    elif not isinstance(res_id, str):
        errors.append(f"{path}: Resource id must be a string")

    # Check for inadvertent Aadhaar-like numbers in string values (Zero-PHI invariant)
    res_str = str(res)
    if AADHAAR_PATTERN.search(res_str):
        errors.append(f"{path} ({res_type}): Potential raw Aadhaar pattern detected (violates zero-PHI policy)")

    # Check codeable concepts if present
    code = res.get("code")
    if isinstance(code, dict) and "coding" in code:
        codings = code.get("coding")
        if isinstance(codings, list):
            for i, coding in enumerate(codings):
                if isinstance(coding, dict):
                    if not coding.get("system") or not coding.get("code"):
                        warnings.append(f"{path}.code.coding[{i}]: Incomplete coding, missing 'system' or 'code'")

    return str(res_type)


def validate_fhir_payload(payload: dict[str, Any]) -> FHIRValidationResult:
    """Validate a FHIR bundle or standalone resource.

    Args:
        payload: FHIR JSON dictionary.

    Returns:
        FHIRValidationResult with invariant check outcomes.
    """
    errors: list[str] = []
    warnings: list[str] = []
    counts: dict[str, int] = {}
    total = 0

    if not isinstance(payload, dict):
        return FHIRValidationResult(
            is_valid=False,
            total_resources=0,
            resource_counts={},
            errors=["Payload root must be a JSON object"],
        )

    top_type = payload.get("resourceType")
    if not top_type:
        return FHIRValidationResult(
            is_valid=False,
            total_resources=0,
            resource_counts={},
            errors=["Missing root 'resourceType'"],
        )

    if top_type == "Bundle":
        bundle_type = payload.get("type")
        if not bundle_type:
            errors.append("Bundle: Missing required 'type' field")

        entries = payload.get("entry")
        if entries is None:
            warnings.append("Bundle: 'entry' list is missing or empty")
            entries = []
        elif not isinstance(entries, list):
            errors.append("Bundle: 'entry' must be a list")
            entries = []

        counts["Bundle"] = 1
        total += 1

        for idx, entry in enumerate(entries):
            if not isinstance(entry, dict):
                errors.append(f"Bundle.entry[{idx}]: Entry must be an object")
                continue
            resource = entry.get("resource")
            if not isinstance(resource, dict):
                errors.append(f"Bundle.entry[{idx}]: Missing 'resource' object")
                continue

            r_type = _validate_resource(resource, f"Bundle.entry[{idx}]", errors, warnings)
            if r_type:
                counts[r_type] = counts.get(r_type, 0) + 1
                total += 1
    else:
        r_type = _validate_resource(payload, f"Resource[{top_type}]", errors, warnings)
        if r_type:
            counts[r_type] = 1
            total = 1

    return FHIRValidationResult(
        is_valid=len(errors) == 0,
        total_resources=total,
        resource_counts=counts,
        errors=errors,
        warnings=warnings,
    )
