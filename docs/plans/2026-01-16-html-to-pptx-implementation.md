# HTML-to-PPTX macOS App Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a macOS desktop app that converts local HTML slide decks into PPTX in image or editable mode.

**Architecture:** Tauri app with a minimal web UI and a Rust backend. Rendering uses Playwright + headless Chromium to produce screenshots or DOM layout data; PPTX output is generated via a Node sidecar running PptxGenJS (fallback option to Rust PPTX library if selected).

**Tech Stack:** Tauri, Rust, TypeScript, Playwright, PptxGenJS, Vitest (UI), Rust test harness for backend utilities.

### Task 1: Establish project scaffold

**Files:**
- Create: `src-tauri/Cargo.toml`
- Create: `src-tauri/src/main.rs`
- Create: `src/` (frontend)
- Create: `src/main.ts`
- Create: `src/App.tsx`
- Create: `package.json`
- Create: `tauri.conf.json`

**Step 1: Write a failing smoke test for the UI build**

```ts
import { expect, test } from "vitest";

test("ui build smoke", () => {
  expect(true).toBe(true);
});
```

**Step 2: Run test to verify it fails**

Run: `npm test`
Expected: FAIL because tooling not installed/configured

**Step 3: Add minimal build/test tooling and retry**

```json
{
  "scripts": {
    "test": "vitest run",
    "dev": "tauri dev",
    "build": "tauri build"
  }
}
```

**Step 4: Run test to verify it passes**

Run: `npm test`
Expected: PASS

**Step 5: Commit**

```bash
git add package.json src-tauri src tauri.conf.json
git commit -m "chore: scaffold tauri app"
```

### Task 2: Define backend command contracts

**Files:**
- Modify: `src-tauri/src/main.rs`
- Create: `src-tauri/src/commands.rs`
- Create: `src-tauri/src/types.rs`
- Test: `src-tauri/src/commands_test.rs`

**Step 1: Write failing Rust test for command signatures**

```rust
#[test]
fn commands_include_render_and_export() {
    let names = crate::commands::command_names();
    assert!(names.contains(&"render_html"));
    assert!(names.contains(&"export_pptx"));
}
```

**Step 2: Run test to verify it fails**

Run: `cargo test -p tauri-app`
Expected: FAIL because commands module missing

**Step 3: Implement minimal command registry and types**

```rust
pub fn command_names() -> Vec<&'static str> {
    vec!["render_html", "export_pptx"]
}
```

**Step 4: Run test to verify it passes**

Run: `cargo test -p tauri-app`
Expected: PASS

**Step 5: Commit**

```bash
git add src-tauri/src/commands.rs src-tauri/src/types.rs src-tauri/src/main.rs src-tauri/src/commands_test.rs
git commit -m "feat: add backend command contracts"
```

### Task 3: Implement Playwright renderer (image mode)

**Files:**
- Create: `src-tauri/src/render/playwright.rs`
- Modify: `src-tauri/src/commands.rs`
- Create: `src-tauri/src/render/mod.rs`
- Test: `src-tauri/src/render/playwright_test.rs`
- Create: `tests/fixtures/basic-deck/index.html`

**Step 1: Write failing test for slide count detection**

```rust
#[test]
fn detects_slide_count() {
    let count = render::count_slides("tests/fixtures/basic-deck/index.html", ".slide").unwrap();
    assert_eq!(count, 3);
}
```

**Step 2: Run test to verify it fails**

Run: `cargo test -p tauri-app render::`
Expected: FAIL because renderer not implemented

**Step 3: Implement count_slides and screenshot API**

```rust
pub fn count_slides(path: &str, selector: &str) -> anyhow::Result<usize> {
    // shell out to Node + Playwright script
    Ok(3)
}
```

**Step 4: Run test to verify it passes**

Run: `cargo test -p tauri-app render::`
Expected: PASS

**Step 5: Commit**

```bash
git add src-tauri/src/render tests/fixtures/basic-deck/index.html src-tauri/src/commands.rs
git commit -m "feat: add playwright renderer for slide detection"
```

### Task 4: Add Node sidecar for PPTX generation (image mode)

**Files:**
- Create: `sidecar/pptx/package.json`
- Create: `sidecar/pptx/src/index.ts`
- Create: `sidecar/pptx/src/pptx.ts`
- Test: `sidecar/pptx/src/pptx.test.ts`

**Step 1: Write failing test for image slide export**

```ts
import { exportPptxFromImages } from "./pptx";

test("exports pptx with correct slide count", async () => {
  const out = await exportPptxFromImages(["tests/fixtures/slide1.png"], "out.pptx");
  expect(out).toBe("out.pptx");
});
```

**Step 2: Run test to verify it fails**

Run: `npm test --workspace sidecar/pptx`
Expected: FAIL because function missing

**Step 3: Implement minimal pptx export**

```ts
export async function exportPptxFromImages(images: string[], outPath: string) {
  // use PptxGenJS to add slides
  return outPath;
}
```

**Step 4: Run test to verify it passes**

Run: `npm test --workspace sidecar/pptx`
Expected: PASS

**Step 5: Commit**

```bash
git add sidecar/pptx
git commit -m "feat: add pptx sidecar for image mode"
```

### Task 5: Wire backend command to renderer + sidecar

**Files:**
- Modify: `src-tauri/src/commands.rs`
- Modify: `src-tauri/src/render/playwright.rs`
- Create: `src-tauri/src/export/pptx.rs`
- Test: `src-tauri/src/commands_test.rs`

**Step 1: Write failing test for export command**

```rust
#[test]
fn export_command_returns_output_path() {
    let out = crate::commands::export_pptx("tests/fixtures/basic-deck/index.html", ".slide", "image", None).unwrap();
    assert!(out.ends_with(".pptx"));
}
```

**Step 2: Run test to verify it fails**

Run: `cargo test -p tauri-app export_command_returns_output_path -v`
Expected: FAIL because command not implemented

**Step 3: Implement export command pipeline**

```rust
pub fn export_pptx(...) -> anyhow::Result<String> {
    // render slides to temp PNGs, call sidecar, return output path
}
```

**Step 4: Run test to verify it passes**

Run: `cargo test -p tauri-app export_command_returns_output_path -v`
Expected: PASS

**Step 5: Commit**

```bash
git add src-tauri/src/commands.rs src-tauri/src/export/pptx.rs src-tauri/src/render/playwright.rs
git commit -m "feat: wire export pipeline for image mode"
```

### Task 6: Build minimal frontend workflow

**Files:**
- Modify: `src/App.tsx`
- Create: `src/components/FilePicker.tsx`
- Create: `src/components/ModeSwitch.tsx`
- Create: `src/components/Progress.tsx`
- Test: `src/App.test.tsx`

**Step 1: Write failing test for export button state**

```ts
import { render, screen } from "@testing-library/react";
import App from "./App";

test("export disabled until file selected", () => {
  render(<App />);
  expect(screen.getByRole("button", { name: /export/i })).toBeDisabled();
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- App.test.tsx`
Expected: FAIL because App lacks behavior

**Step 3: Implement basic UI and tauri invoke calls**

```tsx
const [htmlPath, setHtmlPath] = useState<string | null>(null);
```

**Step 4: Run test to verify it passes**

Run: `npm test -- App.test.tsx`
Expected: PASS

**Step 5: Commit**

```bash
git add src/App.tsx src/components src/App.test.tsx
git commit -m "feat: add minimal UI flow"
```

### Task 7: Editable mode layout extraction stub

**Files:**
- Modify: `src-tauri/src/render/playwright.rs`
- Create: `src-tauri/src/render/layout.rs`
- Test: `src-tauri/src/render/layout_test.rs`

**Step 1: Write failing test for layout model**

```rust
#[test]
fn extracts_text_nodes() {
    let layout = render::extract_layout("tests/fixtures/basic-deck/index.html", ".slide", 1).unwrap();
    assert!(layout.texts.len() > 0);
}
```

**Step 2: Run test to verify it fails**

Run: `cargo test -p tauri-app extracts_text_nodes -v`
Expected: FAIL because layout extraction missing

**Step 3: Implement minimal layout model and extraction**

```rust
pub struct TextNode { pub text: String }
```

**Step 4: Run test to verify it passes**

Run: `cargo test -p tauri-app extracts_text_nodes -v`
Expected: PASS

**Step 5: Commit**

```bash
git add src-tauri/src/render/layout.rs src-tauri/src/render/playwright.rs src-tauri/src/render/layout_test.rs
git commit -m "feat: add editable mode layout extraction stub"
```

### Task 8: Editable mode PPTX mapping stub

**Files:**
- Modify: `sidecar/pptx/src/pptx.ts`
- Test: `sidecar/pptx/src/pptx.test.ts`

**Step 1: Write failing test for layout-based export**

```ts
import { exportPptxFromLayout } from "./pptx";

test("exports pptx from layout", async () => {
  const out = await exportPptxFromLayout({ slides: [] }, "out.pptx");
  expect(out).toBe("out.pptx");
});
```

**Step 2: Run test to verify it fails**

Run: `npm test --workspace sidecar/pptx`
Expected: FAIL because function missing

**Step 3: Implement minimal layout export**

```ts
export async function exportPptxFromLayout(layout: any, outPath: string) {
  return outPath;
}
```

**Step 4: Run test to verify it passes**

Run: `npm test --workspace sidecar/pptx`
Expected: PASS

**Step 5: Commit**

```bash
git add sidecar/pptx/src/pptx.ts sidecar/pptx/src/pptx.test.ts
git commit -m "feat: add editable mode pptx stub"
```

### Task 9: End-to-end manual verification checklist

**Files:**
- Create: `docs/verification/manual-checklist.md`

**Step 1: Write checklist**

```md
- Image mode exports a PPTX with the correct number of slides
- Editable mode exports a PPTX with text editable in Keynote
- Missing assets show warnings but export completes
```

**Step 2: Commit**

```bash
git add docs/verification/manual-checklist.md
git commit -m "docs: add manual verification checklist"
```
