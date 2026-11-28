import * as THREE from 'three';

export type RendererBackendKind = 'WebGPU' | 'WebGL2';

export interface HeartRendererHandle {
  backend: RendererBackendKind;
  isWebGPU: boolean;
  domElement: HTMLCanvasElement;
  render: (scene: THREE.Scene, camera: THREE.Camera) => void;
  setSize: (width: number, height: number) => void;
  setPixelRatio: (ratio: number) => void;
  setClippingEnabled: (enabled: boolean) => void;
  dispose: () => void;
  onWebGLContextLost?: (handler: (event: Event) => void) => () => void;
  onWebGLContextRestored?: (handler: () => void) => () => void;
  onWebGPUDeviceLost?: (handler: (reason: string) => void) => void;
}

interface GpuAdapterLike {
  requestAdapter?: (options?: { powerPreference?: 'high-performance' | 'low-power' }) => Promise<unknown | null>;
}

/**
 * WebGPU-first renderer factory with automatic WebGL2 fallback.
 *
 * Probes `navigator.gpu` + `requestAdapter()`, initializes Three.js `WebGPURenderer`
 * via `await renderer.init()`, and verifies a true `WebGPUBackend`. If WebGPU is
 * unavailable or initialization fails, falls back cleanly to `THREE.WebGLRenderer`.
 */
export async function createHeartRenderer(options?: {
  antialias?: boolean;
  alpha?: boolean;
}): Promise<HeartRendererHandle> {
  const antialias = options?.antialias ?? true;
  const alpha = options?.alpha ?? true;

  // 1. Attempt WebGPU backend first
  const gpu =
    typeof navigator !== 'undefined' && 'gpu' in navigator
      ? (navigator as unknown as { gpu?: GpuAdapterLike }).gpu
      : undefined;
  if (gpu && typeof gpu.requestAdapter === 'function') {
    try {
      const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (adapter) {
        const { WebGPURenderer } = await import('three/webgpu');
        const gpuRenderer = new WebGPURenderer({
          antialias,
          alpha,
          powerPreference: 'high-performance',
        });

        await gpuRenderer.init();

        const backendObj = gpuRenderer.backend as { isWebGPUBackend?: boolean } | undefined;
        if (backendObj?.isWebGPUBackend === true) {
          gpuRenderer.toneMapping = THREE.ACESFilmicToneMapping;
          gpuRenderer.toneMappingExposure = 1.18;
          gpuRenderer.shadowMap.enabled = true;
          gpuRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

          let deviceLostCb: ((reason: string) => void) | null = null;
          gpuRenderer.onDeviceLost = (info) => {
            if (deviceLostCb) {
              deviceLostCb(info?.message || info?.reason || 'WebGPU device lost');
            }
          };

          return {
            backend: 'WebGPU',
            isWebGPU: true,
            domElement: gpuRenderer.domElement,
            render: (scene, camera) => {
              gpuRenderer.render(scene, camera);
            },
            setSize: (width, height) => {
              gpuRenderer.setSize(width, height);
            },
            setPixelRatio: (ratio) => {
              gpuRenderer.setPixelRatio(ratio);
            },
            setClippingEnabled: () => {
              // WebGPURenderer handles clipping declaratively via ClippingGroup nodes
            },
            dispose: () => {
              void gpuRenderer.dispose();
            },
            onWebGPUDeviceLost: (handler) => {
              deviceLostCb = handler;
            },
          };
        }

        // If WebGPURenderer silently fell back to its experimental WebGLBackend,
        // dispose it and use battle-tested THREE.WebGLRenderer instead.
        await gpuRenderer.dispose();
      }
    } catch (err) {
      console.warn('WebGPU renderer initialization failed; falling back to WebGL2:', err);
    }
  }

  // 2. Automatic WebGL2 fallback via THREE.WebGLRenderer
  const glRenderer = new THREE.WebGLRenderer({
    antialias,
    alpha,
    powerPreference: 'high-performance',
  });
  glRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  glRenderer.toneMappingExposure = 1.18;
  glRenderer.localClippingEnabled = true;
  glRenderer.shadowMap.enabled = true;
  glRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

  return {
    backend: 'WebGL2',
    isWebGPU: false,
    domElement: glRenderer.domElement,
    render: (scene, camera) => {
      glRenderer.render(scene, camera);
    },
    setSize: (width, height) => {
      glRenderer.setSize(width, height);
    },
    setPixelRatio: (ratio) => {
      glRenderer.setPixelRatio(ratio);
    },
    setClippingEnabled: (enabled) => {
      glRenderer.localClippingEnabled = enabled;
    },
    dispose: () => {
      glRenderer.dispose();
    },
    onWebGLContextLost: (handler) => {
      glRenderer.domElement.addEventListener('webglcontextlost', handler, false);
      return () => {
        glRenderer.domElement.removeEventListener('webglcontextlost', handler);
      };
    },
    onWebGLContextRestored: (handler) => {
      glRenderer.domElement.addEventListener('webglcontextrestored', handler, false);
      return () => {
        glRenderer.domElement.removeEventListener('webglcontextrestored', handler);
      };
    },
  };
}
