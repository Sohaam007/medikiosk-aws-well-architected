# Evaluation Corpus and Research Source Register

**Status:** Started; F-013 provenance-risk escalation recorded. Provenance review
is incomplete and no clinical validation is claimed.

**Last reviewed:** 2026-11-03

This register records where evaluation inputs and model artifacts came from, how
they are used, and what is still unknown. It is a provenance record, not a
clinical validation report. No raw patient data may be added to this register.

## Rules

Every corpus or derived artifact must record:

- stable source URL, DOI, or repository path;
- access date and license/permission status;
- population, task, label definition, and known collection context;
- transformation, split, preprocessing, and checksum where applicable;
- intended use, forbidden use, and unresolved bias/privacy risks.

## Dataset and artifact register

| ID | Asset | Origin and observed facts | Current use | Status and limitations |
|---|---|---|---|---|
| D-001 | Z-Alizadeh Sani dataset | [UCI dataset 412](https://archive.ics.uci.edu/dataset/412/z+alizadeh+sani), DOI [10.24432/C5Q31T](https://doi.org/10.24432/C5Q31T). UCI reports 303 records, 54 features, CAD/Normal labels, and a label definition based on at least 50% diameter narrowing. UCI lists CC BY 4.0. | Source lineage for the local CardioVision artifacts. | Public source metadata is recorded, but the repository does not contain the original XLSX or a reproducible import/training script. The original cohort is not an Indian community-screening cohort and is not external validation for MediKiosk. |
| D-002 | Local CardioVision model artifacts | `models/cardiovision/booster_*.json`, `calibration.json`, `feature_schema.json`, `feature_names.json`, `metrics.json`, and `reference_ranges.json`. `metrics.json` reports 303 total rows, 295 development rows, 8 holdout rows, and repeated stratified 5-fold/3-repeat cross-validation. | Optional local model mode and model metadata. | Metrics are reported by a committed artifact, not independently reproduced by this register. The training pipeline, dependency lock for model creation, and source-to-artifact transformation are not present. These artifacts do not establish clinical validation. |
| D-003 | `demo_holdout_raw.json` | `models/cardiovision/demo_holdout_raw.json` contains eight source-shaped records with clinical features and target labels. Its exact upstream row mapping and de-identification history are not recorded in the repository. | Local model holdout/demo inspection. | **Provenance-risk escalation:** treat as source-derived health data, never as synthetic data, until a named human owner documents upstream mapping, transformation/de-identification history, permission/license, and approved use. Keep blocked from screenshots, public demos, new training runs, and any synthetic-corpus manifest. |
| D-004 | Deterministic CardioVision mock | Runtime calculation and unit/API fixtures under `src/medikiosk/adapters/cardiovision/` and `tests/`. | Offline tests and SEVA demo fallback. | Generated test behavior; not a clinical dataset and not evidence of model performance. |
| D-005 | Synthetic evaluation corpus | Generated via `eval/corpora/synthetic_patients.py` (50 records, 54 features across 4 physiological cohorts) and `eval/corpora/synthetic_documents.py` (30 records, 4 document types) with fixed seed `42`. Machine-readable manifests at `eval/corpora/manifest.json` and `eval/manifests/synthetic_corpus_manifest.json`. License: Apache-2.0 / CC0 synthetic fixture; zero human participant data. | Offline engineering evaluation and pipeline testing fixture. | **Implemented & verified (F-013):** Independently generated, schema-valid synthetic records. Verified by `tests/unit/test_synthetic_corpus.py` and `tests/unit/eval/test_synthetic_corpus.py` for determinism, opaque UUIDs, range validity, and absence of PHI. Strictly disjoint from D-003 (`demo_holdout_raw.json`). Not clinical validation. |

## Current artifact checksums

SHA-256 values below identify the reviewed files; they do not prove the files'
clinical validity or the provenance of the upstream training data.

```text
eval/corpora/manifest.json                b65c355baf37da1ac5eb853a3fff0771a9453f5ac9eb0cbdbb5c38785742c6dc
eval/corpora/synthetic_patients.json      91aa47cb2912182e8e5be9a79ee1b9d56f6b43ba3b84b6f4c49255b6361a5ca5
eval/corpora/synthetic_documents.json     b62e6ee4f4a375553e6030d46ce6121765e61ce56ac400493976ed8cd9d27e33
eval/manifests/synthetic_corpus_manifest.json 441ff1fe5cbaf8cbcfaa9edbbfb19cffbf8d222d04c8ae697e85d0b2a784e57f
models/cardiovision/metrics.json          488fe964afe2ae4793dc7b246d3c4c28f0f38a8497dced654b61d34514e89f76
models/cardiovision/calibration.json      c5371e42ded65692b4ac20619441a029a0194ea18c39e7ee7d422e0b5cea9dfe
models/cardiovision/feature_schema.json    6c65aa12b1e3c93e298ece083586b647956a7f23b93694d2c207f9a4561702c9
models/cardiovision/demo_holdout_raw.json  bb14e39032fede1467fc567a464ba90cd830bbfaf47fe8e72bf2b0c6a216d090
models/cardiovision/booster_cad.json      ca7896c4345122d8b144b7c86339615706633c1a21d5abe1703ad5452040545e
models/cardiovision/booster_lad.json      abe93d28cc124182d9c113b71538909d9a28d387c5485c3ff81c6154232dcf90
models/cardiovision/booster_lcx.json      ddf7c4091da795b5a57b925e7a16d934c822bb3ea947cffdac84fdb5e5904009
models/cardiovision/booster_rca.json      28d36e1eed65eb0f56cbf8148d18fb78103357ac49a698a92b80ff9cb8aa9287
```

## F-013 provenance-risk escalation

The synthetic corpus (D-005) and the source-derived holdout (D-003) are
separate evidence objects. D-005 does not repair, replace, or establish the
provenance of D-003. No source-shaped health data may be labeled synthetic.

Under F-013, the synthetic evaluation corpus gates are now closed:

- deterministic generator implementations (`eval/corpora/synthetic_patients.py`, `eval/corpora/synthetic_documents.py`) and fixed-seed repeatability evidence;
- machine-readable schema/version, split policy, creation/license basis, counts, generator revision, and checksum recorded in `eval/corpora/manifest.json` and `eval/manifests/synthetic_corpus_manifest.json`;
- automated tests in `tests/unit/test_synthetic_corpus.py` and `tests/unit/eval/test_synthetic_corpus.py` proving repeatability, opaque UUIDs, range validity, absence of raw PHI, and disjointness from D-003;
- D-003 remains quarantined and blocked from screenshots, demos, and training runs until human clinical/legal provenance review;
- the synthetic corpus is an engineering fixture and carries no clinical validation or performance claim.

## Research sources

The literature and governance sources used to define the evidence plan are
indexed in [`docs/research/literature-review.md`](../../docs/research/literature-review.md).
The clinical validation work plan is in
[`docs/research/clinical-validation-plan.md`](../../docs/research/clinical-validation-plan.md).

## Promotion rule

No model result may be described as clinically validated, externally validated,
production-ready, or suitable for real-patient use until the provenance gaps,
independent evaluation, clinical workflow review, regulatory/privacy review, and
pilot governance gates are closed by the named human owners.
