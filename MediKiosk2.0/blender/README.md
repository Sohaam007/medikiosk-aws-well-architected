# Blender 3D Clinical Anatomy Pipeline (F-017)

This directory contains the deterministic authoring pipeline, Blender Python (`bpy`) procedural scripts, source scenes, binary glTF 2.0 (`.glb`) exports, and asset manifests for MediKiosk 2.0.

3D anatomical assets provide progressive visual explanation for patient consultation and clinical risk communication. They are visual consultation aids, not diagnostic instruments. The kiosk core intake, screening, and clinical veto workflows remain fully functional without WebGL, GPU acceleration, or 3D assets.

## Directory Structure

```text
blender/
├── README.md               # This documentation
├── scenes/                 # Source Blender scenes (.blend)
│   └── cardio_heart.blend  # Canonical cardiovascular anatomy scene
├── scripts/                # Deterministic headless authoring & export scripts
│   ├── __init__.py         # Package marker
│   ├── build_heart_model.py # Deterministic procedural anatomy generator (bpy)
│   ├── export_glb.py       # Headless GLTF 2.0 binary exporter & self-validator (bpy)
│   └── validate_assets.py  # Forwarder to scripts/validate_assets.py
├── materials/              # PBR material presets and node groups (.gitkeep)
├── textures/               # Texture maps and image assets (.gitkeep)
├── exports/                # Generated web-optimized assets (.glb)
│   └── cardio_heart_lod1.glb # Primary web GLB asset (<0.5 MB, <20k triangles)
└── manifests/              # Cryptographic asset manifests & clinical signoffs
    └── asset-manifest.json # Schema 1.0 manifest with SHA-256 and node mappings
```

## Governance & Safety Rules

1. **Zero PHI & 100% Synthetic Reference Anatomy**:
   - All models are generated procedurally or authored as standardized anatomical references.
   - Patient-specific medical imaging (CT/MRI) reconstruction or dynamic mesh morphing based on patient risk logits is strictly prohibited.
   - Zero patient data leaves the kiosk; all 3D assets load locally.

2. **Semantic Node Contract**:
   - Every anatomical sub-mesh has a deterministic name matching frontend Three.js viewer contracts:
     - Chambers: `ra`, `rv`, `la`, `lv`
     - Great vessels: `aorta`, `pulmonary-artery`, `svc`, `ivc`, `pulmonary-veins`
     - Coronary arteries: `lad`, `lcx`, `rca`
     - Valvular annuli: `aortic-valve`, `pulmonary-valve`, `tricuspid-valve`, `mitral-valve`
     - Conduction markers: `sa-node`, `av-node`
     - Root object: `heart`
   - CardioVision AI highlight targets (`LAD`, `LCX`, `RCA`) can be selected and illuminated directly in the Three.js scene graph.

3. **Performance Budgets**:
   - File size: < 5.0 MB (achieved: ~0.33 MB).
   - Triangle count: < 50,000 triangles (achieved: 17,892 triangles).
   - Startup impact: Asynchronous progressive loading with immediate 2D SVG fallback.

## Headless Execution Commands

To regenerate scenes and exports from a clean Blender environment:

```powershell
# 1. Procedural model assembly -> cardio_heart.blend
& "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" --background --python blender/scripts/build_heart_model.py

# 2. Export web GLB -> cardio_heart_lod1.glb
& "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" --background --python blender/scripts/export_glb.py

# 3. Validate manifest, checksums, and GLB structure (zero-dependency Python stdlib)
python scripts/validate_assets.py --strict --check-glb
```
