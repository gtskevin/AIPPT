import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { expect, test } from "vitest";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = path.resolve(__dirname, "..");

async function buildCli() {
  await execFileAsync("npm", ["run", "-s", "build"], { cwd: packageRoot });
}

test(
  "cli outputs pptx path",
  async () => {
    await buildCli();
    const { stdout } = await execFileAsync(
      "node",
      ["dist/cli.js", "--html", "../../tests/fixtures/basic-deck/index.html"],
      {
        cwd: packageRoot
      }
    );
    expect(stdout.trim()).toMatch(/\.pptx$/);
  },
  20000
);
