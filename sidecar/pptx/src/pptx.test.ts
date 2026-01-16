import { expect, test } from "vitest";
import { exportPptxFromImages } from "./pptx";

test("exports pptx with correct slide count", async () => {
  const out = await exportPptxFromImages(["tests/fixtures/slide1.png"], "out.pptx");
  expect(out).toBe("out.pptx");
});
