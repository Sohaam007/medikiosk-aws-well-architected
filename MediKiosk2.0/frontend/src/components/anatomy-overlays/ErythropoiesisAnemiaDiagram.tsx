import React, { useState, useId } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Dna,
  Droplet,
  Droplets,
  Layers,
  Microscope,
  Shield,
  ShieldAlert,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';

export type ErythrocyteTarget =
  | 'RBC_CROSS_SECTION'
  | 'SPECTRIN_MEMBRANE'
  | 'HEMOGLOBIN_TETRAMER'
  | 'ALPHA_GLOBIN'
  | 'BETA_GLOBIN'
  | 'HEME_RING'
  | 'FERROUS_IRON'
  | 'O2_COOPERATIVE_BINDING'
  | 'STEM_CELL_HSC'
  | 'PROERYTHROBLAST'
  | 'BASOPHILIC_NORMOBLAST'
  | 'POLYCHROMATIC_NORMOBLAST'
  | 'ORTHOCHROMATIC_NORMOBLAST'
  | 'RETICULOCYTE'
  | 'PERIPHERAL_NORMOCYTE'
  | 'MICROCYTE_HYPOCHROME'
  | 'MACROCYTE_OVAL'
  | 'SICKLE_CELL'
  | 'EPO_RECEPTOR_AXIS';

export type AnemiaViewMode = 'BIOCHEMISTRY' | 'ERYTHROPOIESIS' | 'SMEAR_MORPHOLOGY' | 'RISK_STRATIFICATION';

export type SmearMorphologyType = 'NORMOCYTIC' | 'MICROCYTIC_IDA' | 'MACROCYTIC_MEGALOBLASTIC' | 'SICKLE_CELL';

export type DemographicGroup = 'ADULT_MALE' | 'ADULT_FEMALE' | 'PREGNANT_FEMALE' | 'CHILD';

export interface ErythropoiesisAnemiaDiagramProps {
  hemoglobinGdl?: number;
  onHemoglobinChange?: (hb: number) => void;
  selectedStructureId?: ErythrocyteTarget | null;
  onSelectStructure?: (structure: ErythrocyteTarget) => void;
  demographic?: DemographicGroup;
  initialViewMode?: AnemiaViewMode;
  initialMorphology?: SmearMorphologyType;
  onMorphologyChange?: (morphology: SmearMorphologyType) => void;
  riskLevel?: 'LOW' | 'MODERATE' | 'ELEVATED' | 'CRITICAL';
  highlightTargets?: string[];
  className?: string;
  compact?: boolean;
  patientWeightKg?: number;
  onEmergencyVetoTriggered?: (details: { hb: number; severity: string; recommendation: string }) => void;
}

interface StructureDetail {
  id: ErythrocyteTarget;
  name: string;
  subheading: string;
  anatomicalLocation: string;
  biochemicalDetails: string;
  physiologicalFunction: string;
  clinicalRelevance: string;
  pathologySignificance: string;
  referenceRange: string;
  icmrAmbtag: string;
}

const STRUCTURE_DATA: Record<ErythrocyteTarget, StructureDetail> = {
  RBC_CROSS_SECTION: {
    id: 'RBC_CROSS_SECTION',
    name: 'Mature Biconcave Erythrocyte',
    subheading: 'Anucleate Discocyte & Geometry',
    anatomicalLocation: 'Systemic & pulmonary microvasculature, splenic red pulp',
    biochemicalDetails:
      'Mean diameter 7.8 µm (range 6.2–8.2 µm), rim thickness 2.5 µm, central depression 0.8–1.0 µm. Surface area 136 µm², volume 80–100 fL (MCV). Packed with ~270 million hemoglobin molecules (~34 g/dL MCHC).',
    physiologicalFunction:
      'Optimizes surface-area-to-volume ratio for gas diffusion (O2 & CO2) while conferring laminar shear tolerance and reversible deformability through 3 µm splenic cords and microcapillaries.',
    clinicalRelevance:
      'Loss of biconcavity (spherocytes, stomatocytes, target cells) diminishes deformability, leading to splenic sequestration, premature hemolysis, and microvascular sludging.',
    pathologySignificance:
      'Central pallor normally occupies central 1/3 of diameter. Expansion > 1/2 signifies hypochromia (Iron Deficiency, Thalassemia); disappearance signifies hyperchromia/spherocytosis.',
    referenceRange: 'MCV: 80–100 fL | MCH: 27–33 pg | MCHC: 32–36 g/dL | RDW: 11.5–14.5%',
    icmrAmbtag: 'AMB Point-of-Care Digital Hemoglobinometry & Red Cell Indices',
  },
  SPECTRIN_MEMBRANE: {
    id: 'SPECTRIN_MEMBRANE',
    name: 'Spectrin-Ankyrin Cytoskeleton',
    subheading: 'Submembranous Elastic Hexagonal Lattice',
    anatomicalLocation: 'Inner leaflet of erythrocyte plasma membrane',
    biochemicalDetails:
      'Composed of α-spectrin and β-spectrin antiparallel heterodimers linked head-to-head into (αβ)2 tetramers. Anchored to Band 3 anion exchanger via Ankyrin (Band 2.1) and Protein 4.2; secondary junctional complex links spectrin to F-actin and Protein 4.1R.',
    physiologicalFunction:
      'Provides exceptional elastic deformability and tensile strength. Undergoes reversible unfolding and refolding under laminar capillary shear stress without membrane fragmentation.',
    clinicalRelevance:
      'Defects in vertical tethering (ankyrin, band 3, spectrin) cause Hereditary Spherocytosis with membrane loss and extravascular hemolysis. Defects in horizontal lattice (spectrin self-association) cause Hereditary Elliptocytosis.',
    pathologySignificance:
      'Osmotic fragility test is markedly increased in spherocytosis. Splenectomy is curative for severe hemolysis by removing the splenic filtration filter.',
    referenceRange: 'Osmotic fragility: Initial hemolysis at 0.50% NaCl, complete at 0.30% NaCl',
    icmrAmbtag: 'Screening for Non-Nutritional & Hemolytic Anemias',
  },
  HEMOGLOBIN_TETRAMER: {
    id: 'HEMOGLOBIN_TETRAMER',
    name: 'Hemoglobin A (HbA) Tetramer',
    subheading: 'Quaternary Globular Hemoprotein (α2β2)',
    anatomicalLocation: 'Erythrocyte cytoplasm (~34% intracellular concentration)',
    biochemicalDetails:
      'Molecular mass ~64,500 Da. Heterotetramer formed by two α-globin subunits (141 amino acids each) and two β-globin subunits (146 amino acids each). Each subunit encloses an iron-protoporphyrin IX heme group.',
    physiologicalFunction:
      'Carries up to 4 molecules of O2 cooperatively. 1 gram of hemoglobin binds ~1.34 mL of O2. Mediates respiratory gas delivery and buffering (carbamino-Hb and Bohr protons).',
    clinicalRelevance:
      'Adult blood comprises HbA (α2β2, >95%), HbA2 (α2δ2, 1.5–3.5%), and HbF (α2γ2, <1%). Elevation of HbA2 > 3.5% is diagnostic of Beta-Thalassemia minor (trait).',
    pathologySignificance:
      'Hemoglobinopathies arise from structural mutations (HbS, HbE, HbC) or quantitative chain imbalance (Alpha/Beta Thalassemias).',
    referenceRange: 'HbA > 95% | HbA2: 1.5–3.5% | HbF: < 1.0%',
    icmrAmbtag: 'HPLC / Electrophoresis Screening for Hemoglobinopathies in Tribal Belts',
  },
  ALPHA_GLOBIN: {
    id: 'ALPHA_GLOBIN',
    name: 'Alpha Globin Subunit (α)',
    subheading: 'Chromosome 16p13.3 Gene Cluster (HBA1 & HBA2)',
    anatomicalLocation: 'Subunit of HbA (α2β2), HbA2 (α2δ2), and HbF (α2γ2)',
    biochemicalDetails:
      '141 amino acid polypeptide arranged into 7 α-helices (A–G). Encoded by duplicated genes HBA1 and HBA2 on chromosome 16 (4 total alleles per diploid genome).',
    physiologicalFunction:
      'Constitutes the mandatory universal α-chain scaffold in all physiological human hemoglobins from late embryonic life throughout adulthood.',
    clinicalRelevance:
      'Deletion of 1 allele (-α/αα): Silent carrier. Deletion of 2 alleles (--/αα or -α/-α): Alpha-Thalassemia trait (microcytosis, mild anemia). Deletion of 3 alleles (--/-α): HbH disease (β4 tetramers, chronic moderate hemolytic anemia). Deletion of 4 alleles (--/--): Hb Barts (γ4 tetramers, hydrops fetalis).',
    pathologySignificance:
      'HbH inclusions appear as "golf-ball" precipitation under brilliant cresyl blue supravital stain.',
    referenceRange: 'Alpha:Beta synthetic ratio = 1.0 ± 0.05',
    icmrAmbtag: 'AMB Prenatal & Newborn Hemoglobinopathy Screening',
  },
  BETA_GLOBIN: {
    id: 'BETA_GLOBIN',
    name: 'Beta Globin Subunit (β)',
    subheading: 'Chromosome 11p15.4 Gene Cluster (HBB)',
    anatomicalLocation: 'Subunit of Adult Hemoglobin HbA (α2β2)',
    biochemicalDetails:
      '146 amino acid polypeptide arranged into 8 α-helices (A–H). Encoded by single HBB gene on chromosome 11 (2 alleles per diploid genome).',
    physiologicalFunction:
      'Provides regulatory salt bridges with 2,3-bisphosphoglycerate (2,3-BPG) in the central cavity, stabilizing the deoxygenated T-state to promote peripheral oxygen unloading.',
    clinicalRelevance:
      'Beta-Thalassemia major (Cooley anemia) results from homozygous β0 or β+ mutations causing severe transfusion-dependent anemia, bone expansion, and hemochromatosis. Beta-Thalassemia trait (heterozygous) presents with marked microcytosis (MCV < 75 fL) and high RBC count.',
    pathologySignificance:
      'Point mutation at codon 6 (GAG -> GTG: Glu6Val) produces HbS (Sickle cell anemia); codon 6 GAG -> AAG (Glu6Lys) produces HbC; codon 26 GAG -> AAG produces HbE.',
    referenceRange: 'HBB Gene: 2 functional alleles | HbA2: 2.0–3.3%',
    icmrAmbtag: 'Sickle Cell Anemia Elimination Mission 2047 (ICMR / MoHFW)',
  },
  HEME_RING: {
    id: 'HEME_RING',
    name: 'Protoporphyrin IX Heme Ring',
    subheading: 'Tetrapyrrole Macrocycle Prosthetic Group',
    anatomicalLocation: 'Deep hydrophobic cleft in globin subunits',
    biochemicalDetails:
      'Composed of four pyrrole rings (A, B, C, D) joined by methene bridges (=CH-), with four methyl, two vinyl, and two propionate side chains. Biosynthesis begins in mitochondria via δ-aminolevulinic acid (ALA) synthase.',
    physiologicalFunction:
      'Coordinates central ferrous iron (Fe2+), providing an electron-dense planar cage that prevents irreversible oxidation of iron upon oxygen binding.',
    clinicalRelevance:
      'Impaired heme synthesis causes Sideroblastic Anemia (ringed sideroblasts in marrow due to mitochondrial iron accumulation) or Porphyrias (neurovisceral or cutaneous symptoms due to toxic pathway intermediates).',
    pathologySignificance:
      'Lead toxicity inhibits mitochondrial ferrochelatase and cytosolic ALA dehydratase, causing coarse basophilic stippling on peripheral blood smear.',
    referenceRange: 'Free Erythrocyte Protoporphyrin (FEP) < 35 µg/dL RBC',
    icmrAmbtag: 'Heavy Metal & Lead Screening in Occupational Anemia',
  },
  FERROUS_IRON: {
    id: 'FERROUS_IRON',
    name: 'Ferrous Iron Reactive Center (Fe2+)',
    subheading: 'Divalent Hexacoordinate Transition Metal',
    anatomicalLocation: 'Central coordination axis of Protoporphyrin IX',
    biochemicalDetails:
      'Hexacoordinated: 4 coordination bonds to pyrrole nitrogens in plane, 5th bond to proximal histidine (His F8 / His93), 6th bond to molecular O2 (stabilized by distal histidine His E7 / His58).',
    physiologicalFunction:
      'Reversibly binds molecular oxygen (Fe2+ + O2 ⇌ Fe2+-O2). Upon O2 binding, iron drops ~0.4 Å into the porphyrin plane, triggering quaternary movement of the αβ dimers.',
    clinicalRelevance:
      'Oxidation of Fe2+ to ferric Fe3+ yields Methemoglobin (MetHb), which cannot bind oxygen and shifts remaining subunits to high affinity (tissue hypoxia, chocolate-brown blood). Treated with IV methylene blue.',
    pathologySignificance:
      'Total body iron is ~3–4 g (2.5 g in Hb, 1 g in ferritin/hemosiderin storage, 3–4 mg circulating on transferrin). Iron deficiency progressively depletes stores (ferritin < 15 µg/L), then transferrin saturation (< 16%), then hemoglobin.',
    referenceRange: 'Serum Ferritin: 30–300 ng/mL (M), 15–200 ng/mL (F) | Transferrin Saturation: 20–50%',
    icmrAmbtag: 'AMB Iron Supplementation (IFA 6-6-6 Guidelines)',
  },
  O2_COOPERATIVE_BINDING: {
    id: 'O2_COOPERATIVE_BINDING',
    name: 'Cooperative Oxygen Allostery',
    subheading: 'Sigmoidal Saturation Curve (T-State ⇌ R-State)',
    anatomicalLocation: 'Erythrocyte allosteric conformational equilibrium',
    biochemicalDetails:
      'Hill coefficient n ~ 2.8. Tense (T) state has low affinity stabilized by 8 inter-subunit ionic salt bridges; Relaxed (R) state has high affinity (>500-fold higher) with broken salt bridges and rotated α1β1–α2β2 interface (15° rotation).',
    physiologicalFunction:
      'Enables high O2 saturation in pulmonary capillaries (pO2 ~100 mmHg, Sat ~98%) while releasing ~25% of O2 in resting systemic tissues (pO2 ~40 mmHg, Sat ~75%), and up to ~80% in exercising muscle (pO2 ~20 mmHg).',
    clinicalRelevance:
      'Bohr Effect: High pCO2, acidosis (low pH), hyperthermia, and elevated 2,3-BPG shift the curve RIGHT (P50 > 26.6 mmHg), facilitating oxygen unloading to starving ischemic tissues.',
    pathologySignificance:
      'Left shift (low temp, alkalosis, low 2,3-BPG, Carboxyhemoglobin CO-Hb, MetHb) tightens O2 binding and hinders peripheral delivery.',
    referenceRange: 'Normal P50 = 26.6 mmHg (at pH 7.40, pCO2 40 mmHg, 37°C)',
    icmrAmbtag: 'Critical Care Oxygenation Index & Triage in Severe Anemia',
  },
  STEM_CELL_HSC: {
    id: 'STEM_CELL_HSC',
    name: 'Hematopoietic Stem Cell (HSC)',
    subheading: 'CD34+ / Lin- Multipotent Bone Marrow Progenitor',
    anatomicalLocation: 'Endosteal and perivascular niche of trabecular red bone marrow',
    biochemicalDetails:
      'Expresses CD34, CD133, c-Kit (CD117), lacking lineage-specific markers (Lin-). Capable of lifelong self-renewal and asymmetrical multilineage differentiation.',
    physiologicalFunction:
      'Differentiates into Common Myeloid Progenitor (CMP), then Megakaryocyte-Erythroid Progenitor (MEP), and committed Burst-Forming Unit-Erythroid (BFU-E).',
    clinicalRelevance:
      'Suppression or autoimmune destruction of HSCs causes Aplastic Anemia (pancytopenia with hypocellular fatty bone marrow). Treated with immunosuppression (ATG/cyclosporine) or allogeneic bone marrow transplant.',
    pathologySignificance:
      'Paroxysmal Nocturnal Hemoglobinuria (PIGA gene mutation in HSC) leads to clonal loss of GPI-anchored complement inhibitors CD55/CD59, causing episodic intravascular hemolysis.',
    referenceRange: 'Bone marrow cellularity: 100 - age ± 10% (adult normal 40–60%)',
    icmrAmbtag: 'Aplastic Anemia Tertiary Referral Protocol',
  },
  PROERYTHROBLAST: {
    id: 'PROERYTHROBLAST',
    name: 'Proerythroblast (Pronormoblast)',
    subheading: 'Day 1: Earliest Morphologically Committed Erythroid Precursor',
    anatomicalLocation: 'Erythroblastic islands in bone marrow around central nurse macrophage',
    biochemicalDetails:
      'Diameter 20–25 µm. Large round nucleus with fine uniform chromatin, 1–3 pale nucleoli, high N:C ratio (~8:1). Intensely basophilic cytoplasm due to high abundance of polyribosomes.',
    physiologicalFunction:
      'High-level transcription of globin genes (HBA, HBB) and transferrin receptor 1 (CD71). Responsive to erythropoietin (EPO) anti-apoptotic signaling.',
    clinicalRelevance:
      'Pure Red Cell Aplasia (Diamond-Blackfan, thymoma, Parvovirus B19) selectively targets proerythroblasts, causing acute cessation of erythropoiesis and reticulocytopenia.',
    pathologySignificance:
      'Giant proerythroblasts with viral intranuclear inclusions are pathognomonic of Parvovirus B19 infection during chronic hemolytic states (aplastic crisis).',
    referenceRange: '< 1% of total nucleated bone marrow cells',
    icmrAmbtag: 'Viral / Secondary Bone Marrow Failure Syndromes',
  },
  BASOPHILIC_NORMOBLAST: {
    id: 'BASOPHILIC_NORMOBLAST',
    name: 'Basophilic Normoblast',
    subheading: 'Day 2: Peak Ribosomal Globin Synthesis',
    anatomicalLocation: 'Mid-erythroblastic island adherent to macrophage VCAM-1',
    biochemicalDetails:
      'Diameter 16–18 µm. Chromatin begins condensing into coarse clumping ("wheel-spoke" or clock-face pattern). Nucleoli disappear. Cytoplasm remains deeply basophilic royal-blue.',
    physiologicalFunction:
      'Massive translation of α- and β-globin polypeptide chains on polyribosomes. Receptor-mediated endocytosis of diferric transferrin via clathrin-coated pits.',
    clinicalRelevance:
      'Iron deficiency slows hemoglobin assembly, triggering compensatory prolonging of proliferative mitotic divisions, yielding smaller daughter cells (microcytosis).',
    pathologySignificance:
      'Basophilic normoblasts are sensitive to folate/B12 deficiency, demonstrating megaloblastic nuclear chromatin dissociation (delicate fine chromatin despite mature cytoplasm).',
    referenceRange: '1–4% of nucleated bone marrow cells',
    icmrAmbtag: 'Nutritional Anemia Etiological Classification',
  },
  POLYCHROMATIC_NORMOBLAST: {
    id: 'POLYCHROMATIC_NORMOBLAST',
    name: 'Polychromatic Normoblast',
    subheading: 'Day 3: Hemoglobinization & Last Mitotic Stage',
    anatomicalLocation: 'Bone marrow erythroblastic island',
    biochemicalDetails:
      'Diameter 12–15 µm. Chromatin heavily condensed into distinct checkerboard clumps. N:C ratio falls to 4:1. Cytoplasm shifts to muddy gray-pink/lilac as pink eosinophilic hemoglobin accumulates alongside blue basophilic ribosomes.',
    physiologicalFunction:
      'Last stage capable of mitotic division. Critical checkpoint where hemoglobin concentration threshold triggers exit from the cell cycle and nuclear shutdown.',
    clinicalRelevance:
      'In thalassemias, excess unmatched globin chains (e.g. α-tetramers in β-thalassemia) precipitate, creating reactive oxygen species that induce premature apoptosis (ineffective erythropoiesis).',
    pathologySignificance:
      'Ineffective erythropoiesis in Beta-Thalassemia Major causes massive bone marrow expansion, "hair-on-end" skull radiograph, chipmunk facies, and extramedullary hepatosplenomegaly.',
    referenceRange: '5–10% of nucleated bone marrow cells',
    icmrAmbtag: 'Thalassemia Carrier Screening & Counseling',
  },
  ORTHOCHROMATIC_NORMOBLAST: {
    id: 'ORTHOCHROMATIC_NORMOBLAST',
    name: 'Orthochromatic Normoblast',
    subheading: 'Day 4: Nuclear Pyknosis & Active Extrusion',
    anatomicalLocation: 'Bone marrow sinusoidal margin adjacent to endothelial fenestrations',
    biochemicalDetails:
      'Diameter 10–12 µm. Nucleus is completely condensed, small, homogeneous, and ink-dot pyknotic with zero transcriptional activity. Cytoplasm is predominantly pink-orange (orthochromatic), resembling mature RBC.',
    physiologicalFunction:
      'Extrudes its condensed nucleus (karyorrhexis/enucleation) enveloped in a thin plasma membrane rim. The extruded pyknotic nucleus is phagocytosed and digested by the central nurse macrophage.',
    clinicalRelevance:
      'Presence of nucleated RBCs (normoblasts) on peripheral blood smear indicates severe bone marrow stress: leukoerythroblastic reaction (marrow fibrosis, metastatic cancer), severe hemolysis, or extreme hypoxia.',
    pathologySignificance:
      'Dyserythropoietic anemias and Myelodysplastic Syndromes (MDS) display binucleated, bridged, or lobulated orthochromatic normoblasts.',
    referenceRange: '5–10% of bone marrow cells | 0 / 100 WBCs in adult peripheral blood',
    icmrAmbtag: 'Peripheral Smear Leukoerythroblastic Veto Alert',
  },
  RETICULOCYTE: {
    id: 'RETICULOCYTE',
    name: 'Reticulocyte',
    subheading: 'Days 5–7: Anucleate Immature RBC with RNA Meshwork',
    anatomicalLocation: 'Bone marrow (2 days) → Peripheral blood (1–2 days)',
    biochemicalDetails:
      'Diameter 8–10 µm (slightly larger than mature RBC). Anucleate, containing residual ribosomal RNA network, mitochondria, and Golgi. Visualized via supravital staining (New Methylene Blue or Brilliant Cresyl Blue).',
    physiologicalFunction:
      'Synthesizes remaining ~20% of intracellular hemoglobin. Degrades residual organelles via autophagy and exosome expulsion while remodeling membrane surface area to achieve biconcave contour.',
    clinicalRelevance:
      'Reticulocyte count is the ultimate test of bone marrow erythropoietic response. Absolute Reticulocyte Count (ARC) > 100,000/µL or Reticulocyte Production Index (RPI) > 2 indicates hyperproliferative marrow (hemolysis, response to iron/B12). RPI < 2 in anemia indicates hypoproliferative marrow.',
    pathologySignificance:
      'Corrected Reticulocyte Count = Reticulocyte % × (Patient Hct / Normal Hct 45%). Essential to avoid misinterpreting high percentage caused simply by low total RBC denominator.',
    referenceRange: 'Reticulocyte count: 0.5–2.0% | Absolute count: 25,000–85,000/µL | RPI: 1.0',
    icmrAmbtag: 'AMB Treatment Response Monitoring at 3–4 Weeks Post-IFA',
  },
  PERIPHERAL_NORMOCYTE: {
    id: 'PERIPHERAL_NORMOCYTE',
    name: 'Normocytic Normochromic Smear',
    subheading: 'Standard Healthy Morphology (MCV 80–100 fL, MCH 27–33 pg)',
    anatomicalLocation: 'Peripheral venous and arterial circulation',
    biochemicalDetails:
      'Uniform discocytes 7.2–7.8 µm in diameter (approximately the size of a small resting lymphocyte nucleus). Pale central zone occupies middle 1/3 of cell. Lifespan ~120 days.',
    physiologicalFunction:
      'Circulates ~300 miles over its lifespan, maintaining laminar flow, rheology, and tissue perfusion without inciting platelet adhesion or endothelial activation.',
    clinicalRelevance:
      'Normocytic anemia differentials: Acute hemorrhage, Early Anemia of Chronic Disease (ACD/CKD), Hemolytic anemias, Hypothyroidism, Bone marrow infiltration, Hypersplenism.',
    pathologySignificance:
      'Normal morphology in early systemic illness; serum ferritin and serum creatinine help differentiate renal failure from occult bleeding.',
    referenceRange: 'Hb: ≥13.0 g/dL (M), ≥12.0 g/dL (F) | RBC Count: 4.5–5.9 M/µL (M), 4.1–5.1 M/µL (F)',
    icmrAmbtag: 'Baseline Healthy Target for Anemia Mukt Bharat',
  },
  MICROCYTE_HYPOCHROME: {
    id: 'MICROCYTE_HYPOCHROME',
    name: 'Microcytic Hypochromic Smear',
    subheading: 'Small, Pale RBCs (MCV < 80 fL, Central Pallor > 50%)',
    anatomicalLocation: 'Peripheral circulation in Iron Deficiency & Thalassemia',
    biochemicalDetails:
      'Cells < 6.5 µm in diameter. Central pallor expanded to > 50–75% of cell diameter ("annulocytes" / ring cells). Accompanied by pencil cells (cigar cells) and target cells (codocytes).',
    physiologicalFunction:
      'Substantially reduced oxygen-carrying capacity per cell, causing compensatory tachycardia, high cardiac output state, fatigue, and tissue hypoxia.',
    clinicalRelevance:
      'Etiologies: 1. Iron Deficiency Anemia (IDA: Ferritin < 15 µg/L, high TIBC, high RDW > 15%). 2. Beta-Thalassemia Trait (Normal ferritin, normal RDW, high RBC count > 5.5 M/µL, Mentzer index < 13). 3. Anemia of Chronic Disease (high ferritin, low TIBC). 4. Sideroblastic Anemia.',
    pathologySignificance:
      'Mentzer Index = MCV / RBC count. Mentzer < 13 strongly suggests Thalassemia Trait; Mentzer > 13 suggests Iron Deficiency Anemia.',
    referenceRange: 'MCV < 80 fL | MCH < 27 pg | MCHC < 32 g/dL | Ferritin < 15 µg/L',
    icmrAmbtag: 'AMB Primary Target: Nutritional Iron Deficiency Protocol',
  },
  MACROCYTE_OVAL: {
    id: 'MACROCYTE_OVAL',
    name: 'Macrocytic Megaloblastic Smear',
    subheading: 'Large Oval Macrocytes (MCV > 100 fL) & Hypersegmented PMNs',
    anatomicalLocation: 'Peripheral circulation in B12 / Folate deficiency',
    biochemicalDetails:
      'Large oval erythrocytes (> 9 µm diameter, macro-ovalocytes). Accompanied by pathognomonic hypersegmented neutrophils with ≥ 6 nuclear lobes, Howell-Jolly bodies, and teardrop cells.',
    physiologicalFunction:
      'Defective DNA synthesis (thymidine shortage) stalls cell division while RNA/protein synthesis continues unimpeded, producing abnormally large, structurally fragile cells prone to hemolysis.',
    clinicalRelevance:
      'Etiologies: Vitamin B12 deficiency (Pernicious anemia, ileal resection, strict veganism) and Folate deficiency (alcoholism, pregnancy, malnutrition, methotrexate). Vitamin B12 deficiency causes irreversible subacute combined degeneration (dorsal/lateral columns: ataxia, paresthesias, spasticity).',
    pathologySignificance:
      'Always check B12 level before administering folate! Giving folate alone in B12 deficiency corrects the hematologic smear but precipitates rapid irreversible spinal cord demyelination ("folate trap").',
    referenceRange: 'MCV > 100 fL | Serum B12: 200–900 pg/mL | Serum Folate: > 4.0 ng/mL',
    icmrAmbtag: 'AMB Vitamin B12 & Folic Acid Fortification Program',
  },
  SICKLE_CELL: {
    id: 'SICKLE_CELL',
    name: 'Sickle Cell Anemia (Drepanocyte)',
    subheading: 'HbS Polymerization, Crescent RBCs & Vaso-Occlusion',
    anatomicalLocation: 'Microcirculation in low pO2, low pH, or dehydration',
    biochemicalDetails:
      'Missense mutation in HBB: Glu6Val on chromosome 11. Deoxygenated HbS polymerizes into rigid 14-strand helical fibers that distort RBCs into elongated, crescent-shaped drepanocytes.',
    physiologicalFunction:
      'Sickled RBCs lose deformability, adhere abnormally to vascular endothelium, cause microvascular occlusions (vaso-occlusive crisis), and undergo severe intravascular/extravascular hemolysis (RBC lifespan drops to 10–20 days).',
    clinicalRelevance:
      'Complications: Vaso-occlusive bone pain crises, Acute Chest Syndrome (leading cause of mortality), stroke, dactylitis, splenic sequestration, autosplenectomy leading to Encapsulated bacteria sepsis (Pneumococcus).',
    pathologySignificance:
      'Peripheral smear displays irreversible sickled cells, target cells, Howell-Jolly bodies (functional asplenia), nucleated RBCs, and polychromasia.',
    referenceRange: 'Hb electrophoresis: HbS > 80%, HbF variable, HbA 0% (in homozygous SS)',
    icmrAmbtag: 'National Sickle Cell Anemia Elimination Mission 2047',
  },
  EPO_RECEPTOR_AXIS: {
    id: 'EPO_RECEPTOR_AXIS',
    name: 'Renal EPO Oxygen Sensor Axis',
    subheading: 'Endocrine Hypoxia Feedback (HIF-1α/2α → EPO → EpoR)',
    anatomicalLocation: 'Peritubular interstitial fibroblasts of renal cortex',
    biochemicalDetails:
      '30.4 kDa heavily glycosylated hormone (165 amino acids). Regulated by Hypoxia-Inducible Factor 2α (HIF-2α). In normoxia, HIF-2α is hydroxylated by prolyl hydroxylases (PHD) and degraded via VHL ubiquitin ligase. In hypoxia, HIF-2α stabilizes, translocating to nucleus to drive EPO gene transcription.',
    physiologicalFunction:
      'Circulates to bone marrow, binds dimeric Erythropoietin Receptor (EpoR) on CFU-E and proerythroblasts, activating JAK2 tyrosine kinase and STAT5 phosphorylation. Inhibits apoptosis and promotes survival/differentiation of erythroid progenitors.',
    clinicalRelevance:
      'Renal failure causes severe normocytic normochromic anemia due to EPO deficiency (treated with recombinant EPO or darbepoetin). Polycythemia vera is driven by autonomous JAK2-V617F mutation independent of EPO (low serum EPO).',
    pathologySignificance:
      'Novel oral HIF-prolyl hydroxylase inhibitors (e.g. Roxadustat, Vadadustat) stimulate endogenous EPO production in chronic kidney disease.',
    referenceRange: 'Serum EPO: 4.0–24.0 mIU/mL in healthy individuals',
    icmrAmbtag: 'AMB Chronic Kidney Disease & Non-Nutritional Anemia Triage',
  },
};

export const ErythropoiesisAnemiaDiagram: React.FC<ErythropoiesisAnemiaDiagramProps> = ({
  hemoglobinGdl = 13.5,
  onHemoglobinChange,
  selectedStructureId,
  onSelectStructure,
  demographic = 'ADULT_MALE',
  initialViewMode = 'BIOCHEMISTRY',
  initialMorphology = 'NORMOCYTIC',
  onMorphologyChange,
  riskLevel,
  highlightTargets = [],
  className = '',
  compact = false,
  patientWeightKg = 60,
  onEmergencyVetoTriggered,
}) => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const baseId = useId();

  // Internal interactive state
  const [activeTab, setActiveTab] = useState<AnemiaViewMode>(initialViewMode);
  const [internalSelected, setInternalSelected] = useState<ErythrocyteTarget>('RBC_CROSS_SECTION');
  const [selectedDemographic, setSelectedDemographic] = useState<DemographicGroup>(demographic);
  const [internalHb, setInternalHb] = useState<number>(hemoglobinGdl);
  const [patientWeight, setPatientWeight] = useState<number>(patientWeightKg);
  const [internalMorphology, setInternalMorphology] = useState<SmearMorphologyType>(initialMorphology);

  // Biochemistry interactive state
  const [o2State, setO2State] = useState<'R_STATE' | 'T_STATE'>('R_STATE');
  const [bohrShift, setBohrShift] = useState<'NORMAL' | 'RIGHT_SHIFT' | 'LEFT_SHIFT'>('NORMAL');
  const [microscopeZoom, setMicroscopeZoom] = useState<'100X' | '40X'>('100X');

  const currentHb = onHemoglobinChange ? hemoglobinGdl : internalHb;
  const selectedMorphology = onMorphologyChange ? initialMorphology : internalMorphology;

  const activeStructure = selectedStructureId ?? internalSelected;
  const currentDetail = STRUCTURE_DATA[activeStructure] || STRUCTURE_DATA.RBC_CROSS_SECTION;

  const isHighlighted = (id: ErythrocyteTarget) => highlightTargets.includes(id);

  // WHO & ICMR Hemoglobin Risk Stratification
  const getAnemiaCategory = (hb: number, demo: DemographicGroup) => {
    let severeThreshold = 8.0;
    let moderateMin = 8.0;
    let moderateMax = 10.9;
    let mildMin = 11.0;
    let mildMax = 12.9;

    if (demo === 'ADULT_FEMALE') {
      mildMax = 11.9;
    } else if (demo === 'PREGNANT_FEMALE') {
      severeThreshold = 7.0;
      moderateMin = 7.0;
      moderateMax = 9.9;
      mildMin = 10.0;
      mildMax = 10.9;
    } else if (demo === 'CHILD') {
      mildMax = 11.4;
    }

    if (hb < 6.5) {
      return {
        category: 'CRITICAL_VETO',
        label: 'Critical Decompensated (Veto)',
        color: '#dc2626',
        bg: 'bg-rose-50',
        border: 'border-rose-400',
        text: 'text-rose-800',
        transfusionRequired: true,
        urgency: 'IMMEDIATE CLINICAL VETO',
      };
    }
    if (hb < severeThreshold) {
      return {
        category: 'SEVERE',
        label: 'Severe Anemia',
        color: '#dc2626',
        bg: 'bg-rose-50',
        border: 'border-rose-300',
        text: 'text-rose-800',
        transfusionRequired: hb < 7.0,
        urgency: 'URGENT PARENTERAL / HOSPITALIZATION',
      };
    }
    if (hb <= moderateMax && hb >= moderateMin) {
      return {
        category: 'MODERATE',
        label: 'Moderate Anemia',
        color: '#d97706',
        bg: 'bg-amber-50',
        border: 'border-amber-300',
        text: 'text-amber-800',
        transfusionRequired: false,
        urgency: 'HIGH-DOSE ORAL IFA / FCM WORKUP',
      };
    }
    if (hb <= mildMax && hb >= mildMin) {
      return {
        category: 'MILD',
        label: 'Mild Anemia',
        color: '#b45309',
        bg: 'bg-yellow-50',
        border: 'border-yellow-300',
        text: 'text-yellow-900',
        transfusionRequired: false,
        urgency: 'ORAL IFA 6-6-6 PROPHYLAXIS',
      };
    }
    return {
      category: 'NORMAL',
      label: 'Normal Hemoglobin',
      color: '#059669',
      bg: 'bg-emerald-50',
      border: 'border-emerald-300',
      text: 'text-emerald-800',
      transfusionRequired: false,
      urgency: 'ADEQUATE OXYGEN TRANSPORT',
    };
  };

  const status = getAnemiaCategory(currentHb, selectedDemographic);
  const effectiveRiskLevel =
    riskLevel ??
    (status.category === 'CRITICAL_VETO' || status.category === 'SEVERE'
      ? 'CRITICAL'
      : status.category === 'MODERATE'
        ? 'ELEVATED'
        : 'LOW');

  // Ganzoni Formula for Total Iron Deficit
  // Iron Deficit (mg) = Body Weight (kg) × (Target Hb - Actual Hb) × 2.4 + Depot Iron (500 mg)
  const targetHb = selectedDemographic === 'ADULT_MALE' ? 15.0 : selectedDemographic === 'PREGNANT_FEMALE' ? 12.0 : 14.0;
  const hbDeficit = Math.max(0, targetHb - currentHb);
  const ganzoniIronDeficitMg = Math.round(patientWeight * hbDeficit * 2.4 + 500);
  const fcmVials500mg = Math.ceil(ganzoniIronDeficitMg / 500);

  // Dynamic central pallor radius calculation (normal 33% up to >65% in severe anemia)
  const pallorExpansionFactor = Math.min(0.72, Math.max(0.30, 0.33 + (14.0 - Math.min(currentHb, 14.0)) * 0.045));
  const rbcRedFill = currentHb >= 12.0 ? '#c5221f' : currentHb >= 9.0 ? '#d9383a' : currentHb >= 7.0 ? '#e25c5f' : '#f08083';

  // Oxygen delivery estimation
  // CaO2 = 1.34 × Hb × SaO2 + 0.0031 × PaO2 (mL O2/dL blood)
  const estimatedSaO2 = o2State === 'R_STATE' ? (bohrShift === 'RIGHT_SHIFT' ? 0.94 : 0.98) : 0.75;
  const cao2 = ((1.34 * currentHb * estimatedSaO2) + (0.0031 * 95)).toFixed(1);

  const handleStructureClick = (id: ErythrocyteTarget) => {
    setInternalSelected(id);
    onSelectStructure?.(id);
  };

  const handleMorphologySelect = (morph: SmearMorphologyType) => {
    setInternalMorphology(morph);
    onMorphologyChange?.(morph);
  };

  const handleHbChange = (newVal: number) => {
    setInternalHb(newVal);
    onHemoglobinChange?.(newVal);
    if (newVal < 6.5) {
      onEmergencyVetoTriggered?.({
        hb: newVal,
        severity: 'CRITICAL_VETO',
        recommendation:
          'EMERGENCY VETO TRIGGERED: Hemoglobin < 6.5 g/dL. Immediate PRBC crossmatch and transfusion protocol.',
      });
    }
  };

  return (
    <div
      className={`bg-white text-zinc-950 rounded-2xl border border-zinc-200 shadow-sm flex flex-col overflow-hidden font-sans ${className}`}
      aria-label="Interactive Erythropoiesis and Oxygen Transport Medical Visualization"
    >
      {/* Top Clinical Header Bar */}
      <div className="bg-zinc-50/90 border-b border-zinc-200 px-4 py-3.5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-zinc-950 flex items-center justify-center text-white shadow-xs">
              <Droplet className={`w-5 h-5 text-rose-400 ${!prefersReducedMotion ? 'animate-pulse' : ''}`} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold tracking-tight text-zinc-950">
                  Erythropoiesis &amp; Hemoglobin Architecture
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-zinc-950 text-white font-semibold tracking-wide">
                  WHO / ICMR AMB
                </span>
              </div>
              <p className="text-[11px] text-zinc-600 mt-0.5">
                Interactive Cytology, Globin Biochemistry &amp; Peripheral Blood Smear Engine
              </p>
            </div>
          </div>

          {/* Global Mode Switcher */}
          <div
            role="tablist"
            aria-label="Hematology visualization modes"
            className="flex flex-wrap items-center gap-1 bg-zinc-100 p-1 rounded-xl border border-zinc-200"
          >
            <button
              role="tab"
              aria-selected={activeTab === 'BIOCHEMISTRY'}
              type="button"
              onClick={() => setActiveTab('BIOCHEMISTRY')}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'BIOCHEMISTRY'
                  ? 'bg-zinc-950 text-white shadow-xs'
                  : 'text-zinc-700 hover:text-zinc-950 hover:bg-white'
              }`}
            >
              <Dna className="w-3.5 h-3.5 shrink-0" />
              <span>Biochemistry</span>
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'ERYTHROPOIESIS'}
              type="button"
              onClick={() => setActiveTab('ERYTHROPOIESIS')}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'ERYTHROPOIESIS'
                  ? 'bg-zinc-950 text-white shadow-xs'
                  : 'text-zinc-700 hover:text-zinc-950 hover:bg-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Bone Marrow</span>
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'SMEAR_MORPHOLOGY'}
              type="button"
              onClick={() => setActiveTab('SMEAR_MORPHOLOGY')}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'SMEAR_MORPHOLOGY'
                  ? 'bg-zinc-950 text-white shadow-xs'
                  : 'text-zinc-700 hover:text-zinc-950 hover:bg-white'
              }`}
            >
              <Microscope className="w-3.5 h-3.5 shrink-0" />
              <span>Blood Smear</span>
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'RISK_STRATIFICATION'}
              type="button"
              onClick={() => setActiveTab('RISK_STRATIFICATION')}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'RISK_STRATIFICATION'
                  ? 'bg-zinc-950 text-white shadow-xs'
                  : 'text-zinc-700 hover:text-zinc-950 hover:bg-white'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>WHO &amp; ICMR AMB</span>
            </button>
          </div>
        </div>
      </div>

      {/* Emergency Transfusion Clinical Veto Banner (Critical Safety) */}
      {status.category === 'CRITICAL_VETO' && (
        <div
          role="alert"
          className="bg-rose-50 border-b border-rose-300 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-rose-950"
        >
          <div className="flex items-start sm:items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5 sm:mt-0" />
            <div className="text-xs leading-relaxed">
              <span className="font-extrabold tracking-wide uppercase text-rose-800 mr-2">
                CRITICAL TRANSFUSION VETO (Hb &lt; 6.5 g/dL)
              </span>
              <span className="text-rose-900 font-medium">
                Decompensated severe anemia with tissue hypoxia. Urgent Type &amp; Screen, 2 units PRBC crossmatch.
                Bypasses routine kiosk queue.
              </span>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider shrink-0">
            EMERGENCY ADMIT
          </span>
        </div>
      )}

      {/* Main Interactive Canvas & Layout */}
      <div className="p-4 flex flex-col gap-4">
        {/* Quick HUD Strip */}
        <div className="bg-white rounded-xl p-3 border border-zinc-200 flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-zinc-950 text-white px-2.5 py-1 rounded-lg">
              <span className="text-zinc-400 text-[10px] uppercase tracking-wider font-semibold">Hb</span>
              <span className="font-mono font-bold text-sm">{currentHb.toFixed(1)} g/dL</span>
            </div>
            <div className="flex items-center gap-1.5 bg-zinc-50 border border-zinc-200 px-2.5 py-1 rounded-lg">
              <span className="text-zinc-500 text-[11px] font-medium">CaO2:</span>
              <span className="font-mono font-bold text-zinc-950">{cao2} mL/dL</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-500 font-medium">WHO Status:</span>
              <span
                className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] border ${status.bg} ${status.border} ${status.text}`}
              >
                {status.label}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-500 font-medium">Risk:</span>
              <span
                className={`px-2 py-0.5 rounded-full font-bold text-[11px] border ${
                  effectiveRiskLevel === 'CRITICAL'
                    ? 'bg-rose-50 border-rose-300 text-rose-800'
                    : effectiveRiskLevel === 'ELEVATED' || effectiveRiskLevel === 'MODERATE'
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                }`}
              >
                {effectiveRiskLevel}
              </span>
            </div>
          </div>

          {/* Demographic dropdown */}
          <div className="flex items-center gap-2">
            <label htmlFor={`${baseId}-demographic-select`} className="text-zinc-600 text-[11px] font-semibold">
              Cohort:
            </label>
            <select
              id={`${baseId}-demographic-select`}
              value={selectedDemographic}
              onChange={(e) => setSelectedDemographic(e.target.value as DemographicGroup)}
              className="min-h-[36px] bg-zinc-50 border border-zinc-300 rounded-lg px-2.5 py-1 text-[11px] text-zinc-900 font-semibold focus:outline-none focus:ring-2 focus:ring-zinc-900 cursor-pointer"
            >
              <option value="ADULT_MALE">Adult Male (≥13.0)</option>
              <option value="ADULT_FEMALE">Adult Female (≥12.0)</option>
              <option value="PREGNANT_FEMALE">Pregnant (≥11.0)</option>
              <option value="CHILD">Child 5–11y (≥11.5)</option>
            </select>
          </div>
        </div>

        {/* Visual Stage Container (Clean White-First Clinical Frame) */}
        <div className="bg-zinc-50/80 border border-zinc-200 rounded-2xl p-3.5 flex flex-col justify-center overflow-hidden">
          {activeTab === 'BIOCHEMISTRY' && (
            <BiochemistryCanvas
              baseId={baseId}
              currentHb={currentHb}
              o2State={o2State}
              setO2State={setO2State}
              bohrShift={bohrShift}
              setBohrShift={setBohrShift}
              pallorFactor={pallorExpansionFactor}
              rbcColor={rbcRedFill}
              activeTarget={activeStructure}
              onSelectTarget={handleStructureClick}
              reducedMotion={prefersReducedMotion}
            />
          )}

          {activeTab === 'ERYTHROPOIESIS' && (
            <ErythropoiesisCanvas
              baseId={baseId}
              activeTarget={activeStructure}
              onSelectTarget={handleStructureClick}
              reducedMotion={prefersReducedMotion}
            />
          )}

          {activeTab === 'SMEAR_MORPHOLOGY' && (
            <SmearMorphologyCanvas
              baseId={baseId}
              selectedMorphology={selectedMorphology}
              onSelectMorphology={handleMorphologySelect}
              zoom={microscopeZoom}
              setZoom={setMicroscopeZoom}
              activeTarget={activeStructure}
              onSelectTarget={handleStructureClick}
            />
          )}

          {activeTab === 'RISK_STRATIFICATION' && (
            <RiskStratificationCanvas
              baseId={baseId}
              currentHb={currentHb}
              onHbChange={handleHbChange}
              demographic={selectedDemographic}
              status={status}
              patientWeight={patientWeight}
              setPatientWeight={setPatientWeight}
              ganzoniDeficit={ganzoniIronDeficitMg}
              fcmVials={fcmVials500mg}
            />
          )}
        </div>

        {/* Interactive Hb Slider Control Tray */}
        <div className="bg-white rounded-xl p-3.5 border border-zinc-200 flex flex-col gap-2.5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-zinc-900 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-zinc-700" />
              Live Hemoglobin (Hb) Calibration Slider
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: 'Normal (14.0)', val: 14.0 },
                { label: 'Mild (11.5)', val: 11.5 },
                { label: 'Moderate (9.2)', val: 9.2 },
                { label: 'Severe (7.2)', val: 7.2 },
                { label: 'Critical Veto (5.8)', val: 5.8 },
              ].map((preset) => {
                const isActive = Math.abs(currentHb - preset.val) < 0.05;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleHbChange(preset.val)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      isActive
                        ? preset.val < 6.5
                          ? 'bg-rose-600 border-rose-700 text-white shadow-2xs'
                          : 'bg-zinc-950 border-zinc-950 text-white shadow-2xs'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-800 hover:bg-zinc-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono text-rose-700 font-bold shrink-0">4.0 g/dL</span>
            <input
              type="range"
              min="4.0"
              max="18.0"
              step="0.1"
              value={currentHb}
              onChange={(e) => handleHbChange(parseFloat(e.target.value))}
              className="w-full h-2 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-zinc-950"
              aria-label="Adjust patient hemoglobin level in grams per deciliter"
            />
            <span className="text-[11px] font-mono text-emerald-700 font-bold shrink-0">18.0 g/dL</span>
          </div>
        </div>

        {/* Bottom: Clinical Inspector & Knowledge Dossier */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          {/* Active Structure Card (7 cols) */}
          <div className="md:col-span-7 bg-white border border-zinc-200 rounded-2xl p-4 flex flex-col gap-3 shadow-2xs">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-200 pb-3">
              <div className="min-w-0 flex-1">
                <span className="inline-block text-[10px] uppercase font-mono tracking-wider px-2 py-0.5 rounded-md bg-zinc-950 text-white font-semibold">
                  {currentDetail.icmrAmbtag}
                </span>
                <h3 className="text-base font-bold text-zinc-950 mt-1.5 leading-snug">{currentDetail.name}</h3>
                <p className="text-xs text-zinc-600">{currentDetail.subheading}</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-900 shrink-0">
                <Droplets className="w-4 h-4" />
              </div>
            </div>

            {/* Anatomical & Cytological Location */}
            <div className="text-xs space-y-1">
              <span className="text-zinc-800 font-bold block text-[11px]">Anatomical Localization</span>
              <p className="text-zinc-900 bg-zinc-50 p-2.5 rounded-lg border border-zinc-200 font-mono text-[11px] leading-relaxed">
                {currentDetail.anatomicalLocation}
              </p>
            </div>

            {/* Biochemical & Molecular Specs */}
            <div className="text-xs space-y-1">
              <span className="text-zinc-800 font-bold block text-[11px]">Biochemical &amp; Molecular Details</span>
              <p className="text-zinc-700 leading-relaxed text-[11px] bg-zinc-50 p-2.5 rounded-lg border border-zinc-200">
                {currentDetail.biochemicalDetails}
              </p>
            </div>

            {/* Physiological Function */}
            <div className="text-xs space-y-1">
              <span className="text-zinc-800 font-bold block text-[11px]">Physiological Transport Function</span>
              <p className="text-zinc-700 leading-relaxed text-[11px] bg-zinc-50 p-2.5 rounded-lg border border-zinc-200">
                {currentDetail.physiologicalFunction}
              </p>
            </div>

            {/* Clinical & Pathology Significance */}
            <div className="text-xs space-y-1">
              <span className="text-amber-900 font-bold text-[11px] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                Clinical Pathology &amp; Veto Relevance
              </span>
              <p className="text-amber-950 leading-relaxed text-[11px] bg-amber-50/70 p-2.5 rounded-lg border border-amber-200">
                {currentDetail.pathologySignificance}
              </p>
            </div>

            {/* Reference Range */}
            <div className="mt-1 pt-2.5 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="text-zinc-600 font-semibold">Standard Normative Range:</span>
              <span className="font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-bold">
                {currentDetail.referenceRange}
              </span>
            </div>
          </div>

          {/* Quick Selection Drawer for Substructures (5 cols) */}
          {!compact && (
            <div className="md:col-span-5 bg-white border border-zinc-200 rounded-2xl p-4 flex flex-col gap-2.5 shadow-2xs">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-2.5">
                <span className="text-xs font-bold text-zinc-950 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-zinc-700" />
                  Morphologic Sub-Structure Inspector
                </span>
                <span className="text-[10px] font-mono text-zinc-500">
                  {Object.keys(STRUCTURE_DATA).length} Structures
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-1.5 max-h-[420px] overflow-y-auto pr-1">
                {Object.values(STRUCTURE_DATA).map((item) => {
                  const isSelected = item.id === activeStructure;
                  const isTargetHighlighted = isHighlighted(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleStructureClick(item.id)}
                      className={`min-h-[44px] text-left px-3 py-2 rounded-xl text-[11px] transition-all flex flex-col justify-center cursor-pointer ${
                        isSelected
                          ? 'bg-zinc-950 border border-zinc-950 text-white font-semibold shadow-xs'
                          : isTargetHighlighted
                            ? 'bg-amber-50 border border-amber-300 text-amber-950 hover:bg-amber-100/70'
                            : 'bg-zinc-50 border border-zinc-200 text-zinc-900 hover:bg-zinc-100'
                      }`}
                    >
                      <span className="font-bold leading-snug">{item.name}</span>
                      <span className={`text-[10px] leading-snug mt-0.5 ${isSelected ? 'text-zinc-300' : 'text-zinc-500'}`}>
                        {item.subheading}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Subcomponent 1: Biochemistry & 3D Biconcave Erythrocyte Canvas             */
/* -------------------------------------------------------------------------- */
interface BiochemistryCanvasProps {
  baseId: string;
  currentHb: number;
  o2State: 'R_STATE' | 'T_STATE';
  setO2State: (state: 'R_STATE' | 'T_STATE') => void;
  bohrShift: 'NORMAL' | 'RIGHT_SHIFT' | 'LEFT_SHIFT';
  setBohrShift: (shift: 'NORMAL' | 'RIGHT_SHIFT' | 'LEFT_SHIFT') => void;
  pallorFactor: number;
  rbcColor: string;
  activeTarget: ErythrocyteTarget;
  onSelectTarget: (id: ErythrocyteTarget) => void;
  reducedMotion: boolean;
}

const BiochemistryCanvas: React.FC<BiochemistryCanvasProps> = ({
  baseId,
  currentHb,
  o2State,
  setO2State,
  bohrShift,
  setBohrShift,
  pallorFactor,
  rbcColor,
  activeTarget,
  onSelectTarget,
  reducedMotion,
}) => {
  return (
    <div className="w-full flex flex-col gap-3">
      {/* Top Interactive Mode Controls for Biochemistry */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-zinc-600 text-[11px] font-semibold">Allosteric State:</span>
          <button
            type="button"
            onClick={() => setO2State(o2State === 'R_STATE' ? 'T_STATE' : 'R_STATE')}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer ${
              o2State === 'R_STATE'
                ? 'bg-zinc-950 border-zinc-950 text-white shadow-2xs'
                : 'bg-white border-zinc-300 text-zinc-900 hover:bg-zinc-100'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-rose-400" />
            <span>{o2State === 'R_STATE' ? 'R-State (Relaxed / Oxy-Hb)' : 'T-State (Tense / Deoxy-Hb)'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-white border border-zinc-200 p-1 rounded-xl">
          <span className="text-zinc-500 text-[11px] font-semibold px-2">Bohr Shift:</span>
          <button
            type="button"
            onClick={() => setBohrShift('NORMAL')}
            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
              bohrShift === 'NORMAL' ? 'bg-zinc-950 text-white' : 'text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            Normal (pH 7.4)
          </button>
          <button
            type="button"
            onClick={() => setBohrShift('RIGHT_SHIFT')}
            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
              bohrShift === 'RIGHT_SHIFT' ? 'bg-amber-600 text-white' : 'text-zinc-700 hover:bg-zinc-100'
            }`}
            title="Right shift: Low pH (acidosis), High pCO2, High 2,3-BPG, Fever"
          >
            Right (Unloading)
          </button>
          <button
            type="button"
            onClick={() => setBohrShift('LEFT_SHIFT')}
            className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
              bohrShift === 'LEFT_SHIFT' ? 'bg-emerald-700 text-white' : 'text-zinc-700 hover:bg-zinc-100'
            }`}
            title="Left shift: Alkalosis, Hypothermia, Low 2,3-BPG, Fetal HbF"
          >
            Left (Loading)
          </button>
        </div>
      </div>

      {/* SVG Canvas for 3D RBC Cutaway, Tetramer & O2 Curve */}
      <div className="rounded-xl border border-zinc-200 bg-white p-2 overflow-hidden">
        <svg
          viewBox="0 0 920 450"
          className="w-full h-auto select-none"
          role="graphics-document"
          aria-label="Erythrocyte cross section, hemoglobin tetramer and cooperative O2 curve"
        >
          <defs>
            {/* Gradients for 3D Biconcave Red Blood Cell */}
            <radialGradient id={`${baseId}-rbc-lighting`} cx="45%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#ff7b7b" />
              <stop offset="35%" stopColor={rbcColor} />
              <stop offset="85%" stopColor="#881337" />
              <stop offset="100%" stopColor="#4c0519" />
            </radialGradient>

            <radialGradient id={`${baseId}-central-pallor`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity={currentHb < 8 ? '0.92' : '0.68'} />
              <stop offset="45%" stopColor="#fecdd3" stopOpacity="0.45" />
              <stop offset="100%" stopColor={rbcColor} stopOpacity="0.0" />
            </radialGradient>

            {/* Globin Chain Gradients */}
            <linearGradient id={`${baseId}-alpha-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#14b8a6" />
              <stop offset="100%" stopColor="#0f766e" />
            </linearGradient>

            <linearGradient id={`${baseId}-beta-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#3730a3" />
            </linearGradient>

            {/* Heme Ring Gradient */}
            <linearGradient id={`${baseId}-heme-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="50%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </linearGradient>

            {/* Subtle Blueprint Grid */}
            <pattern id={`${baseId}-grid`} width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#f4f4f5" strokeWidth="1" />
            </pattern>

            {/* Shadow filter */}
            <filter id={`${baseId}-glow`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#e11d48" floodOpacity="0.45" />
            </filter>
          </defs>

          {/* Clean Light Clinical Plate Background */}
          <rect x="6" y="6" width="908" height="438" rx="14" fill={`url(#${baseId}-grid)`} stroke="#e4e4e7" />

          {/* ============================================================= */}
          {/* PANEL 1: Left Pane - 3D Biconcave Erythrocyte Cross Section   */}
          {/* ============================================================= */}
          <g id="rbc-3d-model" transform="translate(225, 225)">
            {/* Section Title Pill */}
            <rect x="-150" y="-198" width="300" height="26" rx="8" fill="#09090b" />
            <text x="0" y="-181" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">
              3D Biconcave Erythrocyte Cutaway
            </text>

            {/* Ground Shadow */}
            <ellipse cx="0" cy="82" rx="135" ry="18" fill="#18181b" opacity="0.12" />

            {/* Biconcave Disc Top Surface */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectTarget('RBC_CROSS_SECTION')}
            >
              {/* Outer Rim Discocyte 3D Torus */}
              <path
                d="M -140,-20 C -140,-95 140,-95 140,-20 C 140,55 -140,55 -140,-20 Z"
                fill={`url(#${baseId}-rbc-lighting)`}
                stroke={activeTarget === 'RBC_CROSS_SECTION' ? '#09090b' : '#be123c'}
                strokeWidth={activeTarget === 'RBC_CROSS_SECTION' ? '3' : '1.5'}
                filter={activeTarget === 'RBC_CROSS_SECTION' ? `url(#${baseId}-glow)` : undefined}
              />

              {/* Central Biconcave Depression (Pallor dynamically expands with anemia) */}
              <ellipse
                cx="0"
                cy="-20"
                rx={128 * pallorFactor}
                ry={52 * pallorFactor}
                fill={`url(#${baseId}-central-pallor)`}
              />

              {/* Biconcave Cross-Section Cutaway (Front Quadrant Slice) */}
              <path
                d="M -138,-18 C -110,35 -50,60 0,60 C 50,60 110,35 138,-18 C 110,10 60,25 0,25 C -60,25 -110,10 -138,-18 Z"
                fill="#881337"
                stroke="#fb7185"
                strokeWidth="1.2"
                opacity="0.96"
              />
            </g>

            {/* Metric Dimensions & Calipers (Zero clipping) */}
            <g>
              {/* Diameter caliper (7.8 µm) */}
              <line x1="-140" y1="-112" x2="140" y2="-112" stroke="#52525b" strokeWidth="1.2" strokeDasharray="4 3" />
              <line x1="-140" y1="-106" x2="-140" y2="-118" stroke="#09090b" strokeWidth="1.8" />
              <line x1="140" y1="-106" x2="140" y2="-118" stroke="#09090b" strokeWidth="1.8" />
              <text x="0" y="-124" fill="#09090b" fontSize="11" textAnchor="middle" fontFamily="monospace" fontWeight="bold">
                Diameter: 7.8 µm (MCV 80–100 fL)
              </text>

              {/* Central Pallor Proportion Pill */}
              <rect x="-92" y="-32" width="184" height="22" rx="11" fill="#09090b" opacity="0.72" />
              <text x="0" y="-17" fill="#ffffff" fontSize="10" textAnchor="middle" fontWeight="bold">
                {currentHb < 8.0 ? 'Hypochromic Pallor > 60%' : 'Central Pallor 1/3 (2.5 µm)'}
              </text>

              {/* Dimple Callout (bottom-left, safely inside viewBox) */}
              <line x1="-105" y1="20" x2="-135" y2="96" stroke="#52525b" strokeWidth="1.2" strokeDasharray="2 2" />
              <rect x="-195" y="96" width="122" height="22" rx="6" fill="#fafafa" stroke="#d4d4d8" />
              <text x="-134" y="111" fill="#18181b" fontSize="10" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                0.8 µm dimple
              </text>

              {/* Rim Thickness Callout (bottom-right, safely left of divider) */}
              <line x1="115" y1="-4" x2="138" y2="96" stroke="#52525b" strokeWidth="1.2" strokeDasharray="2 2" />
              <rect x="82" y="96" width="112" height="22" rx="6" fill="#fafafa" stroke="#d4d4d8" />
              <text x="138" y="111" fill="#18181b" fontSize="10" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                2.5 µm rim
              </text>
            </g>

            {/* Submembranous Spectrin Cytoskeletal Lattice Callout */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectTarget('SPECTRIN_MEMBRANE')}
              transform="translate(0, 146)"
            >
              <rect
                x="-145"
                y="0"
                width="290"
                height="48"
                rx="10"
                fill={activeTarget === 'SPECTRIN_MEMBRANE' ? '#09090b' : '#fafafa'}
                stroke={activeTarget === 'SPECTRIN_MEMBRANE' ? '#09090b' : '#d4d4d8'}
                strokeWidth="1.5"
              />
              <path
                d="M -125,18 L -115,10 L -105,18 L -95,10 L -85,18 L -75,10 L -65,18"
                fill="none"
                stroke="#0284c7"
                strokeWidth="2.5"
                strokeDasharray="4 2"
                className={!reducedMotion ? 'animate-pulse' : ''}
              />
              <circle cx="-95" cy="10" r="3.5" fill="#f59e0b" />
              <text
                x="28"
                y="20"
                fill={activeTarget === 'SPECTRIN_MEMBRANE' ? '#ffffff' : '#09090b'}
                fontSize="10.5"
                fontWeight="bold"
                textAnchor="middle"
              >
                Spectrin-Ankyrin Lattice
              </text>
              <text
                x="28"
                y="35"
                fill={activeTarget === 'SPECTRIN_MEMBRANE' ? '#a1a1aa' : '#52525b'}
                fontSize="9.5"
                fontFamily="monospace"
                textAnchor="middle"
              >
                Elastic Shear Deformability (Click to inspect)
              </text>
            </g>
          </g>

          {/* Clean Divider Bar */}
          <line x1="448" y1="20" x2="448" y2="430" stroke="#e4e4e7" strokeWidth="1.5" strokeDasharray="4 4" />

          {/* ============================================================= */}
          {/* PANEL 2: Right Top - Hemoglobin Quaternary Tetramer (α2β2)    */}
          {/* ============================================================= */}
          <g id="hemoglobin-tetramer">
            <rect x="464" y="18" width="436" height="210" rx="12" fill="#fafafa" stroke="#e4e4e7" strokeWidth="1.2" />
            <text x="480" y="40" fill="#09090b" fontSize="12" fontWeight="bold">
              Hemoglobin A (α2β2) Tetramer
            </text>
            <rect x="752" y="24" width="134" height="22" rx="6" fill="#09090b" />
            <text x="819" y="39" fill="#ffffff" fontSize="9.5" fontWeight="bold" textAnchor="middle">
              {o2State === 'R_STATE' ? 'R-STATE (OXY-HB)' : 'T-STATE (DEOXY)'}
            </text>

            <g transform="translate(682, 134)">
              {/* Subunit α1 (Alpha Globin 1 - Teal) */}
              <g
                className="cursor-pointer"
                onClick={() => onSelectTarget('ALPHA_GLOBIN')}
                transform="translate(-48, -32)"
              >
                <circle
                  cx="0"
                  cy="0"
                  r="33"
                  fill={`url(#${baseId}-alpha-grad)`}
                  stroke={activeTarget === 'ALPHA_GLOBIN' ? '#09090b' : '#0d9488'}
                  strokeWidth={activeTarget === 'ALPHA_GLOBIN' ? '3' : '1.5'}
                />
                <rect x="-10" y="-10" width="20" height="20" rx="4" fill={`url(#${baseId}-heme-grad)`} transform="rotate(45)" />
                <circle cx="0" cy="0" r="5" fill="#fef08a" />
                <text x="0" y="3.5" fill="#042f2e" fontSize="8.5" fontWeight="bold" textAnchor="middle">Fe²⁺</text>
                <text x="0" y="-17" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">α1</text>
              </g>

              {/* Subunit α2 (Alpha Globin 2 - Teal) */}
              <g
                className="cursor-pointer"
                onClick={() => onSelectTarget('ALPHA_GLOBIN')}
                transform="translate(48, 34)"
              >
                <circle
                  cx="0"
                  cy="0"
                  r="33"
                  fill={`url(#${baseId}-alpha-grad)`}
                  stroke={activeTarget === 'ALPHA_GLOBIN' ? '#09090b' : '#0d9488'}
                  strokeWidth={activeTarget === 'ALPHA_GLOBIN' ? '3' : '1.5'}
                />
                <rect x="-10" y="-10" width="20" height="20" rx="4" fill={`url(#${baseId}-heme-grad)`} transform="rotate(15)" />
                <circle cx="0" cy="0" r="5" fill="#fef08a" />
                <text x="0" y="3.5" fill="#042f2e" fontSize="8.5" fontWeight="bold" textAnchor="middle">Fe²⁺</text>
                <text x="0" y="-17" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">α2</text>
              </g>

              {/* Subunit β1 (Beta Globin 1 - Indigo) */}
              <g
                className="cursor-pointer"
                onClick={() => onSelectTarget('BETA_GLOBIN')}
                transform="translate(48, -32)"
              >
                <circle
                  cx="0"
                  cy="0"
                  r="33"
                  fill={`url(#${baseId}-beta-grad)`}
                  stroke={activeTarget === 'BETA_GLOBIN' ? '#09090b' : '#4338ca'}
                  strokeWidth={activeTarget === 'BETA_GLOBIN' ? '3' : '1.5'}
                />
                <rect x="-10" y="-10" width="20" height="20" rx="4" fill={`url(#${baseId}-heme-grad)`} transform="rotate(60)" />
                <circle cx="0" cy="0" r="5" fill="#fef08a" />
                <text x="0" y="3.5" fill="#1e1b4b" fontSize="8.5" fontWeight="bold" textAnchor="middle">Fe²⁺</text>
                <text x="0" y="-17" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">β1</text>
              </g>

              {/* Subunit β2 (Beta Globin 2 - Indigo) */}
              <g
                className="cursor-pointer"
                onClick={() => onSelectTarget('BETA_GLOBIN')}
                transform="translate(-48, 34)"
              >
                <circle
                  cx="0"
                  cy="0"
                  r="33"
                  fill={`url(#${baseId}-beta-grad)`}
                  stroke={activeTarget === 'BETA_GLOBIN' ? '#09090b' : '#4338ca'}
                  strokeWidth={activeTarget === 'BETA_GLOBIN' ? '3' : '1.5'}
                />
                <rect x="-10" y="-10" width="20" height="20" rx="4" fill={`url(#${baseId}-heme-grad)`} transform="rotate(30)" />
                <circle cx="0" cy="0" r="5" fill="#fef08a" />
                <text x="0" y="3.5" fill="#1e1b4b" fontSize="8.5" fontWeight="bold" textAnchor="middle">Fe²⁺</text>
                <text x="0" y="-17" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">β2</text>
              </g>

              {/* Central 2,3-BPG Binding Cavity */}
              <circle cx="0" cy="1" r="15" fill="#09090b" stroke="#ffffff" strokeWidth="1.5" />
              <text x="0" y="3.5" fill="#ffffff" fontSize="7" textAnchor="middle" fontFamily="monospace" fontWeight="bold">
                2,3-BPG
              </text>

              {/* Bound O2 Molecular Indicators (Pulsing in R-state) */}
              {o2State === 'R_STATE' && (
                <g className={!reducedMotion ? 'animate-pulse' : ''}>
                  <circle cx="-78" cy="-54" r="9" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
                  <text x="-78" y="-51" fill="#ffffff" fontSize="8" fontWeight="bold" textAnchor="middle">O₂</text>
                  <circle cx="78" cy="-54" r="9" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
                  <text x="78" y="-51" fill="#ffffff" fontSize="8" fontWeight="bold" textAnchor="middle">O₂</text>
                  <circle cx="78" cy="56" r="9" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
                  <text x="78" y="59" fill="#ffffff" fontSize="8" fontWeight="bold" textAnchor="middle">O₂</text>
                  <circle cx="-78" cy="56" r="9" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
                  <text x="-78" y="59" fill="#ffffff" fontSize="8" fontWeight="bold" textAnchor="middle">O₂</text>
                </g>
              )}
            </g>
          </g>

          {/* ============================================================= */}
          {/* PANEL 3: Right Bottom - Cooperative O2 Dissociation Curve    */}
          {/* ============================================================= */}
          <g
            id="cooperative-curve"
            transform="translate(464, 240)"
            className="cursor-pointer"
            onClick={() => onSelectTarget('O2_COOPERATIVE_BINDING')}
          >
            {/* Obsidian Precision Telemetry Chart Frame */}
            <rect x="0" y="0" width="436" height="192" rx="12" fill="#09090b" stroke="#27272a" />
            <text x="16" y="23" fill="#ffffff" fontSize="11.5" fontWeight="bold">
              Cooperative O₂ Dissociation Curve (Hill n = 2.8)
            </text>
            <text x="16" y="38" fill="#a1a1aa" fontSize="9.5">
              P50 = 26.6 mmHg · Sigmoidal T-to-R Allosteric Shift
            </text>

            {/* Graph Axes */}
            <line x1="52" y1="154" x2="412" y2="154" stroke="#52525b" strokeWidth="1.2" />
            <line x1="52" y1="52" x2="52" y2="154" stroke="#52525b" strokeWidth="1.2" />

            {/* Axis Labels */}
            <text x="412" y="172" fill="#a1a1aa" fontSize="9.5" textAnchor="end" fontFamily="monospace">
              pO₂ (mmHg) →
            </text>
            <text x="45" y="56" fill="#d4d4d8" fontSize="8.5" textAnchor="end" fontFamily="monospace">
              100%
            </text>
            <text x="45" y="103" fill="#d4d4d8" fontSize="8.5" textAnchor="end" fontFamily="monospace">
              50%
            </text>
            <text x="45" y="154" fill="#d4d4d8" fontSize="8.5" textAnchor="end" fontFamily="monospace">
              0%
            </text>

            {/* P50 Reference Lines */}
            <line x1="132" y1="103" x2="132" y2="154" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="3 3" />
            <line x1="52" y1="103" x2="132" y2="103" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="3 3" />
            <circle cx="132" cy="103" r="4" fill="#f59e0b" />
            <text x="132" y="172" fill="#fbbf24" fontSize="9.5" textAnchor="middle" fontWeight="bold" fontFamily="monospace">
              P50 (26.6)
            </text>

            {/* Normal Curve (Sigmoidal Path) */}
            <path
              d="M 52,154 C 102,150 118,114 156,86 C 204,60 286,55 404,54"
              fill="none"
              stroke="#38bdf8"
              strokeWidth={bohrShift === 'NORMAL' ? '3' : '1.2'}
              opacity={bohrShift === 'NORMAL' ? '1.0' : '0.35'}
            />

            {/* Right Shifted Curve (Acidosis, High 2,3-BPG) */}
            <path
              d="M 52,154 C 128,152 158,124 196,94 C 242,68 308,59 404,56"
              fill="none"
              stroke="#f59e0b"
              strokeWidth={bohrShift === 'RIGHT_SHIFT' ? '3' : '1.2'}
              strokeDasharray="4 2"
              opacity={bohrShift === 'RIGHT_SHIFT' ? '1.0' : '0.35'}
            />

            {/* Left Shifted Curve (Alkalosis, Low Temp) */}
            <path
              d="M 52,154 C 84,136 98,94 134,68 C 178,56 262,54 404,53"
              fill="none"
              stroke="#34d399"
              strokeWidth={bohrShift === 'LEFT_SHIFT' ? '3' : '1.2'}
              strokeDasharray="4 2"
              opacity={bohrShift === 'LEFT_SHIFT' ? '1.0' : '0.35'}
            />

            {/* Current Operating Point Dot */}
            <circle cx="340" cy="56" r="5" fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />
            <text x="340" y="75" fill="#fda4af" fontSize="9" fontWeight="bold" textAnchor="middle">
              Arterial (SaO₂ ~{Math.round((o2State === 'R_STATE' ? (bohrShift === 'RIGHT_SHIFT' ? 94 : 98) : 75))}%)
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Subcomponent 2: Bone Marrow Erythropoiesis Lineage Progression             */
/* -------------------------------------------------------------------------- */
interface ErythropoiesisCanvasProps {
  baseId: string;
  activeTarget: ErythrocyteTarget;
  onSelectTarget: (id: ErythrocyteTarget) => void;
  reducedMotion: boolean;
}

const ErythropoiesisCanvas: React.FC<ErythropoiesisCanvasProps> = ({
  baseId,
  activeTarget,
  onSelectTarget,
  reducedMotion,
}) => {
  const lineageStages = [
    {
      id: 'STEM_CELL_HSC' as ErythrocyteTarget,
      line1: 'HSC / CMP',
      line2: 'Stem Cell',
      stage: 'Day 0',
      size: '10 µm',
      feature1: 'CD34+ Pluripotent',
      feature2: 'Self-renewal',
      color: '#7c3aed',
      cytoplasmColor: '#5b21b6',
      nucleusRatio: '0.82',
      hasNucleus: true,
      nucleoli: true,
    },
    {
      id: 'PROERYTHROBLAST' as ErythrocyteTarget,
      line1: 'Proerythro-',
      line2: 'blast',
      stage: 'Day 1',
      size: '22 µm',
      feature1: 'Fine chromatin',
      feature2: '2–3 nucleoli',
      color: '#4f46e5',
      cytoplasmColor: '#312e81',
      nucleusRatio: '0.78',
      hasNucleus: true,
      nucleoli: true,
    },
    {
      id: 'BASOPHILIC_NORMOBLAST' as ErythrocyteTarget,
      line1: 'Basophilic',
      line2: 'Normoblast',
      stage: 'Day 2',
      size: '17 µm',
      feature1: 'Wheel-spoke',
      feature2: 'Peak ribosomes',
      color: '#2563eb',
      cytoplasmColor: '#1e3a8a',
      nucleusRatio: '0.68',
      hasNucleus: true,
      nucleoli: false,
    },
    {
      id: 'POLYCHROMATIC_NORMOBLAST' as ErythrocyteTarget,
      line1: 'Polychromatic',
      line2: 'Normoblast',
      stage: 'Day 3',
      size: '13 µm',
      feature1: 'Checkerboard',
      feature2: 'Last mitosis',
      color: '#9333ea',
      cytoplasmColor: '#6b21a8',
      nucleusRatio: '0.52',
      hasNucleus: true,
      nucleoli: false,
    },
    {
      id: 'ORTHOCHROMATIC_NORMOBLAST' as ErythrocyteTarget,
      line1: 'Orthochromatic',
      line2: 'Normoblast',
      stage: 'Day 4',
      size: '11 µm',
      feature1: 'Pyknotic nucleus',
      feature2: 'Extrusion stage',
      color: '#e11d48',
      cytoplasmColor: '#9f1239',
      nucleusRatio: '0.35',
      hasNucleus: true,
      extruding: true,
      nucleoli: false,
    },
    {
      id: 'RETICULOCYTE' as ErythrocyteTarget,
      line1: 'Reticulocyte',
      line2: '(Marrow → Blood)',
      stage: 'Days 5–6',
      size: '9 µm',
      feature1: 'RNA meshwork',
      feature2: '0.5–2.0% normal',
      color: '#db2777',
      cytoplasmColor: '#be185d',
      nucleusRatio: '0',
      hasNucleus: false,
      reticular: true,
    },
    {
      id: 'PERIPHERAL_NORMOCYTE' as ErythrocyteTarget,
      line1: 'Mature',
      line2: 'Erythrocyte',
      stage: 'Day 7 (120d)',
      size: '7.8 µm',
      feature1: 'Biconcave disc',
      feature2: 'Anucleate O₂',
      color: '#dc2626',
      cytoplasmColor: '#b91c1c',
      nucleusRatio: '0',
      hasNucleus: false,
      biconcave: true,
    },
  ];

  return (
    <div className="w-full flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs px-1">
        <span className="font-bold text-zinc-900 flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-zinc-700" />
          Hematopoietic Lineage Differentiation Pipeline (Red Bone Marrow Niche)
        </span>
        <button
          type="button"
          onClick={() => onSelectTarget('EPO_RECEPTOR_AXIS')}
          className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer border ${
            activeTarget === 'EPO_RECEPTOR_AXIS'
              ? 'bg-zinc-950 border-zinc-950 text-white'
              : 'bg-white border-zinc-300 text-zinc-900 hover:bg-zinc-100'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-amber-500" />
          <span>Renal EPO Endocrine Sensor Axis</span>
        </button>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-2 overflow-hidden">
        <svg
          viewBox="0 0 980 460"
          className="w-full h-auto select-none"
          role="graphics-document"
          aria-label="Hematopoietic stem cell to mature erythrocyte differentiation pipeline"
        >
          <defs>
            <linearGradient id={`${baseId}-arrow-grad`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#71717a" />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
          </defs>

          {/* Clean Bone Marrow Niche Plate */}
          <rect x="6" y="6" width="968" height="448" rx="14" fill="#ffffff" stroke="#e4e4e7" />

          {/* Bone Marrow vs Peripheral Circulation Shading */}
          <rect x="700" y="14" width="266" height="314" rx="10" fill="#fff1f2" opacity="0.55" />

          {/* Sinusoid Vascular Boundary Line */}
          <path
            d="M 700,14 C 710,115 690,225 706,328"
            fill="none"
            stroke="#e11d48"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
          <rect x="720" y="22" width="234" height="22" rx="6" fill="#09090b" />
          <text x="837" y="37" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
            SINUSOIDAL PORES → PERIPHERY
          </text>

          {/* Connecting Timeline Progression Line */}
          <line
            x1="82"
            y1="205"
            x2="898"
            y2="205"
            stroke={`url(#${baseId}-arrow-grad)`}
            strokeWidth="3"
            className={!reducedMotion ? 'animate-pulse' : ''}
          />

          {/* Step-by-Step Render (136px centers — zero overlap) */}
          {lineageStages.map((cell, idx) => {
            const cx = 82 + idx * 136;
            const cy = 205;
            const isSelected = activeTarget === cell.id;

            return (
              <g
                key={cell.id}
                className="cursor-pointer"
                onClick={() => onSelectTarget(cell.id)}
              >
                {/* Stage Pill above Title */}
                <rect
                  x={cx - 34}
                  y={cy - 106}
                  width="68"
                  height="18"
                  rx="9"
                  fill={isSelected ? '#09090b' : '#f4f4f5'}
                  stroke={isSelected ? '#09090b' : '#d4d4d8'}
                />
                <text
                  x={cx}
                  y={cy - 93.5}
                  fill={isSelected ? '#ffffff' : '#3f3f46'}
                  fontSize="8.5"
                  fontWeight="bold"
                  fontFamily="monospace"
                  textAnchor="middle"
                >
                  {cell.stage}
                </text>

                {/* 2-Line Title cleanly above selection halo */}
                <text x={cx} y={cy - 70} fill="#09090b" fontSize="10.5" fontWeight="bold" textAnchor="middle">
                  {cell.line1}
                </text>
                <text x={cx} y={cy - 57} fill="#3f3f46" fontSize="10" fontWeight="600" textAnchor="middle">
                  {cell.line2}
                </text>

                {/* Outer Selection Ring */}
                {isSelected && (
                  <circle cx={cx} cy={cy} r="44" fill="none" stroke="#09090b" strokeWidth="2.5" strokeDasharray="4 3" />
                )}

                {/* Cytoplasm Body */}
                <circle
                  cx={cx}
                  cy={cy}
                  r="35"
                  fill={cell.cytoplasmColor}
                  stroke={isSelected ? '#09090b' : cell.color}
                  strokeWidth={isSelected ? '3' : '1.5'}
                />

                {/* Cell Nucleus */}
                {cell.hasNucleus && (
                  <g>
                    {cell.extruding ? (
                      <g>
                        <circle cx={cx + 18} cy={cy - 18} r="12" fill="#09090b" stroke="#fb7185" strokeWidth="1.5" />
                        <path
                          d={`M ${cx + 8},${cy - 8} L ${cx + 18},${cy - 18}`}
                          stroke="#fb7185"
                          strokeWidth="1.5"
                          strokeDasharray="2 1"
                        />
                        <rect x={cx + 22} y={cy - 44} width="64" height="16" rx="4" fill="#09090b" />
                        <text x={cx + 54} y={cy - 33} fill="#fda4af" fontSize="8" fontWeight="bold" textAnchor="middle">
                          Enucleation
                        </text>
                      </g>
                    ) : (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={35 * parseFloat(cell.nucleusRatio)}
                        fill="#1e1b4b"
                        stroke="#a5b4fc"
                        strokeWidth="1.2"
                      />
                    )}

                    {/* Nucleoli */}
                    {cell.nucleoli && (
                      <g fill="#c7d2fe">
                        <circle cx={cx - 6} cy={cy - 5} r="3" />
                        <circle cx={cx + 7} cy={cy + 4} r="2.5" />
                      </g>
                    )}
                  </g>
                )}

                {/* Reticulocyte Ribosomal RNA meshwork */}
                {cell.reticular && (
                  <g stroke="#7dd3fc" strokeWidth="1.8" strokeLinecap="round">
                    <path d={`M ${cx - 14},${cy - 8} Q ${cx - 4},${cy + 2} ${cx + 10},${cy - 10}`} fill="none" />
                    <path d={`M ${cx - 8},${cy + 10} Q ${cx + 6},${cy - 2} ${cx + 14},${cy + 8}`} fill="none" />
                    <circle cx={cx - 4} cy={cy + 4} r="2" fill="#7dd3fc" />
                    <circle cx={cx + 5} cy={cy - 5} r="2" fill="#7dd3fc" />
                  </g>
                )}

                {/* Mature Biconcave Indentation */}
                {cell.biconcave && (
                  <ellipse cx={cx} cy={cy} rx="13" ry="13" fill="#7f1d1d" stroke="#fca5a5" strokeWidth="1.2" />
                )}

                {/* Dimensions & Characteristics below cell */}
                <text x={cx} y={cy + 57} fill="#09090b" fontSize="10" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                  Ø {cell.size}
                </text>
                <text x={cx} y={cy + 72} fill="#52525b" fontSize="8.5" textAnchor="middle">
                  {cell.feature1}
                </text>
                <text x={cx} y={cy + 84} fill="#71717a" fontSize="8.5" textAnchor="middle">
                  {cell.feature2}
                </text>
              </g>
            );
          })}

          {/* Nutritional & Hormonal Mediators at Bottom */}
          <g transform="translate(24, 336)">
            <rect x="0" y="0" width="932" height="104" rx="10" fill="#fafafa" stroke="#e4e4e7" />
            <text x="16" y="22" fill="#09090b" fontSize="11.5" fontWeight="bold">
              Critical Nutritional &amp; Growth Factor Checkpoints
            </text>
            <g transform="translate(16, 36)" fontSize="10">
              <text x="0" y="12" fill="#0284c7" fontWeight="bold">
                • Erythropoietin (EPO):
              </text>
              <text x="168" y="12" fill="#27272a">
                Binds EpoR on CFU-E / Proerythroblast → JAK2/STAT5 signaling → Rescues erythroid apoptosis
              </text>

              <text x="0" y="32" fill="#b45309" fontWeight="bold">
                • Iron (Transferrin-Fe):
              </text>
              <text x="168" y="32" fill="#27272a">
                Endocytosed via CD71 for mitochondrial heme synthesis (ALA-synthase + Vitamin B6 cofactor)
              </text>

              <text x="0" y="52" fill="#7c3aed" fontWeight="bold">
                • Vitamin B12 &amp; Folate:
              </text>
              <text x="168" y="52" fill="#27272a">
                Thymidine synthesis for nuclear DNA mitosis &amp; synchronized normoblastic maturation
              </text>
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Subcomponent 3: Blood Smear Morphology Simulation Canvas                   */
/* -------------------------------------------------------------------------- */
interface SmearMorphologyCanvasProps {
  baseId: string;
  selectedMorphology: SmearMorphologyType;
  onSelectMorphology: (m: SmearMorphologyType) => void;
  zoom: '100X' | '40X';
  setZoom: (z: '100X' | '40X') => void;
  activeTarget: ErythrocyteTarget;
  onSelectTarget: (id: ErythrocyteTarget) => void;
}

const SmearMorphologyCanvas: React.FC<SmearMorphologyCanvasProps> = ({
  baseId,
  selectedMorphology,
  onSelectMorphology,
  zoom,
  setZoom,
  activeTarget,
  onSelectTarget,
}) => {
  const MORPHOLOGY_PROFILES: Record<
    SmearMorphologyType,
    {
      label: string;
      targetId: ErythrocyteTarget;
      mcv: string;
      mch: string;
      mchc: string;
      rdw: string;
      etiology: string;
      features: string[];
      mentzerHint: string;
    }
  > = {
    NORMOCYTIC: {
      label: 'Normocytic Normochromic',
      targetId: 'PERIPHERAL_NORMOCYTE',
      mcv: '88 fL (80–100)',
      mch: '30 pg (27–33)',
      mchc: '33.8 g/dL (32–36)',
      rdw: '12.8% (Normal)',
      etiology: 'Healthy baseline, acute blood loss, early chronic disease, bone marrow failure.',
      features: [
        'Uniform discocytes 7.5 µm diameter',
        'Central pallor precisely 1/3 cell diameter',
        'Normal trilobed neutrophil and scattered platelets',
      ],
      mentzerHint: 'Mentzer Index not applicable in normocytic indices.',
    },
    MICROCYTIC_IDA: {
      label: 'Microcytic Hypochromic (IDA / Thalassemia)',
      targetId: 'MICROCYTE_HYPOCHROME',
      mcv: '64 fL (< 80 fL)',
      mch: '19 pg (< 27 pg)',
      mchc: '28.5 g/dL (< 32 g/dL)',
      rdw: '18.4% (Elevated Anisocytosis)',
      etiology: 'Iron Deficiency Anemia (Ferritin < 15 ng/mL), Hookworm, Menorrhagia, or Beta-Thalassemia Trait.',
      features: [
        'Small microcytes with expanded central pallor > 50–70%',
        'Pencil / cigar-shaped elliptocytes',
        'Target cells (codocytes) with central hemoglobin bullseye',
        'Reactive thrombocytosis (elevated platelets)',
      ],
      mentzerHint: 'Mentzer Index (MCV / RBC): > 13 suggests IDA; < 13 suggests Thalassemia Trait.',
    },
    MACROCYTIC_MEGALOBLASTIC: {
      label: 'Macrocytic Megaloblastic (Vit B12 / Folate)',
      targetId: 'MACROCYTE_OVAL',
      mcv: '116 fL (> 100 fL)',
      mch: '38 pg (Hyperchromic appearance)',
      mchc: '32.8 g/dL (Normal)',
      rdw: '17.2% (Marked Poikilocytosis)',
      etiology: 'Vitamin B12 deficiency (Pernicious anemia, strict vegan) or Folate deficiency (malnutrition, MTX).',
      features: [
        'Large oval macro-ovalocytes (> 9 µm)',
        'Pathognomonic hypersegmented neutrophil (≥ 6 nuclear lobes)',
        'Occasional Howell-Jolly nuclear remnants',
        'Neurological risk: Check B12 before giving folate to prevent cord demyelination!',
      ],
      mentzerHint: 'Elevated homocysteine & methylmalonic acid (MMA confirms B12 deficiency).',
    },
    SICKLE_CELL: {
      label: 'Sickle Cell Anemia (HbSS Drepanocytes)',
      targetId: 'SICKLE_CELL',
      mcv: '84 fL',
      mch: '29 pg',
      mchc: '34.2 g/dL',
      rdw: '21.0% (Severe)',
      etiology: 'Homozygous Glu6Val mutation in HBB. Tactoid polymerization under deoxygenation.',
      features: [
        'Crescent-shaped elongated drepanocytes with sharp points',
        'Target cells and Howell-Jolly bodies (functional asplenia)',
        'Nucleated RBCs released under intense hemolytic stress',
        'Emergency triage for Vaso-Occlusive Pain Crisis & Acute Chest Syndrome',
      ],
      mentzerHint: 'Confirmed via HPLC / Cellulose Acetate Hemoglobin Electrophoresis (HbS > 80%).',
    },
  };

  const currentProf = MORPHOLOGY_PROFILES[selectedMorphology];

  return (
    <div className="w-full flex flex-col gap-3">
      {/* Top Selector Bar for Smear Morphology */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1 bg-white p-1 rounded-xl border border-zinc-200">
          {(
            [
              { key: 'NORMOCYTIC', label: 'Normocytic (Normal)' },
              { key: 'MICROCYTIC_IDA', label: 'Microcytic (IDA)' },
              { key: 'MACROCYTIC_MEGALOBLASTIC', label: 'Macrocytic (B12/Folate)' },
              { key: 'SICKLE_CELL', label: 'Sickle Cell (HbSS)' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                onSelectMorphology(item.key);
                onSelectTarget(MORPHOLOGY_PROFILES[item.key].targetId);
              }}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                selectedMorphology === item.key
                  ? 'bg-zinc-950 text-white shadow-2xs'
                  : 'text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-zinc-600 text-[11px] font-semibold">Objective:</span>
          <button
            type="button"
            onClick={() => setZoom(zoom === '100X' ? '40X' : '100X')}
            className="min-h-[38px] px-3 py-1.5 rounded-xl text-[11px] bg-zinc-950 text-white font-mono font-bold hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            {zoom} {zoom === '100X' ? 'Oil Immersion' : 'High Power'}
          </button>
        </div>
      </div>

      {/* Grid: Microscope Field View on Left, CBC Indices on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* Left: Simulated Microscope Field View (6 cols) */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center bg-white border border-zinc-200 rounded-2xl p-4">
          <svg
            viewBox="0 0 380 380"
            className="w-full max-w-[330px] h-auto select-none"
            role="graphics-document"
            aria-label="Microscope field view of peripheral blood smear"
          >
            <defs>
              {/* Microscope Optical Vignette */}
              <radialGradient id={`${baseId}-microscope-lens`} cx="50%" cy="50%" r="50%">
                <stop offset="72%" stopColor="#fff5f5" stopOpacity="0.98" />
                <stop offset="92%" stopColor="#fce7f3" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#18181b" stopOpacity="1.0" />
              </radialGradient>

              <clipPath id={`${baseId}-lens-clip`}>
                <circle cx="190" cy="190" r="166" />
              </clipPath>
            </defs>

            {/* Obsidian Anodized Microscope Bezel */}
            <circle cx="190" cy="190" r="184" fill="#09090b" stroke="#27272a" strokeWidth="6" />
            <circle cx="190" cy="190" r="172" fill="#18181b" stroke="#3f3f46" strokeWidth="2" />

            {/* Lens Field of View */}
            <g clipPath={`url(#${baseId}-lens-clip)`}>
              {/* Background Stained Plasma Base */}
              <circle cx="190" cy="190" r="166" fill={`url(#${baseId}-microscope-lens)`} />

              {/* Subtle Grid Reticle for Micron Scale */}
              <line x1="24" y1="190" x2="356" y2="190" stroke="#94a3b8" strokeWidth="0.6" strokeDasharray="3 3" opacity="0.5" />
              <line x1="190" y1="24" x2="190" y2="356" stroke="#94a3b8" strokeWidth="0.6" strokeDasharray="3 3" opacity="0.5" />

              {/* Optical Magnification Group */}
              <g transform={zoom === '40X' ? 'translate(190,190) scale(0.76) translate(-190,-190)' : undefined}>
                {/* Morphological Cells Render */}
                {selectedMorphology === 'NORMOCYTIC' && (
                  <g>
                    {[
                      { cx: 120, cy: 110, r: 20 },
                      { cx: 175, cy: 100, r: 21 },
                      { cx: 235, cy: 125, r: 20 },
                      { cx: 90, cy: 170, r: 20 },
                      { cx: 155, cy: 175, r: 21 },
                      { cx: 215, cy: 195, r: 20 },
                      { cx: 275, cy: 165, r: 20 },
                      { cx: 110, cy: 235, r: 21 },
                      { cx: 170, cy: 250, r: 20 },
                      { cx: 245, cy: 265, r: 21 },
                      { cx: 295, cy: 230, r: 20 },
                    ].map((cell, i) => (
                      <g key={i} className="cursor-pointer" onClick={() => onSelectTarget('PERIPHERAL_NORMOCYTE')}>
                        <circle cx={cell.cx} cy={cell.cy} r={cell.r} fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
                        <circle cx={cell.cx} cy={cell.cy} r={cell.r * 0.33} fill="#fef2f2" opacity="0.85" />
                      </g>
                    ))}

                    {/* Normal 3-Lobed Segmented Neutrophil */}
                    <g transform="translate(190, 140)">
                      <circle cx="0" cy="0" r="28" fill="#e9d5ff" stroke="#9333ea" strokeWidth="1.2" />
                      <circle cx="-10" cy="-6" r="8" fill="#581c87" />
                      <circle cx="8" cy="-8" r="9" fill="#581c87" />
                      <circle cx="2" cy="11" r="8" fill="#581c87" />
                      <line x1="-5" y1="-6" x2="2" y2="-7" stroke="#581c87" strokeWidth="2.5" />
                      <line x1="5" y1="-2" x2="3" y2="6" stroke="#581c87" strokeWidth="2.5" />
                    </g>

                    {/* Normal Platelets */}
                    <circle cx="130" cy="195" r="3" fill="#7e22ce" />
                    <circle cx="134" cy="198" r="2.5" fill="#7e22ce" />
                    <circle cx="260" cy="110" r="3" fill="#7e22ce" />
                  </g>
                )}

                {selectedMorphology === 'MICROCYTIC_IDA' && (
                  <g>
                    {[
                      { cx: 110, cy: 110, r: 15 },
                      { cx: 165, cy: 95, r: 16 },
                      { cx: 235, cy: 110, r: 15 },
                      { cx: 80, cy: 170, r: 15 },
                      { cx: 220, cy: 185, r: 16 },
                      { cx: 105, cy: 245, r: 15 },
                      { cx: 275, cy: 250, r: 14 },
                    ].map((cell, i) => (
                      <g key={i} className="cursor-pointer" onClick={() => onSelectTarget('MICROCYTE_HYPOCHROME')}>
                        <circle cx={cell.cx} cy={cell.cy} r={cell.r} fill="#ef4444" stroke="#b91c1c" strokeWidth="1" />
                        <circle cx={cell.cx} cy={cell.cy} r={cell.r * 0.65} fill="#ffffff" opacity="0.92" />
                      </g>
                    ))}

                    {/* Pencil / Cigar Cells */}
                    <g
                      className="cursor-pointer"
                      onClick={() => onSelectTarget('MICROCYTE_HYPOCHROME')}
                      transform="translate(145, 175) rotate(35)"
                    >
                      <ellipse cx="0" cy="0" rx="22" ry="7" fill="#ef4444" stroke="#b91c1c" strokeWidth="1" />
                      <ellipse cx="0" cy="0" rx="14" ry="3.5" fill="#ffffff" opacity="0.88" />
                    </g>
                    <g
                      className="cursor-pointer"
                      onClick={() => onSelectTarget('MICROCYTE_HYPOCHROME')}
                      transform="translate(255, 160) rotate(-40)"
                    >
                      <ellipse cx="0" cy="0" rx="20" ry="6.5" fill="#ef4444" stroke="#b91c1c" strokeWidth="1" />
                      <ellipse cx="0" cy="0" rx="13" ry="3" fill="#ffffff" opacity="0.88" />
                    </g>

                    {/* Target Cell (Codocyte) */}
                    <g
                      className="cursor-pointer"
                      onClick={() => onSelectTarget('MICROCYTE_HYPOCHROME')}
                      transform="translate(180, 245)"
                    >
                      <circle cx="0" cy="0" r="17" fill="#ef4444" stroke="#b91c1c" strokeWidth="1" />
                      <circle cx="0" cy="0" r="11" fill="#ffffff" opacity="0.88" />
                      <circle cx="0" cy="0" r="4.5" fill="#dc2626" />
                    </g>

                    {/* Reactive Thrombocytosis */}
                    {[
                      { cx: 125, cy: 135 },
                      { cx: 128, cy: 140 },
                      { cx: 135, cy: 137 },
                      { cx: 200, cy: 130 },
                      { cx: 205, cy: 126 },
                      { cx: 210, cy: 133 },
                      { cx: 160, cy: 220 },
                    ].map((pt, idx) => (
                      <circle key={idx} cx={pt.cx} cy={pt.cy} r="2.8" fill="#7e22ce" />
                    ))}
                  </g>
                )}

                {selectedMorphology === 'MACROCYTIC_MEGALOBLASTIC' && (
                  <g>
                    {[
                      { cx: 105, cy: 110, rx: 28, ry: 22, rot: 25 },
                      { cx: 245, cy: 105, rx: 27, ry: 21, rot: -30 },
                      { cx: 90, cy: 200, rx: 29, ry: 23, rot: 15 },
                      { cx: 255, cy: 225, rx: 28, ry: 22, rot: 45 },
                      { cx: 140, cy: 270, rx: 27, ry: 20, rot: -15 },
                    ].map((cell, i) => (
                      <g
                        key={i}
                        className="cursor-pointer"
                        onClick={() => onSelectTarget('MACROCYTE_OVAL')}
                        transform={`translate(${cell.cx}, ${cell.cy}) rotate(${cell.rot})`}
                      >
                        <ellipse cx="0" cy="0" rx={cell.rx} ry={cell.ry} fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1" />
                        <ellipse cx="0" cy="0" rx={cell.rx * 0.28} ry={cell.ry * 0.28} fill="#fef2f2" opacity="0.72" />
                      </g>
                    ))}

                    {/* Howell-Jolly Body */}
                    <g transform="translate(245, 105)">
                      <circle cx="12" cy="7" r="2.8" fill="#1e1b4b" stroke="#ffffff" strokeWidth="0.6" />
                    </g>

                    {/* Hypersegmented Neutrophil (6 distinct lobes) */}
                    <g
                      className="cursor-pointer"
                      onClick={() => onSelectTarget('MACROCYTE_OVAL')}
                      transform="translate(180, 175)"
                    >
                      <circle cx="0" cy="0" r="34" fill="#f3e8ff" stroke="#a855f7" strokeWidth="1.5" />
                      <circle cx="-14" cy="-12" r="7" fill="#4c1d95" />
                      <circle cx="2" cy="-17" r="7.5" fill="#4c1d95" />
                      <circle cx="16" cy="-10" r="7" fill="#4c1d95" />
                      <circle cx="17" cy="8" r="7" fill="#4c1d95" />
                      <circle cx="2" cy="17" r="7.5" fill="#4c1d95" />
                      <circle cx="-14" cy="11" r="7" fill="#4c1d95" />
                      <path
                        d="M -10,-12 L -1,-16 L 12,-10 L 15,6 L 3,14 L -10,9 Z"
                        fill="none"
                        stroke="#4c1d95"
                        strokeWidth="2"
                      />
                      <text x="0" y="3" fill="#09090b" fontSize="8" fontWeight="bold" textAnchor="middle">
                        6 Lobes
                      </text>
                    </g>
                  </g>
                )}

                {selectedMorphology === 'SICKLE_CELL' && (
                  <g>
                    {[
                      { cx: 120, cy: 110, rot: 25 },
                      { cx: 240, cy: 120, rot: -45 },
                      { cx: 140, cy: 210, rot: 60 },
                      { cx: 230, cy: 235, rot: 15 },
                      { cx: 165, cy: 285, rot: -75 },
                    ].map((cell, i) => (
                      <g
                        key={i}
                        className="cursor-pointer"
                        onClick={() => onSelectTarget('SICKLE_CELL')}
                        transform={`translate(${cell.cx}, ${cell.cy}) rotate(${cell.rot})`}
                      >
                        <path
                          d="M -26,-2 C -18,-16 12,-18 28,0 C 14,-6 -10,-4 -26,-2 Z"
                          fill="#991b1b"
                          stroke="#7f1d1d"
                          strokeWidth="1.2"
                        />
                      </g>
                    ))}

                    {/* Target Cell */}
                    <g transform="translate(180, 130)">
                      <circle cx="0" cy="0" r="16" fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
                      <circle cx="0" cy="0" r="10" fill="#ffffff" opacity="0.85" />
                      <circle cx="0" cy="0" r="4" fill="#b91c1c" />
                    </g>

                    {/* Nucleated RBC */}
                    <g transform="translate(100, 210)">
                      <circle cx="0" cy="0" r="15" fill="#f43f5e" stroke="#be123c" strokeWidth="1" />
                      <circle cx="0" cy="0" r="7" fill="#09090b" />
                    </g>
                  </g>
                )}
              </g>
            </g>
          </svg>
          <div className="mt-3 px-3 py-1 rounded-full bg-zinc-950 text-white text-[10px] font-mono font-semibold">
            Field of View: {zoom} {zoom === '100X' ? 'Oil Immersion' : 'High Power'} · Leishman-Giemsa
          </div>
        </div>

        {/* Right: Automated CBC Diagnostic Indices & Clinical Pearls (6 cols) */}
        <div className="lg:col-span-6 flex flex-col gap-3">
          <div
            className={`bg-white p-4 rounded-2xl border shadow-2xs space-y-3 ${
              activeTarget === currentProf.targetId ? 'border-zinc-950 ring-1 ring-zinc-950' : 'border-zinc-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-2.5">
              <span className="text-sm font-bold text-zinc-950">{currentProf.label}</span>
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-md bg-zinc-950 text-white font-semibold">
                Automated CBC
              </span>
            </div>

            {/* Indices Table */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-zinc-50 p-2.5 rounded-xl border border-zinc-200">
                <span className="text-zinc-500 text-[10px] font-semibold block">Mean Corpuscular Vol (MCV)</span>
                <span className="font-mono font-bold text-zinc-950">{currentProf.mcv}</span>
              </div>
              <div className="bg-zinc-50 p-2.5 rounded-xl border border-zinc-200">
                <span className="text-zinc-500 text-[10px] font-semibold block">Mean Corpuscular Hb (MCH)</span>
                <span className="font-mono font-bold text-zinc-950">{currentProf.mch}</span>
              </div>
              <div className="bg-zinc-50 p-2.5 rounded-xl border border-zinc-200">
                <span className="text-zinc-500 text-[10px] font-semibold block">MCHC</span>
                <span className="font-mono font-bold text-zinc-950">{currentProf.mchc}</span>
              </div>
              <div className="bg-zinc-50 p-2.5 rounded-xl border border-zinc-200">
                <span className="text-zinc-500 text-[10px] font-semibold block">Red Cell Dist Width (RDW)</span>
                <span className="font-mono font-bold text-amber-700">{currentProf.rdw}</span>
              </div>
            </div>

            {/* Mentzer Index / Clinical Formula Hint */}
            <div className="bg-zinc-950 p-3 rounded-xl text-[11px] text-zinc-200">
              <span className="text-rose-400 font-bold block text-[10px] uppercase tracking-wider">
                Differential Algorithm
              </span>
              <p className="mt-1 font-mono text-[11px] text-white leading-relaxed">{currentProf.mentzerHint}</p>
            </div>

            {/* Cytological Key Features */}
            <div className="space-y-1.5 pt-1">
              <span className="text-zinc-700 text-[11px] font-bold block">Microscopic Hallmarks:</span>
              <ul className="text-[11px] text-zinc-700 space-y-1.5">
                {currentProf.features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Subcomponent 4: WHO & ICMR Anemia Mukt Bharat Protocol Canvas              */
/* -------------------------------------------------------------------------- */
interface RiskStratificationCanvasProps {
  baseId: string;
  currentHb: number;
  onHbChange: (val: number) => void;
  demographic: DemographicGroup;
  status: {
    category: string;
    label: string;
    color: string;
    bg: string;
    border: string;
    text: string;
    transfusionRequired: boolean;
    urgency: string;
  };
  patientWeight: number;
  setPatientWeight: (w: number) => void;
  ganzoniDeficit: number;
  fcmVials: number;
}

const RiskStratificationCanvas: React.FC<RiskStratificationCanvasProps> = ({
  baseId,
  currentHb,
  onHbChange,
  demographic,
  status,
  patientWeight,
  setPatientWeight,
  ganzoniDeficit,
  fcmVials,
}) => {
  // Exact linear scale across [4.0, 18.0] g/dL (span = 14.0 g/dL)
  // Segments: <6.5 (2.5/14 = 17.86%), 6.5–8.0 (1.5/14 = 10.71%), 8.0–11.0 (3.0/14 = 21.43%), 11.0–12.0 (1.0/14 = 7.14%), 12.0–18.0 (6.0/14 = 42.86%)
  const needlePct = Math.min(98, Math.max(2, ((currentHb - 4.0) / 14.0) * 100));

  return (
    <div className="w-full flex flex-col gap-3.5" id={`${baseId}-risk-protocol-container`}>
      {/* WHO Hemoglobin Gauge Visual */}
      <div className="bg-white p-4 rounded-2xl border border-zinc-200 flex flex-col gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-zinc-950 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-600" />
            WHO Hemoglobin Risk Stratification Gauge
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono text-zinc-600 bg-zinc-100 border border-zinc-200 px-2 py-0.5 rounded">
              Cohort: {demographic}
            </span>
            <span
              className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-md text-white"
              style={{ backgroundColor: status.color }}
            >
              {status.urgency}
            </span>
          </div>
        </div>

        {/* Visual Multi-Segment Proportional Risk Gauge */}
        <div className="relative pt-4 pb-7">
          <div className="h-4 w-full bg-zinc-100 rounded-full flex overflow-hidden border border-zinc-300">
            <div style={{ width: '17.86%' }} className="bg-rose-700" title="Critical Transfusion Veto (<6.5 g/dL)" />
            <div style={{ width: '10.71%' }} className="bg-rose-500" title="Severe Anemia (6.5–7.9 g/dL)" />
            <div style={{ width: '21.43%' }} className="bg-amber-500" title="Moderate Anemia (8.0–10.9 g/dL)" />
            <div style={{ width: '7.14%' }} className="bg-yellow-400" title="Mild Anemia (11.0–11.9 g/dL)" />
            <div style={{ width: '42.86%' }} className="bg-emerald-500" title="Normal Hemoglobin (≥12.0 g/dL)" />
          </div>

          {/* Marker Needle */}
          <div
            className="absolute top-2 transform -translate-x-1/2 flex flex-col items-center transition-all duration-150"
            style={{ left: `${needlePct}%` }}
          >
            <div className="w-3.5 h-3.5 bg-white rounded-full ring-2 ring-zinc-950 shadow-md" />
            <div className="w-0.5 h-4 bg-zinc-950" />
            <span className="mt-0.5 px-2 py-0.5 rounded-md bg-zinc-950 text-[10px] font-mono font-bold text-white shadow">
              {currentHb.toFixed(1)}
            </span>
          </div>
        </div>

        {/* Category Range Legends */}
        <div className="grid grid-cols-5 gap-1 text-[10px] font-mono pt-1 text-center">
          <span className="text-rose-700 font-bold bg-rose-50 border border-rose-200 rounded py-0.5">&lt;6.5 Veto</span>
          <span className="text-rose-700 bg-rose-50/70 border border-rose-200 rounded py-0.5">6.5–7.9 Sev</span>
          <span className="text-amber-800 bg-amber-50 border border-amber-200 rounded py-0.5">8.0–10.9 Mod</span>
          <span className="text-yellow-800 bg-yellow-50 border border-yellow-200 rounded py-0.5">11.0–11.9 Mild</span>
          <span className="text-emerald-800 font-bold bg-emerald-50 border border-emerald-200 rounded py-0.5">≥12.0 Normal</span>
        </div>

        {/* Quick Calibration Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-zinc-200 text-xs">
          <span className="text-[11px] font-semibold text-zinc-600">Fine Calibration Step:</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onHbChange(Math.max(4.0, parseFloat((currentHb - 0.5).toFixed(1))))}
              className="min-h-[34px] px-3 py-1 rounded-lg border border-zinc-300 bg-white text-zinc-900 text-xs hover:bg-zinc-100 font-mono font-semibold cursor-pointer"
            >
              -0.5 g/dL
            </button>
            <button
              type="button"
              onClick={() => onHbChange(Math.min(18.0, parseFloat((currentHb + 0.5).toFixed(1))))}
              className="min-h-[34px] px-3 py-1 rounded-lg border border-zinc-300 bg-white text-zinc-900 text-xs hover:bg-zinc-100 font-mono font-semibold cursor-pointer"
            >
              +0.5 g/dL
            </button>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Ganzoni IV Iron Calculator & ICMR AMB 6x6x6 Strategy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Ganzoni Formula Calculator Card */}
        <div className="bg-white p-4 rounded-2xl border border-zinc-200 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between border-b border-zinc-200 pb-2.5">
            <span className="text-xs font-bold text-zinc-950 flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-rose-600" />
              Ganzoni IV Iron Deficit Formula
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-950 text-white font-semibold">
              IV FCM Protocol
            </span>
          </div>

          <p className="text-[11px] text-zinc-600 leading-relaxed">
            Total Iron Deficit (mg) = [Weight (kg) × (Target Hb − Actual Hb) × 2.4] + 500 mg storage iron
          </p>

          {/* Patient Weight Slider */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-600 text-[11px] font-semibold">Patient Weight:</span>
              <span className="font-mono font-bold text-zinc-950">{patientWeight} kg</span>
            </div>
            <input
              type="range"
              min="30"
              max="120"
              step="1"
              value={patientWeight}
              onChange={(e) => setPatientWeight(parseInt(e.target.value, 10))}
              className="w-full h-2 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-zinc-950"
              aria-label="Adjust patient body weight for Ganzoni formula calculation"
            />
          </div>

          {/* Obsidian Calculation Readout */}
          <div className="bg-zinc-950 p-3 rounded-xl flex items-center justify-between text-white">
            <div>
              <span className="text-[10px] text-zinc-400 block uppercase tracking-wider">Elemental Iron Deficit</span>
              <span className="text-lg font-mono font-bold text-rose-400">{ganzoniDeficit} mg</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-zinc-400 block uppercase tracking-wider">Ferric Carboxymaltose</span>
              <span className="text-base font-mono font-bold text-emerald-400">
                {fcmVials} × 500 mg Vials
              </span>
            </div>
          </div>

          <div className="text-[10.5px] text-amber-950 bg-amber-50 p-2.5 rounded-xl border border-amber-200 leading-relaxed">
            <span className="text-amber-800 font-bold">Infusion Safety Note:</span> Max single dose of FCM is 1,000 mg
            iron per week over ≥ 15 minutes. Monitor 30 min for hypersensitivity.
          </div>
        </div>

        {/* ICMR Anemia Mukt Bharat (AMB) 6x6x6 Clinical Action Card */}
        <div className="bg-white p-4 rounded-2xl border border-zinc-200 space-y-2.5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-zinc-200 pb-2.5">
            <span className="text-xs font-bold text-zinc-950 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-emerald-600" />
              ICMR Anemia Mukt Bharat (6×6×6)
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
              National Health Mission
            </span>
          </div>

          <div className="space-y-2 text-[11px]">
            <div className="flex items-start gap-2 bg-zinc-50 p-2.5 rounded-xl border border-zinc-200">
              <ChevronRight className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-zinc-950 block">1. Therapeutic Oral IFA Regimen</span>
                <span className="text-zinc-600 text-[10.5px] leading-relaxed">
                  100 mg elemental iron + 500 µg folic acid BID for 100 days. Co-administer with ascorbic acid (Vit C) to
                  promote Fe2+ reduction. Avoid milk, tea, coffee within 1 hour.
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2 bg-zinc-50 p-2.5 rounded-xl border border-zinc-200">
              <ChevronRight className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-zinc-950 block">2. Mandatory Deworming (ICMR Protocol)</span>
                <span className="text-zinc-600 text-[10.5px] leading-relaxed">
                  Single dose Tab Albendazole 400 mg stat (National Deworming Day biannual cycle) to treat hookworm
                  (Necator americanus) microvascular blood loss.
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2 bg-zinc-50 p-2.5 rounded-xl border border-zinc-200">
              <ChevronRight className="w-4 h-4 text-zinc-900 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-zinc-950 block">3. Transfusion Threshold Criteria</span>
                <span className="text-zinc-600 text-[10.5px] leading-relaxed">
                  Restrictive transfusion threshold: Hb &lt; 7.0 g/dL (or &lt; 8.0 g/dL with active coronary syndrome /
                  hemodynamic instability). Target post-transfusion Hb 8.0–9.0 g/dL.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ErythropoiesisAnemiaDiagram;
