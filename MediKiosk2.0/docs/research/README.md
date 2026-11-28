# MediKiosk Research and Evidence

**Status:** Review-ready as of 2026-11-03; the documents below are evidence
preparation, not clinical validation or regulatory approval.

## Research streams

| Stream | Document | Owner | Current state |
|---|---|---|---|
| Dataset provenance | [`eval/corpora/SOURCES.md`](../../eval/corpora/SOURCES.md) | Swapnil + Aditya | Register complete for review; the training pipeline and synthetic corpus remain open in F-013/F-004. |
| Literature and governance | [`literature-review.md`](literature-review.md) | Soham + Swapnil | Targeted scoping review complete for review; not a systematic review. |
| Clinical validation | [`clinical-validation-plan.md`](clinical-validation-plan.md) | Soham | Evidence plan complete; no clinical validation has been performed. |
| 3D explanation | [`3d-explanation-research.md`](3d-explanation-research.md) | Soham + Swapnil + Soumyadeep | Soham owns clinical meaning/promotion; Swapnil owns model-factor review; Soumyadeep owns education UX; no Blender asset is implemented. |
| LangChain adoption | [`langchain-adoption.md`](langchain-adoption.md) | Soham | Current reference evaluation recorded; no runtime dependency has been added. |

## Research handoff

The research pass is complete enough for owner review. It establishes the
following decisions:

1. CardioVision remains a screening-support signal with clinician review; the
   current artifacts do not establish clinical validation or Indian-population
   performance.
2. `demo_holdout_raw.json` remains source-derived health data and is not an
   acceptable synthetic demo corpus.
3. 3D is optional patient education with a semantically equivalent 2D/text
   fallback; it cannot turn a model score into a lesion or diagnosis.
4. LangChain remains reference-only. Any future use must stay behind the
   existing provider-neutral boundary and pass a separate packet, ADR, mock,
   PHI-egress review, and offline/failure checks.

The next owners can start from these packets without reopening the research
question:

| Next packet | Owner | First output |
|---|---|---|
| [F-003](../tasks/active/F-003-demo-reset-fixtures.md) | Aditya | Resettable synthetic demo and failure fixtures |
| [F-004](../tasks/active/F-004-cardiovision-model-evidence.md) | Swapnil | Reproducible CardioVision evidence and limitations |
| [F-011](../tasks/active/F-011-seva-release-evidence.md) | Pabitra | Release evidence after Track A stabilization |
| [F-013](../tasks/active/F-013-synthetic-evaluation-corpus.md) | Aditya | Seeded synthetic corpus and provenance manifest |
| [F-014](../tasks/active/F-014-readiness-review.md) | Soham | External clinical, regulatory, privacy, and usability review packet (Review-ready in `docs/CLINICAL_REGULATORY.md`) |
| [F-015](../tasks/active/F-015-demo-claim-and-fixture-alignment.md) | Soumyadeep | Remove unsupported live-integration wording before demo evidence |

## Research rules

- Cite a stable URL or DOI and record the access date.
- Distinguish source evidence, local artifact claims, engineering hypotheses,
  and unresolved gaps.
- Do not infer clinical performance from a paper, a public dataset, a mock, or a
  cross-validation artifact.
- Do not commit raw patient data, private documents, API keys, or unlicensed
  anatomy assets.
- A research note cannot authorize a clinical, regulatory, live-provider, or
  production claim.

The bounded work packet is
[`F-012-research-provenance-and-validation-evidence.md`](../tasks/active/F-012-research-provenance-and-validation-evidence.md).
