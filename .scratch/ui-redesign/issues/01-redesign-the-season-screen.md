# 01: Redesign the Season screen

**What to build:** As a Manager, use a calm, wide, step-by-step Season screen that makes the weekly decisions quick to find and the latest Result easy to read, without changing any game rules.

**Status:** implemented

- [x] `SeasonScreen` uses a wide two-column canvas with the weekly task on the left and a sticky League Table rail on the right.
- [x] Weekly decisions are grouped into four steps: Fixture, Playing XI, Tactics, Training & advance.
- [x] All controls remain native HTML and ↑/↓ batting-order buttons are retained; no drag-and-drop.
- [x] The Squad table is available on demand through a `<details>` disclosure.
- [x] A single **Fixtures** button in the header opens a modal containing the full Fixture List; dialog closes on backdrop click, close button, or Escape.
- [x] The latest Result stays inline at the top and is dismissible.
- [x] "Save decisions" and "Play week N" remain separate; advancing is disabled until decisions are saved.
- [x] `styles.css` uses CSS custom properties, flat surfaces, system fonts with tabular numerals, visible focus rings, and reduced-motion support.
- [x] Layout stacks to one column below 900px and wide tables scroll horizontally in their own container.
- [x] All UI copy uses canonical glossary terms; no `_Avoid_` words introduced.

## Prototype reference

Full variants and fixture treatments: branch `prototype/ui-redesign`, commit `e7d961f`.

Question: "What should the redesigned SeasonScreen look like?" Answer: wide two-column cockpit (from prototype B) plus the four-step stepper (from prototype C), with the Fixture List behind a header-button popup. Rejected: inline disclosure, right-rail popup, right-rail drawer, week strip, and header-button drawer.
