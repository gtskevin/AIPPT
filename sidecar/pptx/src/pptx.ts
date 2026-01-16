import fs from "node:fs/promises";
import path from "node:path";
import PptxGenJS from "pptxgenjs";

export async function exportPptxFromImages(images: string[], outPath: string) {
  await fs.mkdir(path.dirname(outPath), { recursive: true });

  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";

  images.forEach((image) => {
    const slide = pptx.addSlide();
    slide.addImage({ path: image, x: 0, y: 0, w: 13.333, h: 7.5 });
  });

  await pptx.writeFile({ fileName: outPath });
  return outPath;
}

export async function exportPptxFromLayout(_layout: unknown, outPath: string) {
  return outPath;
}
