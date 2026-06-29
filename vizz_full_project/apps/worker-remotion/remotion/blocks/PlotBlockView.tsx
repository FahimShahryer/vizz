import React from "react";
import { interpolate } from "remotion";
import {
  ACCENT,
  FG,
  FG_MUTED,
  FG_FAINT,
  FONT_STACK,
  type PlotBlock,
} from "../types";
import { useEntry, staggerDelay } from "./anim";

interface Props {
  block: PlotBlock;
  index: number;
}

const PLOT_W = 920;
const PLOT_H = 460;
const MARGIN = { top: 24, right: 36, bottom: 56, left: 70 };

const HIGHLIGHT = "#FFB95B";

export const PlotBlockView: React.FC<Props> = ({ block, index }) => {
  const delay = staggerDelay(index, 160);
  const { opacity, progress, translateY } = useEntry(delay);

  const xs = block.curve.map((p) => p.x);
  const ys = block.curve.map((p) => p.y);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const xPad = (xMax - xMin) * 0.06 || 1;
  const yPad = (yMax - yMin) * 0.1 || 1;
  const xLo = xMin - xPad;
  const xHi = xMax + xPad;
  const yLo = yMin - yPad;
  const yHi = yMax + yPad;

  const innerW = PLOT_W - MARGIN.left - MARGIN.right;
  const innerH = PLOT_H - MARGIN.top - MARGIN.bottom;

  const toSvgX = (x: number) =>
    MARGIN.left + ((x - xLo) / (xHi - xLo)) * innerW;
  const toSvgY = (y: number) =>
    MARGIN.top + (1 - (y - yLo) / (yHi - yLo)) * innerH;

  // Polyline path through all curve points.
  const pathD = block.curve
    .map((p, i) => `${i === 0 ? "M" : "L"}${toSvgX(p.x)},${toSvgY(p.y)}`)
    .join(" ");

  // Approximate path length for the stroke-dash draw-in animation.
  // We don't have getTotalLength server-side, so estimate from the
  // bounding box diagonal — close enough for a smooth reveal.
  const approxLen = Math.hypot(innerW, innerH) * 1.6;
  const dashOffset = interpolate(progress, [0, 1], [approxLen, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        opacity,
        transform: `translateY(${translateY}px)`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        width: "100%",
      }}
    >
      {block.title ? (
        <div
          style={{
            color: FG,
            fontSize: 36,
            fontWeight: 600,
            fontFamily: FONT_STACK.display,
            letterSpacing: "-0.02em",
          }}
        >
          {block.title}
        </div>
      ) : null}
      <svg
        width={PLOT_W}
        height={PLOT_H}
        viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
        style={{ display: "block" }}
      >
        {/* Axes */}
        <line
          x1={MARGIN.left}
          y1={MARGIN.top + innerH}
          x2={MARGIN.left + innerW}
          y2={MARGIN.top + innerH}
          stroke={FG_FAINT}
          strokeWidth={1.5}
        />
        <line
          x1={MARGIN.left}
          y1={MARGIN.top}
          x2={MARGIN.left}
          y2={MARGIN.top + innerH}
          stroke={FG_FAINT}
          strokeWidth={1.5}
        />

        {/* Axis labels */}
        <text
          x={MARGIN.left + innerW / 2}
          y={PLOT_H - 16}
          fill={FG_MUTED}
          fontSize={20}
          fontFamily={FONT_STACK.body}
          textAnchor="middle"
        >
          {block.x_label}
        </text>
        <text
          x={20}
          y={MARGIN.top + innerH / 2}
          fill={FG_MUTED}
          fontSize={20}
          fontFamily={FONT_STACK.body}
          textAnchor="middle"
          transform={`rotate(-90 20 ${MARGIN.top + innerH / 2})`}
        >
          {block.y_label}
        </text>

        {/* Curve — drawn in via stroke-dashoffset */}
        <path
          d={pathD}
          fill="none"
          stroke={ACCENT}
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={approxLen}
          strokeDashoffset={dashOffset}
        />

        {/* Highlight dots — fade in after curve is mostly drawn */}
        {block.highlights.map((h, hi) => {
          const dotProgress = interpolate(progress, [0.5, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const cx = toSvgX(h.x);
          const cy = toSvgY(h.y);
          return (
            <g key={hi} opacity={dotProgress}>
              <circle cx={cx} cy={cy} r={8} fill={HIGHLIGHT} />
              {h.label ? (
                <text
                  x={cx}
                  y={cy - 18}
                  fill={HIGHLIGHT}
                  fontSize={18}
                  fontFamily={FONT_STACK.body}
                  fontWeight={600}
                  textAnchor="middle"
                >
                  {h.label}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
