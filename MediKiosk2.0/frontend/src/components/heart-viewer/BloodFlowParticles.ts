import * as THREE from 'three';

interface ParticleDatum {
  pathIndex: number;
  progress: number;
  speed: number;
  sizeScale: number;
  /** Cross-sectional laminar radial offset within the vessel lumen [-1, 1] */
  radialOffsetX: number;
  radialOffsetY: number;
  /** Phase offset for bolus wave clustering */
  bolusPhase: number;
}

type NormPoint = [number, number, number];

/**
 * Normalized anatomical control points relative to the active heart bounding box.
 * Coordinate convention (anterior view):
 *   +X = anatomical right (SVC/RA side)
 *   +Y = superior (great vessels / aortic arch)
 *   +Z = anterior (RV / LAD)
 */
const DEOX_PATHS_NORM: NormPoint[][] = [
  // Path A: SVC -> Right Atrium -> Tricuspid -> Right Ventricle -> RVOT -> Pulmonary Trunk -> Left PA
  [
    [0.24, 0.45, -0.02],
    [0.23, 0.27, 0.04],
    [0.24, 0.09, 0.10],
    [0.16, -0.04, 0.16],
    [0.11, -0.18, 0.22],
    [0.05, -0.22, 0.23],
    [0.03, 0.05, 0.21],
    [-0.02, 0.24, 0.17],
    [-0.14, 0.30, 0.04],
    [-0.35, 0.28, -0.08],
  ],
  // Path B: IVC -> Right Atrium -> Tricuspid -> Right Ventricle -> Pulmonary Trunk -> Right PA
  [
    [0.21, -0.40, -0.10],
    [0.22, -0.16, -0.04],
    [0.23, 0.05, 0.08],
    [0.15, -0.05, 0.15],
    [0.10, -0.19, 0.20],
    [0.03, 0.04, 0.20],
    [-0.02, 0.24, 0.16],
    [0.08, 0.28, 0.02],
    [0.29, 0.26, -0.08],
  ],
];

const OX_PATHS_NORM: NormPoint[][] = [
  // Path C: Left Pulmonary Veins -> Left Atrium -> Mitral -> LV -> LVOT -> Ascending Aorta -> Arch -> Head Trunk
  [
    [-0.36, 0.19, -0.19],
    [-0.24, 0.14, -0.14],
    [-0.16, 0.10, -0.11],
    [-0.14, -0.02, -0.02],
    [-0.15, -0.21, 0.07],
    [-0.21, -0.34, 0.11],
    [-0.08, -0.12, 0.08],
    [-0.02, 0.08, 0.04],
    [0.02, 0.25, 0.05],
    [-0.02, 0.39, 0.00],
    [0.07, 0.48, 0.02],
  ],
  // Path D: Right Pulmonary Veins -> Left Atrium -> Mitral -> LV -> Aortic Arch -> Descending Aorta
  [
    [0.25, 0.18, -0.21],
    [0.06, 0.14, -0.16],
    [-0.14, 0.09, -0.10],
    [-0.13, -0.03, 0.00],
    [-0.14, -0.22, 0.08],
    [-0.19, -0.33, 0.10],
    [-0.07, -0.10, 0.07],
    [-0.01, 0.09, 0.04],
    [0.02, 0.25, 0.05],
    [-0.12, 0.38, -0.09],
    [-0.18, 0.14, -0.21],
    [-0.17, -0.21, -0.23],
  ],
];

const CORONARY_PATHS_NORM: NormPoint[][] = [
  // LAD: Left Main -> Anterior Interventricular Sulcus -> Cardiac Apex
  [
    [-0.02, 0.10, 0.15],
    [-0.05, 0.02, 0.28],
    [-0.08, -0.10, 0.32],
    [-0.13, -0.24, 0.29],
    [-0.20, -0.37, 0.20],
  ],
  // LCX: Left Main -> Left Atrioventricular Groove -> Posterolateral Wall
  [
    [-0.02, 0.10, 0.15],
    [-0.14, 0.06, 0.24],
    [-0.27, -0.02, 0.14],
    [-0.32, -0.12, -0.05],
    [-0.27, -0.24, -0.19],
  ],
  // RCA: Right Aortic Sinus -> Right Atrioventricular Groove -> Inferior Margin
  [
    [0.04, 0.09, 0.17],
    [0.16, 0.04, 0.25],
    [0.26, -0.07, 0.20],
    [0.25, -0.21, 0.08],
    [0.14, -0.30, -0.08],
  ],
];

const DEFAULT_HEART_BOUNDS = new THREE.Box3(
  new THREE.Vector3(-1.45, -1.95, -1.1),
  new THREE.Vector3(1.35, 2.25, 1.05),
);

const FORWARD_Z = new THREE.Vector3(0, 0, 1);
const WORLD_UP = new THREE.Vector3(0, 1, 0);

/**
 * Create a sleek hydrodynamic spindle geometry aligned along +Z for laminar streak rendering.
 */
function createStreamStreakGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 12, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Taper rear (-Z) smoothly into a streamlined tail, round leading (+Z) head
    const taper = z >= 0 ? 1.0 - z * 0.25 : Math.max(0.18, 1.0 + z * 0.82);
    pos.setXYZ(i, x * taper, y * taper, z * 1.45);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Phase-locked 3D hemodynamic laminar blood-flow engine.
 *
 * Renders curved laminar streamline ribbons, pulsing oxygenated (crimson) and
 * deoxygenated (cyan-blue) bolus waves accelerating during ventricular systole
 * (`0.26..0.54`), and diastolic coronary micro-perfusion (`0.56..0.96`).
 * Calibrated to both GLB specimens and procedural heart geometry.
 */
export class BloodFlowParticles {
  public rootGroup: THREE.Group;
  private guidesGroup: THREE.Group;
  private deoxMesh: THREE.InstancedMesh;
  private oxMesh: THREE.InstancedMesh;
  private coronaryMesh: THREE.InstancedMesh;

  private deoxMat: THREE.MeshPhysicalMaterial;
  private oxMat: THREE.MeshPhysicalMaterial;
  private coronaryMat: THREE.MeshPhysicalMaterial;

  private deoxGuideMat: THREE.MeshBasicMaterial;
  private oxGuideMat: THREE.MeshBasicMaterial;
  private coronaryGuideMat: THREE.MeshBasicMaterial;

  private deoxParticles: ParticleDatum[];
  private oxParticles: ParticleDatum[];
  private coronaryParticles: ParticleDatum[];

  private deoxSplines: THREE.CatmullRomCurve3[] = [];
  private oxSplines: THREE.CatmullRomCurve3[] = [];
  private coronarySplines: THREE.CatmullRomCurve3[] = [];

  private activeBounds: THREE.Box3 = DEFAULT_HEART_BOUNDS.clone();
  private particleRadius = 0.022;
  private lumenSpread = 0.036;
  private dummy: THREE.Object3D;
  private tempPos = new THREE.Vector3();
  private tempTangent = new THREE.Vector3();
  private tempRight = new THREE.Vector3();
  private tempUp = new THREE.Vector3();
  private tempQuat = new THREE.Quaternion();
  private tempColor = new THREE.Color();

  private deoxBaseColor = new THREE.Color('#0ea5e9');
  private deoxPeakColor = new THREE.Color('#bae6fd');
  private oxBaseColor = new THREE.Color('#ef4444');
  private oxPeakColor = new THREE.Color('#fecdd3');
  private corBaseColor = new THREE.Color('#fb923c');
  private corPeakColor = new THREE.Color('#fef08a');

  private isVisible = false;
  private isReducedMotion = false;

  constructor(initialVisible = false) {
    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'BloodFlowParticlesRoot';
    this.isVisible = initialVisible;
    this.rootGroup.visible = initialVisible;

    this.guidesGroup = new THREE.Group();
    this.guidesGroup.name = 'BloodFlowStreamlineGuides';
    this.rootGroup.add(this.guidesGroup);

    this.dummy = new THREE.Object3D();

    const streakGeo = createStreamStreakGeometry();

    // Base color stays white so per-instance bolus coloring multiplies cleanly
    this.deoxMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0.9,
      roughness: 0.16,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.94,
    });

    this.oxMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color('#dc2626'),
      emissiveIntensity: 0.95,
      roughness: 0.16,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.95,
    });

    this.coronaryMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color('#ea580c'),
      emissiveIntensity: 0.95,
      roughness: 0.18,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.92,
    });

    this.deoxGuideMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#38bdf8'),
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    this.oxGuideMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#fb7185'),
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    this.coronaryGuideMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#fb923c'),
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });

    const CHAMBER_COUNT = 210;
    const CORONARY_COUNT = 108;

    this.deoxMesh = new THREE.InstancedMesh(streakGeo, this.deoxMat, CHAMBER_COUNT);
    this.oxMesh = new THREE.InstancedMesh(streakGeo, this.oxMat, CHAMBER_COUNT);
    this.coronaryMesh = new THREE.InstancedMesh(streakGeo, this.coronaryMat, CORONARY_COUNT);

    this.deoxMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.oxMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coronaryMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.deoxParticles = [];
    this.oxParticles = [];
    this.coronaryParticles = [];

    for (let i = 0; i < CHAMBER_COUNT; i++) {
      // Arrange particles into 3 laminar strands + clustered bolus waves
      const strandAngle = ((i % 5) / 5) * Math.PI * 2;
      const radialMag = i % 5 === 0 ? 0 : 0.55 + (i % 3) * 0.22;
      this.deoxParticles.push({
        pathIndex: i % DEOX_PATHS_NORM.length,
        progress: (i / CHAMBER_COUNT) % 1,
        speed: 0.22 + (i % 5) * 0.012,
        sizeScale: i % 5 === 0 ? 1.15 : 0.78 + (i % 4) * 0.08,
        radialOffsetX: Math.cos(strandAngle) * radialMag,
        radialOffsetY: Math.sin(strandAngle) * radialMag,
        bolusPhase: (i % 7) / 7,
      });
      this.oxParticles.push({
        pathIndex: i % OX_PATHS_NORM.length,
        progress: (i / CHAMBER_COUNT) % 1,
        speed: 0.24 + (i % 5) * 0.012,
        sizeScale: i % 5 === 0 ? 1.15 : 0.78 + (i % 4) * 0.08,
        radialOffsetX: Math.cos(strandAngle + 0.6) * radialMag,
        radialOffsetY: Math.sin(strandAngle + 0.6) * radialMag,
        bolusPhase: (i % 7) / 7,
      });
      this.deoxMesh.setColorAt(i, this.deoxBaseColor);
      this.oxMesh.setColorAt(i, this.oxBaseColor);
    }

    for (let i = 0; i < CORONARY_COUNT; i++) {
      const strandAngle = ((i % 3) / 3) * Math.PI * 2;
      const radialMag = i % 3 === 0 ? 0 : 0.35;
      this.coronaryParticles.push({
        pathIndex: i % CORONARY_PATHS_NORM.length,
        progress: (i / CORONARY_COUNT) % 1,
        speed: 0.27 + (i % 4) * 0.014,
        sizeScale: 0.62 + (i % 4) * 0.07,
        radialOffsetX: Math.cos(strandAngle) * radialMag,
        radialOffsetY: Math.sin(strandAngle) * radialMag,
        bolusPhase: (i % 5) / 5,
      });
      this.coronaryMesh.setColorAt(i, this.corBaseColor);
    }

    if (this.deoxMesh.instanceColor) this.deoxMesh.instanceColor.needsUpdate = true;
    if (this.oxMesh.instanceColor) this.oxMesh.instanceColor.needsUpdate = true;
    if (this.coronaryMesh.instanceColor) this.coronaryMesh.instanceColor.needsUpdate = true;

    this.rootGroup.add(this.deoxMesh);
    this.rootGroup.add(this.oxMesh);
    this.rootGroup.add(this.coronaryMesh);

    this.calibrateToBounds(DEFAULT_HEART_BOUNDS);
  }

  /**
   * Calibrate all venous, arterial, and coronary streamlines to the active heart model's bounding box.
   */
  public calibrateToBounds(bounds: THREE.Box3, isGlb = false): void {
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    bounds.getSize(size);
    bounds.getCenter(center);

    if (
      !Number.isFinite(size.x) ||
      !Number.isFinite(size.y) ||
      !Number.isFinite(size.z) ||
      size.lengthSq() < 0.01
    ) {
      return;
    }

    this.activeBounds.copy(bounds);
    const maxDim = Math.max(size.x, size.y, size.z);
    // Photorealistic GLBs have slightly tighter vessel silhouette than the procedural mesh
    const glbTighten = isGlb ? 0.92 : 1.0;

    this.particleRadius = Math.max(0.013, Math.min(0.028, maxDim * 0.0062));
    this.lumenSpread = this.particleRadius * 1.45;

    const mapPoints = (pts: NormPoint[], isCoronary = false): THREE.CatmullRomCurve3 => {
      const zScale = isCoronary && isGlb ? 1.06 : glbTighten;
      const vectors = pts.map(
        ([nx, ny, nz]) =>
          new THREE.Vector3(
            center.x + nx * size.x * glbTighten,
            center.y + ny * size.y * glbTighten,
            center.z + nz * size.z * zScale,
          ),
      );
      return new THREE.CatmullRomCurve3(vectors, false, 'catmullrom', 0.45);
    };

    this.deoxSplines = DEOX_PATHS_NORM.map((pts) => mapPoints(pts, false));
    this.oxSplines = OX_PATHS_NORM.map((pts) => mapPoints(pts, false));
    this.coronarySplines = CORONARY_PATHS_NORM.map((pts) => mapPoints(pts, true));

    this.rebuildStreamlineGuides();
    this.forcePositionSnapshot();
  }

  private rebuildStreamlineGuides(): void {
    while (this.guidesGroup.children.length > 0) {
      const child = this.guidesGroup.children[0];
      this.guidesGroup.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
      }
    }

    const guideRadius = this.particleRadius * 0.55;
    const addGuides = (
      splines: THREE.CatmullRomCurve3[],
      mat: THREE.MeshBasicMaterial,
      radiusScale = 1,
    ) => {
      for (const spline of splines) {
        const geo = new THREE.TubeGeometry(spline, 56, guideRadius * radiusScale, 8, false);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.renderOrder = 2;
        this.guidesGroup.add(mesh);
      }
    };

    addGuides(this.deoxSplines, this.deoxGuideMat, 1.0);
    addGuides(this.oxSplines, this.oxGuideMat, 1.0);
    addGuides(this.coronarySplines, this.coronaryGuideMat, 0.72);
  }

  private forcePositionSnapshot(): void {
    this.positionParticlesOnSplines(
      this.deoxParticles,
      this.deoxSplines,
      this.deoxMesh,
      0,
      this.deoxBaseColor,
      this.deoxPeakColor,
      () => 1.0,
      () => 0.25,
    );
    this.positionParticlesOnSplines(
      this.oxParticles,
      this.oxSplines,
      this.oxMesh,
      0,
      this.oxBaseColor,
      this.oxPeakColor,
      () => 1.0,
      () => 0.25,
    );
    this.positionParticlesOnSplines(
      this.coronaryParticles,
      this.coronarySplines,
      this.coronaryMesh,
      0,
      this.corBaseColor,
      this.corPeakColor,
      () => 1.0,
      () => 0.25,
    );
  }

  private positionParticlesOnSplines(
    particles: ParticleDatum[],
    splines: THREE.CatmullRomCurve3[],
    mesh: THREE.InstancedMesh,
    dt: number,
    baseColor: THREE.Color,
    peakColor: THREE.Color,
    getSegmentMultiplier: (progress: number) => number,
    getBolusIntensity: (progress: number, bolusPhase: number) => number,
  ): void {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const spline = splines[p.pathIndex];
      if (!spline) continue;

      const mult = getSegmentMultiplier(p.progress);
      p.progress += dt * p.speed * mult;
      if (p.progress >= 1.0) p.progress -= 1.0;

      spline.getPointAt(p.progress, this.tempPos);
      spline.getTangentAt(p.progress, this.tempTangent).normalize();

      // Compute stable orthogonal frame for laminar strand spread within vessel lumen
      this.tempRight.crossVectors(this.tempTangent, WORLD_UP);
      if (this.tempRight.lengthSq() < 0.001) {
        this.tempRight.set(1, 0, 0);
      } else {
        this.tempRight.normalize();
      }
      this.tempUp.crossVectors(this.tempRight, this.tempTangent).normalize();

      const spread = this.lumenSpread * (0.75 + Math.min(0.6, (mult - 1.0) * 0.25));
      this.tempPos.addScaledVector(this.tempRight, p.radialOffsetX * spread);
      this.tempPos.addScaledVector(this.tempUp, p.radialOffsetY * spread);

      this.tempQuat.setFromUnitVectors(FORWARD_Z, this.tempTangent);

      const bolus = getBolusIntensity(p.progress, p.bolusPhase);
      const r = this.particleRadius * p.sizeScale * (0.88 + bolus * 0.34);
      const streak = 1.25 + Math.min(3.4, Math.max(0, mult - 0.8) * 1.15 + bolus * 0.85);

      this.dummy.position.copy(this.tempPos);
      this.dummy.quaternion.copy(this.tempQuat);
      this.dummy.scale.set(r, r, r * streak);
      this.dummy.updateMatrix();
      mesh.setMatrixAt(i, this.dummy.matrix);

      this.tempColor.copy(baseColor).lerp(peakColor, Math.max(0, Math.min(1, bolus)));
      mesh.setColorAt(i, this.tempColor);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }

  /**
   * Phase-locked hemodynamic flow updates calibrated to systole (`0.26..0.54`),
   * diastole (`0.56..0.96`), and clinical cardiac rhythm.
   */
  public update(
    delta: number,
    cardiacPhase: number,
    bpm: number,
    flowSpeed = 1.0,
    reducedMotion = false,
    rhythm = 'normal',
  ): void {
    if (!this.isVisible) return;
    if (reducedMotion || this.isReducedMotion) {
      if (delta === 0) {
        this.forcePositionSnapshot();
      }
      return;
    }

    // Atrial systole (0.04 - 0.22): AV valve filling boost (lost in AFib/VTach)
    // Ventricular systole (0.26 - 0.54): high-velocity PA & Aortic ejection bolus wave
    // Ventricular diastole (0.56 - 0.96): peak coronary micro-perfusion wave
    let ejectionSurge = 0.88;
    let avSurge = 0.92;
    let coronaryDiastolicSurge = 0.55;
    let systolicPulseWave = 0;
    let diastolicCoronaryWave = 0.25;

    if (rhythm === 'vtach') {
      const erratic = Math.abs(Math.sin(cardiacPhase * Math.PI * 2));
      ejectionSurge = 1.1 + 0.85 * erratic;
      avSurge = 0.65;
      coronaryDiastolicSurge = 0.42;
      systolicPulseWave = 0.55 * erratic;
      diastolicCoronaryWave = 0.2;
    } else if (cardiacPhase >= 0.26 && cardiacPhase <= 0.54) {
      const p = (cardiacPhase - 0.26) / 0.28;
      const wave = Math.sin(p * Math.PI);
      const systoleGain = rhythm === 'stemi' ? 1.65 : rhythm === 'afib' ? 1.85 : 2.65;
      ejectionSurge = 1.0 + systoleGain * wave;
      systolicPulseWave = wave;
      // Systolic myocardial wall compression transiently throttles epicardial-to-endocardial coronary flow
      coronaryDiastolicSurge = 0.28;
      diastolicCoronaryWave = 0.08;
    } else if (cardiacPhase >= 0.04 && cardiacPhase <= 0.22) {
      const p = (cardiacPhase - 0.04) / 0.18;
      const wave = Math.sin(p * Math.PI);
      avSurge = rhythm === 'afib' ? 0.95 : 1.0 + 1.55 * wave;
      coronaryDiastolicSurge = 0.9;
      diastolicCoronaryWave = 0.45;
    } else if (cardiacPhase > 0.54) {
      const p = (cardiacPhase - 0.54) / 0.46;
      const wave = Math.sin(p * Math.PI);
      const stemiDamp = rhythm === 'stemi' ? 0.62 : 1.0;
      coronaryDiastolicSurge = (0.85 + 1.75 * wave) * stemiDamp;
      diastolicCoronaryWave = (0.35 + 0.65 * wave) * stemiDamp;
    }

    // Modulate guide ribbon opacity & droplet emissive intensity in sync with cardiac wave
    this.deoxGuideMat.opacity = 0.13 + systolicPulseWave * 0.22;
    this.oxGuideMat.opacity = 0.15 + systolicPulseWave * 0.26;
    this.coronaryGuideMat.opacity = 0.14 + diastolicCoronaryWave * 0.30;

    this.deoxMat.emissiveIntensity = 0.72 + systolicPulseWave * 0.75;
    this.oxMat.emissiveIntensity = 0.78 + systolicPulseWave * 0.85;
    this.coronaryMat.emissiveIntensity = 0.68 + diastolicCoronaryWave * 0.9;

    const dt = Math.min(delta, 0.05) * flowSpeed * Math.max(0.55, bpm / 72);

    this.positionParticlesOnSplines(
      this.deoxParticles,
      this.deoxSplines,
      this.deoxMesh,
      dt,
      this.deoxBaseColor,
      this.deoxPeakColor,
      (progress) => {
        if (progress > 0.24 && progress < 0.52) return avSurge;
        if (progress >= 0.54) return ejectionSurge;
        return 0.92;
      },
      (progress, bolusPhase) => {
        if (progress >= 0.54) {
          const waveCluster = 0.5 + 0.5 * Math.sin((progress - cardiacPhase * 0.65 + bolusPhase) * Math.PI * 4);
          return Math.min(1, systolicPulseWave * 0.85 + waveCluster * 0.25);
        }
        return 0.18 + (avSurge - 0.9) * 0.28;
      },
    );

    this.positionParticlesOnSplines(
      this.oxParticles,
      this.oxSplines,
      this.oxMesh,
      dt,
      this.oxBaseColor,
      this.oxPeakColor,
      (progress) => {
        if (progress > 0.22 && progress < 0.48) return avSurge;
        if (progress >= 0.52) return ejectionSurge;
        return 0.95;
      },
      (progress, bolusPhase) => {
        if (progress >= 0.52) {
          const waveCluster = 0.5 + 0.5 * Math.sin((progress - cardiacPhase * 0.65 + bolusPhase) * Math.PI * 4);
          return Math.min(1, systolicPulseWave * 0.9 + waveCluster * 0.28);
        }
        return 0.22 + (avSurge - 0.9) * 0.28;
      },
    );

    this.positionParticlesOnSplines(
      this.coronaryParticles,
      this.coronarySplines,
      this.coronaryMesh,
      dt,
      this.corBaseColor,
      this.corPeakColor,
      () => coronaryDiastolicSurge,
      (progress, bolusPhase) => {
        const waveCluster = 0.5 + 0.5 * Math.sin((progress * 2 - cardiacPhase + bolusPhase) * Math.PI * 3);
        return Math.min(1, diastolicCoronaryWave * 0.85 + waveCluster * 0.25);
      },
    );
  }

  public setReducedMotion(reduced: boolean): void {
    this.isReducedMotion = reduced;
  }

  public setVisible(visible: boolean): void {
    this.isVisible = visible;
    this.rootGroup.visible = visible;
    if (visible) {
      this.forcePositionSnapshot();
    }
  }

  public getVisible(): boolean {
    return this.isVisible;
  }

  public dispose(): void {
    while (this.guidesGroup.children.length > 0) {
      const child = this.guidesGroup.children[0];
      this.guidesGroup.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
      }
    }

    this.deoxGuideMat.dispose();
    this.oxGuideMat.dispose();
    this.coronaryGuideMat.dispose();

    for (const mesh of [this.deoxMesh, this.oxMesh, this.coronaryMesh]) {
      mesh.geometry.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  }
}
