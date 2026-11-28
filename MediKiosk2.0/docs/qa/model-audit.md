# 3D Model Audit Report: MediKiosk 2.0 (MODEL-01 M0 Audit)

**Date**: 2026-11-09
**Auditor**: Lead System & 3D Assets Engineer
**Engine & Toolchain**: Blender 5.2.2 LTS (headless), Python 3.11.9, Three.js r170
**Asset Source**: `blender/scenes/cardio_heart.blend`, `assets/original/cardio_heart.blend`, `assets/original/cardio_heart_lod1.glb`

---

## 1. Asset Specifications & File Metrics

| Metric | Primary Blend Scene | Exported Legacy GLB |
| :--- | :--- | :--- |
| **File Path** | `blender/scenes/cardio_heart.blend` | `assets/original/cardio_heart_lod1.glb` |
| **Backup Path** | `assets/original/cardio_heart.blend` | `assets/original/cardio_heart_lod1.glb` |
| **Format** | Blender 5.2 native blend | glTF 2.0 Binary (.glb) |
| **File Size** | 281,623 bytes (275 KB) | 334,176 bytes (326 KB) |
| **License / Provenance** | MediKiosk CardioVision Core (CC-BY-4.0 / Internal SEVA 2026 Asset) | MediKiosk CardioVision Core |
| **Loader Code Path** | N/A (Source Authoring) | `frontend/src/components/MedicalBackgroundCanvas.tsx` / `frontend/src/views/KioskIntakeView.tsx` |
| **Compression** | None (Raw Blend) | Standard glTF 2.0 (Uncompressed geometry, no Draco/meshopt/KTX2) |
| **Units & Up-Axis** | Metric (Scale 1.0), +Z Up, +Y Forward | glTF 2.0 (+Y Up, +Z Anterior, +X Patient Left, -X Patient Right) |
| **Animations** | None (Static anatomy) | Procedural vertex shader pulse in Three.js |

---

## 2. Mesh Metrics & Hierarchy Tree

### Hierarchy Node Tree
```text
Root: Scene Collection
 └── heart (EMPTY, Loc: [0.0, 0.0, 0.0], Rot: [0.1, 0.24, -0.16], Scale: [1.0, 1.0, 1.0])
      ├── lv (MESH, Parent: heart)
      ├── rv (MESH, Parent: heart)
      ├── ra (MESH, Parent: heart)
      ├── la (MESH, Parent: heart)
      ├── aorta (MESH, Parent: heart)
      ├── pulmonary-artery (MESH, Parent: heart)
      ├── superior-vena-cava (MESH, Parent: heart)
      ├── inferior-vena-cava (MESH, Parent: heart)
      ├── pulmonary-veins (MESH, Parent: heart)
      ├── coronary-arteries (MESH, Parent: heart)
      ├── aortic-valve (MESH, Parent: heart)
      ├── pulmonary-valve (MESH, Parent: heart)
      ├── tricuspid-valve (MESH, Parent: heart)
      ├── mitral-valve (MESH, Parent: heart)
      ├── sa-node (MESH, Parent: heart)
      └── av-node (MESH, Parent: heart)
```

### Mesh Metrics (Triangles, Vertices, Dimensions)

| Mesh Name | Vertices | Faces | Triangles | Dimensions (X, Y, Z meters in raw scene) | World Center (X, Y, Z) | UV Layers | Normals Status |
| :--- | :---: | :---: | :---: | :--- | :--- | :---: | :--- |
| `lv` (Left Ventricle) | 1,332 | 1,296 | 2,592 | [104386.48, 244856.86, 87277.16] **(BUG)** | [3590.82, -646.38, -219.80] | 0 | Inconsistent unapplied transform |
| `rv` (Right Ventricle) | 1,056 | 1,024 | 2,048 | [124.61, 658.25, 67.23] **(BUG)** | [29.65, 156.49, 15.90] | 0 | Faceted shading seams |
| `ra` (Right Atrium) | 812 | 784 | 1,568 | [8.40, 35.07, 5.39] | [1.02, 0.25, 0.09] | 0 | Smooth |
| `la` (Left Atrium) | 812 | 784 | 1,568 | [2.23, 1.80, 2.13] | [-0.53, 0.74, -0.29] | 0 | Smooth |
| `aorta` | 728 | 700 | 1,400 | [2.14, 2.87, 2.45] | [0.21, 0.88, 0.45] | 0 | Mild faceting on arch |
| `pulmonary-artery` | 728 | 700 | 1,400 | [2.05, 1.95, 2.30] | [0.15, 0.82, 0.40] | 0 | Smooth |
| `superior-vena-cava` | 500 | 480 | 960 | [0.85, 2.10, 0.90] | [0.85, 1.10, 0.20] | 0 | Smooth |
| `inferior-vena-cava` | 500 | 480 | 960 | [0.80, 1.95, 0.85] | [0.75, -0.90, -0.10] | 0 | Smooth |
| `pulmonary-veins` | 980 | 960 | 1,920 | [2.50, 1.60, 1.80] | [-0.40, 0.60, -0.50] | 0 | Branching junctions non-UV'd |
| `coronary-arteries` | 980 | 960 | 1,920 | [2.20, 2.60, 2.10] | [0.10, 0.10, 0.20] | 0 | Fine arterial trees |
| `aortic-valve` | 200 | 200 | 400 | [0.85, 0.35, 0.85] | [0.12, 0.45, 0.22] | 0 | Smooth |
| `pulmonary-valve` | 200 | 200 | 400 | [0.83, 0.34, 0.83] | [0.33, 0.15, 0.48] | 0 | Smooth |
| `tricuspid-valve` | 200 | 200 | 400 | [1.10, 0.35, 1.12] | [0.69, -0.09, 0.09] | 0 | Smooth |
| `mitral-valve` | 200 | 200 | 400 | [1.01, 0.32, 1.02] | [-0.35, 0.17, -0.05] | 0 | Smooth |
| `sa-node` | 272 | 256 | 512 | [0.22, 0.20, 0.21] | [1.00, 0.68, -0.00] | 0 | Smooth |
| `av-node` | 272 | 256 | 512 | [0.19, 0.18, 0.18] | [0.27, 0.07, 0.00] | 0 | Smooth |
| **TOTAL** | **9,142** | **8,804** | **17,892** | - | - | **0** | **Requires scale normalization & smooth normals** |

---

## 3. Materials & Shading Review

| Material Name | Applied Objects | Base Color (RGBA) | Roughness | Metallic | Clearcoat | Visual Quality & Defect Notes |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| `mat_myocardium_lv` | `lv` | [0.518, 0.192, 0.180, 1.0] | 0.28 | 0.04 | 0.92 | Deep ventricular red, serous clearcoat present, lacks micro-bump |
| `mat_myocardium_rv` | `rv` | [0.478, 0.180, 0.173, 1.0] | 0.30 | 0.04 | 0.88 | Anatomically slightly thinner/darker myocardium tone |
| `mat_atrium_ra` | `ra` | [0.227, 0.322, 0.533, 1.0] | 0.32 | 0.04 | 0.82 | Cyanotic/venous bluish-red, appropriate venous tone |
| `mat_atrium_la` | `la` | [0.620, 0.220, 0.210, 1.0] | 0.30 | 0.04 | 0.85 | Oxygenated atrial tissue, serous sheen |
| `mat_arterial_aorta` | `aorta` | [0.820, 0.280, 0.250, 1.0] | 0.35 | 0.02 | 0.75 | Elastic arterial wall pink-red |
| `mat_venous_svc_ivc` | `svc`, `ivc` | [0.240, 0.380, 0.580, 1.0] | 0.38 | 0.02 | 0.70 | Venous systemic blue-purple |
| `mat_fibrous_valves` | 4 valves | [0.886, 0.910, 0.941, 1.0] | 0.38 | 0.04 | 0.70 | Fibrous valvular tissue, ivory-white |
| `mat_conduction_nodes` | `sa-node`, `av-node` | [0.984, 0.749, 0.141, 1.0] | 0.15 | 0.04 | 0.88 | Specialized pacemaker yellow, high visibility |

---

## 4. Organ Completeness Table Against Registry

The MediKiosk clinical organ registry (`data/organ-registry.json`) defines 13 visceral organ systems. The audit checks current 3D scene coverage against this registry:

| Organ Registry ID | Sourced English Name | Present in 3D Model? | 3D Mesh / Node Name | Tris | Material | Quality (1-5) | Audit Finding / Status |
| :--- | :--- | :---: | :--- | :---: | :--- | :---: | :--- |
| `heart` | Heart | **YES** | `heart` (16 submeshes: `lv`, `rv`, `ra`, `la`, valves, vessels) | 17,892 | PBR Principled | 3.5 | Detailed 4-chamber cardiovascular slice; scale unapplied; zero UVs |
| `brain` | Brain | **NO** | None (GAP) | 0 | None | N/A | Full 2D SVG support present; 3D torso integration pending |
| `thyroid` | Thyroid Gland | **NO** | None (GAP) | 0 | None | N/A | Full 2D SVG support present; 3D torso integration pending |
| `lungs` | Lungs & Bronchi | **NO** | None (GAP) | 0 | None | N/A | Full 2D SVG support present; 3D torso integration pending |
| `liver` | Liver | **NO** | None (GAP) | 0 | None | N/A | Full 2D SVG support present; 3D torso integration pending |
| `gallbladder` | Gallbladder | **NO** | None (GAP) | 0 | None | N/A | Full 2D SVG support present; 3D torso integration pending |
| `pancreas` | Pancreas | **NO** | None (GAP) | 0 | None | N/A | Full 2D SVG support present; 3D torso integration pending |
| `stomach` | Stomach | **NO** | None (GAP) | 0 | None | N/A | Full 2D SVG support present; 3D torso integration pending |
| `spleen` | Spleen | **NO** | None (GAP) | 0 | None | N/A | Full 2D SVG support present; 3D torso integration pending |
| `kidneys` | Kidneys | **NO** | None (GAP) | 0 | None | N/A | Full 2D SVG support present; 3D torso integration pending |
| `adrenals` | Adrenal Glands | **NO** | None (GAP) | 0 | None | N/A | Full 2D SVG support present; 3D torso integration pending |
| `intestines` | Small & Large Intestines | **NO** | None (GAP) | 0 | None | N/A | Full 2D SVG support present; 3D torso integration pending |
| `bladder` | Urinary Bladder | **NO** | None (GAP) | 0 | None | N/A | Full 2D SVG support present; 3D torso integration pending |

---

## 5. Contact Sheet Renders & Visual Critique

Contact sheet rendered via Blender headless (EEVEE engine, studio sun lighting, 800x800 RGBA):

| Angle | View Name | Render Output File |
| :---: | :--- | :--- |
| **000°** | Anterior (Frontal) | [`contact_000_anterior.png`](contact_sheet/contact_000_anterior.png) |
| **045°** | Anterior-Left (Anterolateral) | [`contact_045_anterior_left.png`](contact_sheet/contact_045_anterior_left.png) |
| **090°** | Left Lateral | [`contact_090_left_lateral.png`](contact_sheet/contact_090_left_lateral.png) |
| **135°** | Posterior-Left (Posterolateral) | [`contact_135_posterior_left.png`](contact_sheet/contact_135_posterior_left.png) |
| **180°** | Posterior (Dorsal) | [`contact_180_posterior.png`](contact_sheet/contact_180_posterior.png) |
| **225°** | Posterior-Right | [`contact_225_posterior_right.png`](contact_sheet/contact_225_posterior_right.png) |
| **270°** | Right Lateral | [`contact_270_right_lateral.png`](contact_sheet/contact_270_right_lateral.png) |
| **315°** | Anterior-Right | [`contact_315_anterior_right.png`](contact_sheet/contact_315_anterior_right.png) |

### Visual Critique
1. **Cardiac Anatomy**: The internal 4-chamber anatomy, great vessels (aortic arch, pulmonary trunk, venae cavae), and coronary vasculature are clearly differentiated with appropriate anatomical relationships. The aortic valve and conduction nodes (SA/AV) are precisely located at the junction of the superior vena cava / right atrium and interatrial septum.
2. **Defect - Scale Anomaly**: Due to unapplied object transformations and vertex offset artifacts in `lv` and `rv`, camera positioning in standard glTF viewers requires manual matrix compensation. Standardizing vertex coordinates to metric torso coordinates is essential.
3. **Defect - Missing UVs & Ambient Occlusion**: All meshes have 0 UV channels. Without UV coordinates, procedural textures, micro-bump, and baked ambient occlusion (AO) cannot be mapped in Three.js or WebGL.
4. **Defect - Visceral Organ Gaps**: The current 3D asset represents the cardiovascular slice (`cardio_heart.blend`). The remaining 12 visceral organs (`brain`, `lungs`, `liver`, `kidneys`, etc.) are actively managed via the interactive 2D SVG Body Map (`InteractiveBodyMap2D.tsx`) which features complete coverage, bidirectional synchronization, and WCAG AAA compliance.
