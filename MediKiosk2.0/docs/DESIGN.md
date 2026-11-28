# Design System: MediKiosk 2.0 (Clinical Intake & CardioVision Kiosk)

**Project Name:** MediKiosk 2.0
**Stack:** React 19, TypeScript, Vite, Tailwind CSS
**Target Viewports:** 1920×1080 (Primary Touch Kiosk), 1440×900 (Clinician Workstation), 390×844 (Mobile Fallback)
**Standard Compliance:** WCAG 2.1 AAA High-Contrast, Section 508, Offline-First Clinical Intake

---

## 1. Visual Theme & Atmosphere

MediKiosk 2.0 marries **clinical precision** with an **approachable, calming sanctuary**. In high-stress healthcare environments—rural clinics, district hospitals, and emergency triage kiosks—the interface provides immediate clarity, zero visual ambiguity, and reassuring guidance.

The aesthetic blends tactile **Apple-inspired frosted glass elements** (`backdrop-filter: blur(24px) saturate(180%)`) with structured, utilitarian hospital surfaces. Contrast is maximized to remain readable under harsh hospital fluorescent lighting and bright daylight glare.

### Key Characteristics
- **Tactile Kiosk-First UI:** Large interactive touch zones (minimum 48×48px targets) with tactile feedback and high-visibility focus states.
- **Dual Visual Modes:**
  - *Public Kiosk Surface (Day/Light Mode):* Clean, sterile porcelain canvas (`#f8fafc`) with deep trust-anchoring Hospital Blue (`#004b87`).
  - *CardioVision & 3D HUD (Dark Viewport):* Focused, low-glare dark cockpit (`#082f49` / `#0f172a`) with biometric crosshairs, real-time retinal overlays, and 3D organ telemetry.
- **Fail-Safe Emergency Veto:** When a life-threatening risk is detected, the interface shifts instantly to high-visibility Emergency Red (`#b91c1c`), bypassing all standard routing.

---

## 2. Color Palette & Functional Roles

### Primary Foundation & Surfaces
- **Hospital Blue 700 (`#004b87`)** — Primary brand anchor. Used for primary CTAs, active kiosk step headers, and trust cues. Provides a 7.2:1 contrast ratio against white (exceeding WCAG AAA).
- **Hospital Blue 900 (`#073663`)** — Deep navy for navigation backgrounds and active pressed states.
- **Hospital Blue 50 (`#f0f7ff`)** — Soft sky tint for selected cards, input highlights, and subtle containers.
- **Clinical White (`#ffffff`)** — Card background, elevated surfaces, and modal panels.
- **Clinical Surface / Canvas (`#f8fafc`)** — Outer background canvas. Softer than pure white to eliminate harsh glare.
- **Clinical Border (`#dbe4ee`)** — Hairline 1px dividers defining layout zones without visual clutter.

### Typography & Ink Hierarchy
- **Clinical Dark / Ink (`#0f172a`)** — Primary text for headlines, symptoms, vital values (>15:1 contrast).
- **Clinical Slate / Muted (`#475569`)** — Secondary body copy, instruction subtitles, and form labels.
- **Clinical Subtle (`#64748b`)** — Metadata, timestamps, version indicators, and disabled hints.

### Clinical Status & Diagnostic Feedback
- **Emergency Red 700 (`#b91c1c`)** — Clinical vetoes, severe cardiovascular risk (>5.5:1 contrast on white).
- **Emergency Red 50 (`#fef2f2`)** — Critical alert banner backgrounds and danger card surfaces.
- **Cardio Rose (`#be123c`)** — CardioVision retinal scanning, pulse rate, and cardiac risk metrics.
- **Clinical Green 700 (`#15803d`)** — Verified biometric capture, normal vitals, low risk, completed steps.
- **Clinical Amber 700 (`#b45309`)** — Moderate risk warnings, clinician review required, pending uploads.
- **Focus Ring Amber (`#f59e0b`)** — Universally reserved for accessibility focus rings (`outline: 3px solid #f59e0b; outline-offset: 3px`).

---

## 3. Typography Rules

### Font Families
- **Primary Interface Font:** System Sans (`-apple-system`, `BlinkMacSystemFont`, `"SF Pro Display"`, `"SF Pro Text"`, `system-ui`, `"Helvetica Neue"`, `sans-serif`)
  - Warm, authoritative, universally available offline without remote CDN dependencies.
- **Telemetry & Numbers:** System Mono (`"SF Mono"`, `SFMono-Regular`, `Menlo`, `Monaco`, `Consolas`, `monospace`)
  - Used for vital signs (BP, SpO2, HR), ABHA identifiers, confidence scores, and timestamps.

### Typographic Hierarchy
| Role | Size | Weight | Line Height | Tracking | Usage |
|:---|:---|:---|:---|:---|:---|
| **Kiosk Display (H1)** | 32–40px (`2.25rem`) | Bold (700) | 1.2 | -0.02em | Welcome screen, screen phase headers |
| **Section Title (H2)** | 24–28px (`1.75rem`) | SemiBold (600) | 1.3 | -0.01em | Intake step titles, symptom categories |
| **Card Header (H3)** | 18–20px (`1.25rem`) | SemiBold (600) | 1.4 | Normal | Organ labels, question headers, queue items |
| **Body Large** | 16–18px (`1.125rem`) | Regular (400) | 1.6 | Normal | Patient instructions, clinician notes |
| **Telemetry / Vitals**| 20–28px (`1.5rem`) | Bold (700) | 1.1 | 0.05em | Blood pressure, risk percentage, heart rate |
| **Caption / Meta** | 13–14px (`0.875rem`)| Medium (500) | 1.4 | 0.01em | Field labels, timestamps, offline badges |

---

## 4. Component Stylings

### Kiosk Touch Buttons
- **Touch Target:** Minimum 48px height (often 56px–64px on primary intake buttons).
- **Corner Radius:** 12px (`0.75rem`) for standard controls; 24px (`1.5rem`) for large action cards.
- **Primary CTA:** Background `Hospital Blue 700` (`#004b87`), white text, bold font, subtle active compression (`scale(0.98)`).
- **Emergency Button:** Background `Emergency Red 700` (`#b91c1c`), white bold text, pulsing high-visibility indicator.
- **Secondary / Ghost:** 2px border in `Hospital Blue 700`, transparent background, hover background in `Hospital Blue 50`.

### Frosted Header Navigation
- **Height:** 72px sticky header.
- **Glassmorphism:** `background: rgba(8, 47, 73, 0.82); backdrop-filter: blur(24px) saturate(180%);`
- **Border:** 1px bottom border in `rgba(255, 255, 255, 0.12)`.
- **Elements:** MediKiosk logo, offline connectivity pill, emergency stop, session language switcher.

### Clinical Cards & Intake Containers
- **Card Surface:** `#ffffff` with hairline border `1px solid #dbe4ee`.
- **Card Corner Radius:** 24px (`1.5rem`).
- **Shadow:** Gentle diffused elevation `0 16px 40px rgb(15 23 42 / 8%)`.
- **Internal Padding:** 24px to 32px (`1.5rem` to `2rem`) for touch safety.

### CardioVision Retinal / 3D Body Map HUD
- **Canvas:** Dark diagnostic background `#082f49` or `#0f172a`.
- **HUD Overlays:** Cyan telemetry lines (`#06b6d4`), green tracking reticle (`#10b981`), red cardiac alerts (`#f43f5e`).
- **3D Tier Selector:** Compact toggle pills (High / Medium / Low poly) positioned on top-right of 3D canvas.
- **Organ Callouts:** Translucent pill badges (`rgba(15, 23, 42, 0.85)`) with colored severity ring.

### Emergency Clinical Veto Modal
- **Overlay:** `rgba(15, 23, 42, 0.75)` with high blur.
- **Modal Box:** 4px solid `#b91c1c` border, red header banner with exclamation shield.
- **Behavior:** Overrides routine queue and payment; presents non-dismissible clinician triage dispatch instructions.

---

## 5. Layout & Interaction Principles

1. **Touch Ergonomics:** All primary interactive elements remain within the lower 60% of the screen height for wheelchair and ergonomic accessibility on standing kiosks.
2. **Offline Resilience:** Every UI card displays immediate local feedback without blocking for remote network handshakes. Offline banners use gentle amber/slate tones rather than scary error states.
3. **Cognitive Load Minimization:** Intake steps present a single primary question per viewport card with high-contrast radio/touch pills rather than dense desktop form layouts.
