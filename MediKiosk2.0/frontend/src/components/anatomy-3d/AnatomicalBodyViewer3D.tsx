import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import {
  RotateCcw,
  Layers,
  Activity,
  Compass,
  Eye,
} from 'lucide-react';
import { BODY_MAP_ZONES, type BodyZoneDefinition, type BodyZoneId } from '../anatomy-overlays/bodyMap2DData';

export interface AnatomicalBodyViewer3DProps {
  selectedOrganId?: string | null;
  onSelectOrgan?: (organId: string) => void;
  onReportPain?: (organId: string, organName: string) => void;
  patientLanguage?: 'en' | 'hi';
  modelGender?: 'male' | 'female';
  onGenderChange?: (gender: 'male' | 'female') => void;
  compact?: boolean;
  className?: string;
}

interface OrganMeshDef {
  id: string;
  nameEn: string;
  nameHi: string;
  system: string;
  zoneId: BodyZoneId;
  femaleOnly?: boolean;
  color: number;
  emissive: number;
  position: [number, number, number];
  scale: [number, number, number];
  geometryType:
    | 'brain'
    | 'heart'
    | 'lungs'
    | 'liver'
    | 'stomach'
    | 'kidneys'
    | 'intestines'
    | 'thyroid'
    | 'bladder'
    | 'uterus'
    | 'ovaries'
    | 'spine'
    | 'knees';
}

const ORGAN_3D_DEFS: OrganMeshDef[] = [
  {
    id: 'brain',
    nameEn: 'Brain & Cerebrum',
    nameHi: 'मस्तिष्क (सिर)',
    system: 'Nervous System',
    zoneId: 'head_neck',
    color: 0x7c3aed,
    emissive: 0x4c1d95,
    position: [0, 1.63, 0.02],
    scale: [0.11, 0.115, 0.125],
    geometryType: 'brain',
  },
  {
    id: 'thyroid',
    nameEn: 'Thyroid & Throat',
    nameHi: 'थायराइड / गला',
    system: 'Endocrine System',
    zoneId: 'head_neck',
    color: 0xdb2777,
    emissive: 0x831843,
    position: [0, 1.43, 0.052],
    scale: [0.05, 0.032, 0.028],
    geometryType: 'thyroid',
  },
  {
    id: 'lungs',
    nameEn: 'Lungs & Airways',
    nameHi: 'फेफड़े (श्वसन तंत्र)',
    system: 'Respiratory System',
    zoneId: 'chest_heart',
    color: 0x0284c7,
    emissive: 0x075985,
    position: [0, 1.23, 0.0],
    scale: [0.21, 0.21, 0.135],
    geometryType: 'lungs',
  },
  {
    id: 'heart',
    nameEn: 'Heart & Coronary Vessels',
    nameHi: 'हृदय और कोरोनरी वाहिकाएं',
    system: 'Cardiovascular System',
    zoneId: 'chest_heart',
    color: 0xdc2626,
    emissive: 0x7f1d1d,
    position: [-0.036, 1.21, 0.048],
    scale: [0.068, 0.08, 0.068],
    geometryType: 'heart',
  },
  {
    id: 'liver',
    nameEn: 'Liver (Right Hypochondrium)',
    nameHi: 'यकृत / लिवर',
    system: 'Hepatobiliary System',
    zoneId: 'upper_abdomen',
    color: 0x991b1b,
    emissive: 0x450a0a,
    position: [0.068, 1.06, 0.03],
    scale: [0.12, 0.09, 0.08],
    geometryType: 'liver',
  },
  {
    id: 'stomach',
    nameEn: 'Stomach (Gastric Pouch)',
    nameHi: 'आमाशय / पेट',
    system: 'Digestive System',
    zoneId: 'upper_abdomen',
    color: 0xe11d48,
    emissive: 0x881337,
    position: [-0.06, 1.05, 0.032],
    scale: [0.072, 0.082, 0.062],
    geometryType: 'stomach',
  },
  {
    id: 'kidneys',
    nameEn: 'Kidneys (Bilateral Renal)',
    nameHi: 'गुर्दे / किडनी',
    system: 'Urinary System',
    zoneId: 'lower_abdomen',
    color: 0xd97706,
    emissive: 0x78350f,
    position: [0, 1.04, -0.036],
    scale: [0.165, 0.068, 0.048],
    geometryType: 'kidneys',
  },
  {
    id: 'small_intestine',
    nameEn: 'Intestines & Colon',
    nameHi: 'आंतें और बृहदान्त्र',
    system: 'Digestive System',
    zoneId: 'lower_abdomen',
    color: 0xea580c,
    emissive: 0x7c2d12,
    position: [0, 0.92, 0.025],
    scale: [0.12, 0.105, 0.068],
    geometryType: 'intestines',
  },
  {
    id: 'uterus',
    nameEn: 'Uterus & Pelvic Reproductive',
    nameHi: 'गर्भाशय (यूटेरस)',
    system: 'Reproductive System',
    zoneId: 'lower_abdomen',
    femaleOnly: true,
    color: 0xdb2777,
    emissive: 0x831843,
    position: [0, 0.875, 0.015],
    scale: [0.048, 0.055, 0.036],
    geometryType: 'uterus',
  },
  {
    id: 'ovaries',
    nameEn: 'Ovaries (Bilateral)',
    nameHi: 'अंडाशय (ओवरीज़)',
    system: 'Reproductive System',
    zoneId: 'lower_abdomen',
    femaleOnly: true,
    color: 0xbe185d,
    emissive: 0x831843,
    position: [0, 0.885, 0.012],
    scale: [0.095, 0.035, 0.035],
    geometryType: 'ovaries',
  },
  {
    id: 'bladder',
    nameEn: 'Urinary Bladder',
    nameHi: 'मूत्राशय',
    system: 'Urinary System',
    zoneId: 'lower_abdomen',
    color: 0x0891b2,
    emissive: 0x164e63,
    position: [0, 0.825, 0.042],
    scale: [0.045, 0.042, 0.038],
    geometryType: 'bladder',
  },
  {
    id: 'spine',
    nameEn: 'Vertebral Column (Spine)',
    nameHi: 'रीढ़ की हड्डी (स्पाइन)',
    system: 'Musculoskeletal System',
    zoneId: 'back_spine',
    color: 0x0f172a,
    emissive: 0x1e293b,
    position: [0, 1.15, -0.052],
    scale: [0.035, 0.36, 0.035],
    geometryType: 'spine',
  },
  {
    id: 'knees',
    nameEn: 'Knees & Joint Mobility',
    nameHi: 'घुटने और जोड़',
    system: 'Musculoskeletal System',
    zoneId: 'lower_abdomen',
    color: 0x059669,
    emissive: 0x064e3b,
    position: [0, 0.41, 0.018],
    scale: [0.11, 0.048, 0.048],
    geometryType: 'knees',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// High-Fidelity Procedural Organ Mesh Builders
// ─────────────────────────────────────────────────────────────────────────────

function makeOrganMaterial(color: number, emissive: number, opacity = 0.94): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    emissive,
    emissiveIntensity: 0.32,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.65,
    transparent: true,
    opacity,
  });
}

function createBrainMesh(color: number, emissive: number): THREE.Group {
  const group = new THREE.Group();
  const mat = makeOrganMaterial(color, emissive, 0.95);

  [-0.38, 0.38].forEach((side) => {
    const geo = new THREE.SphereGeometry(0.72, 40, 40);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const wave = Math.sin(x * 12.0) * Math.cos(y * 14.0) * Math.sin(z * 10.0) * 0.045;
      pos.setXYZ(i, x + wave, y + wave * 0.8, z + wave);
    }
    geo.computeVertexNormals();
    geo.scale(0.75, 0.95, 1.12);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(side, 0.08, 0);
    group.add(mesh);
  });

  [-0.28, 0.28].forEach((side) => {
    const cbGeo = new THREE.SphereGeometry(0.32, 20, 20);
    cbGeo.scale(0.85, 0.65, 0.85);
    const cb = new THREE.Mesh(cbGeo, mat);
    cb.position.set(side, -0.52, -0.28);
    group.add(cb);
  });

  const bsGeo = new THREE.CylinderGeometry(0.12, 0.09, 0.45, 16);
  const bs = new THREE.Mesh(bsGeo, mat);
  bs.position.set(0, -0.65, -0.15);
  group.add(bs);

  return group;
}

function createThyroidMesh(color: number, emissive: number): THREE.Group {
  const group = new THREE.Group();
  const mat = makeOrganMaterial(color, emissive, 0.95);

  [-0.55, 0.55].forEach((side) => {
    const lobeGeo = new THREE.SphereGeometry(0.55, 24, 24);
    lobeGeo.scale(0.65, 1.2, 0.55);
    const lobe = new THREE.Mesh(lobeGeo, mat);
    lobe.position.set(side, 0, 0);
    lobe.rotation.z = side * -0.18;
    group.add(lobe);
  });

  const isthmusGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.85, 16);
  const isthmus = new THREE.Mesh(isthmusGeo, mat);
  isthmus.rotation.z = Math.PI / 2;
  group.add(isthmus);

  return group;
}

function createHeartMesh(color: number, emissive: number): THREE.Group {
  const group = new THREE.Group();
  const mat = makeOrganMaterial(color, emissive, 0.96);

  const ventGeo = new THREE.CylinderGeometry(0.65, 0.18, 1.05, 32);
  ventGeo.scale(1.0, 1.0, 0.85);
  const vent = new THREE.Mesh(ventGeo, mat);
  vent.rotation.z = 0.28;
  vent.rotation.x = -0.15;
  group.add(vent);

  const aortaMat = makeOrganMaterial(0xdc2626, 0x7f1d1d, 0.96);
  const aortaGeo = new THREE.TorusGeometry(0.38, 0.12, 16, 32, Math.PI * 0.95);
  const aorta = new THREE.Mesh(aortaGeo, aortaMat);
  aorta.position.set(0.08, 0.62, 0.05);
  aorta.rotation.z = Math.PI * 0.45;
  group.add(aorta);

  [-0.06, 0.06, 0.18].forEach((bx) => {
    const artGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12);
    const art = new THREE.Mesh(artGeo, aortaMat);
    art.position.set(bx, 0.95, 0.05);
    group.add(art);
  });

  const pvMat = makeOrganMaterial(0x0284c7, 0x075985, 0.95);
  const svcGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.55, 16);
  const svc = new THREE.Mesh(svcGeo, pvMat);
  svc.position.set(0.32, 0.45, -0.05);
  group.add(svc);

  const coronMat = makeOrganMaterial(0xfecdd3, 0xbe123c, 1.0);
  const ladGeo = new THREE.CylinderGeometry(0.025, 0.015, 0.85, 12);
  const lad = new THREE.Mesh(ladGeo, coronMat);
  lad.position.set(-0.06, 0.05, 0.42);
  lad.rotation.z = 0.22;
  group.add(lad);

  return group;
}

function createLungsMesh(color: number, emissive: number): THREE.Group {
  const group = new THREE.Group();
  const mat = makeOrganMaterial(color, emissive, 0.84);

  const rGeo = new THREE.SphereGeometry(0.72, 28, 28);
  rGeo.scale(0.68, 1.22, 0.82);
  const rLung = new THREE.Mesh(rGeo, mat);
  rLung.position.set(0.66, 0, 0);
  group.add(rLung);

  const lGeo = new THREE.SphereGeometry(0.68, 28, 28);
  const lPos = lGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const x = lPos.getX(i);
    const y = lPos.getY(i);
    const z = lPos.getZ(i);
    if (x > -0.2 && y < 0.2 && z > 0.1) {
      lPos.setX(i, x - 0.22);
    }
  }
  lGeo.computeVertexNormals();
  lGeo.scale(0.65, 1.22, 0.82);
  const lLung = new THREE.Mesh(lGeo, mat);
  lLung.position.set(-0.66, 0, 0);
  group.add(lLung);

  const trMat = makeOrganMaterial(0x64748b, 0x334155, 0.9);
  const trGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.55, 16);
  const trachea = new THREE.Mesh(trGeo, trMat);
  trachea.position.set(0, 0.72, -0.05);
  group.add(trachea);

  return group;
}

function createLiverMesh(color: number, emissive: number): THREE.Group {
  const group = new THREE.Group();
  const mat = makeOrganMaterial(color, emissive, 0.94);

  const geo = new THREE.SphereGeometry(0.85, 28, 28);
  geo.scale(1.25, 0.65, 0.85);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    if (y < 0) pos.setY(i, y * 0.45);
    if (x < 0) {
      pos.setX(i, x * 1.35);
      pos.setY(i, y * 0.75);
    }
  }
  geo.computeVertexNormals();
  group.add(new THREE.Mesh(geo, mat));
  return group;
}

function createStomachMesh(color: number, emissive: number): THREE.Group {
  const group = new THREE.Group();
  const mat = makeOrganMaterial(color, emissive, 0.94);
  const geo = new THREE.TorusGeometry(0.55, 0.28, 18, 32, Math.PI * 0.85);
  geo.scale(0.8, 1.25, 0.75);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.z = Math.PI * 0.25;
  group.add(mesh);
  return group;
}

function createKidneysMesh(color: number, emissive: number): THREE.Group {
  const group = new THREE.Group();
  const mat = makeOrganMaterial(color, emissive, 0.95);

  [-0.65, 0.65].forEach((side) => {
    const geo = new THREE.SphereGeometry(0.48, 24, 24);
    geo.scale(0.65, 1.25, 0.72);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      if ((side < 0 && x > 0) || (side > 0 && x < 0)) {
        pos.setX(i, x * 0.6);
      }
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(side, 0, 0);
    mesh.rotation.z = side * -0.15;
    group.add(mesh);
  });

  return group;
}

function createIntestinesMesh(color: number, emissive: number): THREE.Group {
  const group = new THREE.Group();
  const mat = makeOrganMaterial(color, emissive, 0.92);

  const colonGeo = new THREE.TorusGeometry(0.68, 0.16, 16, 32, Math.PI * 1.3);
  colonGeo.scale(1.15, 0.95, 0.75);
  const colon = new THREE.Mesh(colonGeo, mat);
  colon.rotation.z = Math.PI * 0.85;
  group.add(colon);

  for (let i = 0; i < 5; i++) {
    const coilGeo = new THREE.TorusGeometry(0.24 + i * 0.05, 0.075, 12, 24);
    const coil = new THREE.Mesh(coilGeo, mat);
    coil.position.set(i % 2 === 0 ? 0.06 : -0.06, (i - 2) * 0.08, 0.05);
    coil.rotation.x = 0.35 * i;
    group.add(coil);
  }

  return group;
}

function createUterusMesh(color: number, emissive: number): THREE.Group {
  const group = new THREE.Group();
  const mat = makeOrganMaterial(color, emissive, 0.95);

  const bodyGeo = new THREE.CylinderGeometry(0.68, 0.28, 1.15, 24);
  bodyGeo.scale(0.85, 1.0, 0.6);
  const body = new THREE.Mesh(bodyGeo, mat);
  body.rotation.x = 0.2;
  group.add(body);

  const fundusGeo = new THREE.SphereGeometry(0.58, 24, 24);
  fundusGeo.scale(0.95, 0.55, 0.65);
  const fundus = new THREE.Mesh(fundusGeo, mat);
  fundus.position.set(0, 0.52, 0.06);
  group.add(fundus);

  [-1, 1].forEach((side) => {
    const tubeGeo = new THREE.TorusGeometry(0.45, 0.08, 12, 20, Math.PI * 0.55);
    const tube = new THREE.Mesh(tubeGeo, mat);
    tube.position.set(side * 0.52, 0.48, 0);
    tube.rotation.z = side > 0 ? Math.PI * 0.15 : Math.PI * 0.3;
    if (side < 0) tube.scale.x = -1;
    group.add(tube);
  });

  return group;
}

function createOvariesMesh(color: number, emissive: number): THREE.Group {
  const group = new THREE.Group();
  const mat = makeOrganMaterial(color, emissive, 0.96);

  [-0.82, 0.82].forEach((side) => {
    const ovGeo = new THREE.SphereGeometry(0.32, 20, 20);
    ovGeo.scale(0.85, 1.15, 0.72);
    const ov = new THREE.Mesh(ovGeo, mat);
    ov.position.set(side, 0, 0);
    group.add(ov);
  });

  return group;
}

function createBladderMesh(color: number, emissive: number): THREE.Group {
  const group = new THREE.Group();
  const mat = makeOrganMaterial(color, emissive, 0.94);
  const geo = new THREE.SphereGeometry(0.75, 24, 24);
  geo.scale(0.95, 0.85, 0.85);
  group.add(new THREE.Mesh(geo, mat));
  return group;
}

function createSpineMesh(color: number, emissive: number): THREE.Group {
  const group = new THREE.Group();
  const mat = makeOrganMaterial(color, emissive, 0.92);

  const count = 22;
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const discGeo = new THREE.CylinderGeometry(0.11 - t * 0.025, 0.115 - t * 0.025, 0.055, 16);
    const disc = new THREE.Mesh(discGeo, mat);
    const curveZ = Math.sin(t * Math.PI * 2.2) * 0.05;
    disc.position.set(0, (t - 0.5) * 2.4, curveZ);
    group.add(disc);
  }

  return group;
}

function createKneesMesh(color: number, emissive: number): THREE.Group {
  const group = new THREE.Group();
  const mat = makeOrganMaterial(color, emissive, 0.92);
  [-0.95, 0.95].forEach((side) => {
    const patellaGeo = new THREE.SphereGeometry(0.45, 20, 20);
    patellaGeo.scale(0.85, 0.95, 0.65);
    const patella = new THREE.Mesh(patellaGeo, mat);
    patella.position.set(side, 0, 0.25);
    group.add(patella);
  });
  return group;
}

function disposeGroup(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else if (obj.material) {
        obj.material.dispose();
      }
    }
  });
}

export const AnatomicalBodyViewer3D: React.FC<AnatomicalBodyViewer3DProps> = ({
  selectedOrganId = null,
  onSelectOrgan,
  onReportPain,
  patientLanguage = 'en',
  modelGender = 'male',
  onGenderChange,
  compact = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedOrgan, setSelectedOrgan] = useState<string | null>(selectedOrganId);
  const [hoveredOrgan, setHoveredOrgan] = useState<OrganMeshDef | null>(null);
  const [gender, setGender] = useState<'male' | 'female'>(modelGender);
  const [viewAngle, setViewAngle] = useState<'front' | 'back' | 'left' | 'right'>('front');
  const [activeZoneId, setActiveZoneId] = useState<BodyZoneId | null>(null);
  const [transparencyMode, setTransparencyMode] = useState<'hologram' | 'organs_only' | 'silhouette'>('hologram');
  const [isAutoRotating, setIsAutoRotating] = useState<boolean>(false);

  const selectedOrganRef = useRef<string | null>(selectedOrgan);
  const hoveredOrganRef = useRef<string | null>(null);
  const isAutoRotatingRef = useRef<boolean>(isAutoRotating);

  useEffect(() => {
    selectedOrganRef.current = selectedOrgan;
  }, [selectedOrgan]);

  useEffect(() => {
    hoveredOrganRef.current = hoveredOrgan?.id ?? null;
  }, [hoveredOrgan]);

  useEffect(() => {
    isAutoRotatingRef.current = isAutoRotating;
  }, [isAutoRotating]);

  useEffect(() => {
    if (selectedOrganId !== undefined) {
      setSelectedOrgan(selectedOrganId);
    }
  }, [selectedOrganId]);

  useEffect(() => {
    if (modelGender) {
      setGender(modelGender);
    }
  }, [modelGender]);

  // Three.js internal references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const bodyMeshGroupRef = useRef<THREE.Group | null>(null);
  const organMeshesRef = useRef<Map<string, THREE.Object3D>>(new Map());
  const animationFrameIdRef = useRef<number | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const dragDistanceRef = useRef<number>(0);
  const previousMousePositionRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const cameraDistanceRef = useRef<number>(2.55);

  const handleOrganClick = useCallback(
    (organId: string) => {
      setSelectedOrgan(organId);
      const def = ORGAN_3D_DEFS.find((d) => d.id === organId);
      if (def) setActiveZoneId(def.zoneId);
      if (onSelectOrgan) {
        onSelectOrgan(organId);
      }
    },
    [onSelectOrgan]
  );

  // Build Distinct Male & Female 3D Human Avatar Geometry calibrated for white clinical plate
  const buildHumanBodyMesh = (isFemale: boolean, mode: string): THREE.Group => {
    const group = new THREE.Group();

    const skinOpacity = mode === 'organs_only' ? 0.08 : mode === 'silhouette' ? 0.72 : 0.24;
    const bodyMaterial = new THREE.MeshPhysicalMaterial({
      color: isFemale ? 0x9d174d : 0x334155,
      emissive: isFemale ? 0xfbcfe8 : 0xe2e8f0,
      emissiveIntensity: 0.28,
      roughness: 0.32,
      metalness: 0.04,
      transparent: true,
      opacity: skinOpacity,
      depthWrite: mode === 'silhouette',
    });

    // 1. Head
    const headGeo = new THREE.SphereGeometry(isFemale ? 0.112 : 0.12, 48, 48);
    const headPos = headGeo.attributes.position;
    for (let i = 0; i < headPos.count; i++) {
      const x = headPos.getX(i);
      const y = headPos.getY(i);
      const z = headPos.getZ(i);
      if (y < 0) {
        const taper = isFemale ? 0.78 : 0.88;
        headPos.setX(i, x * (taper + (y + 0.12) * 0.7));
        headPos.setZ(i, z * (0.88 + (y + 0.12) * 0.55));
      }
    }
    headGeo.computeVertexNormals();
    headGeo.scale(1.0, 1.24, 1.04);
    const headMesh = new THREE.Mesh(headGeo, bodyMaterial);
    headMesh.position.set(0, 1.63, 0.02);
    group.add(headMesh);

    // 2. Neck
    const neckGeo = new THREE.CylinderGeometry(isFemale ? 0.045 : 0.054, isFemale ? 0.056 : 0.068, 0.12, 28);
    const neckMesh = new THREE.Mesh(neckGeo, bodyMaterial);
    neckMesh.position.set(0, 1.45, 0.01);
    group.add(neckMesh);

    // 3. Torso (Male Athletic V-Taper vs Female Hourglass Curve)
    const shoulderWidth = isFemale ? 0.195 : 0.255;
    const waistWidth = isFemale ? 0.128 : 0.178;
    const hipWidth = isFemale ? 0.238 : 0.188;

    const chestGeo = new THREE.CylinderGeometry(shoulderWidth, waistWidth, 0.34, 40);
    chestGeo.scale(1.0, 1.0, isFemale ? 0.65 : 0.68);
    const chestMesh = new THREE.Mesh(chestGeo, bodyMaterial);
    chestMesh.position.set(0, 1.25, 0.0);
    group.add(chestMesh);

    // Pectoral / Bust contour
    [-1, 1].forEach((side) => {
      const pecGeo = new THREE.SphereGeometry(isFemale ? 0.072 : 0.064, 24, 24);
      pecGeo.scale(1.05, isFemale ? 0.92 : 0.78, isFemale ? 1.32 : 0.65);
      const pec = new THREE.Mesh(pecGeo, bodyMaterial);
      pec.position.set(side * (isFemale ? 0.082 : 0.095), isFemale ? 1.21 : 1.26, 0.076);
      group.add(pec);
    });

    // Abdomen & Pelvis
    const pelvisGeo = new THREE.CylinderGeometry(waistWidth, hipWidth, 0.32, 40);
    pelvisGeo.scale(1.0, 1.0, isFemale ? 0.76 : 0.7);
    const pelvisMesh = new THREE.Mesh(pelvisGeo, bodyMaterial);
    pelvisMesh.position.set(0, 0.95, 0.0);
    group.add(pelvisMesh);

    // 4. Arms
    const armRadius = isFemale ? 0.032 : 0.044;
    [-1, 1].forEach((side) => {
      const armX = side * (shoulderWidth + 0.036);

      const deltGeo = new THREE.SphereGeometry(armRadius * 1.32, 20, 20);
      const delt = new THREE.Mesh(deltGeo, bodyMaterial);
      delt.position.set(armX, 1.36, 0.0);
      group.add(delt);

      const upperArmGeo = new THREE.CylinderGeometry(armRadius, armRadius * 0.84, 0.32, 20);
      const upperArm = new THREE.Mesh(upperArmGeo, bodyMaterial);
      upperArm.position.set(armX, 1.2, 0.0);
      upperArm.rotation.z = side * -0.12;
      group.add(upperArm);

      const elbowGeo = new THREE.SphereGeometry(armRadius * 0.84, 16, 16);
      const elbow = new THREE.Mesh(elbowGeo, bodyMaterial);
      elbow.position.set(armX * 1.08, 1.03, 0.01);
      group.add(elbow);

      const forearmGeo = new THREE.CylinderGeometry(armRadius * 0.84, armRadius * 0.66, 0.32, 20);
      const forearm = new THREE.Mesh(forearmGeo, bodyMaterial);
      forearm.position.set(armX * 1.14, 0.88, 0.02);
      forearm.rotation.z = side * -0.08;
      group.add(forearm);

      const handGeo = new THREE.BoxGeometry(armRadius * 1.35, 0.13, 0.032);
      const hand = new THREE.Mesh(handGeo, bodyMaterial);
      hand.position.set(armX * 1.18, 0.69, 0.02);
      group.add(hand);
    });

    // 5. Lower Limbs
    const legRadius = isFemale ? 0.068 : 0.076;
    const legSpacing = isFemale ? 0.11 : 0.102;
    [-1, 1].forEach((side) => {
      const legX = side * legSpacing;

      const thighGeo = new THREE.CylinderGeometry(legRadius, legRadius * 0.72, 0.4, 28);
      const thigh = new THREE.Mesh(thighGeo, bodyMaterial);
      thigh.position.set(legX, 0.61, 0.0);
      group.add(thigh);

      const kneeGeo = new THREE.SphereGeometry(legRadius * 0.72, 20, 20);
      kneeGeo.scale(1.0, 1.0, 1.15);
      const knee = new THREE.Mesh(kneeGeo, bodyMaterial);
      knee.position.set(legX, 0.41, 0.015);
      group.add(knee);

      const calfGeo = new THREE.CylinderGeometry(legRadius * 0.7, legRadius * 0.5, 0.38, 28);
      const calf = new THREE.Mesh(calfGeo, bodyMaterial);
      calf.position.set(legX, 0.21, 0.0);
      group.add(calf);

      const footGeo = new THREE.BoxGeometry(legRadius * 0.85, 0.062, 0.175);
      const foot = new THREE.Mesh(footGeo, bodyMaterial);
      foot.position.set(legX, 0.032, 0.04);
      group.add(foot);
    });

    return group;
  };

  const applyViewAngle = useCallback((angle: 'front' | 'back' | 'left' | 'right') => {
    setViewAngle(angle);
    setIsAutoRotating(false);
    if (bodyMeshGroupRef.current) {
      bodyMeshGroupRef.current.rotation.y = 0;
    }
    if (!cameraRef.current) return;
    const dist = cameraDistanceRef.current;
    const targetY = 0.90;
    const eyeY = 0.92;

    switch (angle) {
      case 'front':
        cameraRef.current.position.set(0, eyeY, dist);
        break;
      case 'back':
        cameraRef.current.position.set(0, eyeY, -dist);
        break;
      case 'left':
        cameraRef.current.position.set(-dist, eyeY, 0);
        break;
      case 'right':
        cameraRef.current.position.set(dist, eyeY, 0);
        break;
    }
    cameraRef.current.lookAt(0, targetY, 0);
  }, []);

  const handleZoneSelect = (zone: BodyZoneDefinition) => {
    setActiveZoneId(zone.id);
    applyViewAngle(zone.viewSide);
    handleOrganClick(zone.primaryOrganId);
  };

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const width = mountEl.clientWidth || 420;
    const height = mountEl.clientHeight || 480;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0.92, cameraDistanceRef.current);
    camera.lookAt(0, 0.90, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    rendererRef.current = renderer;

    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    // Crisp clinical studio lighting for white-first viewport
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 0.7);
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
    keyLight.position.set(2.5, 4, 3.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xbae6fd, 1.05);
    fillLight.position.set(-3, 2.2, 2.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe2e8f0, 1.3);
    rimLight.position.set(0, 2.2, -3.5);
    scene.add(rimLight);

    // Subtle clinical plinth ring at feet
    const ringGeo = new THREE.RingGeometry(0.32, 0.35, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
    });
    const plinthRing = new THREE.Mesh(ringGeo, ringMat);
    plinthRing.rotation.x = -Math.PI / 2;
    plinthRing.position.set(0, 0.002, 0);
    scene.add(plinthRing);

    const bodyGroup = new THREE.Group();
    scene.add(bodyGroup);
    bodyMeshGroupRef.current = bodyGroup;

    const outerSkinGroup = buildHumanBodyMesh(gender === 'female', transparencyMode);
    bodyGroup.add(outerSkinGroup);

    organMeshesRef.current.clear();
    const visibleDefs = ORGAN_3D_DEFS.filter((def) => gender === 'female' || !def.femaleOnly);

    visibleDefs.forEach((def) => {
      let organObj: THREE.Object3D;

      switch (def.geometryType) {
        case 'brain':
          organObj = createBrainMesh(def.color, def.emissive);
          break;
        case 'thyroid':
          organObj = createThyroidMesh(def.color, def.emissive);
          break;
        case 'heart':
          organObj = createHeartMesh(def.color, def.emissive);
          break;
        case 'lungs':
          organObj = createLungsMesh(def.color, def.emissive);
          break;
        case 'liver':
          organObj = createLiverMesh(def.color, def.emissive);
          break;
        case 'stomach':
          organObj = createStomachMesh(def.color, def.emissive);
          break;
        case 'kidneys':
          organObj = createKidneysMesh(def.color, def.emissive);
          break;
        case 'intestines':
          organObj = createIntestinesMesh(def.color, def.emissive);
          break;
        case 'uterus':
          organObj = createUterusMesh(def.color, def.emissive);
          break;
        case 'ovaries':
          organObj = createOvariesMesh(def.color, def.emissive);
          break;
        case 'bladder':
          organObj = createBladderMesh(def.color, def.emissive);
          break;
        case 'spine':
          organObj = createSpineMesh(def.color, def.emissive);
          break;
        case 'knees':
          organObj = createKneesMesh(def.color, def.emissive);
          break;
      }

      organObj.position.set(...def.position);
      organObj.scale.set(...def.scale);
      organObj.userData = { organId: def.id, def };

      bodyGroup.add(organObj);
      organMeshesRef.current.set(def.id, organObj);
    });

    const clock = new THREE.Clock();

    const animate = () => {
      const elapsedTime = clock.getElapsedTime();
      const activeId = selectedOrganRef.current;
      const hoveredId = hoveredOrganRef.current;

      // Update physiological motion + selection/hover emphasis without rebuilding scene
      organMeshesRef.current.forEach((obj, id) => {
        const def = obj.userData?.def as OrganMeshDef | undefined;
        if (!def) return;

        const isSelected = activeId === id;
        const isHovered = hoveredId === id;
        const dimFactor = activeId && !isSelected && !isHovered ? 0.42 : 0.95;

        obj.traverse((child) => {
          if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshPhysicalMaterial) {
            child.material.opacity = isSelected || isHovered ? 1.0 : dimFactor;
            child.material.emissiveIntensity = isSelected
              ? 0.98 + Math.sin(elapsedTime * 5.0) * 0.25
              : isHovered
              ? 0.72
              : 0.3;
          }
        });

        const hoverBoost = !isSelected && isHovered ? 1.08 : 1.0;

        if (id === 'heart') {
          const pulse = 1.0 + Math.sin(elapsedTime * 6.5) * 0.07 + Math.sin(elapsedTime * 13.0) * 0.035;
          const selBoost = isSelected ? 1.15 : hoverBoost;
          obj.scale.set(
            def.scale[0] * pulse * selBoost,
            def.scale[1] * pulse * selBoost,
            def.scale[2] * pulse * selBoost
          );
        } else if (id === 'lungs') {
          const breath = 1.0 + Math.sin(elapsedTime * 1.8) * 0.035;
          const selBoost = isSelected ? 1.09 : hoverBoost;
          obj.scale.set(
            def.scale[0] * breath * selBoost,
            def.scale[1] * selBoost,
            def.scale[2] * breath * selBoost
          );
        } else {
          const selBoost = isSelected ? 1.16 : hoverBoost;
          obj.scale.set(def.scale[0] * selBoost, def.scale[1] * selBoost, def.scale[2] * selBoost);
        }
      });

      if (isAutoRotatingRef.current && !isDraggingRef.current && bodyMeshGroupRef.current) {
        bodyMeshGroupRef.current.rotation.y += 0.0045;
      }

      renderer.render(scene, camera);
      animationFrameIdRef.current = requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      if (!mountEl || !renderer || !camera) return;
      const newWidth = mountEl.clientWidth || 420;
      const newHeight = mountEl.clientHeight || 480;
      if (newWidth <= 0 || newHeight <= 0) return;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => handleResize()) : null;
    resizeObserver?.observe(mountEl);

    return () => {
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
      disposeGroup(scene);
      renderer.dispose();
    };
  }, [gender, transparencyMode]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!mountRef.current || !cameraRef.current) return;
    const rect = mountRef.current.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    if (isDraggingRef.current && bodyMeshGroupRef.current) {
      const deltaX = e.clientX - previousMousePositionRef.current.x;
      dragDistanceRef.current += Math.abs(deltaX);
      bodyMeshGroupRef.current.rotation.y += deltaX * 0.01;
      previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
    }

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), cameraRef.current);

    const organList = Array.from(organMeshesRef.current.values());
    const intersects = raycaster.intersectObjects(organList, true);

    if (intersects.length > 0) {
      let target: THREE.Object3D | null = intersects[0].object;
      while (target && !target.userData?.organId && target.parent) {
        target = target.parent;
      }
      if (target?.userData?.def) {
        setHoveredOrgan(target.userData.def as OrganMeshDef);
        if (mountRef.current) mountRef.current.style.cursor = 'pointer';
        return;
      }
    }

    setHoveredOrgan(null);
    if (mountRef.current) mountRef.current.style.cursor = isDraggingRef.current ? 'grabbing' : 'grab';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    dragDistanceRef.current = 0;
    previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const wasClick = dragDistanceRef.current < 6;
    isDraggingRef.current = false;

    if (!wasClick || !mountRef.current || !cameraRef.current) return;
    const rect = mountRef.current.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), cameraRef.current);

    const organList = Array.from(organMeshesRef.current.values());
    const intersects = raycaster.intersectObjects(organList, true);

    if (intersects.length > 0) {
      let target: THREE.Object3D | null = intersects[0].object;
      while (target && !target.userData?.organId && target.parent) {
        target = target.parent;
      }
      if (target?.userData?.organId) {
        handleOrganClick(target.userData.organId as string);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!cameraRef.current) return;
    const nextDist = Math.min(3.4, Math.max(1.65, cameraDistanceRef.current + e.deltaY * 0.0015));
    cameraDistanceRef.current = nextDist;
    const target = new THREE.Vector3(0, 0.90, 0);
    const dir = cameraRef.current.position.clone().sub(target).normalize();
    cameraRef.current.position.copy(dir.multiplyScalar(nextDist).add(target));
  };

  const activeDef =
    hoveredOrgan || ORGAN_3D_DEFS.find((d) => d.id === selectedOrgan) || null;

  if (compact) {
    return (
      <div
        className={`relative w-full h-full flex-1 min-h-0 flex flex-col bg-[#FAFBFD] text-[#0A0D14] overflow-hidden ${className}`}
      >
        {/* Slim 3D View Controls Strip */}
        <div className="shrink-0 px-2 py-1 border-b border-slate-200 bg-white/95 flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => applyViewAngle('front')}
                aria-pressed={viewAngle === 'front'}
                className={`min-h-[30px] px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold transition cursor-pointer flex items-center gap-1 ${
                  viewAngle === 'front'
                    ? 'bg-[#0A0D14] text-white shadow-2xs'
                    : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
                }`}
              >
                <Eye className="w-3 h-3" />
                <span>{patientLanguage === 'hi' ? 'सामने' : 'Front'}</span>
              </button>
              <button
                type="button"
                onClick={() => applyViewAngle('back')}
                aria-pressed={viewAngle === 'back'}
                className={`min-h-[30px] px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold transition cursor-pointer flex items-center gap-1 ${
                  viewAngle === 'back'
                    ? 'bg-[#0A0D14] text-white shadow-2xs'
                    : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>{patientLanguage === 'hi' ? 'पीछे' : 'Back'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                setTransparencyMode((m) =>
                  m === 'hologram' ? 'organs_only' : m === 'organs_only' ? 'silhouette' : 'hologram'
                )
              }
              className="min-h-[30px] px-2 py-0.5 rounded-lg text-[10.5px] font-bold bg-white hover:bg-slate-100 text-[#0A0D14] border border-slate-300 flex items-center gap-1 cursor-pointer"
              title="Toggle Shell Opacity"
            >
              <Layers className="w-3 h-3" />
              <span>
                {transparencyMode === 'hologram'
                  ? 'Translucent'
                  : transparencyMode === 'organs_only'
                  ? 'Organs'
                  : 'Solid'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsAutoRotating((r) => !r)}
              aria-pressed={isAutoRotating}
              className={`min-h-[30px] px-2 py-0.5 rounded-lg text-[10.5px] font-bold border transition cursor-pointer flex items-center gap-1 ${
                isAutoRotating
                  ? 'bg-[#0A0D14] text-white border-[#0A0D14]'
                  : 'bg-white text-[#0A0D14] border-slate-300 hover:bg-slate-100'
              }`}
              title="Toggle 360 Auto Rotate"
            >
              <RotateCcw className="w-3 h-3" />
              <span>360°</span>
            </button>
          </div>

          <Link
            to="/heart-viewer"
            className="min-h-[30px] px-2 py-0.5 bg-rose-50 hover:bg-rose-100 text-rose-800 text-[10.5px] font-bold rounded-lg border border-rose-200 transition inline-flex items-center gap-1"
          >
            <span>🫀 Heart 3D</span>
          </Link>
        </div>

        {/* Full-Height 3D WebGL Viewport */}
        <div className="relative flex-1 min-h-[380px] h-full bg-gradient-to-b from-[#FAFBFD] to-[#EEF2F7] overflow-hidden">
          <div className="absolute top-2 left-2.5 right-2.5 flex items-center justify-between pointer-events-none z-10">
            <span className="px-2 py-0.5 rounded-lg bg-white/95 border border-slate-200 text-[9.5px] font-extrabold uppercase tracking-wider text-[#0A0D14] shadow-2xs">
              3D {viewAngle === 'back' ? 'Posterior · Back' : 'Anterior · Front'}
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-white/95 border border-slate-200 text-[9.5px] font-extrabold uppercase tracking-wider text-slate-700 shadow-2xs">
              {gender === 'female' ? 'Female 3D Anatomy' : 'Male 3D Anatomy'}
            </span>
          </div>

          {hoveredOrgan && (
            <div className="absolute bottom-2 left-2.5 pointer-events-none z-10 px-2.5 py-1 rounded-lg bg-[#0A0D14]/90 text-white text-[11px] font-bold shadow-sm">
              {patientLanguage === 'hi' ? hoveredOrgan.nameHi : hoveredOrgan.nameEn}
            </div>
          )}

          <div className="absolute bottom-2 right-2.5 pointer-events-none z-10 px-2 py-0.5 rounded-md bg-white/85 border border-slate-200 text-[9.5px] text-slate-600 font-semibold hidden sm:flex items-center gap-1">
            <Compass className="w-3 h-3 text-[#0A0D14]" />
            <span>Drag · Scroll · Tap organ</span>
          </div>

          <div
            ref={mountRef}
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onWheel={handleWheel}
            className="w-full h-full min-h-[380px] flex items-center justify-center cursor-grab active:cursor-grabbing select-none"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full bg-white rounded-3xl border-2 border-slate-200 overflow-hidden shadow-sm text-[#0A0D14] ${className}`}
    >
      {/* Non-overlapping Top Clinical Control Bar */}
      <div className="p-3.5 sm:p-4 border-b border-slate-200 bg-white space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Male / Female Toggle */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setGender('male');
                if (onGenderChange) onGenderChange('male');
              }}
              aria-pressed={gender === 'male'}
              className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                gender === 'male'
                  ? 'bg-[#0A0D14] text-white shadow-sm'
                  : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
              }`}
            >
              <span>♂ {patientLanguage === 'hi' ? 'पुरुष (Male)' : 'Male / पुरुष'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setGender('female');
                if (onGenderChange) onGenderChange('female');
              }}
              aria-pressed={gender === 'female'}
              className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                gender === 'female'
                  ? 'bg-[#0A0D14] text-white shadow-sm'
                  : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
              }`}
            >
              <span>♀ {patientLanguage === 'hi' ? 'महिला (Female)' : 'Female / महिला'}</span>
            </button>
          </div>

          {/* Front / Back Flip & View Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => applyViewAngle('front')}
                aria-pressed={viewAngle === 'front'}
                className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
                  viewAngle === 'front'
                    ? 'bg-[#0A0D14] text-white shadow-sm'
                    : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{patientLanguage === 'hi' ? 'सामने (Front)' : 'Front / सामने'}</span>
              </button>
              <button
                type="button"
                onClick={() => applyViewAngle('back')}
                aria-pressed={viewAngle === 'back'}
                className={`min-h-[48px] px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
                  viewAngle === 'back'
                    ? 'bg-[#0A0D14] text-white shadow-sm'
                    : 'text-slate-700 hover:text-[#0A0D14] hover:bg-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{patientLanguage === 'hi' ? 'पीछे (Back)' : 'Back / पीछे'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                setTransparencyMode((m) =>
                  m === 'hologram' ? 'organs_only' : m === 'organs_only' ? 'silhouette' : 'hologram'
                )
              }
              className="min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-[#0A0D14] border border-slate-300 flex items-center gap-1.5 cursor-pointer"
              title="Toggle Shell Opacity"
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="capitalize">
                {transparencyMode === 'hologram'
                  ? 'Translucent'
                  : transparencyMode === 'organs_only'
                  ? 'Organs Focus'
                  : 'Solid Shell'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsAutoRotating((r) => !r)}
              aria-pressed={isAutoRotating}
              className={`min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                isAutoRotating
                  ? 'bg-[#0A0D14] text-white border-[#0A0D14]'
                  : 'bg-white text-[#0A0D14] border-slate-300 hover:bg-slate-100'
              }`}
              title="Toggle 360 Auto Rotate"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">360°</span>
            </button>
          </div>
        </div>

        {/* Body-Zone Quick Chips */}
        <div className="flex flex-wrap gap-1.5">
          {BODY_MAP_ZONES.map((zone) => {
            const isZoneActive = activeZoneId === zone.id;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => handleZoneSelect(zone)}
                aria-pressed={isZoneActive}
                className={`min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  isZoneActive
                    ? 'bg-[#0A0D14] text-white border-[#0A0D14] shadow-sm'
                    : 'bg-slate-50 hover:bg-slate-100 text-[#0A0D14] border-slate-300'
                }`}
              >
                {patientLanguage === 'hi' ? zone.labelHi : zone.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3D WebGL Studio Viewport */}
      <div className="relative bg-gradient-to-b from-[#FAFBFD] to-[#EEF2F7]">
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none z-10">
          <span className="px-2.5 py-1 rounded-lg bg-white/95 border border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-[#0A0D14]">
            3D {viewAngle === 'back' ? 'Posterior · Back' : 'Anterior · Front'}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-white/95 border border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
            {gender === 'female' ? 'Female 3D Anatomy' : 'Male 3D Anatomy'}
          </span>
        </div>

        <div
          ref={mountRef}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onWheel={handleWheel}
          className="w-full h-[460px] sm:h-[500px] flex items-center justify-center cursor-grab active:cursor-grabbing select-none"
        />
      </div>

      {/* Clean Docked Organ Inspection & Orbit Bar (Zero Overlap) */}
      <div className="p-3.5 sm:p-4 border-t border-slate-200 bg-white space-y-2.5">
        {activeDef ? (
          <div className="bg-slate-50 border-2 border-slate-300 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0A0D14] text-white flex items-center justify-center shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-extrabold text-slate-600 tracking-wider">
                  {hoveredOrgan ? 'Hovered Region' : 'Selected Clinical Target'} · {activeDef.system}
                </p>
                <h4 className="text-sm font-black text-[#0A0D14] leading-tight">
                  {patientLanguage === 'hi' ? activeDef.nameHi : activeDef.nameEn}
                </h4>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                handleOrganClick(activeDef.id);
                if (onReportPain) {
                  onReportPain(
                    activeDef.id,
                    patientLanguage === 'hi' ? activeDef.nameHi : activeDef.nameEn
                  );
                }
              }}
              className="min-h-[48px] px-4 py-2 bg-[#0A0D14] hover:bg-slate-800 text-white text-xs font-extrabold rounded-xl transition shadow-sm cursor-pointer active:scale-95 shrink-0"
            >
              {patientLanguage === 'hi'
                ? 'यहाँ दर्द / लक्षण बताएं →'
                : 'Report Pain / Symptom Here →'}
            </button>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 font-medium">
          <p className="flex items-center gap-1.5 m-0">
            <Compass className="w-3.5 h-3.5 text-[#0A0D14] shrink-0" />
            <span>
              {patientLanguage === 'hi'
                ? 'घुमाने के लिए ड्रैग करें · ज़ूम करने के लिए स्क्रॉल करें · किसी भी अंग को टैप करें'
                : 'Drag to rotate 360° · Scroll to zoom · Tap any organ or zone chip'}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};
