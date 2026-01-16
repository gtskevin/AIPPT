import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { renderSlides } from "./render";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function fixturePath(...segments: string[]) {
  return path.resolve(__dirname, "..", "..", "..", "tests", "fixtures", ...segments);
}

test("renders slide screenshots", async () => {
  const html = fixturePath("basic-deck", "index.html");
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "aippt-render-"));

  const images = await renderSlides(html, ".slide", outDir);

  expect(images).toHaveLength(3);
  images.forEach((image) => {
    expect(fs.existsSync(image)).toBe(true);
  });
});
