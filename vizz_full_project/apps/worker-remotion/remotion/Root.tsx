import React from "react";
import { Composition, continueRender, delayRender, staticFile } from "remotion";
import {
  RESOLUTION_BY_ASPECT,
  SceneIRv1,
  type AspectRatio,
  type RenderQuality,
} from "./types";
import { VizzScene } from "./VizzScene";

// Load Google Fonts up front so the renderer has them when it paints
// the very first frame. We do this via the standard link approach;
// Remotion bundles it for headless Chromium.
const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@500;600;700;800&family=Playfair+Display:ital,wght@1,500;1,600;1,700&family=JetBrains+Mono:wght@400;500;700&display=swap";

if (typeof document !== "undefined" && !document.getElementById("vizz-fonts")) {
  const link = document.createElement("link");
  link.id = "vizz-fonts";
  link.rel = "stylesheet";
  link.href = FONT_HREF;
  document.head.appendChild(link);
}

const FALLBACK_IR: SceneIRv1 = {
  version: 1,
  title: "Vizz placeholder",
  aspect_ratio: "16:9",
  background: { kind: "solid", color: "#0f1116" },
  scenes: [
    {
      id: "placeholder",
      duration_sec: 2,
      blocks: [
        { kind: "text", text: "Vizz", role: "title", enter: "fade", align: "center" },
      ],
    },
  ],
};

const FPS = 30;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="VizzScene"
      component={VizzScene}
      durationInFrames={60}
      fps={FPS}
      width={1280}
      height={720}
      defaultProps={{
        sceneIR: FALLBACK_IR,
        quality: "preview" as RenderQuality,
      }}
      // Dynamic metadata: pulls width/height/duration from the passed
      // Scene IR + quality so one composition handles all aspects,
      // lengths, and both quality tiers.
      calculateMetadata={({ props }) => {
        const ir = SceneIRv1.parse(props.sceneIR);
        const quality: RenderQuality =
          (props as { quality?: RenderQuality }).quality ?? "preview";
        const totalSec = ir.scenes.reduce((s, sc) => s + sc.duration_sec, 0);
        const aspect = ir.aspect_ratio as AspectRatio;
        const res = RESOLUTION_BY_ASPECT[aspect][quality];
        return {
          durationInFrames: Math.max(1, Math.round(totalSec * FPS)),
          fps: FPS,
          width: res.width,
          height: res.height,
          props: { sceneIR: ir, quality },
        };
      }}
    />
  );
};
