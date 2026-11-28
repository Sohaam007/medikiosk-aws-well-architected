# 3D Patient-Explanation Research Note

**Status:** Started evidence/design review; no 3D runtime or clinical asset is
implemented.

## Research question

Can an interactive, reusable 3D anatomy scene improve patient understanding of
an approved screening explanation without implying a diagnosis or a
patient-specific lesion?

## Evidence summary

- The 2021 scoping review on 3D models in patient communication found positive
  reports across the included studies, but identified the need for larger
  studies and longer follow-up.
- The 2020 meta-analysis of stereoscopic 3D visualization reported benefits in
  interactive anatomy-learning contexts. The outcome was learning, not clinical
  diagnosis or screening performance.
- The available literature is heterogeneous in modality, population, outcome,
  and study quality. It supports an education hypothesis, not a clinical
  efficacy claim for MediKiosk.
- Khronos describes glTF/GLB as a delivery format designed for efficient scene
  transmission and loading. That supports the planned browser delivery format,
  but does not validate the medical content of an asset.

## Product decision

Use Blender as a controlled authoring/build environment and export reviewed GLB
assets. Keep one reusable cardiovascular scene with stable semantic nodes and
approved overlays. Keep a semantically equivalent 2D/static/text explanation
available for every state.

Do not:

- generate final clinical anatomy from text-to-3D output;
- infer a blockage, lesion, diagnosis, or treatment from a risk score;
- send patient images or PHI to a geometry-generation service;
- make WebGL, GPU access, or asset download a prerequisite for intake or review.

## Proposed evaluation study

Before the scene is presented as useful, compare the approved 2D explanation and
the optional 3D explanation with synthetic or approved de-identified scenarios.
Measure:

- comprehension of anatomy and the screening-only disclaimer;
- ability to identify the next safe action;
- false interpretation rate, especially diagnosis/lesion misunderstanding;
- time to explain and task completion;
- keyboard, touch, screen-reader, reduced-motion, offline, and low-power
  usability;
- GLB load time, memory, first interaction, and failure recovery.

The study should be reviewed by the product owner, QA/release owner, and a
qualified clinical reviewer before any patient-facing pilot.

## Asset acceptance gates

1. Clinical visual brief and allowed-claims list.
2. Reference geometry, license, and provenance record.
3. Deterministic Blender version and `bpy` build/export command.
4. Stable semantic node names and manifest/checksum.
5. GLB validation, performance budget, and browser smoke test.
6. 2D/text semantic equivalence and accessibility review.
7. Clinician wording review and explicit rollback/capability flag.

## Technical references

- [Khronos glTF](https://www.khronos.org/gltf/)
- [Blender Python API](https://docs.blender.org/api/current/)
- Traynor et al. (2022), [3D-Printed Models in Patient Communication](https://doi.org/10.2217/3dp-2021-0021)
- Bogomolova et al. (2020), [3D visualization in anatomy learning](https://doi.org/10.1111/medu.14352)
- [`docs/3D_AND_ASSISTANT_ARCHITECTURE.md`](../3D_AND_ASSISTANT_ARCHITECTURE.md)
- [`docs/BLENDER_PIPELINE.md`](../BLENDER_PIPELINE.md)
