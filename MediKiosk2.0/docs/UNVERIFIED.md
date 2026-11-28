# Unverified and Environment-Dependent Items

This is the current verification gap list. A local mock or passing unit test
does not remove an item that requires an external environment or physical asset.

| Area | Current gap | Evidence required before promotion |
|---|---|---|
| ABDM/ABHA | Local QR/webhook/SSE simulation only | Approved sandbox callback, signature/auth proof, consent/readback, rollback. |
| PM-JAY | Mock eligibility adapter | NHA sandbox/production verification with approved credentials. |
| WhatsApp | Mock notification adapter | Meta sandbox delivery and receipt evidence with opt-in/opt-out. |
| LLM | Gemini/OpenAI provider calls not locally verified with governed PHI policy | Staging provider test, egress review, retention agreement, redacted logs. |
| ASR | Deterministic mock transcription route | Language-specific medical-speech benchmark and provider failure tests. |
| OCR | Provider-capable LLM path, no representative benchmark recorded | Synthetic/de-identified corpus metrics and human review. |
| CardioVision | Local model assets, no complete clinical evaluation report | Model card, calibration, subgroup, threshold, and external validation evidence. |
| CardioVision provenance | Source dataset and local artifact lineage are incomplete; `demo_holdout_raw.json` is source-shaped health data, not confirmed synthetic data (F-013 synthetic evaluation corpus is independent and strictly disjoint) | Import/training pipeline, permission review, source-to-artifact manifest, independent evaluation, and approved demo-data decision. |
| FHIR | Local minimal/FHIR-shaped output | External validator pass and destination acceptance. |
| Hospital routing | Local catalog/referral candidates | Fresh authenticated partner data, availability timestamp, human confirmation. |
| Payments | UI/domain groundwork | Provider webhook, reconciliation, refund, and emergency bypass tests. |
| Travel/tourism | Product target only | Partner contracts, pricing freshness, visa/travel policy, and safe booking flow. |
| Hardware | Browser simulation only | Touchscreen, webcam, microphone, printer, kiosk lockdown, and power-loss tests. |
| Blender/3D | No active asset pipeline | Clean export, manifest, performance, accessibility, and fallback evidence. |
| Production ops | Local Docker/launcher only | Managed secrets, migrations, monitoring, backup/restore, security scans, rollback drill. |
| SEVA evidence | No final screenshots/recording committed; F-003 demo reset and failure fixtures now established (`data/demo/synthetic_demo_manifest.json`, `scripts/reset_demo.py`) | Dated synthetic demo screenshots, recording, clean-clone log, and claim review. |
| Clinician integration UI | Active status cards contain fixture-style live-provider, gateway, uptime, and latency wording not backed by verified adapters | F-015 correction, synthetic-only screenshot review, and claim-matrix sign-off. |
| Clinical/regulatory readiness | Discovery packet prepared (F-014); no formal classification or external clinical review completed | Written qualified regulatory opinion (REV-04, REV-05), signed clinical workflow review (REV-01–03), DPDPA privacy assessment (REV-06, REV-07), pilot-site governance. |
| Research pack | F-012 is review-ready, but it remains a targeted scoping review and evidence plan; no systematic review or clinical validation report exists | Reviewer sign-off, reproducible model evidence, external clinical/regulatory review, and dated promotion decision. |
| Five-person workflow | Ownership model newly introduced | Each task has one named owner/reviewer and the demo/product tracks remain separated. |
