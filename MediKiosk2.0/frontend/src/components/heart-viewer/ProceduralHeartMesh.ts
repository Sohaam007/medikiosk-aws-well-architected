import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HEART_ANATOMY_DATA } from './heartAnatomyData.ts';

export type VisualizationMode = 'anatomical' | 'xray' | 'wireframe';

export interface ProceduralHeartOptions {
  clippingPlane?: THREE.Plane;
}

/**
 * Procedural Texture Generator for living myocardial tissue and vasculature.
 * Generates organic helical myofiber striations, fine subepicardial capillary
 * arborization, and broad satin-moist roughness maps (avoiding plastic glare).
 */
function createMyocardialTextures(): {
  myoBump: THREE.CanvasTexture;
  myoRoughness: THREE.CanvasTexture;
  myoColorDetail: THREE.CanvasTexture;
  vascularBump: THREE.CanvasTexture;
  adiposeBump: THREE.CanvasTexture;
} {
  // 1. Myocardial Striation & Micro-Fiber Bump Map
  const myoCanvas = document.createElement('canvas');
  myoCanvas.width = 512;
  myoCanvas.height = 512;
  const myoCtx = myoCanvas.getContext('2d');

  if (myoCtx) {
    const imgData = myoCtx.createImageData(512, 512);
    const data = imgData.data;

    for (let y = 0; y < 512; y++) {
      for (let x = 0; x < 512; x++) {
        const idx = (y * 512 + x) * 4;
        const striation = Math.sin(y * 0.28 + Math.sin(x * 0.05) * 2.4) * 0.34 + 0.5;
        const crossGrain = Math.sin((x * 0.8 + y * 0.55) * 0.14) * 0.14;
        const microGrain = Math.sin(x * 0.72) * Math.cos(y * 0.68) * 0.09;
        const val = Math.max(
          0,
          Math.min(255, Math.floor((striation + crossGrain + microGrain) * 255)),
        );

        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
    myoCtx.putImageData(imgData, 0, 0);
  }

  const myoBump = new THREE.CanvasTexture(myoCanvas);
  myoBump.wrapS = THREE.RepeatWrapping;
  myoBump.wrapT = THREE.RepeatWrapping;
  myoBump.repeat.set(4, 4);

  // 1b. Organic Epicardial Micro-Vascular & Myofiber Tonal Detail Map
  const detailCanvas = document.createElement('canvas');
  detailCanvas.width = 512;
  detailCanvas.height = 512;
  const detailCtx = detailCanvas.getContext('2d');
  if (detailCtx) {
    detailCtx.fillStyle = '#ead7d7';
    detailCtx.fillRect(0, 0, 512, 512);
    // Subtle helical myofiber tonal modulation (soft, natural variation)
    for (let i = 0; i < 64; i++) {
      const y = (i / 64) * 512;
      detailCtx.strokeStyle =
        i % 2 === 0 ? 'rgba(98, 22, 30, 0.09)' : 'rgba(248, 220, 220, 0.06)';
      detailCtx.lineWidth = 3;
      detailCtx.beginPath();
      detailCtx.moveTo(0, y);
      detailCtx.bezierCurveTo(170, y + 18, 340, y - 18, 512, y);
      detailCtx.stroke();
    }
    // Delicate branching sub-epicardial venules & arterioles
    for (let v = 0; v < 34; v++) {
      const sx = ((v * 97) % 460) + 26;
      const sy = ((v * 149) % 460) + 26;
      detailCtx.strokeStyle = v % 3 === 0 ? 'rgba(55, 45, 90, 0.14)' : 'rgba(115, 22, 32, 0.15)';
      detailCtx.lineWidth = 0.9;
      detailCtx.beginPath();
      detailCtx.moveTo(sx, sy);
      detailCtx.quadraticCurveTo(sx + 22, sy + 18, sx + 42, sy + 44);
      detailCtx.stroke();
      detailCtx.beginPath();
      detailCtx.moveTo(sx + 20, sy + 16);
      detailCtx.lineTo(sx + 34, sy + 8);
      detailCtx.stroke();
    }
  }
  const myoColorDetail = new THREE.CanvasTexture(detailCanvas);
  myoColorDetail.wrapS = THREE.RepeatWrapping;
  myoColorDetail.wrapT = THREE.RepeatWrapping;
  myoColorDetail.repeat.set(2, 2);
  myoColorDetail.colorSpace = THREE.SRGBColorSpace;

  // 2. Biological Satin Moist Roughness Map (0.40 - 0.58 range, eliminating plastic highlights)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const roughCtx = roughCanvas.getContext('2d');

  if (roughCtx) {
    const rImg = roughCtx.createImageData(256, 256);
    const rData = rImg.data;
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const idx = (y * 256 + x) * 4;
        const fluidPool = Math.sin(x * 0.065) * Math.cos(y * 0.065);
        const microVar = Math.sin(x * 0.31 + y * 0.27) * 0.2;
        const roughVal = Math.floor(110 + (fluidPool * 0.5 + 0.5) * 38 + microVar * 12);
        rData[idx] = roughVal;
        rData[idx + 1] = roughVal;
        rData[idx + 2] = roughVal;
        rData[idx + 3] = 255;
      }
    }
    roughCtx.putImageData(rImg, 0, 0);
  }

  const myoRoughness = new THREE.CanvasTexture(roughCanvas);
  myoRoughness.wrapS = THREE.RepeatWrapping;
  myoRoughness.wrapT = THREE.RepeatWrapping;
  myoRoughness.repeat.set(3, 3);

  // 3. Vascular Smooth Muscle Elastic Lamellae Bump Map (Aorta, Pulmonary Artery)
  const vascCanvas = document.createElement('canvas');
  vascCanvas.width = 256;
  vascCanvas.height = 256;
  const vascCtx = vascCanvas.getContext('2d');

  if (vascCtx) {
    const vImg = vascCtx.createImageData(256, 256);
    const vData = vImg.data;
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const idx = (y * 256 + x) * 4;
        const ring = Math.sin(y * 0.32) * 0.14 + Math.cos(x * 0.18) * 0.05 + 0.5;
        const vVal = Math.floor(ring * 255);
        vData[idx] = vVal;
        vData[idx + 1] = vVal;
        vData[idx + 2] = vVal;
        vData[idx + 3] = 255;
      }
    }
    vascCtx.putImageData(vImg, 0, 0);
  }

  const vascularBump = new THREE.CanvasTexture(vascCanvas);
  vascularBump.wrapS = THREE.RepeatWrapping;
  vascularBump.wrapT = THREE.RepeatWrapping;
  vascularBump.repeat.set(2, 6);

  // 4. Epicardial Adipose Lobular Bump Map (Sulcus fat pads)
  const fatCanvas = document.createElement('canvas');
  fatCanvas.width = 256;
  fatCanvas.height = 256;
  const fatCtx = fatCanvas.getContext('2d');

  if (fatCtx) {
    const fImg = fatCtx.createImageData(256, 256);
    const fData = fImg.data;
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const idx = (y * 256 + x) * 4;
        const nodule =
          (Math.sin(x * 0.22) * Math.cos(y * 0.22) + Math.sin(x * 0.44 + y * 0.44) * 0.45) * 0.45 +
          0.5;
        const fVal = Math.floor(Math.max(0, Math.min(255, nodule * 255)));
        fData[idx] = fVal;
        fData[idx + 1] = fVal;
        fData[idx + 2] = fVal;
        fData[idx + 3] = 255;
      }
    }
    fatCtx.putImageData(fImg, 0, 0);
  }

  const adiposeBump = new THREE.CanvasTexture(fatCanvas);
  adiposeBump.wrapS = THREE.RepeatWrapping;
  adiposeBump.wrapT = THREE.RepeatWrapping;
  adiposeBump.repeat.set(4, 4);

  return { myoBump, myoRoughness, myoColorDetail, vascularBump, adiposeBump };
}

/**
 * Generates an organically tapering vessel geometry along a CatmullRomCurve3
 * by modulating cross-sectional radius along normalized curve progress `t in [0, 1]`.
 */
function createTaperedTubeGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radialSegments: number,
  radiusAtT: (t: number) => number,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, pt);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = Math.max(0.004, radiusAtT(t));

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      vertex.x = pt.x + r * normal.x;
      vertex.y = pt.y + r * normal.y;
      vertex.z = pt.z + r * normal.z;

      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(t, j / radialSegments);
    }
  }

  for (let j = 1; j <= tubularSegments; j++) {
    for (let i = 1; i <= radialSegments; i++) {
      const a = (radialSegments + 1) * (j - 1) + (i - 1);
      const b = (radialSegments + 1) * j + (i - 1);
      const c = (radialSegments + 1) * j + i;
      const d = (radialSegments + 1) * (j - 1) + i;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

interface ClippingAwareGroup extends THREE.Group {
  isClippingGroup: true;
  clippingPlanes: THREE.Plane[];
  enabled: boolean;
  clipIntersection: boolean;
  clipShadows: boolean;
}

function createClippingAwareGroup(name: string): ClippingAwareGroup {
  const group = new THREE.Group() as ClippingAwareGroup;
  group.name = name;
  group.isClippingGroup = true;
  group.clippingPlanes = [];
  group.enabled = true;
  group.clipIntersection = false;
  group.clipShadows = true;
  return group;
}

interface GlbMeshExplodeEntry {
  mesh: THREE.Mesh;
  origPos: THREE.Vector3;
  radialDir: THREE.Vector3;
}

interface TissueMaterialDefaults {
  color: THREE.Color;
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
}

export class ProceduralHeartMesh {
  public rootGroup: THREE.Group;
  private rootClipGroup: ClippingAwareGroup;
  private exteriorClipGroup: ClippingAwareGroup;
  public subMeshMap: Map<string, THREE.Group>;
  public materialsMap: Map<string, THREE.MeshPhysicalMaterial[]>;
  private tissueMaterialDefaults: WeakMap<THREE.MeshPhysicalMaterial, TissueMaterialDefaults> =
    new WeakMap();
  private originalPositions: Map<string, THREE.Vector3>;
  private proceduralExplodeGuidesGroup: THREE.Group | null = null;
  private customGlbGroup: THREE.Group | null = null;
  private baseGlbScale: number = 1.0;
  private animationMixer: THREE.AnimationMixer | null = null;
  private glbSubMeshMap: Map<string, THREE.Object3D> = new Map();
  private glbAllMeshes: GlbMeshExplodeEntry[] = [];
  private glbExplodeCutawayGroup: THREE.Group | null = null;
  private glbOriginalPositions: Map<string, THREE.Vector3> = new Map();
  private glbOriginalScales: Map<string, THREE.Vector3> = new Map();
  private glbOriginalRotations: Map<string, THREE.Euler> = new Map();
  private glbMaterialDefaults: WeakMap<
    THREE.Material,
    { transparent: boolean; opacity: number; depthWrite: boolean; wireframe: boolean }
  > = new WeakMap();
  private glbSelectionBeacon: THREE.Group | null = null;
  private currentMode: VisualizationMode = 'anatomical';
  private currentExplodeAmount: number = 0;
  private highlightedId: string | null = null;
  private clippingPlane: THREE.Plane | null = null;
  private activeGlbLocalBounds: THREE.Box3 = new THREE.Box3();

  // Internal Valvular & Cutaway Geometry
  public valvesGroup: THREE.Group | null = null;
  private mitralLeafletAnterior: THREE.Group | null = null;
  private mitralLeafletPosterior: THREE.Group | null = null;
  private tricuspidLeafletAnt: THREE.Group | null = null;
  private tricuspidLeafletPost: THREE.Group | null = null;
  private tricuspidLeafletSept: THREE.Group | null = null;
  private aorticCuspLeft: THREE.Group | null = null;
  private aorticCuspRight: THREE.Group | null = null;
  private aorticCuspPost: THREE.Group | null = null;
  private pulmonaryCuspAnt: THREE.Group | null = null;
  private pulmonaryCuspLeft: THREE.Group | null = null;
  private pulmonaryCuspRight: THREE.Group | null = null;
  private isCutawayActive: boolean = false;
  // Normal points posteriorly (-Z) so the anterior (+Z) wall facing the camera is sliced away
  private cutawayClippingPlane: THREE.Plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.16);
  private currentValveState = {
    mitralOpen: true,
    aorticOpen: false,
    tricuspidOpen: true,
    pulmonaryOpen: false,
    isSystole: false,
  };

  // Cardiac Conduction System (SA -> Internodal/Bachmann -> AV -> His -> Purkinje)
  private conductionGroup: THREE.Group | null = null;
  private saNodeMat: THREE.MeshPhysicalMaterial | null = null;
  private atrialTractMat: THREE.MeshPhysicalMaterial | null = null;
  private avNodeMat: THREE.MeshPhysicalMaterial | null = null;
  private hisBundleMat: THREE.MeshPhysicalMaterial | null = null;
  private purkinjeMat: THREE.MeshPhysicalMaterial | null = null;
  private saImpulseOrb: THREE.Mesh | null = null;
  private lvImpulseOrb: THREE.Mesh | null = null;
  private rvImpulseOrb: THREE.Mesh | null = null;
  private atrialWaveSpline: THREE.CatmullRomCurve3 | null = null;
  private lvPurkinjeSpline: THREE.CatmullRomCurve3 | null = null;
  private rvPurkinjeSpline: THREE.CatmullRomCurve3 | null = null;
  private conductionTempVec = new THREE.Vector3();

  // Procedural Textures
  private textures: {
    myoBump: THREE.CanvasTexture;
    myoRoughness: THREE.CanvasTexture;
    myoColorDetail: THREE.CanvasTexture;
    vascularBump: THREE.CanvasTexture;
    adiposeBump: THREE.CanvasTexture;
  };

  constructor(options?: ProceduralHeartOptions) {
    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'ProceduralHeartRoot';
    this.rootClipGroup = createClippingAwareGroup('HeartRootClippingGroup');
    this.exteriorClipGroup = createClippingAwareGroup('HeartExteriorClippingGroup');
    // Keep as sibling ClippingGroups under rootGroup so Three.js WebGPU ClippingContext
    // updates cacheKey independently when either Slice or Cutaway toggles dynamically.
    this.rootGroup.add(this.rootClipGroup);
    this.rootGroup.add(this.exteriorClipGroup);

    this.subMeshMap = new Map();
    this.materialsMap = new Map();
    this.originalPositions = new Map();

    if (options?.clippingPlane) {
      this.clippingPlane = options.clippingPlane;
    }

    // Initialize high-fidelity procedural PBR textures
    this.textures = createMyocardialTextures();

    // Physiological cardiac axis: Tilted ~42° to the anatomical left and anteriorly
    this.rootGroup.rotation.z = -0.16;
    this.rootGroup.rotation.y = 0.24;
    this.rootGroup.rotation.x = 0.10;

    this.buildAnatomicalSubMeshes();
    this.buildCardiacConductionSystem();
    this.buildGlbSelectionBeacon();
  }

  private registerMaterial(structureId: string, material: THREE.MeshPhysicalMaterial) {
    if (!this.materialsMap.has(structureId)) {
      this.materialsMap.set(structureId, []);
    }
    if (this.clippingPlane) {
      material.clippingPlanes = [this.clippingPlane];
      material.clipShadows = true;
    }
    if (!this.tissueMaterialDefaults.has(material)) {
      this.tissueMaterialDefaults.set(material, {
        color: material.color.clone(),
        roughness: material.roughness,
        metalness: material.metalness,
        clearcoat: material.clearcoat,
        clearcoatRoughness: material.clearcoatRoughness,
      });
    }
    this.materialsMap.get(structureId)!.push(material);
  }

  /**
   * Biological Satin / Moist Myocardial Tissue PBR Material
   * Tuned for realistic pericardial tissue sheen without harsh plastic specular blobs.
   */
  private createTissueMaterial(
    baseColorHex: string,
    options?: {
      roughness?: number;
      clearcoat?: number;
      clearcoatRoughness?: number;
      bumpType?: 'myocardium' | 'vascular' | 'adipose' | 'none';
      bumpScale?: number;
      sheenColorHex?: string;
      sheen?: number;
    },
  ): THREE.MeshPhysicalMaterial {
    const roughness = options?.roughness ?? 0.48;
    const clearcoat = options?.clearcoat ?? 0.34;
    const clearcoatRoughness = options?.clearcoatRoughness ?? 0.34;
    const bumpType = options?.bumpType ?? 'myocardium';
    const bumpScale = options?.bumpScale ?? 0.018;
    const sheenColorHex = options?.sheenColorHex ?? '#d4747a';
    const sheen = options?.sheen ?? 0.42;

    let bumpMap: THREE.CanvasTexture | null = null;
    let roughnessMap: THREE.CanvasTexture | null = null;
    let colorMap: THREE.CanvasTexture | null = null;

    if (bumpType === 'myocardium') {
      bumpMap = this.textures.myoBump;
      roughnessMap = this.textures.myoRoughness;
      colorMap = this.textures.myoColorDetail;
    } else if (bumpType === 'vascular') {
      bumpMap = this.textures.vascularBump;
    } else if (bumpType === 'adipose') {
      bumpMap = this.textures.adiposeBump;
    }

    const matParams: THREE.MeshPhysicalMaterialParameters = {
      color: new THREE.Color(baseColorHex),
      roughness,
      metalness: 0.02,
      clearcoat,
      clearcoatRoughness,
      reflectivity: 0.44,
      ior: 1.40,
      side: THREE.DoubleSide,
      bumpScale,
      sheen,
      sheenColor: new THREE.Color(sheenColorHex),
      sheenRoughness: 0.56,
    };
    if (colorMap) matParams.map = colorMap;
    if (roughnessMap) matParams.roughnessMap = roughnessMap;
    if (bumpMap) matParams.bumpMap = bumpMap;

    const mat = new THREE.MeshPhysicalMaterial(matParams);

    return mat;
  }

  private buildAnatomicalSubMeshes() {
    // 1. LEFT VENTRICLE (LV) - Sculpted thick conical apex tilted leftward & anteriorly
    const lvGroup = new THREE.Group();
    lvGroup.name = 'lv';
    lvGroup.userData = { structureId: 'lv', name: HEART_ANATOMY_DATA.lv.name };

    const lvGeo = new THREE.SphereGeometry(1.04, 64, 56);
    const lvPos = lvGeo.attributes.position;

    for (let i = 0; i < lvPos.count; i++) {
      let x = lvPos.getX(i);
      let y = lvPos.getY(i);
      let z = lvPos.getZ(i);

      // Smooth conical narrowing below mid-ventricle toward cardiac apex
      if (y < 0.1) {
        const t = Math.min(1, (0.1 - y) / 1.14);
        const cone = 1.0 - Math.pow(t, 1.35) * 0.78;
        x *= cone;
        z *= cone * 0.96;
        // Anatomical apical tilt toward left (-X) and anterior (+Z)
        x -= Math.pow(t, 1.2) * 0.42;
        z += Math.pow(t, 1.15) * 0.20;
        // Helical myocardial torsion
        const twist = t * 0.32;
        const cosA = Math.cos(twist);
        const sinA = Math.sin(twist);
        const rx = x * cosA - z * sinA;
        const rz = x * sinA + z * cosA;
        x = rx;
        z = rz;
      } else {
        // Taper subtly into mitral/aortic base ring
        const topT = (y - 0.1) / 0.94;
        const baseTaper = 1.0 - topT * 0.22;
        x *= baseTaper * 1.04;
        z *= baseTaper * 0.94;
      }

      // Flatten posterior-inferior diaphragmatic surface slightly
      if (y < -0.15 && z < 0) {
        z *= 0.84;
      }
      // Medial septal flattening so LV and RV nest organically along the sulcus
      if (x > 0.22) {
        x = 0.22 + (x - 0.22) * 0.56;
      }
      // Subtle organic epicardial surface undulation
      const surfaceRipple =
        Math.sin(y * 5.2 + x * 4.0) * 0.014 + Math.cos(z * 6.0 - y * 3.5) * 0.010;
      x += x * surfaceRipple;
      z += z * surfaceRipple;

      lvPos.setXYZ(i, x, y * 1.32, z);
    }
    lvGeo.computeVertexNormals();

    const lvMat = this.createTissueMaterial('#7d2428', {
      roughness: 0.46,
      clearcoat: 0.34,
      clearcoatRoughness: 0.34,
      bumpType: 'myocardium',
      bumpScale: 0.018,
      sheenColorHex: '#c9656e',
    });
    this.registerMaterial('lv', lvMat);

    const lvMesh = new THREE.Mesh(lvGeo, lvMat);
    lvMesh.position.set(-0.28, -0.44, 0.06);
    lvMesh.castShadow = true;
    lvMesh.receiveShadow = true;
    lvMesh.userData = { structureId: 'lv' };
    lvGroup.add(lvMesh);

    this.subMeshMap.set('lv', lvGroup);
    this.exteriorClipGroup.add(lvGroup);

    // 2. RIGHT VENTRICLE (RV) - Crescentic anterior wrap + conus arteriosus infundibulum
    const rvGroup = new THREE.Group();
    rvGroup.name = 'rv';
    rvGroup.userData = { structureId: 'rv', name: HEART_ANATOMY_DATA.rv.name };

    const rvGeo = new THREE.SphereGeometry(0.88, 56, 48);
    const rvPos = rvGeo.attributes.position;

    for (let i = 0; i < rvPos.count; i++) {
      let x = rvPos.getX(i);
      let y = rvPos.getY(i);
      let z = rvPos.getZ(i);

      // Crescentic wrap around LV anterior face, thinning toward apex
      if (y < 0) {
        const t = Math.min(1, -y / 0.88);
        x *= 1.0 - Math.pow(t, 1.25) * 0.62;
        z *= 1.0 - Math.pow(t, 1.2) * 0.56;
        x -= t * 0.18;
      }

      // Concave posterior/medial margin hugging the interventricular septum
      if (z < 0 && x < 0.2) {
        z *= 0.48;
      }

      // Superior infundibulum (conus arteriosus) funnel rising smoothly toward pulmonary valve
      if (y > 0.25) {
        const infT = (y - 0.25) / 0.63;
        x -= infT * 0.28;
        z += infT * 0.14;
        x *= 1.0 - infT * 0.36;
        z *= 1.0 - infT * 0.28;
        y += infT * 0.22;
      }

      // Diaphragmatic flattening along inferior acute margin
      if (y < -0.35) {
        y = -0.35 + (y + 0.35) * 0.78;
      }

      const ripple = Math.sin(x * 5.0 + y * 4.5) * 0.012;
      rvPos.setXYZ(i, x * 1.08 + ripple, y * 1.12, z * 0.82);
    }
    rvGeo.computeVertexNormals();

    const rvMat = this.createTissueMaterial('#6e282e', {
      roughness: 0.48,
      clearcoat: 0.32,
      clearcoatRoughness: 0.36,
      bumpType: 'myocardium',
      bumpScale: 0.017,
      sheenColorHex: '#c46c74',
    });
    this.registerMaterial('rv', rvMat);

    const rvMesh = new THREE.Mesh(rvGeo, rvMat);
    rvMesh.position.set(0.32, -0.32, 0.38);
    rvMesh.rotation.y = -0.22;
    rvMesh.castShadow = true;
    rvMesh.receiveShadow = true;
    rvMesh.userData = { structureId: 'rv' };
    rvGroup.add(rvMesh);

    this.subMeshMap.set('rv', rvGroup);
    this.exteriorClipGroup.add(rvGroup);

    // 3. RIGHT ATRIUM (RA) - Venous sinus chamber + scalloped anterior right auricle
    const raGroup = new THREE.Group();
    raGroup.name = 'ra';
    raGroup.userData = { structureId: 'ra', name: HEART_ANATOMY_DATA.ra.name };

    const raGeo = new THREE.SphereGeometry(0.68, 44, 40);
    const raPos = raGeo.attributes.position;

    for (let i = 0; i < raPos.count; i++) {
      let x = raPos.getX(i);
      let y = raPos.getY(i);
      let z = raPos.getZ(i);

      // Right atrial appendage (auricle) sweeping medially & anteriorly over aortic root
      if (z > 0.08 && y > -0.15) {
        const aurT = Math.min(1, z / 0.68);
        x -= aurT * 0.24;
        z += aurT * 0.22;
        y += aurT * 0.08;
        // Subtle pectinate scallop ridges along auricle margin
        x += Math.sin(y * 14) * 0.018 * aurT;
      }
      // Sulcus terminalis indentation separating sinus venarum from trabeculated atrium
      if (x > 0.28 && Math.abs(z) < 0.24) {
        x *= 0.94;
      }
      raPos.setXYZ(i, x * 1.02, y * 1.08, z * 0.94);
    }
    raGeo.computeVertexNormals();

    const raMat = this.createTissueMaterial('#465378', {
      roughness: 0.50,
      clearcoat: 0.30,
      clearcoatRoughness: 0.38,
      bumpType: 'myocardium',
      bumpScale: 0.015,
      sheenColorHex: '#7d92c4',
    });
    this.registerMaterial('ra', raMat);

    const raMesh = new THREE.Mesh(raGeo, raMat);
    raMesh.position.set(0.76, 0.42, 0.14);
    raMesh.castShadow = true;
    raMesh.userData = { structureId: 'ra' };
    raGroup.add(raMesh);

    this.subMeshMap.set('ra', raGroup);
    this.exteriorClipGroup.add(raGroup);

    // 4. LEFT ATRIUM (LA) - Smooth posterior pulmonary confluence + curved left auricle
    const laGroup = new THREE.Group();
    laGroup.name = 'la';
    laGroup.userData = { structureId: 'la', name: HEART_ANATOMY_DATA.la.name };

    const laGeo = new THREE.SphereGeometry(0.65, 44, 40);
    const laPos = laGeo.attributes.position;

    for (let i = 0; i < laPos.count; i++) {
      let x = laPos.getX(i);
      let y = laPos.getY(i);
      let z = laPos.getZ(i);

      // Transverse posterior dome receiving 4 pulmonary veins
      if (z < 0) {
        x *= 1.14;
        z *= 1.12;
      }
      // Left atrial appendage (LAA) curving anteriorly beside pulmonary trunk
      if (z > 0.12 && x < -0.05) {
        const laaT = Math.min(1, z / 0.65);
        x -= laaT * 0.28;
        z += laaT * 0.32;
        y -= laaT * 0.08;
        y += Math.sin(z * 12) * 0.016 * laaT;
      }
      laPos.setXYZ(i, x * 1.06, y * 0.92, z * 1.0);
    }
    laGeo.computeVertexNormals();

    const laMat = this.createTissueMaterial('#862c31', {
      roughness: 0.48,
      clearcoat: 0.32,
      clearcoatRoughness: 0.35,
      bumpType: 'myocardium',
      bumpScale: 0.015,
      sheenColorHex: '#c96f76',
    });
    this.registerMaterial('la', laMat);

    const laMesh = new THREE.Mesh(laGeo, laMat);
    laMesh.position.set(-0.44, 0.56, -0.36);
    laMesh.castShadow = true;
    laMesh.userData = { structureId: 'la' };
    laGroup.add(laMesh);

    this.subMeshMap.set('la', laGroup);
    this.exteriorClipGroup.add(laGroup);

    // 5. ASCENDING AORTA & AORTIC ARCH - Tapered elastic trunk + 3 supra-aortic branches
    const aortaGroup = new THREE.Group();
    aortaGroup.name = 'aorta';
    aortaGroup.userData = { structureId: 'aorta', name: HEART_ANATOMY_DATA.aorta.name };

    const aortaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.22, 0.06), // Sinuses of Valsalva root
      new THREE.Vector3(0.06, 0.88, 0.12), // Ascending aorta
      new THREE.Vector3(-0.02, 1.48, -0.02), // Arch crest
      new THREE.Vector3(-0.36, 1.44, -0.30), // Distal arch
      new THREE.Vector3(-0.52, 0.84, -0.52), // Descending thoracic aorta
      new THREE.Vector3(-0.48, -0.18, -0.62),
    ]);

    const aortaGeo = createTaperedTubeGeometry(aortaCurve, 64, 28, (t) => {
      // Bulbous Sinuses of Valsalva root -> cylindrical ascending arch -> gradual descending taper
      if (t < 0.14) return 0.36 + Math.sin((t / 0.14) * Math.PI) * 0.045;
      if (t < 0.55) return 0.33 - (t - 0.14) * 0.06;
      return 0.305 - (t - 0.55) * 0.15;
    });
    const aortaMat = this.createTissueMaterial('#9e2b2f', {
      roughness: 0.42,
      clearcoat: 0.38,
      clearcoatRoughness: 0.30,
      bumpType: 'vascular',
      bumpScale: 0.010,
      sheenColorHex: '#e5999b',
    });
    this.registerMaterial('aorta', aortaMat);

    const aortaMesh = new THREE.Mesh(aortaGeo, aortaMat);
    aortaMesh.castShadow = true;
    aortaMesh.userData = { structureId: 'aorta' };
    aortaGroup.add(aortaMesh);

    // 3 Supra-aortic Arch Branches with flared ostia and distal taper
    const archBranches: Array<{ pts: [number, number, number][]; rBase: number; rTip: number }> = [
      {
        // Brachiocephalic trunk
        pts: [
          [0.02, 1.42, 0.04],
          [0.15, 1.80, 0.02],
          [0.21, 2.12, -0.04],
        ],
        rBase: 0.125,
        rTip: 0.088,
      },
      {
        // Left common carotid artery
        pts: [
          [-0.15, 1.46, -0.10],
          [-0.17, 1.88, -0.11],
          [-0.18, 2.16, -0.13],
        ],
        rBase: 0.102,
        rTip: 0.072,
      },
      {
        // Left subclavian artery
        pts: [
          [-0.31, 1.43, -0.24],
          [-0.38, 1.85, -0.26],
          [-0.43, 2.12, -0.29],
        ],
        rBase: 0.098,
        rTip: 0.068,
      },
    ];
    for (const br of archBranches) {
      const brCurve = new THREE.CatmullRomCurve3(br.pts.map((p) => new THREE.Vector3(...p)));
      const brGeo = createTaperedTubeGeometry(brCurve, 22, 18, (t) => {
        const flare = t < 0.18 ? (1 - t / 0.18) * 0.028 : 0;
        return THREE.MathUtils.lerp(br.rBase, br.rTip, t) + flare;
      });
      const brMesh = new THREE.Mesh(brGeo, aortaMat);
      brMesh.castShadow = true;
      brMesh.userData = { structureId: 'aorta' };
      aortaGroup.add(brMesh);
    }

    this.subMeshMap.set('aorta', aortaGroup);
    this.rootClipGroup.add(aortaGroup);

    // 6. PULMONARY ARTERY TRUNK & BIFURCATION - Tapered outflow & smooth hilar branches
    const paGroup = new THREE.Group();
    paGroup.name = 'pulmonary-artery';
    paGroup.userData = {
      structureId: 'pulmonary-artery',
      name: HEART_ANATOMY_DATA['pulmonary-artery'].name,
    };

    const paCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, 0.14, 0.46), // Conus arteriosus root
      new THREE.Vector3(0.06, 0.72, 0.46),
      new THREE.Vector3(-0.12, 1.08, 0.32),
      new THREE.Vector3(-0.24, 1.22, 0.08), // Bifurcation beneath aortic arch
    ]);
    const paGeo = createTaperedTubeGeometry(paCurve, 40, 24, (t) => {
      const rootFlare = t < 0.15 ? (1 - t / 0.15) * 0.035 : 0;
      return THREE.MathUtils.lerp(0.31, 0.25, t) + rootFlare;
    });
    const paMat = this.createTissueMaterial('#435b8f', {
      roughness: 0.44,
      clearcoat: 0.36,
      clearcoatRoughness: 0.32,
      bumpType: 'vascular',
      bumpScale: 0.010,
      sheenColorHex: '#93c5fd',
    });
    this.registerMaterial('pulmonary-artery', paMat);

    const paMesh = new THREE.Mesh(paGeo, paMat);
    paMesh.castShadow = true;
    paMesh.userData = { structureId: 'pulmonary-artery' };
    paGroup.add(paMesh);

    const paLeftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, 1.20, 0.08),
      new THREE.Vector3(-0.62, 1.16, -0.14),
      new THREE.Vector3(-1.12, 1.06, -0.32),
    ]);
    const paLeftMesh = new THREE.Mesh(
      createTaperedTubeGeometry(paLeftCurve, 24, 18, (t) => THREE.MathUtils.lerp(0.20, 0.145, t)),
      paMat,
    );
    paLeftMesh.userData = { structureId: 'pulmonary-artery' };
    paGroup.add(paLeftMesh);

    const paRightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.20, 1.20, 0.08),
      new THREE.Vector3(0.24, 1.14, -0.06),
      new THREE.Vector3(0.72, 1.08, -0.26),
      new THREE.Vector3(1.12, 0.98, -0.38),
    ]);
    const paRightMesh = new THREE.Mesh(
      createTaperedTubeGeometry(paRightCurve, 26, 18, (t) => THREE.MathUtils.lerp(0.21, 0.15, t)),
      paMat,
    );
    paRightMesh.userData = { structureId: 'pulmonary-artery' };
    paGroup.add(paRightMesh);

    this.subMeshMap.set('pulmonary-artery', paGroup);
    this.rootClipGroup.add(paGroup);

    // 7. SUPERIOR VENA CAVA (SVC) - Flared atrial confluence tapering gently upward
    const svcGroup = new THREE.Group();
    svcGroup.name = 'svc';
    svcGroup.userData = { structureId: 'svc', name: HEART_ANATOMY_DATA.svc.name };

    const svcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.74, 0.78, 0.08),
      new THREE.Vector3(0.78, 1.38, 0.02),
      new THREE.Vector3(0.82, 1.98, -0.04),
    ]);
    const svcGeo = createTaperedTubeGeometry(svcCurve, 28, 22, (t) => {
      const atrialFlare = t < 0.25 ? (1 - t / 0.25) * 0.055 : 0;
      return THREE.MathUtils.lerp(0.25, 0.20, t) + atrialFlare;
    });
    const svcMat = this.createTissueMaterial('#314470', {
      roughness: 0.48,
      clearcoat: 0.30,
      clearcoatRoughness: 0.36,
      bumpType: 'vascular',
      bumpScale: 0.009,
      sheenColorHex: '#60a5fa',
    });
    this.registerMaterial('svc', svcMat);

    const svcMesh = new THREE.Mesh(svcGeo, svcMat);
    svcMesh.castShadow = true;
    svcMesh.userData = { structureId: 'svc' };
    svcGroup.add(svcMesh);

    this.subMeshMap.set('svc', svcGroup);
    this.rootClipGroup.add(svcGroup);

    // 8. INFERIOR VENA CAVA (IVC)
    const ivcGroup = new THREE.Group();
    ivcGroup.name = 'ivc';
    ivcGroup.userData = { structureId: 'ivc', name: HEART_ANATOMY_DATA.ivc.name };

    const ivcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.70, 0.04, -0.14),
      new THREE.Vector3(0.68, -0.74, -0.22),
      new THREE.Vector3(0.66, -1.56, -0.30),
    ]);
    const ivcGeo = createTaperedTubeGeometry(ivcCurve, 28, 22, (t) => {
      const atrialFlare = t < 0.22 ? (1 - t / 0.22) * 0.045 : 0;
      return THREE.MathUtils.lerp(0.24, 0.21, t) + atrialFlare;
    });
    const ivcMat = this.createTissueMaterial('#2d3f69', {
      roughness: 0.49,
      clearcoat: 0.30,
      clearcoatRoughness: 0.36,
      bumpType: 'vascular',
      bumpScale: 0.009,
      sheenColorHex: '#60a5fa',
    });
    this.registerMaterial('ivc', ivcMat);

    const ivcMesh = new THREE.Mesh(ivcGeo, ivcMat);
    ivcMesh.castShadow = true;
    ivcMesh.userData = { structureId: 'ivc' };
    ivcGroup.add(ivcMesh);

    this.subMeshMap.set('ivc', ivcGroup);
    this.rootClipGroup.add(ivcGroup);

    // 9. PULMONARY VEINS - 4 tapering oxygenated vessels entering LA posterior dome
    const pvGroup = new THREE.Group();
    pvGroup.name = 'pulmonary-veins';
    pvGroup.userData = {
      structureId: 'pulmonary-veins',
      name: HEART_ANATOMY_DATA['pulmonary-veins'].name,
    };

    const pvMat = this.createTissueMaterial('#9b3034', {
      roughness: 0.45,
      clearcoat: 0.34,
      clearcoatRoughness: 0.34,
      bumpType: 'vascular',
      bumpScale: 0.010,
      sheenColorHex: '#fca5a5',
    });
    this.registerMaterial('pulmonary-veins', pvMat);

    const pvSpecs: Array<[number, number, number][]> = [
      [
        [-0.60, 0.72, -0.40],
        [-1.02, 0.84, -0.54],
        [-1.32, 0.90, -0.66],
      ],
      [
        [-0.58, 0.42, -0.46],
        [-1.00, 0.38, -0.64],
        [-1.30, 0.32, -0.76],
      ],
      [
        [-0.22, 0.74, -0.56],
        [0.32, 0.80, -0.68],
        [0.78, 0.84, -0.74],
      ],
      [
        [-0.20, 0.44, -0.62],
        [0.30, 0.41, -0.74],
        [0.75, 0.36, -0.82],
      ],
    ];
    for (const pts of pvSpecs) {
      const pvCurve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
      const pvGeo = createTaperedTubeGeometry(pvCurve, 18, 16, (t) =>
        THREE.MathUtils.lerp(0.125, 0.088, t),
      );
      const pvMesh = new THREE.Mesh(pvGeo, pvMat);
      pvMesh.userData = { structureId: 'pulmonary-veins' };
      pvGroup.add(pvMesh);
    }

    this.subMeshMap.set('pulmonary-veins', pvGroup);
    this.rootClipGroup.add(pvGroup);

    // 10. CORONARY CIRCULATION - Fine tapering epicardial LAD, LCX, RCA, PDA, GCV & sulcus fat
    const corGroup = new THREE.Group();
    corGroup.name = 'coronary-circulation';
    corGroup.userData = {
      structureId: 'coronary-circulation',
      name: HEART_ANATOMY_DATA['coronary-circulation'].name,
    };

    const corMat = this.createTissueMaterial('#b91c1c', {
      roughness: 0.38,
      clearcoat: 0.42,
      clearcoatRoughness: 0.28,
      bumpType: 'vascular',
      bumpScale: 0.008,
      sheenColorHex: '#f87171',
    });
    this.registerMaterial('coronary-circulation', corMat);

    const addTaperingCoronary = (
      pts: [number, number, number][],
      rStart: number,
      rEnd: number,
      mat: THREE.MeshPhysicalMaterial,
      segs = 32,
      structId = 'coronary-circulation',
    ) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
      const geo = createTaperedTubeGeometry(curve, segs, 12, (t) =>
        THREE.MathUtils.lerp(rStart, rEnd, t),
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData = { structureId: structId };
      corGroup.add(mesh);
    };

    // LAD + D1 + D2 nestled in anterior interventricular sulcus
    addTaperingCoronary(
      [
        [-0.06, 0.26, 0.48],
        [-0.02, -0.04, 0.64],
        [-0.07, -0.44, 0.72],
        [-0.20, -0.92, 0.65],
        [-0.44, -1.42, 0.44],
      ],
      0.042,
      0.012,
      corMat,
      44,
    );
    addTaperingCoronary(
      [
        [-0.07, -0.44, 0.72],
        [-0.32, -0.64, 0.66],
        [-0.58, -0.84, 0.52],
      ],
      0.028,
      0.009,
      corMat,
      18,
    );
    addTaperingCoronary(
      [
        [-0.20, -0.92, 0.65],
        [-0.38, -1.08, 0.58],
        [-0.54, -1.20, 0.48],
      ],
      0.024,
      0.008,
      corMat,
      16,
    );

    // LCX + OM1 encircling left AV groove
    addTaperingCoronary(
      [
        [-0.06, 0.26, 0.48],
        [-0.38, 0.20, 0.36],
        [-0.68, 0.14, 0.08],
        [-0.78, 0.04, -0.26],
        [-0.64, -0.22, -0.50],
      ],
      0.036,
      0.011,
      corMat,
      34,
    );
    addTaperingCoronary(
      [
        [-0.68, 0.14, 0.08],
        [-0.76, -0.24, 0.08],
        [-0.78, -0.68, 0.05],
      ],
      0.026,
      0.009,
      corMat,
      18,
    );

    // RCA + PDA encircling right AV groove to crux cordis
    addTaperingCoronary(
      [
        [0.15, 0.24, 0.42],
        [0.48, 0.18, 0.48],
        [0.68, -0.04, 0.38],
        [0.72, -0.42, 0.16],
        [0.66, -0.70, -0.14],
        [0.42, -0.88, -0.34],
      ],
      0.038,
      0.013,
      corMat,
      38,
    );
    addTaperingCoronary(
      [
        [0.42, -0.88, -0.34],
        [0.20, -1.06, -0.22],
        [-0.12, -1.26, -0.06],
        [-0.40, -1.39, 0.38],
      ],
      0.030,
      0.010,
      corMat,
      24,
    );

    // Great Cardiac Vein (deep venous slate-blue)
    const veinMat = this.createTissueMaterial('#1e3a6e', {
      roughness: 0.42,
      clearcoat: 0.36,
      clearcoatRoughness: 0.30,
      bumpType: 'vascular',
      bumpScale: 0.008,
      sheenColorHex: '#60a5fa',
    });
    this.registerMaterial('coronary-circulation', veinMat);

    addTaperingCoronary(
      [
        [-0.38, -1.32, 0.48],
        [-0.14, -0.84, 0.68],
        [-0.02, -0.38, 0.74],
        [0.01, 0.12, 0.56],
      ],
      0.016,
      0.036,
      veinMat,
      28,
    );

    // Subtle Subepicardial Sulcus Adipose Cushions (warm muted ochre, matte satin)
    const fatMat = this.createTissueMaterial('#b59461', {
      roughness: 0.62,
      clearcoat: 0.18,
      clearcoatRoughness: 0.45,
      bumpType: 'adipose',
      bumpScale: 0.020,
      sheenColorHex: '#e7d5a8',
      sheen: 0.25,
    });
    this.registerMaterial('coronary-circulation', fatMat);

    addTaperingCoronary(
      [
        [-0.04, 0.24, 0.49],
        [-0.01, -0.06, 0.65],
        [-0.06, -0.45, 0.73],
        [-0.19, -0.92, 0.66],
      ],
      0.062,
      0.028,
      fatMat,
      24,
    );
    addTaperingCoronary(
      [
        [0.15, 0.22, 0.43],
        [0.46, 0.16, 0.49],
        [0.66, -0.06, 0.39],
        [0.70, -0.42, 0.17],
      ],
      0.058,
      0.026,
      fatMat,
      20,
    );

    this.subMeshMap.set('coronary-circulation', corGroup);
    this.exteriorClipGroup.add(corGroup);

    // 11. Internal Valvular & Septal Architecture
    this.buildInternalValvesAndSeptum();

    // Store baseline resting positions for exploded dissection calculations
    for (const [id, group] of this.subMeshMap.entries()) {
      this.originalPositions.set(id, group.position.clone());
    }

    // Fine anatomical leader-line cues for procedural Explode mode
    this.buildProceduralExplodeGuides();
  }

  private buildProceduralExplodeGuides() {
    this.proceduralExplodeGuidesGroup = new THREE.Group();
    this.proceduralExplodeGuidesGroup.name = 'ProceduralExplodeGuides';
    this.proceduralExplodeGuidesGroup.visible = false;

    for (const [id, data] of Object.entries(HEART_ANATOMY_DATA)) {
      if (!this.subMeshMap.has(id)) continue;
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, 0),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(data.oxygenationStatus === 'deoxygenated' ? '#38bdf8' : '#fb7185'),
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      line.userData = { guideTargetId: id };
      this.proceduralExplodeGuidesGroup.add(line);
    }

    this.rootClipGroup.add(this.proceduralExplodeGuidesGroup);
  }

  /**
   * Internal Valvular & Septal Architecture
   * High-fidelity 3D functional valve leaflets (Mitral, Tricuspid, Aortic, Pulmonary)
   * with collagenous fibrous sheen, chordae tendineae, and interventricular septum.
   */
  private buildInternalValvesAndSeptum() {
    this.valvesGroup = new THREE.Group();
    this.valvesGroup.name = 'valvesGroup';

    // Fibrous Collagenous Annulus & Leaflet Material (Satin pearly sheen, no plastic glare)
    const valveMat = this.createTissueMaterial('#E2E8F0', {
      roughness: 0.36,
      clearcoat: 0.28,
      clearcoatRoughness: 0.32,
      bumpType: 'vascular',
      bumpScale: 0.008,
      sheenColorHex: '#F8FAFC',
      sheen: 0.35,
    });

    const chordaeMat = this.createTissueMaterial('#CBD5E1', {
      roughness: 0.38,
      clearcoat: 0.24,
      clearcoatRoughness: 0.36,
      bumpType: 'none',
      sheenColorHex: '#FFFFFF',
      sheen: 0.3,
    });

    const endocardiumMat = this.createTissueMaterial('#73192c', {
      roughness: 0.46,
      clearcoat: 0.32,
      clearcoatRoughness: 0.34,
      bumpType: 'myocardium',
      bumpScale: 0.016,
      sheenColorHex: '#c9656e',
    });

    const septumMat = this.createTissueMaterial('#7c222a', {
      roughness: 0.48,
      clearcoat: 0.30,
      clearcoatRoughness: 0.36,
      bumpType: 'myocardium',
      bumpScale: 0.018,
      sheenColorHex: '#be5b65',
    });

    // ------------------------------------------------------------------------
    // A. INTERVENTRICULAR SEPTUM (Sculpted organic muscular dividing wall)
    // ------------------------------------------------------------------------
    const septumGroup = new THREE.Group();
    septumGroup.name = 'interventricular-septum';
    const septumGeo = new THREE.SphereGeometry(0.66, 36, 32);
    const posAttr = septumGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      let x = posAttr.getX(i);
      const y = posAttr.getY(i);
      let z = posAttr.getZ(i);
      // Compress into a sculpted muscular wall bulging slightly toward RV (+X)
      x *= 0.22;
      const bulge = Math.cos(y * 1.4) * 0.07;
      x += bulge;
      if (y < -0.15) {
        const apexT = (-y - 0.15) / 0.51;
        z *= 1.0 - apexT * 0.48;
        x *= 1.0 - apexT * 0.32;
      }
      posAttr.setXYZ(i, x, y * 1.15, z * 0.92);
    }
    septumGeo.computeVertexNormals();
    const septumMesh = new THREE.Mesh(septumGeo, septumMat);
    septumMesh.position.set(0.0, -0.64, 0.08);
    septumMesh.userData = { structureId: 'interventricular-septum' };
    septumGroup.add(septumMesh);
    this.registerMaterial('interventricular-septum', septumMat);
    this.subMeshMap.set('interventricular-septum', septumGroup);
    this.valvesGroup.add(septumGroup);

    // ------------------------------------------------------------------------
    // B. MITRAL VALVE (Bicuspid AV valve: Anterior & Posterior leaflets)
    // ------------------------------------------------------------------------
    const mitralGroup = new THREE.Group();
    mitralGroup.name = 'mitral-valve';
    mitralGroup.position.set(-0.26, -0.05, 0.12);
    mitralGroup.rotation.x = 0.28;
    mitralGroup.rotation.z = -0.18;

    const mitralAnnulusGeo = new THREE.TorusGeometry(0.35, 0.034, 16, 32);
    const mitralAnnulus = new THREE.Mesh(mitralAnnulusGeo, valveMat);
    mitralAnnulus.userData = { structureId: 'mitral-valve' };
    mitralGroup.add(mitralAnnulus);

    this.mitralLeafletAnterior = new THREE.Group();
    this.mitralLeafletAnterior.position.set(0, 0.26, 0);
    const antLeafletGeo = new THREE.CylinderGeometry(0.30, 0.26, 0.018, 16, 1, false, 0, Math.PI);
    antLeafletGeo.rotateX(Math.PI / 2);
    const antLeafletMesh = new THREE.Mesh(antLeafletGeo, valveMat);
    antLeafletMesh.position.set(0, -0.14, 0);
    antLeafletMesh.userData = { structureId: 'mitral-valve' };
    this.mitralLeafletAnterior.add(antLeafletMesh);
    mitralGroup.add(this.mitralLeafletAnterior);

    this.mitralLeafletPosterior = new THREE.Group();
    this.mitralLeafletPosterior.position.set(0, -0.26, 0);
    const postLeafletGeo = new THREE.CylinderGeometry(0.28, 0.24, 0.018, 16, 1, false, Math.PI, Math.PI);
    postLeafletGeo.rotateX(Math.PI / 2);
    const postLeafletMesh = new THREE.Mesh(postLeafletGeo, valveMat);
    postLeafletMesh.position.set(0, 0.13, 0);
    postLeafletMesh.userData = { structureId: 'mitral-valve' };
    this.mitralLeafletPosterior.add(postLeafletMesh);
    mitralGroup.add(this.mitralLeafletPosterior);

    const chordaeOffsets = [-0.16, -0.07, 0.07, 0.16];
    for (const cx of chordaeOffsets) {
      const strandCurve = new THREE.LineCurve3(
        new THREE.Vector3(cx, -0.05, 0),
        new THREE.Vector3(cx * 0.7, -0.40, -0.26),
      );
      const strandGeo = new THREE.TubeGeometry(strandCurve, 6, 0.011, 6, false);
      const strandMesh = new THREE.Mesh(strandGeo, chordaeMat);
      strandMesh.userData = { structureId: 'mitral-valve' };
      mitralGroup.add(strandMesh);
    }

    const papGeo = new THREE.ConeGeometry(0.11, 0.40, 14);
    papGeo.rotateX(Math.PI);
    const papMesh = new THREE.Mesh(papGeo, endocardiumMat);
    papMesh.position.set(-0.08, -0.54, -0.22);
    papMesh.userData = { structureId: 'mitral-valve' };
    mitralGroup.add(papMesh);

    this.registerMaterial('mitral-valve', valveMat);
    this.subMeshMap.set('mitral-valve', mitralGroup);
    this.valvesGroup.add(mitralGroup);

    // ------------------------------------------------------------------------
    // C. TRICUSPID VALVE (3 AV leaflets: Anterior, Posterior, Septal)
    // ------------------------------------------------------------------------
    const triGroup = new THREE.Group();
    triGroup.name = 'tricuspid-valve';
    triGroup.position.set(0.32, -0.14, 0.22);
    triGroup.rotation.x = 0.22;
    triGroup.rotation.z = 0.16;

    const triAnnulusGeo = new THREE.TorusGeometry(0.38, 0.034, 16, 32);
    const triAnnulus = new THREE.Mesh(triAnnulusGeo, valveMat);
    triAnnulus.userData = { structureId: 'tricuspid-valve' };
    triGroup.add(triAnnulus);

    this.tricuspidLeafletAnt = new THREE.Group();
    this.tricuspidLeafletAnt.position.set(0, 0.29, 0);
    const triAntGeo = new THREE.CylinderGeometry(0.27, 0.22, 0.018, 12, 1, false, 0, Math.PI * 0.75);
    triAntGeo.rotateX(Math.PI / 2);
    const triAntMesh = new THREE.Mesh(triAntGeo, valveMat);
    triAntMesh.position.set(0, -0.13, 0);
    triAntMesh.userData = { structureId: 'tricuspid-valve' };
    this.tricuspidLeafletAnt.add(triAntMesh);
    triGroup.add(this.tricuspidLeafletAnt);

    this.tricuspidLeafletPost = new THREE.Group();
    this.tricuspidLeafletPost.position.set(0, -0.29, 0);
    const triPostGeo = new THREE.CylinderGeometry(0.26, 0.20, 0.018, 12, 1, false, Math.PI * 0.8, Math.PI * 0.65);
    triPostGeo.rotateX(Math.PI / 2);
    const triPostMesh = new THREE.Mesh(triPostGeo, valveMat);
    triPostMesh.position.set(0, 0.12, 0);
    triPostMesh.userData = { structureId: 'tricuspid-valve' };
    this.tricuspidLeafletPost.add(triPostMesh);
    triGroup.add(this.tricuspidLeafletPost);

    this.tricuspidLeafletSept = new THREE.Group();
    this.tricuspidLeafletSept.position.set(-0.26, 0, 0);
    const triSeptGeo = new THREE.CylinderGeometry(0.24, 0.18, 0.018, 12, 1, false, Math.PI * 1.5, Math.PI * 0.6);
    triSeptGeo.rotateX(Math.PI / 2);
    const triSeptMesh = new THREE.Mesh(triSeptGeo, valveMat);
    triSeptMesh.position.set(0.11, 0, 0);
    triSeptMesh.userData = { structureId: 'tricuspid-valve' };
    this.tricuspidLeafletSept.add(triSeptMesh);
    triGroup.add(this.tricuspidLeafletSept);

    this.registerMaterial('tricuspid-valve', valveMat);
    this.subMeshMap.set('tricuspid-valve', triGroup);
    this.valvesGroup.add(triGroup);

    // ------------------------------------------------------------------------
    // D. AORTIC VALVE (3 Semilunar cusps in aortic root)
    // ------------------------------------------------------------------------
    const aorticGroup = new THREE.Group();
    aorticGroup.name = 'aortic-valve';
    aorticGroup.position.set(-0.04, 0.34, 0.34);
    aorticGroup.rotation.x = -0.15;

    const aorticAnnulusGeo = new THREE.TorusGeometry(0.28, 0.032, 16, 28);
    const aorticAnnulus = new THREE.Mesh(aorticAnnulusGeo, valveMat);
    aorticAnnulus.userData = { structureId: 'aortic-valve' };
    aorticGroup.add(aorticAnnulus);

    this.aorticCuspLeft = new THREE.Group();
    this.aorticCuspLeft.position.set(-0.15, 0, 0);
    const cuspLGeo = new THREE.SphereGeometry(0.165, 12, 10, 0, Math.PI, 0, Math.PI * 0.55);
    cuspLGeo.rotateZ(-Math.PI / 2);
    const cuspLMesh = new THREE.Mesh(cuspLGeo, valveMat);
    cuspLMesh.userData = { structureId: 'aortic-valve' };
    this.aorticCuspLeft.add(cuspLMesh);
    aorticGroup.add(this.aorticCuspLeft);

    this.aorticCuspRight = new THREE.Group();
    this.aorticCuspRight.position.set(0.15, 0, 0);
    const cuspRGeo = new THREE.SphereGeometry(0.165, 12, 10, 0, Math.PI, 0, Math.PI * 0.55);
    cuspRGeo.rotateZ(Math.PI / 2);
    const cuspRMesh = new THREE.Mesh(cuspRGeo, valveMat);
    cuspRMesh.userData = { structureId: 'aortic-valve' };
    this.aorticCuspRight.add(cuspRMesh);
    aorticGroup.add(this.aorticCuspRight);

    this.aorticCuspPost = new THREE.Group();
    this.aorticCuspPost.position.set(0, -0.15, 0);
    const cuspPGeo = new THREE.SphereGeometry(0.165, 12, 10, 0, Math.PI, 0, Math.PI * 0.55);
    cuspPGeo.rotateX(Math.PI / 2);
    const cuspPMesh = new THREE.Mesh(cuspPGeo, valveMat);
    cuspPMesh.userData = { structureId: 'aortic-valve' };
    this.aorticCuspPost.add(cuspPMesh);
    aorticGroup.add(this.aorticCuspPost);

    this.registerMaterial('aortic-valve', valveMat);
    this.subMeshMap.set('aortic-valve', aorticGroup);
    this.valvesGroup.add(aorticGroup);

    // ------------------------------------------------------------------------
    // E. PULMONARY VALVE (3 Semilunar cusps in RVOT / PA trunk)
    // ------------------------------------------------------------------------
    const pulmGroup = new THREE.Group();
    pulmGroup.name = 'pulmonary-valve';
    pulmGroup.position.set(0.08, 0.48, 0.46);
    pulmGroup.rotation.x = -0.25;

    const pulmAnnulusGeo = new THREE.TorusGeometry(0.26, 0.030, 16, 28);
    const pulmAnnulus = new THREE.Mesh(pulmAnnulusGeo, valveMat);
    pulmAnnulus.userData = { structureId: 'pulmonary-valve' };
    pulmGroup.add(pulmAnnulus);

    this.pulmonaryCuspAnt = new THREE.Group();
    this.pulmonaryCuspAnt.position.set(0, 0.14, 0);
    const pCuspAGeo = new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI, 0, Math.PI * 0.55);
    pCuspAGeo.rotateX(-Math.PI / 2);
    const pCuspAMesh = new THREE.Mesh(pCuspAGeo, valveMat);
    pCuspAMesh.userData = { structureId: 'pulmonary-valve' };
    this.pulmonaryCuspAnt.add(pCuspAMesh);
    pulmGroup.add(this.pulmonaryCuspAnt);

    this.pulmonaryCuspLeft = new THREE.Group();
    this.pulmonaryCuspLeft.position.set(-0.13, -0.07, 0);
    const pCuspLGeo = new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI, 0, Math.PI * 0.55);
    pCuspLGeo.rotateZ(-Math.PI / 2);
    const pCuspLMesh = new THREE.Mesh(pCuspLGeo, valveMat);
    pCuspLMesh.userData = { structureId: 'pulmonary-valve' };
    this.pulmonaryCuspLeft.add(pCuspLMesh);
    pulmGroup.add(this.pulmonaryCuspLeft);

    this.pulmonaryCuspRight = new THREE.Group();
    this.pulmonaryCuspRight.position.set(0.13, -0.07, 0);
    const pCuspRGeo = new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI, 0, Math.PI * 0.55);
    pCuspRGeo.rotateZ(Math.PI / 2);
    const pCuspRMesh = new THREE.Mesh(pCuspRGeo, valveMat);
    pCuspRMesh.userData = { structureId: 'pulmonary-valve' };
    this.pulmonaryCuspRight.add(pCuspRMesh);
    pulmGroup.add(this.pulmonaryCuspRight);

    this.registerMaterial('pulmonary-valve', valveMat);
    this.subMeshMap.set('pulmonary-valve', pulmGroup);
    this.valvesGroup.add(pulmGroup);

    this.rootClipGroup.add(this.valvesGroup);
  }

  /**
   * Luminous Cardiac Conduction System (SA Node -> Internodal/Bachmann -> AV Node -> His -> Purkinje)
   * Sleek biological filaments synchronized to Lead II ECG P-QRS-T depolarization & repolarization.
   */
  private buildCardiacConductionSystem() {
    this.conductionGroup = new THREE.Group();
    this.conductionGroup.name = 'CardiacConductionNetwork';

    const makeCondMat = (colorHex: string, emissiveHex: string, opacity = 0.88) =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colorHex),
        emissive: new THREE.Color(emissiveHex),
        emissiveIntensity: 0.45,
        roughness: 0.25,
        clearcoat: 0.4,
        transparent: true,
        opacity,
        depthWrite: false,
      });

    this.saNodeMat = makeCondMat('#fde047', '#eab308', 0.92);
    this.atrialTractMat = makeCondMat('#7dd3fc', '#0284c7', 0.78);
    this.avNodeMat = makeCondMat('#facc15', '#ca8a04', 0.92);
    this.hisBundleMat = makeCondMat('#67e8f9', '#06b6d4', 0.88);
    this.purkinjeMat = makeCondMat('#38bdf8', '#0ea5e9', 0.84);

    // 1. Sinoatrial (SA) Node - Compact pacemaker node at superior crista terminalis of RA
    const saGeo = new THREE.SphereGeometry(0.056, 16, 16);
    const saMesh = new THREE.Mesh(saGeo, this.saNodeMat);
    saMesh.position.set(0.76, 0.68, 0.36);
    saMesh.userData = { structureId: 'ra' };
    this.conductionGroup.add(saMesh);

    // 2. Internodal Tracts (SA -> AV) + Bachmann's Bundle (RA -> LA)
    this.atrialWaveSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.76, 0.68, 0.36),
      new THREE.Vector3(0.66, 0.44, 0.38),
      new THREE.Vector3(0.45, 0.22, 0.28),
      new THREE.Vector3(0.20, 0.06, 0.18),
    ]);
    const internodalMesh = new THREE.Mesh(
      new THREE.TubeGeometry(this.atrialWaveSpline, 24, 0.014, 8, false),
      this.atrialTractMat,
    );
    this.conductionGroup.add(internodalMesh);

    const bachmannSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.76, 0.68, 0.36),
      new THREE.Vector3(0.28, 0.70, 0.22),
      new THREE.Vector3(-0.24, 0.64, -0.06),
      new THREE.Vector3(-0.50, 0.58, -0.24),
    ]);
    const bachmannMesh = new THREE.Mesh(
      new THREE.TubeGeometry(bachmannSpline, 24, 0.013, 8, false),
      this.atrialTractMat,
    );
    this.conductionGroup.add(bachmannMesh);

    // 3. Atrioventricular (AV) Node - Triangle of Koch
    const avGeo = new THREE.SphereGeometry(0.050, 16, 16);
    const avMesh = new THREE.Mesh(avGeo, this.avNodeMat);
    avMesh.position.set(0.20, 0.06, 0.18);
    avMesh.userData = { structureId: 'interventricular-septum' };
    this.conductionGroup.add(avMesh);

    // 4. Bundle of His
    const hisSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.20, 0.06, 0.18),
      new THREE.Vector3(0.07, -0.09, 0.14),
      new THREE.Vector3(-0.02, -0.32, 0.12),
    ]);
    const hisMesh = new THREE.Mesh(
      new THREE.TubeGeometry(hisSpline, 16, 0.017, 8, false),
      this.hisBundleMat,
    );
    hisMesh.userData = { structureId: 'interventricular-septum' };
    this.conductionGroup.add(hisMesh);

    // 5. Left Bundle Branch & Subendocardial Purkinje Arborization
    this.lvPurkinjeSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, -0.32, 0.12),
      new THREE.Vector3(-0.14, -0.74, 0.22),
      new THREE.Vector3(-0.34, -1.20, 0.30),
      new THREE.Vector3(-0.62, -0.96, 0.36),
      new THREE.Vector3(-0.78, -0.48, 0.22),
    ]);
    this.conductionGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(this.lvPurkinjeSpline, 32, 0.013, 8, false), this.purkinjeMat),
    );

    const lbbPosteriorBranch = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.14, -0.74, 0.22),
      new THREE.Vector3(-0.44, -1.10, -0.16),
      new THREE.Vector3(-0.68, -0.60, -0.24),
    ]);
    this.conductionGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(lbbPosteriorBranch, 20, 0.011, 8, false), this.purkinjeMat),
    );

    // 6. Right Bundle Branch & Purkinje Arborization
    this.rvPurkinjeSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, -0.32, 0.12),
      new THREE.Vector3(0.14, -0.64, 0.32),
      new THREE.Vector3(0.32, -0.88, 0.48),
      new THREE.Vector3(0.56, -0.58, 0.52),
      new THREE.Vector3(0.52, -0.18, 0.48),
    ]);
    this.conductionGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(this.rvPurkinjeSpline, 30, 0.012, 8, false), this.purkinjeMat),
    );

    // 7. Crisp Micro Excitation Wavefront Pulses
    const orbGeo = new THREE.SphereGeometry(0.036, 12, 12);
    const orbMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#fef08a'),
      transparent: true,
      opacity: 0.92,
    });
    this.saImpulseOrb = new THREE.Mesh(orbGeo, orbMat);
    this.lvImpulseOrb = new THREE.Mesh(orbGeo, orbMat);
    this.rvImpulseOrb = new THREE.Mesh(orbGeo, orbMat);
    this.conductionGroup.add(this.saImpulseOrb, this.lvImpulseOrb, this.rvImpulseOrb);

    this.rootClipGroup.add(this.conductionGroup);
  }

  private buildGlbSelectionBeacon() {
    this.glbSelectionBeacon = new THREE.Group();
    this.glbSelectionBeacon.name = 'GlbSelectionBeacon';
    this.glbSelectionBeacon.visible = false;

    const ringGeo = new THREE.TorusGeometry(0.068, 0.009, 12, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#38bdf8'),
      transparent: true,
      opacity: 0.92,
      depthTest: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.renderOrder = 10;

    const coreGeo = new THREE.SphereGeometry(0.022, 12, 12);
    const coreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#e0f2fe'),
      transparent: true,
      opacity: 0.95,
      depthTest: false,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.renderOrder = 11;

    this.glbSelectionBeacon.add(ring, core);
    this.rootGroup.add(this.glbSelectionBeacon);
  }

  private disposeGlbOverlay() {
    if (!this.glbExplodeCutawayGroup) return;
    this.rootClipGroup.remove(this.glbExplodeCutawayGroup);
    this.glbExplodeCutawayGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });
    this.glbExplodeCutawayGroup = null;
  }

  /**
   * Sleek anatomical reveal overlay for single-mesh GLBs when Explode is active:
   * - Surface-fitted luminous coronary spline arcs (LAD, LCX, RCA, D1, OM1)
   * - Proportional anatomical micro-node rings for chambers & valves (NO wireframe egg cages)
   * - Delicate internal SA -> AV -> Purkinje micro-trace fitted inside GLB bounds
   */
  private buildGlbExplodeCutawayOverlay(bounds: THREE.Box3) {
    this.disposeGlbOverlay();
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    if (size.lengthSq() < 0.01) return;

    const group = new THREE.Group();
    group.name = 'GlbExplodeCutawayOverlay';
    group.visible = false;

    // 1. Sleek proportional anatomical micro-node markers (small precision rings + micro-cores)
    const markers: Array<{
      id: string;
      pos: [number, number, number];
      color: string;
      dir: [number, number, number];
      radiusScale?: number;
    }> = [
      { id: 'lv', pos: [-0.15, -0.15, 0.04], color: '#fb7185', dir: [-0.65, -0.45, 0.45], radiusScale: 1.1 },
      { id: 'rv', pos: [0.13, -0.11, 0.14], color: '#38bdf8', dir: [0.65, -0.35, 0.55], radiusScale: 1.0 },
      { id: 'ra', pos: [0.22, 0.12, 0.05], color: '#60a5fa', dir: [0.75, 0.35, 0.25], radiusScale: 0.95 },
      { id: 'la', pos: [-0.14, 0.14, -0.12], color: '#f472b6', dir: [-0.75, 0.35, -0.45], radiusScale: 0.95 },
      { id: 'aortic-valve', pos: [-0.02, 0.11, 0.08], color: '#f8fafc', dir: [0.0, 0.35, 0.35], radiusScale: 0.85 },
      { id: 'mitral-valve', pos: [-0.09, -0.02, 0.04], color: '#bae6fd', dir: [-0.35, 0.05, 0.30], radiusScale: 0.82 },
    ];

    const ringRadius = Math.max(0.032, maxDim * 0.024);
    const ringTube = Math.max(0.005, maxDim * 0.0042);
    const dotRadius = Math.max(0.014, maxDim * 0.010);

    for (const mk of markers) {
      const markerGroup = new THREE.Group();
      const origPos = new THREE.Vector3(
        center.x + mk.pos[0] * size.x,
        center.y + mk.pos[1] * size.y,
        center.z + mk.pos[2] * size.z,
      );
      markerGroup.position.copy(origPos);

      const scale = mk.radiusScale ?? 1.0;
      const ringGeo = new THREE.TorusGeometry(ringRadius * scale, ringTube, 12, 28);
      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(mk.color),
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.userData = { structureId: mk.id };

      const dotGeo = new THREE.SphereGeometry(dotRadius * scale, 12, 12);
      const dotMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#f8fafc'),
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      });
      const dotMesh = new THREE.Mesh(dotGeo, dotMat);
      dotMesh.userData = { structureId: mk.id };

      markerGroup.add(ringMesh, dotMesh);
      markerGroup.userData = {
        structureId: mk.id,
        kind: 'micro-node',
        origPos: origPos.clone(),
        explodeDir: new THREE.Vector3(...mk.dir),
      };
      group.add(markerGroup);
    }

    // 2. Slender surface-fitted coronary spline arcs (LAD, D1, LCX, OM1, RCA)
    const corSpecs: Array<{
      id: string;
      pts: [number, number, number][];
      color: string;
      dir: [number, number, number];
      rStart: number;
      rEnd: number;
    }> = [
      {
        id: 'lad',
        color: '#fb7185',
        dir: [-0.08, -0.14, 0.75],
        rStart: maxDim * 0.0068,
        rEnd: maxDim * 0.0026,
        pts: [
          [-0.02, 0.09, 0.15],
          [-0.04, 0.00, 0.27],
          [-0.08, -0.12, 0.30],
          [-0.14, -0.26, 0.26],
          [-0.21, -0.37, 0.17],
        ],
      },
      {
        id: 'lad',
        color: '#fda4af',
        dir: [-0.15, -0.18, 0.72],
        rStart: maxDim * 0.0045,
        rEnd: maxDim * 0.0020,
        pts: [
          [-0.08, -0.12, 0.30],
          [-0.17, -0.18, 0.27],
          [-0.24, -0.24, 0.20],
        ],
      },
      {
        id: 'lcx',
        color: '#f43f5e',
        dir: [-0.75, 0.08, 0.15],
        rStart: maxDim * 0.0060,
        rEnd: maxDim * 0.0024,
        pts: [
          [-0.02, 0.09, 0.15],
          [-0.15, 0.05, 0.22],
          [-0.27, -0.02, 0.11],
          [-0.31, -0.13, -0.08],
        ],
      },
      {
        id: 'rca',
        color: '#38bdf8',
        dir: [0.72, 0.04, 0.36],
        rStart: maxDim * 0.0062,
        rEnd: maxDim * 0.0025,
        pts: [
          [0.05, 0.08, 0.15],
          [0.17, 0.04, 0.23],
          [0.26, -0.07, 0.18],
          [0.23, -0.21, 0.06],
        ],
      },
    ];

    for (const cor of corSpecs) {
      const curve = new THREE.CatmullRomCurve3(
        cor.pts.map(
          ([nx, ny, nz]) =>
            new THREE.Vector3(center.x + nx * size.x, center.y + ny * size.y, center.z + nz * size.z),
        ),
      );
      const geo = createTaperedTubeGeometry(curve, 26, 10, (t) =>
        THREE.MathUtils.lerp(cor.rStart, cor.rEnd, t),
      );
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(cor.color),
        transparent: true,
        opacity: 0.90,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData = {
        structureId: cor.id,
        kind: 'coronary-arc',
        origPos: new THREE.Vector3(0, 0, 0),
        explodeDir: new THREE.Vector3(...cor.dir),
      };
      group.add(mesh);
    }

    // 3. Slender internal conduction trace fitted snugly inside GLB bounds
    const glbCondPts: Array<[number, number, number][]> = [
      // Internodal SA -> AV
      [
        [0.19, 0.17, 0.08],
        [0.16, 0.10, 0.08],
        [0.06, 0.02, 0.05],
      ],
      // His -> Left Purkinje
      [
        [0.06, 0.02, 0.05],
        [-0.01, -0.09, 0.05],
        [-0.10, -0.28, 0.10],
        [-0.21, -0.22, 0.12],
      ],
      // His -> Right Purkinje
      [
        [-0.01, -0.09, 0.05],
        [0.07, -0.18, 0.12],
        [0.16, -0.14, 0.15],
      ],
    ];
    const condRadius = Math.max(0.005, maxDim * 0.0038);
    const condMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#38bdf8'),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    for (const pts of glbCondPts) {
      const curve = new THREE.CatmullRomCurve3(
        pts.map(
          ([nx, ny, nz]) =>
            new THREE.Vector3(center.x + nx * size.x, center.y + ny * size.y, center.z + nz * size.z),
        ),
      );
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, condRadius, 8, false), condMat);
      mesh.userData = {
        kind: 'conduction-trace',
        origPos: new THREE.Vector3(0, 0, 0),
        explodeDir: new THREE.Vector3(0, 0, 0),
      };
      group.add(mesh);
    }

    this.glbExplodeCutawayGroup = group;
    this.rootClipGroup.add(group);
  }

  /**
   * Resolve a clicked world-space intersection point on a single-mesh GLB
   * to the nearest anatomical landmark so click-to-inspect works on all GLB specimens.
   */
  public resolveStructureAtWorldPoint(worldPoint: THREE.Vector3): string {
    const localPt = this.rootGroup.worldToLocal(worldPoint.clone());
    const bounds = this.getModelLocalBounds();
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());

    const nx = size.x > 0.01 ? (localPt.x - center.x) / size.x : 0;
    const ny = size.y > 0.01 ? (localPt.y - center.y) / size.y : 0;
    const nz = size.z > 0.01 ? (localPt.z - center.z) / size.z : 0;

    const landmarks: Array<{ id: string; p: [number, number, number] }> = [
      { id: 'aorta', p: [-0.02, 0.36, 0.02] },
      { id: 'pulmonary-artery', p: [-0.06, 0.24, 0.16] },
      { id: 'svc', p: [0.24, 0.36, -0.02] },
      { id: 'ivc', p: [0.22, -0.34, -0.10] },
      { id: 'ra', p: [0.25, 0.12, 0.08] },
      { id: 'la', p: [-0.18, 0.16, -0.15] },
      { id: 'rv', p: [0.14, -0.12, 0.20] },
      { id: 'lv', p: [-0.18, -0.22, 0.10] },
      { id: 'lad', p: [-0.08, -0.10, 0.32] },
      { id: 'lcx', p: [-0.28, -0.02, 0.12] },
      { id: 'rca', p: [0.26, -0.06, 0.20] },
    ];

    let bestId = 'lv';
    let bestDistSq = Infinity;
    for (const lm of landmarks) {
      const dx = nx - lm.p[0];
      const dy = ny - lm.p[1];
      const dz = nz - lm.p[2];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestId = lm.id;
      }
    }
    return bestId;
  }

  /**
   * Calibrated local-space anchor for 3D callout pins (works for both GLB and procedural models).
   */
  public getStructureAnchorLocal(id: string): THREE.Vector3 {
    const data = HEART_ANATOMY_DATA[id];
    if (!this.customGlbGroup) {
      return data ? new THREE.Vector3(...data.calloutAnchor) : new THREE.Vector3(0, 0, 0);
    }

    const bounds = this.activeGlbLocalBounds.isEmpty() ? this.getModelLocalBounds() : this.activeGlbLocalBounds;
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());

    const normAnchors: Record<string, [number, number, number]> = {
      aorta: [0.02, 0.40, 0.04],
      'pulmonary-artery': [-0.08, 0.26, 0.20],
      svc: [0.26, 0.38, 0.02],
      ivc: [0.22, -0.38, -0.12],
      ra: [0.28, 0.12, 0.12],
      la: [-0.22, 0.18, -0.18],
      rv: [0.16, -0.14, 0.26],
      lv: [-0.22, -0.26, 0.16],
      lad: [-0.08, -0.10, 0.34],
      lcx: [-0.30, 0.02, 0.14],
      rca: [0.28, -0.04, 0.24],
      'coronary-circulation': [0.02, -0.06, 0.34],
      'mitral-valve': [-0.10, -0.02, 0.10],
      'tricuspid-valve': [0.12, -0.05, 0.12],
      'aortic-valve': [-0.02, 0.12, 0.12],
      'pulmonary-valve': [0.03, 0.16, 0.18],
      'interventricular-septum': [0.0, -0.18, 0.08],
    };

    const norm = normAnchors[id];
    if (norm) {
      return new THREE.Vector3(
        center.x + norm[0] * size.x,
        center.y + norm[1] * size.y,
        center.z + norm[2] * size.z,
      );
    }
    return center.clone();
  }

  /**
   * Exploded dissection radial displacement (0.0 = intact, 1.0 = fully exploded).
   * Supports procedural sub-meshes (with leader lines), multi-part GLBs (radial from centroid),
   * and single-mesh GLBs (smooth epicardial peel + fitted coronary splines & anatomical micro-nodes).
   */
  public setExplodedDissection(amount: number) {
    const amt = Math.max(0, Math.min(1, amount));
    this.currentExplodeAmount = amt;

    // 1. Procedural heart sub-meshes (chambers, vessels, valves, septum)
    for (const [id, group] of this.subMeshMap.entries()) {
      const orig = this.originalPositions.get(id);
      const data = HEART_ANATOMY_DATA[id];
      if (orig && data) {
        const [vx, vy, vz] = data.explosionVector;
        group.position.set(orig.x + vx * amt * 1.65, orig.y + vy * amt * 1.65, orig.z + vz * amt * 1.65);
      }
    }

    if (this.proceduralExplodeGuidesGroup) {
      const showProcGuides = !this.customGlbGroup && amt > 0.03;
      this.proceduralExplodeGuidesGroup.visible = showProcGuides;
      if (showProcGuides) {
        for (const child of this.proceduralExplodeGuidesGroup.children) {
          if (!(child instanceof THREE.Line)) continue;
          const targetId = child.userData?.guideTargetId as string | undefined;
          const data = targetId ? HEART_ANATOMY_DATA[targetId] : undefined;
          const group = targetId ? this.subMeshMap.get(targetId) : undefined;
          if (!data || !group) continue;
          const [ax, ay, az] = data.calloutAnchor;
          const posAttr = child.geometry.getAttribute('position');
          if (posAttr instanceof THREE.BufferAttribute) {
            posAttr.setXYZ(0, ax * 0.45, ay * 0.45, az * 0.45);
            posAttr.setXYZ(1, ax * 0.52 + group.position.x, ay * 0.52 + group.position.y, az * 0.52 + group.position.z);
            posAttr.needsUpdate = true;
          }
        }
      }
    }

    if (!this.customGlbGroup) return;

    // 2. Multi-part GLB (>1 mesh): split child meshes radially along anatomical axes
    if (this.glbAllMeshes.length > 1) {
      if (this.glbExplodeCutawayGroup) {
        this.glbExplodeCutawayGroup.visible = false;
      }
      for (const entry of this.glbAllMeshes) {
        const { mesh, origPos, radialDir } = entry;
        const structId = mesh.userData?.structureId as string | undefined;
        const data = structId ? HEART_ANATOMY_DATA[structId] : undefined;
        if (data) {
          const [vx, vy, vz] = data.explosionVector;
          mesh.position.set(
            origPos.x + (vx * amt * 1.25) / Math.max(0.15, this.baseGlbScale),
            origPos.y + (vy * amt * 1.25) / Math.max(0.15, this.baseGlbScale),
            origPos.z + (vz * amt * 1.25) / Math.max(0.15, this.baseGlbScale),
          );
        } else {
          mesh.position.set(
            origPos.x + (radialDir.x * amt * 1.0) / Math.max(0.15, this.baseGlbScale),
            origPos.y + (radialDir.y * amt * 1.0) / Math.max(0.15, this.baseGlbScale),
            origPos.z + (radialDir.z * amt * 1.0) / Math.max(0.15, this.baseGlbScale),
          );
        }
      }
      return;
    }

    // 3. Single-mesh GLB (realistic_human_heart.glb / beating_heart.glb):
    //    Peel/fade outer epicardial opacity cleanly (1.0 -> 0.40) and reveal fitted coronaries + micro-nodes
    const showCutawayOverlay = amt > 0.02;
    this.customGlbGroup.traverse((child) => {
      if (!(child instanceof THREE.Mesh) || !child.material) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const mat of mats) {
        const defaults = this.glbMaterialDefaults.get(mat);
        if (showCutawayOverlay && this.currentMode === 'anatomical') {
          mat.transparent = true;
          mat.opacity = Math.max(0.38, 1.0 - amt * 0.60);
          mat.depthWrite = false;
          mat.side = THREE.DoubleSide;
          mat.needsUpdate = true;
        } else if (this.currentMode === 'anatomical' && defaults) {
          mat.transparent = defaults.transparent;
          mat.opacity = defaults.opacity;
          mat.depthWrite = defaults.depthWrite;
          mat.needsUpdate = true;
        }
      }
    });

    if (this.glbExplodeCutawayGroup) {
      this.glbExplodeCutawayGroup.visible = showCutawayOverlay;
      for (const child of this.glbExplodeCutawayGroup.children) {
        const origPos = child.userData?.origPos as THREE.Vector3 | undefined;
        const dir = child.userData?.explodeDir as THREE.Vector3 | undefined;
        const kind = child.userData?.kind as string | undefined;
        const factor = kind === 'coronary-arc' ? 0.16 : 0.22;
        if (origPos && dir) {
          child.position.set(
            origPos.x + dir.x * amt * factor,
            origPos.y + dir.y * amt * factor,
            origPos.z + dir.z * amt * factor,
          );
        }
      }
    }
  }

  /**
   * Set visualization mode: Anatomical PBR, X-Ray Ghost, or CAD Wireframe
   */
  public setVisualizationMode(mode: VisualizationMode) {
    this.currentMode = mode;
    for (const [id, materials] of this.materialsMap.entries()) {
      for (const mat of materials) {
        const defaults = this.tissueMaterialDefaults.get(mat);
        if (mode === 'wireframe') {
          mat.wireframe = true;
          mat.transparent = false;
          mat.opacity = 1.0;
          mat.roughness = 0.45;
          mat.metalness = 0.15;
          mat.depthWrite = true;
        } else if (mode === 'xray') {
          mat.wireframe = false;
          mat.transparent = true;
          mat.opacity = id === 'coronary-circulation' ? 0.86 : 0.22;
          mat.depthWrite = false;
          mat.roughness = 0.28;
          mat.metalness = 0.08;
          mat.clearcoat = 0.55;
        } else {
          // Restore calibrated biological satin/moist PBR values
          mat.wireframe = false;
          mat.transparent = false;
          mat.opacity = 1.0;
          mat.depthWrite = true;
          if (defaults) {
            mat.roughness = defaults.roughness;
            mat.metalness = defaults.metalness;
            mat.clearcoat = defaults.clearcoat;
            mat.clearcoatRoughness = defaults.clearcoatRoughness;
            if (this.highlightedId !== id) {
              mat.color.copy(defaults.color);
            }
          }
        }
        mat.needsUpdate = true;
      }
    }

    if (this.customGlbGroup) {
      this.customGlbGroup.traverse((child) => {
        if (!(child instanceof THREE.Mesh) || !child.material) return;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const mat of mats) {
          if (!this.glbMaterialDefaults.has(mat)) {
            this.glbMaterialDefaults.set(mat, {
              transparent: mat.transparent,
              opacity: mat.opacity,
              depthWrite: mat.depthWrite,
              wireframe: 'wireframe' in mat ? Boolean((mat as THREE.MeshStandardMaterial).wireframe) : false,
            });
          }
          const defaults = this.glbMaterialDefaults.get(mat)!;

          if (mode === 'wireframe') {
            if ('wireframe' in mat) (mat as THREE.MeshStandardMaterial).wireframe = true;
            mat.transparent = false;
            mat.opacity = 1.0;
            mat.depthWrite = true;
          } else if (mode === 'xray') {
            if ('wireframe' in mat) (mat as THREE.MeshStandardMaterial).wireframe = false;
            mat.transparent = true;
            mat.opacity = 0.28;
            mat.depthWrite = false;
          } else {
            if ('wireframe' in mat) (mat as THREE.MeshStandardMaterial).wireframe = defaults.wireframe;
            mat.transparent = defaults.transparent;
            mat.opacity = defaults.opacity;
            mat.depthWrite = defaults.depthWrite;
          }
          mat.needsUpdate = true;
        }
      });
      if (this.currentExplodeAmount > 0.02) {
        this.setExplodedDissection(this.currentExplodeAmount);
      }
    }
  }

  /**
   * High-Fidelity Multi-Phase Physiological Cardiac Cycle Biomechanics & Conduction Wave
   *
   * Phase 0.00 - 0.18: SA Node Firing & Atrial Systole (P wave & Atrial Kick)
   * Phase 0.18 - 0.26: AV Nodal Delay & His-Purkinje Activation (PR/QRS onset)
   * Phase 0.26 - 0.54: Ventricular Systole (Ejection + Helical Apical Torsion + Longitudinal AV shortening)
   * Phase 0.54 - 0.64: Isovolumetric Relaxation & T-wave Repolarization
   * Phase 0.64 - 1.00: Ventricular Diastole (Passive filling + Coronary Perfusion Peak)
   */
  public updateCardiacCycle(phase: number, bpm: number, rhythm: string, delta = 0.016) {
    const p = Math.max(0, Math.min(1, phase));

    if (this.animationMixer) {
      const rateScale = Math.max(0.4, bpm / 72);
      const rhythmMod =
        rhythm === 'vtach'
          ? 1.25
          : rhythm === 'afib'
            ? 0.85 + 0.35 * Math.sin(p * Math.PI * 6)
            : rhythm === 'stemi'
              ? 0.72
              : 1.0;
      this.animationMixer.update(Math.min(delta, 0.05) * rateScale * rhythmMod);
    }

    let atrialSqueeze = 0;
    let ventricularSqueeze = 0;
    let apicalTwist = 0;
    let arterialPulse = 0;
    let longitudinalShortening = 0;
    let diastolicRecoil = 0;

    if (rhythm === 'afib') {
      atrialSqueeze = 0.028 * Math.sin(p * Math.PI * 22);
      if (p >= 0.24 && p <= 0.62) {
        const vPhase = (p - 0.24) / 0.38;
        const sinV = Math.sin(vPhase * Math.PI);
        ventricularSqueeze = 0.115 * sinV;
        apicalTwist = 0.052 * sinV;
        arterialPulse = 0.055 * sinV;
        longitudinalShortening = 0.044 * sinV;
      }
    } else if (rhythm === 'vtach') {
      const vWave = Math.sin(p * Math.PI);
      ventricularSqueeze = 0.105 * vWave;
      apicalTwist = 0.055 * vWave;
      arterialPulse = 0.035 * vWave;
      longitudinalShortening = 0.042 * vWave;
    } else if (rhythm === 'stemi') {
      if (p >= 0.04 && p <= 0.20) {
        const aPhase = (p - 0.04) / 0.16;
        atrialSqueeze = 0.11 * Math.sin(aPhase * Math.PI);
      }
      if (p >= 0.26 && p <= 0.56) {
        const vPhase = (p - 0.26) / 0.30;
        const sinV = Math.sin(vPhase * Math.PI);
        ventricularSqueeze = 0.095 * sinV;
        apicalTwist = 0.038 * sinV;
        longitudinalShortening = 0.036 * sinV;
        const artPhase = Math.max(0, Math.min(1, (p - 0.30) / 0.24));
        arterialPulse = 0.052 * Math.sin(artPhase * Math.PI);
      }
    } else {
      const bradyGain = rhythm === 'bradycardia' ? 1.12 : rhythm === 'sinus_tachy' ? 0.94 : 1.0;
      if (p >= 0.04 && p <= 0.20) {
        const aPhase = (p - 0.04) / 0.16;
        atrialSqueeze = 0.125 * bradyGain * Math.sin(aPhase * Math.PI);
      }
      if (p >= 0.26 && p <= 0.54) {
        const vPhase = (p - 0.26) / 0.28;
        const sinV = Math.sin(vPhase * Math.PI);
        ventricularSqueeze = 0.165 * bradyGain * sinV;
        apicalTwist = 0.09 * bradyGain * sinV;
        longitudinalShortening = 0.068 * bradyGain * sinV;

        const artPhase = Math.max(0, Math.min(1, (p - 0.30) / 0.24));
        arterialPulse = 0.088 * bradyGain * Math.sin(artPhase * Math.PI);
      } else if (p > 0.54 && p <= 0.74) {
        const dPhase = (p - 0.54) / 0.20;
        diastolicRecoil = Math.sin(dPhase * Math.PI) * 0.045 * bradyGain;
      }
    }

    // 1. Apply deformations to procedural chambers
    const lv = this.subMeshMap.get('lv');
    if (lv) {
      lv.scale.set(
        1.0 - ventricularSqueeze * 0.95 + diastolicRecoil * 0.4,
        1.0 - longitudinalShortening,
        1.0 - ventricularSqueeze * 0.95 + diastolicRecoil * 0.4,
      );
      lv.rotation.y = apicalTwist;
    }

    const rv = this.subMeshMap.get('rv');
    if (rv) {
      rv.scale.set(
        1.0 - ventricularSqueeze * 0.88 + diastolicRecoil * 0.35,
        1.0 - longitudinalShortening * 0.8,
        1.0 - ventricularSqueeze * 0.78 + diastolicRecoil * 0.35,
      );
    }

    const reciprocalAtrialExpansion = longitudinalShortening * 0.45;
    const ra = this.subMeshMap.get('ra');
    if (ra) {
      ra.scale.setScalar(1.0 - atrialSqueeze + reciprocalAtrialExpansion);
    }
    const la = this.subMeshMap.get('la');
    if (la) {
      la.scale.setScalar(1.0 - atrialSqueeze + reciprocalAtrialExpansion);
    }

    const aorta = this.subMeshMap.get('aorta');
    if (aorta) {
      aorta.scale.set(1.0 + arterialPulse, 1.0, 1.0 + arterialPulse);
    }
    const pa = this.subMeshMap.get('pulmonary-artery');
    if (pa) {
      pa.scale.set(1.0 + arterialPulse * 0.85, 1.0, 1.0 + arterialPulse * 0.85);
    }

    const cor = this.subMeshMap.get('coronary-circulation');
    if (cor) {
      cor.scale.set(
        1.0 - ventricularSqueeze * 0.65,
        1.0 - longitudinalShortening * 0.6,
        1.0 - ventricularSqueeze * 0.65,
      );
      cor.rotation.y = apicalTwist * 0.85;
    }

    // 2. Drive Luminous Cardiac Conduction Excitation Wave (SA -> AV -> His -> Purkinje)
    this.updateConductionWave(p, rhythm);

    // 3. Dynamic Valvular Action: Systole (Ejection) vs Diastole (Filling)
    const isSystole = p >= 0.24 && p <= 0.56;
    this.currentValveState = {
      mitralOpen: !isSystole,
      aorticOpen: isSystole,
      tricuspidOpen: !isSystole,
      pulmonaryOpen: isSystole,
      isSystole,
    };

    if (this.mitralLeafletAnterior && this.mitralLeafletPosterior) {
      const targetMitralAngle = isSystole ? 0.04 : 0.82;
      this.mitralLeafletAnterior.rotation.x = THREE.MathUtils.lerp(
        this.mitralLeafletAnterior.rotation.x,
        targetMitralAngle,
        0.28,
      );
      this.mitralLeafletPosterior.rotation.x = THREE.MathUtils.lerp(
        this.mitralLeafletPosterior.rotation.x,
        -targetMitralAngle,
        0.28,
      );
    }

    if (this.tricuspidLeafletAnt && this.tricuspidLeafletPost && this.tricuspidLeafletSept) {
      const targetTriAngle = isSystole ? 0.04 : 0.76;
      this.tricuspidLeafletAnt.rotation.x = THREE.MathUtils.lerp(
        this.tricuspidLeafletAnt.rotation.x,
        targetTriAngle,
        0.28,
      );
      this.tricuspidLeafletPost.rotation.x = THREE.MathUtils.lerp(
        this.tricuspidLeafletPost.rotation.x,
        -targetTriAngle,
        0.28,
      );
      this.tricuspidLeafletSept.rotation.z = THREE.MathUtils.lerp(
        this.tricuspidLeafletSept.rotation.z,
        targetTriAngle * 0.7,
        0.28,
      );
    }

    if (this.aorticCuspLeft && this.aorticCuspRight && this.aorticCuspPost) {
      const targetAorticAngle = isSystole ? 0.94 : 0.06;
      this.aorticCuspLeft.rotation.z = THREE.MathUtils.lerp(
        this.aorticCuspLeft.rotation.z,
        targetAorticAngle,
        0.32,
      );
      this.aorticCuspRight.rotation.z = THREE.MathUtils.lerp(
        this.aorticCuspRight.rotation.z,
        -targetAorticAngle,
        0.32,
      );
      this.aorticCuspPost.rotation.x = THREE.MathUtils.lerp(
        this.aorticCuspPost.rotation.x,
        targetAorticAngle,
        0.32,
      );
    }

    if (this.pulmonaryCuspAnt && this.pulmonaryCuspLeft && this.pulmonaryCuspRight) {
      const targetPulmAngle = isSystole ? 0.90 : 0.06;
      this.pulmonaryCuspAnt.rotation.x = THREE.MathUtils.lerp(
        this.pulmonaryCuspAnt.rotation.x,
        targetPulmAngle,
        0.32,
      );
      this.pulmonaryCuspLeft.rotation.z = THREE.MathUtils.lerp(
        this.pulmonaryCuspLeft.rotation.z,
        targetPulmAngle,
        0.32,
      );
      this.pulmonaryCuspRight.rotation.z = THREE.MathUtils.lerp(
        this.pulmonaryCuspRight.rotation.z,
        -targetPulmAngle,
        0.32,
      );
    }

    // 4. Drive Active Beating & Torsion on GLB Hearts (both multi-mesh and single-mesh GLBs)
    if (this.customGlbGroup) {
      if (this.glbSubMeshMap.size > 0) {
        const glbLv = this.glbSubMeshMap.get('lv');
        const origLvScale = this.glbOriginalScales.get('lv') || new THREE.Vector3(1, 1, 1);
        const origLvRot = this.glbOriginalRotations.get('lv') || new THREE.Euler(0, 0, 0);
        if (glbLv) {
          glbLv.scale.set(
            origLvScale.x * (1.0 - ventricularSqueeze * 0.95),
            origLvScale.y * (1.0 - longitudinalShortening),
            origLvScale.z * (1.0 - ventricularSqueeze * 0.95),
          );
          glbLv.rotation.y = origLvRot.y + apicalTwist;
        }

        const glbRv = this.glbSubMeshMap.get('rv');
        const origRvScale = this.glbOriginalScales.get('rv') || new THREE.Vector3(1, 1, 1);
        if (glbRv) {
          glbRv.scale.set(
            origRvScale.x * (1.0 - ventricularSqueeze * 0.88),
            origRvScale.y * (1.0 - longitudinalShortening * 0.8),
            origRvScale.z * (1.0 - ventricularSqueeze * 0.78),
          );
        }

        const glbRa = this.glbSubMeshMap.get('ra');
        const origRaScale = this.glbOriginalScales.get('ra') || new THREE.Vector3(1, 1, 1);
        if (glbRa) {
          glbRa.scale.setScalar(1.0 - atrialSqueeze + reciprocalAtrialExpansion);
          glbRa.scale.multiply(origRaScale);
        }

        const glbLa = this.glbSubMeshMap.get('la');
        const origLaScale = this.glbOriginalScales.get('la') || new THREE.Vector3(1, 1, 1);
        if (glbLa) {
          glbLa.scale.setScalar(1.0 - atrialSqueeze + reciprocalAtrialExpansion);
          glbLa.scale.multiply(origLaScale);
        }

        const glbAorta = this.glbSubMeshMap.get('aorta');
        const origAortaScale = this.glbOriginalScales.get('aorta') || new THREE.Vector3(1, 1, 1);
        if (glbAorta) {
          glbAorta.scale.set(
            origAortaScale.x * (1.0 + arterialPulse),
            origAortaScale.y,
            origAortaScale.z * (1.0 + arterialPulse),
          );
        }

        const glbPa = this.glbSubMeshMap.get('pulmonary-artery');
        const origPaScale = this.glbOriginalScales.get('pulmonary-artery') || new THREE.Vector3(1, 1, 1);
        if (glbPa) {
          glbPa.scale.set(
            origPaScale.x * (1.0 + arterialPulse * 0.85),
            origPaScale.y,
            origPaScale.z * (1.0 + arterialPulse * 0.85),
          );
        }

        for (const corId of ['lad', 'lcx', 'rca']) {
          const corNode = this.glbSubMeshMap.get(corId);
          const origScale = this.glbOriginalScales.get(corId) || new THREE.Vector3(1, 1, 1);
          const origRot = this.glbOriginalRotations.get(corId) || new THREE.Euler(0, 0, 0);
          if (corNode) {
            corNode.scale.set(
              origScale.x * (1.0 - ventricularSqueeze * 0.65),
              origScale.y * (1.0 - longitudinalShortening * 0.6),
              origScale.z * (1.0 - ventricularSqueeze * 0.65),
            );
            corNode.rotation.y = origRot.y + apicalTwist * 0.85;
          }
        }
      }

      if (!this.animationMixer) {
        // Multi-axis systolic myocardial contraction + apical helical torsion + diastolic relaxation
        const radial =
          this.baseGlbScale * (1.0 - ventricularSqueeze * 0.44 + atrialSqueeze * 0.16 + diastolicRecoil);
        const longitudinal =
          this.baseGlbScale * (1.0 - longitudinalShortening * 0.40 + atrialSqueeze * 0.10);
        const anteroposterior =
          this.baseGlbScale * (1.0 - ventricularSqueeze * 0.52 + diastolicRecoil * 1.15);

        this.customGlbGroup.scale.set(radial, longitudinal, anteroposterior);
        this.customGlbGroup.rotation.y = apicalTwist * 0.9;
        this.customGlbGroup.rotation.z = -apicalTwist * 0.32;
        this.customGlbGroup.rotation.x = apicalTwist * 0.24;
        this.customGlbGroup.position.y = ventricularSqueeze * 0.085;
      }

      if (this.glbSelectionBeacon && this.glbSelectionBeacon.visible) {
        const beaconPulse = 1.0 + 0.16 * Math.sin(p * Math.PI * 2);
        this.glbSelectionBeacon.scale.setScalar(beaconPulse);
      }

      if (this.glbExplodeCutawayGroup && this.glbExplodeCutawayGroup.visible) {
        const nodePulse = 1.0 + 0.12 * Math.sin(p * Math.PI * 2);
        for (const child of this.glbExplodeCutawayGroup.children) {
          if (child.userData?.kind === 'micro-node') {
            child.scale.setScalar(nodePulse);
          }
        }
      }
    }
  }

  private updateConductionWave(p: number, rhythm: string) {
    if (!this.conductionGroup) return;

    // Procedural conduction network is strictly sized to the procedural heart;
    // single-mesh GLBs render their own fitted internal conduction trace inside glbExplodeCutawayGroup.
    const showConduction = !this.customGlbGroup;
    this.conductionGroup.visible = showConduction;
    if (!showConduction) return;

    // P-wave (0.00 - 0.14): SA node -> Internodal & Bachmann
    // PR delay (0.14 - 0.22): AV node
    // QRS (0.22 - 0.36): Bundle of His -> Purkinje fibers
    // ST-T (0.36 - 0.56): Repolarization wave
    let saGlow = 0.25;
    let atrialGlow = 0.2;
    let avGlow = 0.22;
    let hisGlow = 0.22;
    let purkinjeGlow = 0.25;
    let atrialT = 0;
    let ventT = 0;

    if (rhythm === 'afib') {
      saGlow = 0.45 + 0.4 * Math.sin(p * Math.PI * 16);
      atrialGlow = 0.65 + 0.55 * Math.sin(p * Math.PI * 22);
      avGlow = p >= 0.18 && p <= 0.28 ? 1.8 : 0.35;
      hisGlow = p >= 0.22 && p <= 0.34 ? 2.2 : 0.25;
      purkinjeGlow = p >= 0.24 && p <= 0.42 ? 2.4 : 0.25;
      atrialT = (p * 3.5) % 1;
      ventT = p >= 0.22 && p <= 0.42 ? (p - 0.22) / 0.2 : 0;
    } else if (rhythm === 'vtach') {
      saGlow = 0.15;
      atrialGlow = 0.15;
      avGlow = 0.2;
      hisGlow = 1.1 + 1.1 * Math.sin(p * Math.PI * 2);
      purkinjeGlow = 1.4 + 1.6 * Math.abs(Math.sin(p * Math.PI * 2));
      ventT = (p * 2) % 1;
    } else {
      if (p <= 0.14) {
        const f = Math.sin((p / 0.14) * Math.PI);
        saGlow = 0.4 + 2.4 * f;
        atrialGlow = 0.3 + 1.9 * f;
        atrialT = Math.min(1, p / 0.14);
      } else if (p <= 0.22) {
        const f = Math.sin(((p - 0.14) / 0.08) * Math.PI);
        avGlow = 0.4 + 2.3 * f;
        atrialT = 1;
      } else if (p <= 0.36) {
        const f = Math.sin(((p - 0.22) / 0.14) * Math.PI);
        hisGlow = 0.4 + 2.6 * f;
        purkinjeGlow = 0.4 + 2.8 * f;
        ventT = Math.min(1, (p - 0.22) / 0.14);
      } else if (p <= 0.56) {
        const f = Math.sin(((p - 0.36) / 0.20) * Math.PI);
        purkinjeGlow = 0.3 + (rhythm === 'stemi' ? 1.65 : 1.1) * f;
        ventT = 1;
      }
    }

    if (this.saNodeMat) this.saNodeMat.emissiveIntensity = saGlow;
    if (this.atrialTractMat) this.atrialTractMat.emissiveIntensity = atrialGlow;
    if (this.avNodeMat) this.avNodeMat.emissiveIntensity = avGlow;
    if (this.hisBundleMat) this.hisBundleMat.emissiveIntensity = hisGlow;
    if (this.purkinjeMat) {
      if (rhythm === 'stemi') {
        this.purkinjeMat.emissive.set('#fb7185');
      } else {
        this.purkinjeMat.emissive.set('#0ea5e9');
      }
      this.purkinjeMat.emissiveIntensity = purkinjeGlow;
    }

    if (this.saImpulseOrb && this.atrialWaveSpline) {
      const showAtrialOrb = p <= 0.18 || rhythm === 'afib';
      this.saImpulseOrb.visible = showAtrialOrb;
      if (showAtrialOrb) {
        this.atrialWaveSpline.getPointAt(atrialT, this.conductionTempVec);
        this.saImpulseOrb.position.copy(this.conductionTempVec);
      }
    }

    if (this.lvImpulseOrb && this.lvPurkinjeSpline) {
      const showVentOrb = (p >= 0.20 && p <= 0.44) || rhythm === 'vtach';
      this.lvImpulseOrb.visible = showVentOrb;
      if (showVentOrb) {
        this.lvPurkinjeSpline.getPointAt(ventT, this.conductionTempVec);
        this.lvImpulseOrb.position.copy(this.conductionTempVec);
      }
    }

    if (this.rvImpulseOrb && this.rvPurkinjeSpline) {
      const showVentOrb = (p >= 0.20 && p <= 0.44) || rhythm === 'vtach';
      this.rvImpulseOrb.visible = showVentOrb;
      if (showVentOrb) {
        this.rvPurkinjeSpline.getPointAt(ventT, this.conductionTempVec);
        this.rvImpulseOrb.position.copy(this.conductionTempVec);
      }
    }

    // Subtle epicardial excitation shimmer on procedural chambers when in anatomical mode
    if (!this.customGlbGroup && this.currentMode === 'anatomical') {
      const atrialWave = p <= 0.16 && rhythm !== 'vtach' ? Math.sin((p / 0.16) * Math.PI) * 0.08 : 0;
      const ventWave = p >= 0.22 && p <= 0.40 ? Math.sin(((p - 0.22) / 0.18) * Math.PI) * 0.10 : 0;
      for (const id of ['ra', 'la']) {
        if (this.highlightedId === id) continue;
        const mats = this.materialsMap.get(id);
        if (mats) {
          for (const mat of mats) {
            mat.emissive.set('#38bdf8');
            mat.emissiveIntensity = atrialWave;
          }
        }
      }
      for (const id of ['lv', 'rv']) {
        if (this.highlightedId === id) continue;
        const mats = this.materialsMap.get(id);
        if (mats) {
          for (const mat of mats) {
            mat.emissive.set(rhythm === 'stemi' && id === 'lv' ? '#fb7185' : '#38bdf8');
            mat.emissiveIntensity = ventWave;
          }
        }
      }
    }
  }

  /**
   * Highlight target structure (emissive glow) or clear highlight
   */
  public setHighlightedStructure(id: string | null) {
    this.highlightedId = id;
    for (const [sId, materials] of this.materialsMap.entries()) {
      const isSelected = sId === id;
      const baseData = HEART_ANATOMY_DATA[sId];
      const fallbackColor = new THREE.Color(baseData?.baseColorHex || '#802A2A');

      for (const mat of materials) {
        if (isSelected) {
          mat.emissive.set('#38bdf8'); // High-contrast clinical cyan highlight
          mat.emissiveIntensity = 0.48;
        } else {
          mat.emissive.set('#000000');
          mat.emissiveIntensity = 0.0;
          if (this.currentMode === 'anatomical') {
            const defaults = this.tissueMaterialDefaults.get(mat);
            mat.color.copy(defaults ? defaults.color : fallbackColor);
          }
        }
      }
    }

    if (this.customGlbGroup) {
      let matchedAnyNode = false;
      this.customGlbGroup.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material) {
          const isSelected = Boolean(id && child.userData?.structureId === id);
          if (isSelected) matchedAnyNode = true;
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          for (const mat of mats) {
            if ('emissive' in mat) {
              if (isSelected) {
                mat.emissive.set('#38bdf8');
                mat.emissiveIntensity = 0.65;
              } else {
                mat.emissive.set('#000000');
                mat.emissiveIntensity = 0.0;
              }
            }
          }
        }
      });

      if (this.glbSelectionBeacon) {
        if (id && !matchedAnyNode) {
          this.glbSelectionBeacon.position.copy(this.getStructureAnchorLocal(id));
          this.glbSelectionBeacon.visible = true;
        } else {
          this.glbSelectionBeacon.visible = false;
        }
      }
    } else if (this.glbSelectionBeacon) {
      this.glbSelectionBeacon.visible = false;
    }
  }

  private syncActiveClippingPlanes() {
    this.rootClipGroup.clippingPlanes = this.clippingPlane ? [this.clippingPlane] : [];
    const exteriorClipPlanes: THREE.Plane[] = [];
    if (this.isCutawayActive) exteriorClipPlanes.push(this.cutawayClippingPlane);
    if (this.clippingPlane) exteriorClipPlanes.push(this.clippingPlane);
    this.exteriorClipGroup.clippingPlanes = exteriorClipPlanes;

    const exteriorIds = new Set(['lv', 'rv', 'ra', 'la', 'coronary-circulation']);
    for (const [structId, materials] of this.materialsMap.entries()) {
      const planes: THREE.Plane[] = [];
      if (this.isCutawayActive && exteriorIds.has(structId)) {
        planes.push(this.cutawayClippingPlane);
      }
      if (this.clippingPlane) {
        planes.push(this.clippingPlane);
      }
      for (const mat of materials) {
        mat.clippingPlanes = planes;
        mat.clipShadows = true;
        mat.needsUpdate = true;
      }
    }

    if (this.customGlbGroup) {
      const glbPlanes: THREE.Plane[] = [];
      if (this.isCutawayActive) glbPlanes.push(this.cutawayClippingPlane);
      if (this.clippingPlane) glbPlanes.push(this.clippingPlane);
      this.customGlbGroup.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          for (const mat of mats) {
            mat.clippingPlanes = glbPlanes;
            mat.clipShadows = true;
            mat.needsUpdate = true;
          }
        }
      });
    }
  }

  /**
   * Set dynamic axial cross-section clipping plane (WebGL2 materials + WebGPU ClippingGroup)
   */
  public setClippingPlanePosition(position: number | null) {
    if (position === null) {
      this.clippingPlane = null;
    } else if (!this.clippingPlane) {
      this.clippingPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), position);
    } else {
      this.clippingPlane.constant = position;
    }
    this.syncActiveClippingPlanes();
  }

  /**
   * Set dedicated bisected half-heart cutaway mode with live valve action
   * Syncs both WebGL2 material clippingPlanes and WebGPU ClippingGroup.
   */
  public setCutawayMode(active: boolean) {
    this.isCutawayActive = active;
    this.syncActiveClippingPlanes();

    if (this.valvesGroup) {
      this.valvesGroup.visible = true;
    }
  }

  public getCutawayMode(): boolean {
    return this.isCutawayActive;
  }

  public getValveState() {
    return this.currentValveState;
  }

  /**
   * Load custom external .GLB file at runtime with robust buffer resolution and graceful fallback
   */
  public async loadGlbModel(fileOrUrl: string | File): Promise<THREE.Group> {
    const loader = new GLTFLoader();
    let arrayBuffer: ArrayBuffer;

    const isGlbBuffer = (buf: ArrayBuffer): boolean => {
      if (buf.byteLength < 12) return false;
      const magic = new DataView(buf).getUint32(0, true);
      return magic === 0x46546c67; // 'glTF'
    };

    if (fileOrUrl instanceof File) {
      arrayBuffer = await fileOrUrl.arrayBuffer();
    } else {
      const candidates = [
        fileOrUrl,
        typeof window !== 'undefined'
          ? `${window.location.origin}${fileOrUrl.startsWith('/') ? '' : '/'}${fileOrUrl}`
          : fileOrUrl,
        fileOrUrl.startsWith('/') ? fileOrUrl.slice(1) : `/${fileOrUrl}`,
        `./${fileOrUrl.replace(/^\//, '')}`,
      ];
      let loadedBuf: ArrayBuffer | null = null;
      let lastErr: Error | null = null;

      for (const candidate of candidates) {
        try {
          const res = await fetch(candidate);
          if (res.ok) {
            const buf = await res.arrayBuffer();
            if (isGlbBuffer(buf)) {
              loadedBuf = buf;
              break;
            }
            lastErr = new Error(`Non-GLB response received from ${candidate}`);
          }
        } catch (e) {
          lastErr = e instanceof Error ? e : new Error(String(e));
        }
      }

      if (!loadedBuf) {
        throw new Error(lastErr?.message || `Failed to fetch 3D model asset from ${fileOrUrl}`);
      }
      arrayBuffer = loadedBuf;
    }

    return new Promise((resolve, reject) => {
      loader.parse(
        arrayBuffer,
        '',
        (gltf) => {
          try {
            const rawScene = gltf.scene;
            rawScene.name = 'CustomGlbHeart';

            const nextSubMeshMap = new Map<string, THREE.Object3D>();
            const nextOrigPos = new Map<string, THREE.Vector3>();
            const nextOrigScales = new Map<string, THREE.Vector3>();
            const nextOrigRots = new Map<string, THREE.Euler>();
            const rawMeshes: THREE.Mesh[] = [];

            // Traverse GLTF scene, tag structureId, ensure DoubleSide, and cache nodes
            rawScene.traverse((child) => {
              const rawName = child.name.toLowerCase().replace(/_mesh$/, '');
              let matchedId: string | null = null;

              if (rawName.includes('lad')) {
                matchedId = 'lad';
              } else if (rawName.includes('lcx')) {
                matchedId = 'lcx';
              } else if (rawName.includes('rca')) {
                matchedId = 'rca';
              } else if (rawName.includes('vessel_lm') || rawName.includes('leftmain')) {
                matchedId = 'coronary-circulation';
              } else if (rawName.includes('aorta')) {
                matchedId = 'aorta';
              } else if (rawName.includes('pulmonary_trunk') || rawName.includes('pulmonary_artery') || rawName === 'pa') {
                matchedId = 'pulmonary-artery';
              } else if (rawName.includes('left_atrium') || rawName === 'la') {
                matchedId = 'la';
              } else if (rawName.includes('right_atrium') || rawName === 'ra') {
                matchedId = 'ra';
              } else if (rawName.includes('myocardium') || rawName.includes('ventricular') || rawName === 'lv' || rawName.includes('septum')) {
                matchedId = 'lv';
              } else if (rawName === 'rv' || rawName.includes('papillary_muscle_rv')) {
                matchedId = 'rv';
              } else if (rawName.includes('svc') || rawName.includes('superior_vena_cava')) {
                matchedId = 'svc';
              } else if (rawName.includes('mitral')) {
                matchedId = 'mitral-valve';
              } else if (rawName.includes('tricuspid')) {
                matchedId = 'tricuspid-valve';
              } else if (rawName.includes('pulmonary_valve')) {
                matchedId = 'pulmonary-valve';
              } else if (rawName.includes('aortic_valve')) {
                matchedId = 'aortic-valve';
              } else if (HEART_ANATOMY_DATA[rawName]) {
                matchedId = rawName;
              } else if (rawName.includes('coronary') || rawName.includes('circulation')) {
                matchedId = 'coronary-circulation';
              }

              if (matchedId) {
                child.userData = { ...child.userData, structureId: matchedId };
                if (!nextSubMeshMap.has(matchedId)) {
                  nextSubMeshMap.set(matchedId, child);
                  nextOrigPos.set(matchedId, child.position.clone());
                  nextOrigScales.set(matchedId, child.scale.clone());
                  nextOrigRots.set(matchedId, child.rotation.clone());
                }
              }

              if (child instanceof THREE.Mesh) {
                rawMeshes.push(child);
                child.castShadow = true;
                child.receiveShadow = true;
                if (child.material) {
                  try {
                    const mats = Array.isArray(child.material) ? child.material : [child.material];
                    mats.forEach((m) => {
                      m.side = THREE.DoubleSide;
                      this.glbMaterialDefaults.set(m, {
                        transparent: m.transparent,
                        opacity: m.opacity,
                        depthWrite: m.depthWrite,
                        wireframe:
                          'wireframe' in m ? Boolean((m as THREE.MeshStandardMaterial).wireframe) : false,
                      });
                    });
                  } catch (matErr) {
                    console.warn('Material setup warning:', matErr);
                  }
                }
              }
            });

            // Auto-center and normalize scale using dedicated wrapper pivot
            rawScene.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(rawScene);
            const center = box.getCenter(new THREE.Vector3());
            const size = box.getSize(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z);
            if (box.isEmpty() || !Number.isFinite(maxDim) || maxDim <= 0) {
              throw new Error('GLB scene contains empty or non-finite geometry bounds');
            }

            // Precompute radial explosion vectors for multi-part GLBs
            const nextAllMeshes: GlbMeshExplodeEntry[] = [];
            const meshBox = new THREE.Box3();
            const meshCenter = new THREE.Vector3();
            for (const m of rawMeshes) {
              meshBox.setFromObject(m);
              meshBox.getCenter(meshCenter);
              const dir = meshCenter.clone().sub(center);
              if (dir.lengthSq() < 1e-4) {
                dir.set(0, 1, 0);
              } else {
                dir.normalize();
              }
              nextAllMeshes.push({
                mesh: m,
                origPos: m.position.clone(),
                radialDir: dir,
              });
            }

            if (this.customGlbGroup) {
              this.exteriorClipGroup.remove(this.customGlbGroup);
            }
            this.disposeGlbOverlay();

            this.glbSubMeshMap = nextSubMeshMap;
            this.glbOriginalPositions = nextOrigPos;
            this.glbOriginalScales = nextOrigScales;
            this.glbOriginalRotations = nextOrigRots;
            this.glbAllMeshes = nextAllMeshes;

            // Hide procedural submeshes when custom GLB is loaded
            for (const group of this.subMeshMap.values()) {
              group.visible = false;
            }

            const pivot = new THREE.Group();
            pivot.name = 'CustomGlbPivot';
            pivot.add(rawScene);

            if (Number.isFinite(center.x) && Number.isFinite(center.y) && Number.isFinite(center.z)) {
              rawScene.position.set(-center.x, -center.y, -center.z);
            }

            const fitScale = 2.45 / maxDim;
            pivot.scale.setScalar(fitScale);
            pivot.position.set(0, 0, 0);

            this.baseGlbScale = fitScale;
            this.customGlbGroup = pivot;

            // Initialize skeletal animation mixer if model contains animations (e.g. beating_heart.glb)
            if (this.animationMixer) {
              this.animationMixer.stopAllAction();
              this.animationMixer = null;
            }
            if (gltf.animations && gltf.animations.length > 0) {
              this.animationMixer = new THREE.AnimationMixer(gltf.scene);
              gltf.animations.forEach((clip) => {
                this.animationMixer?.clipAction(clip).play();
              });
            }

            this.exteriorClipGroup.add(this.customGlbGroup);
            this.activeGlbLocalBounds = this.getModelLocalBounds();
            if (this.glbAllMeshes.length <= 1) {
              this.buildGlbExplodeCutawayOverlay(this.activeGlbLocalBounds);
            }
            this.syncActiveClippingPlanes();
            if (this.currentMode !== 'anatomical') {
              this.setVisualizationMode(this.currentMode);
            }
            if (this.currentExplodeAmount > 0.02) {
              this.setExplodedDissection(this.currentExplodeAmount);
            }
            if (this.highlightedId) {
              this.setHighlightedStructure(this.highlightedId);
            }
            resolve(this.customGlbGroup);
          } catch (processErr) {
            console.error('Error processing loaded GLB scene:', processErr);
            reject(processErr);
          }
        },
        (error) => {
          console.error(`GLTFLoader error parsing 3D asset:`, error);
          reject(error);
        },
      );
    });
  }

  /**
   * Restore procedural sub-meshes and remove custom GLB
   */
  public restoreProceduralModel() {
    if (this.animationMixer) {
      this.animationMixer.stopAllAction();
      this.animationMixer = null;
    }
    if (this.customGlbGroup) {
      this.exteriorClipGroup.remove(this.customGlbGroup);
      this.customGlbGroup = null;
    }
    this.disposeGlbOverlay();
    this.activeGlbLocalBounds.makeEmpty();
    this.glbSubMeshMap.clear();
    this.glbAllMeshes = [];
    this.glbOriginalPositions.clear();
    this.glbOriginalScales.clear();
    this.glbOriginalRotations.clear();
    for (const group of this.subMeshMap.values()) {
      group.visible = true;
    }
    this.setVisualizationMode(this.currentMode);
    this.setExplodedDissection(this.currentExplodeAmount);
    this.setHighlightedStructure(this.highlightedId);
  }

  /**
   * Compute bounding box of the currently active heart geometry in rootGroup local space.
   * Used to calibrate BloodFlowParticles splines to either GLB or procedural meshes.
   */
  public getModelLocalBounds(): THREE.Box3 {
    const box = new THREE.Box3();
    if (this.customGlbGroup) {
      this.customGlbGroup.updateMatrixWorld(true);
      const savedRot = this.rootGroup.rotation.clone();
      const savedPos = this.rootGroup.position.clone();
      const savedScale = this.rootGroup.scale.clone();
      this.rootGroup.rotation.set(0, 0, 0);
      this.rootGroup.position.set(0, 0, 0);
      this.rootGroup.scale.set(1, 1, 1);
      this.rootGroup.updateMatrixWorld(true);
      box.setFromObject(this.customGlbGroup);
      this.rootGroup.rotation.copy(savedRot);
      this.rootGroup.position.copy(savedPos);
      this.rootGroup.scale.copy(savedScale);
      this.rootGroup.updateMatrixWorld(true);
      if (!box.isEmpty()) return box;
    }

    const savedRot = this.rootGroup.rotation.clone();
    this.rootGroup.rotation.set(0, 0, 0);
    this.rootGroup.updateMatrixWorld(true);
    for (const [id, group] of this.subMeshMap.entries()) {
      if (id === 'mitral-valve' || id === 'tricuspid-valve' || id === 'aortic-valve' || id === 'pulmonary-valve') {
        continue;
      }
      if (group.visible) {
        box.expandByObject(group);
      }
    }
    this.rootGroup.rotation.copy(savedRot);
    this.rootGroup.updateMatrixWorld(true);

    if (box.isEmpty()) {
      box.set(new THREE.Vector3(-1.4, -1.9, -1.1), new THREE.Vector3(1.35, 2.2, 1.05));
    }
    return box;
  }

  public dispose() {
    this.textures.myoBump.dispose();
    this.textures.myoRoughness.dispose();
    this.textures.myoColorDetail.dispose();
    this.textures.vascularBump.dispose();
    this.textures.adiposeBump.dispose();

    this.disposeGlbOverlay();

    if (this.proceduralExplodeGuidesGroup) {
      this.proceduralExplodeGuidesGroup.traverse((obj) => {
        if (obj instanceof THREE.Line) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
    }

    if (this.conductionGroup) {
      this.conductionGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
    }

    if (this.glbSelectionBeacon) {
      this.glbSelectionBeacon.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
    }

    for (const group of this.subMeshMap.values()) {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
    }
    this.subMeshMap.clear();
    this.materialsMap.clear();
    this.originalPositions.clear();
  }
}
