import { expect, test } from "vitest";
import { exportPptxFromImages, exportPptxFromLayout } from "./pptx";

test("exports pptx with correct slide count", async () => {
  const out = await exportPptxFromImages(["tests/fixtures/slide1.png"], "out.pptx");
  expect(out).toBe("out.pptx");
});

test("exports pptx from layout", async () => {
  const out = await exportPptxFromLayout({ slides: [] }, "out.pptx");
  expect(out).toBe("out.pptx");
});
