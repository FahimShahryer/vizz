import React from "react";
import { interpolate } from "remotion";
import {
  ACCENT,
  ACCENT_SOFT,
  FG,
  FG_MUTED,
  FONT_STACK,
  LINE,
  type ListBlock,
} from "../types";
import { useEntry, staggerDelay } from "./anim";

interface Props {
  block: ListBlock;
  index: number;
}

export const ListBlockView: React.FC<Props> = ({ block, index }) => {
  const containerDelay = staggerDelay(index);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 28,
        width: "100%",
        maxWidth: "78%",
      }}
    >
      {block.items.map((item, i) => (
        <ListItemRow
          key={i}
          index={i}
          itemDelay={containerDelay + Math.round(((i + 1) * 4))}
          style={block.style}
          label={item.label}
          body={item.body ?? null}
        />
      ))}
    </div>
  );
};

const ListItemRow: React.FC<{
  index: number;
  itemDelay: number;
  style: ListBlock["style"];
  label: string;
  body: string | null;
}> = ({ index, itemDelay, style, label, body }) => {
  const { opacity, progress } = useEntry(itemDelay, 110);
  const translateX = interpolate(progress, [0, 1], [40, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        opacity,
        transform: `translateX(${translateX}px)`,
        display: "flex",
        gap: 24,
        alignItems: "flex-start",
      }}
    >
      <Marker style={style} index={index} />
      <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1 }}>
        <div
          style={{
            fontFamily: FONT_STACK.display,
            fontSize: 38,
            fontWeight: 700,
            color: FG,
            lineHeight: 1.2,
            letterSpacing: "-0.015em",
          }}
        >
          {label}
        </div>
        {body && (
          <div
            style={{
              fontFamily: FONT_STACK.body,
              fontSize: 22,
              fontWeight: 400,
              color: FG_MUTED,
              lineHeight: 1.45,
            }}
          >
            {body}
          </div>
        )}
      </div>
    </div>
  );
};

const Marker: React.FC<{ style: ListBlock["style"]; index: number }> = ({
  style,
  index,
}) => {
  const size = 50;
  const base = {
    width: size,
    height: size,
    borderRadius: 12,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    fontFamily: FONT_STACK.display,
    fontWeight: 700,
    fontSize: 26,
  } as const;

  if (style === "numbered") {
    return (
      <div
        style={{
          ...base,
          background: ACCENT_SOFT,
          color: ACCENT,
          border: `1px solid ${ACCENT}40`,
        }}
      >
        {index + 1}
      </div>
    );
  }
  if (style === "checked") {
    return (
      <div
        style={{
          ...base,
          background: ACCENT_SOFT,
          color: ACCENT,
        }}
      >
        ✓
      </div>
    );
  }
  // bulleted: a small dot inside an empty square frame
  return (
    <div
      style={{
        ...base,
        background: "transparent",
        border: `1px solid ${LINE}`,
        position: "relative",
      }}
    >
      <div
        style={{
          width: 12,
          height: 12,
          borderRadius: 999,
          background: ACCENT,
        }}
      />
    </div>
  );
};
