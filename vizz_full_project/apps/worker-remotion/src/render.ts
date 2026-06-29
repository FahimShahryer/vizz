// Bundle the Remotion compositions once at startup, then renderMedia
// repeatedly per job using the cached bundle URL.
import os from "node:os";
import path from "node:path";
import fs from "node:fs";

import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import type { SceneIRv1 } from "../remotion/types";

let bundleUrlPromise: Promise<string> | null = null;

function ensureBundle(): Promise<string> {
  if (bundleUrlPromise) return bundleUrlPromise;
  bundleUrlPromise = bundle({
    entryPoint: path.resolve("remotion/index.ts"),
    webpackOverride: (config) => config,
  });
  return bundleUrlPromise;
}

export async function renderSceneIR(
  sceneIR: SceneIRv1,
  quality: "preview" | "final",
): Promise<string> {
  const serveUrl = await ensureBundle();

  const inputProps = { sceneIR, quality };

  const composition = await selectComposition({
    serveUrl,
    id: "VizzScene",
    inputProps,
  });

  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "vizz-render-"));
  const outputLocation = path.join(outDir, "out.mp4");

  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation,
    inputProps,
    // Final tier renders with a higher CRF target via codec defaults.
    crf: quality === "final" ? 18 : 23,
    chromiumOptions: {
      enableMultiProcessOnLinux: true,
    },
  });

  return outputLocation;
}
