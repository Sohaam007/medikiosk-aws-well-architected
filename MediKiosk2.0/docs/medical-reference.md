# MediKiosk 2.0 — Authoritative Biomedical & Anatomical Reference Manual

**Author:** Lead Biomedical Research Scientist, MediKiosk 2.0
**Status:** Approved Clinical Specification (Track B — Product Scale Slice / F-018)
**Cross-References:** [`data/organ-registry.json`](../data/organ-registry.json), [`tests/unit/assets/test_anatomical_bounding_boxes.py`](../tests/unit/assets/test_anatomical_bounding_boxes.py), [`docs/tasks/MODEL-01.md`](tasks/MODEL-01.md)
**Clinical Standards:** GRADE Evidence Framework, LOINC Standard Release 2.76, SNOMED-CT International Edition, Foundational Model of Anatomy (FMA)

---

## 1. Executive Summary & Clinical Safety Governance

MediKiosk 2.0 is an interactive clinical kiosk platform engineered for outpatient screening and health navigation in community health centers and district hospitals.

### 1.1 Clinical Safety & Regulatory Guardrails
1. **Screening Boundary (SaMD Class II / CDSCO Class B CDS):**
   MediKiosk 2.0 is strictly an informational and risk-stratification screening system. It **never** provides autonomous definitive diagnoses, pharmacological prescriptions, or dosage recommendations. All generated patient summaries, 3D visualizations, and extracted biomarker highlights require evaluation and sign-off by a licensed medical practitioner.
2. **Deterministic Red-Flag Veto Overrides AI:**
   Software-defined clinical veto rules (`DEF-02` safety chokepoint) have absolute sovereignty over all generative language models and visual animation layers. If an extracted analyte or patient-reported symptom triggers a critical threshold (e.g., $hs\text{-cTnI} > 52\text{ ng/L}$, $\text{SpO}_2 < 90\%$, or acute thunderclap headache), the system immediately suspends standard dialogue, displays a high-priority red alert banner, and initiates the emergency clinical routing workflow. Generative assistants are strictly prohibited from downplaying, rationalizing, or providing reassuring narratives for critical red-flag breaches.
3. **Zero Protected Health Information (PHI) Egress:**
   In compliance with the Digital Personal Data Protection Act (DPDP 2023), Ayushman Bharat Digital Mission (ABDM), and HIPAA Privacy Rule (45 CFR § 164.514), zero identifiable patient data is transmitted to external endpoints. Local deterministic rule engines process all biomarker values, and all 3D anatomical models utilize synthetic canonical geometries free of patient likenesses.

---

## 2. Canonical 3D Anatomical Specification (Torso & 10 Major Systems)

This section establishes the definitive coordinate system, spatial bounding boxes, vertical order, lateralization rules, and PBR physical appearance properties for all visceral organs in the human torso.

### 2.1 Coordinate System & Axis Conventions (glTF 2.0 / Three.js Standard)
To eliminate anatomical inversions (such as accidental dextrocardia or situs inversus), MediKiosk establishes the following standard right-handed Cartesian coordinate system:
- **Origin $(0, 0, 0)$:** Ground/floor contact plane at the midsagittal line between the feet of an adult human avatar (reference height: $1.70\text{ m} - 1.75\text{ m}$ in standard anatomical standing position).
- **Vertical Axis ($+Y$):** Superior / Cranial ($+Y$ points toward vertex of head; $-Y$ points toward feet / Caudal).
- **Coronal / Lateral Axis ($X$):**
  - **$+X$ = Patient's Anatomical LEFT** (Screen Right when viewed from front).
  - **$-X$ = Patient's Anatomical RIGHT** (Screen Left when viewed from front).
  - **$X = 0.0$:** Mid-sagittal plane.
- **Sagittal / Anteroposterior Axis ($Z$):**
  - **$+Z$ = Ventral / Anterior** (Toward sternum and anterior abdominal wall).
  - **$-Z$ = Dorsal / Posterior** (Toward vertebral column and back).
  - **$Z = 0.0$:** Mid-coronal plane.

```mermaid
graph TD
    subgraph Coordinate Frame
        Y["+Y: Superior (Cranial)"]
        Z["+Z: Anterior (Ventral)"]
        X["+X: Patient LEFT / Screen Right"]
        minusX["-X: Patient RIGHT / Screen Left"]
        minusZ["-Z: Posterior (Dorsal)"]
        minusY["-Y: Inferior (Caudal)"]
    end
```

### 2.2 Anatomical Craniocaudal Vertical Hierarchy
Anatomical spatial hierarchy descends monotonically from cranial neuroaxis to pelvic floor:
$$\text{Brain} > \text{Thyroid} > \text{Lungs} \ge \text{Heart} > \text{Liver} \ge \text{Stomach} \ge \text{Spleen} \ge \text{Pancreas} \ge \text{Gallbladder} > \text{Kidneys} > \text{Small Intestine} \ge \text{Large Intestine} > \text{Bladder}$$

### 2.3 Comprehensive Anatomical Registry & Bounding Box Matrix

All organ dimensions and masses are based on *Gray's Anatomy 42nd ed.* and the *BodyParts3D/FMA Ontology*. Coordinates are calibrated for a $1.75\text{ m}$ adult human avatar.

| Organ System / Viscus | FMA ID | Vertebral / Skeletal Landmarks | Adult Organ Dimensions & Mass | Bounding Box $[X_{\min}, X_{\max}] \times [Y_{\min}, Y_{\max}] \times [Z_{\min}, Z_{\max}]$ (meters) | Centroid $(X, Y, Z)$ (m) | Lateralization Rule | Anteroposterior Depth & Relationships |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Brain & Neuroaxis** | FMA:50801 (Brain)<br>FMA:5844 (Spinal Cord) | Cranial cavity (calvaria) through foramen magnum; spinal cord to L1/L2 conus medullaris | $16\text{--}17 \times 13\text{--}14 \times 12\text{--}13\text{ cm}$; mass $1300\text{--}1400\text{ g}$. Spinal cord: $42\text{--}45\text{ cm}$. | $[-0.075, +0.075] \times [1.54, 1.72] \times [-0.09, +0.08]$ | $(0.00, 1.62, 0.00)$ | Midline bilateral symmetric ($|X| \le 0.01$) | Enclosed within neurocranium. |
| **Thyroid Gland** | FMA:9603 | Anterior visceral neck; C5 to T1 vertebral levels; clasps tracheal rings 2--4 | Lobes: $4\text{--}5 \times 1.5\text{--}2 \times 1.5\text{--}2\text{ cm}$; isthmus: $1.2\text{ cm}$; mass $15\text{--}25\text{ g}$. | $[-0.035, +0.035] \times [1.45, 1.51] \times [0.015, 0.045]$ | $(0.00, 1.48, 0.03)$ | Midline isthmus ($X=0$); bilateral lateral lobes | Anterior neck compartment, superficial to trachea. |
| **Lungs & Airway** | FMA:7195 (Lungs)<br>FMA:7310 (Right)<br>FMA:7309 (Left) | Thorax; apices $2\text{--}3\text{ cm}$ above 1st rib (C7--T1); bases rest on diaphragm (T10--T12) | Height $20\text{--}25\text{ cm}$; transverse span $25\text{--}30\text{ cm}$. Mass: Right $600\text{ g}$, Left $500\text{ g}$. | $[-0.170, +0.170] \times [1.18, 1.42] \times [-0.10, +0.08]$ | $(0.00, 1.29, 0.00)$ | Bilateral pleural cavities; flank middle mediastinum | Envelopes heart; right lung higher base (liver dome); left lung has cardiac notch. |
| **Heart & Great Vessels** | FMA:7088 (Heart)<br>FMA:3734 (Aorta)<br>FMA:12868 (SVC) | Middle mediastinum within pericardium; T5 to T8/T9 level; apex at 5th left ICS, MCL | $12 \times 8.5\text{--}9 \times 6\text{ cm}$; mass $280\text{--}340\text{ g}$ (M), $230\text{--}280\text{ g}$ (F). | $[-0.045, +0.075] \times [1.21, 1.35] \times [-0.01, +0.09]$ | $(+0.025, 1.28, 0.045)$ | **Strictly Levocardia ($X > 0$)**; 2/3 mass in left hemithorax; apex at $X \approx +0.06$ | Anterior/middle mediastinum; aorta arches leftward; SVC/IVC on patient's right ($-X$). |
| **Liver** | FMA:7197 | Right hypochondrium, epigastrium, into left hypochondrium; T10 to L2; subdiaphragmatic | Transverse $20\text{--}23\text{ cm}$; vertical $15\text{--}17\text{ cm}$; AP $10\text{--}12.5\text{ cm}$; mass $1400\text{--}1600\text{ g}$. | $[-0.150, +0.040] \times [1.07, 1.24] \times [-0.04, +0.09]$ | $(-0.070, 1.15, 0.030)$ | **Strictly Patient RIGHT ($X < -0.04$)**; massive right lobe | Intraperitoneal; diaphragmatic dome anterior; visceral bed slopes posteroinferiorly. |
| **Gallbladder** | FMA:7202 | Visceral fossa beneath right hepatic lobe; transpyloric plane (L1) at 9th costal tip | Pear-shaped; length $7\text{--}10\text{ cm}$; transverse diameter $3\text{--}4\text{ cm}$; volume $30\text{--}50\text{ mL}$. | $[-0.075, -0.025] \times [1.09, 1.15] \times [0.040, 0.080]$ | $(-0.050, 1.12, 0.060)$ | **Strictly Patient RIGHT ($X < -0.03$)**; RUQ | Visceral surface of liver; anteriorly projects toward anterior abdominal wall. |
| **Stomach** | FMA:7148 | Left hypochondrium, epigastrium; T11 (cardia) to L1/L2 (pylorus) | J-shaped; length $25\text{ cm}$; width $10\text{--}12\text{ cm}$; capacity $1.0\text{--}1.5\text{ L}$. | $[+0.010, +0.120] \times [1.08, 1.22] \times [-0.02, +0.08]$ | $(+0.060, 1.15, 0.040)$ | **Strictly Patient LEFT ($X > +0.03$)**; LUQ | Anterior to pancreas; lesser curvature medial, greater curvature lateral/inferior. |
| **Pancreas** | FMA:7154 | Retroperitoneal; transpyloric plane L1--L2; obliquely spans duodenal C-loop to splenic hilum | Elongated; length $12\text{--}15\text{ cm}$; head height $3\text{--}4\text{ cm}$; thickness $1.5\text{--}2.5\text{ cm}$; mass $80\text{--}100\text{ g}$. | $[-0.040, +0.080] \times [1.10, 1.16] \times [-0.035, +0.010]$ | $(+0.010, 1.13, -0.010)$ | Crosses midline: head right ($-X$), body/tail left ($+X$) | **Retroperitoneal ($-Z$)**; lies posterior to stomach and lesser sac. |
| **Spleen** | FMA:7196 | Left hypochondrium (LUQ); under ribs 9, 10, 11 along long axis of 10th rib | "1x3x5 in, 7 oz": $11\text{--}13 \times 7\text{--}8 \times 3\text{--}4\text{ cm}$; mass $150\text{--}200\text{ g}$. | $[+0.080, +0.140] \times [1.11, 1.21] \times [-0.05, +0.01]$ | $(+0.110, 1.16, -0.020)$ | **Strictly Patient LEFT ($X > +0.07$)**; far left flank | Posterolateral to stomach fundus; anterior to left kidney superior pole. |
| **Kidneys (Left & Right)** | FMA:7203 (Bilateral)<br>FMA:9662 (Left)<br>FMA:9661 (Right) | Retroperitoneal in paravertebral gutters; Left: T12--L3; Right: L1--L3/L4 (displaced by liver) | Bean-shaped; $10\text{--}12 \times 5\text{--}6 \times 3\text{--}4\text{ cm}$; mass $135\text{--}150\text{ g}$ each. | Left: $[+0.04, +0.09] \times [1.035, 1.145] \times [-0.06, -0.02]$<br>Right: $[-0.09, -0.04] \times [1.015, 1.125] \times [-0.06, -0.02]$ | Left: $(+0.065, 1.09, -0.04)$<br>Right: $(-0.065, 1.07, -0.04)$ | Bilateral asymmetric; **Right kidney is $1.5\text{--}2.5\text{ cm}$ lower than Left** | **Retroperitoneal ($-Z < 0$)**; posterior to liver, stomach, colon, and small bowel. |
| **Small Intestine** | FMA:7200 | Umbilical and hypogastric regions; duodenal C-loop (L1--L2) to ileocecal junction (L5) | Length $5.5\text{--}6.5\text{ m}$; diameter $2.5\text{--}3.0\text{ cm}$. Jejunum LUQ; ileum RLQ. | $[-0.090, +0.090] \times [0.88, 1.08] \times [-0.02, +0.07]$ | $(0.00, 0.98, 0.03)$ | Centered in mid-abdomen; framed by colon | Intraperitoneal; enclosed within the infracolic compartment. |
| **Large Intestine** | FMA:7201 | Periphery of abdomen: cecum (RLQ) $\to$ ascending colon $\to$ transverse $\to$ descending $\to$ sigmoid $\to$ rectum | Length $1.5\text{ m}$; cecum diameter $6.5\text{ cm}$; sigmoid $2.5\text{--}3.0\text{ cm}$. | $[-0.130, +0.130] \times [0.83, 1.12] \times [-0.04, +0.08]$ | $(0.00, 0.96, 0.04)$ | Bilateral frame; hepatic flexure lower than splenic flexure | Ascending & descending are retroperitoneal; transverse & sigmoid are intraperitoneal. |
| **Urinary Bladder** | FMA:15900 | True pelvis posterior to pubic symphysis (space of Retzius); rises into hypogastrium when full | Triangular empty; ovoid full; $8\text{--}10 \times 6\text{--}8 \times 5\text{--}7\text{ cm}$; capacity $400\text{--}600\text{ mL}$. | $[-0.040, +0.040] \times [0.78, 0.86] \times [0.020, 0.080]$ | $(0.00, 0.82, 0.050)$ | Midline pelvic organ ($|X| \le 0.01$) | Subperitoneal; anterior to rectum (M) / uterus and vagina (F). |

---

## 3. Physically-Based Rendering (PBR) Organ Material Palettes

To maintain visual clinical accuracy in the 3D WebGL renderer without unrealistic hyper-saturated or flat-shaded geometry, the following PBR Principled BSDF shader parameters must be implemented in Blender scripts (`scripts/model/`) and Three.js materials (`KHR_materials_clearcoat`):

```mermaid
classDiagram
    class OrganPBRMaterial {
        +String baseColorHex
        +Float roughness
        +Float clearcoat
        +Float clearcoatRoughness
        +Float transmission
        +Boolean wetSerousMembrane
    }
    OrganPBRMaterial <|-- LiverMaterial
    OrganPBRMaterial <|-- HeartMaterial
    OrganPBRMaterial <|-- LungMaterial
    OrganPBRMaterial <|-- KidneyMaterial
    OrganPBRMaterial <|-- GallbladderMaterial
```

| Organ | Base Color (Hex) | sRGB Linear RGB | Roughness | Clearcoat (`KHR_materials_clearcoat`) | Clearcoat Roughness | Serous / Wet Fluid Character |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Liver** | `#6B2D25` (Deep maroon-brown) | `(0.145, 0.027, 0.021)` | `0.42` | `0.88` | `0.10` | Moist Glisson's capsule; high specular clearcoat |
| **Gallbladder** | `#2E5A36` (Forest bile-green) | `(0.027, 0.102, 0.042)` | `0.30` | `0.95` | `0.05` | Distended serosa; glassy, glistening sheen |
| **Heart (Myocardium)** | `#8A2E2B` (Rich crimson) | `(0.251, 0.027, 0.024)` | `0.38` | `0.92` | `0.08` | Visceral pericardium (epicardium); lubricated |
| **Great Arteries (Aorta)**| `#B53834` (Arterial red) | `(0.463, 0.042, 0.037)` | `0.24` | `0.94` | `0.05` | Thick adventitia, smooth, high reflectance |
| **Great Veins (SVC/IVC)** | `#2B446B` (Venous navy-blue) | `(0.024, 0.059, 0.145)` | `0.28` | `0.88` | `0.08` | Smooth, compliant fibrous adventitia |
| **Lungs** | `#C48482` (Pinkish-gray parenchyma)| `(0.546, 0.231, 0.223)` | `0.58` | `0.65` | `0.20` | Visceral pleura; subtle moist micro-texture |
| **Stomach** | `#B86B68` (Warm mucous pink) | `(0.485, 0.145, 0.136)` | `0.46` | `0.82` | `0.12` | Intraperitoneal serosa; gentle folded sheen |
| **Pancreas** | `#D4A373` (Pale lobulated amber) | `(0.651, 0.366, 0.176)` | `0.62` | `0.45` | `0.25` | Retroperitoneal, fine lobular fatty texture |
| **Spleen** | `#521D28` (Dark wine-purple) | `(0.082, 0.012, 0.023)` | `0.35` | `0.90` | `0.08` | Tense, vascular fibroelastic capsule |
| **Kidneys** | `#592321` (Reddish-brown parenchyma)| `(0.098, 0.017, 0.015)` | `0.36` | `0.92` | `0.06` | Renal fibrous capsule; smooth, taut reflection |
| **Small Intestine** | `#C9827B` (Pale intestinal rose) | `(0.584, 0.223, 0.198)` | `0.40` | `0.85` | `0.10` | Peritoneal visceral covering; moist looping tubes |
| **Large Intestine** | `#A66F6A` (Tauro-pinkish colon) | `(0.386, 0.157, 0.140)` | `0.48` | `0.78` | `0.15` | Haustral segmentations, teniae coli bands |
| **Urinary Bladder** | `#BA7C70` (Blush muscular wall) | `(0.498, 0.203, 0.166)` | `0.42` | `0.84` | `0.10` | Detrusor adventitia/serosa; expandable gloss |
| **Brain & Neuroaxis** | `#C7A4A2` (Pinkish-buff neural)| `(0.571, 0.371, 0.356)` | `0.52` | `0.70` | `0.18` | Arachnoid/pia mater; wet CSF glistening |
| **Thyroid Gland** | `#8C433E` (Vascular brownish-red)| `(0.262, 0.054, 0.047)` | `0.44` | `0.80` | `0.12` | Fibrous capsule, richly vascularized surface |

---

## 4. Gold-Standard Clinical Analytes & Laboratory Biomarker Directory

This section provides authoritative clinical reference ranges, exact LOINC codes, conventional standard units, red-flag emergency thresholds, pathophysiological explanations, and guideline citations for all core analytes mapped in `data/organ-registry.json`.

```mermaid
flowchart LR
    Report[Lab Report / OCR] --> Extraction[Standardized Analyte Extraction]
    Extraction --> Normal{Within Reference Range?}
    Normal -- Yes --> Green[Baseline Normal Display]
    Normal -- No --> RedFlag{Exceeds Emergency Red-Flag?}
    RedFlag -- Yes --> Veto[CRITICAL RED FLAG VETO: Physical Triage]
    RedFlag -- No --> Warning[Yellow Warning: Doctor Review Recommended]
```

### 4.1 Hepatobiliary System (Liver & Gallbladder)

#### 1. Alanine Aminotransferase (ALT / SGPT)
- **LOINC:** `1742-6` (*Alanine aminotransferase [Enzymatic activity/volume] in Serum or Plasma*)
- **Standard Unit:** `U/L`
- **Adult Reference Range:**
  - Males: $29\text{--}33\text{ U/L}$ (Upper limit of normal per ACG 2017: $33\text{ U/L}$)
  - Females: $19\text{--}25\text{ U/L}$ (Upper limit of normal per ACG 2017: $25\text{ U/L}$)
- **Emergency Red-Flag Threshold:** Critical High $> 500.0\text{ U/L}$ (Alert: Acute severe hepatitis, ischemic hepatitis / "shock liver", acute toxin/acetaminophen ingestion, or acute viral necrosis).
- **Primary Organ:** `liver` | **Specialist Routing:** Hepatologist / Gastroenterologist
- **Authoritative Citation:**
  Kwo PY, Cohen SM, Lim JK. ACG Clinical Guideline: Evaluation of Abnormal Liver Chemistries. *Am J Gastroenterol* 2017; 112:18–35. **DOI:** [10.1038/ajg.2016.517](https://doi.org/10.1038/ajg.2016.517). **PMID:** [27995906](https://pubmed.ncbi.nlm.nih.gov/27995906/).

#### 2. Aspartate Aminotransferase (AST / SGOT)
- **LOINC:** `1920-8` (*Aspartate aminotransferase [Enzymatic activity/volume] in Serum or Plasma*)
- **Standard Unit:** `U/L`
- **Adult Reference Range:** $8\text{--}40\text{ U/L}$ (Males: $8\text{--}40\text{ U/L}$; Females: $8\text{--}35\text{ U/L}$)
- **Emergency Red-Flag Threshold:** Critical High $> 500.0\text{ U/L}$ (Alert: Acute massive hepatic necrosis, severe alcoholic hepatitis [AST:ALT ratio $>2:1$], or severe rhabdomyolysis/myocardial injury).
- **Primary Organ:** `liver` | **Secondary Organ:** `heart` | **Specialist Routing:** Hepatologist
- **Authoritative Citation:**
  ACG Clinical Guideline: Evaluation of Abnormal Liver Chemistries (2017); Tietz Textbook of Clinical Chemistry and Molecular Diagnostics, 6th ed. (Burtis CA et al., Elsevier 2018).

#### 3. Total Bilirubin
- **LOINC:** `1975-2` (*Bilirubin.total [Mass/volume] in Serum or Plasma*)
- **Standard Unit:** `mg/dL` (SI Unit: $\mu\text{mol/L}$, factor $\times 17.1$)
- **Adult Reference Range:** $0.2\text{--}1.2\text{ mg/dL}$ ($3.4\text{--}20.5\ \mu\text{mol/L}$)
- **Emergency Red-Flag Threshold:** Critical High $> 3.0\text{ mg/dL}$ (Alert: Clinical overt scleral icterus/jaundice with risk of acute ascending cholangitis, acute hepatic failure, or fulminant hemolysis).
- **Primary Organ:** `liver` | **Secondary Organ:** `gallbladder` | **Specialist Routing:** Gastroenterologist / General Surgeon
- **Authoritative Citation:**
  EASL Clinical Practice Guidelines: Drug-induced liver injury. *J Hepatol* 2019; 70(6):1222–1261. **DOI:** [10.1016/j.jhep.2019.02.014](https://doi.org/10.1016/j.jhep.2019.02.014). **PMID:** [30926241](https://pubmed.ncbi.nlm.nih.gov/30926241/).

#### 4. Alkaline Phosphatase (ALP)
- **LOINC:** `6768-6` (*Alkaline phosphatase [Enzymatic activity/volume] in Serum or Plasma*)
- **Standard Unit:** `U/L`
- **Adult Reference Range:** $44\text{--}147\text{ U/L}$ (Method-dependent: $30\text{--}120\text{ U/L}$)
- **Emergency Red-Flag Threshold:** Critical High $> 350.0\text{ U/L}$ (Alert: Severe biliary tract obstruction, acute ascending cholangitis, or extensive osteoblastic osseous lesions).
- **Primary Organ:** `gallbladder` | **Secondary Organ:** `liver` | **Specialist Routing:** Gastroenterologist / HPB Surgeon
- **Authoritative Citation:**
  ACG Clinical Guideline: Evaluation of Abnormal Liver Chemistries (2017).

#### 5. Gamma-Glutamyl Transferase (GGT)
- **LOINC:** `2324-2` (*Gamma glutamyl transferase [Enzymatic activity/volume] in Serum or Plasma*)
- **Standard Unit:** `U/L`
- **Adult Reference Range:** Males: $9\text{--}48\text{ U/L}$; Females: $9\text{--}38\text{ U/L}$
- **Emergency Red-Flag Threshold:** Critical High $> 200.0\text{ U/L}$ (Alert: Marked canalicular enzyme induction reflecting acute cholestasis, choledocholithiasis, or toxic hepatobiliary injury).
- **Primary Organ:** `gallbladder` | **Secondary Organ:** `liver` | **Specialist Routing:** Gastroenterologist
- **Authoritative Citation:**
  European Association for the Study of the Liver (EASL). EASL Clinical Practice Guidelines: management of cholestatic liver diseases. *J Hepatol* 2009; 51(2):237–267. **DOI:** [10.1016/j.jhep.2009.04.009](https://doi.org/10.1016/j.jhep.2009.04.009). **PMID:** [19501929](https://pubmed.ncbi.nlm.nih.gov/19501929/).

#### 6. Serum Albumin
- **LOINC:** `1751-7` (*Albumin [Mass/volume] in Serum or Plasma*)
- **Standard Unit:** `g/dL`
- **Adult Reference Range:** $3.5\text{--}5.0\text{ g/dL}$
- **Emergency Red-Flag Threshold:** Critical Low $< 2.0\text{ g/dL}$ (Alert: Profound hypoalbuminemia with loss of plasma oncotic pressure, gross peripheral anasarca, decompensated liver failure, or nephrotic syndrome).
- **Primary Organ:** `liver` | **Secondary Organ:** `kidneys` | **Specialist Routing:** Hepatologist / Nephrologist
- **Authoritative Citation:**
  Biggins SW, Angeli P, Garcia-Tsao G, et al. Causes, Evaluation, and Management of Ascites for Patients With Cirrhosis: 2021 Practice Guidance by AASLD. *Hepatology* 2021; 74(2):1014–1048. **DOI:** [10.1002/hep.31884](https://doi.org/10.1002/hep.31884). **PMID:** [33942398](https://pubmed.ncbi.nlm.nih.gov/33942398/).

---

### 4.2 Renal & Urinary System (Kidneys & Bladder)

#### 7. Serum Creatinine
- **LOINC:** `2160-0` (*Creatinine [Mass/volume] in Serum or Plasma*)
- **Standard Unit:** `mg/dL` (SI Unit: $\mu\text{mol/L}$, factor $\times 88.4$)
- **Adult Reference Range:** Males: $0.7\text{--}1.3\text{ mg/dL}$; Females: $0.6\text{--}1.1\text{ mg/dL}$
- **Emergency Red-Flag Threshold:** Critical High $> 4.0\text{ mg/dL}$ or acute doubling within $48\text{ hours}$ (Alert: KDIGO Stage 3 Acute Kidney Injury; urgent uremic assessment and nephrology consultation required).
- **Primary Organ:** `kidneys` | **Specialist Routing:** Nephrologist
- **Authoritative Citation:**
  Kidney Disease: Improving Global Outcomes (KDIGO) CKD Work Group. KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease. *Kidney Int* 2024; 105(4S):S117–S314. **DOI:** [10.1016/j.kint.2023.10.018](https://doi.org/10.1016/j.kint.2023.10.018).

#### 8. Estimated Glomerular Filtration Rate (eGFR, CKD-EPI 2021 Race-Neutral)
- **LOINC:** `33914-3` (*Glomerular filtration rate/1.73 sq M.predicted in Serum, Plasma or Blood*) / `98979-8` (*CKD-EPI 2021 creatinine without race*)
- **Standard Unit:** `mL/min/1.73m2`
- **Adult Reference Range:** $\ge 90.0\text{ mL/min/1.73m2}$ (Normal kidney function); $60\text{--}89$ (Mild reduction)
- **Emergency Red-Flag Threshold:** Critical Low $< 15.0\text{ mL/min/1.73m2}$ (Alert: KDIGO Category G5 Kidney Failure; imminent need for renal replacement therapy / dialysis evaluation).
- **Primary Organ:** `kidneys` | **Specialist Routing:** Nephrologist
- **Authoritative Citation:**
  Inker LA, Eneanya ND, Coresh J, et al. New Creatinine- and Cystatin C-Based Equations to Estimate GFR without Race. *N Engl J Med* 2021; 385(19):1737–1749. **DOI:** [10.1056/NEJMoa2102953](https://doi.org/10.1056/NEJMoa2102953). **PMID:** [34554658](https://pubmed.ncbi.nlm.nih.gov/34554658/).

#### 9. Blood Urea Nitrogen (BUN)
- **LOINC:** `3094-0` (*Urea nitrogen [Mass/volume] in Serum or Plasma*)
- **Standard Unit:** `mg/dL` (SI Unit: $\text{mmol/L}$, factor $\times 0.357$)
- **Adult Reference Range:** $7.0\text{--}20.0\text{ mg/dL}$ ($2.5\text{--}7.1\text{ mmol/L}$)
- **Emergency Red-Flag Threshold:** Critical High $> 60.0\text{ mg/dL}$ (Alert: Severe uremic toxicity with impending risk of uremic encephalopathy, asterixis, or uremic pericarditis).
- **Primary Organ:** `kidneys` | **Specialist Routing:** Nephrologist
- **Authoritative Citation:**
  KDIGO Clinical Practice Guideline for Acute Kidney Injury. *Kidney Int Suppl* 2012; 2(1):1–138.

#### 10. Serum Potassium
- **LOINC:** `2823-3` (*Potassium [Moles/volume] in Serum or Plasma*)
- **Standard Unit:** `mEq/L` (or $\text{mmol/L}$)
- **Adult Reference Range:** $3.5\text{--}5.0\text{ mEq/L}$
- **Emergency Red-Flag Threshold:**
  - Critical Low $< 2.8\text{ mEq/L}$ (Severe hypokalemia: risk of ventricular ectopy, Torsades de Pointes, paralytic ileus).
  - Critical High $> 6.0\text{ mEq/L}$ (Severe hyperkalemia: peaked T-waves, PR prolongation, QRS widening, sine wave cardiac arrest).
- **Primary Organ:** `kidneys` | **Secondary Organ:** `heart` | **Specialist Routing:** Nephrologist / Emergency Medicine
- **Authoritative Citation:**
  Palmer BF, Clegg DJ. Diagnosis and Treatment of Hyperkalemia. *N Engl J Med* 2018; 379(25):2446–2454. **DOI:** [10.1056/NEJMra1710928](https://doi.org/10.1056/NEJMra1710928). **PMID:** [30575613](https://pubmed.ncbi.nlm.nih.gov/30575613/).

#### 11. Serum Sodium
- **LOINC:** `2951-2` (*Sodium [Moles/volume] in Serum or Plasma*)
- **Standard Unit:** `mEq/L` (or $\text{mmol/L}$)
- **Adult Reference Range:** $135.0\text{--}145.0\text{ mEq/L}$
- **Emergency Red-Flag Threshold:**
  - Critical Low $< 120.0\text{ mEq/L}$ (Severe acute hyponatremia: cerebral edema, uncal herniation, seizures, coma).
  - Critical High $> 160.0\text{ mEq/L}$ (Severe hypernatremia: cellular dehydration, intracranial venous sinus thrombosis).
- **Primary Organ:** `kidneys` | **Secondary Organ:** `brain` | **Specialist Routing:** Nephrologist / Critical Care
- **Authoritative Citation:**
  Spasovski G, Vanholder R, Allolio B, et al. Clinical practice guideline on diagnosis and treatment of hyponatraemia. *Eur J Endocrinol* 2014; 170(3):G1–G47. **DOI:** [10.1530/EJE-13-1020](https://doi.org/10.1530/EJE-13-1020). **PMID:** [24569125](https://pubmed.ncbi.nlm.nih.gov/24569125/).

#### 12. Urine Leukocyte Esterase
- **LOINC:** `5799-2` (*Leukocyte esterase [Presence] in Urine by Test strip*)
- **Standard Unit:** Qualitative / Semi-quantitative (`Negative`, `Trace`, `1+`, `2+`, `3+`)
- **Adult Reference Range:** `Negative` ($0\text{--}5\text{ WBC/hpf}$)
- **Emergency Red-Flag Threshold:** Condition: `Large / 3+ (>=500 WBC/uL) with systemic fever, flank pain, or rigors` (Alert: Acute complicated pyelonephritis or urosepsis).
- **Primary Organ:** `bladder` | **Secondary Organ:** `kidneys` | **Specialist Routing:** Urologist
- **Authoritative Citation:**
  Bonkat G, Bartoletti R, Bruyère F, et al. EAU Guidelines on Urological Infections 2023. European Association of Urology Guidelines Office, Arnhem, Netherlands.

#### 13. Urine Nitrite
- **LOINC:** `5802-4` (*Nitrite [Presence] in Urine by Test strip*)
- **Standard Unit:** Qualitative (`Negative`, `Positive`)
- **Adult Reference Range:** `Negative`
- **Emergency Red-Flag Threshold:** Condition: `Positive with hypotension (SBP < 90 mmHg), high fever (>38.5C), or lethargy` (Alert: Gram-negative bacterial bacilluria driving acute uroseptic shock).
- **Primary Organ:** `bladder` | **Secondary Organ:** `kidneys` | **Specialist Routing:** Urologist / Emergency Medicine
- **Authoritative Citation:**
  EAU Guidelines on Urological Infections 2023.

#### 14. Urine Red Blood Cells (Microscopic / Gross Hematuria)
- **LOINC:** `5779-4` (*Erythrocytes [#/area] in Urine sediment by Microscopy high power field*)
- **Standard Unit:** `/hpf`
- **Adult Reference Range:** $0\text{--}3\text{ RBC/hpf}$
- **Emergency Red-Flag Threshold:** Condition: `Painless Gross Hematuria or >50 RBC/hpf` (Alert: Urological malignancy [bladder/urothelial carcinoma or renal cell carcinoma], acute glomerulonephritis, or severe vascular malformation).
- **Primary Organ:** `bladder` | **Secondary Organ:** `kidneys` | **Specialist Routing:** Urologist / Nephrologist
- **Authoritative Citation:**
  Barocas DA, Boorjian SA, Alvarez RD, et al. Microhematuria: AUA/SUO Guideline. *J Urol* 2020; 204(4):778–786. **DOI:** [10.1097/JU.0000000000001297](https://doi.org/10.1097/JU.0000000000001297). **PMID:** [32698717](https://pubmed.ncbi.nlm.nih.gov/32698717/).

---

### 4.3 Cardiovascular System (Heart)

#### 15. High-Sensitivity Cardiac Troponin I (hs-cTnI)
- **LOINC:** `89579-7` (*Troponin I.cardiac [Mass/volume] in Serum or Plasma by High sensitivity method*)
- **Standard Unit:** `ng/L` (or `ng/mL`, factor $\div 1000$)
- **Adult Reference Range:** $\le 14.0\text{ ng/L}$ (Female 99th percentile URL: $11.6\text{ ng/L}$; Male 99th percentile URL: $19.8\text{ ng/L}$; overall assay upper reference limit $14\text{ ng/L}$)
- **Emergency Red-Flag Threshold:** Critical High $> 52.0\text{ ng/L}$ ($> 0.052\text{ ng/mL}$) or acute delta elevation (Alert: Acute myocardial infarction / ACS; activate emergency catheterization protocol).
- **Primary Organ:** `heart` | **Specialist Routing:** Interventional Cardiologist
- **Authoritative Citation:**
  Thygesen K, Alpert JS, Jaffe AS, et al. Fourth Universal Definition of Myocardial Infarction (2018). *Circulation* 2018; 138(20):e618–e651. **DOI:** [10.1161/CIR.0000000000000617](https://doi.org/10.1161/CIR.0000000000000617). **PMID:** [30571511](https://pubmed.ncbi.nlm.nih.gov/30571511/).
  Byrne RA, Rossello X, Coughlan JJ, et al. 2023 ESC Guidelines for the management of acute coronary syndromes. *Eur Heart J* 2023; 44(38):3720–3826. **DOI:** [10.1093/eurheartj/ehad191](https://doi.org/10.1093/eurheartj/ehad191). **PMID:** [37622654](https://pubmed.ncbi.nlm.nih.gov/37622654/).

#### 16. B-Type Natriuretic Peptide (BNP)
- **LOINC:** `30934-4` (*Natriuretic peptide B [Mass/volume] in Serum or Plasma*)
- **Standard Unit:** `pg/mL`
- **Adult Reference Range:** $0.0\text{--}100.0\text{ pg/mL}$
- **Emergency Red-Flag Threshold:** Critical High $> 400.0\text{ pg/mL}$ (Alert: Acute decompensated heart failure with elevated left ventricular filling pressures and pulmonary congestion).
- **Primary Organ:** `heart` | **Specialist Routing:** Cardiologist / Heart Failure Specialist
- **Authoritative Citation:**
  Heidenreich PA, Bozkurt B, Aguilar D, et al. 2022 AHA/ACC/HFSA Guideline for the Management of Heart Failure. *Circulation* 2022; 145(18):e895–e1032. **DOI:** [10.1161/CIR.0000000000001063](https://doi.org/10.1161/CIR.0000000000001063). **PMID:** [35363499](https://pubmed.ncbi.nlm.nih.gov/35363499/).

#### 17. N-Terminal proBNP (NT-proBNP)
- **LOINC:** `33762-6` (*Natriuretic peptide.B prohormone N-Terminal [Mass/volume] in Serum or Plasma*)
- **Standard Unit:** `pg/mL`
- **Adult Reference Range:** $< 125.0\text{ pg/mL}$ (Age $<75\text{ y}$); $< 450.0\text{ pg/mL}$ (Age $\ge 75\text{ y}$). Chronic HF rule-out: $<300\text{ pg/mL}$.
- **Emergency Red-Flag Threshold:** Age-stratified acute heart failure rule-in cut-offs:
  - Age $< 50\text{ y}$: $> 450\text{ pg/mL}$
  - Age $50\text{--}75\text{ y}$: $> 900\text{ pg/mL}$
  - Age $> 75\text{ y}$: $> 1800\text{ pg/mL}$
  - Universal Kiosk Red Flag: $> 900.0\text{ pg/mL}$.
- **Primary Organ:** `heart` | **Specialist Routing:** Cardiologist
- **Authoritative Citation:**
  Januzzi JL, van Kimmenade R, Lainchbury J, et al. NT-proBNP testing for diagnosis and short-term prognosis in acute destabilized heart failure: an international pooled analysis of 1256 patients (ICON study). *Am J Cardiol* 2006; 97(2):26–31. **DOI:** [10.1016/j.amjcard.2005.08.006](https://doi.org/10.1016/j.amjcard.2005.08.006). **PMID:** [16442359](https://pubmed.ncbi.nlm.nih.gov/16442359/).

---

### 4.4 Respiratory System (Lungs)

#### 18. Peripheral Oxygen Saturation ($\text{SpO}_2$)
- **LOINC:** `59408-5` (*Oxygen saturation in Arterial blood by Pulse oximetry*)
- **Standard Unit:** `%`
- **Adult Reference Range:** $95.0\text{--}100.0\%$ at sea level ambient room air ($88\text{--}92\%$ target for hypercapnic respiratory failure in COPD).
- **Emergency Red-Flag Threshold:** Critical Low $< 90.0\%$ (Alert: Severe acute hypoxemia; administer supplemental oxygen and initiate urgent cardiopulmonary evaluation; $<85\%$ life-threatening).
- **Primary Organ:** `lungs` | **Secondary Organ:** `heart` | **Specialist Routing:** Pulmonologist / Emergency Medicine
- **Authoritative Citation:**
  World Health Organization (WHO). Pulse Oximetry Training Manual (2011).
  Global Initiative for Chronic Obstructive Lung Disease (GOLD). Global Strategy for Prevention, Diagnosis and Management of COPD: 2024 Report.
  O'Driscoll BR, Howard LS, Earis J, Mak V. BTS guideline for oxygen use in adults in healthcare and emergency settings. *Thorax* 2017; 72(Suppl 1):ii1–ii90. **DOI:** [10.1136/thoraxjnl-2016-209729](https://doi.org/10.1136/thoraxjnl-2016-209729).

#### 19. D-Dimer
- **LOINC:** `48065-7` (*Fibrin D-dimer DDU [Mass/volume] in Platelet poor plasma*)
- **Standard Unit:** $\mu\text{g/mL FEU}$ (Fibrinogen Equivalent Units) or $\text{ng/mL FEU}$ (factor $\times 1000$)
- **Adult Reference Range:** $< 0.50\ \mu\text{g/mL FEU}$ ($< 500\text{ ng/mL FEU}$). Age-adjusted cut-off for age $>50\text{ y}$: $\text{Age} \times 10\ \mu\text{g/L FEU}$.
- **Emergency Red-Flag Threshold:** Critical High $> 2.0\ \mu\text{g/mL FEU}$ (Alert: High clinical probability of acute massive pulmonary embolism, deep vein thrombosis, or acute Disseminated Intravascular Coagulation [DIC]).
- **Primary Organ:** `lungs` | **Secondary Organ:** `heart` | **Specialist Routing:** Pulmonologist / Vascular Medicine
- **Authoritative Citation:**
  Konstantinides SV, Meyer G, Becattini C, et al. 2019 ESC Guidelines for the diagnosis and management of acute pulmonary embolism developed in collaboration with the European Respiratory Society (ERS). *Eur Heart J* 2020; 41(4):543–603. **DOI:** [10.1093/eurheartj/ehz405](https://doi.org/10.1093/eurheartj/ehz405). **PMID:** [31504429](https://pubmed.ncbi.nlm.nih.gov/31504429/).

---

### 4.5 Endocrine & Metabolic System (Pancreas & Thyroid)

#### 20. Fasting Plasma Glucose
- **LOINC:** `1558-6` (*Fasting glucose [Mass/volume] in Serum or Plasma*)
- **Standard Unit:** `mg/dL` (SI Unit: $\text{mmol/L}$, factor $\div 18.0$)
- **Adult Reference Range:** $70.0\text{--}99.0\text{ mg/dL}$ ($3.9\text{--}5.5\text{ mmol/L}$)
- **Emergency Red-Flag Threshold:**
  - Critical Low $< 54.0\text{ mg/dL}$ ($< 3.0\text{ mmol/L}$): Level 2 severe hypoglycemia; neuroglycopenic risk, seizures, encephalopathy.
  - Critical High $> 350.0\text{ mg/dL}$ ($> 19.4\text{ mmol/L}$): Severe hyperosmolar state, high risk of Diabetic Ketoacidosis (DKA) or Hyperosmolar Hyperglycemic State (HHS).
- **Primary Organ:** `pancreas` | **Secondary Organ:** `brain` | **Specialist Routing:** Endocrinologist / Diabetologist
- **Authoritative Citation:**
  American Diabetes Association (ADA). Standards of Care in Diabetes—2024. *Diabetes Care* 2024; 47(Suppl. 1):S1–S343. **DOI:** [10.2337/dc24-S002](https://doi.org/10.2337/dc24-S002).

#### 21. Glycated Hemoglobin (HbA1c)
- **LOINC:** `4548-4` (*Hemoglobin A1c/Hemoglobin.total in Blood*)
- **Standard Unit:** `%` (SI Unit: $\text{mmol/mol}$)
- **Adult Reference Range:** $4.0\text{--}5.6\%$ ($20\text{--}38\text{ mmol/mol}$)
- **Emergency Red-Flag Threshold:** Critical High $> 10.0\%$ (Alert: Chronic severe glucose toxicity, accelerated microvascular and macrovascular pathology).
- **Primary Organ:** `pancreas` | **Specialist Routing:** Endocrinologist
- **Authoritative Citation:**
  ADA Standards of Care in Diabetes—2024.

#### 22. Serum Lipase
- **LOINC:** `3040-3` (*Lipase [Enzymatic activity/volume] in Serum or Plasma*)
- **Standard Unit:** `U/L`
- **Adult Reference Range:** $10.0\text{--}140.0\text{ U/L}$ (Assay-dependent: $13\text{--}60\text{ U/L}$)
- **Emergency Red-Flag Threshold:** Critical High $> 420.0\text{ U/L}$ ($\ge 3\times$ Upper Limit of Normal; diagnostic criteria for acute pancreatitis per Revised Atlanta Classification).
- **Primary Organ:** `pancreas` | **Specialist Routing:** Gastroenterologist
- **Authoritative Citation:**
  Tenner S, Baillie J, DeWitt J, Vege SS. American College of Gastroenterology Guideline: Management of Acute Pancreatitis. *Am J Gastroenterol* 2013; 108(9):1400–1415. **DOI:** [10.1038/ajg.2013.218](https://doi.org/10.1038/ajg.2013.218). **PMID:** [23896955](https://pubmed.ncbi.nlm.nih.gov/23896955/).

#### 23. Serum Amylase
- **LOINC:** `1798-8` (*Amylase [Enzymatic activity/volume] in Serum or Plasma*)
- **Standard Unit:** `U/L`
- **Adult Reference Range:** $28.0\text{--}100.0\text{ U/L}$
- **Emergency Red-Flag Threshold:** Critical High $> 300.0\text{ U/L}$ ($\ge 3\times$ ULN; acute pancreatitis, pancreatic pseudocyst, or ampullary obstruction).
- **Primary Organ:** `pancreas` | **Specialist Routing:** Gastroenterologist
- **Authoritative Citation:**
  ACG Guidelines: Management of Acute Pancreatitis (2013/2024); Tietz Clinical Chemistry 6th ed.

#### 24. Thyroid Stimulating Hormone (TSH / Thyrotropin)
- **LOINC:** `3016-3` (*Thyrotropin [Units/volume] in Serum or Plasma*)
- **Standard Unit:** $\text{mIU/L}$ (or $\mu\text{IU/mL}$)
- **Adult Reference Range:** $0.45\text{--}4.50\text{ mIU/L}$
- **Emergency Red-Flag Threshold:**
  - Critical Low $< 0.01\text{ mIU/L}$ (Suppressed TSH with high free T4/T3: thyroid storm crisis, atrial fibrillation, thyrotoxic hypokalemic periodic paralysis).
  - Critical High $> 20.0\text{ mIU/L}$ (Profound primary hypothyroidism: risk of myxedema coma, pericardial effusion, severe bradycardia).
- **Primary Organ:** `thyroid` | **Specialist Routing:** Endocrinologist
- **Authoritative Citation:**
  Garber JR, Cobin RH, Gharib H, et al. Clinical practice guidelines for hypothyroidism in adults: cosponsored by the AACE and the ATA. *Endocr Pract* 2012; 18(6):988–1028. **DOI:** [10.4158/EP12280.GL](https://doi.org/10.4158/EP12280.GL). **PMID:** [23246604](https://pubmed.ncbi.nlm.nih.gov/23246604/).
  Jonklaas J, Bianco AC, Bauer AJ, et al. Guidelines for the treatment of hypothyroidism: prepared by the ATA task force. *Thyroid* 2014; 24(12):1670–1751. **DOI:** [10.1089/thy.2014.0028](https://doi.org/10.1089/thy.2014.0028).

#### 25. Free Thyroxine (Free T4 / FT4)
- **LOINC:** `3024-7` (*Thyroxine free [Mass/volume] in Serum or Plasma*)
- **Standard Unit:** `ng/dL` (SI Unit: $\text{pmol/L}$, factor $\times 12.87$)
- **Adult Reference Range:** $0.8\text{--}1.8\text{ ng/dL}$ ($10.0\text{--}23.0\text{ pmol/L}$)
- **Emergency Red-Flag Threshold:**
  - Critical Low $< 0.4\text{ ng/dL}$ (Profound hypothyroid state).
  - Critical High $> 3.0\text{ ng/dL}$ (Overt thyrotoxicosis / impending thyroid storm).
- **Primary Organ:** `thyroid` | **Specialist Routing:** Endocrinologist
- **Authoritative Citation:**
  American Thyroid Association (ATA) Guidelines 2014 & 2016.

---

### 4.6 Hematology & Reticuloendothelial System (Spleen & Stomach)

#### 26. Hemoglobin
- **LOINC:** `718-7` (*Hemoglobin [Mass/volume] in Blood*)
- **Standard Unit:** `g/dL`
- **Adult Reference Range:**
  - Adult Males: $13.8\text{--}17.2\text{ g/dL}$ (WHO anemia cut-off: $< 13.0\text{ g/dL}$)
  - Adult Females: $12.1\text{--}15.1\text{ g/dL}$ (WHO anemia cut-off: $< 12.0\text{ g/dL}$)
- **Emergency Red-Flag Threshold:**
  - Critical Low $< 7.0\text{ g/dL}$ (Severe life-threatening anemia; triggers restrictive transfusion protocol per AABB guidelines, hemorrhagic shock risk).
  - Critical High $> 20.0\text{ g/dL}$ (Severe polycythemia, hyperviscosity syndrome).
- **Primary Organ:** `stomach` (Gastrointestinal blood loss etiology) | **Secondary Organ:** `kidneys` (Erythropoietin deficiency) | **Specialist Routing:** Hematologist / Gastroenterologist
- **Authoritative Citation:**
  Carson JL, Stanworth SJ, Guyatt G, et al. Red Blood Cell Transfusion: 2023 AABB International Clinical Practice Guidelines. *JAMA* 2023; 330(19):1892–1902. **DOI:** [10.1001/jama.2023.12914](https://doi.org/10.1001/jama.2023.12914). **PMID:** [37824153](https://pubmed.ncbi.nlm.nih.gov/37824153/).

#### 27. Platelet Count
- **LOINC:** `777-3` (*Platelets [#/volume] in Blood by Automated count*)
- **Standard Unit:** $\times 10^3/\mu\text{L}$ (or $\times 10^9/\text{L}$)
- **Adult Reference Range:** $150.0\text{--}450.0 \times 10^3/\mu\text{L}$
- **Emergency Red-Flag Threshold:**
  - Critical Low $< 20.0 \times 10^3/\mu\text{L}$ (Severe thrombocytopenia; high risk of spontaneous intracranial, gastrointestinal, or pulmonary hemorrhage; splenic sequestration).
  - Critical High $> 1000.0 \times 10^3/\mu\text{L}$ (Extreme reactive or autonomous thrombocytosis; paradoxically elevated thrombotic and bleeding risks).
- **Primary Organ:** `spleen` | **Specialist Routing:** Hematologist
- **Authoritative Citation:**
  Kaufman RM, Djulbegovic B, Gernsheimer T, et al. Platelet Transfusion: A Clinical Practice Guideline From the AABB. *Ann Intern Med* 2015; 162(3):205–213. **DOI:** [10.7326/M14-1589](https://doi.org/10.7326/M14-1589). **PMID:** [25383671](https://pubmed.ncbi.nlm.nih.gov/25383671/).

#### 28. White Blood Cell Count (WBC / Leukocytes)
- **LOINC:** `6690-2` (*Leukocytes [#/volume] in Blood by Automated count*)
- **Standard Unit:** $\times 10^3/\mu\text{L}$
- **Adult Reference Range:** $4.5\text{--}11.0 \times 10^3/\mu\text{L}$
- **Emergency Red-Flag Threshold:**
  - Critical Low $< 2.0 \times 10^3/\mu\text{L}$ (Profound leukopenia/agranulocytosis; high susceptibility to opportunistic, fulminant sepsis).
  - Critical High $> 30.0 \times 10^3/\mu\text{L}$ (Severe leukemoid reaction or acute leukemia blast crisis).
- **Primary Organ:** `spleen` | **Specialist Routing:** Hematologist / Infectious Disease
- **Authoritative Citation:**
  Evans L, Rhodes A, Alhazzani W, et al. Surviving Sepsis Campaign: International Guidelines for Management of Sepsis and Septic Shock 2021. *Crit Care Med* 2021; 49(11):e1063–e1143. **DOI:** [10.1097/CCM.0000000000005337](https://doi.org/10.1097/CCM.0000000000005337). **PMID:** [34605781](https://pubmed.ncbi.nlm.nih.gov/34605781/).

---

## 5. Audit & Cross-Verification Report for `data/organ-registry.json`

During the comprehensive biomedical audit of `data/organ-registry.json`, several critical anatomical and clinical omissions were identified and rectified:

### 5.1 Rectification 1: Heart Camera Focal Center (Dextrocardia Bug)
- **Pre-Audit Defect:** In `data/organ-registry.json`, the heart entry declared `camera_focus.center` as `[-0.02, 1.28, 0.05]`.
- **Anatomical Violation:** Under the canonical glTF coordinate system ($-X = \text{Patient Right}$, $+X = \text{Patient Left}$), an $X$-coordinate of $-0.02$ positioned the heart focus inside the right hemithorax (dextrocardia), contradicting normal human anatomy (situs solitus) where 2/3 of cardiac mass and the cardiac apex point leftward toward the 5th intercostal space ($+X$).
- **Remediation:** Centroid rectified to `[0.02, 1.28, 0.05]`. Confirmed in unit tests in `tests/unit/assets/test_anatomical_bounding_boxes.py::test_lateralization_patient_left_right`.

### 5.2 Rectification 2: Alignment of `analyte_to_organ_map`
- **Pre-Audit Defect:** `analyte_to_organ_map` contained only 21 entries and omitted several core analytes present in individual organ `associated_lab_tests`. Furthermore, `Serum Amylase` was missing from both `pancreas` lab tests and the mapping table.
- **Remediation:**
  1. Appended `Serum Amylase` (LOINC `1798-8`, $28\text{--}100\text{ U/L}$, red flag $>300\text{ U/L}$) to `pancreas.associated_lab_tests`.
  2. Added complete mappings for 7 essential clinical analytes:
     - `GGT` $\to$ Primary: `gallbladder`, Secondary: `liver` (LOINC `2324-2`)
     - `ALBUMIN` $\to$ Primary: `liver`, Secondary: `kidneys` (LOINC `1751-7`)
     - `POTASSIUM` $\to$ Primary: `kidneys`, Secondary: `heart` (LOINC `2823-3`)
     - `SODIUM` $\to$ Primary: `kidneys`, Secondary: `brain` (LOINC `2951-2`)
     - `AMYLASE` $\to$ Primary: `pancreas` (LOINC `1798-8`)
     - `WBC` $\to$ Primary: `spleen` (LOINC `6690-2`)
     - `URINE_NITRITE` $\to$ Primary: `bladder`, Secondary: `kidneys` (LOINC `5802-4`)
  3. Total mapped analytes expanded from 21 to 28, satisfying all coverage requirements in F-018.

---

## 6. Verification Contract for Lane B (3D Model Upgrade & Pipeline Gates)

All 3D assets produced by Lane B (`assets/model/body.high.glb`, `assets/model/body.low.glb`) must comply with the automated testing gates established in `tests/unit/assets/test_anatomical_bounding_boxes.py`:

1. **Torso Envelope Compliance:** Every exported viscus mesh bounding box must lie entirely within $X \in [-0.25, 0.25]\text{ m}$, $Y \in [0.70, 1.80]\text{ m}$, and $Z \in [-0.20, 0.20]\text{ m}$.
2. **Strict Levocardia:** Cardiac mesh centroids and apex vertices must register $X > 0.0$ in glTF space.
3. **Renal Asymmetry:** The right kidney mesh must sit $1.5\text{--}2.5\text{ cm}$ inferior to the left kidney ($Y_{\text{left}} - Y_{\text{right}} \in [0.015, 0.030]\text{ m}$).
4. **Retroperitoneal Placement:** Kidneys and pancreas must maintain $Z < 0.0$ and register deeper than anterior visceral surfaces ($Z_{\text{kidneys}} < Z_{\text{liver}}$, $Z_{\text{pancreas}} < Z_{\text{stomach}}$).
5. **No Procedural Primitives:** As mandated in `docs/tasks/MODEL-01.md`, organ meshes must not be synthesized from primitive spheres or capsules; all geometry must originate from clinician-reviewed synthetic anatomical references.

---

## 7. Complete Guideline Bibliography & Primary Literature Citations

1. **Adrogué HJ, Madias NE.** Hypernatremia. *N Engl J Med* 2000; 342(20):1493–1499. DOI: 10.1056/NEJM200005183422006.
2. **Adrogué HJ, Madias NE.** Hyponatremia. *N Engl J Med* 2000; 342(21):1581–1589. DOI: 10.1056/NEJM200005253422107.
3. **American Diabetes Association (ADA).** Standards of Care in Diabetes—2024. *Diabetes Care* 2024; 47(Suppl. 1):S1–S343. DOI: 10.2337/dc24-S002.
4. **Banks PA, Bollen TL, Dervenis C, et al.** Classification of acute pancreatitis—2012: revision of the Atlanta classification and definitions by international consensus. *Gut* 2013; 62(1):102–111. DOI: 10.1136/gutjnl-2012-302779.
5. **Barocas DA, Boorjian SA, Alvarez RD, et al.** Microhematuria: AUA/SUO Guideline. *J Urol* 2020; 204(4):778–786. DOI: 10.1097/JU.0000000000001297. PMID: 32698717.
6. **Biggins SW, Angeli P, Garcia-Tsao G, et al.** Causes, Evaluation, and Management of Ascites for Patients With Cirrhosis: 2021 Practice Guidance by AASLD. *Hepatology* 2021; 74(2):1014–1048. DOI: 10.1002/hep.31884. PMID: 33942398.
7. **Bonkat G, Bartoletti R, Bruyère F, et al.** EAU Guidelines on Urological Infections 2023. European Association of Urology Guidelines Office, Arnhem, Netherlands.
8. **Byrne RA, Rossello X, Coughlan JJ, et al.** 2023 ESC Guidelines for the management of acute coronary syndromes. *Eur Heart J* 2023; 44(38):3720–3826. DOI: 10.1093/eurheartj/ehad191. PMID: 37622654.
9. **Carson JL, Stanworth SJ, Guyatt G, et al.** Red Blood Cell Transfusion: 2023 AABB International Clinical Practice Guidelines. *JAMA* 2023; 330(19):1892–1902. DOI: 10.1001/jama.2023.12914. PMID: 37824153.
10. **European Association for the Study of the Liver (EASL).** EASL Clinical Practice Guidelines: management of cholestatic liver diseases. *J Hepatol* 2009; 51(2):237–267. DOI: 10.1016/j.jhep.2009.04.009. PMID: 19501929.
11. **EASL.** EASL Clinical Practice Guidelines: Drug-induced liver injury. *J Hepatol* 2019; 70(6):1222–1261. DOI: 10.1016/j.jhep.2019.02.014. PMID: 30926241.
12. **Evans L, Rhodes A, Alhazzani W, et al.** Surviving Sepsis Campaign: International Guidelines for Management of Sepsis and Septic Shock 2021. *Crit Care Med* 2021; 49(11):e1063–e1143. DOI: 10.1097/CCM.0000000000005337. PMID: 34605781.
13. **Garber JR, Cobin RH, Gharib H, et al.** Clinical practice guidelines for hypothyroidism in adults: cosponsored by the AACE and the ATA. *Endocr Pract* 2012; 18(6):988–1028. DOI: 10.4158/EP12280.GL. PMID: 23246604.
14. **Global Initiative for Chronic Obstructive Lung Disease (GOLD).** Global Strategy for the Diagnosis, Management, and Prevention of Chronic Obstructive Pulmonary Disease: 2024 Report. GOLD, 2024.
15. **Heidenreich PA, Bozkurt B, Aguilar D, et al.** 2022 AHA/ACC/HFSA Guideline for the Management of Heart Failure. *Circulation* 2022; 145(18):e895–e1032. DOI: 10.1161/CIR.0000000000001063. PMID: 35363499.
16. **Inker LA, Eneanya ND, Coresh J, et al.** New Creatinine- and Cystatin C-Based Equations to Estimate GFR without Race. *N Engl J Med* 2021; 385(19):1737–1749. DOI: 10.1056/NEJMoa2102953. PMID: 34554658.
17. **Januzzi JL, van Kimmenade R, Lainchbury J, et al.** NT-proBNP testing for diagnosis and short-term prognosis in acute destabilized heart failure: an international pooled analysis of 1256 patients (ICON study). *Am J Cardiol* 2006; 97(2):26–31. DOI: 10.1016/j.amjcard.2005.08.006. PMID: 16442359.
18. **Jonklaas J, Bianco AC, Bauer AJ, et al.** Guidelines for the treatment of hypothyroidism: prepared by the ATA task force. *Thyroid* 2014; 24(12):1670–1751. DOI: 10.1089/thy.2014.0028.
19. **Kaufman RM, Djulbegovic B, Gernsheimer T, et al.** Platelet Transfusion: A Clinical Practice Guideline From the AABB. *Ann Intern Med* 2015; 162(3):205–213. DOI: 10.7326/M14-1589. PMID: 25383671.
20. **Kidney Disease: Improving Global Outcomes (KDIGO) CKD Work Group.** KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease. *Kidney Int* 2024; 105(4S):S117–S314. DOI: 10.1016/j.kint.2023.10.018.
21. **KDIGO.** KDIGO Clinical Practice Guideline for Acute Kidney Injury. *Kidney Int Suppl* 2012; 2(1):1–138.
22. **Konstantinides SV, Meyer G, Becattini C, et al.** 2019 ESC Guidelines for the diagnosis and management of acute pulmonary embolism. *Eur Heart J* 2020; 41(4):543–603. DOI: 10.1093/eurheartj/ehz405. PMID: 31504429.
23. **Kwo PY, Cohen SM, Lim JK.** ACG Clinical Guideline: Evaluation of Abnormal Liver Chemistries. *Am J Gastroenterol* 2017; 112(1):18–35. DOI: 10.1038/ajg.2016.517. PMID: 27995906.
24. **Mitsuhashi M, Fujieda K, Tamura T, et al.** BodyParts3D: 3D structure database for anatomical concepts. *Nucleic Acids Res* 2009; 37(Database issue):D782–D785. DOI: 10.1093/nar/gkn613. PMID: 18835852.
25. **Netter FH.** *Atlas of Human Anatomy*, 8th ed. Philadelphia: Elsevier, 2022.
26. **O'Driscoll BR, Howard LS, Earis J, Mak V.** BTS guideline for oxygen use in adults in healthcare and emergency settings. *Thorax* 2017; 72(Suppl 1):ii1–ii90. DOI: 10.1136/thoraxjnl-2016-209729.
27. **Palmer BF, Clegg DJ.** Diagnosis and Treatment of Hyperkalemia. *N Engl J Med* 2018; 379(25):2446–2454. DOI: 10.1056/NEJMra1710928. PMID: 30575613.
28. **Spasovski G, Vanholder R, Allolio B, et al.** Clinical practice guideline on diagnosis and treatment of hyponatraemia. *Eur J Endocrinol* 2014; 170(3):G1–G47. DOI: 10.1530/EJE-13-1020. PMID: 24569125.
29. **Standring S, ed.** *Gray's Anatomy: The Anatomical Basis of Clinical Practice*, 42nd ed. London: Elsevier, 2021.
30. **Tenner S, Baillie J, DeWitt J, Vege SS.** American College of Gastroenterology Guideline: Management of Acute Pancreatitis. *Am J Gastroenterol* 2013; 108(9):1400–1415. DOI: 10.1038/ajg.2013.218. PMID: 23896955.
31. **Thygesen K, Alpert JS, Jaffe AS, et al.** Fourth Universal Definition of Myocardial Infarction (2018). *Circulation* 2018; 138(20):e618–e651. DOI: 10.1161/CIR.0000000000000617. PMID: 30571511.
32. **Tietz NW.** *Tietz Textbook of Clinical Chemistry and Molecular Diagnostics*, 6th ed. St. Louis: Elsevier, 2018.
33. **World Health Organization (WHO).** *Haemoglobin concentrations for the diagnosis of anaemia and assessment of severity*. Geneva: World Health Organization, 2011.
