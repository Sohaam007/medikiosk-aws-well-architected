# MODEL-01: UPGRADE THE EXISTING 3D BODY MODEL (do NOT rebuild it)

## Principle
The model is mostly present. Your job is: audit, fix, upgrade, verify. Every
change must be reproducible by script (scripts/model/) so I can rerun it.
Copy the originals to assets/original/ before touching anything.

## FORBIDDEN (these are the "lame model" traps)
1. Building organs from spheres, boxes, capsules, or any procedural primitive.
2. Replacing the model with a different one, or downloading anything without
   checking its license.
3. Renaming, deleting, merging, or re-parenting organ nodes. Selection and the
   organ registry depend on the exact names. If a rename is truly needed, add an
   alias map and tell me.
4. Flattening the hierarchy. Every organ stays a separate, named node.
5. Unlit or flat materials (MeshBasicMaterial, untextured gray, default lights).
6. Mirroring or flipping anything. Left/right errors are the #1 anatomical bug.
7. Deleting or weakening a failing check to get a green result.
8. Judging quality from code. You must LOOK at your own screenshots.

## M0. AUDIT (change nothing)
Use Blender headless (`blender -b <file> --python <script>`), `gltf-transform
inspect`, `npx gltf-validator`, and a scene-traversal dump in the browser.
Write /docs/qa/model-audit.md with: file paths and formats, file size, triangle
count (total and per mesh), node tree, mesh names, materials (type, maps,
colors), textures (resolution, format), UV presence, normals (flipped or
inconsistent?), units and up-axis, origins/pivots, animations, compression
(Draco/meshopt/KTX2), the loader code path, and the license/source of the model.
Then an organ completeness table against the registry list:
Organ | Present? | Mesh name | Tris | Material | Quality 1-5 | Problems
Organs not present are GAPS (see M6).
Render a contact sheet of the CURRENT model: 8 angles x (opaque, ghosted skin,
organs only). Save the screenshots, look at them, and write an honest critique.

## M1. QUALITY RUBRIC (score before and after, from screenshots)
Score each 1-5; the target is 4 or higher on all. Max 3 improvement loops.
1. Anatomical placement and proportion
2. Surface quality: smooth shading, no visible faceting at default zoom
3. Material realism: organ-specific color, roughness, wet/serous look
4. Lighting and depth: key/fill/rim, environment map, ambient occlusion
5. Layering clarity: skin/skeleton/organs, no z-fighting or sorting glitches
6. Selection feedback: outline/glow, other organs dimmed, labels
7. Motion: subtle breathing and heartbeat, nothing distracting
8. Performance: see M5 budgets
9. Cohesion with the app's design tokens
10. Robustness: zero console errors, fallback works
If anything is still below 4 after 3 loops, report it. Never inflate a score.

## M2. FIX THE ASSETS (scripted, in Blender headless)
- Apply scale and rotation. Units are metres. glTF is Y-up (Blender is Z-up), so
  export with "+Y Up". Record the axis convention you find. The glTF convention
  is front of the body faces +Z, which puts the patient's RIGHT at -X. Confirm
  this against the model (the liver must end up on the patient's right); don't
  assume.
- Pivots: set each organ's origin to a meaningful center (for labels and camera
  focus) without moving it in world space.
- Normals: recalculate outward, fix flipped faces, smooth-shade by angle (no
  faceted organs, no shading seams).
- Topology: where organs look faceted, add a Subdivision modifier (level 1-2,
  applied) or remesh and then decimate carefully. Preserve names. Remove
  duplicate vertices, loose junk, and hidden internal debris, but never change
  the visible shape without noting it.
- Budgets (adjustable, tell me if you change them): high tier up to about 1.5M
  triangles, low tier up to about 300k. Produce both, via Decimate with the same
  node names.
- UVs: check every textured mesh has valid, non-overlapping UVs in 0-1.
  Smart-project only where UVs are missing.
- Bake ambient occlusion per organ group (1k-2k textures) or use vertex AO.
- Materials: PBR (Principled BSDF to glTF). Organ-specific stylized palette
  consistent with the UI theme (e.g. liver deep red-brown, kidneys darker
  red-brown, lungs pink-gray, heart red with pale vessels, spleen dark
  purple-red, stomach and intestines pink, gallbladder greenish, brain pink-gray).
  Roughness about 0.35-0.6; add clearcoat (KHR_materials_clearcoat) on moist
  surfaces; use sheen sparingly. Normal maps only if baked from real geometry,
  never random noise passed off as anatomy.
- Store each organ's registry ID in node `extras`.
- Export GLB: Draco or meshopt geometry, KTX2 (Basis) textures via
  gltf-transform. `gltf-validator` must report 0 errors. Outputs:
  assets/model/body.high.glb and body.low.glb.

## M3. ANATOMICAL VERIFICATION (automated, committed as tests)
Load the exported GLB, compute world-space bounding boxes per organ, and
assert (sources to be confirmed in the medical reference; derive left/right
from the axis convention you recorded in M2):
- Liver on the patient's right; spleen and stomach mostly on the left; heart
  slightly left of midline with the apex pointing left; aorta left of midline,
  IVC right of midline
- Vertical order: brain > thyroid > lungs/heart > liver/stomach/spleen/pancreas
  > kidneys > intestines > bladder
- Lungs lateral to the heart and above the diaphragm; kidneys posterior to
  the abdominal organs, the right usually slightly lower; pancreas behind the
  stomach; gallbladder beneath the liver, right side; bladder midline in the pelvis
- Every organ lies inside the torso bounds; organs don't interpenetrate unless
  the overlap is intended (vessels)
Output a PASS/FAIL table. For any FAIL, fix the transform or report it. Never
bend shapes to make a test pass without telling me.

## M4. WEB RENDERING UPGRADE (keep the repo's existing renderer stack)
- Loading: GLTFLoader + Draco/Meshopt decoder + KTX2Loader with locally served
  decoders (kiosks may be offline), a progress bar, an error boundary, and
  automatic fallback to the 2D view.
- Renderer: sRGB output color space, ACES (or AgX/Neutral) tone mapping with
  tuned exposure, antialiasing, pixel ratio clamped to min(devicePixelRatio, 2),
  correct texture color spaces (sRGB for color maps, linear for normal/roughness),
  anisotropy 8.
- Lighting: environment map (local HDR or RoomEnvironment through PMREM) plus
  key, fill, and rim lights. Use baked AO plus a soft contact shadow; avoid heavy
  real-time shadow maps.
- Layering: skin as a transparent shell with a fresnel/x-ray rim shader,
  depthWrite off, explicit renderOrder, polygonOffset to prevent z-fighting;
  skeleton toggle; opacity slider.
- Selection: outline (OutlinePass, selective bloom, or inverted hull), dim the
  rest of the organs to 15-30% opacity ("isolate" mode), and smooth damped camera
  focus on the organ's bounding sphere, with min/max distance and polar limits.
- Picking: use three-mesh-bvh for fast raycasting; full touch support; larger
  hit tolerance for small organs; ignore hidden layers; keep the keyboard organ
  list in sync.
- Labels: HTML overlays with leader lines, occlusion-aware, no overlaps, using
  the translated names from the registry.
- Motion: breathing (lungs/diaphragm about 1-2% scale), heartbeat (about 1 Hz,
  about 2-3% pulse), optional intestine ripple. All subtle, toggleable, and
  disabled under prefers-reduced-motion. Motion must not break picking.
- Report overlay: severity tint plus a pulsing halo, with icons/patterns (not
  color alone) and a legend.
- Efficiency: render on demand when idle, dispose resources on unmount, pick the
  low or high tier by device capability, handle webglcontextlost, and
  check for WebGL2 before loading.

## M5. EVIDENCE AND ITERATION
- Playwright captures a contact sheet: front, back, left, right, 3/4, top, a
  focus shot for EACH organ, and the states default / ghost / x-ray / selected /
  severity overlay. Produce before/after side-by-sides in /docs/qa/model/.
- Look at the screenshots yourself, score the rubric, fix, repeat (max 3 loops).
- Performance: headless SwiftShader is software rendering and gives
  meaningless fps. Don't judge speed from it. Report triangle count, draw calls,
  texture memory, and load time; measure real fps only in a headed browser with GPU
  and say how it was measured. Targets: 60 fps on a mid laptop, 30 fps on a
  low-end kiosk.

## M6. GAPS (organs missing from the model)
You cannot sculpt good anatomy from code. For each missing organ, list it and
propose a licensed source (check BodyParts3D, Z-Anatomy or similar; read the
actual license, including attribution and share-alike terms) or ask me to
provide one. Until sourced, show a visibly marked schematic placeholder (dashed
outline, tooltip "schematic"), set `modelQuality: placeholder` in the registry,
and list it in the final report. Never silently fake an organ.

## DELIVERABLES
Upgraded GLBs (high and low), scripts/model/ with a README, model-audit.md,
before/after rubric, anatomy tests, contact sheets, a LICENSES/attribution file,
and a final report: what changed, rubric scores, remaining issues, decisions I
must make.
