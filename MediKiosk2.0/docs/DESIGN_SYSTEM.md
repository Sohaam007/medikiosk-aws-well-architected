# MediKiosk 2.0 — Design System Direction

The frontend is moving from scattered utility styling to a custom,
shadcn-compatible component system. The goal is a recognizable clinical product,
not a default Tailwind starter.

## Design principles

- Calm, trustworthy, and legible before decorative.
- Large touch targets and strong focus states for kiosk use.
- Dense, scannable data hierarchy for clinicians.
- High-contrast emergency states without alarm fatigue.
- Progressive enhancement for 3D, animation, audio, and network features.
- Same design language across landing, kiosk, clinician, passport, and routing.

## Token families

Define tokens in CSS/custom theme files before using them in components:

- semantic colors: background, surface, text, muted, border, primary, accent,
  success, warning, emergency, cardio;
- typography: display, heading, body, label, mono;
- spacing and layout grid;
- radius and elevation;
- motion duration/easing and reduced-motion behavior;
- kiosk target sizes and clinician density modes.

### F-002 implementation tokens

The active frontend defines the shared visual tokens in `frontend/src/index.css`
using the `--mk-*` namespace. The current palette is intentionally calm and
high-contrast: navy ink and surfaces for clinical density, sky/cyan for primary
actions, emerald for confirmed local states, amber for review boundaries, and
rose/red for urgent guidance. Components should consume these semantic families
instead of introducing a new page-specific palette.

The shared interaction rules are:

- controls and primary links use at least a 48px touch target;
- clinician density supports 'normal' and 'compact' modes for high-throughput review while preserving 48px minimum touch targets;
- keyboard focus uses a 3px amber outline with a 3px offset;
- the navigation collapses into two full-width controls below 760px;
- the landing journey uses a single-column card layout below the large-screen
  breakpoint;
- `prefers-reduced-motion: reduce` disables transitions and repeated animation;
- status meaning is written as text and is never conveyed by color alone.

The landing surface labels the current journey as a local prototype and keeps
provider-capable, mock, offline, and clinician-review boundaries visible before
the user enters either active workflow.

## Component layers

```text
components/ui/       shadcn-compatible primitives
components/layout/   shells, navigation, banners, responsive containers
components/<domain>/ product components and clinical states
features/<capability>/ data, hooks, UI, and acceptance tests
pages/               route-level composition only
```

## Required states

Every data-backed component must design:

- loading/skeleton;
- empty/no-result;
- offline/unavailable;
- validation error;
- provider failure;
- success/confirmation;
- clinician review or disclaimer state where applicable.

## Clinical UI rules

- Do not use color alone for severity.
- Keep “screening support only” visible next to CardioVision results.
- Make emergency/veto actions visually and semantically distinct from commerce.
- Never show a local mock as a live provider confirmation.
- Never place unredacted PHI in demo screenshots or sample content.
