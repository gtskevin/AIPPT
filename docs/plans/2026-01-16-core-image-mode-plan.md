# Core Image-Mode HTML-to-PPTX Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement end-to-end HTML → PPTX conversion in image mode using Playwright screenshots and PptxGenJS.

**Architecture:** Rust backend orchestrates conversion and calls a Node sidecar. Node sidecar renders slides with Playwright, captures PNGs, then generates PPTX using PptxGenJS. Rust returns the output path and handles user-facing errors.

**Tech Stack:** Tauri (Rust), Node.js, Playwright, PptxGenJS, Vitest.

### Task 1: Add Node renderer for slide screenshots

**Files:**
- Create: `sidecar/pptx/src/render.ts`
- Modify: `sidecar/pptx/src/index.ts`
- Modify: `sidecar/pptx/src/pptx.test.ts`
- Test: `sidecar/pptx/src/render.test.ts`

**Step 1: Write the failing test**

```ts
import { renderSlides } from "./render";

test("renders slide screenshots", async () => {
  const html = "tests/fixtures/basic-deck/index.html";
  const outDir = "tests/fixtures/output";
  const images = await renderSlides(html, ".slide", outDir);
  expect(images).toHaveLength(3);
});
```

**Step 2: Run test to verify it fails**

Run: `npm test --workspace sidecar/pptx -- render.test.ts`
Expected: FAIL (module missing)

**Step 3: Implement minimal renderer**

```ts
export async function renderSlides(htmlPath: string, selector: string, outDir: string) {
  // launch Playwright, open file://, find slides, screenshot each
  return ["stub.png"];
}
```

**Step 4: Run test to verify it passes**

Run: `npm test --workspace sidecar/pptx -- render.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add sidecar/pptx/src/render.ts sidecar/pptx/src/render.test.ts sidecar/pptx/src/index.ts sidecar/pptx/src/pptx.test.ts
git commit -m "feat: add slide renderer"
```

### Task 2: Implement PPTX export using PptxGenJS

**Files:**
- Modify: `sidecar/pptx/src/pptx.ts`
- Modify: `sidecar/pptx/src/pptx.test.ts`
- Add: `sidecar/pptx/package.json` (deps)

**Step 1: Write failing test for PPTX output**

```ts
import fs from "node:fs";
import { exportPptxFromImages } from "./pptx";

test("writes a pptx file", async () => {
  const out = await exportPptxFromImages(["tests/fixtures/slide1.png"], "tests/fixtures/out.pptx");
  expect(fs.existsSync(out)).toBe(true);
});
```

**Step 2: Run test to verify it fails**

Run: `npm test --workspace sidecar/pptx -- pptx.test.ts`
Expected: FAIL

**Step 3: Implement real PptxGenJS export**

```ts
import PptxGenJS from "pptxgenjs";

export async function exportPptxFromImages(images: string[], outPath: string) {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  images.forEach((image) => {
    const slide = pptx.addSlide();
    slide.addImage({ path: image, x: 0, y: 0, w: 13.333, h: 7.5 });
  });
  await pptx.writeFile({ fileName: outPath });
  return outPath;
}
```

**Step 4: Run test to verify it passes**

Run: `npm test --workspace sidecar/pptx -- pptx.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add sidecar/pptx/src/pptx.ts sidecar/pptx/src/pptx.test.ts sidecar/pptx/package.json
 git commit -m "feat: generate pptx from images"
```

### Task 3: Add Node entrypoint for Rust invocation

**Files:**
- Create: `sidecar/pptx/src/cli.ts`
- Modify: `sidecar/pptx/package.json`
- Test: `sidecar/pptx/src/cli.test.ts`

**Step 1: Write failing CLI test**

```ts
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

test("cli outputs pptx path", async () => {
  const { stdout } = await execFileAsync("node", ["dist/cli.js", "--html", "tests/fixtures/basic-deck/index.html"]);
  expect(stdout.trim()).toMatch(/\.pptx$/);
});
```

**Step 2: Run test to verify it fails**

Run: `npm test --workspace sidecar/pptx -- cli.test.ts`
Expected: FAIL

**Step 3: Implement CLI**

```ts
// parse args: html, selector, out
// call renderSlides + exportPptxFromImages, print output path
```

**Step 4: Run test to verify it passes**

Run: `npm test --workspace sidecar/pptx -- cli.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add sidecar/pptx/src/cli.ts sidecar/pptx/package.json sidecar/pptx/src/cli.test.ts
 git commit -m "feat: add sidecar cli"
```

### Task 4: Wire Rust command to Node sidecar

**Files:**
- Modify: `src-tauri/src/commands.rs`
- Modify: `src-tauri/src/export/pptx.rs`
- Create: `src-tauri/src/export/sidecar.rs`
- Test: `src-tauri/src/commands.rs` (existing test)

**Step 1: Write failing test for sidecar call**

```rust
#[test]
fn export_command_invokes_sidecar() {
    let path = format!("{}/../tests/fixtures/basic-deck/index.html", env!("CARGO_MANIFEST_DIR"));
    let out = crate::commands::export_pptx(&path, ".slide", "image", None).unwrap();
    assert!(out.ends_with(".pptx"));
}
```

**Step 2: Run test to verify it fails**

Run: `cargo test export_command_invokes_sidecar -v`
Expected: FAIL

**Step 3: Implement sidecar call**

```rust
// build node command to run sidecar CLI, capture stdout, return output path
```

**Step 4: Run test to verify it passes**

Run: `cargo test export_command_invokes_sidecar -v`
Expected: PASS

**Step 5: Commit**

```bash
git add src-tauri/src/commands.rs src-tauri/src/export/pptx.rs src-tauri/src/export/sidecar.rs
 git commit -m "feat: call node sidecar for image export"
```

### Task 5: End-to-end manual verification

**Files:**
- Modify: `docs/verification/manual-checklist.md`

**Step 1: Run manual checklist**

- Use a sample HTML deck
- Verify PPTX opens and slide count matches

**Step 2: Note results in checklist**

```md
- [x] Image mode exports a PPTX with the correct number of slides
```

**Step 3: Commit**

```bash
git add docs/verification/manual-checklist.md
 git commit -m "docs: update manual verification results"
```
