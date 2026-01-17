import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

export type LayoutTextStyle = {
  fontFamily: string;
  fontSizePx: number;
  fontWeight: string;
  color: string;
  align: "left" | "center" | "right" | "justify";
};

export type LayoutElement =
  | {
      type: "text";
      text: string;
      bbox: { x: number; y: number; width: number; height: number };
      style: LayoutTextStyle;
    }
  | {
      type: "bullets";
      items: string[];
      bbox: { x: number; y: number; width: number; height: number };
      style: LayoutTextStyle;
    }
  | {
      type: "image";
      src: string;
      bbox: { x: number; y: number; width: number; height: number };
    };

export type SlideLayout = {
  width: number;
  height: number;
  elements: LayoutElement[];
};

export type Layout = {
  slides: SlideLayout[];
};

export async function renderSlides(htmlPath: string, selector: string, outDir: string) {
  await fs.mkdir(outDir, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  const fileUrl = pathToFileURL(path.resolve(htmlPath)).toString();
  await page.goto(fileUrl, { waitUntil: "networkidle" });

  const slides = await page.$$(selector);
  if (slides.length === 0) {
    await browser.close();
    throw new Error(`no slides found for selector: ${selector}`);
  }

  const images: string[] = [];
  for (let index = 0; index < slides.length; index += 1) {
    await page.evaluate(
      ({ slideSelector, activeIndex }: { slideSelector: string; activeIndex: number }) => {
        const elements = Array.from(document.querySelectorAll(slideSelector)) as HTMLElement[];
        elements.forEach((element, idx) => {
          const isActive = idx === activeIndex;
          element.setAttribute("data-aippt-active", isActive ? "true" : "false");
          element.style.display = isActive ? "block" : "none";
          element.style.visibility = isActive ? "visible" : "hidden";
        });
      },
      { slideSelector: selector, activeIndex: index }
    );

    const outputPath = path.join(outDir, `slide-${index + 1}.png`);
    await slides[index].screenshot({ path: outputPath });
    images.push(outputPath);
  }

  await browser.close();
  return images;
}

export async function extractLayout(htmlPath: string, selector: string): Promise<Layout> {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  const fileUrl = pathToFileURL(path.resolve(htmlPath)).toString();
  await page.goto(fileUrl, { waitUntil: "networkidle" });

  const slides = await page.$$(selector);
  if (slides.length === 0) {
    await browser.close();
    throw new Error(`no slides found for selector: ${selector}`);
  }

  const layout: Layout = { slides: [] };
  for (let index = 0; index < slides.length; index += 1) {
    await page.evaluate(
      ({ slideSelector, activeIndex }: { slideSelector: string; activeIndex: number }) => {
        const elements = Array.from(document.querySelectorAll(slideSelector)) as HTMLElement[];
        elements.forEach((element, idx) => {
          const isActive = idx === activeIndex;
          element.setAttribute("data-aippt-active", isActive ? "true" : "false");
          element.style.display = isActive ? "block" : "none";
          element.style.visibility = isActive ? "visible" : "hidden";
        });
      },
      { slideSelector: selector, activeIndex: index }
    );

    const slideLayout = await page.evaluate(
      ({ slideSelector, activeIndex }) => {
        const slides = Array.from(document.querySelectorAll(slideSelector)) as HTMLElement[];
        const slide = slides[activeIndex];
        if (!slide) {
          return null;
        }

        const slideRect = slide.getBoundingClientRect();
        const normalizeAlign = (align: string) => {
          if (align === "start") return "left";
          if (align === "end") return "right";
          if (align === "center") return "center";
          if (align === "justify") return "justify";
          return "left";
        };

        const parseColor = (color: string) => {
          const cleaned = color.replace(/\s+/g, "");
          const match = cleaned.match(/rgba?\((\d+),(\d+),(\d+)/);
          if (!match) return "000000";
          const toHex = (value: number) => value.toString(16).padStart(2, "0");
          return `${toHex(Number(match[1]))}${toHex(Number(match[2]))}${toHex(
            Number(match[3])
          )}`.toUpperCase();
        };

        const getStyle = (element: HTMLElement) => {
          const style = window.getComputedStyle(element);
          const fontFamily = style.fontFamily.split(",")[0]?.replace(/['"]/g, "").trim();
          return {
            fontFamily: fontFamily || "Segoe UI",
            fontSizePx: Number(style.fontSize.replace("px", "")) || 16,
            fontWeight: style.fontWeight || "400",
            color: parseColor(style.color),
            align: normalizeAlign(style.textAlign || "left")
          };
        };

        const getBox = (element: HTMLElement) => {
          const rect = element.getBoundingClientRect();
          return {
            x: rect.left - slideRect.left,
            y: rect.top - slideRect.top,
            width: rect.width,
            height: rect.height
          };
        };

        const elements: LayoutElement[] = [];

        const textNodes = Array.from(slide.querySelectorAll("h1, h2, p")) as HTMLElement[];
        textNodes.forEach((node) => {
          const text = node.textContent?.trim() ?? "";
          if (!text) return;
          elements.push({
            type: "text",
            text,
            bbox: getBox(node),
            style: getStyle(node)
          });
        });

        const listNodes = Array.from(slide.querySelectorAll("ul, ol")) as HTMLElement[];
        listNodes.forEach((list) => {
          const items = Array.from(list.querySelectorAll("li"))
            .map((li) => li.textContent?.trim() ?? "")
            .filter((item) => item.length > 0);
          if (items.length === 0) return;
          elements.push({
            type: "bullets",
            items,
            bbox: getBox(list),
            style: getStyle(list)
          });
        });

        const imageNodes = Array.from(slide.querySelectorAll("img")) as HTMLImageElement[];
        imageNodes.forEach((img) => {
          const src = img.currentSrc || img.src;
          if (!src) return;
          elements.push({
            type: "image",
            src,
            bbox: getBox(img)
          });
        });

        return {
          width: slideRect.width,
          height: slideRect.height,
          elements
        };
      },
      { slideSelector: selector, activeIndex: index }
    );

    if (slideLayout) {
      layout.slides.push(slideLayout);
    }
  }

  await browser.close();
  return layout;
}
