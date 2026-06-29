import React from "react";
import { interpolate } from "remotion";
import {
  ACCENT,
  FG,
  FG_MUTED,
  FONT_STACK,
  NEGATIVE,
  POSITIVE,
  type StatBlock,
} from "../types";
import { useEntry, staggerDelay } from "./anim";

interface Props {
  block: StatBlock;
  index: number;
}

// Renders a single dominant number like "$262k" with a label under it.
// Animates the value counting up if the string is a clean number-like
// thing; otherwise just fades the value in.
export const StatBlockView: React.FC<Props> = ({ block, index }) => {
  const delay = staggerDelay(index);
  const { opacity, progress } = useEntry(delay, 90);

  const valueScale = interpolate(progress, [0, 1], [0.7, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Try to count up: extract a leading number, animate it, keep prefix/suffix.
  const numericMatch = block.value.match(/^([^\d-]*)(-?\d[\d,\.]*)([^\d]*)$/);
  let displayed = block.value;
  if (numericMatch) {
    const prefix = numericMatch[1] ?? "";
    const num = (numericMatch[2] ?? "0").replace(/,/g, "");
    const suffix = numericMatch[3] ?? "";
    const target = parseFloat(num);
    if (!Number.isNaN(target)) {
      const isInt = !num.includes(".");
      const interpolated = interpolate(progress, [0.15, 1], [0, target], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const formatted = isInt
        ? Math.round(interpolated).toLocaleString()
        : interpolated.toFixed(num.split(".")[1]?.length ?? 1);
      displayed = `${prefix}${formatted}${suffix}`;
    }
  }

  const change = block.change;
  const changeColor =
    change === "up" ? POSITIVE : change === "down" ? NEGATIVE : FG_MUTED;
  const changeGlyph =
    change === "up" ? "↑" : change === "down" ? "↓" : change === "flat" ? "—" : null;

  return (
    <div
      style={{
        opacity,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 24,
      }}
    >
      <div
        style={{
          transform: `scale(${valueScale})`,
          display: "flex",
          alignItems: "baseline",
          gap: 18,
        }}
      >
        <div
          style={{
            fontFamily: FONT_STACK.display,
            fontSize: 220,
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: "-0.05em",
            color: ACCENT,
            // Soft glow behind the value
            textShadow: "0 0 80px rgba(124,123,255,0.45)",
          }}
        >
          {displayed}
        </div>
        {changeGlyph && (
          <div
            style={{
              fontFamily: FONT_STACK.display,
              fontSize: 64,
              fontWeight: 700,
              color: changeColor,
              lineHeight: 1,
            }}
          >
            {changeGlyph}
          </div>
        )}
      </div>
      <div
        style={{
          fontFamily: FONT_STACK.body,
          fontSize: 32,
          fontWeight: 500,
          color: FG_MUTED,
          textTransform: "uppercase",
          letterSpacing: "0.18em",
          maxWidth: "75%",
          textAlign: "center",
        }}
      >
        {block.label}
      </div>
    </div>
  );
};
