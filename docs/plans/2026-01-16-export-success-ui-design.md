# Export Success UI/UX Design (2026-01-16)

## Goal
Improve the post-export experience by guiding users to the next best action, with “Open PPTX” as the primary CTA and “Open folder” as a secondary action.

## Scope
- Success state of the export flow only.
- Keep the core export interaction intact; avoid adding new configuration screens.

## Proposed Structure
- Success card replaces the generic success message region.
- Header: success title + short guidance line.
- Summary block: key output metadata (file name, export duration).
- Action block: primary “Open PPTX”, secondary “Open folder”.

## UI/Interaction Notes
- Primary CTA is visually emphasized and placed first.
- Secondary CTA is available but de-emphasized.
- Error state remains separate and visible only on failure.
- Status line (“Export complete”) remains for continuity but is no longer the only feedback.

## Non-Goals
- No new configuration parameters (output path, mode selection, etc.).
- No advanced metadata (page count, file size) unless available in existing APIs.

## Open Questions
- If a file-open API fails, should we display a toast or inline error? (Deferred)
