# F-013 — Synthetic Evaluation Corpus and Provenance Manifest

## Identity

- Feature: Synthetic evaluation corpus and provenance manifest
- Phase: Track B foundation with SEVA claim support
- Owner: Aditya
- Reviewers: Swapnil and Pabitra
- Branch: `feat/f013-synthetic-evaluation-corpus`
- Depends on: F-012 research handoff

## User outcome

Model and workflow owners can run a repeatable offline evaluation against clearly
synthetic inputs without treating source-derived health data as synthetic or
leaking identifiers into fixtures.

## Current evidence

- Empty generator modules: `eval/corpora/synthetic_patients.py` and
  `eval/corpora/synthetic_documents.py`.
- Provenance register: `eval/corpora/SOURCES.md`.
- Unsafe-for-demo source-shaped holdout: `models/cardiovision/demo_holdout_raw.json`.
- Research decisions: `docs/research/clinical-validation-plan.md` and
  `docs/research/literature-review.md`.
- Relevant tests: `tests/unit/`, `tests/integration/`, and model evaluation
  checks under `eval/`.

## Scope

- Allowed paths:
  - `eval/corpora/`
  - `eval/` evaluation helpers and reports
  - model/evaluation-focused tests
  - `eval/corpora/SOURCES.md`
  - `docs/UNVERIFIED.md`, only when the verified evidence state changes
  - this packet
- Forbidden paths:
  - raw or identifiable health data;
  - `demo_holdout_raw.json` as a synthetic replacement or new training input;
  - secrets, provider credentials, external calls, and PHI logging;
  - clinical thresholds, API contracts, frontend code, and legacy trees.
- Explicitly out of scope:
  - clinical validation or regulatory classification;
  - repairing the provenance of the existing source-derived holdout;
  - changing the CardioVision model artifact or publishing performance claims;
  - provider integration or patient-facing demo data changes.

## Contract and safety

- Generators accept an explicit seed and produce deterministic, schema-valid
  records with opaque IDs only.
- A manifest records generator version, seed, record counts, schema version,
  license/creation basis, split policy, and checksum.
- Synthetic records must be clearly labeled and must not resemble or copy a
  source row in a way that could be mistaken for de-identified patient data.
- The corpus is an engineering/evaluation fixture, not evidence of clinical
  performance or population representativeness.
- No external egress is introduced; the default execution is offline.

## AI dispatch

- Gemini Flash high-effort target: **85%** — deterministic generators, schema
  tests, fixed-seed checks, manifest serialization, and checksum comparison.
- Astra target: **15%** — provenance-risk escalation and boundary review only.
- Aditya remains the human owner; Swapnil reviews evaluation suitability and
  Pabitra reviews repeatability and privacy.
- The agent must never read, replace, or relabel `demo_holdout_raw.json` as
  synthetic data.

## Acceptance criteria

- [x] Patient and document generator modules contain deterministic, tested implementations (`eval/corpora/synthetic_patients.py`, `eval/corpora/synthetic_documents.py`).
- [x] A seed, schema/version, generator revision, split policy, and checksum are recorded in machine-readable manifests (`eval/corpora/manifest.json` and `eval/manifests/synthetic_corpus_manifest.json`).
- [x] Tests prove repeatability, opaque identifiers, valid ranges, absence of names, phone numbers, ABHA/Aadhaar IDs, transcripts, or raw PHI, and disjointness from holdout data (`tests/unit/test_synthetic_corpus.py` and `tests/unit/eval/test_synthetic_corpus.py`).
- [x] The provenance register distinguishes this synthetic corpus from the source-derived CardioVision holdout (`eval/corpora/SOURCES.md`, entry D-005).
- [x] The generated corpus can be consumed offline by the intended evaluation command without credentials or network access.
- [x] No clinical, fairness, Indian-population, or deployment claim is added.

## Verification

- Focused commands:
  `uv run --extra dev python -m pytest tests/unit/test_synthetic_corpus.py -v` (8 passed)
  `uv run --extra dev python -m pytest tests/unit/eval/test_synthetic_corpus.py -v` (6 passed)
- Downstream commands:
  `uv run --extra dev python -m pytest tests/ -q` (345 passed)
  `python scripts/check_repo_hygiene.py` (PASS)
  `git diff --check` (PASS)
  `uv run --extra dev ruff check src/ tests/ eval/ scripts/` (PASS)
  `uv run --extra dev ruff format --check src/ tests/ eval/ scripts/` (PASS)
  `uv run --extra dev mypy src/ --strict` (PASS)
- Manual check:
  Generated corpora with seed 42 twice; verified identical SHA-256 checksums matching manifest.

## Rollback

Remove the generator and manifest changes if provenance, determinism, or fixture
safety cannot be demonstrated. Keep the source-derived holdout blocked from demo
and training use.

## Documentation updates

- [x] `eval/corpora/SOURCES.md` (updated D-005 to Implemented & Verified with checksums)
- [x] `docs/tasks/active/F-013-synthetic-evaluation-corpus.md`
- [ ] Model/evaluation report if the corpus is used by F-004
