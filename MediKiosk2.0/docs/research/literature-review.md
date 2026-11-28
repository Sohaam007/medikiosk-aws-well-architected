# Targeted Literature and Governance Review

**Status:** Started scoping review; not systematic, not preregistered, and not
clinical validation.

**Review date:** 2026-11-03

## Question

What evidence and reporting practices should govern a local cardiovascular
screening prototype, a future patient-education 3D layer, and any later
language-model assistant?

## Method and limits

This first pass targeted official guidance, reporting standards, the documented
CardioVision source dataset, and reviews of 3D patient education. It was not a
systematic search, did not use duplicate screening or formal risk-of-bias
scoring, and does not support a claim that the evidence is complete. The next
research pass should record databases, search strings, inclusion/exclusion
criteria, screening decisions, and reviewer agreement before calling the work a
systematic review.

## Findings

### 1. AI for health needs explicit human and governance boundaries

WHO's *Ethics and governance of artificial intelligence for health* places
ethics, human rights, accountability, and public benefit at the center of
design, deployment, and use. WHO's *Regulatory considerations on artificial
intelligence for health* describes risk-benefit, evaluation, and monitoring
considerations while explicitly stating that it is not a jurisdiction-specific
regulatory framework.

**MediKiosk implication:** the current product must remain a screening-support
prototype with clinician review, visible uncertainty, no autonomous diagnosis,
and no claim of regulatory clearance.

### 2. Clinical evidence has distinct layers

IMDRF SaMD N41 describes clinical evaluation through three related questions:

1. Is there a valid clinical association between the output and the target
   condition?
2. Does the software produce technically accurate and reliable outputs
   (analytical validation)?
3. Does use in the intended population and care setting achieve a clinically
   meaningful purpose (clinical validation)?

**MediKiosk implication:** local cross-validation and API tests can contribute
to analytical evidence, but they do not establish clinical validation or prove
that the kiosk improves decisions in the intended population.

### 3. Prediction-model reporting must include data and subgroup context

TRIPOD+AI is a 27-item reporting guideline for studies developing or evaluating
prediction models using regression or machine-learning methods. It emphasizes
clear outcome/predictor definitions, evaluation data separate from development
data, subgroup/fairness reporting, patient/public involvement, and open-science
details.

**MediKiosk implication:** the model card must name the population, source,
split, preprocessing, missing-data behavior, calibration, subgroup coverage,
threshold rationale, and limitations. The current repository does not yet meet
that bar because the training pipeline and complete provenance record are
missing.

### 4. The current CardioVision data lineage is narrow

The UCI Z-Alizadeh Sani record describes 303 patients and 54 features for CAD
classification, with a CAD label based on at least 50% diameter narrowing. The
associated 2013 paper describes the cohort as collected at Shahid Rajaei
Cardiovascular, Medical and Research Center. This is useful source context, but
it is a small, single-center dataset and does not represent the intended Indian
community-kiosk population.

**MediKiosk implication:** the dataset can support a reproducible development
demonstration only after its import and transformation are documented. It
cannot support an Indian deployment claim, fairness claim, or clinical
validation claim by itself.

### 5. 3D education is promising but not a clinical truth engine

A 2021 scoping review of 3D models in patient communication found generally
positive reports but also called for larger studies and longer follow-up. A
2020 meta-analysis of stereoscopic 3D visualization in anatomy learning found
benefit in interactive contexts, but that evidence concerns learning outcomes,
not diagnosis or risk communication. These findings support testing a 3D layer
as an educational aid, not replacing clinical evidence or a readable 2D path.

**MediKiosk implication:** 3D remains progressive enhancement. Every scene must
have a semantically equivalent 2D/text fallback and clinician-reviewed wording.

## Evidence decisions

- Keep CardioVision labeled as screening support, not diagnosis.
- Treat the local XGBoost metrics as reported internal evidence until the
  training pipeline and independent evaluation are reproducible.
- Do not use the source-derived holdout file as synthetic demo data.
- Use TRIPOD+AI as the reporting checklist for the next model evidence pass.
- Use IMDRF's three-part clinical-evaluation structure for pilot planning.
- Evaluate 3D with comprehension, accessibility, performance, and
  misinterpretation measures; do not infer clinical benefit from visual appeal.

## Sources

1. WHO (2021), *Ethics and governance of artificial intelligence for health*,
   [9789240029200](https://www.who.int/publications/i/item/9789240029200),
   accessed 2026-11-03.
2. WHO (2023), *Regulatory considerations on artificial intelligence for
   health*, [9789240078871](https://www.who.int/publications/i/item/9789240078871),
   accessed 2026-11-03.
3. IMDRF (2017), *Software as a Medical Device (SaMD): Clinical Evaluation*,
   [N41](https://www.imdrf.org/documents/software-medical-device-samd-clinical-evaluation),
   accessed 2026-11-03.
4. FDA/IMDRF (2025), *Good Machine Learning Practice for Medical Device
   Development: Guiding Principles*,
   [FDA page](https://www.fda.gov/medical-devices/artificial-intelligence-enabled-medical-devices/good-machine-learning-practice-medical-device-development-guiding-principles),
   accessed 2026-11-03.
5. Collins et al. (2024), *TRIPOD+AI statement*, BMJ 385:e078378,
   [doi:10.1136/bmj-2023-078378](https://doi.org/10.1136/bmj-2023-078378),
   accessed 2026-11-03.
6. Alizadehsani et al. (2013), *A data mining approach for diagnosis of
   coronary artery disease*,
   [PubMed 23537611](https://pubmed.ncbi.nlm.nih.gov/23537611/), accessed
   2026-11-03.
7. UCI Machine Learning Repository, *Z-Alizadeh Sani*,
   [dataset 412](https://archive.ics.uci.edu/dataset/412/z+alizadeh+sani),
   accessed 2026-11-03.
8. Traynor et al. (2022), *The use of 3D-Printed Models in Patient Communication:
   A Scoping Review*, [doi:10.2217/3dp-2021-0021](https://doi.org/10.2217/3dp-2021-0021),
   accessed 2026-11-03.
9. Yammine and Violato (2020), *Stereoscopic three-dimensional visualisation
   technology in anatomy learning: a meta-analysis*,
   [doi:10.1111/medu.14352](https://doi.org/10.1111/medu.14352), accessed
   2026-11-03.
