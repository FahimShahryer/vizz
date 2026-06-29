import React from "react";
import { interpolate } from "remotion";
import {
  ACCENT,
  FG,
  FG_FAINT,
  FG_MUTED,
  FONT_STACK,
  LINE,
  type CodeBlock,
} from "../types";
import { useEntry, staggerDelay } from "./anim";

interface Props {
  block: CodeBlock;
  index: number;
}

// Render code with a typewriter reveal of the full source.
export const CodeBlockView: React.FC<Props> = ({ block, index }) => {
  const delay = staggerDelay(index);
  const { opacity, progress } = useEntry(delay, 80);

  const totalChars = block.source.length;
  // Reveal chars in the back half of the entry animation.
  const revealed = Math.floor(
    interpolate(progress, [0.3, 1], [0, totalChars], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );
  const visibleSource = block.source.slice(0, revealed);
  const showCursor = revealed < totalChars;

  // Render line-by-line so we can paint a left gutter with line numbers.
  const lines = visibleSource.split("\n");
  const totalLines = block.source.split("\n").length;

  return (
    <div
      style={{
        opacity,
        background: "#0b0d12",
        border: `1px solid ${LINE}`,
        borderRadius: 18,
        padding: "28px 0 28px 0",
        width: "82%",
        maxHeight: "78%",
        overflow: "hidden",
        boxShadow: "0 24px 60px -32px rgba(0,0,0,0.6)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "0 24px",
          marginBottom: 16,
        }}
      >
        <Dot color="#FF5F57" />
        <Dot color="#FEBC2E" />
        <Dot color="#28C840" />
        <div
          style={{
            marginLeft: 14,
            fontFamily: FONT_STACK.body,
            fontSize: 14,
            color: FG_FAINT,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
          }}
        >
          {block.language}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: FONT_STACK.mono,
          fontSize: 26,
          lineHeight: 1.55,
        }}
      >
        <div
          style={{
            width: 64,
            textAlign: "right",
            color: FG_FAINT,
            paddingRight: 16,
            borderRight: `1px solid ${LINE}`,
          }}
        >
          {Array.from({ length: totalLines }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <pre
          style={{
            margin: 0,
            padding: "0 24px",
            color: FG,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            flex: 1,
          }}
        >
          {lines.map((line, i) => (
            <div key={i} style={{ minHeight: "1em" }}>
              {line}
              {i === lines.length - 1 && showCursor && <Cursor />}
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
};

const Dot: React.FC<{ color: string }> = ({ color }) => (
  <div
    style={{
      width: 14,
      height: 14,
      borderRadius: 999,
      background: color,
    }}
  />
);

const Cursor: React.FC = () => (
  <span
    style={{
      display: "inline-block",
      width: "0.55em",
      height: "1em",
      background: ACCENT,
      marginLeft: 2,
      verticalAlign: "text-bottom",
    }}
  />
);
