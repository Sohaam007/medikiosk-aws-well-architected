"""In-memory disease model slot registry.

Maintains active screening model slots and engine instances conforming to DiseaseRegistryPort.
Zero network I/O, completely offline operable.
"""

from __future__ import annotations

from medikiosk.adapters.cardiovision.service import CardioVisionAdapter
from medikiosk.adapters.screening.cardiovision_adapter import CardioVisionScreeningAdapter
from medikiosk.adapters.screening.cognitive_adapter import CognitiveScreeningAdapter
from medikiosk.adapters.screening.metabolic_adapter import MetabolicScreeningAdapter
from medikiosk.adapters.screening.respiratory_adapter import RespiratoryScreeningAdapter
from medikiosk.domain.contracts.multidisease import DiseaseModality, ModelSlotInfo
from medikiosk.ports.screening_registry import DiseaseRegistryPort, DiseaseScreeningEnginePort


class InMemoryDiseaseModelRegistry(DiseaseRegistryPort):
    """In-memory registry maintaining active screening engines and their slot metadata."""

    def __init__(self) -> None:
        self._slots: dict[DiseaseModality, ModelSlotInfo] = {}
        self._engines: dict[DiseaseModality, DiseaseScreeningEnginePort] = {}

    def register(self, slot: ModelSlotInfo, engine: DiseaseScreeningEnginePort) -> None:
        """Register a screening engine against its slot specification."""
        self._slots[slot.modality] = slot
        self._engines[slot.modality] = engine

    def get_engine(self, modality: DiseaseModality) -> DiseaseScreeningEnginePort | None:
        """Retrieve the active screening engine for a modality."""
        return self._engines.get(modality)

    def get_slot(self, modality: DiseaseModality) -> ModelSlotInfo | None:
        """Retrieve slot metadata for a modality."""
        return self._slots.get(modality)

    def list_slots(self) -> list[ModelSlotInfo]:
        """List all registered screening model slots."""
        return list(self._slots.values())


def create_default_registry(
    cardiovision_mode: str = "mock",
    cardiovision_model_dir: str | None = None,
) -> InMemoryDiseaseModelRegistry:
    """Factory creating a default registry pre-loaded with the 4 standard screening engines."""
    registry = InMemoryDiseaseModelRegistry()

    # 1. Cardiovascular
    cardio_slot = ModelSlotInfo(
        slot_id="cardiovision-v1",
        modality=DiseaseModality.CARDIOVASCULAR,
        title="CardioVision CAD Screening",
        description="Coronary artery disease and vessel-specific stenosis risk assessment.",
        version="cardiovision-assets-v1",
        required_features=[
            "Age",
            "Sex",
            "BP",
            "DM",
            "HTN",
            "Current Smoker",
            "Typical Chest Pain",
            "EF-TTE",
            "LDL",
        ],
        calibration_summary=(
            "Platt-calibrated XGBoost classifier trained on multi-center clinical cohorts "
            "with LAD/LCX/RCA vessel attribution."
        ),
        clinical_disclaimer="Screening support only; clinician review is required.",
        scene_id="cardio.coronary-vessels",
        fallback_2d_target="cardio.coronary-2d",
    )
    registry.register(
        cardio_slot,
        CardioVisionScreeningAdapter(
            engine=CardioVisionAdapter(mode=cardiovision_mode, model_dir=cardiovision_model_dir)
        ),
    )

    # 2. Metabolic / Diabetes
    metabolic_slot = ModelSlotInfo(
        slot_id="metabolic-idrs-v1",
        modality=DiseaseModality.METABOLIC_DIABETES,
        title="Metabolic Diabetes Risk Screener",
        description=(
            "MDRS / ADA guideline-calibrated assessment for type-2 diabetes risk "
            "and glycemic status."
        ),
        version="metabolic-baseline-v1",
        required_features=[
            "Age",
            "BMI",
            "Waist_Circumference_cm",
            "Fasting_Glucose_mg_dL",
            "Physical_Activity",
            "Family_History_DM",
        ],
        calibration_summary=(
            "Calibrated logistic model adhering to Indian Diabetes Risk Score (IDRS) "
            "and ADA 2024 prediabetes thresholds."
        ),
        clinical_disclaimer=(
            "Screening assessment only; fasting blood plasma confirmation required."
        ),
        scene_id="metabolic.pancreas-liver",
        fallback_2d_target="metabolic.pancreas-2d",
    )
    registry.register(metabolic_slot, MetabolicScreeningAdapter())

    # 3. Respiratory
    respiratory_slot = ModelSlotInfo(
        slot_id="respiratory-gold-v1",
        modality=DiseaseModality.RESPIRATORY,
        title="Respiratory Obstructive Screener",
        description=(
            "GOLD COPD / Asthma screener evaluating dyspnea, smoking exposure, and pulse oximetry."
        ),
        version="respiratory-baseline-v1",
        required_features=[
            "Age",
            "Smoking_Pack_Years",
            "SpO2",
            "Chronic_Cough",
            "Dyspnea_mMRC",
            "Wheezing",
        ],
        calibration_summary=(
            "Multi-factor airway obstruction screener with strict hypoxemia veto "
            "threshold at SpO2 < 90%."
        ),
        clinical_disclaimer=(
            "Screening assessment only; spirometry and clinical evaluation required."
        ),
        scene_id="respiratory.lungs-airways",
        fallback_2d_target="respiratory.lungs-2d",
    )
    registry.register(respiratory_slot, RespiratoryScreeningAdapter())

    # 4. Cognitive
    cognitive_slot = ModelSlotInfo(
        slot_id="cognitive-minicog-v1",
        modality=DiseaseModality.COGNITIVE,
        title="Cognitive Impairment Screener",
        description=(
            "Mini-Cog and MoCA-aligned screening for early executive and memory "
            "function assessment."
        ),
        version="cognitive-baseline-v1",
        required_features=[
            "Recall_Score",
            "Clock_Drawing_Score",
            "Orientation_Score",
            "Age",
            "Education_Years",
        ],
        calibration_summary=(
            "Calibrated 3-word recall, clock drawing test (CDT), and orientation composite model."
        ),
        clinical_disclaimer=(
            "Screening assessment only; formal neuropsychological evaluation required."
        ),
        scene_id="cognitive.brain-lobes",
        fallback_2d_target="cognitive.brain-2d",
    )
    registry.register(cognitive_slot, CognitiveScreeningAdapter())

    return registry
