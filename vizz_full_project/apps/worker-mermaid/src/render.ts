// Run `mmdc` (mermaid-cli) as a subprocess. We don't shell out — we
// invoke its run() API directly so Puppeteer config can be passed.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

import { config } from "./config";
import type { MermaidIRv1 } from "./queue";

function runMmdc(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn("npx", ["mmdc", ...args], {
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env },
    });
    let stdout = "";
    let stderr = "";
    proc.stdout.on("data", (d) => (stdout += d.toString()));
    proc.stderr.on("data", (d) => (stderr += d.toString()));
    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code === 0) resolve(stdout);
      else reject(new Error(`mmdc exited ${code}: ${stderr || stdout}`));
    });
  });
}

export async function renderMermaid(
  ir: MermaidIRv1,
  quality: "preview" | "final" = "preview",
): Promise<string> {
  const workdir = await fs.mkdtemp(path.join(os.tmpdir(), "vizz-mermaid-"));
  const inputPath = path.join(workdir, "diagram.mmd");
  const outputPath = path.join(workdir, "diagram.png");
  await fs.writeFile(inputPath, ir.mermaid, "utf-8");

  const [w, h] = quality === "final" ? ["3200", "2400"] : ["1600", "1200"];

  await runMmdc([
    "-i", inputPath,
    "-o", outputPath,
    "-t", ir.theme,
    "-b", ir.background,
    "-p", config.puppeteerConfig,
    "-w", w,
    "-H", h,
  ]);
  return outputPath;
}
