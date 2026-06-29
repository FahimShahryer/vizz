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
const ACCENT = "#5b8cff";
const ACCENT2 = "#ffb86b";

const Title: React.FC<{from: number}> = ({from}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = frame - from;
  const s = spring({frame: local, fps, config: {damping: 12, mass: 0.6}});
  const opacity = interpolate(local, [0, 8], [0, 1], {extrapolateRight: "clamp"});
  return (
    <div
      style={{
        fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
        fontWeight: 700,
        fontSize: 160,
        letterSpacing: -4,
        color: FG,
        opacity,
        transform: `scale(${0.6 + s * 0.4})`,
      }}
    >
      Remotion
    </div>
  );
};

const Subtitle: React.FC<{from: number}> = ({from}) => {
  const frame = useCurrentFrame();
  const local = frame - from;
  const y = interpolate(local, [0, 20], [40, 0], {extrapolateRight: "clamp"});
  const opacity = interpolate(local, [0, 20], [0, 1], {extrapolateRight: "clamp"});
  return (
    <div
      style={{
        fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
        fontSize: 36,
        color: "#9aa0aa",
        marginTop: 12,
        transform: `translateY(${y}px)`,
        opacity,
      }}
    >
      programmatic video in React
    </div>
  );
};

const PulseCircle: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const scale = 1 + 0.08 * Math.sin((frame / fps) * Math.PI * 2 * 0.6);
  const opacity = interpolate(
    frame,
    [0, 30, durationInFrames - 30, durationInFrames],
    [0, 0.25, 0.25, 0],
    {extrapolateLeft: "clamp", extrapolateRight: "clamp"}
  );
  return (
    <div
      style={{
        position: "absolute",
        width: 720,
        height: 720,
        borderRadius: 999,
        background: `radial-gradient(circle, ${ACCENT} 0%, transparent 70%)`,
        transform: `scale(${scale})`,
        opacity,
        filter: "blur(12px)",
      }}
    />
  );
};

const ShapeGrid: React.FC<{from: number}> = ({from}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = frame - from;
  const cells = Array.from({length: 12});
  return (
    <div style={{display: "flex", gap: 18}}>
      {cells.map((_, i) => {
        const s = spring({
          frame: local - i * 2,
          fps,
          config: {damping: 14, mass: 0.7},
        });
        const isAccent = i % 3 === 0;
        return (
          <div
            key={i}
            style={{
              width: 60,
              height: 60,
              borderRadius: isAccent ? 999 : 8,
              background: isAccent ? ACCENT2 : ACCENT,
              transform: `translateY(${(1 - s) * 80}px) scale(${s})`,
              opacity: s,
            }}
          />
        );
      })}
    </div>
  );
};

export const MyComposition: React.FC = () => {
  return (
    <AbsoluteFill style={{background: BG, alignItems: "center", justifyContent: "center"}}>
      <PulseCircle />
      <Sequence from={0} durationInFrames={90}>
        <AbsoluteFill style={{alignItems: "center", justifyContent: "center", flexDirection: "column"}}>
          <Title from={0} />
          <Subtitle from={20} />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={90} durationInFrames={90}>
        <AbsoluteFill style={{alignItems: "center", justifyContent: "center"}}>
          <ShapeGrid from={0} />
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
};
