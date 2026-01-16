import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { renderSlides } from "./render.js";
import { exportPptxFromImages } from "./pptx.js";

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
  const outPathArg = getArg(args, "--out");

  if (!htmlPath) {
    console.error("missing --html <path>");
    process.exitCode = 1;
    return;
  }

  const outPath = outPathArg
    ? path.resolve(outPathArg)
    : path.resolve(path.dirname(htmlPath), `${path.parse(htmlPath).name}.pptx`);

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "aippt-slides-"));
  const images = await renderSlides(htmlPath, selector, tempDir);
  const output = await exportPptxFromImages(images, outPath);

  process.stdout.write(output);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
