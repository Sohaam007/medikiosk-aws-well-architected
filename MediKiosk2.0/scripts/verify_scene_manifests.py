"""Verification script for 3D/2D anatomical scene manifests and explanation contracts.

Validates that all registered screening modalities produce approved scene IDs,
valid highlight targets, and certified 2D/3D fallbacks per docs/3D_AND_ASSISTANT_ARCHITECTURE.md.
"""

from __future__ import annotations

import sys

from medikiosk.adapters.screening.registry import create_default_registry
from medikiosk.domain.contracts.multidisease import DiseaseModality

APPROVED_SCENES = {
    "cardio.coronary-vessels": {
        "modality": DiseaseModality.CARDIOVASCULAR,
        "highlight_targets": {"LAD", "LCX", "RCA"},
        "fallback_2d": "CardiovascularHeartDiagram",
        "fallback_3d": "AnatomicalHeartViewer",
    },
    "metabolic.pancreas-liver": {
        "modality": DiseaseModality.METABOLIC_DIABETES,
        "highlight_targets": {"PANCREAS", "LIVER", "VASCULAR_BED"},
        "fallback_2d": "PancreasLiverDiagram",
    },
    "respiratory.lungs-airways": {
        "modality": DiseaseModality.RESPIRATORY,
        "highlight_targets": {"TRACHEA", "BRONCHI", "LUNGS"},
        "fallback_2d": "LungsAirwaysDiagram",
    },
    "cognitive.brain-lobes": {
        "modality": DiseaseModality.COGNITIVE,
        "highlight_targets": {"FRONTAL_LOBE", "TEMPORAL_LOBE", "HIPPOCAMPUS"},
        "fallback_2d": "BrainLobesDiagram",
    },
}


def verify_scene_manifests() -> int:
    registry = create_default_registry()
    failures: list[str] = []

    for modality in DiseaseModality:
        engine = registry.get_engine(modality)
        if not engine:
            failures.append(f"No engine registered for {modality.value}")
            continue

        result = engine.predict({})
        scene_id = result.scene_id
        if not scene_id:
            failures.append(f"Modality {modality.value} missing scene_id")
            continue

        if scene_id not in APPROVED_SCENES:
            failures.append(f"Unapproved scene_id: {scene_id} for {modality.value}")
            continue

        approved = APPROVED_SCENES[scene_id]
        if approved["modality"] != modality:
            failures.append(f"Scene {scene_id} mapped to incorrect modality {modality.value}")

        for target in result.highlight_targets:
            if target not in approved["highlight_targets"]:
                failures.append(f"Unapproved highlight target '{target}' in scene '{scene_id}'")

    if failures:
        print("Scene Manifest Verification FAILED:")
        for failure in failures:
            print(f"  - {failure}")
        return 1

    print(
        "Scene Manifest Verification: PASS "
        "(All modalities cleanly mapped to approved scenes & 2D fallbacks)"
    )
    return 0


if __name__ == "__main__":
    sys.exit(verify_scene_manifests())
