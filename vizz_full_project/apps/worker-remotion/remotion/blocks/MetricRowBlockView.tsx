import React from "react";
import { interpolate } from "remotion";
import {
  ACCENT,
  FG,
  FG_MUTED,
  FONT_STACK,
  type Metric,
  type MetricRowBlock,
} from "../types";
import { useEntry, staggerDelay } from "./anim";

interface Props {
  block: MetricRowBlock;
  index: number;
}

export const MetricRowBlockView: React.FC<Props> = ({ block, index }) => {
  const baseDelay = staggerDelay(index);
  return (
    <div
      style={{
        display: "flex",
        gap: 0,
        width: "100%",
        maxWidth: "92%",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      {block.metrics.map((m, i) => (
        <React.Fragment key={i}>
          <MetricView metric={m} delay={baseDelay + i * 6} />
          {i < block.metrics.length - 1 && <Separator />}
        </React.Fragment>
      ))}
    </div>
  );
};

const MetricView: React.FC<{ metric: Metric; delay: number }> = ({
  metric,
  delay,
}) => {
  const { opacity, progress, translateY } = useEntry(delay, 110);

  // Count-up animation for numeric-leading values.
  const numericMatch = metric.value.match(/^([^\d-]*)(-?\d[\d,\.]*)([^\d]*)$/);
  let displayed = metric.value;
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
      displayed = `${prefix}${
        isInt
          ? Math.round(interpolated).toLocaleString()
          : interpolated.toFixed(num.split(".")[1]?.length ?? 1)
      }${suffix}`;
    }
  }

  return (
    <div
      style={{
        opacity,
        transform: `translateY(${translateY}px)`,
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        padding: "0 20px",
      }}
    >
      <div
        style={{
          fontFamily: FONT_STACK.display,
          fontSize: 96,
          fontWeight: 800,
          color: ACCENT,
          letterSpacing: "-0.04em",
          lineHeight: 1,
        }}
      >
        {displayed}
      </div>
      <div
        style={{
          fontFamily: FONT_STACK.body,
          fontSize: 22,
          fontWeight: 500,
          color: FG_MUTED,
          textAlign: "center",
          textTransform: "uppercase",
          letterSpacing: "0.18em",
        }}
      >
        {metric.label}
      </div>
    </div>
  );
};

const Separator: React.FC = () => (
  <div
    style={{
      width: 6,
      height: 6,
      borderRadius: 999,
      background: "rgba(255,255,255,0.15)",
      flexShrink: 0,
    }}
  />
);
