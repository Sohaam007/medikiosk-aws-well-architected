# Swapnil — ML/AI and CardioVision

## Mission

Turn CardioVision and future screening models into reproducible, explainable,
calibration-aware capabilities with safe product boundaries.

## Owns

- `models/` and `eval/`.
- Model manifests, model cards, evaluation reports, thresholds, and rollback
  metadata.
- CardioVision explanation payloads and deterministic model fixtures.
- CardioVision explanation factors and review of future Blender/GLB mappings;
  Soham owns clinical 3D meaning and promotion gates.
- Model registry design after CardioVision evidence is stable.

## Must review

- Any claim about AUC, accuracy, calibration, subgroup performance, or risk.
- Feature preprocessing and missing-data behavior.
- Clinical-review thresholds and interactions with the veto engine.
- 3D visual mappings that could imply unsupported clinical causality.

## SEVA deliverables

- Synthetic/approved-data evaluation methodology.
- Model manifest and model card.
- Deterministic regression cases.
- Visible model/version/limitation metadata.
- A report explicitly labeled **not clinical validation** unless external evidence
  exists.

## Competition launch

- First packet: [F-001 — CardioVision Handoff Evidence](../tasks/active/F-001-cardiovision-handoff-evidence.md).
- Follow-on packet: [F-004 — CardioVision Model Evidence](../tasks/active/F-004-cardiovision-model-evidence.md).
- Review gate: Soham approves safety/claim language and Pabitra confirms
  reproducibility before any model metric or threshold is published.

## AI routing

Gemini implements evaluation plumbing, manifests, deterministic tests, and
report serialization. Astra reviews methodology, reproducibility, limitations,
and model-promotion boundaries. Swapnil performs the compute-heavy evaluation
and interprets results; neither agent may publish a clinical claim.

## Stop conditions

Stop when data provenance is unclear, metrics cannot be reproduced, an animation
overstates a model explanation, or a model output would trigger a consequential
action without clinician review.
