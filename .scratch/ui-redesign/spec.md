Status: implemented

# UI redesign — simple, wide, and step-by-step

## Problem Statement

The v1 UI works but reads as a developer's admin form: a single narrow column, one long scroll, a nine-column Squad table stacked above every weekly control, no visual hierarchy beyond section headings. It is functional but does not feel like a deliberate game. The user asked for a "modern, minimal and simplistic" UI/UX. Grilling established that this means **simple, not simplistic** — lower visual noise and cognitive load while keeping every management decision intact.

## Solution

Redesign the existing two screens without changing game rules, routes, or the save-then-advance contract. `SeasonScreen` becomes a wide two-column canvas: the weekly task lives in a left work column driven by a four-step stepper (Fixture → Playing XI → Tactics → Training & advance), while the League Table sits in a sticky right rail. The full Fixture List moves behind a single **Fixtures** button in the header, which opens a modal dialog. The Result summary stays inline at the top, dismissible.

Implementation is dependency-free: `src/ui/styles.css` defines CSS custom properties for colour, radius and layout width; native HTML controls are retained; typography stays on the system stack with a disciplined scale and tabular numerals.

## Decisions

- **Simple, not simplistic.** "Minimal" means minimal decoration, not fewer features.
- **Existing screens only.** No new routes or top-level screens.
- **Save then advance.** "Save decisions" stays distinct from "Play week N"; only presentation-level behaviour changes are allowed.
- **Light theme only.** Neutral slate base with one refined blue accent; win/loss/tie tints retained. Team colours appear as small chips beside team names, never as page-wide theming.
- **No new dependencies.** CSS custom properties instead of a utility framework or component library; system font instead of a webfont.
- **WCAG AA baseline.** Visible focus rings, correct heading order, native controls, `<details>/<summary>` disclosures, `prefers-reduced-motion`.
- **Responsive desktop-first.** The cockpit stacks below 900px; wide tables scroll within their own container.

## Out of scope

Dark mode · new dependencies · webfonts · new screens or routes · game-rule or save/advance behaviour changes · drag-and-drop · decorative animation · automated UI tests.

## Prototype

The winning shape was selected from a throwaway UI prototype preserved on branch `prototype/ui-redesign` (commit `e7d961f`). It held four layout variants plus seven Fixture-list treatments. Verdict: **variant D** (wide cockpit + stepper) with the **header-button popup** Fixture treatment. The full prototype set is the primary source for why the alternatives were rejected; only the validated decision is kept here.
