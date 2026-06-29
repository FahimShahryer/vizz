// Shared spring-based entry animation helpers used by every block.
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export function useEntry(delayFrames = 0, stiffness = 110) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = spring({
    frame: frame - delayFrames,
    fps,
    config: { damping: 18, stiffness, mass: 1 },
  });
  const opacity = interpolate(progress, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const translateY = interpolate(progress, [0, 1], [24, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return { progress, opacity, translateY };
}

export function staggerDelay(index: number, perItemMs = 140): number {
  return Math.round((perItemMs / 1000) * 30 * index); // assume 30fps for stagger
}
