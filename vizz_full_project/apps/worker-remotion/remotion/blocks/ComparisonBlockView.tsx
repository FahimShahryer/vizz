import React from "react";
import {
  ACCENT,
  FG,
  FG_MUTED,
  FONT_STACK,
  LINE,
  SURFACE,
  type ComparisonBlock,
  type ComparisonColumn,
} from "../types";
import { useEntry, staggerDelay } from "./anim";

interface Props {
  block: ComparisonBlock;
  index: number;
}

export const ComparisonBlockView: React.FC<Props> = ({ block, index }) => {
  const baseDelay = staggerDelay(index);
  const verdictEntry = useEntry(baseDelay + 18, 90);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 36,
        width: "100%",
        maxWidth: "85%",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 32,
        }}
      >
        <Column
          column={block.left}
          accent={false}
          delayFrames={baseDelay}
        />
        <Column
          column={block.right}
          accent={true}
          delayFrames={baseDelay + 8}
        />
      </div>
      {block.verdict && (
        <div
          style={{
            opacity: verdictEntry.opacity,
            transform: `translateY(${verdictEntry.translateY}px)`,
            background: "rgba(124,123,255,0.08)",
            border: `1px solid ${ACCENT}55`,
            borderRadius: 16,
            padding: "20px 28px",
            fontFamily: FONT_STACK.display,
            fontSize: 30,
            fontWeight: 600,
            color: FG,
            textAlign: "center",
            letterSpacing: "-0.01em",
          }}
        >
          {block.verdict}
        </div>
      )}
    </div>
  );
};

const Column: React.FC<{
  column: ComparisonColumn;
  accent: boolean;
  delayFrames: number;
}> = ({ column, accent, delayFrames }) => {
  const { opacity, translateY } = useEntry(delayFrames, 100);
  return (
    <div
      style={{
        opacity,
        transform: `translateY(${translateY}px)`,
        background: SURFACE,
        border: `1px solid ${accent ? `${ACCENT}55` : LINE}`,
        borderRadius: 20,
        padding: "32px 28px",
        display: "flex",
        flexDirection: "column",
        gap: 20,
      }}
    >
      <div
        style={{
          fontFamily: FONT_STACK.body,
          fontSize: 18,
          fontWeight: 600,
          color: accent ? ACCENT : FG_MUTED,
          textTransform: "uppercase",
          letterSpacing: "0.2em",
        }}
      >
        {column.title}
      </div>
      <ul
        style={{
          listStyle: "none",
          padding: 0,
          margin: 0,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        {column.items.map((item, i) => (
          <li
            key={i}
            style={{
              display: "flex",
              gap: 14,
              alignItems: "flex-start",
              fontFamily: FONT_STACK.body,
              fontSize: 26,
              fontWeight: 500,
              color: FG,
              lineHeight: 1.4,
            }}
          >
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: 999,
                background: accent ? ACCENT : FG_MUTED,
                marginTop: 16,
                flexShrink: 0,
              }}
            />
            <div style={{ flex: 1 }}>{item}</div>
          </li>
        ))}
      </ul>
    </div>
  );
};
