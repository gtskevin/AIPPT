# HTML-to-PPTX macOS App Design

## Goals
- Convert locally stored, AI-generated HTML slide decks into PPTX on macOS.
- Support two modes: image mode (full-slide screenshots) and editable mode (best-effort element mapping).
- Default slide selector: `.slide`; allow user override.
- Handle JS-generated content by rendering the final static state.
- Minimal UI: choose HTML, choose mode, choose output path or default to same folder.

## Non-Goals
- Batch conversion in the first version.
- Full animation/transition export.
- Perfect editable fidelity for complex CSS effects.

## Recommended Architecture
- Tauri app with minimal frontend and Rust backend.
- Renderer: Playwright + headless Chromium for deterministic HTML rendering.
- PPTX generator: use a library (e.g., PptxGenJS via a Node sidecar or a Rust PPTX library) to create slides.
- Font resolver to embed local font files when available.

## Data Flow
1. User selects a local HTML file and optional output path.
2. Backend opens the HTML using `file://`, resolves local assets, waits for network-idle and a short settle delay.
3. Slides are detected via selector (default `.slide`), and count is returned to the UI.
4. For each slide:
   - **Image mode**: isolate target slide and capture a high-DPI screenshot.
   - **Editable mode**: extract a simplified DOM layout model and convert to PPTX elements; fall back to rasterization for complex nodes.
5. Write PPTX to the chosen location or alongside the input HTML with the same base name.

## Slide Parsing and Mapping Rules (Editable Mode)
- Isolate a single slide by hiding non-target slides and making the target visible.
- Collect per-node data: bounding box, text content, computed font properties, alignment, background, border, images.
- Mapping:
  - Text nodes from `h1-h4`, `p`, `li`, `span` to PPTX text boxes.
  - Lists converted to bullet text.
  - `<img>` and CSS `background-image` to PPTX images.
  - Simple containers with solid background and border to PPTX shapes.
  - Unsupported nodes (SVG, complex gradients, shadows, dynamic visuals) are rasterized and inserted as images at the same bounds.
- Layering approximated with DOM order and `z-index`.
- Slide size default 16:9 (13.333x7.5 in) with pixel-to-point scaling from the Chromium viewport.

## Error Handling
- No slides found: disable export and prompt for selector change.
- Missing assets: warn and continue with placeholders or rasterized fallback.
- Renderer failure: show actionable message about Chromium dependency.

## UX
- Single screen:
  - File picker for HTML.
  - Slide selector input (default `.slide`).
  - Mode switch (Image / Editable).
  - Output location toggle (same folder or choose path).
  - Progress text (e.g., "Rendering slide 3/11").
  - Final button: "Open output".

## Testing and Verification
- Local test corpus with known slide counts and key text strings.
- Image mode: verify slide count and output image dimensions.
- Editable mode: verify slide count, presence of expected text, and images embedded.
- Manual check in PowerPoint/Keynote for layout, fonts, and editability.

## Open Questions
- Preferred PPTX generation library (Rust-native vs Node sidecar).
- Font file discovery strategy for system fonts on macOS.
- Default render settle delay for JS-driven content.
