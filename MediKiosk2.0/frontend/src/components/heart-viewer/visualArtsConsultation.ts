/**
 * visualArtsConsultation.ts
 *
 * Evidence-Based Visual Arts & Graphic Medicine in Doctor-Patient Communication.
 *
 * Grounded in:
 * 1. Graphic Medicine Framework (Dr. Ian Williams, MK Czerwiec) - Using sequential art
 *    and visual metaphors to humanize clinical pathophysiology.
 * 2. Visual Thinking Strategies (VTS) in Medical Humanities (Harvard, Boston Univ VITAL) -
 *    Using structured visual observation to improve clinical empathy and reduce diagnostic tunnel vision.
 * 3. Dual-Coding Theory (Allan Paivio) & Mayo Clinic Shared Decision-Making (SDM) Aids -
 *    Pairing plain-language narrative with visual anchors to counter the 40-80% post-consultation recall deficit.
 * 4. Boundary Object Theory - Positioning interactive 3D and graphic visuals as collaborative
 *    artifacts that doctor and patient inspect together, leveling clinical power imbalances.
 */

export interface GraphicMedicineMetaphor {
  id: string;
  title: string;
  subtitle: string;
  visualConcept: string;
  everydayAnalogy: string;
  patientExplanation: string;
  dialoguePrompt: string;
  clinicalRelevance: string;
  iconName: 'waves' | 'heart' | 'zap' | 'activity' | 'compass';
}

export interface VtsConsultationStep {
  stepNumber: string;
  title: string;
  objective: string;
  doctorPrompt: string;
  patientObservation: string;
}

/**
 * Core Graphic Medicine Metaphors for Cardiovascular Health
 */
export const GRAPHIC_MEDICINE_METAPHORS: Record<string, GraphicMedicineMetaphor> = {
  coronaryRiver: {
    id: 'coronaryRiver',
    title: 'The Coronary Riverway & Irrigation Canal',
    subtitle: 'Coronary Circulation · LAD, LCX, RCA',
    visualConcept:
      'A network of crystal-clear mountain streams distributing oxygen-rich irrigation across the fertile hills of the heart muscle.',
    everydayAnalogy:
      'Like a garden hose or water pipe network supplying a neighborhood. When sediment (cholesterol plaque) accumulates, the water pressure drops downstream, causing grass to wilt (ischemic chest tightness or angina).',
    patientExplanation:
      'Your heart muscle works 24/7 and needs its own constant fresh blood supply. These three surface arteries (LAD, LCX, RCA) are your heart’s personal watering system. Keeping them open keeps every muscle fiber strong and pain-free.',
    dialoguePrompt:
      'Looking at these red vessels curving over the heart: when you feel tightness walking up a hill or climbing stairs, this is the area asking for a smoother water flow.',
    clinicalRelevance:
      'Translates coronary atherosclerosis, luminal stenosis, and myocardial ischemia into relatable fluid dynamics.',
    iconName: 'waves',
  },
  electricalSymphony: {
    id: 'electricalSymphony',
    title: 'The Conductor & The Symphony',
    subtitle: 'Cardiac Conduction · SA Node, AV Node & Lead II ECG',
    visualConcept:
      'A master orchestral conductor tapping an invisible baton at 72 beats per minute, sending harmonious electrical ripples through every musician.',
    everydayAnalogy:
      'Like an automated spark plug in an engine or a musical conductor. The top chambers (atria) play their gentle prelude first, followed instantly by the deep, powerful bass note of the ventricles.',
    patientExplanation:
      'Your heart has its own internal electrical wiring. The live wave you see scrolling across the monitor (the ECG) is the electrical spark travelling down the muscle just a fraction of a second before the muscle squeezes.',
    dialoguePrompt:
      'Notice how the pulse line spikes just as the lower chambers twist and squeeze. If you ever feel fluttering or skipping, we look at where this electrical spark is pausing.',
    clinicalRelevance:
      'Connects P-wave (atrial depolarization), QRS complex (ventricular depolarization), and T-wave (repolarization) to real-time contraction.',
    iconName: 'zap',
  },
  doublePumpEngine: {
    id: 'doublePumpEngine',
    title: 'The Two-Room Living Engine',
    subtitle: 'Systemic vs. Pulmonary Circulation',
    visualConcept:
      'A continuous infinity loop (Figure 8) of life: a blue chamber collecting used energy, sending it to the lungs for a fresh breath of mountain air, and a crimson chamber powering the body.',
    everydayAnalogy:
      'Like an efficient transit hub with two wings. The right side is the "Refill Terminal" (taking tired blue passengers to the lung park), and the left side is the "Express Terminal" (dispatching energetic red passengers to your brain and toes).',
    patientExplanation:
      'Your heart is actually two coordinated pumps working side-by-side. The blue vessels collect blood that has delivered its oxygen to your body; the red vessels send newly oxygenated blood back out to power your daily life.',
    dialoguePrompt:
      'When you take a deep, slow breath, watch how the blue blood refreshes into crimson. Notice how effortless healthy blood flow can feel when both rooms are in sync.',
    clinicalRelevance:
      'Bridges venous return, pulmonary gas exchange, and systemic left ventricular ejection fraction into one intuitive visual picture.',
    iconName: 'heart',
  },
};

/**
 * Visual Thinking Strategies (VTS) 3-Step Collaborative Consultation Guide
 * Designed for doctor and patient to inspect the 3D heart side-by-side.
 */
export const VTS_CONSULTATION_STEPS: VtsConsultationStep[] = [
  {
    stepNumber: '01',
    title: 'Joint Observation (Visual Triangulation)',
    objective:
      'Eliminate the clinician-patient hierarchy by looking at the 3D heart together on the same screen.',
    doctorPrompt:
      '"Let’s look at this 3D model together. What is the first thing that catches your eye about how the heart is beating?"',
    patientObservation:
      'Patient identifies the rhythm, the difference between red (oxygenated) and blue (deoxygenated) streams, or the outer vessel network.',
  },
  {
    stepNumber: '02',
    title: 'Symptom & Feeling Localization',
    objective:
      'Anchor abstract internal sensations (chest pressure, fatigue, fluttering) to concrete anatomical structures.',
    doctorPrompt:
      '"When you experience discomfort, heaviness, or shortness of breath, which part of this flow feels most relevant to what you feel in your body?"',
    patientObservation:
      'Patient points to the coronary arteries (angina), the left ventricle (fatigue/breathlessness), or the electrical rhythm trace (palpitations).',
  },
  {
    stepNumber: '03',
    title: 'Shared Goal & Decision Alignment',
    objective:
      'Co-create the care plan (lifestyle, medications, ECG) aligned with what matters most to the patient.',
    doctorPrompt:
      '"Now that we see how keeping this pathway open protects your heart muscle, what everyday activities or goals matter most for you to do comfortably?"',
    patientObservation:
      'Patient articulates values (walking grandchildren to school, climbing stairs without chest pressure, sleeping soundly).',
  },
];

/**
 * Evidence-based questions patients often hesitate to ask, surfaced visually to empower dialogue.
 */
export const PATIENT_EMPOWERMENT_PROMPTS = [
  {
    category: 'Daily Living',
    question: 'How will keeping this blood vessel healthy change how easily I can walk or exercise?',
    clinicalRationale: 'Connects anatomical patency directly to functional mobility and independence.',
  },
  {
    category: 'Medications',
    question: 'What is this recommended pill actually doing inside these blood vessels?',
    clinicalRationale: 'Visualizing plaque stabilization or vessel relaxation dramatically increases adherence.',
  },
  {
    category: 'Warning Signs',
    question: 'What sensations tell me that this part of my heart needs immediate attention?',
    clinicalRationale: 'Establishes clear, non-panicked thresholds for emergency vs. routine follow-up.',
  },
  {
    category: 'Next Steps',
    question: 'What can we check together during my next visit to see if this flow has improved?',
    clinicalRationale: 'Reinforces longitudinal partnership between patient and clinical care team.',
  },
];
