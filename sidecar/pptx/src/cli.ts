import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { extractLayout, renderSlides } from "./render.js";
import { exportPptxFromImages, exportPptxFromLayout } from "./pptx.js";

function getArg(args: string[], flag: string) {
  const index = args.indexOf(flag);
  if (index === -1) {
    return undefined;
  }
  return args[index + 1];
}

async function main() {
  const args = process.argv.slice(2);
  const htmlPath = getArg(args, "--html");
  const selector = getArg(args, "--selector") ?? ".slide";
  const mode = getArg(args, "--mode") ?? "image";
  const outPathArg = getArg(args, "--out");

  if (!htmlPath) {
    console.error("missing --html <path>");
    process.exitCode = 1;
    return;
  }

  const outPath = outPathArg
    ? path.resolve(outPathArg)
    : path.resolve(path.dirname(htmlPath), `${path.parse(htmlPath).name}.pptx`);

  let output: string;
  if (mode === "editable") {
    const layout = await extractLayout(htmlPath, selector);
    output = await exportPptxFromLayout(layout, outPath);
  } else {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "aippt-slides-"));
    const images = await renderSlides(htmlPath, selector, tempDir);
    output = await exportPptxFromImages(images, outPath);
  }

  process.stdout.write(output);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
