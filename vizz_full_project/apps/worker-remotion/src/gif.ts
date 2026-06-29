// Convert an MP4 to a high-quality GIF using ffmpeg's two-pass
// palette workflow. Settings tuned for size + quality.

import { spawn } from "node:child_process";
import path from "node:path";
import os from "node:os";
import fs from "node:fs/promises";

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn("ffmpeg", args, {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stderr = "";
    proc.stderr.on("data", (d) => (stderr += d.toString()));
    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code === 0) return resolve();
      reject(new Error(`ffmpeg exited ${code}\n${stderr.slice(-2000)}`));
    });
  });
}

export async function mp4ToGif(
  mp4Path: string,
  quality: "preview" | "final",
): Promise<string> {
  const workdir = await fs.mkdtemp(path.join(os.tmpdir(), "vizz-gif-"));
  const palettePath = path.join(workdir, "palette.png");
  const gifPath = path.join(workdir, "out.gif");

  const fps = quality === "final" ? 24 : 15;
  const width = quality === "final" ? 1080 : 720;
  const filters = `fps=${fps},scale=${width}:-1:flags=lanczos`;

  // Pass 1: generate palette
  await runFfmpeg([
    "-y",
    "-i", mp4Path,
    "-vf", `${filters},palettegen=stats_mode=diff`,
    palettePath,
  ]);

  // Pass 2: apply palette with bayer dithering
  await runFfmpeg([
    "-y",
    "-i", mp4Path,
    "-i", palettePath,
    "-lavfi",
    `${filters} [x]; [x][1:v] paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`,
    gifPath,
  ]);

  return gifPath;
}
