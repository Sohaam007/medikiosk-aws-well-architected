# F-007 — Medication-Safety Review and Multilingual Education Library

## Identity

- Feature: Medication-Safety Review and Multilingual Education Library
- Phase: Track B — Product Scale Foundation
- Owner: Soham
- Reviewers: Swapnil, Pabitra
- Branch: `feat/f007-medication-safety-education`

## User outcome

Clinicians can automatically evaluate electronic prescriptions and OCR-extracted medication history against clinical vitals, declared allergies, and presenting syndromes using the pharmacovigilance firewall. Patients receive culturally sensitive, lay-language medication education across 8 Scheduled Indian Languages explaining administration, lifestyle precautions, and emergency warning signs.

## Current evidence

- Pure domain DDI engine: `src/medikiosk/domain/pharma_safety.py`
- Existing DDI unit tests: `tests/unit/domain/test_pharma_safety.py`
- Clinician queue review route: `src/medikiosk/api/routes/clinician.py`
- OCR Document Service: `src/medikiosk/services/ocr_service.py`

## Scope

- Allowed paths:
  - `docs/tasks/active/F-007-medication-safety-education.md`
  - `docs/FEATURES.md`
  - `src/medikiosk/domain/pharma_education.py`
  - `src/medikiosk/services/pharma_safety_service.py`
  - `src/medikiosk/api/schemas/pharma.py`
  - `src/medikiosk/api/routes/pharma.py`
  - `src/medikiosk/api/dependencies/container.py`
  - `src/medikiosk/api/app.py`
  - `docs/openapi.json`
  - `frontend/src/client/`
  - `tests/unit/domain/test_pharma_education.py`
  - `tests/unit/services/test_pharma_safety_service.py`
  - `tests/e2e/test_pharma_routes.py`
  - `pyproject.toml`
- Forbidden paths:
  - Allowing unverified overrides of `CRITICAL_CONTRAINDICATION` alerts without explicit justification.
  - Logging patient names or identifiable prescription images.
  - External network calls to unapproved drug databases.

## Acceptance criteria

- [x] Pure domain multilingual education dictionary supporting 8 Indian languages (en, hi, bn, ta, te, mr, gu, kn) for common cardiovascular and clinical drug classes.
- [x] `PharmaSafetyService` orchestrates safety checks by querying session vitals and parsing prior OCR medication records.
- [x] API routes `POST /api/pharma/check-safety` and `GET /api/pharma/education/{drug_name}` implemented.
- [x] OpenAPI schema exported and TypeScript client generated cleanly.
- [x] Comprehensive test coverage with unit and e2e tests passing.
- [x] Strict mypy and ruff checks pass.
