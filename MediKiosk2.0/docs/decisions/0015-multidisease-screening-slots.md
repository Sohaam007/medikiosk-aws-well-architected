# ADR 0015: Multi-Disease Screening Slots, Calibrated Registry, and Explanation Overlays

## Context

Phase B3 of the Product Scale Roadmap introduces multi-disease screening beyond CardioVision.
To safely scale beyond cardiology without collapsing into an uncalibrated, monolithic LLM or breaking clean architecture boundaries, the system requires:
1. Pluggable model slots (`DiseaseModelSlot`) for distinct medical specialties.
2. Calibrated risk estimation with explicit confidence bounds and risk bands (`LOW`, `MODERATE`, `ELEVATED`, `CRITICAL`).
3. Model-aware visual explanation targets mapped to body systems (Cardiovascular, Metabolic, Respiratory, Cognitive) with deterministic 2D/static fallbacks.
4. Deterministic cross-modality clinical vetoes that override any routine commercial or self-directed flow.

## Decision

1. **Domain Contracts**:
   - Create `src/medikiosk/domain/contracts/multidisease.py` defining `DiseaseModality`, `RiskBand`, `DiseaseRiskEstimate`, `DiseaseExplanationItem`, `DiseaseScreeningResult`, and `ModelSlotInfo`.
   - Widen `AuditEventType` with `MULTI_DISEASE_SCREENED = "multi_disease_screened"`.

2. **Ports**:
   - Create `src/medikiosk/ports/screening_registry.py` defining `DiseaseScreeningEnginePort` and `DiseaseRegistryPort`.

3. **Adapters**:
   - Implement deterministic calibrated screening adapters in `src/medikiosk/adapters/screening/`:
     - `CardioVisionScreeningAdapter` (wrapping existing CardioVision XGBoost/formula).
     - `MetabolicDiabetesAdapter` (calibrated Indian Diabetes Risk Score / ADA proxy).
     - `RespiratoryScreeningAdapter` (calibrated GOLD COPD / asthma proxy).
     - `CognitiveScreeningAdapter` (calibrated Mini-Cog / MoCA proxy).
     - `InMemoryDiseaseModelRegistry` implementing `DiseaseRegistryPort`.

4. **Domain Safety**:
   - Implement `src/medikiosk/domain/multidisease_safety.py` enforcing strict physiological red flags (e.g., $SpO2 < 90\%$, malignant hypertensive crisis, acute chest pain, acute delirium).

5. **API & Presentation**:
   - Expose REST endpoints in `src/medikiosk/api/routes/multidisease.py`.
   - Provide visual overlays and 2D SVG/Canvas diagrams in frontend for each organ system.

## Consequences

- Multi-disease screening remains strictly bounded, calibrated, and explainable.
- Clean Architecture inward dependency rules (`api -> services -> ports -> domain`) are maintained.
- Full offline operation is guaranteed with deterministic mathematical baselines.
- Zero-PHI invariant is preserved.
