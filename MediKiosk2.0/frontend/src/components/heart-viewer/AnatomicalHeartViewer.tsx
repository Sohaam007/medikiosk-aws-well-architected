import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  X,
  Heart,
  RotateCcw,
  Sparkles,
  PanelRightClose,
  PanelRightOpen,
  MousePointerClick,
  Activity,
  Cpu,
} from 'lucide-react';
import {
  HEART_ANATOMY_DATA,
  CARDIAC_RHYTHMS,
  type AnatomicalStructure,
  type CardiacRhythm,
} from './heartAnatomyData.ts';
import { ProceduralHeartMesh, type VisualizationMode } from './ProceduralHeartMesh.ts';
import { BloodFlowParticles } from './BloodFlowParticles.ts';
import { HeartTelemetryHUD } from './HeartTelemetryHUD.tsx';
import { HeartFallback2D } from './HeartFallback2D.tsx';
import {
  createHeartRenderer,
  type HeartRendererHandle,
  type RendererBackendKind,
} from './rendererFactory.ts';
import CardiovascularHeartDiagram, { type CardioTarget } from '../anatomy-overlays/CardiovascularHeartDiagram.tsx';

export type HeartModelMode =
  | 'realistic-heart-glb'
  | 'ubc-specimen'
  | 'animated-heart'
  | 'beating-heart-glb'
  | 'jalmer-sketchfab'
  | 'dundee-dissection'
  | 'cutaway-valves'
  | 'procedural'
  | '2d-circulation'
  | '2d-valves-anatomy'
  | '2d-diagram'
  | 'fallback-2d';

const THREE_JS_MODES = new Set<HeartModelMode>([
  'realistic-heart-glb',
  'beating-heart-glb',
  'cutaway-valves',
  'procedural',
]);

function checkGraphicsSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if ('gpu' in navigator) return true;
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

export interface AnatomicalHeartViewerProps {
  initialBpm?: number;
  initialRhythm?: CardiacRhythm;
  initialModelMode?: HeartModelMode;
  highlightedStructureId?: string;
  onStructureSelect?: (structure: AnatomicalStructure | null) => void;
  className?: string;
}

interface CalloutPinScreenPos {
  id: string;
  name: string;
  x: number;
  y: number;
  visible: boolean;
}

export const AnatomicalHeartViewer: React.FC<AnatomicalHeartViewerProps> = ({
  initialBpm = 72,
  initialRhythm = 'normal',
  initialModelMode = 'realistic-heart-glb',
  highlightedStructureId,
  onStructureSelect,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const threeCanvasRef = useRef<HTMLDivElement | null>(null);

  // Model Source Mode: Photorealistic GLB (default), Beating Cut-Open GLB, Cutaway Valves, ECG Telemetry, or 2D Views
  const [modelMode, setModelMode] = useState<HeartModelMode>(initialModelMode);
  const isThreeJsMode = THREE_JS_MODES.has(modelMode);

  const isFullHeartActive =
    modelMode === 'realistic-heart-glb' ||
    modelMode === 'ubc-specimen' ||
    modelMode === 'animated-heart';

  const isCutOpenActive =
    modelMode === 'beating-heart-glb' ||
    modelMode === 'jalmer-sketchfab' ||
    modelMode === 'dundee-dissection' ||
    modelMode === 'cutaway-valves';

  const isSketchfabActive =
    modelMode === 'ubc-specimen' ||
    modelMode === 'animated-heart' ||
    modelMode === 'jalmer-sketchfab' ||
    modelMode === 'dundee-dissection';

  const hasSubHeader = isFullHeartActive || isCutOpenActive;

  const [showExternalEmbeds, setShowExternalEmbeds] = useState<boolean>(false);
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(true);
  const [isVisualAidModalOpen, setIsVisualAidModalOpen] = useState<boolean>(false);
  const [isThreeReady, setIsThreeReady] = useState<boolean>(false);

  // Simulation State (Blood Flow OFF by default per clinical usability preference)
  const [bpm, setBpm] = useState<number>(initialBpm);
  const [rhythm, setRhythm] = useState<CardiacRhythm>(initialRhythm);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [viewMode, setViewMode] = useState<VisualizationMode>('anatomical');
  const [explodedAmount, setExplodedAmount] = useState<number>(0);
  const [clippingPosition, setClippingPosition] = useState<number | null>(null);
  const [isCutaway, setIsCutaway] = useState<boolean>(initialModelMode === 'cutaway-valves');
  const [showParticles, setShowParticles] = useState<boolean>(false);
  const [selectedStructure, setSelectedStructure] = useState<AnatomicalStructure | null>(() =>
    highlightedStructureId ? HEART_ANATOMY_DATA[highlightedStructureId] || null : null,
  );
  const [prevHighlightedId, setPrevHighlightedId] = useState<string | undefined>(highlightedStructureId);
  if (highlightedStructureId !== prevHighlightedId) {
    setPrevHighlightedId(highlightedStructureId);
    setSelectedStructure(
      highlightedStructureId ? HEART_ANATOMY_DATA[highlightedStructureId] || null : null,
    );
  }
  const [isGlbActive, setIsGlbActive] = useState<boolean>(false);
  const isGlbActiveRef = useRef<boolean>(false);
  const loadedGlbPathRef = useRef<string | null>(null);
  const pendingGlbUrlRef = useRef<string | null>(null);
  const [calloutPins, setCalloutPins] = useState<CalloutPinScreenPos[]>([]);

  // Renderer Backend (WebGPU-first with automatic WebGL2 fallback)
  const [rendererBackend, setRendererBackend] = useState<RendererBackendKind | null>(null);
  const [webglStatus, setWebglStatus] = useState<'available' | 'unsupported' | 'lost'>(() => {
    return checkGraphicsSupport() ? 'available' : 'unsupported';
  });
  const [contextEpoch, setContextEpoch] = useState<number>(0);
  const [isLoadingThree, setIsLoadingThree] = useState<boolean>(() => checkGraphicsSupport());
  const [glbError, setGlbError] = useState<string | null>(null);

  // prefers-reduced-motion Support
  const [isReducedMotion, setIsReducedMotion] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  const isReducedMotionRef = useRef(isReducedMotion);

  useEffect(() => {
    isReducedMotionRef.current = isReducedMotion;
  }, [isReducedMotion]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setIsReducedMotion(e.matches);
    };
    mediaQuery.addEventListener('change', handleMediaChange);
    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, []);

  // Three.js References
  const rendererRef = useRef<HeartRendererHandle | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const heartMeshRef = useRef<ProceduralHeartMesh | null>(null);
  const particlesRef = useRef<BloodFlowParticles | null>(null);
  const shadowMeshRef = useRef<THREE.Mesh | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2());
  const cardiacPhaseRef = useRef<number>(0);

  // State refs for animation loop
  const isPlayingRef = useRef(isPlaying);
  const bpmRef = useRef(bpm);
  const rhythmRef = useRef(rhythm);
  const playbackSpeedRef = useRef(playbackSpeed);
  const modelModeRef = useRef(modelMode);
  const selectedStructureRef = useRef(selectedStructure);
  const showParticlesRef = useRef(showParticles);
  const isCutawayRef = useRef(isCutaway);
  const isInspectorOpenRef = useRef(isInspectorOpen);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    bpmRef.current = bpm;
    rhythmRef.current = rhythm;
    playbackSpeedRef.current = playbackSpeed;
    modelModeRef.current = modelMode;
    selectedStructureRef.current = selectedStructure;
    showParticlesRef.current = showParticles;
    isCutawayRef.current = isCutaway;
    isInspectorOpenRef.current = isInspectorOpen;
  }, [isPlaying, bpm, rhythm, playbackSpeed, modelMode, selectedStructure, showParticles, isCutaway, isInspectorOpen]);

  /**
   * Compute bounding-sphere framing so the full heart (aortic arch, pulmonary trunk,
   * and apex) sits centered in the unobstructed viewport with balanced breathing room.
   */
  const fitCameraToHeart = useCallback(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const heartMesh = heartMeshRef.current;
    const container = threeCanvasRef.current;
    if (!camera || !controls || !heartMesh) return;

    const localBox = heartMesh.getModelLocalBounds();
    if (localBox.isEmpty()) return;

    const size = localBox.getSize(new THREE.Vector3());
    const center = localBox.getCenter(new THREE.Vector3());
    // Apply rootGroup orientation around center to approximate world bounds accurately
    heartMesh.rootGroup.updateMatrixWorld(true);
    const worldBox = localBox.clone().applyMatrix4(heartMesh.rootGroup.matrixWorld);
    const sphere = worldBox.getBoundingSphere(new THREE.Sphere());
    const radius = Math.max(0.95, sphere.radius);

    const w = container?.clientWidth || 800;
    const h = container?.clientHeight || 600;
    const aspect = w > 0 && h > 0 ? w / h : 1.33;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(0.55, aspect));
    const distV = radius / Math.sin(vFov / 2);
    const distH = radius / Math.sin(hFov / 2);
    const distance = Math.max(distV, distH) * 1.24;

    // Shift look-at target slightly rightward when the right inspector drawer is open
    // so the 3D heart appears centered in the open left viewport.
    const inspectorOffsetX = isInspectorOpenRef.current && w >= 720 ? radius * 0.25 : 0;
    const targetX = center.x + inspectorOffsetX;
    const targetY = center.y;
    const targetZ = center.z;

    controls.target.set(targetX, targetY, targetZ);
    camera.position.set(
      targetX + distance * 0.06,
      targetY + distance * 0.06,
      targetZ + distance,
    );
    controls.minDistance = Math.max(1.2, radius * 1.05);
    controls.maxDistance = Math.max(8.0, radius * 5.2);
    controls.update();

    if (shadowMeshRef.current) {
      shadowMeshRef.current.position.y = Math.min(worldBox.min.y, -size.y * 0.5) - 0.32;
      shadowMeshRef.current.scale.setScalar(Math.max(0.8, radius * 0.72));
    }
  }, []);

  const selectModelMode = useCallback((nextMode: HeartModelMode) => {
    setGlbError(null);
    setModelMode(nextMode);
    setIsCutaway(nextMode === 'cutaway-valves');
    if (nextMode === 'realistic-heart-glb' || nextMode === 'beating-heart-glb') {
      const basePrefix = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
      const targetUrl =
        nextMode === 'beating-heart-glb'
          ? `${basePrefix}/models/beating_heart.glb`
          : `${basePrefix}/models/realistic_human_heart.glb`;
      if (loadedGlbPathRef.current !== targetUrl) {
        pendingGlbUrlRef.current = targetUrl;
        setIsLoadingThree(true);
      } else {
        pendingGlbUrlRef.current = null;
      }
    } else {
      pendingGlbUrlRef.current = null;
      isGlbActiveRef.current = false;
      setIsGlbActive(false);
      setIsLoadingThree(false);
    }
  }, []);

  // External highlight sync (push structure highlight to Three.js mesh)
  useEffect(() => {
    if (!isThreeReady) return;
    heartMeshRef.current?.setHighlightedStructure(highlightedStructureId || null);
  }, [highlightedStructureId, isThreeReady]);

  // View Mode Sync
  useEffect(() => {
    if (!isThreeReady) return;
    heartMeshRef.current?.setVisualizationMode(viewMode);
  }, [viewMode, isThreeReady]);

  // Exploded Dissection Sync
  useEffect(() => {
    if (!isThreeReady) return;
    heartMeshRef.current?.setExplodedDissection(explodedAmount);
  }, [explodedAmount, isThreeReady]);

  // Clipping Plane Sync
  useEffect(() => {
    if (!isThreeReady) return;
    heartMeshRef.current?.setClippingPlanePosition(clippingPosition);
  }, [clippingPosition, isThreeReady]);

  // Cutaway Sync
  useEffect(() => {
    if (!isThreeReady) return;
    heartMeshRef.current?.setCutawayMode(isCutaway);
  }, [isCutaway, isThreeReady]);

  // Particle Visibility Sync
  useEffect(() => {
    if (!isThreeReady) return;
    particlesRef.current?.setVisible(showParticles);
  }, [showParticles, isThreeReady]);

  // Auto-resize Three.js renderer when toggling to any Three.js 3D mode
  useEffect(() => {
    if (
      THREE_JS_MODES.has(modelMode) &&
      rendererRef.current &&
      cameraRef.current &&
      threeCanvasRef.current
    ) {
      const updateSize = () => {
        if (!rendererRef.current || !cameraRef.current || !threeCanvasRef.current) return;
        const w = threeCanvasRef.current.clientWidth || 800;
        const h = threeCanvasRef.current.clientHeight || 600;
        if (w > 0 && h > 0) {
          cameraRef.current.aspect = w / h;
          cameraRef.current.updateProjectionMatrix();
          rendererRef.current.setSize(w, h);
        }
      };
      updateSize();
      const frameId = requestAnimationFrame(updateSize);
      return () => cancelAnimationFrame(frameId);
    }
  }, [modelMode]);

  // Model synchronization across Beating Heart GLB, Realistic Heart GLB, Procedural, and Cutaway Valve modes
  useEffect(() => {
    if (webglStatus !== 'available' || !isThreeReady || !heartMeshRef.current) return;

    const basePrefix = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
    let cancelled = false;
    let targetGlbUrl: string | null = null;
    if (modelMode === 'beating-heart-glb') {
      targetGlbUrl = `${basePrefix}/models/beating_heart.glb`;
    } else if (modelMode === 'realistic-heart-glb') {
      targetGlbUrl = `${basePrefix}/models/realistic_human_heart.glb`;
    }

    if (targetGlbUrl) {
      if (loadedGlbPathRef.current !== targetGlbUrl) {
        pendingGlbUrlRef.current = targetGlbUrl;
        heartMeshRef.current
          .loadGlbModel(targetGlbUrl)
          .then(() => {
            if (cancelled || !heartMeshRef.current) return;
            pendingGlbUrlRef.current = null;
            loadedGlbPathRef.current = targetGlbUrl;
            isGlbActiveRef.current = true;
            setIsGlbActive(true);
            heartMeshRef.current.setCutawayMode(isCutawayRef.current);
            if (particlesRef.current) {
              particlesRef.current.calibrateToBounds(heartMeshRef.current.getModelLocalBounds(), true);
            }
            fitCameraToHeart();
            setIsLoadingThree(false);
            setGlbError(null);
          })
          .catch((err) => {
            if (cancelled) return;
            console.warn(`Failed to load 3D GLB model from ${targetGlbUrl}:`, err);
            pendingGlbUrlRef.current = null;
            loadedGlbPathRef.current = null;
            isGlbActiveRef.current = false;
            setIsGlbActive(false);
            heartMeshRef.current?.restoreProceduralModel();
            if (heartMeshRef.current && particlesRef.current) {
              particlesRef.current.calibrateToBounds(heartMeshRef.current.getModelLocalBounds(), false);
            }
            fitCameraToHeart();
            setGlbError(`Failed to load ${targetGlbUrl}. Procedural model active.`);
            setIsLoadingThree(false);
          });
      } else {
        pendingGlbUrlRef.current = null;
        fitCameraToHeart();
        setIsLoadingThree(false);
      }
    } else if (modelMode === 'cutaway-valves') {
      pendingGlbUrlRef.current = null;
      if (loadedGlbPathRef.current || isGlbActiveRef.current) {
        heartMeshRef.current.restoreProceduralModel();
        loadedGlbPathRef.current = null;
        isGlbActiveRef.current = false;
      }
      heartMeshRef.current.setCutawayMode(true);
      if (particlesRef.current) {
        particlesRef.current.calibrateToBounds(heartMeshRef.current.getModelLocalBounds(), false);
      }
      fitCameraToHeart();
      queueMicrotask(() => {
        if (!cancelled) {
          setIsGlbActive(false);
          setIsLoadingThree(false);
        }
      });
    } else if (modelMode === 'procedural') {
      pendingGlbUrlRef.current = null;
      if (loadedGlbPathRef.current || isGlbActiveRef.current) {
        heartMeshRef.current.restoreProceduralModel();
        loadedGlbPathRef.current = null;
        isGlbActiveRef.current = false;
      }
      heartMeshRef.current.setCutawayMode(isCutawayRef.current);
      if (particlesRef.current) {
        particlesRef.current.calibrateToBounds(heartMeshRef.current.getModelLocalBounds(), false);
      }
      fitCameraToHeart();
      queueMicrotask(() => {
        if (!cancelled) {
          setIsGlbActive(false);
          setIsLoadingThree(false);
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [modelMode, webglStatus, isThreeReady, fitCameraToHeart]);

  // Reset Camera & Dissection View
  const handleResetCamera = useCallback(() => {
    setExplodedAmount(0);
    setClippingPosition(null);
    setViewMode('anatomical');
    if (modelMode !== 'cutaway-valves') {
      setIsCutaway(false);
    }
    requestAnimationFrame(() => {
      fitCameraToHeart();
    });
  }, [modelMode, fitCameraToHeart]);

  // Handle Structure Selection
  const handleSelectStructure = useCallback(
    (structure: AnatomicalStructure | null) => {
      setSelectedStructure(structure);
      if (!structure) {
        setCalloutPins([]);
      }
      heartMeshRef.current?.setHighlightedStructure(structure?.id || null);
      if (onStructureSelect) {
        onStructureSelect(structure);
      }
    },
    [onStructureSelect],
  );

  // Custom GLB Upload with Graceful Error Handling
  const handleGlbUpload = async (file: File) => {
    if (!heartMeshRef.current) return;
    setGlbError(null);
    try {
      await heartMeshRef.current.loadGlbModel(file);
      isGlbActiveRef.current = true;
      setIsGlbActive(true);
      particlesRef.current?.calibrateToBounds(heartMeshRef.current.getModelLocalBounds(), true);
      fitCameraToHeart();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Invalid or corrupt 3D GLB file';
      console.error('Failed to load custom GLB model:', err);
      setGlbError(`Failed to load 3D GLB model (${message}). Procedural simulation preserved.`);
    }
  };

  const handleRestoreProcedural = () => {
    if (!heartMeshRef.current) return;
    heartMeshRef.current.restoreProceduralModel();
    loadedGlbPathRef.current = null;
    isGlbActiveRef.current = false;
    setIsGlbActive(false);
    particlesRef.current?.calibrateToBounds(heartMeshRef.current.getModelLocalBounds(), false);
    fitCameraToHeart();
  };

  // Three.js Mount & Animation Loop (WebGPU-first with automatic WebGL2 fallback)
  useEffect(() => {
    const container = threeCanvasRef.current;
    if (!container) return;

    let disposed = false;
    let renderer: HeartRendererHandle | null = null;
    let controls: OrbitControls | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let unsubContextLost: (() => void) | undefined;
    let unsubContextRestored: (() => void) | undefined;
    let removePointerListeners: (() => void) | undefined;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera: Field of View 45 for natural medical perspective
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 50);
    camera.position.set(0, 0.35, 5.0);
    cameraRef.current = camera;

    // 3. Biological Studio Lighting (Soft key + cool clinical rim + warm subsurface fill) & Contact Shadow
    const ambientLight = new THREE.AmbientLight(0xf8fafc, 0.72);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff8f0, 1.48);
    keyLight.position.set(4, 7, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.05);
    rimLight.position.set(-6, -2, -5);
    scene.add(rimLight);

    const warmFill = new THREE.DirectionalLight(0xffe4e6, 0.72);
    warmFill.position.set(-4, 3, 4);
    scene.add(warmFill);

    const bounceLight = new THREE.DirectionalLight(0x475569, 0.42);
    bounceLight.position.set(0, -6, 2);
    scene.add(bounceLight);

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, 'rgba(2, 6, 23, 0.55)');
      grad.addColorStop(0.45, 'rgba(2, 6, 23, 0.22)');
      grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 128, 128);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(4.2, 4.2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -2.25;
    shadowMeshRef.current = shadowMesh;
    scene.add(shadowMesh);

    // 4. Build Procedural Heart Mesh & Blood Flow Particles (OFF by default)
    const heartMesh = new ProceduralHeartMesh();
    scene.add(heartMesh.rootGroup);
    heartMeshRef.current = heartMesh;

    const particles = new BloodFlowParticles(showParticlesRef.current);
    particles.calibrateToBounds(heartMesh.getModelLocalBounds(), false);
    heartMesh.rootGroup.add(particles.rootGroup);
    particlesRef.current = particles;

    // 5. Async WebGPU-first Renderer Initialization with automatic WebGL2 Fallback
    void createHeartRenderer({ antialias: true, alpha: true })
      .then((handle) => {
        if (disposed) {
          handle.dispose();
          return;
        }

        renderer = handle;
        rendererRef.current = handle;
        setRendererBackend(handle.backend);

        const curW = container.clientWidth || width;
        const curH = container.clientHeight || height;
        handle.setSize(curW, curH);
        handle.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        handle.setClippingEnabled(true);
        container.appendChild(handle.domElement);

        if (handle.onWebGLContextLost) {
          unsubContextLost = handle.onWebGLContextLost((event) => {
            event.preventDefault();
            console.warn('WebGL context lost on AnatomicalHeartViewer canvas');
            if (animFrameIdRef.current) {
              cancelAnimationFrame(animFrameIdRef.current);
            }
            setWebglStatus('lost');
          });
        }
        if (handle.onWebGLContextRestored) {
          unsubContextRestored = handle.onWebGLContextRestored(() => {
            setWebglStatus('available');
            setContextEpoch((prev) => prev + 1);
          });
        }
        if (handle.onWebGPUDeviceLost) {
          handle.onWebGPUDeviceLost((reason) => {
            console.warn('WebGPU device lost, re-initializing with fallback:', reason);
            setContextEpoch((prev) => prev + 1);
          });
        }

        // OrbitControls
        controls = new OrbitControls(camera, handle.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.minDistance = 2.0;
        controls.maxDistance = 14.0;
        controls.target.set(0, 0, 0);
        controlsRef.current = controls;

        fitCameraToHeart();
        setIsThreeReady(true);

        // Raycasting for hover and click-to-inspect (works on BOTH procedural & GLB meshes)
        let pointerDownPos = { x: 0, y: 0 };

        const handlePointerDown = (event: MouseEvent) => {
          pointerDownPos = { x: event.clientX, y: event.clientY };
        };

        const handlePointerMove = (event: MouseEvent) => {
          const rect = handle.domElement.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
          mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

          raycasterRef.current.setFromCamera(mouseRef.current, camera);
          const intersects = raycasterRef.current.intersectObjects(heartMesh.rootGroup.children, true);
          handle.domElement.style.cursor = intersects.length > 0 ? 'pointer' : 'default';
        };

        const handlePointerUp = (event: MouseEvent) => {
          const dx = Math.abs(event.clientX - pointerDownPos.x);
          const dy = Math.abs(event.clientY - pointerDownPos.y);
          if (dx > 6 || dy > 6) return;

          const rect = handle.domElement.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
          mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

          raycasterRef.current.setFromCamera(mouseRef.current, camera);
          const intersects = raycasterRef.current.intersectObjects(heartMesh.rootGroup.children, true);

          if (intersects.length > 0) {
            let current: THREE.Object3D | null = intersects[0].object;
            while (current && current !== heartMesh.rootGroup) {
              if (current.userData?.structureId) {
                const structId = current.userData.structureId as string;
                const struct = HEART_ANATOMY_DATA[structId];
                if (struct) {
                  handleSelectStructure(struct);
                  return;
                }
              }
              current = current.parent;
            }
            // Fallback for single-mesh GLBs without per-part node names: resolve nearest anatomical region
            const resolvedId = heartMesh.resolveStructureAtWorldPoint(intersects[0].point);
            const resolvedStruct = HEART_ANATOMY_DATA[resolvedId];
            if (resolvedStruct) {
              handleSelectStructure(resolvedStruct);
              return;
            }
          } else {
            handleSelectStructure(null);
          }
        };

        handle.domElement.addEventListener('pointerdown', handlePointerDown);
        handle.domElement.addEventListener('pointermove', handlePointerMove);
        handle.domElement.addEventListener('pointerup', handlePointerUp);
        removePointerListeners = () => {
          handle.domElement.removeEventListener('pointerdown', handlePointerDown);
          handle.domElement.removeEventListener('pointermove', handlePointerMove);
          handle.domElement.removeEventListener('pointerup', handlePointerUp);
        };

        // Resize Observer
        resizeObserver = new ResizeObserver((entries) => {
          for (const entry of entries) {
            const { width: newWidth, height: newHeight } = entry.contentRect;
            if (newWidth > 0 && newHeight > 0) {
              camera.aspect = newWidth / newHeight;
              camera.updateProjectionMatrix();
              handle.setSize(newWidth, newHeight);
            }
          }
        });
        resizeObserver.observe(container);

        // Animation Render Loop
        let lastPinUpdate = 0;
        let firstFrameRendered = false;
        lastFrameTimeRef.current = performance.now();
        const tempVec = new THREE.Vector3();

        const animate = () => {
          if (disposed) return;
          animFrameIdRef.current = requestAnimationFrame(animate);

          const nowMs = performance.now();
          const delta = Math.min(Math.max((nowMs - lastFrameTimeRef.current) / 1000, 0), 0.05);
          lastFrameTimeRef.current = nowMs;

          if (document.hidden || !THREE_JS_MODES.has(modelModeRef.current)) {
            return;
          }

          if (isReducedMotionRef.current) {
            heartMesh.updateCardiacCycle(0.8, bpmRef.current, rhythmRef.current, 0);
            particles.update(0, 0.8, bpmRef.current, 0, true, rhythmRef.current);
          } else if (isPlayingRef.current) {
            const currentBpm = bpmRef.current;
            const speed = playbackSpeedRef.current;
            const currentRhythm = rhythmRef.current;

            cardiacPhaseRef.current = (cardiacPhaseRef.current + delta * (currentBpm / 60) * speed) % 1.0;

            heartMesh.updateCardiacCycle(
              cardiacPhaseRef.current,
              currentBpm,
              currentRhythm,
              delta * speed,
            );
            particles.update(delta, cardiacPhaseRef.current, currentBpm, speed, false, currentRhythm);
          }

          controls?.update();
          handle.render(scene, camera);
          if (!firstFrameRendered) {
            firstFrameRendered = true;
            const modeNow = modelModeRef.current;
            const awaitingGlb =
              (modeNow === 'realistic-heart-glb' || modeNow === 'beating-heart-glb') &&
              (pendingGlbUrlRef.current !== null || loadedGlbPathRef.current === null);
            if (!awaitingGlb) {
              setIsLoadingThree(false);
            }
          }

          // Project 3D callout pin positions when a structure is selected (20fps throttled)
          const currentSelected = selectedStructureRef.current;
          if (currentSelected) {
            const now = performance.now();
            if (now - lastPinUpdate > 50) {
              const currentWidth = handle.domElement.clientWidth || curW;
              const currentHeight = handle.domElement.clientHeight || curH;
              const targetStruct = HEART_ANATOMY_DATA[currentSelected.id];
              if (targetStruct) {
                tempVec.copy(heartMesh.getStructureAnchorLocal(targetStruct.id));
                tempVec.applyMatrix4(heartMesh.rootGroup.matrixWorld);
                tempVec.project(camera);

                const isBehind = tempVec.z > 1.0;
                const screenX = ((tempVec.x + 1) * currentWidth) / 2;
                const screenY = ((-tempVec.y + 1) * currentHeight) / 2;

                setCalloutPins([
                  {
                    id: targetStruct.id,
                    name: targetStruct.name,
                    x: screenX,
                    y: screenY,
                    visible:
                      !isBehind &&
                      screenX > 20 &&
                      screenX < currentWidth - 20 &&
                      screenY > 50 &&
                      screenY < currentHeight - 80,
                  },
                ]);
              }
              lastPinUpdate = now;
            }
          }
        };

        animate();
      })
      .catch((err) => {
        if (disposed) return;
        console.warn('3D renderer initialization failed, falling back to 2D view:', err);
        setWebglStatus('unsupported');
        setIsLoadingThree(false);
      });

    return () => {
      disposed = true;
      setIsThreeReady(false);
      loadedGlbPathRef.current = null;
      pendingGlbUrlRef.current = null;
      isGlbActiveRef.current = false;
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
      resizeObserver?.disconnect();
      removePointerListeners?.();
      unsubContextLost?.();
      unsubContextRestored?.();
      controls?.dispose();
      heartMesh.dispose();
      particles.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      if (renderer) {
        renderer.dispose();
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      }
      rendererRef.current = null;
    };
  }, [handleSelectStructure, contextEpoch, webglStatus, fitCameraToHeart]);

  const heightClass = className && className.includes('h-[') ? className : `h-[640px] sm:h-[680px] lg:h-[720px] ${className}`;

  const activeSubtitle =
    modelMode === 'realistic-heart-glb'
      ? 'Photorealistic Beating Heart (GLB · Dynamic Contraction)'
      : modelMode === 'ubc-specimen'
        ? 'UBC MedVid Cadaveric Specimen (External Sketchfab)'
        : modelMode === 'animated-heart'
          ? 'Animated Human Heart (External Sketchfab)'
          : modelMode === 'beating-heart-glb'
            ? 'Coronal Cut-Open Beating Heart (GLB)'
            : modelMode === 'jalmer-sketchfab'
              ? 'Coronal Cut-Open Specimen (External Sketchfab)'
              : modelMode === 'dundee-dissection'
                ? 'Interior Dissection · Univ. of Dundee (Sketchfab)'
                : modelMode === 'cutaway-valves'
                  ? '3D Bisected Cavities & Dynamic Valve Leaflets'
                  : modelMode === '2d-circulation' || modelMode === '2d-diagram'
                    ? '2D Hemodynamic Circulation & Pressure Circuit'
                    : modelMode === '2d-valves-anatomy' || modelMode === 'fallback-2d'
                      ? '2D Anatomical Cross-Section & Valvular Leaflets'
                      : 'Procedural Electro-Mechanical & Purkinje Simulation';

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Interactive 3D Anatomical Heart Model and Hemodynamic Simulator"
      className={`relative w-full overflow-hidden rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-slate-800 shadow-2xl flex flex-col ${heightClass}`}
    >
      {/* Screen Reader Live Region for Structure Selection */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {selectedStructure
          ? `Selected ${selectedStructure.name}. Latin name: ${selectedStructure.latinName}. Normal pressure: ${selectedStructure.normalPressureMmHg}. Oxygen saturation: ${selectedStructure.oxygenSaturation}.`
          : 'No anatomical structure selected. Heart model idle.'}
      </div>

      {/* Compact Top Universal Mode & Renderer Switcher Bar */}
      <header className="shrink-0 z-30 bg-slate-950/95 backdrop-blur-2xl border-b border-sky-500/20 shadow-xl flex flex-col">
        <div className="min-h-[48px] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
          {/* Left: Title + Live Renderer Backend Badge */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-sky-500/20 via-blue-500/15 to-rose-500/25 border border-sky-400/40 flex items-center justify-center shrink-0">
              <Heart className="h-4 w-4 text-rose-400 animate-pulse" />
            </div>
            <div className="hidden xl:flex flex-col text-left min-w-0">
              <span className="text-xs font-bold tracking-tight text-white truncate">
                3D Heart &amp; Hemodynamics
              </span>
              <span className="text-[10px] text-sky-300/80 truncate max-w-[230px]">{activeSubtitle}</span>
            </div>
            {isThreeJsMode && rendererBackend && (
              <span
                data-skip-tooltip="true"
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border shrink-0 ${
                  rendererBackend === 'WebGPU'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                    : 'bg-sky-500/15 text-sky-300 border-sky-400/40'
                }`}
                title={`Active 3D Graphics Backend: ${rendererBackend}`}
              >
                <Cpu className="h-3 w-3" />
                {rendererBackend}
              </span>
            )}
          </div>

          {/* Center: Compact 5-Mode Segmented Navigation */}
          <nav
            aria-label="Heart View Selection"
            className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-900/90 border border-sky-400/15"
          >
            <button
              type="button"
              data-skip-tooltip="true"
              onClick={() => {
                if (!isFullHeartActive) selectModelMode('realistic-heart-glb');
              }}
              className={`min-h-[36px] flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                isFullHeartActive
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-sm ring-1 ring-red-400'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              aria-label="View Full Heart Models"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-red-300" />
              <span>Full Heart</span>
            </button>

            <button
              type="button"
              data-skip-tooltip="true"
              onClick={() => {
                if (!isCutOpenActive) selectModelMode('beating-heart-glb');
              }}
              className={`min-h-[36px] flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                isCutOpenActive
                  ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-sm ring-1 ring-rose-400'
                  : 'text-rose-200 hover:text-white hover:bg-white/10'
              }`}
              aria-label="View Cut-Open Interior Models"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-rose-300" />
              <span>Cut-Open</span>
            </button>

            <button
              type="button"
              data-skip-tooltip="true"
              onClick={() => selectModelMode('procedural')}
              className={`min-h-[36px] flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                modelMode === 'procedural'
                  ? 'bg-gradient-to-r from-blue-600 to-sky-600 text-white shadow-sm ring-1 ring-sky-400'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              aria-label="View Procedural ECG Telemetry Simulation"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
              <span>ECG Telemetry</span>
            </button>

            <button
              type="button"
              data-skip-tooltip="true"
              onClick={() => selectModelMode('2d-circulation')}
              className={`min-h-[36px] flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                modelMode === '2d-circulation' || modelMode === '2d-diagram'
                  ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-sm ring-1 ring-amber-400'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              aria-label="View 2D Hemodynamic Circulation Diagram"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
              <span>Circulation 2D</span>
            </button>

            <button
              type="button"
              data-skip-tooltip="true"
              onClick={() => selectModelMode('2d-valves-anatomy')}
              className={`min-h-[36px] flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                modelMode === '2d-valves-anatomy' || modelMode === 'fallback-2d'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm ring-1 ring-emerald-400'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              aria-label="View 2D Anatomical Cross-Section & Valves Diagram"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              <span>Anatomy 2D</span>
            </button>
          </nav>

          {/* Right: Compact Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-skip-tooltip="true"
              onClick={handleResetCamera}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center p-1.5 rounded-lg bg-white/[0.06] hover:bg-sky-500/15 text-slate-300 hover:text-sky-200 border border-white/10 hover:border-sky-400/40 transition cursor-pointer"
              title="Reset camera, explode, and cutaway"
              aria-label="Reset Camera Position"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              data-skip-tooltip="true"
              onClick={() => setIsVisualAidModalOpen(true)}
              className="min-h-[36px] flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition text-xs font-bold cursor-pointer"
              title="Open Doctor-Patient Visual Consultation Guide"
              aria-label="Open Visual Arts Guide"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden md:inline">Patient Guide</span>
            </button>

            {isThreeJsMode && (
              <button
                type="button"
                data-skip-tooltip="true"
                onClick={() => setIsInspectorOpen(!isInspectorOpen)}
                className={`min-h-[36px] flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition border cursor-pointer ${
                  isInspectorOpen
                    ? 'bg-sky-500/20 text-sky-200 border-sky-400/45 shadow-sm'
                    : 'bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 hover:text-white border-white/10'
                }`}
                title={isInspectorOpen ? 'Collapse Telemetry Inspector' : 'Expand Telemetry Inspector'}
                aria-label={isInspectorOpen ? 'Collapse Inspector' : 'Expand Inspector'}
              >
                {isInspectorOpen ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
                <span className="hidden md:inline">Telemetry</span>
              </button>
            )}
          </div>
        </div>

        {/* Slim Secondary Variant Bar */}
        {hasSubHeader && (
          <div className="px-3 py-1.5 bg-slate-900/95 border-t border-white/10 flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider shrink-0">
              {isFullHeartActive ? 'Whole Heart:' : 'Cut-Open:'}
            </span>
            <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-slate-950/90 border border-white/10">
              {isFullHeartActive ? (
                <>
                  <button
                    type="button"
                    onClick={() => selectModelMode('realistic-heart-glb')}
                    className={`min-h-[30px] flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      modelMode === 'realistic-heart-glb'
                        ? 'bg-rose-600 text-white shadow-sm ring-1 ring-rose-400'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-300 animate-pulse" />
                    <span>Photorealistic GLB (Beating)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectModelMode('ubc-specimen')}
                    className={`min-h-[30px] flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      modelMode === 'ubc-specimen'
                        ? 'bg-amber-600 text-white shadow-sm ring-1 ring-amber-300'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                    <span>UBC Specimen (Sketchfab)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectModelMode('animated-heart')}
                    className={`min-h-[30px] flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      modelMode === 'animated-heart'
                        ? 'bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-300'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                    <span>Michel Paschalis (Sketchfab)</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => selectModelMode('beating-heart-glb')}
                    className={`min-h-[30px] flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      modelMode === 'beating-heart-glb'
                        ? 'bg-rose-600 text-white shadow-sm ring-1 ring-rose-400'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-300 animate-pulse" />
                    <span>Coronal Cut-Open (GLB)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => selectModelMode('cutaway-valves')}
                    className={`min-h-[30px] flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      modelMode === 'cutaway-valves'
                        ? 'bg-pink-600 text-white shadow-sm ring-1 ring-pink-300'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-pink-300" />
                    <span>Bisected &amp; Dynamic Valves</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowExternalEmbeds((prev) => !prev)}
                    className={`min-h-[30px] flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      showExternalEmbeds
                        ? 'bg-amber-600 text-white shadow-sm ring-1 ring-amber-300'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                    <span>{showExternalEmbeds ? 'Hide External 3D' : 'External 3D (Sketchfab)'}</span>
                  </button>
                  {showExternalEmbeds && (
                    <>
                      <button
                        type="button"
                        onClick={() => selectModelMode('jalmer-sketchfab')}
                        className={`min-h-[30px] flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                          modelMode === 'jalmer-sketchfab'
                            ? 'bg-amber-600 text-white shadow-sm ring-1 ring-amber-300'
                            : 'text-slate-300 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                        <span>Jalmer (Sketchfab)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => selectModelMode('dundee-dissection')}
                        className={`min-h-[30px] flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                          modelMode === 'dundee-dissection'
                            ? 'bg-blue-600 text-white shadow-sm ring-1 ring-blue-300'
                            : 'text-slate-300 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-300" />
                        <span>Dundee CAHID (Sketchfab)</span>
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Content Area: Occupies 100% of remaining vertical space */}
      <div className="relative flex-1 w-full h-full min-h-0 overflow-hidden">
        {/* Loading Skeleton while Three.js initializes */}
        {isLoadingThree && isThreeJsMode && webglStatus === 'available' && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md">
            <div className="relative flex items-center justify-center">
              <div className="h-16 w-16 rounded-full border-2 border-rose-500/20 border-t-rose-500 animate-spin" />
              <Heart className="absolute h-7 w-7 text-rose-500 animate-pulse" />
            </div>
            <div className="mt-4 text-center px-4">
              <p className="text-sm font-semibold text-white tracking-tight">
                {modelMode === 'beating-heart-glb'
                  ? 'Loading Coronal Beating Cutaway Heart (GLB)'
                  : modelMode === 'realistic-heart-glb'
                    ? 'Loading Photorealistic Beating Heart (GLB)'
                    : modelMode === 'cutaway-valves'
                      ? 'Configuring Bisected Cavities & Dynamic Valves'
                      : 'Initializing 3D Hemodynamic Engine'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {rendererBackend
                  ? `Rendering via ${rendererBackend} pipeline...`
                  : 'Probing WebGPU / WebGL2 hardware acceleration...'}
              </p>
            </div>
          </div>
        )}

        {/* External Sketchfab Embeds with 1-Click Interactive Telemetry Switch */}
        {isSketchfabActive && (
          <div className="relative w-full h-full flex flex-col bg-slate-950">
            <iframe
              title={activeSubtitle}
              src={
                modelMode === 'ubc-specimen'
                  ? 'https://sketchfab.com/models/975db6a3b84c40d6b481224acec4a6fd/embed?autostart=1&ui_theme=dark&ui_hint=2&preload=1'
                  : modelMode === 'animated-heart'
                    ? 'https://sketchfab.com/models/775d6629622740de8a5ed61a959c7506/embed?autostart=1&ui_theme=dark&ui_hint=2&preload=1'
                    : modelMode === 'jalmer-sketchfab'
                      ? 'https://sketchfab.com/models/d9845afb1ee64ad094adc96320c67d98/embed?autostart=1&ui_theme=dark&ui_hint=2&preload=1'
                      : 'https://sketchfab.com/models/9e1e685301984ae5a90c2fd97e871fd0/embed?autostart=1&ui_theme=dark&ui_hint=2&preload=1'
              }
              className="w-full h-full border-0 flex-1"
              allow="autoplay; fullscreen; xr-spatial-tracking"
              allowFullScreen
            />
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 z-20">
              <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/90 backdrop-blur-xl border border-amber-400/35 text-xs text-slate-200 shadow-xl">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                <span>External Sketchfab Specimen (Read-Only · Live ECG Telemetry paused)</span>
              </div>
              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => selectModelMode('realistic-heart-glb')}
                  className="min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-xl border border-rose-400/40 transition cursor-pointer"
                >
                  <Heart className="h-3.5 w-3.5" />
                  <span>Beating GLB + Telemetry</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectModelMode('procedural')}
                  className="min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-xl border border-sky-400/40 transition cursor-pointer"
                >
                  <Activity className="h-3.5 w-3.5" />
                  <span>Switch to ECG Telemetry</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2D Interactive Cardiovascular Heart Diagram */}
        {(modelMode === '2d-circulation' ||
          modelMode === '2d-diagram' ||
          ((webglStatus === 'unsupported' || webglStatus === 'lost') && isThreeJsMode)) && (
          <div className="relative w-full h-full flex flex-col bg-slate-950 overflow-y-auto p-2 sm:p-4">
            <CardiovascularHeartDiagram
              compact={false}
              pulseBpm={bpm}
              selectedStructureId={
                selectedStructure?.id
                  ? (selectedStructure.id.toUpperCase().replace(/-/g, '_') as CardioTarget)
                  : null
              }
              onSelectStructure={(target) => {
                const matchKey = target.toLowerCase().replace(/_/g, '-');
                const found = HEART_ANATOMY_DATA[matchKey];
                if (found) {
                  handleSelectStructure(found);
                }
              }}
            />
          </div>
        )}

        {/* 2D Anatomical Cross-Section & Valvular Diagram */}
        {(modelMode === '2d-valves-anatomy' || modelMode === 'fallback-2d') && (
          <div className="relative w-full h-full flex flex-col bg-slate-950 overflow-y-auto p-2 sm:p-4">
            <HeartFallback2D
              isIntentionalView={true}
              selectedStructureId={selectedStructure?.id}
              onStructureSelect={(struct) => handleSelectStructure(struct)}
            />
          </div>
        )}

        {/* Three.js WebGPU / WebGL2 3D Viewport */}
        <div
          ref={threeCanvasRef}
          style={{
            display: isThreeJsMode && webglStatus === 'available' ? 'block' : 'none',
          }}
          className="w-full h-full relative"
        >
          {/* Subtle Guidance Pill */}
          {!selectedStructure && (
            <div className="absolute top-3 left-3 pointer-events-none z-10 flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/85 backdrop-blur-xl text-[11px] font-medium text-sky-100 border border-sky-400/25 shadow-sm">
              <MousePointerClick className="h-3.5 w-3.5 text-sky-400 animate-pulse" />
              <span>Click any chamber, valve, or vessel to inspect</span>
            </div>
          )}

          {/* Interactive On-Demand 3D Callout Pin */}
          {selectedStructure &&
            (() => {
              const pin = calloutPins.find((p) => p.id === selectedStructure.id);
              if (!pin || !pin.visible) return null;

              return (
                <div
                  style={{
                    left: `${pin.x}px`,
                    top: `${pin.y}px`,
                    transform: 'translate(-50%, -125%)',
                  }}
                  className="absolute pointer-events-auto z-20 flex flex-col items-center transition-all duration-150"
                >
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/92 backdrop-blur-2xl border border-sky-400/50 text-white shadow-2xl">
                    <span
                      className="h-2.5 w-2.5 rounded-full ring-2 ring-sky-400/40 animate-pulse"
                      style={{
                        backgroundColor: selectedStructure.baseColorHex || '#38bdf8',
                      }}
                    />
                    <div className="flex flex-col text-left">
                      <span className="text-xs font-semibold tracking-tight text-white leading-tight">
                        {selectedStructure.name}
                      </span>
                      <span className="text-[10px] text-sky-300 font-mono">
                        {selectedStructure.normalPressureMmHg} · {selectedStructure.oxygenSaturation} O₂
                      </span>
                    </div>
                    <button
                      type="button"
                      data-skip-tooltip="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectStructure(null);
                      }}
                      className="min-h-[32px] min-w-[32px] flex items-center justify-center ml-1 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                      title="Dismiss label"
                      aria-label="Dismiss label"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="w-2.5 h-2.5 rotate-45 bg-slate-950/92 border-r border-b border-sky-400/50 -mt-1.5" />
                </div>
              );
            })()}
        </div>

        {/* Master Telemetry HUD Overlay (active in all 3D modes, plus Patient Guide modal everywhere) */}
        {(isThreeJsMode || isVisualAidModalOpen) && (
          <HeartTelemetryHUD
            bpm={bpm}
            onBpmChange={setBpm}
            rhythm={rhythm}
            onRhythmChange={(r) => {
              setRhythm(r);
              setBpm(CARDIAC_RHYTHMS[r].defaultBpm);
            }}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying(!isPlaying)}
            playbackSpeed={playbackSpeed}
            onSpeedChange={setPlaybackSpeed}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            explodedAmount={explodedAmount}
            onExplodedChange={setExplodedAmount}
            clippingPosition={clippingPosition}
            onClippingChange={setClippingPosition}
            isCutaway={isCutaway}
            onToggleCutaway={() => {
              setIsCutaway((prev) => !prev);
            }}
            showParticles={showParticles}
            onToggleParticles={() => setShowParticles((prev) => !prev)}
            selectedStructure={selectedStructure}
            onSelectStructure={handleSelectStructure}
            onDeselectStructure={() => handleSelectStructure(null)}
            onResetCamera={handleResetCamera}
            onGlbUpload={handleGlbUpload}
            cardiacPhaseRef={cardiacPhaseRef}
            isGlbActive={isGlbActive}
            onRestoreProcedural={handleRestoreProcedural}
            isReducedMotion={isReducedMotion}
            onToggleReducedMotion={() => setIsReducedMotion((prev) => !prev)}
            glbErrorMessage={glbError}
            onDismissGlbError={() => setGlbError(null)}
            modelMode={modelMode}
            rendererBackend={rendererBackend}
            isInspectorOpen={isThreeJsMode ? isInspectorOpen : false}
            onToggleInspector={() => setIsInspectorOpen((prev) => !prev)}
            isVisualAidModalOpen={isVisualAidModalOpen}
            onToggleVisualAidModal={setIsVisualAidModalOpen}
            hasSubHeader={hasSubHeader}
            showPlaybackToolbar={isThreeJsMode}
          />
        )}
      </div>
    </div>
  );
};
