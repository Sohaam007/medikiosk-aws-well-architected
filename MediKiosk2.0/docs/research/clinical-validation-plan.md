# CardioVision Clinical-Evaluation Plan

**Status:** Plan only. No clinical validation has been performed.

This document translates the IMDRF SaMD clinical-evaluation structure into a
future evidence plan. It does not classify the product, authorize a pilot, or
replace qualified clinical and regulatory review.

## Draft intended-use statement

> MediKiosk CardioVision is a local screening-support component that estimates a
> cardiovascular review signal from declared structured inputs to help a
> clinician prioritize review. It is not a diagnosis, does not replace testing
> or clinical judgment, and does not autonomously select treatment or emergency
> disposition.

This wording is a review draft. Soham and an external clinical reviewer must
approve the final intended-use statement before any pilot.

## Evidence layers

| Layer | Question | Current evidence | Missing gate |
|---|---|---|---|
| Valid clinical association | Is the output associated with the target condition for the declared use? | Source dataset and CAD literature provide background association only. | Clinical owner review, intended-use-specific literature synthesis, and justification of the target population and outcome. |
| Analytical validation | Does the implementation process declared inputs into reliable outputs? | Local adapters, model artifacts, checksums, and reported cross-validation metrics exist. | Reproducible training/import pipeline, independent rerun, calibration/subgroup analysis, invalid-input tests, and locked evaluation protocol. |
| Clinical validation | Does use in the intended population and workflow produce a meaningful, safe outcome? | None. | Approved protocol, representative data or supervised pilot, clinician workflow/usability study, safety monitoring, and external review. |

## Required next study package

1. Freeze the intended use, target population, outcome definition, and decision
   role before collecting or evaluating new data.
2. Create a data-use/provenance manifest for every source, including permission,
   geography, collection site, inclusion/exclusion rules, and missingness.
3. Rebuild the model from a versioned pipeline and lock an untouched evaluation
   set. Do not tune thresholds on the evaluation set.
4. Report discrimination, calibration, sensitivity, specificity, PPV, NPV,
   confidence intervals, subgroup results, missing-data behavior, and resource
   profile.
5. Obtain clinician review of the explanation, referral boundary, red-flag and
   critical-veto interaction, and safe failure behavior.
6. Run a supervised usability/workflow study using synthetic or approved
   de-identified data before any real-patient pilot.
7. Define adverse-event, override, audit, rollback, and post-deployment
   monitoring procedures with a named operational owner.

## Stop conditions

Stop promotion when the data source or permission is unclear, the evaluation
set overlaps development data, subgroup coverage is inadequate, a visual or
assistant output implies diagnosis, a critical veto can be bypassed, or a
qualified clinical/regulatory reviewer is missing.

## Reporting checklist

The next model report must map to TRIPOD+AI and the project model-governance
requirements. At minimum it must link:

- `model_id`, version, checksum, and rollback artifact;
- source and license/provenance record;
- input schema, preprocessing, missing-data policy, and thresholds;
- development/evaluation split and exact command/seed/environment;
- calibration, subgroup, invalid-input, and failure-path results;
- limitations and intended-use boundaries;
- reviewer names, dates, unresolved risks, and promotion decision.

## References

- [IMDRF/SaMD N41: Clinical Evaluation](https://www.imdrf.org/documents/software-medical-device-samd-clinical-evaluation)
- [TRIPOD+AI statement](https://doi.org/10.1136/bmj-2023-078378)
- [WHO Ethics and governance of AI for health](https://www.who.int/publications/i/item/9789240029200)
- [WHO Regulatory considerations on AI for health](https://www.who.int/publications/i/item/9789240078871)
- [`docs/MODEL_GOVERNANCE.md`](../MODEL_GOVERNANCE.md)
- [`eval/corpora/SOURCES.md`](../../eval/corpora/SOURCES.md)
