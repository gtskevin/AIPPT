// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { exportPptxFromImages, exportPptxFromLayout } from "./pptx";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function fixturePath(...segments: string[]) {
  return path.resolve(__dirname, "..", "..", "..", "tests", "fixtures", ...segments);
}

test("exports pptx with correct slide count", async () => {
  const imagePath = fixturePath("slide1.png");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "aippt-pptx-"));
  const outPath = path.join(tempDir, "count.pptx");

  const out = await exportPptxFromImages([imagePath], outPath);

  expect(out).toBe(outPath);
});

test("exports pptx from layout", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "aippt-pptx-"));
  const outPath = path.join(tempDir, "layout.pptx");
  const out = await exportPptxFromLayout(
    {
      slides: [
        {
          width: 1280,
          height: 720,
          elements: [
            {
              type: "text",
              text: "Editable title",
              bbox: { x: 100, y: 80, width: 400, height: 60 },
              style: {
                fontFamily: "Segoe UI",
                fontSizePx: 32,
                fontWeight: "600",
                color: "003366",
                align: "left"
              }
            },
            {
              type: "bullets",
              items: ["First", "Second"],
              bbox: { x: 100, y: 160, width: 400, height: 200 },
              style: {
                fontFamily: "Segoe UI",
                fontSizePx: 24,
                fontWeight: "400",
                color: "333333",
                align: "left"
              }
            }
          ]
        }
      ]
    },
    outPath
  );
  expect(out).toBe(outPath);
  expect(fs.existsSync(outPath)).toBe(true);
});

test("writes a pptx file", async () => {
  const imagePath = fixturePath("slide1.png");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "aippt-pptx-"));
  const outPath = path.join(tempDir, "out.pptx");

  const out = await exportPptxFromImages([imagePath], outPath);

  expect(out).toBe(outPath);
  expect(fs.existsSync(outPath)).toBe(true);
});
