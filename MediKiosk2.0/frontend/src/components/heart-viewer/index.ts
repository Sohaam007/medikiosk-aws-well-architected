export { AnatomicalHeartViewer } from './AnatomicalHeartViewer.tsx';
export type { AnatomicalHeartViewerProps, HeartModelMode } from './AnatomicalHeartViewer.tsx';
export { HeartFallback2D } from './HeartFallback2D.tsx';
export type { HeartFallback2DProps } from './HeartFallback2D.tsx';
export { HeartTelemetryHUD } from './HeartTelemetryHUD.tsx';
export type { HeartTelemetryHUDProps } from './HeartTelemetryHUD.tsx';
export { ProceduralHeartMesh } from './ProceduralHeartMesh.ts';
export type { VisualizationMode } from './ProceduralHeartMesh.ts';
export { BloodFlowParticles } from './BloodFlowParticles.ts';
export { createHeartRenderer } from './rendererFactory.ts';
export type { HeartRendererHandle, RendererBackendKind } from './rendererFactory.ts';
export {
  HEART_ANATOMY_DATA,
  CARDIAC_RHYTHMS,
  generateEcgVoltage,
} from './heartAnatomyData.ts';
export type {
  AnatomicalStructure,
  CardiacRhythm,
  ChamberType,
  OxygenationStatus,
  RhythmDefinition,
  AnatomyDictionary,
  VisualArtMetaphor,
} from './heartAnatomyData.ts';
export {
  GRAPHIC_MEDICINE_METAPHORS,
  VTS_CONSULTATION_STEPS,
  PATIENT_EMPOWERMENT_PROMPTS,
} from './visualArtsConsultation.ts';
export type {
  GraphicMedicineMetaphor,
  VtsConsultationStep,
} from './visualArtsConsultation.ts';
