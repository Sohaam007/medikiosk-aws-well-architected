/**
 * Medical-Grade Anatomical 2D Vector Path Definitions & Metadata.
 * Full-Body Anterior and Posterior Human Proportions (8-Head Clinical Canon: 0 0 440 840, centerline X=220).
 * Matches exact organ IDs in data/organ-registry.json, plus female reproductive anatomy (uterus, ovaries).
 */

export type OrganViewSide = 'front' | 'back';
export type OrganSeverityLevel = 'normal' | 'borderline' | 'out_of_range' | 'critical';
export type BodyZoneId =
  | 'head_neck'
  | 'chest_heart'
  | 'upper_abdomen'
  | 'lower_abdomen'
  | 'back_spine';

export interface BodyZoneDefinition {
  id: BodyZoneId;
  labelEn: string;
  labelHi: string;
  viewSide: OrganViewSide;
  organIds: string[];
  primaryOrganId: string;
}

export const BODY_MAP_ZONES: BodyZoneDefinition[] = [
  {
    id: 'head_neck',
    labelEn: 'Head & Neck',
    labelHi: 'सिर व गर्दन',
    viewSide: 'front',
    organIds: ['brain', 'eyes', 'thyroid'],
    primaryOrganId: 'brain',
  },
  {
    id: 'chest_heart',
    labelEn: 'Chest & Heart',
    labelHi: 'छाती व हृदय',
    viewSide: 'front',
    organIds: ['heart', 'lungs'],
    primaryOrganId: 'heart',
  },
  {
    id: 'upper_abdomen',
    labelEn: 'Upper Abdomen',
    labelHi: 'ऊपरी पेट',
    viewSide: 'front',
    organIds: ['liver', 'stomach'],
    primaryOrganId: 'stomach',
  },
  {
    id: 'lower_abdomen',
    labelEn: 'Lower Abdomen & Pelvis',
    labelHi: 'निचला पेट व श्रोणि',
    viewSide: 'front',
    organIds: ['small_intestine', 'kidneys', 'bladder', 'uterus', 'ovaries'],
    primaryOrganId: 'small_intestine',
  },
  {
    id: 'back_spine',
    labelEn: 'Back & Spine',
    labelHi: 'पीठ व रीढ़',
    viewSide: 'back',
    organIds: ['spine', 'kidneys'],
    primaryOrganId: 'spine',
  },
];

export interface Organ2DMetadata {
  id: string;
  nameEn: string;
  nameHi: string;
  system: string;
  viewSide: OrganViewSide | 'both';
  zoneId: BodyZoneId;
  center: { x: number; y: number };
  leaderLine: {
    start: { x: number; y: number };
    end: { x: number; y: number };
    labelAnchor: 'start' | 'end' | 'middle';
  };
  svgPath: string;
  subPaths?: Array<{
    path: string;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    width?: number;
    opacity?: number;
  }>;
  ariaDescription: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. FULL-BODY ANATOMICAL SILHOUETTES (0 0 440 840, centerline X = 220)
// Distinct Male (broad deltoids, straight V-taper thorax, narrower pelvis)
// vs Female (slender sloped shoulders, defined hourglass waist, wider curved hips).
// ─────────────────────────────────────────────────────────────────────────────

export const ANTERIOR_MALE_SILHOUETTE =
  'M 220 18 ' +
  // Cranium & squared male jaw
  'C 238 18 250 30 250 52 ' +
  'C 250 68 244 82 237 94 ' +
  'C 234 99 235 108 238 116 ' +
  // Broad trapezius & athletic male deltoid shoulders
  'C 248 122 274 128 294 136 ' +
  'C 306 142 312 158 310 182 ' +
  // Right arm (viewer's right): bicep -> forearm -> hand
  'C 309 218 314 260 318 292 ' +
  'C 322 332 325 376 326 408 ' +
  'C 329 424 328 446 322 450 ' +
  'C 316 452 311 444 311 428 ' +
  'C 309 396 304 344 299 302 ' +
  'C 295 268 292 234 286 202 ' +
  // Male V-taper lateral chest -> waist -> pelvis
  'C 283 224 278 254 274 288 ' +
  'C 272 314 276 346 278 386 ' +
  'C 279 422 276 468 272 518 ' +
  // Male right leg: thigh -> knee -> calf -> ankle -> foot
  'C 270 554 270 584 272 612 ' +
  'C 275 648 273 692 266 734 ' +
  'C 263 758 263 780 266 798 ' +
  'C 268 810 262 816 254 816 ' +
  'C 246 816 243 806 244 786 ' +
  'C 246 752 248 704 247 654 ' +
  'C 246 626 245 604 244 584 ' +
  'C 241 538 234 484 227 446 ' +
  'C 224 434 222 428 220 426 ' +
  // Mirror left leg (viewer's left)
  'C 218 428 216 434 213 446 ' +
  'C 206 484 199 538 196 584 ' +
  'C 195 604 194 626 193 654 ' +
  'C 192 704 194 752 196 786 ' +
  'C 197 806 194 816 186 816 ' +
  'C 178 816 172 810 174 798 ' +
  'C 177 780 177 758 174 734 ' +
  'C 167 692 165 648 168 612 ' +
  'C 170 584 170 554 168 518 ' +
  'C 164 468 161 422 162 386 ' +
  // Male left torso & arm
  'C 164 346 168 314 166 288 ' +
  'C 162 254 157 224 154 202 ' +
  'C 148 234 145 268 141 302 ' +
  'C 136 344 131 396 129 428 ' +
  'C 129 444 124 452 118 450 ' +
  'C 112 446 111 424 114 408 ' +
  'C 115 376 118 332 122 292 ' +
  'C 126 260 131 218 130 182 ' +
  'C 128 158 134 142 146 136 ' +
  'C 166 128 192 122 202 116 ' +
  'C 205 108 206 99 203 94 ' +
  'C 196 82 190 68 190 52 ' +
  'C 190 30 202 18 220 18 Z';

export const ANTERIOR_FEMALE_SILHOUETTE =
  'M 220 20 ' +
  // Softer oval cranium & slender neck
  'C 236 20 247 32 247 52 ' +
  'C 247 68 240 82 234 92 ' +
  'C 231 98 232 108 234 118 ' +
  // Narrower gently sloped shoulders
  'C 244 124 264 130 280 138 ' +
  'C 292 144 297 158 295 182 ' +
  // Slender right arm (viewer's right)
  'C 294 218 300 258 304 290 ' +
  'C 308 328 312 372 313 402 ' +
  'C 316 418 314 440 308 444 ' +
  'C 303 446 299 438 299 422 ' +
  'C 297 390 292 340 287 300 ' +
  'C 283 266 280 232 275 200 ' +
  // Distinct feminine hourglass waist taper -> curved pelvis & hip flare
  'C 272 222 269 252 266 282 ' +
  'C 264 306 276 336 286 372 ' +
  'C 294 402 292 448 282 504 ' +
  // Female right leg: sculpted thigh -> knee -> slender calf -> ankle -> foot
  'C 276 544 272 578 271 612 ' +
  'C 272 648 269 690 262 732 ' +
  'C 259 756 259 780 262 798 ' +
  'C 263 809 258 815 251 815 ' +
  'C 244 815 241 805 243 785 ' +
  'C 245 750 247 702 246 652 ' +
  'C 245 624 244 602 243 582 ' +
  'C 240 534 233 480 226 442 ' +
  'C 223 430 222 424 220 422 ' +
  // Mirror left leg (viewer's left)
  'C 218 424 217 430 214 442 ' +
  'C 207 480 200 534 197 582 ' +
  'C 196 602 195 624 194 652 ' +
  'C 193 702 195 750 197 785 ' +
  'C 199 805 196 815 189 815 ' +
  'C 182 815 177 809 178 798 ' +
  'C 181 780 181 756 178 732 ' +
  'C 171 690 168 648 169 612 ' +
  'C 168 578 164 544 158 504 ' +
  'C 148 448 146 402 154 372 ' +
  'C 164 336 176 306 174 282 ' +
  'C 171 252 168 222 165 200 ' +
  // Slender left arm (viewer's left)
  'C 160 232 157 266 153 300 ' +
  'C 148 340 143 390 141 422 ' +
  'C 141 438 137 446 132 444 ' +
  'C 126 440 124 418 127 402 ' +
  'C 128 372 132 328 136 290 ' +
  'C 140 258 146 218 145 182 ' +
  'C 143 158 148 144 160 138 ' +
  'C 176 130 196 124 206 118 ' +
  'C 208 108 209 98 206 92 ' +
  'C 200 82 193 68 193 52 ' +
  'C 193 32 204 20 220 20 Z';

export const POSTERIOR_MALE_SILHOUETTE = ANTERIOR_MALE_SILHOUETTE;
export const POSTERIOR_FEMALE_SILHOUETTE = ANTERIOR_FEMALE_SILHOUETTE;
export const ANTERIOR_TORSO_SILHOUETTE = ANTERIOR_MALE_SILHOUETTE;
export const POSTERIOR_TORSO_SILHOUETTE = POSTERIOR_MALE_SILHOUETTE;

// ─────────────────────────────────────────────────────────────────────────────
// 2. ORGAN COLOR DEFINITIONS (High-Contrast Clinical Palette for White Plate)
// ─────────────────────────────────────────────────────────────────────────────

export interface OrganColorDefinition {
  fill: string;
  stroke: string;
  glow: string;
}

export const DEFAULT_ORGAN_COLORS: Record<string, OrganColorDefinition> = {
  brain: { fill: 'rgba(139, 92, 246, 0.30)', stroke: '#6D28D9', glow: '#7C3AED' },
  eyes: { fill: 'rgba(14, 165, 233, 0.34)', stroke: '#0369A1', glow: '#0284C7' },
  thyroid: { fill: 'rgba(219, 39, 119, 0.30)', stroke: '#BE185D', glow: '#DB2777' },
  lungs: { fill: 'rgba(14, 165, 233, 0.24)', stroke: '#0284C7', glow: '#0EA5E9' },
  heart: { fill: 'rgba(220, 38, 38, 0.38)', stroke: '#B91C1C', glow: '#DC2626' },
  liver: { fill: 'rgba(153, 27, 27, 0.34)', stroke: '#991B1B', glow: '#B91C1C' },
  gallbladder: { fill: 'rgba(5, 150, 105, 0.36)', stroke: '#047857', glow: '#059669' },
  stomach: { fill: 'rgba(225, 29, 72, 0.30)', stroke: '#BE123C', glow: '#E11D48' },
  spleen: { fill: 'rgba(124, 58, 237, 0.30)', stroke: '#6D28D9', glow: '#7C3AED' },
  pancreas: { fill: 'rgba(217, 119, 6, 0.34)', stroke: '#B45309', glow: '#D97706' },
  small_intestine: { fill: 'rgba(234, 88, 12, 0.28)', stroke: '#C2410C', glow: '#EA580C' },
  large_intestine: { fill: 'rgba(180, 83, 9, 0.28)', stroke: '#92400E', glow: '#B45309' },
  kidneys: { fill: 'rgba(217, 119, 6, 0.38)', stroke: '#92400E', glow: '#D97706' },
  bladder: { fill: 'rgba(8, 145, 178, 0.32)', stroke: '#0E7490', glow: '#0891B2' },
  uterus: { fill: 'rgba(219, 39, 119, 0.34)', stroke: '#9D174D', glow: '#DB2777' },
  ovaries: { fill: 'rgba(190, 24, 93, 0.34)', stroke: '#831843', glow: '#BE185D' },
  spine: { fill: 'rgba(15, 23, 42, 0.24)', stroke: '#0F172A', glow: '#334155' },
  knees: { fill: 'rgba(5, 150, 105, 0.30)', stroke: '#047857', glow: '#059669' },
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. ANATOMICAL SKELETAL & SURFACE PATH GUIDES (Centerline X=220)
// ─────────────────────────────────────────────────────────────────────────────

export interface AnatomicalPathGuide {
  path: string;
  stroke: string;
  width: number;
  opacity: number;
  strokeDasharray?: string;
}

export const ANTERIOR_SURFACE_CONTOURS: AnatomicalPathGuide[] = [
  // Suprasternal notch & neck sternocleidomastoid guides
  { path: 'M 213 118 Q 220 123 227 118', stroke: '#475569', width: 1.4, opacity: 0.55 },
  // Male Pectoralis Major contours
  { path: 'M 176 168 C 192 190 208 192 217 188', stroke: '#475569', width: 1.3, opacity: 0.35 },
  { path: 'M 264 168 C 248 190 232 192 223 188', stroke: '#475569', width: 1.3, opacity: 0.35 },
  // Linea Alba (midline abdominal guide)
  { path: 'M 220 206 L 220 398', stroke: '#64748B', width: 1.0, opacity: 0.28, strokeDasharray: '4 3' },
  // Umbilicus (navel landmark)
  { path: 'M 217.5 316 A 2.5 2.5 0 1 0 222.5 316 A 2.5 2.5 0 1 0 217.5 316', stroke: '#475569', width: 1.3, opacity: 0.55 },
  // Inguinal crease lines
  { path: 'M 220 422 C 236 410 256 394 274 378', stroke: '#64748B', width: 1.1, opacity: 0.3 },
  { path: 'M 220 422 C 204 410 184 394 166 378', stroke: '#64748B', width: 1.1, opacity: 0.3 },
  // Patella kneecap landmarks
  { path: 'M 173 610 A 9 9 0 1 0 191 610 A 9 9 0 1 0 173 610', stroke: '#475569', width: 1.1, opacity: 0.4 },
  { path: 'M 249 610 A 9 9 0 1 0 267 610 A 9 9 0 1 0 249 610', stroke: '#475569', width: 1.1, opacity: 0.4 },
];

export const FEMALE_SURFACE_CONTOURS: AnatomicalPathGuide[] = [
  // Suprasternal notch
  { path: 'M 214 118 Q 220 122 226 118', stroke: '#64748B', width: 1.3, opacity: 0.5 },
  // Feminine bust & thoracic contour
  { path: 'M 174 166 C 166 188 172 212 194 214 C 208 216 215 202 217 186', stroke: '#9D174D', width: 1.25, opacity: 0.38 },
  { path: 'M 266 166 C 274 188 268 212 246 214 C 232 216 225 202 223 186', stroke: '#9D174D', width: 1.25, opacity: 0.38 },
  // Hourglass waist contour hints
  { path: 'M 177 272 Q 182 296 172 320', stroke: '#9D174D', width: 1.0, opacity: 0.25 },
  { path: 'M 263 272 Q 258 296 268 320', stroke: '#9D174D', width: 1.0, opacity: 0.25 },
  // Linea Alba & Umbilicus
  { path: 'M 220 208 L 220 388', stroke: '#64748B', width: 1.0, opacity: 0.25, strokeDasharray: '4 3' },
  { path: 'M 218 316 A 2 2 0 1 0 222 316 A 2 2 0 1 0 218 316', stroke: '#475569', width: 1.2, opacity: 0.5 },
  // Inguinal lines
  { path: 'M 220 420 C 238 408 260 394 282 376', stroke: '#64748B', width: 1.0, opacity: 0.28 },
  { path: 'M 220 420 C 202 408 180 394 158 376', stroke: '#64748B', width: 1.0, opacity: 0.28 },
  // Patella kneecap landmarks
  { path: 'M 174 610 A 8.5 8.5 0 1 0 191 610 A 8.5 8.5 0 1 0 174 610', stroke: '#475569', width: 1.1, opacity: 0.4 },
  { path: 'M 249 610 A 8.5 8.5 0 1 0 266 610 A 8.5 8.5 0 1 0 249 610', stroke: '#475569', width: 1.1, opacity: 0.4 },
];

export const ANTERIOR_SKELETON_PATHS: AnatomicalPathGuide[] = [
  // Bilateral Clavicles
  { path: 'M 220 122 C 202 121 178 125 154 134', stroke: '#64748B', width: 1.7, opacity: 0.55 },
  { path: 'M 220 122 C 238 121 262 125 286 134', stroke: '#64748B', width: 1.7, opacity: 0.55 },
  // Sternum Manubrium & Xiphoid
  { path: 'M 220 124 L 220 210', stroke: '#475569', width: 2.2, opacity: 0.5 },
  // Ribcage arches
  { path: 'M 220 142 C 196 144 174 154 166 170', stroke: '#94A3B8', width: 1.1, opacity: 0.45 },
  { path: 'M 220 142 C 244 144 266 154 274 170', stroke: '#94A3B8', width: 1.1, opacity: 0.45 },
  { path: 'M 220 162 C 194 166 170 180 164 198', stroke: '#94A3B8', width: 1.1, opacity: 0.45 },
  { path: 'M 220 162 C 246 166 270 180 276 198', stroke: '#94A3B8', width: 1.1, opacity: 0.45 },
  { path: 'M 220 184 C 194 190 172 204 166 226', stroke: '#94A3B8', width: 1.1, opacity: 0.45 },
  { path: 'M 220 184 C 246 190 268 204 274 226', stroke: '#94A3B8', width: 1.1, opacity: 0.45 },
  // Iliac Crest Pelvic Wings
  { path: 'M 170 364 C 180 390 198 412 216 420', stroke: '#94A3B8', width: 1.3, opacity: 0.4 },
  { path: 'M 270 364 C 260 390 242 412 224 420', stroke: '#94A3B8', width: 1.3, opacity: 0.4 },
];

export const POSTERIOR_SKELETON_PATHS: AnatomicalPathGuide[] = [
  // Occipital Cranial Base & Neck Trapezius Ridge
  { path: 'M 200 84 Q 220 92 240 84', stroke: '#64748B', width: 1.4, opacity: 0.5 },
  // Midline Spine Axis
  { path: 'M 220 106 L 220 418', stroke: '#0F172A', width: 2.4, opacity: 0.45 },
  // Posterior Scapulae (Shoulder blades)
  { path: 'M 176 144 L 162 184 L 186 218 L 194 172 Z', stroke: '#64748B', width: 1.3, opacity: 0.48 },
  { path: 'M 264 144 L 278 184 L 254 218 L 246 172 Z', stroke: '#64748B', width: 1.3, opacity: 0.48 },
  // Posterior Rib Contours
  { path: 'M 220 164 C 192 168 172 182 166 202', stroke: '#94A3B8', width: 1.0, opacity: 0.35 },
  { path: 'M 220 164 C 248 168 268 182 274 202', stroke: '#94A3B8', width: 1.0, opacity: 0.35 },
  { path: 'M 220 202 C 194 208 174 222 168 242', stroke: '#94A3B8', width: 1.0, opacity: 0.35 },
  { path: 'M 220 202 C 246 208 266 222 272 242', stroke: '#94A3B8', width: 1.0, opacity: 0.35 },
  // Sacral Triangle & Gluteal Fold Guides (visually confirms Posterior Back View)
  { path: 'M 206 372 L 234 372 L 220 416 Z', stroke: '#64748B', width: 1.4, opacity: 0.5 },
  { path: 'M 170 432 Q 194 452 218 434', stroke: '#64748B', width: 1.2, opacity: 0.35 },
  { path: 'M 270 432 Q 246 452 222 434', stroke: '#64748B', width: 1.2, opacity: 0.35 },
];

// ─────────────────────────────────────────────────────────────────────────────
// 4. ANATOMICAL ORGANS (CALIBRATED COORDINATES INSIDE BOTH MALE & FEMALE SILHOUETTES)
// ─────────────────────────────────────────────────────────────────────────────

export const ANTERIOR_ORGANS: Organ2DMetadata[] = [
  {
    id: 'brain',
    nameEn: 'Brain & Cranium',
    nameHi: 'मस्तिष्क (सिर)',
    system: 'Nervous System',
    viewSide: 'both',
    zoneId: 'head_neck',
    center: { x: 220, y: 52 },
    leaderLine: { start: { x: 245, y: 44 }, end: { x: 332, y: 38 }, labelAnchor: 'start' },
    svgPath:
      'M 220 24 ' +
      'C 236 24 246 34 247 48 ' +
      'C 248 62 241 72 232 78 ' +
      'C 228 82 225 86 223 92 ' +
      'L 217 92 ' +
      'C 215 86 212 82 208 78 ' +
      'C 199 72 192 62 193 48 ' +
      'C 194 34 204 24 220 24 Z',
    subPaths: [
      { path: 'M 220 27 Q 221 52 220 78', stroke: '#475569', width: 1.0, opacity: 0.55 },
      { path: 'M 203 44 Q 220 50 237 44', stroke: '#475569', width: 0.9, opacity: 0.45 },
    ],
    ariaDescription: 'Cranium and cerebral hemispheres located in cephalic region.',
  },
  {
    id: 'eyes',
    nameEn: 'Eyes & Vision',
    nameHi: 'आँखें और दृष्टि',
    system: 'Nervous System',
    viewSide: 'front',
    zoneId: 'head_neck',
    center: { x: 220, y: 58 },
    leaderLine: { start: { x: 202, y: 58 }, end: { x: 108, y: 56 }, labelAnchor: 'end' },
    svgPath:
      'M 200 58 A 5.5 5.5 0 1 0 211 58 A 5.5 5.5 0 1 0 200 58 Z ' +
      'M 229 58 A 5.5 5.5 0 1 0 240 58 A 5.5 5.5 0 1 0 229 58 Z',
    ariaDescription: 'Bilateral orbits and retinal optic structures.',
  },
  {
    id: 'thyroid',
    nameEn: 'Thyroid & Throat',
    nameHi: 'थायराइड / गला',
    system: 'Endocrine System',
    viewSide: 'front',
    zoneId: 'head_neck',
    center: { x: 220, y: 112 },
    leaderLine: { start: { x: 204, y: 112 }, end: { x: 108, y: 108 }, labelAnchor: 'end' },
    svgPath:
      'M 211 106 C 207 102 202 104 200 110 C 199 117 204 122 209 121 C 214 120 217 116 220 114 ' +
      'C 223 116 226 120 231 121 C 236 122 241 117 240 110 C 238 104 233 102 229 106 ' +
      'C 226 109 223 110 220 109 C 217 110 214 109 211 106 Z',
    ariaDescription: 'Butterfly-shaped endocrine gland anterior to trachea in lower neck.',
  },
  {
    id: 'lungs',
    nameEn: 'Lungs & Airways',
    nameHi: 'फेफड़े (श्वसन)',
    system: 'Respiratory System',
    viewSide: 'both',
    zoneId: 'chest_heart',
    center: { x: 220, y: 184 },
    leaderLine: { start: { x: 266, y: 168 }, end: { x: 332, y: 152 }, labelAnchor: 'start' },
    svgPath:
      'M 211 140 C 198 140 182 150 174 172 C 167 195 168 218 180 229 C 192 234 206 230 212 220 ' +
      'C 214 204 212 174 211 140 Z ' +
      'M 229 140 C 242 140 258 150 266 172 C 273 195 272 218 260 229 C 248 234 238 230 233 220 ' +
      'C 226 202 225 182 229 164 C 231 153 229 145 229 140 Z',
    subPaths: [
      { path: 'M 220 120 L 220 156 M 220 156 L 204 170 M 220 156 L 236 170', stroke: '#0284C7', width: 1.6, opacity: 0.7 },
    ],
    ariaDescription: 'Bilateral thoracic lungs and pulmonary parenchyma.',
  },
  {
    id: 'heart',
    nameEn: 'Heart & Chest',
    nameHi: 'हृदय (छाती)',
    system: 'Cardiovascular System',
    viewSide: 'front',
    zoneId: 'chest_heart',
    center: { x: 232, y: 198 },
    leaderLine: { start: { x: 244, y: 198 }, end: { x: 332, y: 208 }, labelAnchor: 'start' },
    svgPath:
      'M 226 170 ' +
      'C 216 170 211 178 213 188 ' +
      'C 215 203 223 216 236 228 ' +
      'C 242 219 251 204 252 192 ' +
      'C 254 180 248 170 237 170 ' +
      'C 231 170 228 174 226 178 Z',
    subPaths: [
      { path: 'M 226 170 C 226 161 232 154 239 154 C 245 154 248 160 246 167', stroke: '#B91C1C', width: 2.0, opacity: 0.85 },
      { path: 'M 228 186 Q 234 200 237 220', stroke: '#FEE2E2', width: 1.2, opacity: 0.9 },
    ],
    ariaDescription: 'Muscular pump with aortic arch and coronary vessels in left hemithorax.',
  },
  {
    id: 'liver',
    nameEn: 'Liver (Upper Right)',
    nameHi: 'यकृत / लिवर',
    system: 'Hepatobiliary System',
    viewSide: 'front',
    zoneId: 'upper_abdomen',
    center: { x: 196, y: 254 },
    leaderLine: { start: { x: 174, y: 252 }, end: { x: 108, y: 246 }, labelAnchor: 'end' },
    svgPath:
      'M 176 238 ' +
      'C 190 234 208 238 221 246 ' +
      'L 221 267 ' +
      'C 209 273 188 274 174 264 ' +
      'C 168 256 170 243 176 238 Z',
    ariaDescription: 'Large metabolic wedge in right upper abdominal quadrant under diaphragm.',
  },
  {
    id: 'stomach',
    nameEn: 'Stomach (Upper Abdomen)',
    nameHi: 'आमाशय / पेट',
    system: 'Digestive System',
    viewSide: 'front',
    zoneId: 'upper_abdomen',
    center: { x: 245, y: 262 },
    leaderLine: { start: { x: 262, y: 262 }, end: { x: 332, y: 268 }, labelAnchor: 'start' },
    svgPath:
      'M 227 246 ' +
      'C 239 242 256 246 260 256 ' +
      'C 264 268 259 283 245 287 ' +
      'C 233 289 223 279 225 267 ' +
      'C 227 258 224 250 227 246 Z',
    ariaDescription: 'J-shaped digestive organ in left epigastrium.',
  },
  {
    id: 'kidneys',
    nameEn: 'Kidneys (Flank)',
    nameHi: 'गुर्दे / किडनी',
    system: 'Urinary System',
    viewSide: 'both',
    zoneId: 'lower_abdomen',
    center: { x: 220, y: 292 },
    leaderLine: { start: { x: 181, y: 292 }, end: { x: 108, y: 304 }, labelAnchor: 'end' },
    svgPath:
      'M 183 281 C 177 281 175 289 177 297 C 179 305 187 307 191 301 C 193 295 189 281 183 281 Z ' +
      'M 257 281 C 263 281 265 289 263 297 C 261 305 253 307 249 301 C 247 295 251 281 257 281 Z',
    ariaDescription: 'Bilateral bean-shaped retroperitoneal organs filtering blood into urine.',
  },
  {
    id: 'small_intestine',
    nameEn: 'Intestines & Abdomen',
    nameHi: 'आंतें / निचला पेट',
    system: 'Digestive System',
    viewSide: 'front',
    zoneId: 'lower_abdomen',
    center: { x: 220, y: 340 },
    leaderLine: { start: { x: 246, y: 338 }, end: { x: 332, y: 338 }, labelAnchor: 'start' },
    svgPath:
      'M 193 314 C 193 306 247 306 247 314 L 249 362 C 249 368 191 368 191 362 Z',
    subPaths: [
      {
        path: 'M 203 324 C 212 319 228 319 237 324 C 240 333 200 336 203 345 C 211 354 229 354 237 346',
        stroke: '#9A3412',
        width: 1.5,
        opacity: 0.75,
      },
    ],
    ariaDescription: 'Convoluted enteric coils and colon framing lower central abdomen.',
  },
  {
    id: 'uterus',
    nameEn: 'Uterus (Pelvic)',
    nameHi: 'गर्भाशय (यूटेरस)',
    system: 'Reproductive System',
    viewSide: 'front',
    zoneId: 'lower_abdomen',
    center: { x: 220, y: 386 },
    leaderLine: { start: { x: 233, y: 384 }, end: { x: 332, y: 388 }, labelAnchor: 'start' },
    svgPath:
      'M 208 375 C 214 371 226 371 232 375 C 235 381 231 391 226 398 L 224 405 L 216 405 L 214 398 C 209 391 205 381 208 375 Z',
    subPaths: [
      { path: 'M 208 377 C 199 375 193 378 190 383', stroke: '#9D174D', width: 1.6, opacity: 0.85 },
      { path: 'M 232 377 C 241 375 247 378 250 383', stroke: '#9D174D', width: 1.6, opacity: 0.85 },
    ],
    ariaDescription: 'Pear-shaped muscular pelvic organ and fallopian tubes in female anatomy.',
  },
  {
    id: 'ovaries',
    nameEn: 'Ovaries (Bilateral)',
    nameHi: 'अंडाशय (ओवरीज़)',
    system: 'Reproductive System',
    viewSide: 'front',
    zoneId: 'lower_abdomen',
    center: { x: 220, y: 386 },
    leaderLine: { start: { x: 188, y: 386 }, end: { x: 108, y: 382 }, labelAnchor: 'end' },
    svgPath:
      'M 184 386 A 5.5 4 0 1 0 195 386 A 5.5 4 0 1 0 184 386 Z ' +
      'M 245 386 A 5.5 4 0 1 0 256 386 A 5.5 4 0 1 0 245 386 Z',
    ariaDescription: 'Bilateral pelvic ovaries in female anatomy.',
  },
  {
    id: 'bladder',
    nameEn: 'Urinary Bladder',
    nameHi: 'मूत्राशय',
    system: 'Urinary System',
    viewSide: 'front',
    zoneId: 'lower_abdomen',
    center: { x: 220, y: 418 },
    leaderLine: { start: { x: 208, y: 418 }, end: { x: 108, y: 426 }, labelAnchor: 'end' },
    svgPath:
      'M 211 409 C 215 405 225 405 229 409 C 234 415 232 425 226 429 C 222 431 218 431 214 429 C 208 425 206 415 211 409 Z',
    ariaDescription: 'Smooth muscle reservoir in pelvic floor storing urine.',
  },
  {
    id: 'knees',
    nameEn: 'Knees & Joints',
    nameHi: 'घुटने और जोड़',
    system: 'Musculoskeletal System',
    viewSide: 'both',
    zoneId: 'lower_abdomen',
    center: { x: 220, y: 610 },
    leaderLine: { start: { x: 266, y: 610 }, end: { x: 332, y: 610 }, labelAnchor: 'start' },
    svgPath:
      'M 172 610 A 10 10 0 1 0 192 610 A 10 10 0 1 0 172 610 Z ' +
      'M 248 610 A 10 10 0 1 0 268 610 A 10 10 0 1 0 248 610 Z',
    ariaDescription: 'Bilateral knee joints, patellae, and synovial weight-bearing structures.',
  },
];

export const POSTERIOR_ORGANS: Organ2DMetadata[] = [
  {
    id: 'brain',
    nameEn: 'Brain (Occipital)',
    nameHi: 'मस्तिष्क (पश्च भाग)',
    system: 'Nervous System',
    viewSide: 'back',
    zoneId: 'head_neck',
    center: { x: 220, y: 52 },
    leaderLine: { start: { x: 245, y: 44 }, end: { x: 332, y: 38 }, labelAnchor: 'start' },
    svgPath:
      'M 220 24 C 236 24 246 34 247 48 C 248 62 241 72 232 78 L 208 78 C 199 72 192 62 193 48 C 194 34 204 24 220 24 Z',
    ariaDescription: 'Occipital lobes and cerebellum at posterior skull base.',
  },
  {
    id: 'spine',
    nameEn: 'Spine & Back',
    nameHi: 'रीढ़ की हड्डी (पीठ)',
    system: 'Musculoskeletal System',
    viewSide: 'back',
    zoneId: 'back_spine',
    center: { x: 220, y: 260 },
    leaderLine: { start: { x: 225, y: 248 }, end: { x: 332, y: 248 }, labelAnchor: 'start' },
    svgPath: 'M 215 108 L 225 108 L 225 416 L 215 416 Z',
    subPaths: [
      { path: 'M 212 136 L 228 136', stroke: '#0F172A', width: 1.5, opacity: 0.75 },
      { path: 'M 212 174 L 228 174', stroke: '#0F172A', width: 1.5, opacity: 0.75 },
      { path: 'M 212 212 L 228 212', stroke: '#0F172A', width: 1.5, opacity: 0.75 },
      { path: 'M 212 250 L 228 250', stroke: '#0F172A', width: 1.5, opacity: 0.75 },
      { path: 'M 212 288 L 228 288', stroke: '#0F172A', width: 1.5, opacity: 0.75 },
      { path: 'M 212 326 L 228 326', stroke: '#0F172A', width: 1.5, opacity: 0.75 },
      { path: 'M 212 364 L 228 364', stroke: '#0F172A', width: 1.5, opacity: 0.75 },
      { path: 'M 212 400 L 228 400', stroke: '#0F172A', width: 1.5, opacity: 0.75 },
    ],
    ariaDescription: 'Cervical, thoracic, lumbar spine and spinal cord axis.',
  },
  {
    id: 'kidneys',
    nameEn: 'Kidneys (Lower Back)',
    nameHi: 'गुर्दे (कमर का हिस्सा)',
    system: 'Urinary System',
    viewSide: 'back',
    zoneId: 'back_spine',
    center: { x: 220, y: 292 },
    leaderLine: { start: { x: 181, y: 292 }, end: { x: 108, y: 304 }, labelAnchor: 'end' },
    svgPath:
      'M 183 281 C 177 281 175 289 177 297 C 179 305 187 307 191 301 C 193 295 189 281 183 281 Z ' +
      'M 257 281 C 263 281 265 289 263 297 C 261 305 253 307 249 301 C 247 295 251 281 257 281 Z',
    ariaDescription: 'Posterior renal flank beds.',
  },
  {
    id: 'knees',
    nameEn: 'Back of Knees',
    nameHi: 'घुटने का पिछला भाग',
    system: 'Musculoskeletal System',
    viewSide: 'back',
    zoneId: 'lower_abdomen',
    center: { x: 220, y: 610 },
    leaderLine: { start: { x: 266, y: 610 }, end: { x: 332, y: 610 }, labelAnchor: 'start' },
    svgPath:
      'M 172 610 A 10 10 0 1 0 192 610 A 10 10 0 1 0 172 610 Z ' +
      'M 248 610 A 10 10 0 1 0 268 610 A 10 10 0 1 0 248 610 Z',
    ariaDescription: 'Posterior popliteal knee joints.',
  },
];
