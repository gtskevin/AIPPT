import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import PptxGenJS from "pptxgenjs";
import type { Layout, LayoutElement, LayoutTextStyle, SlideLayout } from "./render";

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

function toInches(value: number, totalPx: number, totalInches: number) {
  if (totalPx === 0) return 0;
  return (value / totalPx) * totalInches;
}

function parseFontWeight(weight: string) {
  const numeric = Number(weight);
  if (!Number.isNaN(numeric)) {
    return numeric >= 600;
  }
  return weight === "bold" || weight === "bolder";
}

function resolveImageSource(src: string): { path?: string; data?: string } | null {
  if (src.startsWith("data:")) {
    return { data: src };
  }
  if (src.startsWith("file://")) {
    return { path: fileURLToPath(src) };
  }
  if (src.startsWith("/")) {
    return { path: src };
  }
  return null;
}

function buildTextOptions(
  slide: SlideLayout,
  bbox: { x: number; y: number; width: number; height: number },
  style: LayoutTextStyle
) {
  const x = toInches(bbox.x, slide.width, 13.333);
  const y = toInches(bbox.y, slide.height, 7.5);
  const w = toInches(bbox.width, slide.width, 13.333);
  const h = toInches(bbox.height, slide.height, 7.5);
  const fontSize = toInches(style.fontSizePx, slide.height, 7.5) * 72;
  return {
    x,
    y,
    w,
    h,
    fontFace: style.fontFamily,
    fontSize,
    bold: parseFontWeight(style.fontWeight),
    color: style.color,
    align: style.align
  };
}

function addElementToSlide(
  pptxSlide: ReturnType<PptxGenJS["addSlide"]>,
  slide: SlideLayout,
  element: LayoutElement
) {
  if (element.type === "text") {
    pptxSlide.addText(
      element.text,
      buildTextOptions(slide, element.bbox, element.style)
    );
    return;
  }
  if (element.type === "bullets") {
    const options = buildTextOptions(slide, element.bbox, element.style);
    pptxSlide.addText(element.items.join("\n"), {
      ...options,
      bullet: true
    });
    return;
  }
  if (element.type === "image") {
    const source = resolveImageSource(element.src);
    if (!source) return;
    const x = toInches(element.bbox.x, slide.width, 13.333);
    const y = toInches(element.bbox.y, slide.height, 7.5);
    const w = toInches(element.bbox.width, slide.width, 13.333);
    const h = toInches(element.bbox.height, slide.height, 7.5);
    pptxSlide.addImage({
      ...source,
      x,
      y,
      w,
      h
    });
  }
}

export async function exportPptxFromLayout(layout: Layout, outPath: string) {
  await fs.mkdir(path.dirname(outPath), { recursive: true });

  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";

  layout.slides.forEach((slide) => {
    const pptxSlide = pptx.addSlide();
    slide.elements.forEach((element) => {
      addElementToSlide(pptxSlide, slide, element);
    });
  });

  await pptx.writeFile({ fileName: outPath });
  return outPath;
}
