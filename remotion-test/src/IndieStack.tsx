import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// ============================ design tokens ============================
const C = {
  bg1: "#080c1a",
  bg2: "#0e1326",
  fg: "#e8ebf3",
  fgDim: "#a3a9b9",
  muted: "#5f6577",
  card: "#0f152a",
  cardEdge: "#1d2440",
  cardEdgeBright: "#2b3454",
  // channel accents
  c1: "#5b8cff", // Discover - blue
  c2: "#ec4899", // Build - pink
  c3: "#f59e0b", // Share - amber
  c4: "#14b8a6", // Learn - teal
  // central node accent
  gold: "#fbbf24",
};

const SANS =
  "Inter, 'Helvetica Neue', system-ui, -apple-system, 'Segoe UI', sans-serif";

// ============================ layout ============================
const W = 1080;
const H = 1620;
const PAD_X = 60;

const CARD_W = 220;
const CARD_GAP = 27; // 4 cards * 220 + 3 * 27 = 961, close to 960 usable

const CN_X = W / 2 - 200; // central node
const CN_Y = 280;
const CN_W = 400;
const CN_H = 128;

const HEAD_Y = CN_Y + CN_H + 80; // y of channel header row
const HEAD_H = 92;

const STEP_H = 108;
const ROW_GAP = 22;
const ROW1_Y = HEAD_Y + HEAD_H + 64;

const channelX = (i: number) => PAD_X + i * (CARD_W + CARD_GAP);
const channelCx = (i: number) => channelX(i) + CARD_W / 2;
const rowY = (r: number) => ROW1_Y + r * (STEP_H + ROW_GAP);

// ============================ content ============================
type StepData = { title: string; desc: string };
type ChannelData = {
  name: string;
  sub: string;
  color: string;
  iconKey: "compass" | "hammer" | "broadcast" | "chart";
  steps: StepData[];
};

const CHANNELS: ChannelData[] = [
  {
    name: "Discover",
    sub: "research",
    color: C.c1,
    iconKey: "compass",
    steps: [
      { title: "Spot the pain", desc: "talk to 5 people first" },
      { title: "Find the wedge", desc: "where's the underserved cut?" },
      { title: "Sketch the loop", desc: "hook · retention · growth" },
      { title: "Pre-sell it", desc: "validate before you code" },
    ],
  },
  {
    name: "Build",
    sub: "craft",
    color: C.c2,
    iconKey: "hammer",
    steps: [
      { title: "Wireframe", desc: "figma or a napkin" },
      { title: "Ship the MVP", desc: "ugly but it works" },
      { title: "Polish edges", desc: "where users hesitate" },
      { title: "Real data only", desc: "no lorem ipsum" },
    ],
  },
  {
    name: "Share",
    sub: "publish",
    color: C.c3,
    iconKey: "broadcast",
    steps: [
      { title: "Tell one friend", desc: "your first user matters" },
      { title: "Build in public", desc: "weekly on X / LinkedIn" },
      { title: "Write the story", desc: "your why, your how" },
      { title: "Open the gates", desc: "PH, HN, beyond" },
    ],
  },
  {
    name: "Learn",
    sub: "measure",
    color: C.c4,
    iconKey: "chart",
    steps: [
      { title: "Track 3 numbers", desc: "activation · retention · NPS" },
      { title: "Read every reply", desc: "patterns hide in words" },
      { title: "Cull what's dead", desc: "half your features can go" },
      { title: "Double down", desc: "on what actually moved" },
    ],
  },
];

// ============================ icons ============================
type IconProps = { size: number; color: string; stroke?: number };

const CompassIcon: React.FC<IconProps> = ({ size, color, stroke = 1.4 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <polygon points="14.5 9.5 9.5 11 9.5 14.5 14.5 13 14.5 9.5" fill={color} fillOpacity="0.15" />
  </svg>
);

const HammerIcon: React.FC<IconProps> = ({ size, color, stroke = 1.4 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 6l5 5-5 5" />
    <path d="M5 6h9v10H5z" transform="translate(0 0)" />
    <line x1="9" y1="11" x2="14" y2="11" />
  </svg>
);

const BroadcastIcon: React.FC<IconProps> = ({ size, color, stroke = 1.4 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="2" fill={color} fillOpacity="0.4" />
    <path d="M16.24 7.76a6 6 0 010 8.49" />
    <path d="M7.76 16.24a6 6 0 010-8.49" />
    <path d="M19.07 4.93a10 10 0 010 14.14" />
    <path d="M4.93 19.07a10 10 0 010-14.14" />
  </svg>
);

const ChartIcon: React.FC<IconProps> = ({ size, color, stroke = 1.4 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <line x1="4" y1="20" x2="20" y2="20" />
    <line x1="4" y1="20" x2="4" y2="4" />
    <polyline points="7 16 11 12 14 15 19 8" />
    <circle cx="19" cy="8" r="1.4" fill={color} />
  </svg>
);

const SparkleIcon: React.FC<IconProps> = ({ size, color, stroke = 1.4 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3 L13.5 9 L20 10.5 L13.5 12 L12 18 L10.5 12 L4 10.5 L10.5 9 Z" fill={color} fillOpacity="0.18" />
    <path d="M19 4 L19.7 6 L21.7 6.7 L19.7 7.4 L19 9.4 L18.3 7.4 L16.3 6.7 L18.3 6 Z" />
  </svg>
);

const PersonIcon: React.FC<IconProps> = ({ size, color, stroke = 1.4 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="8" r="3.5" fill={color} fillOpacity="0.15" />
    <path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7" />
  </svg>
);

const renderChannelIcon = (key: ChannelData["iconKey"], size: number, color: string) => {
  switch (key) {
    case "compass": return <CompassIcon size={size} color={color} />;
    case "hammer": return <HammerIcon size={size} color={color} />;
    case "broadcast": return <BroadcastIcon size={size} color={color} />;
    case "chart": return <ChartIcon size={size} color={color} />;
  }
};

// ============================ background ============================
const SparkBurst: React.FC<{ cx: number; cy: number; size: number; opacity?: number }> = ({ cx, cy, size, opacity = 0.07 }) => {
  const spokes = 18;
  const lines = [];
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const r1 = 5;
    const r2 = size;
    const x1 = cx + Math.cos(a) * r1;
    const y1 = cy + Math.sin(a) * r1;
    const x2 = cx + Math.cos(a) * r2;
    const y2 = cy + Math.sin(a) * r2;
    lines.push(
      <line
        key={i}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke="#ffffff"
        strokeWidth={0.8}
        opacity={opacity}
      />
    );
  }
  return <g>{lines}</g>;
};

const Background: React.FC = () => (
  <>
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at top, ${C.bg2} 0%, ${C.bg1} 65%)`,
      }}
    />
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <pattern id="dots" x="0" y="0" width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="14" cy="14" r="0.9" fill="#ffffff" fillOpacity="0.07" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#dots)" />
      {/* corner sparkles */}
      <SparkBurst cx={92} cy={120} size={58} />
      <SparkBurst cx={W - 92} cy={360} size={72} />
      <SparkBurst cx={64} cy={H - 160} size={64} />
      <SparkBurst cx={W - 110} cy={H - 220} size={68} />
    </svg>
  </>
);

// ============================ flowing edges ============================
const FlowingPath: React.FC<{
  d: string;
  color: string;
  frame: number;
  speed?: number;
  width?: number;
  opacity?: number;
  reveal?: number; // 0..1 — controls trim-style reveal of the path
}> = ({ d, color, frame, speed = 1.6, width = 1.6, opacity = 1, reveal = 1 }) => {
  return (
    <>
      {/* dim base track */}
      <path
        d={d}
        stroke={color}
        strokeWidth={width}
        fill="none"
        strokeLinecap="round"
        opacity={0.18 * reveal}
      />
      {/* flowing dashes */}
      <path
        d={d}
        stroke={color}
        strokeWidth={width}
        fill="none"
        strokeLinecap="round"
        strokeDasharray="3 14"
        strokeDashoffset={-frame * speed}
        opacity={opacity * reveal}
      />
    </>
  );
};

const NodeDot: React.FC<{
  cx: number;
  cy: number;
  color: string;
  radius?: number;
  haloRadius?: number;
  opacity?: number;
}> = ({ cx, cy, color, radius = 3, haloRadius = 8, opacity = 1 }) => (
  <g opacity={opacity}>
    <circle cx={cx} cy={cy} r={haloRadius} fill={color} opacity={0.18} />
    <circle cx={cx} cy={cy} r={radius} fill={color} />
  </g>
);

// ============================ header ============================
const Header: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 22, mass: 1.0 } });
  const subOp = interpolate(frame, [10, 28], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const bylineOp = interpolate(frame, [18, 36], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <div
      style={{
        position: "absolute",
        left: PAD_X,
        right: PAD_X,
        top: 56,
      }}
    >
      {/* pre-title eyebrow */}
      <div
        style={{
          display: "flex",
          gap: 14,
          alignItems: "center",
          opacity: interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        }}
      >
        <span
          style={{
            fontFamily: SANS,
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: 4,
            color: C.gold,
            textTransform: "uppercase",
          }}
        >
          Vizz Engine Test #09
        </span>
        <span style={{ color: C.muted, fontFamily: SANS, fontSize: 14, letterSpacing: 3 }}>
          //
        </span>
        <span
          style={{
            fontFamily: SANS,
            fontSize: 14,
            fontWeight: 600,
            letterSpacing: 4,
            color: C.fg,
            textTransform: "uppercase",
          }}
        >
          The Indie Stack
        </span>
      </div>

      {/* title */}
      <div
        style={{
          fontFamily: SANS,
          fontSize: 64,
          fontWeight: 800,
          color: C.fg,
          letterSpacing: -1.5,
          lineHeight: 1.05,
          marginTop: 16,
          opacity: s,
          transform: `translateY(${(1 - s) * 16}px)`,
        }}
      >
        How Indie Builders
        <br />
        Actually <span style={{ color: C.gold }}>Ship</span>
      </div>

      {/* subtitle */}
      <div
        style={{
          fontFamily: SANS,
          fontSize: 20,
          color: C.fgDim,
          marginTop: 16,
          maxWidth: 720,
          opacity: subOp,
          letterSpacing: 0.1,
        }}
      >
        Four channels, sixteen steps — the real loop behind every product that ships.
      </div>

      {/* byline */}
      <div
        style={{
          fontFamily: SANS,
          fontSize: 13,
          color: C.muted,
          marginTop: 14,
          letterSpacing: 3,
          textTransform: "uppercase",
          opacity: bylineOp,
        }}
      >
        Vizz · animation engine evaluation
      </div>
    </div>
  );
};

// ============================ central node ============================
const CentralNode: React.FC<{ intro: number }> = ({ intro }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - intro;
  const s = spring({ frame: local, fps, config: { damping: 18, mass: 1.0 } });
  const opacity = interpolate(local, [0, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const glowPulse = 0.55 + 0.15 * Math.sin((frame / 30) * Math.PI * 2 * 0.5);

  return (
    <div
      style={{
        position: "absolute",
        left: CN_X,
        top: CN_Y,
        width: CN_W,
        height: CN_H,
        opacity,
        transform: `scale(${0.92 + s * 0.08})`,
        transformOrigin: "center center",
      }}
    >
      {/* outer glow */}
      <div
        style={{
          position: "absolute",
          inset: -22,
          borderRadius: 22,
          background: `radial-gradient(ellipse at center, ${C.gold}33 0%, transparent 65%)`,
          opacity: glowPulse,
          filter: "blur(6px)",
        }}
      />
      {/* card */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 18,
          background: `linear-gradient(180deg, ${C.card}, #0a0f20)`,
          border: `1.6px solid ${C.gold}`,
          boxShadow: `inset 0 1px 0 ${C.gold}44, 0 12px 40px ${C.gold}22`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "0 24px",
        }}
      >
        {/* icon row */}
        <div style={{ display: "flex", gap: 18, alignItems: "center", marginBottom: 12 }}>
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 999,
              background: `${C.gold}22`,
              border: `1.4px solid ${C.gold}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <SparkleIcon size={26} color={C.gold} />
          </div>
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 999,
              background: `${C.fgDim}1c`,
              border: `1.4px solid ${C.fgDim}88`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PersonIcon size={26} color={C.fgDim} />
          </div>
        </div>
        {/* labels */}
        <div
          style={{
            fontFamily: SANS,
            fontSize: 24,
            fontWeight: 700,
            color: C.fg,
            letterSpacing: -0.3,
          }}
        >
          The Maker × The Process
        </div>
        <div
          style={{
            fontFamily: SANS,
            fontSize: 11,
            fontWeight: 700,
            color: C.gold,
            letterSpacing: 4,
            textTransform: "uppercase",
            marginTop: 6,
          }}
        >
          The Whole Loop
        </div>
      </div>
    </div>
  );
};

// ============================ channel header card ============================
const ChannelHeader: React.FC<{
  channelIdx: number;
  intro: number;
}> = ({ channelIdx, intro }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - intro;
  const s = spring({ frame: local, fps, config: { damping: 18, mass: 1.0 } });
  const opacity = interpolate(local, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const ch = CHANNELS[channelIdx];
  const x = channelX(channelIdx);

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: HEAD_Y,
        width: CARD_W,
        height: HEAD_H,
        opacity,
        transform: `translateY(${(1 - s) * 14}px)`,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 14,
          background: `linear-gradient(180deg, ${C.card}, #0b1024)`,
          border: `1.2px solid ${ch.color}66`,
          boxShadow: `0 8px 28px ${ch.color}1f, inset 0 1px 0 ${ch.color}33`,
          display: "flex",
          alignItems: "center",
          padding: "0 18px",
          gap: 14,
        }}
      >
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: 10,
            background: `${ch.color}1f`,
            border: `1px solid ${ch.color}5a`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {renderChannelIcon(ch.iconKey, 24, ch.color)}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <div
            style={{
              fontFamily: SANS,
              fontSize: 20,
              fontWeight: 700,
              color: C.fg,
              letterSpacing: -0.3,
              lineHeight: 1.1,
            }}
          >
            {ch.name}
          </div>
          <div
            style={{
              fontFamily: SANS,
              fontSize: 13,
              fontWeight: 500,
              color: ch.color,
              letterSpacing: 0.2,
            }}
          >
            {ch.sub}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================ step card ============================
const StepCard: React.FC<{
  channelIdx: number;
  rowIdx: number;
  intro: number;
}> = ({ channelIdx, rowIdx, intro }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - intro;
  const s = spring({ frame: local, fps, config: { damping: 19, mass: 1.0 } });
  const opacity = interpolate(local, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const ch = CHANNELS[channelIdx];
  const step = ch.steps[rowIdx];
  const x = channelX(channelIdx);
  const y = rowY(rowIdx);

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: CARD_W,
        height: STEP_H,
        opacity,
        transform: `translateY(${(1 - s) * 14}px)`,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 14,
          background: `linear-gradient(180deg, ${C.card}, #0a0f22)`,
          border: `1.1px solid ${C.cardEdge}`,
          boxShadow: `0 6px 22px rgba(0,0,0,0.35)`,
          display: "flex",
          alignItems: "center",
          padding: "0 16px",
          gap: 14,
        }}
      >
        {/* numbered chip */}
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 10,
            background: `${ch.color}20`,
            border: `1px solid ${ch.color}5a`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            fontFamily: SANS,
            fontSize: 16,
            fontWeight: 700,
            color: ch.color,
            letterSpacing: 0,
          }}
        >
          {String(rowIdx + 1).padStart(2, "0")}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
          <div
            style={{
              fontFamily: SANS,
              fontSize: 17,
              fontWeight: 700,
              color: C.fg,
              letterSpacing: -0.2,
              lineHeight: 1.15,
            }}
          >
            {step.title}
          </div>
          <div
            style={{
              fontFamily: SANS,
              fontSize: 13,
              fontWeight: 500,
              color: ch.color,
              letterSpacing: 0.1,
              lineHeight: 1.25,
            }}
          >
            {step.desc}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================ edges layer (all flowing paths) ============================
const Edges: React.FC = () => {
  const frame = useCurrentFrame();

  // Reveal timings for each edge group
  const branchReveal = interpolate(frame, [60, 140], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rowEdgeReveal = (rowIdx: number) => {
    const introFrame = 150 + rowIdx * 80;
    return interpolate(frame, [introFrame, introFrame + 50], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  };

  const cnBottomX = W / 2;
  const cnBottomY = CN_Y + CN_H;

  // Branching edges from central node to channel header tops
  const branches = CHANNELS.map((_, i) => {
    const tx = channelCx(i);
    const ty = HEAD_Y;
    // S-curve via cubic bezier
    const c1y = cnBottomY + 36;
    const c2y = ty - 36;
    return {
      d: `M ${cnBottomX} ${cnBottomY} C ${cnBottomX} ${c1y}, ${tx} ${c2y}, ${tx} ${ty}`,
      color: CHANNELS[i].color,
    };
  });

  // Vertical edges between consecutive cards in each column
  // From channel header bottom to step row 0 top, then row N to row N+1
  const cardBottom = (y: number) => y; // y of bottom of card is already where edge starts/ends — we add card height to top
  const headerBottom = HEAD_Y + HEAD_H;
  const stepTop = (r: number) => rowY(r);
  const stepBottom = (r: number) => rowY(r) + STEP_H;

  return (
    <svg
      width={W}
      height={H}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {/* branching edges (central → channel headers) */}
      {branches.map((b, i) => (
        <FlowingPath
          key={`br-${i}`}
          d={b.d}
          color={b.color}
          frame={frame}
          speed={1.5}
          width={1.6}
          opacity={1}
          reveal={branchReveal}
        />
      ))}

      {/* node dots at junctions: central node bottom + each channel top */}
      <NodeDot cx={cnBottomX} cy={cnBottomY} color={C.gold} radius={3.5} haloRadius={10} opacity={branchReveal} />
      {CHANNELS.map((ch, i) => (
        <NodeDot
          key={`dot-h-${i}`}
          cx={channelCx(i)}
          cy={HEAD_Y}
          color={ch.color}
          radius={3.5}
          haloRadius={10}
          opacity={branchReveal}
        />
      ))}

      {/* Vertical edges per channel */}
      {CHANNELS.map((ch, i) => {
        const x = channelCx(i);
        const rowEdges = [
          { y1: headerBottom, y2: stepTop(0), rowIdx: 0 }, // header -> row 0
          { y1: stepBottom(0), y2: stepTop(1), rowIdx: 1 },
          { y1: stepBottom(1), y2: stepTop(2), rowIdx: 2 },
          { y1: stepBottom(2), y2: stepTop(3), rowIdx: 3 },
        ];
        return (
          <g key={`col-${i}`}>
            {rowEdges.map((e, j) => {
              const reveal = rowEdgeReveal(e.rowIdx);
              return (
                <g key={`re-${i}-${j}`}>
                  <FlowingPath
                    d={`M ${x} ${e.y1} L ${x} ${e.y2}`}
                    color={ch.color}
                    frame={frame}
                    speed={1.5}
                    width={1.6}
                    reveal={reveal}
                  />
                  {/* midpoint node dot */}
                  <NodeDot
                    cx={x}
                    cy={(e.y1 + e.y2) / 2}
                    color={ch.color}
                    radius={2.6}
                    haloRadius={8}
                    opacity={reveal * 0.85}
                  />
                </g>
              );
            })}
            {/* card-top dots for rows 0..3 */}
            {[0, 1, 2, 3].map((r) => (
              <NodeDot
                key={`top-${i}-${r}`}
                cx={x}
                cy={rowY(r)}
                color={ch.color}
                radius={3.2}
                haloRadius={9}
                opacity={rowEdgeReveal(r)}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
};

// ============================ footer ============================
const Footer: React.FC<{ intro: number }> = ({ intro }) => {
  const frame = useCurrentFrame();
  const local = frame - intro;
  const opacity = interpolate(local, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        bottom: 42,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: 14,
        opacity,
      }}
    >
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: 999,
          background: `${C.gold}22`,
          border: `1px solid ${C.gold}88`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <SparkleIcon size={16} color={C.gold} />
      </div>
      <div
        style={{
          fontFamily: SANS,
          fontSize: 13,
          color: C.fgDim,
          letterSpacing: 4,
          textTransform: "uppercase",
          fontWeight: 600,
        }}
      >
        Vizz · made entirely in Remotion
      </div>
    </div>
  );
};

// ============================ main composition ============================
export const IndieStack: React.FC = () => {
  // intro timings (absolute frames in this composition)
  const centralIntro = 30;
  const channelIntros = [80, 95, 110, 125];
  const rowStartFrame = (r: number) => 170 + r * 80;
  const stepIntro = (r: number, c: number) => rowStartFrame(r) + c * 18;
  const footerIntro = rowStartFrame(3) + 90;

  return (
    <AbsoluteFill style={{ width: W, height: H, overflow: "hidden" }}>
      <Background />

      <Header />

      {/* Edges drawn FIRST so cards overlay them */}
      <Edges />

      <CentralNode intro={centralIntro} />

      {/* Channel headers */}
      {CHANNELS.map((_, i) => (
        <ChannelHeader key={`ch-${i}`} channelIdx={i} intro={channelIntros[i]} />
      ))}

      {/* Step cards */}
      {CHANNELS.map((ch, ci) =>
        ch.steps.map((_, ri) => (
          <StepCard
            key={`s-${ci}-${ri}`}
            channelIdx={ci}
            rowIdx={ri}
            intro={stepIntro(ri, ci)}
          />
        ))
      )}

      <Footer intro={footerIntro} />
    </AbsoluteFill>
  );
};
