# MediKiosk 2.0 — QA Runbook

**Role:** authoritative operational instructions for running, testing, and verifying the application, assets, and QA suites.

## 1. Environment & Setup

- Pinned runtimes: Python `3.11.9` (`.python-version`), Node `24.19.0` (`.nvmrc`).
- Python package manager: `uv`.
- Frontend package manager: `npm`.

### Dependency Installation

```powershell
uv sync --frozen --extra dev
cd frontend; npm ci; cd ..
```

## 2. Running Local Services

### Automated Launcher (One-Click)

```powershell
.\start_dev.bat
# Or without opening default browser window:
.\start_dev.bat -NoBrowser
```

### Manual Individual Commands

**Backend (port 8000):**
```powershell
uv run uvicorn medikiosk.api.app:create_app --factory --reload --host 127.0.0.1 --port 8000
```
Health check endpoint: `http://127.0.0.1:8000/api/health`

**Frontend (port 5173):**
```powershell
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```
Frontend URL: `http://127.0.0.1:5173`

## 3. Verification Commands

### Full Python / Backend Suite
```powershell
uv run --extra dev python -m pytest tests/ -q
```

### Static Quality Checks
```powershell
uv run --extra dev ruff check src/ tests/
uv run --extra dev ruff format --check src/ tests/
uv run --extra dev mypy src/ --strict
```

### Frontend Build & Lint
```powershell
cd frontend
npm run lint
npm run build
cd ..
```

### Asset & 3D Validation
```powershell
python scripts/validate_assets.py --manifest blender/manifests/asset-manifest.json --strict --check-glb
npx gltf-validator -i assets/model/body.high.glb
npx gltf-validator -i assets/model/body.low.glb
```

### Repository Hygiene
```powershell
python scripts/check_repo_hygiene.py
git diff --check
```

## 4. Headless Browser Verification & Screenshots

Using Chromium or Edge with GPU / SwiftShader flags:
```powershell
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless --disable-gpu --screenshot=docs/qa/baseline-chrome.png http://127.0.0.1:5173
```
Or via automated Playwright / Node scripts under `scripts/`.
