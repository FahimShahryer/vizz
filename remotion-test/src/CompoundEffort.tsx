import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const BG = "#0b0d12";
const FG = "#f5f7fb";
const ACCENT = "#5fdc8d";
const MUTED = "#7a8090";

const FONT =
  "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

const Stage1Title: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 14, mass: 0.7 } });
  const opacity = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const sub = interpolate(frame, [18, 34], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ textAlign: "center" }}>
      <div
        style={{
          fontFamily: FONT,
          fontSize: 96,
          fontWeight: 800,
          color: FG,
          letterSpacing: -2.5,
          opacity,
          transform: `translateY(${(1 - s) * 36}px)`,
        }}
      >
        1% better
        <br />
        every day
      </div>
      <div
        style={{
          fontFamily: FONT,
          fontSize: 30,
          color: MUTED,
          marginTop: 24,
          opacity: sub,
          letterSpacing: 0.2,
        }}
      >
        what compounding actually does
      </div>
    </div>
  );
};

const GrowthChart: React.FC<{
  width: number;
  height: number;
  progress: number;
  labelOpacity: number;
}> = ({ width, height, progress, labelOpacity }) => {
  const padX = 60;
  const padY = 70;
  const days = 365;

  const values: number[] = [];
  for (let d = 0; d <= days; d++) values.push(Math.pow(1.01, d));
  const maxY = values[values.length - 1];

  const reveal = Math.max(0, Math.min(days, Math.floor(progress * days)));
  let path = "";
  for (let d = 0; d <= reveal; d++) {
    const x = padX + (d / days) * (width - padX * 2);
    const y = height - padY - (values[d] / maxY) * (height - padY * 2);
    path += (d === 0 ? "M" : "L") + x.toFixed(2) + "," + y.toFixed(2) + " ";
  }

  const tickX = (d: number) =>
    padX + (d / days) * (width - padX * 2);

  const endX = padX + (reveal / days) * (width - padX * 2);
  const endY =
    height - padY - (values[reveal] / maxY) * (height - padY * 2);

  return (
    <svg width={width} height={height} style={{ overflow: "visible" }}>
      {/* axes */}
      <line
        x1={padX}
        y1={height - padY}
        x2={width - padX}
        y2={height - padY}
        stroke="#2a2e36"
        strokeWidth={2}
      />
      <line
        x1={padX}
        y1={padY}
        x2={padX}
        y2={height - padY}
        stroke="#2a2e36"
        strokeWidth={2}
      />
      {/* x-axis labels */}
      {[0, 90, 180, 270, 365].map((d) => (
        <text
          key={d}
          x={tickX(d)}
          y={height - padY + 28}
          fontFamily={FONT}
          fontSize={18}
          fill={MUTED}
          textAnchor="middle"
          opacity={labelOpacity}
        >
          day {d}
        </text>
      ))}
      {/* the curve */}
      {path && (
        <path
          d={path}
          stroke={ACCENT}
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {/* end dot + glow */}
      {reveal > 0 && (
        <>
          <circle cx={endX} cy={endY} r={18} fill={ACCENT} opacity={0.25} />
          <circle cx={endX} cy={endY} r={10} fill={ACCENT} />
        </>
      )}
    </svg>
  );
};

const Counter: React.FC<{ progress: number }> = ({ progress }) => {
  const finalValue = Math.pow(1.01, 365);
  const eased = 1 - Math.pow(1 - progress, 2.2);
  const v = 1 + (finalValue - 1) * eased;
  return (
    <div
      style={{
        fontFamily: FONT,
        fontSize: 144,
        fontWeight: 800,
        color: FG,
        fontFeatureSettings: '"tnum" 1',
        letterSpacing: -4,
        lineHeight: 1,
      }}
    >
      {v.toFixed(2)}
      <span style={{ color: ACCENT }}>x</span>
    </div>
  );
};

const Stage2Chart: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = interpolate(
    frame,
    [10, durationInFrames - 20],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const labelOpacity = interpolate(frame, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 36,
      }}
    >
      <div
        style={{
          fontFamily: FONT,
          fontSize: 28,
          color: MUTED,
          opacity: labelOpacity,
          letterSpacing: 0.2,
        }}
      >
        a year of 1% daily gains:
      </div>
      <GrowthChart
        width={880}
        height={420}
        progress={progress}
        labelOpacity={labelOpacity}
      />
      <Counter progress={progress} />
    </div>
  );
};

const Stage3Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 14, mass: 0.7 } });
  const sub = interpolate(frame, [20, 40], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ textAlign: "center" }}>
      <div
        style={{
          fontFamily: FONT,
          fontSize: 84,
          fontWeight: 800,
          color: FG,
          letterSpacing: -2,
          opacity: s,
          transform: `scale(${0.85 + s * 0.15})`,
        }}
      >
        small habits.
        <br />
        <span style={{ color: ACCENT }}>compounded.</span>
      </div>
      <div
        style={{
          fontFamily: FONT,
          fontSize: 30,
          color: MUTED,
          marginTop: 28,
          opacity: sub,
        }}
      >
        start today.
      </div>
    </div>
  );
};

export const CompoundEffort: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: BG,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Sequence from={0} durationInFrames={80}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center" }}
        >
          <Stage1Title />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={80} durationInFrames={160}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center" }}
        >
          <Stage2Chart />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={240} durationInFrames={80}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center" }}
        >
          <Stage3Outro />
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
};
