import React from "react";
import {
  ACCENT,
  FG,
  FG_MUTED,
  FONT_STACK,
  type QuoteBlock,
} from "../types";
import { useEntry, staggerDelay } from "./anim";

interface Props {
  block: QuoteBlock;
  index: number;
}

export const QuoteBlockView: React.FC<Props> = ({ block, index }) => {
  const delay = staggerDelay(index);
  const { opacity } = useEntry(delay, 80);
  const { opacity: attribOpacity } = useEntry(delay + 12, 80);

  return (
    <div
      style={{
        opacity,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 32,
        maxWidth: "82%",
        position: "relative",
        padding: "0 80px",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -60,
          left: 0,
          fontFamily: FONT_STACK.serif,
          fontSize: 180,
          fontStyle: "italic",
          color: ACCENT,
          opacity: 0.35,
          lineHeight: 1,
          fontWeight: 700,
        }}
      >
        “
      </div>
      <div
        style={{
          fontFamily: FONT_STACK.serif,
          fontSize: 56,
          fontStyle: "italic",
          color: FG,
          textAlign: "center",
          lineHeight: 1.25,
          fontWeight: 500,
          letterSpacing: "-0.01em",
        }}
      >
        {block.text}
      </div>
      {block.attribution && (
        <div
          style={{
            opacity: attribOpacity,
            fontFamily: FONT_STACK.body,
            fontSize: 22,
            fontWeight: 500,
            color: FG_MUTED,
            textTransform: "uppercase",
            letterSpacing: "0.18em",
          }}
        >
          — {block.attribution}
        </div>
      )}
    </div>
  );
};
