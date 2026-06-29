import React from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import { SceneRenderer } from "./SceneRenderer";
import type { SceneIRv1 } from "./types";

export const VizzScene: React.FC<{ sceneIR: SceneIRv1 }> = ({ sceneIR }) => {
  const { fps } = useVideoConfig();
  let acc = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: sceneIR.background.color }}>
      {sceneIR.scenes.map((scene, i) => {
        const from = acc;
        const duration = Math.max(1, Math.round(scene.duration_sec * fps));
        acc += duration;
        return (
          <Sequence key={i} from={from} durationInFrames={duration}>
            <SceneRenderer scene={scene} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
