import {
  AbsoluteFill,
  Sequence,
  interpolate,
  interpolateColors,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const C = {
  bg: "#0e0e10",
  fg: "#ebe6dc", // warm ivory
  muted: "#5a5a62",
  dim: "#3a3a40",
  accent: "#c9a96e", // muted gold
  arc: "#7a9b76", // sage
};

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS =
  "Inter, 'Helvetica Neue', system-ui, -apple-system, 'Segoe UI', sans-serif";

// ---------- icons (Feather-style, thin stroke) ----------

type IconProps = { size: number; color: string };

const EyeIcon: React.FC<IconProps> = ({ size, color }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="1.1"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const CycleIcon: React.FC<IconProps> = ({ size, color }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="1.1"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="21 4 21 10 15 10" />
    <polyline points="3 20 3 14 9 14" />
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L21 10" />
    <path d="M21 14a9 9 0 0 1-14.85 3.36L3 14" />
  </svg>
);

const SparkIcon: React.FC<IconProps> = ({ size, color }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="1.1"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 3 L12 9" />
    <path d="M12 15 L12 21" />
    <path d="M3 12 L9 12" />
    <path d="M15 12 L21 12" />
    <path d="M5.6 5.6 L9.2 9.2" />
    <path d="M14.8 14.8 L18.4 18.4" />
    <path d="M5.6 18.4 L9.2 14.8" />
    <path d="M14.8 9.2 L18.4 5.6" />
    <circle cx="12" cy="12" r="2.2" />
  </svg>
);

// ---------- stages ----------

const TitleStage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 22, mass: 1.1 } });
  const sub = interpolate(frame, [22, 44], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ textAlign: "center" }}>
      <div
        style={{
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: 144,
          fontWeight: 400,
          color: C.fg,
          letterSpacing: -1.5,
          opacity: s,
          transform: `translateY(${(1 - s) * 24}px)`,
        }}
      >
        the habit loop
      </div>
      <div
        style={{
          fontFamily: SANS,
          fontSize: 18,
          fontWeight: 500,
          color: C.muted,
          marginTop: 38,
          letterSpacing: 5,
          textTransform: "uppercase",
          opacity: sub,
        }}
      >
        why behavior becomes automatic
      </div>
    </div>
  );
};

// Returns 0..1 activeness for a node, given its scheduled active window.
// Includes a smooth fade-in and fade-down to a dim "resting" level.
function nodeActiveness(
  frame: number,
  activeStart: number,
  activeEnd: number,
  restingLevel: number,
  fadeIn = 6,
  fadeOut = 12,
): number {
  if (frame < activeStart - fadeIn) return 0;
  if (frame < activeStart) {
    return interpolate(frame, [activeStart - fadeIn, activeStart], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }
  if (frame <= activeEnd) return 1;
  if (frame < activeEnd + fadeOut) {
    return interpolate(
      frame,
      [activeEnd, activeEnd + fadeOut],
      [1, restingLevel],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
    );
  }
  return restingLevel;
}

type IconKey = "eye" | "cycle" | "spark";

const IconNode: React.FC<{
  x: number;
  y: number;
  size: number;
  iconKey: IconKey;
  label: string;
  intro: number;
  activeness: number;
}> = ({ x, y, size, iconKey, label, intro, activeness }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const introSpring = spring({
    frame: frame - intro,
    fps,
    config: { damping: 22, mass: 1.0 },
  });
  const introOpacity = interpolate(frame, [intro, intro + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // smoothly interpolate color from muted -> fg -> accent based on activeness
  const strokeColor = interpolateColors(
    activeness,
    [0, 0.5, 1],
    [C.muted, C.fg, C.accent],
  );
  const ringColor = interpolateColors(
    activeness,
    [0, 0.5, 1],
    [C.dim, C.muted, C.accent],
  );
  const scale = (0.92 + introSpring * 0.08) * (1 + activeness * 0.04);

  return (
    <div
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        opacity: introOpacity,
        transform: `scale(${scale})`,
      }}
    >
      {/* subtle glow halo when active */}
      <div
        style={{
          position: "absolute",
          inset: -50,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${C.accent}26 0%, transparent 65%)`,
          opacity: activeness,
          pointerEvents: "none",
        }}
      />
      {/* outer ring */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          border: `1.4px solid ${ringColor}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {iconKey === "eye" && (
          <EyeIcon size={size * 0.46} color={strokeColor} />
        )}
        {iconKey === "cycle" && (
          <CycleIcon size={size * 0.46} color={strokeColor} />
        )}
        {iconKey === "spark" && (
          <SparkIcon size={size * 0.46} color={strokeColor} />
        )}
      </div>
      {/* label below */}
      <div
        style={{
          position: "absolute",
          left: -40,
          right: -40,
          bottom: -56,
          textAlign: "center",
          fontFamily: SANS,
          fontSize: 16,
          fontWeight: 500,
          color: strokeColor,
          letterSpacing: 5,
          textTransform: "uppercase",
        }}
      >
        {label}
      </div>
    </div>
  );
};

const ConnectorLine: React.FC<{
  x1: number;
  x2: number;
  y: number;
  reveal: number;
  active: number; // 0..1 (accent intensity)
}> = ({ x1, x2, y, reveal, active }) => {
  const len = x2 - x1;
  const drawn = Math.max(0, reveal) * len;
  const stroke = interpolateColors(active, [0, 1], [C.dim, C.accent]);
  const arrowOpacity = interpolate(reveal, [0.92, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <svg
      style={{ position: "absolute", left: x1, top: y - 14, overflow: "visible" }}
      width={len + 24}
      height={28}
    >
      <line
        x1={0}
        y1={14}
        x2={len}
        y2={14}
        stroke={stroke}
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeDasharray={len}
        strokeDashoffset={len - drawn}
      />
      {/* small arrow tip drawn as two strokes (no fill) */}
      <g opacity={arrowOpacity}>
        <line
          x1={len}
          y1={14}
          x2={len - 9}
          y2={9}
          stroke={stroke}
          strokeWidth={1.4}
          strokeLinecap="round"
        />
        <line
          x1={len}
          y1={14}
          x2={len - 9}
          y2={19}
          stroke={stroke}
          strokeWidth={1.4}
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};

const ReturnArc: React.FC<{
  x1: number;
  x2: number;
  y: number;
  reveal: number;
}> = ({ x1, x2, y, reveal }) => {
  const dip = 170;
  const yMid = y + dip;
  const path = `M ${x1} ${y} C ${x1} ${yMid}, ${x2} ${yMid}, ${x2} ${y}`;
  const len = 1500;
  const drawn = reveal * len;
  const arrowOpacity = interpolate(reveal, [0.93, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <svg
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        overflow: "visible",
      }}
      width="100%"
      height="100%"
    >
      <path
        d={path}
        stroke={reveal > 0 ? C.arc : C.dim}
        strokeWidth={1.4}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={len}
        strokeDashoffset={len - drawn}
      />
      {/* arrow tip arriving at x2,y from below — two strokes */}
      <g opacity={arrowOpacity}>
        <line
          x1={x2}
          y1={y}
          x2={x2 - 8}
          y2={y + 12}
          stroke={C.arc}
          strokeWidth={1.4}
          strokeLinecap="round"
        />
        <line
          x1={x2}
          y1={y}
          x2={x2 + 8}
          y2={y + 12}
          stroke={C.arc}
          strokeWidth={1.4}
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
};

const LoopStage: React.FC = () => {
  const frame = useCurrentFrame();

  // --- timeline (frame indices are local to this Sequence) ---
  // 0  : nothing
  // 0..40   : nodes fade in (staggered)
  // 50..72  : node 0 active alone; arrow 1 drawing
  // 72..94  : node 1 active; arrow 2 drawing
  // 94..120 : node 2 active; arc drawing
  // 120..150: arc completes; all three "settle" to active steady state
  // 150..end: held

  const NODE_W = 220;
  const NODE_GAP = 280; // center-to-center
  const totalSpan = NODE_GAP * 2; // span from node 0 to node 2 (centers)
  const centerX = 1920 / 2;
  const nodeY = 480;
  const positions = [
    centerX - totalSpan / 2,
    centerX,
    centerX + totalSpan / 2,
  ];

  // Activeness windows (smoothed with fades)
  const restAfter = 0.55; // dim level after a node has been "lit", before final
  const finalSettle = frame >= 140; // all-lit settle stage

  const act0 = finalSettle
    ? 1
    : nodeActiveness(frame, 50, 72, restAfter);
  const act1 = finalSettle
    ? 1
    : nodeActiveness(frame, 72, 94, restAfter);
  const act2 = finalSettle
    ? 1
    : nodeActiveness(frame, 94, 120, restAfter);

  // Arrow / arc reveals
  const arrow1 = interpolate(frame, [50, 72], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const arrow2 = interpolate(frame, [72, 94], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const arc = interpolate(frame, [98, 138], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const captionOpacity = interpolate(frame, [148, 168], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <IconNode
        x={positions[0]}
        y={nodeY}
        size={NODE_W}
        iconKey="eye"
        label="cue"
        intro={0}
        activeness={act0}
      />
      <IconNode
        x={positions[1]}
        y={nodeY}
        size={NODE_W}
        iconKey="cycle"
        label="routine"
        intro={10}
        activeness={act1}
      />
      <IconNode
        x={positions[2]}
        y={nodeY}
        size={NODE_W}
        iconKey="spark"
        label="reward"
        intro={20}
        activeness={act2}
      />

      <ConnectorLine
        x1={positions[0] + NODE_W / 2 + 16}
        x2={positions[1] - NODE_W / 2 - 16}
        y={nodeY}
        reveal={arrow1}
        active={Math.min(arrow1, 1)}
      />
      <ConnectorLine
        x1={positions[1] + NODE_W / 2 + 16}
        x2={positions[2] - NODE_W / 2 - 16}
        y={nodeY}
        reveal={arrow2}
        active={Math.min(arrow2, 1)}
      />

      <ReturnArc
        x1={positions[2] - NODE_W / 4}
        x2={positions[0] + NODE_W / 4}
        y={nodeY + NODE_W / 2 + 30}
        reveal={arc}
      />

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 110,
          textAlign: "center",
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: 40,
          fontWeight: 400,
          color: C.fg,
          opacity: captionOpacity,
          letterSpacing: -0.2,
        }}
      >
        — until it runs without you.
      </div>
    </AbsoluteFill>
  );
};

const OutroStage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 22, mass: 1.1 } });
  const sub = interpolate(frame, [26, 46], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ textAlign: "center" }}>
      <div
        style={{
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: 104,
          fontWeight: 400,
          color: C.fg,
          letterSpacing: -1.2,
          opacity: s,
          transform: `translateY(${(1 - s) * 18}px)`,
        }}
      >
        design the <span style={{ color: C.accent }}>cue.</span>
      </div>
      <div
        style={{
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: 104,
          fontWeight: 400,
          color: C.fg,
          letterSpacing: -1.2,
          marginTop: 8,
          opacity: sub,
        }}
      >
        the rest follows.
      </div>
    </div>
  );
};

export const HabitLoop: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: C.bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Sequence from={0} durationInFrames={90}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center" }}
        >
          <TitleStage />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={90} durationInFrames={190}>
        <LoopStage />
      </Sequence>
      <Sequence from={280} durationInFrames={80}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center" }}
        >
          <OutroStage />
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
};
