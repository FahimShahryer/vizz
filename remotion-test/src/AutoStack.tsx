import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// ============================ design tokens ============================
const C = {
  bg1: "#f7f9fc",
  bg2: "#eef2f7",
  fg: "#0f172a",
  fgSoft: "#475569",
  muted: "#64748b",
  verymuted: "#94a3b8",
  divider: "#cbd5e1",
  edgeDim: "#cbd5e1",
  card: "#ffffff",
  cardEdge: "#e2e8f0",
  shadowSoft: "rgba(15, 23, 42, 0.05)",
  shadowMed: "rgba(15, 23, 42, 0.08)",
  centerTint: "#d1fae5",
  centerAccent: "#10b981",
};

type Palette = {
  tint: string;
  tint2: string;
  deep: string;
  accent: string;
};

// 6 pastel pairs (tailwind families: blue, purple, pink, mint, amber, teal)
const PALETTES: Palette[] = [
  { tint: "#dbeafe", tint2: "#bfdbfe", deep: "#1e40af", accent: "#3b82f6" }, // blue
  { tint: "#ede9fe", tint2: "#ddd6fe", deep: "#5b21b6", accent: "#8b5cf6" }, // purple
  { tint: "#fce7f3", tint2: "#fbcfe8", deep: "#9d174d", accent: "#ec4899" }, // pink
  { tint: "#d1fae5", tint2: "#a7f3d0", deep: "#065f46", accent: "#10b981" }, // mint
  { tint: "#fef3c7", tint2: "#fde68a", deep: "#92400e", accent: "#f59e0b" }, // amber
  { tint: "#cffafe", tint2: "#a5f3fc", deep: "#155e75", accent: "#06b6d4" }, // teal
];

const SANS =
  "Inter, 'Helvetica Neue', system-ui, -apple-system, 'Segoe UI', sans-serif";

// ============================ layout ============================
const W = 1920;
const H = 1200;
const PAD_X = 80;

const TOP_BAR_Y = 56;
const CN_Y = 132;
const CN_W = 290;
const CN_H = 86;
const CN_X = W / 2 - CN_W / 2;

const CAT_Y = 312;
const CAT_H = 56;

const CARD_W = 540;
const CARD_H = 240;
const CARD_GAP_X = 36;
const CARD_GAP_Y = 32;

const COLS = 3;
const COLS_TOTAL_W = COLS * CARD_W + (COLS - 1) * CARD_GAP_X;
const COLS_START_X = (W - COLS_TOTAL_W) / 2;

const ROW1_Y = 438;
const ROW2_Y = ROW1_Y + CARD_H + CARD_GAP_Y;

const colX = (c: number) => COLS_START_X + c * (CARD_W + CARD_GAP_X);
const colCx = (c: number) => colX(c) + CARD_W / 2;
const rowY = (r: number) => (r === 0 ? ROW1_Y : ROW2_Y);

// ============================ content ============================
type IconKey =
  | "search"
  | "compass"
  | "palette"
  | "code"
  | "send"
  | "chart"
  | "layers"
  | "clock"
  | "grid"
  | "lightbulb";

type Category = { name: string; iconKey: IconKey };
const CATEGORIES: Category[] = [
  { name: "Research & Strategy", iconKey: "compass" },
  { name: "Build & Brand", iconKey: "layers" },
  { name: "Launch & Learn", iconKey: "clock" },
];

type CardData = {
  num: string;
  title: string;
  label: string;
  desc: string;
  poweredBy: string[];
  iconKey: IconKey;
};

const CARDS: CardData[] = [
  // Col 0 — Research & Strategy
  {
    num: "01",
    title: "Research Agent",
    label: "READS WEB",
    desc: "Scans the market and surfaces patterns worth chasing.",
    poweredBy: ["W", "+"],
    iconKey: "search",
  },
  {
    num: "02",
    title: "Strategy Agent",
    label: "PICKS WEDGE",
    desc: "Turns research into one clear angle to win on.",
    poweredBy: ["A", "+"],
    iconKey: "compass",
  },
  // Col 1 — Build & Brand
  {
    num: "03",
    title: "Brand Agent",
    label: "SETS VOICE",
    desc: "Drafts tone, palette, and a launch-ready identity.",
    poweredBy: ["F", "+"],
    iconKey: "palette",
  },
  {
    num: "04",
    title: "Build Agent",
    label: "SHIPS CODE",
    desc: "Builds the MVP straight from the spec.",
    poweredBy: ["G", "C"],
    iconKey: "code",
  },
  // Col 2 — Launch & Learn
  {
    num: "05",
    title: "Launch Agent",
    label: "TELLS STORY",
    desc: "Drafts launch content tuned to every channel.",
    poweredBy: ["X", "I"],
    iconKey: "send",
  },
  {
    num: "06",
    title: "Insight Agent",
    label: "READS SIGNAL",
    desc: "Tracks the numbers that actually move the needle.",
    poweredBy: ["A", "G"],
    iconKey: "chart",
  },
];

const cardCol = (idx: number) => Math.floor(idx / 2);
const cardRow = (idx: number) => idx % 2;

// ============================ icons ============================
type IconProps = { icon: IconKey; size: number; color: string; stroke?: number };

const Icon: React.FC<IconProps> = ({ icon, size, color, stroke = 1.5 }) => {
  const base = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: stroke,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (icon) {
    case "search":
      return (
        <svg {...base}>
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      );
    case "compass":
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="9" />
          <polygon
            points="14.5 9.5 9.5 11 9.5 14.5 14.5 13"
            fill={color}
            fillOpacity="0.18"
          />
        </svg>
      );
    case "palette":
      return (
        <svg {...base}>
          <circle cx="13.5" cy="6.5" r="1.2" fill={color} />
          <circle cx="17.5" cy="10.5" r="1.2" fill={color} />
          <circle cx="8.5" cy="7.5" r="1.2" fill={color} />
          <circle cx="6.5" cy="12.5" r="1.2" fill={color} />
          <path d="M12 22C6.49 22 2 17.51 2 12 2 6.49 6.49 2 12 2c5.51 0 10 4.04 10 9 0 3.86-3.14 7-7 7h-1.77c-.28 0-.5.22-.5.5 0 .12.05.23.13.33.41.47.64 1.06.64 1.67A2.5 2.5 0 0 1 12 22z" />
        </svg>
      );
    case "code":
      return (
        <svg {...base}>
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      );
    case "send":
      return (
        <svg {...base}>
          <line x1="22" y1="2" x2="11" y2="13" />
          <polygon
            points="22 2 15 22 11 13 2 9 22 2"
            fill={color}
            fillOpacity="0.14"
          />
        </svg>
      );
    case "chart":
      return (
        <svg {...base}>
          <line x1="3" y1="21" x2="21" y2="21" />
          <line x1="3" y1="21" x2="3" y2="3" />
          <polyline points="6 16 10 12 13 15 18 8" />
          <circle cx="18" cy="8" r="1.4" fill={color} />
        </svg>
      );
    case "layers":
      return (
        <svg {...base}>
          <polygon
            points="12 2 2 7 12 12 22 7 12 2"
            fill={color}
            fillOpacity="0.12"
          />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </svg>
      );
    case "clock":
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="9" />
          <polyline points="12 7 12 12 16 14" />
        </svg>
      );
    case "grid":
      return (
        <svg {...base}>
          <rect x="3" y="3" width="7" height="7" rx="1.4" />
          <rect
            x="14"
            y="3"
            width="7"
            height="7"
            rx="1.4"
            fill={color}
            fillOpacity="0.18"
          />
          <rect
            x="3"
            y="14"
            width="7"
            height="7"
            rx="1.4"
            fill={color}
            fillOpacity="0.18"
          />
          <rect x="14" y="14" width="7" height="7" rx="1.4" />
        </svg>
      );
    case "lightbulb":
      return (
        <svg {...base}>
          <path d="M9 18h6" />
          <path d="M10 21h4" />
          <path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z" />
        </svg>
      );
  }
};

// ============================ background ============================
const Background: React.FC = () => (
  <>
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at top, ${C.bg1} 0%, ${C.bg2} 70%)`,
      }}
    />
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <pattern
          id="dot-grid"
          x="0"
          y="0"
          width="26"
          height="26"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="13" cy="13" r="0.9" fill="#94a3b8" fillOpacity="0.16" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#dot-grid)" />
    </svg>
  </>
);

// ============================ flowing edges ============================
const FlowingPath: React.FC<{
  d: string;
  frame: number;
  reveal: number;
  color?: string;
  width?: number;
  dashSpeed?: number;
}> = ({
  d,
  frame,
  reveal,
  color = C.edgeDim,
  width = 1.2,
  dashSpeed = 0.9,
}) => (
  <>
    <path
      d={d}
      stroke={color}
      strokeWidth={width}
      fill="none"
      strokeLinecap="round"
      opacity={0.55 * reveal}
    />
    <path
      d={d}
      stroke="#64748b"
      strokeWidth={width}
      fill="none"
      strokeLinecap="round"
      strokeDasharray="2 18"
      strokeDashoffset={-frame * dashSpeed}
      opacity={0.7 * reveal}
    />
  </>
);

const SmallDot: React.FC<{
  cx: number;
  cy: number;
  color: string;
  opacity?: number;
}> = ({ cx, cy, color, opacity = 1 }) => (
  <g opacity={opacity}>
    <circle cx={cx} cy={cy} r={8} fill={color} fillOpacity={0.12} />
    <circle cx={cx} cy={cy} r={3.2} fill={color} />
  </g>
);

// ============================ top bar ============================
const TopBar: React.FC = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ opacity: op }}>
      {/* brand mark (left) */}
      <div
        style={{
          position: "absolute",
          left: PAD_X,
          top: TOP_BAR_Y,
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div style={{ position: "relative", width: 26, height: 26 }}>
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: 10,
              height: 10,
              borderRadius: 3,
              background: C.fg,
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 0,
              right: 0,
              width: 10,
              height: 10,
              borderRadius: 3,
              background: C.centerAccent,
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              width: 10,
              height: 10,
              borderRadius: 3,
              background: C.centerAccent,
              opacity: 0.55,
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: 0,
              right: 0,
              width: 10,
              height: 10,
              borderRadius: 3,
              background: C.fg,
              opacity: 0.55,
            }}
          />
        </div>
        <div
          style={{
            fontFamily: SANS,
            fontSize: 24,
            fontWeight: 800,
            color: C.fg,
            letterSpacing: -0.8,
          }}
        >
          vizz
        </div>
      </div>

      {/* pill badge (right) */}
      <div
        style={{
          position: "absolute",
          right: PAD_X,
          top: TOP_BAR_Y + 2,
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          padding: "9px 20px",
          borderRadius: 100,
          border: `1px solid ${C.cardEdge}`,
          background: "white",
          boxShadow: `0 1px 2px ${C.shadowSoft}`,
        }}
      >
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: 999,
            background: C.centerAccent,
            boxShadow: `0 0 0 4px ${C.centerAccent}22`,
          }}
        />
        <div
          style={{
            fontFamily: SANS,
            fontSize: 12,
            fontWeight: 700,
            color: C.fgSoft,
            letterSpacing: 2.5,
          }}
        >
          AI WORKFLOW ENGINE
        </div>
      </div>
    </div>
  );
};

// ============================ central node ============================
const CentralNode: React.FC<{ intro: number }> = ({ intro }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - intro;
  const s = spring({
    frame: local,
    fps,
    config: { damping: 18, mass: 1.0 },
  });
  const op = interpolate(local, [0, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        left: CN_X,
        top: CN_Y,
        width: CN_W,
        height: CN_H,
        opacity: op,
        transform: `translateY(${(1 - s) * 14}px)`,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 18,
          background: "white",
          border: `1px solid ${C.cardEdge}`,
          boxShadow: `0 1px 2px ${C.shadowSoft}, 0 12px 28px ${C.shadowMed}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
          padding: "0 20px",
        }}
      >
        <div
          style={{
            width: 50,
            height: 50,
            borderRadius: 12,
            background: C.centerAccent,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: `0 6px 16px ${C.centerAccent}55`,
          }}
        >
          <Icon icon="grid" size={26} color="white" stroke={1.9} />
        </div>
        <div
          style={{
            fontFamily: SANS,
            fontSize: 30,
            fontWeight: 800,
            color: C.fg,
            letterSpacing: -0.8,
          }}
        >
          AutoStack
        </div>
      </div>
    </div>
  );
};

// ============================ category label ============================
const CategoryLabel: React.FC<{
  catIdx: number;
  intro: number;
}> = ({ catIdx, intro }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - intro;
  const s = spring({
    frame: local,
    fps,
    config: { damping: 19, mass: 1.0 },
  });
  const op = interpolate(local, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cat = CATEGORIES[catIdx];
  const cx = colCx(catIdx);
  const labelW = 290;
  return (
    <div
      style={{
        position: "absolute",
        left: cx - labelW / 2,
        top: CAT_Y,
        width: labelW,
        height: CAT_H,
        opacity: op,
        transform: `translateY(${(1 - s) * 12}px)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 12,
          padding: "13px 24px",
          borderRadius: 100,
          background: "white",
          border: `1px solid ${C.cardEdge}`,
          boxShadow: `0 1px 2px ${C.shadowSoft}, 0 8px 20px ${C.shadowMed}`,
          fontFamily: SANS,
          fontSize: 17,
          fontWeight: 600,
          color: C.fg,
          letterSpacing: -0.2,
        }}
      >
        <Icon icon={cat.iconKey} size={20} color={C.fgSoft} stroke={1.9} />
        {cat.name}
      </div>
    </div>
  );
};

// ============================ agent card ============================
const AgentCard: React.FC<{ idx: number; intro: number }> = ({ idx, intro }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - intro;
  const s = spring({
    frame: local,
    fps,
    config: { damping: 20, mass: 1.0 },
  });
  const op = interpolate(local, [0, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const card = CARDS[idx];
  const col = cardCol(idx);
  const row = cardRow(idx);
  const p = PALETTES[idx];
  const x = colX(col);
  const y = rowY(row);

  // subtle floating animation for the icon tile
  const float = Math.sin((frame / 30) * Math.PI * 2 * 0.3) * 3;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: CARD_W,
        height: CARD_H,
        opacity: op,
        transform: `translateY(${(1 - s) * 16}px)`,
      }}
    >
      {/* card body */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "white",
          borderRadius: 20,
          border: `1px solid ${C.cardEdge}`,
          boxShadow: `0 1px 2px ${C.shadowSoft}, 0 12px 28px ${C.shadowMed}, 0 28px 60px rgba(15, 23, 42, 0.05)`,
          display: "flex",
          overflow: "hidden",
        }}
      >
        {/* LEFT panel — pastel scene */}
        <div
          style={{
            width: 220,
            position: "relative",
            background: `linear-gradient(155deg, ${p.tint} 0%, ${p.tint2} 100%)`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {/* decorative floating dots */}
          <div
            style={{
              position: "absolute",
              top: 24,
              right: 28,
              width: 8,
              height: 8,
              borderRadius: 999,
              background: p.accent,
              opacity: 0.55,
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 50,
              right: 50,
              width: 4,
              height: 4,
              borderRadius: 999,
              background: p.deep,
              opacity: 0.5,
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: 36,
              left: 28,
              width: 6,
              height: 6,
              borderRadius: 999,
              background: p.accent,
              opacity: 0.5,
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: 70,
              left: 50,
              width: 3,
              height: 3,
              borderRadius: 999,
              background: p.deep,
              opacity: 0.45,
            }}
          />

          {/* glassy icon tile */}
          <div
            style={{
              width: 116,
              height: 116,
              borderRadius: 26,
              background: "rgba(255,255,255,0.65)",
              border: "1px solid rgba(255,255,255,0.85)",
              boxShadow: `0 10px 24px ${p.accent}26, inset 0 1px 0 rgba(255,255,255,0.9)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `translateY(${float}px)`,
            }}
          >
            <Icon icon={card.iconKey} size={60} color={p.deep} stroke={1.6} />
          </div>

          {/* baseline shelf */}
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 8,
              background: `linear-gradient(90deg, transparent 0%, ${p.accent}44 50%, transparent 100%)`,
            }}
          />
        </div>

        {/* RIGHT panel — content */}
        <div
          style={{
            flex: 1,
            padding: "26px 30px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              style={{
                fontFamily: SANS,
                fontSize: 28,
                fontWeight: 800,
                color: C.fg,
                letterSpacing: -0.7,
                lineHeight: 1.05,
              }}
            >
              {card.title}
            </div>
            <div
              style={{
                display: "inline-block",
                marginTop: 14,
                padding: "6px 12px",
                borderRadius: 7,
                background: p.tint,
                fontFamily: SANS,
                fontSize: 11,
                fontWeight: 800,
                color: p.deep,
                letterSpacing: 1.8,
              }}
            >
              {card.label}
            </div>
            <div
              style={{
                fontFamily: SANS,
                fontSize: 16,
                fontWeight: 400,
                color: C.muted,
                lineHeight: 1.5,
                marginTop: 14,
                maxWidth: 270,
              }}
            >
              {card.desc}
            </div>
          </div>

          {/* powered by */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginTop: 10,
            }}
          >
            <div
              style={{
                fontFamily: SANS,
                fontSize: 10,
                fontWeight: 800,
                color: C.verymuted,
                letterSpacing: 2.5,
              }}
            >
              POWERED BY
            </div>
            {card.poweredBy.map((p, i) => {
              const palCh = PALETTES[(idx + i + 1) % PALETTES.length];
              return (
                <div
                  key={i}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 999,
                    background: palCh.accent,
                    color: "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: SANS,
                    fontSize: 13,
                    fontWeight: 700,
                    letterSpacing: 0,
                    boxShadow: `0 4px 10px ${palCh.accent}3a`,
                  }}
                >
                  {p}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* numbered chip — floats above top-left */}
      <div
        style={{
          position: "absolute",
          top: -12,
          left: 26,
          padding: "6px 12px",
          borderRadius: 8,
          background: p.accent,
          color: "white",
          fontFamily: SANS,
          fontSize: 13,
          fontWeight: 800,
          letterSpacing: 0.5,
          boxShadow: `0 6px 16px ${p.accent}55, 0 1px 0 rgba(255,255,255,0.4) inset`,
        }}
      >
        {card.num}
      </div>
    </div>
  );
};

// ============================ edges layer ============================
const Edges: React.FC = () => {
  const frame = useCurrentFrame();

  // reveals
  const branchReveal = interpolate(frame, [70, 150], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const dropToCardsReveal = interpolate(frame, [190, 250], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const row2Reveal = interpolate(frame, [320, 380], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const cnBottomX = W / 2;
  const cnBottomY = CN_Y + CN_H;
  // junction Y between central node and category row
  const junctionY = (cnBottomY + CAT_Y) / 2 + 6;

  // From CN down to junction
  const trunk = `M ${cnBottomX} ${cnBottomY} L ${cnBottomX} ${junctionY}`;
  // Horizontal connector across at junction Y
  const cross = `M ${colCx(0)} ${junctionY} L ${colCx(2)} ${junctionY}`;
  // Vertical drops to each category label center
  const drops = [0, 1, 2].map(
    (i) => `M ${colCx(i)} ${junctionY} L ${colCx(i)} ${CAT_Y}`
  );

  // From category label bottom to first row card top
  const catBottom = CAT_Y + CAT_H;
  const catToCard1 = [0, 1, 2].map(
    (i) => `M ${colCx(i)} ${catBottom} L ${colCx(i)} ${ROW1_Y}`
  );
  // From row 1 card bottom to row 2 card top
  const r1Bottom = ROW1_Y + CARD_H;
  const r1ToR2 = [0, 1, 2].map(
    (i) => `M ${colCx(i)} ${r1Bottom} L ${colCx(i)} ${ROW2_Y}`
  );

  return (
    <svg
      width={W}
      height={H}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      <FlowingPath d={trunk} frame={frame} reveal={branchReveal} />
      <FlowingPath d={cross} frame={frame} reveal={branchReveal} />
      {drops.map((d, i) => (
        <FlowingPath key={`drop-${i}`} d={d} frame={frame} reveal={branchReveal} />
      ))}
      {/* small junction dots */}
      <SmallDot cx={cnBottomX} cy={cnBottomY} color={C.centerAccent} opacity={branchReveal} />
      {[0, 1, 2].map((i) => (
        <SmallDot
          key={`jd-${i}`}
          cx={colCx(i)}
          cy={junctionY}
          color={C.fgSoft}
          opacity={branchReveal * 0.7}
        />
      ))}
      {[0, 1, 2].map((i) => (
        <SmallDot
          key={`cdot-${i}`}
          cx={colCx(i)}
          cy={CAT_Y}
          color={C.fgSoft}
          opacity={branchReveal * 0.8}
        />
      ))}

      {/* Category → card 1 */}
      {catToCard1.map((d, i) => (
        <FlowingPath key={`cc1-${i}`} d={d} frame={frame} reveal={dropToCardsReveal} />
      ))}
      {/* row 1 → row 2 */}
      {r1ToR2.map((d, i) => (
        <FlowingPath key={`r12-${i}`} d={d} frame={frame} reveal={row2Reveal} />
      ))}
    </svg>
  );
};

// ============================ main composition ============================
export const AutoStack: React.FC = () => {
  // intro timings
  const centralIntro = 30;
  const catIntros = [150, 165, 180];
  const cardIntros = [
    240, // 01
    330, // 02 (row 2 col 0)
    260, // 03 (col 1 row 0)
    350, // 04
    280, // 05 (col 2 row 0)
    370, // 06
  ];

  return (
    <AbsoluteFill style={{ width: W, height: H, overflow: "hidden" }}>
      <Background />

      <Edges />

      <TopBar />

      <CentralNode intro={centralIntro} />

      {CATEGORIES.map((_, i) => (
        <CategoryLabel key={`cat-${i}`} catIdx={i} intro={catIntros[i]} />
      ))}

      {CARDS.map((_, i) => (
        <AgentCard key={`card-${i}`} idx={i} intro={cardIntros[i]} />
      ))}
    </AbsoluteFill>
  );
};
