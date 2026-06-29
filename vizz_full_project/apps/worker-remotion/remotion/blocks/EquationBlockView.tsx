import React from "react";
import { ACCENT, FG, FG_MUTED, FONT_STACK, type EquationBlock } from "../types";
import { useEntry, staggerDelay } from "./anim";

interface Props {
  block: EquationBlock;
  index: number;
}

// Remotion has no LaTeX renderer, but we still need to accept equation
// blocks so the IR validates either engine. We render the raw tex
// string with monospace styling and an accent underline. For real math
// typography, the agent should pick Manim instead — Manim renders this
// with MathTex.
export const EquationBlockView: React.FC<Props> = ({ block, index }) => {
  const delay = staggerDelay(index, 160);
  const { opacity, translateY } = useEntry(delay);

  return (
    <div
      style={{
        opacity,
        transform: `translateY(${translateY}px)`,
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 24,
        width: "100%",
      }}
    >
      <div
        style={{
          color: FG,
          fontSize: 56,
          fontWeight: 500,
          lineHeight: 1.2,
          fontFamily: FONT_STACK.mono,
          padding: "20px 36px",
          borderRadius: 12,
          background: "rgba(124, 123, 255, 0.08)",
          border: `1px solid ${ACCENT}33`,
        }}
      >
        {block.tex}
      </div>
      {block.caption ? (
        <div
          style={{
            color: FG_MUTED,
            fontSize: 26,
            fontFamily: FONT_STACK.body,
          }}
        >
          {block.caption}
        </div>
      ) : null}
    </div>
  );
};
