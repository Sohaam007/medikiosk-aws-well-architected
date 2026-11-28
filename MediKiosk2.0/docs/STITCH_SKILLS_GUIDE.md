# Google Stitch Skills Playbook for MediKiosk 2.0

This playbook documents how the **Google Stitch Agent Skills suite** is configured, integrated, and used within **MediKiosk 2.0** using **Google Antigravity** and the **Stitch MCP (Model Context Protocol)** server.

---

## 1. What Are Stitch Skills?

[Google Stitch](https://stitch.withgoogle.com) is Google Labs' AI-native UI/UX design generation platform. The **Stitch Skills** library (`google-labs-code/stitch-skills`) implements the open [Agent Skills standard](https://agentskills.io) (`SKILL.md`), allowing autonomous coding agents in Antigravity to:

1. **Synthesize and maintain design systems** directly from code or Stitch projects into semantic `DESIGN.md` files.
2. **Generate and edit high-fidelity screens** using enhanced, domain-specific UI/UX prompts.
3. **Round-trip between code and design**:
   - *Code to Design:* Extract running HTML/Tailwind from Vite and push into Stitch projects.
   - *Design to Code:* Convert Stitch mockups into modular, production-ready React + Tailwind components matching MediKiosk's WCAG AAA design system.
4. **Produce motion graphics walkthroughs** using Remotion for stakeholder presentations and hackathon demo videos.

---

## 2. Installed Stitch Plugins & Skills

All 16 Stitch skills across the 3 official plugins are installed and validated in Antigravity:

### 🎨 1. Design Workflows (`stitch-design`)
Located at: `~/.gemini/config/plugins/stitch-design`

| Skill | Purpose | Example MediKiosk Prompt |
|:---|:---|:---|
| **`code-to-design`** | Converts running frontend code into a Stitch project by extracting static HTML and tokens. | *"Convert the patient intake flow in `frontend/` into a Stitch project named 'MediKiosk-Intake-v2'."* |
| **`generate-design`** | Generates new UI screens or variants via Stitch MCP. | *"Generate an emergency triage intake screen with high-contrast alert banner and 48px touch pills."* |
| **`manage-design-system`** | Manages design tokens and themes across Stitch screens. | *"Upload our design system from `docs/DESIGN.md` into Stitch project `123456` and apply the Hospital Blue theme."* |
| **`extract-design-md`** | Scans source code (Tailwind, CSS vars, TSX) to synthesize a complete `DESIGN.md`. | *"Scan `frontend/src/` and update `docs/DESIGN.md` with new CardioVision tokens."* |
| **`extract-static-html`** | Extracts self-contained static HTML snapshots from local running Vite servers. | *"Extract a static snapshot of `http://localhost:5173/intake` for upload to Stitch."* |
| **`upload-to-stitch`** | Uploads local screenshots, mockups, or HTML snapshots directly to a Stitch project. | *"Upload `.stitch/intake-snapshot.html` to Stitch project `projects/987654321`."* |

### 🛠️ 2. Build & Component Generation (`stitch-build`)
Located at: `~/.gemini/config/plugins/stitch-build`

| Skill | Purpose | Example MediKiosk Prompt |
|:---|:---|:---|
| **`react-components`** | Converts Stitch layout HTML into clean, modular Vite React components matching our design system. | *"Convert screen 'Clinician Review' from Stitch project `projects/123` into a React component under `frontend/src/components/`."* |
| **`react-native`** | Generates React Native components for mobile field companion applications. | *"Export the patient summary card as a React Native component."* |
| **`react-vite-dashboard`**| Scaffolds complete dashboards with TanStack Query and Tailwind tokens. | *"Scaffold a clinician triage queue dashboard from this Stitch screen using `docs/DESIGN.md`."* |
| **`shadcn-ui`** | Implements accessible Radix/Shadcn UI primitives with custom theme mappings. | *"Build a high-contrast accessible data table for patient vitals using shadcn primitives."* |
| **`remotion`** | Programmatically creates demo video walkthroughs with smooth zooms and transitions. | *"Create a 30-second motion walkthrough video of the CardioVision intake flow."* |

### 🧭 3. Utilities & Prompt Intelligence (`stitch-utilities`)
Located at: `~/.gemini/config/plugins/stitch-utilities`

| Skill | Purpose | Example MediKiosk Prompt |
|:---|:---|:---|
| **`design-md`** | Analyzes remote Stitch screens to write a semantic `DESIGN.md`. | *"Analyze Stitch project `projects/123` and generate an updated `DESIGN.md`."* |
| **`enhance-prompt`** | Enriches simple UI prompts with professional UX terminology, accessibility keywords, and color roles. | *"Enhance this prompt: 'make a multilingual patient language selection screen for a rural kiosk'."* |
| **`stitch-loop`** | Automates end-to-end multi-page website/kiosk generation loops from a single brief. | *"Run a stitch-loop to generate a 3-step rural healthcare intake flow."* |
| **`taste-design`** | Audits and enforces anti-generic UI, strict typography scales, and high-contrast color palettes. | *"Audit our kiosk screens against `taste-design` standards for WCAG AAA clinical readability."* |
| **`site-md`** | Generates multi-page architectural site maps (`SITE.md`) for app workflows. | *"Generate a `SITE.md` mapping the 5-step patient intake and clinician review journeys."* |

---

## 3. Stitch MCP Server Configuration

The Stitch Model Context Protocol (MCP) server allows Antigravity agents to communicate directly with Stitch's backend.

### Server Status in Antigravity
The server is registered in `~/.gemini/config/mcp_config.json`:

```json
{
  "mcpServers": {
    "stitch": {
      "command": "npx",
      "args": [
        "-y",
        "@_davideast/stitch-mcp"
      ],
      "disabled": false
    }
  }
}
```

### Environment Authentication
To execute live screen generation or project uploads via Stitch, configure your environment:

1. **Option A: Stitch API Key**
   Set the API key in your shell or local environment:
   ```bash
   export STITCH_API_KEY="your-stitch-api-key"
   ```
2. **Option B: Google Cloud Application Default Credentials (ADC)**
   ```bash
   gcloud auth application-default login
   export STITCH_PROJECT_ID="your-gcp-project-id"
   ```

---

## 4. MediKiosk 2.0 Workflows with Stitch

### Workflow A: Prompting for New Kiosk Screens
When you want to prototype a new screen for MediKiosk 2.0 (e.g. a multilingual patient selector or ABHA card scanner card):

1. **Prompt Antigravity:**
   > *"Using the `enhance-prompt` and `generate-design` skills, create a high-contrast touch kiosk screen for ABHA QR code scanning and manual demographic entry. Follow `docs/DESIGN.md`."*
2. **What Happens:**
   - Antigravity activates `enhance-prompt` to inject MediKiosk's visual keywords (Hospital Blue 700 `#004b87`, 48px touch targets, frosted glass header, WCAG AAA high contrast).
   - Antigravity invokes the Stitch MCP tool `generate_screen_from_text`.
   - Stitch generates the screen layout and returns preview assets and HTML/CSS.

### Workflow B: Syncing Stitch Designs into React
When a design is approved in Stitch and you want to generate production-ready code:

1. **Prompt Antigravity:**
   > *"Use the `react-components` skill to convert screen 'PatientVitalsReview' from Stitch project `projects/<id>` into `frontend/src/components/Intake/PatientVitalsReview.tsx`."*
2. **What Happens:**
   - Antigravity downloads the HTML/CSS from Stitch.
   - Parses layout structures into TypeScript React components.
   - Replaces generic Tailwind classes with MediKiosk design tokens (`hospital-blue`, `emergency-red`, `--mk-*` variables).
   - Verifies syntax and TypeScript types.

### Workflow C: Extracting & Maintaining the Design System
Whenever frontend styling tokens change in `frontend/tailwind.config.js` or `frontend/src/index.css`:

1. **Prompt Antigravity:**
   > *"Run `extract-design-md` on `frontend/` to reconcile `docs/DESIGN.md`."*
2. **Result:**
   - Evaluates CSS variables, typography scales, touch targets, and emergency states.
   - Refreshes `docs/DESIGN.md` so future Stitch generation remains 100% synchronized with live code.

---

## 5. Verification Commands

To check the health of Stitch plugins and MCP servers in this workspace:

```powershell
# 1. Verify installed plugins
agy plugin list

# 2. Validate individual Stitch plugins
agy plugin validate "C:\Users\Acer\.gemini\config\plugins\stitch-design"
agy plugin validate "C:\Users\Acer\.gemini\config\plugins\stitch-build"
agy plugin validate "C:\Users\Acer\.gemini\config\plugins\stitch-utilities"

# 3. Check registered MCP servers
agy mcp list

# 4. Verify repository hygiene
uv run python scripts/check_repo_hygiene.py
```
