# Editable PPT Export (Text + Images) Design

## Goal
Enable an editable export path that maps HTML slides into PPTX text boxes and images (h1/h2/p/ul/li/img), preserving font family/size and producing real bullet lists.

## Scope
- In: text elements (h1/h2/p/ul/li), images (<img>), per-slide layout extraction, PPTX generation via PptxGenJS.
- Out: SVG/canvas, shapes, complex CSS effects, background images, multi-level lists beyond one level.

## Architecture
Tauri app orchestrates export. Playwright renders the HTML and extracts a simplified layout JSON. Node sidecar (PptxGenJS) consumes the JSON to create PPTX slides with editable text and images.

## Data Flow
1) Load local HTML via file:// and wait for render settle.
2) Select slides via fixed `.slide` selector.
3) For each slide, extract layout items:
   - Text nodes: content, bbox, font family/size/weight, color, alignment.
   - Lists: ordered bullet strings and bbox.
   - Images: src, bbox, natural size if available.
4) Serialize layout JSON to sidecar.
5) Sidecar generates PPTX and returns output path.

## Layout JSON (v1)
Per slide:
- `id`: string
- `width`, `height`: numbers (px)
- `elements`: array of:
  - `type: "text"`
    - `text`: string
    - `bbox`: { x, y, width, height }
    - `style`: { fontFamily, fontSizePx, fontWeight, color, align }
  - `type: "bullets"`
    - `items`: string[]
    - `bbox`: { x, y, width, height }
    - `style`: same as text
  - `type: "image"`
    - `src`: string
    - `bbox`: { x, y, width, height }

## PPTX Mapping
- Slide size: 16:9 (13.333 x 7.5 in).
- Convert px -> pt based on slide pixel dimensions.
- Text and bullets use PptxGenJS text boxes; bullets use real bullet config.
- Images use `addImage` with file/data URL.
- Font family is passed through from computed style (best-effort).

## Error Handling
- Missing slides: fail with clear error.
- Missing image assets: warn and continue (skip image).
- Unsupported nodes: ignore and continue (no rasterization in v1).

## Testing
- JS tests for layout JSON structure (text, bullets, images).
- Sidecar tests to verify slide count and text presence.
- Manual check in Keynote/PowerPoint for editability.
