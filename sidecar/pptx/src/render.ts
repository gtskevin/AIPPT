import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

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
