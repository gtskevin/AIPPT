# Export Processing UI/UX Design (2026-01-16)

## Goal
Make the export-in-progress state explicit so users don’t feel the app is stuck.

## Scope
- Export button loading state and nearby messaging only.
- No progress bar or full-screen overlay.

## Proposed Behavior
- On export start, the primary button changes to a loading state:
  - Label becomes "导出中…" / "Exporting..." with a small spinner.
  - Button stays disabled to prevent duplicate exports.
- A lightweight hint appears near the actions area:
  - Example: "Processing... this usually takes a few seconds."
- On success or error, the button and hint return to normal.

## Non-Goals
- No estimated time remaining.
- No detailed progress steps.
- No modal or blocking overlay.

## Open Questions
- Should we localize the processing hint if the rest of the UI is Chinese? (Deferred)
