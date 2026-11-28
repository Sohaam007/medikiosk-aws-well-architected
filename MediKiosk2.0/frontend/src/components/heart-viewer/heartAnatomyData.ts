import { createEcgState, sampleEcgAtTime } from '../../utils/ecgWaveform.ts';

export type ChamberType = 'chamber' | 'great-vessel' | 'coronary' | 'valve' | 'septum';
export type OxygenationStatus = 'oxygenated' | 'deoxygenated' | 'mixed';
export type CardiacRhythm =
  | 'normal'
  | 'bradycardia'
  | 'sinus_tachy'
  | 'vtach'
  | 'afib'
  | 'stemi';

export interface VisualArtMetaphor {
  metaphorTitle: string;
  everydayAnalogy: string;
  patientFeelingExplanation: string;
  sharedDecisionPrompt: string;
  doctorPatientQuestion: string;
}

export interface AnatomicalStructure {
  id: string;
  name: string;
  latinName: string;
  chamberType: ChamberType;
  normalPressureMmHg: string;
  oxygenSaturation: string;
  oxygenationStatus: OxygenationStatus;
  connectedValves: string[];
  clinicalNotes: string;
  pathophysiologyNotes: string;
  calloutAnchor: [number, number, number];
  explosionVector: [number, number, number];
  baseColorHex: string;
  visualMetaphor?: VisualArtMetaphor;
}

export type AnatomyDictionary = Record<string, AnatomicalStructure>;

export interface RhythmDefinition {
  id: CardiacRhythm;
  name: string;
  defaultBpm: number;
  description: string;
  hemodynamicEffect: string;
  ecgCharacteristics: {
    prInterval: string;
    qrsDuration: string;
    morphology: string;
  };
}

export const HEART_ANATOMY_DATA: AnatomyDictionary = {
  ra: {
    id: 'ra',
    name: 'Right Atrium',
    latinName: 'Atrium Dextrum',
    chamberType: 'chamber',
    normalPressureMmHg: '2 - 6 mmHg',
    oxygenSaturation: '70% - 75%',
    oxygenationStatus: 'deoxygenated',
    connectedValves: ['Tricuspid Valve', 'Eustachian Valve (vestigial)'],
    clinicalNotes:
      'Receives systemic deoxygenated venous return from the Superior Vena Cava (SVC), Inferior Vena Cava (IVC), and Coronary Sinus. Houses the Sinoatrial (SA) Node in the superior crista terminalis and the Atrioventricular (AV) Node in the triangle of Koch.',
    pathophysiologyNotes:
      'Atrial Septal Defect (ASD) causes left-to-right shunting, leading to right atrial volume overload. Chronic pulmonary hypertension and tricuspid regurgitation generate prominent systolic c-v waves and RA dilatation.',
    calloutAnchor: [0.95, 0.45, 0.35],
    explosionVector: [1.1, 0.25, 0.35],
    baseColorHex: '#3A5288',
    visualMetaphor: {
      metaphorTitle: 'The Welcome Lounge (Right Atrium)',
      everydayAnalogy:
        'Like a calm airport reception hall where tired, blue deoxygenated blood gathers smoothly from your whole body before heading to the lungs for a fresh refill.',
      patientFeelingExplanation:
        'When this chamber works smoothly, fluid moves effortlessly through your veins without pooling or causing swelling in your ankles or legs.',
      sharedDecisionPrompt:
        'How do your legs and ankles feel at the end of the day? Any noticeable heaviness or socks leaving tight ring marks?',
      doctorPatientQuestion:
        'Doctor, what are the best daily habits to keep fluid moving freely back to this welcome chamber?',
    },
  },
  rv: {
    id: 'rv',
    name: 'Right Ventricle',
    latinName: 'Ventriculus Dexter',
    chamberType: 'chamber',
    normalPressureMmHg: '15 - 25 / 0 - 8 mmHg',
    oxygenSaturation: '70% - 75%',
    oxygenationStatus: 'deoxygenated',
    connectedValves: ['Tricuspid Valve (inlet)', 'Pulmonary Valve (outlet)'],
    clinicalNotes:
      'Crescentic, thin-walled chamber (3-5 mm) wrapped anteriorly around the muscular left ventricle. Operates as a low-pressure, high-capacitance pump ejecting stroke volume into the pulmonary vascular bed via the infundibular outflow tract.',
    pathophysiologyNotes:
      'Vulnerable to acute pressure overload in massive pulmonary embolism (McConnell sign). Chronic strain causes cor pulmonale, right ventricular dilatation, and secondary tricuspid regurgitation.',
    calloutAnchor: [0.55, -0.48, 0.72],
    explosionVector: [0.85, -0.5, 0.85],
    baseColorHex: '#7A2E2C',
    visualMetaphor: {
      metaphorTitle: 'The Oxygen Shuttle Pump (Right Ventricle)',
      everydayAnalogy:
        'A steady, low-pressure pump designed solely to deliver blood next door to your lungs so every breath you take refills it with oxygen.',
      patientFeelingExplanation:
        'When you inhale deeply, this pump expands and pushes blood into the lung capillaries to absorb fresh air.',
      sharedDecisionPrompt:
        'Do you ever feel winded or out of breath when doing light housework or walking short distances?',
      doctorPatientQuestion:
        'How does my lung health directly affect how hard this right pump has to work?',
    },
  },
  la: {
    id: 'la',
    name: 'Left Atrium',
    latinName: 'Atrium Sinistrum',
    chamberType: 'chamber',
    normalPressureMmHg: '4 - 12 mmHg',
    oxygenSaturation: '95% - 99%',
    oxygenationStatus: 'oxygenated',
    connectedValves: ['Mitral (Bicuspid) Valve'],
    clinicalNotes:
      'Smooth-walled posterior chamber receiving oxygenated pulmonary venous return via 4 pulmonary veins. The Left Atrial Appendage (LAA) features trabeculated pectinate muscle and is the primary anatomical origin of cardiac thromboembolism.',
    pathophysiologyNotes:
      'Elevated left ventricular end-diastolic pressure or mitral stenosis causes progressive left atrial enlargement. This substrate triggers atrial fibrillation, pulmonary venous congestion, and cardiogenic pulmonary edema.',
    calloutAnchor: [-0.82, 0.55, -0.58],
    explosionVector: [-1.05, 0.35, -0.85],
    baseColorHex: '#8C3230',
    visualMetaphor: {
      metaphorTitle: 'The Energy Staging Room (Left Atrium)',
      everydayAnalogy:
        'A staging room receiving bright crimson, fully oxygenated blood fresh from your lungs, preparing to power your body with energy.',
      patientFeelingExplanation:
        'The natural electrical rhythm wave starts right next to this chamber. Smooth rhythm keeps blood moving briskly without stagnation.',
      sharedDecisionPrompt:
        'Have you noticed any racing heartbeat, skipping, or fluttering sensations while resting?',
      doctorPatientQuestion:
        'If my heart rhythm ever feels irregular, what is happening in this upper staging room?',
    },
  },
  lv: {
    id: 'lv',
    name: 'Left Ventricle',
    latinName: 'Ventriculus Sinister',
    chamberType: 'chamber',
    normalPressureMmHg: '100 - 140 / 3 - 12 mmHg',
    oxygenSaturation: '95% - 99%',
    oxygenationStatus: 'oxygenated',
    connectedValves: ['Mitral Valve (inlet)', 'Aortic Valve (outlet)'],
    clinicalNotes:
      'Thick muscular conical pump (8-12 mm wall thickness) forming the true cardiac apex tilted ~45° leftward and downward. Composed of counter-directional helical myofiber sheets generating systolic twist/wringing deformation for systemic perfusion.',
    pathophysiologyNotes:
      'Primary target of ischemic injury in coronary artery disease. Pressure overload (hypertension, aortic stenosis) induces concentric hypertrophy; volume overload or myocardial infarction causes eccentric remodeling and HFrEF.',
    calloutAnchor: [-0.68, -1.05, 0.52],
    explosionVector: [-0.95, -1.05, 0.75],
    baseColorHex: '#84312E',
    visualMetaphor: {
      metaphorTitle: 'The Master Powerhouse Engine (Left Ventricle)',
      everydayAnalogy:
        'The strongest muscle engine in your body. Its walls wring and twist like a spiral towel to pump life to your brain, organs, and toes.',
      patientFeelingExplanation:
        'This muscle provides the physical stamina you rely on for walking, climbing stairs, and enjoying energetic, active days.',
      sharedDecisionPrompt:
        'What daily activities are most important for you to do with good stamina and zero chest pressure?',
      doctorPatientQuestion:
        'How does keeping my blood pressure in a healthy range protect this main pumping muscle over time?',
    },
  },
  aorta: {
    id: 'aorta',
    name: 'Ascending Aorta & Arch',
    latinName: 'Arcus Aortae & Aorta Ascendens',
    chamberType: 'great-vessel',
    normalPressureMmHg: '100 - 140 / 60 - 90 mmHg',
    oxygenSaturation: '95% - 99%',
    oxygenationStatus: 'oxygenated',
    connectedValves: ['Aortic Semilunar Valve'],
    clinicalNotes:
      'High-pressure systemic elastic trunk arising from the aortic root. Curves superiorly and dorsally over the pulmonary artery, giving rise to the Brachiocephalic, Left Common Carotid, and Left Subclavian arteries before transitioning into the descending thoracic aorta.',
    pathophysiologyNotes:
      'High wall shear stress makes it susceptible to Stanford Type A aortic dissection (surgical emergency), cystic medial necrosis, atherosclerotic aneurysm, and post-stenotic dilation in bicuspid aortic valve.',
    calloutAnchor: [0.06, 1.55, -0.05],
    explosionVector: [0.05, 1.35, -0.25],
    baseColorHex: '#A32E2E',
    visualMetaphor: {
      metaphorTitle: 'The Grand Highway (Aorta & Arch)',
      everydayAnalogy:
        'The mighty trunk of a giant oak tree, branching out high-pressure nourishing blood to your brain, arms, and whole body.',
      patientFeelingExplanation:
        'Every single pulse you can feel at your wrist or neck is the gentle shockwave travelling through this elastic highway.',
      sharedDecisionPrompt:
        'Do you know your typical blood pressure numbers? Keeping them balanced keeps this highway flexible and elastic.',
      doctorPatientQuestion:
        'What can I do to keep the walls of this main highway soft and pliable as I age?',
    },
  },
  'pulmonary-artery': {
    id: 'pulmonary-artery',
    name: 'Pulmonary Artery Trunk',
    latinName: 'Truncus Pulmonalis',
    chamberType: 'great-vessel',
    normalPressureMmHg: '15 - 25 / 8 - 15 mmHg',
    oxygenSaturation: '70% - 75%',
    oxygenationStatus: 'deoxygenated',
    connectedValves: ['Pulmonary Semilunar Valve'],
    clinicalNotes:
      'Arises anteriorly from the right ventricular outflow tract (conus arteriosus), passes upward and backward beneath the aortic arch, and bifurcates into the Left and Right Pulmonary Arteries supplying alveolar capillary networks.',
    pathophysiologyNotes:
      'Vulnerable to acute occlusion from deep venous thrombi (saddle pulmonary embolism). Chronic thromboembolic pulmonary hypertension (CTEPH) or idiopathic PAH causes extreme lumen pressure (>25 mmHg mean) and RV failure.',
    calloutAnchor: [-0.36, 1.05, 0.46],
    explosionVector: [-0.42, 0.95, 0.78],
    baseColorHex: '#3D548C',
    visualMetaphor: {
      metaphorTitle: 'The Mountain Lung Bridge (Pulmonary Trunk)',
      everydayAnalogy:
        'A wide suspension bridge that forks left and right to guide blue blood gently into both lungs for an oxygen recharge.',
      patientFeelingExplanation:
        'This bridge needs low resistance so your heart does not have to strain while you breathe.',
      sharedDecisionPrompt:
        'Does your breathing stay steady when walking briskly in cool air or climbing a flight of stairs?',
      doctorPatientQuestion:
        'How does aerobic walking help keep this bridge relaxed and open?',
    },
  },
  svc: {
    id: 'svc',
    name: 'Superior Vena Cava',
    latinName: 'Vena Cava Superior',
    chamberType: 'great-vessel',
    normalPressureMmHg: '2 - 6 mmHg',
    oxygenSaturation: '70% - 75%',
    oxygenationStatus: 'deoxygenated',
    connectedValves: ['None (valveless venous return)'],
    clinicalNotes:
      'Large, thin-walled vertical conduit formed by the junction of right and left brachiocephalic veins. Transports systemic deoxygenated blood from the head, neck, upper extremities, and upper thorax into the posterosuperior aspect of the right atrium.',
    pathophysiologyNotes:
      'Superior Vena Cava Syndrome results from extrinsic compression (mediastinal tumors, bronchogenic carcinoma) or central line thrombosis, causing facial plethora, neck vein distension, and upper extremity edema.',
    calloutAnchor: [0.82, 1.52, -0.04],
    explosionVector: [0.95, 1.15, -0.15],
    baseColorHex: '#2B3E6B',
    visualMetaphor: {
      metaphorTitle: 'The Upper River (Superior Vena Cava)',
      everydayAnalogy:
        'A calm, gravity-assisted stream bringing blood from your brain, neck, and shoulders back home to the heart.',
      patientFeelingExplanation:
        'Healthy return through this river keeps your head feeling clear, energetic, and free from neck pressure.',
      sharedDecisionPrompt:
        'Do you ever experience morning facial puffiness or fullness in the neck when bending forward?',
      doctorPatientQuestion:
        'How does posture and daily neck and shoulder movement help blood flow in this upper vessel?',
    },
  },
  ivc: {
    id: 'ivc',
    name: 'Inferior Vena Cava',
    latinName: 'Vena Cava Inferior',
    chamberType: 'great-vessel',
    normalPressureMmHg: '2 - 6 mmHg',
    oxygenSaturation: '70% - 75%',
    oxygenationStatus: 'deoxygenated',
    connectedValves: ['Eustachian Valve (vestigial)'],
    clinicalNotes:
      'Dominant venous trunk collecting deoxygenated blood from the lower extremities, pelvic viscera, kidneys, and liver via hepatic veins. Pierces the central tendon of the diaphragm at T8 to enter the posteroinferior right atrium.',
    pathophysiologyNotes:
      'Loss of normal inspiratory collapse (>50% reduction in caliber) indicates elevated right atrial pressure (>10 mmHg) seen in cardiac tamponade, constrictive pericarditis, and hypervolemic cardiac failure.',
    calloutAnchor: [0.70, -1.35, -0.28],
    explosionVector: [0.75, -1.25, -0.32],
    baseColorHex: '#263B66',
    visualMetaphor: {
      metaphorTitle: 'The Lower River (Inferior Vena Cava)',
      everydayAnalogy:
        'A deep, wide river that gathers blood from your feet, legs, and abdomen and carries it back up to your heart against gravity.',
      patientFeelingExplanation:
        'Walking engages your calf muscles, which act as a natural helper pump squeezing blood up this river.',
      sharedDecisionPrompt:
        'How many steps or minutes of walking do you comfortably achieve in a typical day?',
      doctorPatientQuestion:
        'Why do clinicians call the calf muscles the "second heart" for this lower river?',
    },
  },
  'pulmonary-veins': {
    id: 'pulmonary-veins',
    name: 'Pulmonary Veins',
    latinName: 'Venae Pulmonales',
    chamberType: 'great-vessel',
    normalPressureMmHg: '4 - 12 mmHg',
    oxygenSaturation: '95% - 99%',
    oxygenationStatus: 'oxygenated',
    connectedValves: ['None (valveless entry into LA)'],
    clinicalNotes:
      'Four anatomical vessels (Left Superior, Left Inferior, Right Superior, Right Inferior) delivering fully oxygenated blood from pulmonary alveolar capillary beds into the posterolateral wall of the left atrium.',
    pathophysiologyNotes:
      'Myocardial sleeves extending around the pulmonary vein ostia are the predominant pathophysiological source of rapid ectopic electrical triggers initiating paroxysmal atrial fibrillation (targeted by circumferential cryo/RF ablation).',
    calloutAnchor: [-1.08, 0.72, -0.64],
    explosionVector: [-1.15, 0.58, -0.95],
    baseColorHex: '#A83232',
    visualMetaphor: {
      metaphorTitle: 'The Oxygen Inflow Streams (Pulmonary Veins)',
      everydayAnalogy:
        'Four pristine mountain creeks delivering 100% oxygenated crimson blood directly from your lung air sacs into the heart.',
      patientFeelingExplanation:
        'The fresh vitality and clarity you feel after taking a deep breath of fresh air comes directly through these streams.',
      sharedDecisionPrompt:
        'Do you ever experience sudden unexpected breathlessness when lying flat in bed at night?',
      doctorPatientQuestion:
        'How does keeping my heart chambers relaxed prevent backpressure into these lung streams?',
    },
  },
  'coronary-circulation': {
    id: 'coronary-circulation',
    name: 'Coronary Arteries (LAD, LCX, RCA)',
    latinName: 'Arteriae Coronariae',
    chamberType: 'coronary',
    normalPressureMmHg: '100 - 140 / 60 - 90 mmHg',
    oxygenSaturation: '95% - 99%',
    oxygenationStatus: 'oxygenated',
    connectedValves: ['Aortic Sinuses of Valsalva (ostia origin)'],
    clinicalNotes:
      'Myocardial perfusion network receiving blood predominantly during ventricular DIASTOLE when microvascular compressive resistance drops. LAD runs in anterior interventricular sulcus; LCX encircles the left AV groove; RCA courses down right AV groove.',
    pathophysiologyNotes:
      'Coronary atherosclerosis leads to lumen stenosis, plaque fissure, and acute thrombosis (STEMI/NSTEMI). MediKiosk CardioVision specifically screens LAD, LCX, and RCA vessel segments to estimate ischemic priority.',
    calloutAnchor: [0.02, -0.28, 0.78],
    explosionVector: [0.05, -0.18, 1.25],
    baseColorHex: '#D83232',
    visualMetaphor: {
      metaphorTitle: 'The Heart’s Personal Irrigation Canal (LAD, LCX, RCA)',
      everydayAnalogy:
        'A delicate, branching irrigation network wrapping over the heart muscle to water every single living cell with fresh oxygen.',
      patientFeelingExplanation:
        'When plaque narrows one of these hoses, your heart muscle signals for help — feeling like a heavy weight, tightness, or dull ache in the center of the chest.',
      sharedDecisionPrompt:
        'If you ever feel chest tightness or unusual arm/jaw heaviness during exertion, that is this irrigation hose asking for attention.',
      doctorPatientQuestion:
        'Doctor, looking at these three coronary branches, what lifestyle and medication steps keep these irrigation hoses clear and flexible?',
    },
  },
  lad: {
    id: 'lad',
    name: 'Left Anterior Descending Artery (LAD)',
    latinName: 'Ramus Interventricularis Anterior',
    chamberType: 'coronary',
    normalPressureMmHg: '100 - 140 / 60 - 90 mmHg',
    oxygenSaturation: '95% - 99%',
    oxygenationStatus: 'oxygenated',
    connectedValves: ['Aortic Sinus of Valsalva (Left Coronary Ostium)'],
    clinicalNotes:
      'Courses down the anterior interventricular sulcus towards the apex. Supplies 45-55% of the left ventricular myocardium including the anterior wall, anterior 2/3 of the interventricular septum, and apex. Clinically termed the "widowmaker" vessel when acutely occluded at the proximal segment.',
    pathophysiologyNotes:
      'Proximal LAD occlusion precipitates extensive anterior/anteroseptal STEMI, high risk of acute cardiogenic shock, and ventricular tachyarrhythmias. MediKiosk CardioVision prioritizes LAD vessel segment analysis for critical ischemic triage.',
    calloutAnchor: [-0.08, -0.42, 0.72],
    explosionVector: [-0.1, -0.3, 1.1],
    baseColorHex: '#EF4444',
    visualMetaphor: {
      metaphorTitle: 'The Primary Engine Fuel Line (LAD)',
      everydayAnalogy:
        'The main high-octane fuel line powering the strongest pump in your body. It directly feeds the frontline muscle that keeps blood flowing with every stride.',
      patientFeelingExplanation:
        'If this vessel becomes constricted by plaque, exertion feels like an anvil or heavy band across your chest, signaling the engine urgently needs oxygen.',
      sharedDecisionPrompt:
        'Have you felt any heavy chest tightness, squeezing, or shortness of breath when walking uphill or climbing stairs?',
      doctorPatientQuestion:
        'Doctor, what are my personal cholesterol and vascular risk numbers, and how do they protect this main fuel artery?',
    },
  },
  lcx: {
    id: 'lcx',
    name: 'Left Circumflex Artery (LCX)',
    latinName: 'Ramus Circumflexus Arteriae Coronariae Sinistrae',
    chamberType: 'coronary',
    normalPressureMmHg: '100 - 140 / 60 - 90 mmHg',
    oxygenSaturation: '95% - 99%',
    oxygenationStatus: 'oxygenated',
    connectedValves: ['Aortic Sinus of Valsalva (Left Coronary Ostium)'],
    clinicalNotes:
      'Branches from the left main coronary artery and curves posteriorly along the left atrioventricular groove. Supplies the lateral and posterior walls of the left ventricle and, in left-dominant circulation (10-15%), supplies the posterior descending artery (PDA).',
    pathophysiologyNotes:
      'LCX occlusion produces lateral or posterior wall ischemia. Often electrophysiologically subtle on standard 12-lead ECG (requiring posterior leads V7-V9). Presents as exertional angina or acute circumflex syndrome.',
    calloutAnchor: [-0.72, 0.12, 0.14],
    explosionVector: [-0.9, 0.1, 0.4],
    baseColorHex: '#F43F5E',
    visualMetaphor: {
      metaphorTitle: 'The Side & Backstage Canal (LCX)',
      everydayAnalogy:
        'A winding supply canal that wraps around the side and back of your heart engine, ensuring the flank muscles have steady energy.',
      patientFeelingExplanation:
        'When this canal is slightly narrowed, you might notice subtle discomfort under your left shoulder blade or down your left arm during intense activity.',
      sharedDecisionPrompt:
        'Do you ever feel ache or stiffness in your left shoulder or back after physical effort that fades with rest?',
      doctorPatientQuestion:
        'How does monitoring both front and lateral heart vessels ensure we do not miss subtle warning signs?',
    },
  },
  rca: {
    id: 'rca',
    name: 'Right Coronary Artery (RCA)',
    latinName: 'Arteria Coronaria Dextra',
    chamberType: 'coronary',
    normalPressureMmHg: '100 - 140 / 60 - 90 mmHg',
    oxygenSaturation: '95% - 99%',
    oxygenationStatus: 'oxygenated',
    connectedValves: ['Aortic Sinus of Valsalva (Right Coronary Ostium)'],
    clinicalNotes:
      'Arises from the right aortic sinus and travels down the right atrioventricular groove. Gives off the SA nodal artery (60% of individuals), acute marginal branches, and the AV nodal artery (90% of individuals in right-dominant circulation). Supplies the right ventricle, right atrium, and inferior LV wall via the PDA.',
    pathophysiologyNotes:
      'Inferior STEMI results from proximal or mid RCA occlusion. Frequently complicated by sinus bradycardia, complete AV nodal heart block (due to AV nodal branch ischemia), and right ventricular infarction requiring preload optimization.',
    calloutAnchor: [0.62, 0.02, 0.46],
    explosionVector: [0.6, 0.05, 0.8],
    baseColorHex: '#FB7185',
    visualMetaphor: {
      metaphorTitle: 'The Rhythm & Right-Wing Conduit (RCA)',
      everydayAnalogy:
        'The feeder canal that waters the pacemaker nodes and the right side of the heart, keeping the electrical beat synchronized.',
      patientFeelingExplanation:
        'A healthy right coronary keeps your resting pulse steady and comfortable, preventing dizzy spells or sudden fatigue upon exertion.',
      sharedDecisionPrompt:
        'Do you ever feel dizzy, lightheaded, or unusually fatigued when standing quickly or walking?',
      doctorPatientQuestion:
        'Doctor, how does this artery protect both my natural pacemaker rhythm and the right pump?',
    },
  },
  'mitral-valve': {
    id: 'mitral-valve',
    name: 'Mitral Valve (Bicuspid Valve)',
    latinName: 'Valva Bicuspidalis / Mitralis',
    chamberType: 'valve',
    normalPressureMmHg: 'LA: 8-10 mmHg → LV: 8-12 mmHg (gradient < 2)',
    oxygenSaturation: '98% - 100%',
    oxygenationStatus: 'oxygenated',
    connectedValves: ['Left Atrium (inflow)', 'Left Ventricle (outflow)', 'Chordae Tendineae'],
    clinicalNotes:
      'Dual-leaflet atrioventricular valve (anterior and posterior leaflets) anchored by fibrous annulus, chordae tendineae, and papillary muscles. Opens during ventricular diastole to allow blood filling into LV, snaps shut in systole to withstand 120 mmHg LV ejection pressure without backflow.',
    pathophysiologyNotes:
      'Mitral regurgitation causes holosystolic backward volume leak into the left atrium and pulmonary veins, leading to dyspnea, orthopnea, and pulmonary venous congestion. Mitral stenosis leads to high LA pressures and atrial fibrillation.',
    calloutAnchor: [-0.35, -0.05, 0.25],
    explosionVector: [-0.6, 0.1, 0.4],
    baseColorHex: '#E2E8F0',
    visualMetaphor: {
      metaphorTitle: 'The Main High-Pressure Check Valve (Mitral Valve)',
      everydayAnalogy:
        'A precision two-door check valve into your strongest pump chamber. It swings open wide so fresh oxygenated blood can fill the ventricle, then seals with airtight strength when the heart pushes blood to the body.',
      patientFeelingExplanation:
        'When this valve seals completely, every drop of blood moves forward into your circulation, giving you full physical energy and stamina.',
      sharedDecisionPrompt:
        'Do you ever hear a heart murmur mentioned, or feel shortness of breath when lying flat in bed?',
      doctorPatientQuestion:
        'Doctor, how do we know this valve is opening and sealing cleanly without leaking backwards?',
    },
  },
  'tricuspid-valve': {
    id: 'tricuspid-valve',
    name: 'Tricuspid Valve',
    latinName: 'Valva Tricuspidalis',
    chamberType: 'valve',
    normalPressureMmHg: 'RA: 2-6 mmHg → RV: 0-8 mmHg',
    oxygenSaturation: '70% - 75%',
    oxygenationStatus: 'deoxygenated',
    connectedValves: ['Right Atrium', 'Right Ventricle', 'Anterior Papillary Muscle'],
    clinicalNotes:
      'Tri-leaflet atrioventricular valve (anterior, posterior, and septal leaflets) with fibrous annulus. Directs blue deoxygenated blood from the RA into the RV during diastole and prevents regurgitation during systolic ejection into pulmonary circulation.',
    pathophysiologyNotes:
      'Tricuspid regurgitation often develops secondary to pulmonary hypertension or RV dilatation, producing prominent jugular venous v-waves, pulsatile hepatomegaly, and peripheral dependent edema.',
    calloutAnchor: [0.38, -0.15, 0.32],
    explosionVector: [0.6, 0.1, 0.4],
    baseColorHex: '#CBD5E1',
    visualMetaphor: {
      metaphorTitle: 'The Blue Shuttle Gate (Tricuspid Valve)',
      everydayAnalogy:
        'A three-petal check valve keeping blue blood flowing smoothly forward toward your lungs without sloshing back into your body veins.',
      patientFeelingExplanation:
        'Proper closure ensures venous blood doesn’t back up into your liver, stomach, or lower legs.',
      sharedDecisionPrompt:
        'Have you noticed any swelling around your socks, ankles, or abdomen lately?',
      doctorPatientQuestion:
        'Doctor, how does this valve keep venous pressure low and comfortable in my body?',
    },
  },
  'aortic-valve': {
    id: 'aortic-valve',
    name: 'Aortic Valve',
    latinName: 'Valva Aortae',
    chamberType: 'valve',
    normalPressureMmHg: '120 / 80 mmHg (systolic/diastolic)',
    oxygenSaturation: '98% - 100%',
    oxygenationStatus: 'oxygenated',
    connectedValves: ['Left Ventricle', 'Ascending Aorta', 'Coronary Ostia'],
    clinicalNotes:
      'Tri-leaflet semilunar valve seated in the aortic root with three crescentic cusps (left coronary, right coronary, and non-coronary). Opens during ventricular systole to permit stroke volume ejection, and seals during diastole to sustain 80 mmHg diastolic perfusion pressure feeding the coronaries.',
    pathophysiologyNotes:
      'Aortic stenosis (calcific or bicuspid) causes LV outflow obstruction, concentric LV hypertrophy, angina, syncope, and heart failure. Aortic regurgitation produces high pulse pressure (water-hammer pulse) and LV eccentric remodeling.',
    calloutAnchor: [-0.05, 0.38, 0.42],
    explosionVector: [0.0, 0.5, 0.4],
    baseColorHex: '#F8FAFC',
    visualMetaphor: {
      metaphorTitle: 'The Gateway to the Body (Aortic Valve)',
      everydayAnalogy:
        'The main heavy exit lock of the heart. Every beat, its three crescent flaps open wide to let oxygenated blood surge into your body, then snap shut to keep your diastolic blood pressure steady.',
      patientFeelingExplanation:
        'When this valve opens effortlessly, blood surges cleanly to your brain and muscles, keeping you alert, focused, and free of chest pressure.',
      sharedDecisionPrompt:
        'Have you ever felt dizzy or faint during physical activity like climbing stairs?',
      doctorPatientQuestion:
        'Doctor, does my heart murmur sound like this exit valve is opening freely?',
    },
  },
  'pulmonary-valve': {
    id: 'pulmonary-valve',
    name: 'Pulmonary Valve',
    latinName: 'Valva Trunci Pulmonalis',
    chamberType: 'valve',
    normalPressureMmHg: '15 - 25 / 4 - 10 mmHg',
    oxygenSaturation: '70% - 75%',
    oxygenationStatus: 'deoxygenated',
    connectedValves: ['Right Ventricle', 'Pulmonary Artery Trunk'],
    clinicalNotes:
      'Tri-leaflet semilunar valve situated at the apex of the infundibulum / conus arteriosus. Directs low-pressure pulsatile flow into the pulmonary vascular bed and closes in diastole to prevent pulmonary arterial backflow into the right ventricle.',
    pathophysiologyNotes:
      'Pulmonary stenosis is typically congenital (e.g. Tetralogy of Fallot) leading to RV strain. Pulmonary regurgitation often follows repair of congenital defects or severe pulmonary arterial hypertension.',
    calloutAnchor: [0.08, 0.52, 0.58],
    explosionVector: [0.1, 0.6, 0.4],
    baseColorHex: '#E2E8F0',
    visualMetaphor: {
      metaphorTitle: 'The Lung Gateway (Pulmonary Valve)',
      everydayAnalogy:
        'The one-way door to the lungs that ensures every heartbeat sends blood forward to absorb fresh air and never fall backwards.',
      patientFeelingExplanation:
        'Keeps blood moving smoothly across your lungs with every breath you take.',
      sharedDecisionPrompt:
        'Do you ever feel shortness of breath that takes a long time to settle after walking?',
      doctorPatientQuestion:
        'How does this valve protect my right heart from lung pressure changes?',
    },
  },
  'interventricular-septum': {
    id: 'interventricular-septum',
    name: 'Interventricular Septum',
    latinName: 'Septum Interventriculare',
    chamberType: 'septum',
    normalPressureMmHg: 'Separates LV (120 mmHg) from RV (25 mmHg)',
    oxygenSaturation: 'Structural dividing boundary',
    oxygenationStatus: 'mixed',
    connectedValves: ['Left Ventricle', 'Right Ventricle', 'Bundle of His'],
    clinicalNotes:
      'Thick muscular and membranous dividing wall separating the high-pressure left ventricle from the low-pressure right ventricle. Transmits the cardiac conduction system (Bundle of His and bundle branches) triggering coordinated ventricular systole.',
    pathophysiologyNotes:
      'Ventricular Septal Defect (VSD) produces a loud pansystolic murmur and left-to-right shunt. Hypertrophic cardiomyopathy (HOCM) frequently involves asymmetric septal hypertrophy causing dynamic LV outflow tract obstruction.',
    calloutAnchor: [-0.02, -0.75, 0.15],
    explosionVector: [0.0, -0.4, 0.5],
    baseColorHex: '#94A3B8',
    visualMetaphor: {
      metaphorTitle: 'The Central Firewall (Interventricular Septum)',
      everydayAnalogy:
        'The strong central divider wall that keeps the high-pressure body pump separated from the low-pressure lung pump, ensuring fresh oxygenated blood never mixes with tired blue blood.',
      patientFeelingExplanation:
        'Acts as the structural anchor of your heart and carries the electrical superhighway that triggers every pump beat.',
      sharedDecisionPrompt:
        'Has anyone in your family ever had an enlarged heart wall or genetic heart condition?',
      doctorPatientQuestion:
        'Doctor, is my septum wall normal thickness and pumping in sync?',
    },
  },
};

export const CARDIAC_RHYTHMS: Record<CardiacRhythm, RhythmDefinition> = {
  normal: {
    id: 'normal',
    name: 'Normal Sinus Rhythm',
    defaultBpm: 72,
    description: 'Physiological cardiac rhythm originating from the Sinoatrial (SA) node.',
    hemodynamicEffect: 'Optimal stroke volume with synchronous atrial booster pump and ventricular systole.',
    ecgCharacteristics: {
      prInterval: '0.12 - 0.20 s',
      qrsDuration: '0.08 - 0.10 s',
      morphology: 'Upright P waves in Lead II followed by uniform narrow QRS and concordant T waves.',
    },
  },
  bradycardia: {
    id: 'bradycardia',
    name: 'Sinus Bradycardia',
    defaultBpm: 48,
    description: 'Slow regular sinus rhythm below 60 BPM with preserved P-QRS-T sequence.',
    hemodynamicEffect: 'Prolonged diastolic filling time; stroke volume increased to maintain resting cardiac output.',
    ecgCharacteristics: {
      prInterval: '0.14 - 0.20 s',
      qrsDuration: '0.08 - 0.10 s',
      morphology: 'Elongated TP isoelectric interval with intact individual wave morphologies.',
    },
  },
  sinus_tachy: {
    id: 'sinus_tachy',
    name: 'Sinus Tachycardia',
    defaultBpm: 118,
    description: 'Accelerated regular sinus rhythm above 100 BPM with upright P waves preceding each QRS.',
    hemodynamicEffect: 'Reduced diastolic filling duration increases myocardial oxygen demand and lowers coronary perfusion window.',
    ecgCharacteristics: {
      prInterval: '0.12 - 0.16 s',
      qrsDuration: '0.07 - 0.09 s',
      morphology: 'Rapid narrow QRS complexes with shortened TP segment and slight rate-dependent T wave fusion.',
    },
  },
  vtach: {
    id: 'vtach',
    name: 'Ventricular Tachycardia',
    defaultBpm: 162,
    description: 'Malignant broad-complex tachyarrhythmia originating below the Bundle of His.',
    hemodynamicEffect: 'Severe loss of diastolic filling and AV dyssynchrony; precipitates cardiogenic shock.',
    ecgCharacteristics: {
      prInterval: 'Dissociated / absent',
      qrsDuration: '> 0.14 s (wide, bizarre)',
      morphology: 'Rapid wide-complex complexes with discordant secondary ST-T changes.',
    },
  },
  afib: {
    id: 'afib',
    name: 'Atrial Fibrillation',
    defaultBpm: 112,
    description: 'Chaotic, disorganized atrial electrical activation at 350-600 impulses/minute.',
    hemodynamicEffect: 'Complete loss of atrial booster contraction (atrial kick reduces LV stroke volume by 15-25%).',
    ecgCharacteristics: {
      prInterval: 'Undetectable',
      qrsDuration: '0.08 - 0.10 s (irregular R-R)',
      morphology: 'Chaotic fibrillatory f-waves with irregularly irregular ventricular response intervals.',
    },
  },
  stemi: {
    id: 'stemi',
    name: 'Acute STEMI (Ischemia)',
    defaultBpm: 86,
    description: 'Transmural myocardial injury pattern with J-point and convex ST-segment elevation.',
    hemodynamicEffect: 'Regional myocardial hypokinesis reduces LV ejection fraction and increases end-diastolic pressure.',
    ecgCharacteristics: {
      prInterval: '0.14 - 0.20 s',
      qrsDuration: '0.08 - 0.11 s (pathologic Q)',
      morphology: 'Elevated ST segment (>2 mm) merging into tall hyperacute T waves.',
    },
  },
};

/**
 * Mathematical ECG voltage synthesis [normalized mV]
 * Phase runs from 0.0 (start of beat) to 1.0 (end of beat).
 * Delegates to the shared physiological ecgWaveform engine.
 */
export function generateEcgVoltage(rhythm: CardiacRhythm, phase: number): number {
  const p = Math.max(0, Math.min(1, phase));
  const def = CARDIAC_RHYTHMS[rhythm] ?? CARDIAC_RHYTHMS.normal;
  const state = createEcgState({
    rhythm,
    bpm: def.defaultBpm,
    hrvAmount: 0,
    baselineWander: 0,
    noiseLevel: 0,
  });
  const rrSec = 60 / state.bpm;
  return sampleEcgAtTime(p * rrSec, state);
}
