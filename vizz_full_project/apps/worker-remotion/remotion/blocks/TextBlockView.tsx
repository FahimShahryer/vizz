import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import {
  ACCENT,
  FG,
  FG_MUTED,
  FONT_SIZE_BY_ROLE,
  FONT_STACK,
  type TextBlock,
} from "../types";
import { useEntry, staggerDelay } from "./anim";

interface Props {
  block: TextBlock;
  index: number;
}

export const TextBlockView: React.FC<Props> = ({ block, index }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const delay = staggerDelay(index);
  const { opacity, progress } = useEntry(delay);

  let translateY = 0;
  let scale = 1;
  switch (block.enter) {
    case "slide-up":
      translateY = interpolate(progress, [0, 1], [60, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      break;
    case "slide-down":
      translateY = interpolate(progress, [0, 1], [-60, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      break;
    case "scale-in":
      scale = interpolate(progress, [0, 1], [0.8, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      break;
  }

  const fontSize = FONT_SIZE_BY_ROLE[block.role];
  const fontWeight =
    block.role === "title" ? 700 : block.role === "subtitle" ? 600 : 500;
  const color =
    block.role === "subtitle" ? FG_MUTED : block.role === "caption" ? FG_MUTED : FG;
  const fontFamily =
    block.role === "title" || block.role === "subtitle"
      ? FONT_STACK.display
      : FONT_STACK.body;

  // Subtle accent underline for title role — a small horizontal line
  // grows in below the title.
  const showUnderline = block.role === "title";
  const underlineWidth = interpolate(progress, [0.4, 1], [0, 64], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        opacity,
        transform: `translateY(${translateY}px) scale(${scale})`,
        textAlign: block.align,
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems:
          block.align === "left"
            ? "flex-start"
            : block.align === "right"
            ? "flex-end"
            : "center",
        gap: 14,
        // Padding is handled by the scene container — don't double it.
      }}
    >
      <div
        style={{
          color,
          fontSize,
          fontWeight,
          lineHeight: 1.15,
          fontFamily,
          letterSpacing: block.role === "title" ? "-0.025em" : "-0.01em",
          maxWidth: "90%",
        }}
      >
        {block.text}
      </div>
      {showUnderline && (
        <div
          style={{
            width: underlineWidth,
            height: 4,
            borderRadius: 2,
            background: ACCENT,
          }}
        />
      )}
    </div>
  );
};
