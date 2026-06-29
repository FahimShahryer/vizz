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
  accent: "#10b981",
};

type Palette = { tint: string; tint2: string; deep: string; accent: string };
const PALETTES: Palette[] = [
  { tint: "#dbeafe", tint2: "#bfdbfe", deep: "#1e40af", accent: "#3b82f6" },
  { tint: "#ede9fe", tint2: "#ddd6fe", deep: "#5b21b6", accent: "#8b5cf6" },
  { tint: "#d1fae5", tint2: "#a7f3d0", deep: "#065f46", accent: "#10b981" },
  { tint: "#fef3c7", tint2: "#fde68a", deep: "#92400e", accent: "#f59e0b" },
  { tint: "#fce7f3", tint2: "#fbcfe8", deep: "#9d174d", accent: "#ec4899" },
  { tint: "#cffafe", tint2: "#a5f3fc", deep: "#155e75", accent: "#06b6d4" },
];

const SANS =
  "Inter, 'Helvetica Neue', system-ui, -apple-system, 'Segoe UI', sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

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
  | "code"
  | "send"
  | "chart"
  | "layers"
  | "clock"
  | "grid"
  | "building"
  | "user"
  | "mail"
  | "inbox";

type Category = { name: string; iconKey: IconKey };
const CATEGORIES: Category[] = [
  { name: "Research & ICP", iconKey: "compass" },
  { name: "Find & Enrich", iconKey: "layers" },
  { name: "Outreach & Tracking", iconKey: "clock" },
];

type CardData = {
  num: string;
  title: string;
  label: string;
  desc: string;
  longDesc: string;
  poweredBy: string[];
  iconKey: IconKey;
};

const CARDS: CardData[] = [
  // Col 0 — Research & ICP
  {
    num: "01",
    title: "Research Agent",
    label: "READS SITE",
    desc: "Reads your site and builds the GTM logic.",
    longDesc: "Drop a website link. It reads everything, learns what you sell, and writes the first GTM brief.",
    poweredBy: ["W", "+"],
    iconKey: "search",
  },
  {
    num: "02",
    title: "ICP Agent",
    label: "BUILDS ICP",
    desc: "Turns it into segment, pain, offer, buyer & angle.",
    longDesc: "Converts the GTM brief into a sharp Ideal Customer Profile — with segment, pain, offer, buyer role, and email angle.",
    poweredBy: ["A", "+"],
    iconKey: "compass",
  },
  // Col 1 — Find & Enrich
  {
    num: "03",
    title: "Company Finder",
    label: "FINDS ACCOUNTS",
    desc: "Matches accounts across 105M+ companies.",
    longDesc: "Searches 105M+ companies and surfaces the exact accounts that match your ICP — ready for outbound.",
    poweredBy: ["A", "G"],
    iconKey: "building",
  },
  {
    num: "04",
    title: "Contact Finder",
    label: "FINDS EMAILS",
    desc: "Verified emails from 300M+ profiles.",
    longDesc: "Checks 300M+ professional profiles, pulls the right buyer at each account, and returns a verified email.",
    poweredBy: ["L", "F"],
    iconKey: "user",
  },
  // Col 2 — Outreach & Tracking
  {
    num: "05",
    title: "Email Writer",
    label: "WRITES & SENDS",
    desc: "Writes and sends personalized emails.",
    longDesc: "Drafts a personalized email per contact using the offer + angle — and sends from your warmed inbox.",
    poweredBy: ["G", "S"],
    iconKey: "mail",
  },
  {
    num: "06",
    title: "Reply Tracker",
    label: "TRACKS REPLIES",
    desc: "Tracks replies and routes them to demos.",
    longDesc: "Listens for replies, classifies intent, and routes hot ones straight to a demo, trial, or setup call.",
    poweredBy: ["S", "C"],
    iconKey: "inbox",
  },
];

const cardCol = (idx: number) => Math.floor(idx / 2);
const cardRow = (idx: number) => idx % 2;

// ============================ icons ============================
const Icon: React.FC<{ icon: IconKey; size: number; color: string; stroke?: number }> = ({
  icon,
  size,
  color,
  stroke = 1.5,
}) => {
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
          <polygon points="14.5 9.5 9.5 11 9.5 14.5 14.5 13" fill={color} fillOpacity="0.18" />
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
          <polygon points="22 2 15 22 11 13 2 9 22 2" fill={color} fillOpacity="0.14" />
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
          <polygon points="12 2 2 7 12 12 22 7 12 2" fill={color} fillOpacity="0.12" />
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
          <rect x="14" y="3" width="7" height="7" rx="1.4" fill={color} fillOpacity="0.18" />
          <rect x="3" y="14" width="7" height="7" rx="1.4" fill={color} fillOpacity="0.18" />
          <rect x="14" y="14" width="7" height="7" rx="1.4" />
        </svg>
      );
    case "building":
      return (
        <svg {...base}>
          <rect x="4" y="4" width="16" height="17" rx="1.5" />
          <line x1="8" y1="8" x2="9.5" y2="8" />
          <line x1="14.5" y1="8" x2="16" y2="8" />
          <line x1="8" y1="12" x2="9.5" y2="12" />
          <line x1="14.5" y1="12" x2="16" y2="12" />
          <line x1="8" y1="16" x2="9.5" y2="16" />
          <line x1="14.5" y1="16" x2="16" y2="16" />
        </svg>
      );
    case "user":
      return (
        <svg {...base}>
          <circle cx="12" cy="8" r="4" fill={color} fillOpacity="0.14" />
          <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
        </svg>
      );
    case "mail":
      return (
        <svg {...base}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <polyline points="3 7 12 13 21 7" />
        </svg>
      );
    case "inbox":
      return (
        <svg {...base}>
          <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
          <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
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
        <pattern id="dot-grid-2" x="0" y="0" width="26" height="26" patternUnits="userSpaceOnUse">
          <circle cx="13" cy="13" r="0.9" fill="#94a3b8" fillOpacity="0.16" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#dot-grid-2)" />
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
}> = ({ d, frame, reveal, color = C.edgeDim, width = 1.2, dashSpeed = 0.9 }) => (
  <>
    <path d={d} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" opacity={0.5 * reveal} />
    <path
      d={d}
      stroke="#64748b"
      strokeWidth={width}
      fill="none"
      strokeLinecap="round"
      strokeDasharray="2 18"
      strokeDashoffset={-frame * dashSpeed}
      opacity={0.65 * reveal}
    />
  </>
);

const SmallDot: React.FC<{ cx: number; cy: number; color: string; opacity?: number }> = ({
  cx,
  cy,
  color,
  opacity = 1,
}) => (
  <g opacity={opacity}>
    <circle cx={cx} cy={cy} r={8} fill={color} fillOpacity={0.12} />
    <circle cx={cx} cy={cy} r={3.2} fill={color} />
  </g>
);

// ============================ top bar ============================
const TopBar: React.FC<{ opacity: number }> = ({ opacity }) => (
  <div style={{ opacity }}>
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
        <div style={{ position: "absolute", top: 0, left: 0, width: 10, height: 10, borderRadius: 3, background: C.fg }} />
        <div style={{ position: "absolute", top: 0, right: 0, width: 10, height: 10, borderRadius: 3, background: C.accent }} />
        <div style={{ position: "absolute", bottom: 0, left: 0, width: 10, height: 10, borderRadius: 3, background: C.accent, opacity: 0.55 }} />
        <div style={{ position: "absolute", bottom: 0, right: 0, width: 10, height: 10, borderRadius: 3, background: C.fg, opacity: 0.55 }} />
      </div>
      <div style={{ fontFamily: SANS, fontSize: 24, fontWeight: 800, color: C.fg, letterSpacing: -0.8 }}>
        vizz
      </div>
    </div>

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
          background: C.accent,
          boxShadow: `0 0 0 4px ${C.accent}22`,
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
        AI GTM ENGINE
      </div>
    </div>
  </div>
);

// ============================ central node ============================
const CentralNode: React.FC<{ intro: number; opacity: number }> = ({ intro, opacity }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - intro;
  const s = spring({ frame: local, fps, config: { damping: 18, mass: 1.0 } });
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
        opacity: op * opacity,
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
            background: C.accent,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: `0 6px 16px ${C.accent}55`,
          }}
        >
          <Icon icon="grid" size={26} color="white" stroke={1.9} />
        </div>
        <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 800, color: C.fg, letterSpacing: -0.8 }}>
          AutoStack
        </div>
      </div>
    </div>
  );
};

// ============================ category label ============================
const CategoryLabel: React.FC<{ catIdx: number; intro: number; opacity: number }> = ({
  catIdx,
  intro,
  opacity,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - intro;
  const s = spring({ frame: local, fps, config: { damping: 19, mass: 1.0 } });
  const op = interpolate(local, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cat = CATEGORIES[catIdx];
  const cx = colCx(catIdx);
  const labelW = 320;
  return (
    <div
      style={{
        position: "absolute",
        left: cx - labelW / 2,
        top: CAT_Y,
        width: labelW,
        height: CAT_H,
        opacity: op * opacity,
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
const AgentCard: React.FC<{
  idx: number;
  intro: number;
  focusness: number;
  baseOpacity: number;
}> = ({ idx, intro, focusness, baseOpacity }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - intro;
  const s = spring({ frame: local, fps, config: { damping: 20, mass: 1.0 } });
  const introOp = interpolate(local, [0, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const card = CARDS[idx];
  const col = cardCol(idx);
  const row = cardRow(idx);
  const p = PALETTES[idx];
  const x = colX(col);
  const y = rowY(row);

  // when focused: full opacity + slight scale + glow. when not focused but introed: baseOpacity
  const opacity = introOp * (baseOpacity + (1 - baseOpacity) * focusness);
  const scale = 1 + 0.04 * focusness;
  const glow = focusness;

  const float = Math.sin((frame / 30) * Math.PI * 2 * 0.3) * 3;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: CARD_W,
        height: CARD_H,
        opacity,
        transform: `translateY(${(1 - s) * 16}px) scale(${scale})`,
        transformOrigin: "center center",
      }}
    >
      {/* glow halo behind card */}
      <div
        style={{
          position: "absolute",
          inset: -40,
          borderRadius: 30,
          background: `radial-gradient(ellipse at center, ${p.accent}33 0%, transparent 65%)`,
          opacity: glow,
          filter: "blur(10px)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "white",
          borderRadius: 20,
          border: `1px solid ${focusness > 0.4 ? p.accent + "66" : C.cardEdge}`,
          boxShadow: `0 1px 2px ${C.shadowSoft}, 0 12px 28px ${C.shadowMed}, 0 28px 60px rgba(15, 23, 42, 0.05)`,
          display: "flex",
          overflow: "hidden",
          transition: "border 200ms",
        }}
      >
        {/* LEFT pastel panel */}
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
          <div style={{ position: "absolute", top: 24, right: 28, width: 8, height: 8, borderRadius: 999, background: p.accent, opacity: 0.55 }} />
          <div style={{ position: "absolute", top: 50, right: 50, width: 4, height: 4, borderRadius: 999, background: p.deep, opacity: 0.5 }} />
          <div style={{ position: "absolute", bottom: 36, left: 28, width: 6, height: 6, borderRadius: 999, background: p.accent, opacity: 0.5 }} />
          <div style={{ position: "absolute", bottom: 70, left: 50, width: 3, height: 3, borderRadius: 999, background: p.deep, opacity: 0.45 }} />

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

        {/* RIGHT content */}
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
            <div style={{ fontFamily: SANS, fontSize: 28, fontWeight: 800, color: C.fg, letterSpacing: -0.7, lineHeight: 1.05 }}>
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

          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
            <div style={{ fontFamily: SANS, fontSize: 10, fontWeight: 800, color: C.verymuted, letterSpacing: 2.5 }}>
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

      {/* numbered chip */}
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
const Edges: React.FC<{ opacity: number }> = ({ opacity }) => {
  const frame = useCurrentFrame();
  const branchReveal = interpolate(frame, [165, 230], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const dropToCardsReveal = interpolate(frame, [200, 260], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const row2Reveal = interpolate(frame, [240, 300], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const cnBottomX = W / 2;
  const cnBottomY = CN_Y + CN_H;
  const junctionY = (cnBottomY + CAT_Y) / 2 + 6;

  const trunk = `M ${cnBottomX} ${cnBottomY} L ${cnBottomX} ${junctionY}`;
  const cross = `M ${colCx(0)} ${junctionY} L ${colCx(2)} ${junctionY}`;
  const drops = [0, 1, 2].map((i) => `M ${colCx(i)} ${junctionY} L ${colCx(i)} ${CAT_Y}`);

  const catBottom = CAT_Y + CAT_H;
  const catToCard1 = [0, 1, 2].map((i) => `M ${colCx(i)} ${catBottom} L ${colCx(i)} ${ROW1_Y}`);
  const r1Bottom = ROW1_Y + CARD_H;
  const r1ToR2 = [0, 1, 2].map((i) => `M ${colCx(i)} ${r1Bottom} L ${colCx(i)} ${ROW2_Y}`);

  return (
    <svg
      width={W}
      height={H}
      style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity }}
    >
      <FlowingPath d={trunk} frame={frame} reveal={branchReveal} />
      <FlowingPath d={cross} frame={frame} reveal={branchReveal} />
      {drops.map((d, i) => (
        <FlowingPath key={`drop-${i}`} d={d} frame={frame} reveal={branchReveal} />
      ))}
      <SmallDot cx={cnBottomX} cy={cnBottomY} color={C.accent} opacity={branchReveal} />
      {[0, 1, 2].map((i) => (
        <SmallDot key={`jd-${i}`} cx={colCx(i)} cy={junctionY} color={C.fgSoft} opacity={branchReveal * 0.7} />
      ))}
      {[0, 1, 2].map((i) => (
        <SmallDot key={`cdot-${i}`} cx={colCx(i)} cy={CAT_Y} color={C.fgSoft} opacity={branchReveal * 0.8} />
      ))}
      {catToCard1.map((d, i) => (
        <FlowingPath key={`cc1-${i}`} d={d} frame={frame} reveal={dropToCardsReveal} />
      ))}
      {r1ToR2.map((d, i) => (
        <FlowingPath key={`r12-${i}`} d={d} frame={frame} reveal={row2Reveal} />
      ))}
    </svg>
  );
};

// ============================ hook screen ============================
const HookScreen: React.FC<{ opacity: number }> = ({ opacity }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s1 = spring({ frame: frame - 0, fps, config: { damping: 22, mass: 1.1 } });
  const s2 = spring({ frame: frame - 22, fps, config: { damping: 22, mass: 1.1 } });
  const s3 = spring({ frame: frame - 48, fps, config: { damping: 18, mass: 1.0 } });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity }}>
      <div style={{ textAlign: "center", maxWidth: 1400, padding: 80 }}>
        <div
          style={{
            fontFamily: SANS,
            fontSize: 22,
            fontWeight: 700,
            color: C.muted,
            letterSpacing: 5,
            textTransform: "uppercase",
            opacity: interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            marginBottom: 24,
          }}
        >
          A guy told me he booked
        </div>
        <div
          style={{
            fontFamily: SANS,
            fontSize: 220,
            fontWeight: 900,
            color: C.fg,
            letterSpacing: -8,
            lineHeight: 0.95,
            opacity: s1,
            transform: `translateY(${(1 - s1) * 30}px)`,
          }}
        >
          32 sales calls
        </div>
        <div
          style={{
            fontFamily: SERIF,
            fontStyle: "italic",
            fontSize: 64,
            fontWeight: 400,
            color: C.fgSoft,
            letterSpacing: -1,
            marginTop: 18,
            opacity: s2,
            transform: `translateY(${(1 - s2) * 22}px)`,
          }}
        >
          in one week.
        </div>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 14,
            marginTop: 50,
            padding: "16px 32px",
            borderRadius: 100,
            background: "white",
            border: `1px solid ${C.cardEdge}`,
            boxShadow: `0 1px 2px ${C.shadowSoft}, 0 12px 28px ${C.shadowMed}`,
            fontFamily: SANS,
            fontSize: 24,
            fontWeight: 700,
            color: C.fg,
            letterSpacing: -0.4,
            opacity: s3,
            transform: `scale(${0.9 + s3 * 0.1})`,
          }}
        >
          using <span style={{ color: C.accent }}>just one tool</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ============================ caption (bottom of frame during walk) ============================
const Caption: React.FC<{ focusedIdx: number; opacity: number }> = ({ focusedIdx, opacity }) => {
  if (focusedIdx < 0 || focusedIdx >= CARDS.length) return null;
  const card = CARDS[focusedIdx];
  const p = PALETTES[focusedIdx];
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 70,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity,
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          fontFamily: SANS,
          fontSize: 14,
          fontWeight: 800,
          color: p.deep,
          letterSpacing: 3,
          textTransform: "uppercase",
        }}
      >
        <span
          style={{
            padding: "4px 10px",
            borderRadius: 6,
            background: p.accent,
            color: "white",
            letterSpacing: 0.5,
          }}
        >
          STEP {card.num}
        </span>
        <span>{card.title}</span>
      </div>
      <div
        style={{
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: 44,
          fontWeight: 400,
          color: C.fg,
          letterSpacing: -0.6,
          lineHeight: 1.2,
          marginTop: 16,
          maxWidth: 1100,
          textAlign: "center",
        }}
      >
        {card.longDesc}
      </div>
    </div>
  );
};

// ============================ closing screen ============================
const ClosingScreen: React.FC<{ opacity: number }> = ({ opacity }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s1 = spring({ frame, fps, config: { damping: 22, mass: 1.1 } });
  const s2 = spring({ frame: frame - 26, fps, config: { damping: 22, mass: 1.1 } });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity }}>
      <div style={{ textAlign: "center", padding: 80 }}>
        <div
          style={{
            fontFamily: SANS,
            fontSize: 22,
            fontWeight: 700,
            color: C.muted,
            letterSpacing: 5,
            textTransform: "uppercase",
            opacity: interpolate(frame, [0, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            marginBottom: 32,
          }}
        >
          From
        </div>
        <div
          style={{
            fontFamily: SANS,
            fontSize: 116,
            fontWeight: 900,
            color: C.fg,
            letterSpacing: -4,
            lineHeight: 1.0,
            opacity: s1,
            transform: `translateY(${(1 - s1) * 22}px)`,
          }}
        >
          one website link
        </div>
        <div
          style={{
            fontFamily: SANS,
            fontSize: 50,
            fontWeight: 700,
            color: C.muted,
            marginTop: 28,
            letterSpacing: -0.6,
            opacity: interpolate(frame, [12, 28], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          }}>
          →
        </div>
        <div
          style={{
            fontFamily: SANS,
            fontSize: 116,
            fontWeight: 900,
            color: C.accent,
            letterSpacing: -4,
            lineHeight: 1.0,
            marginTop: 28,
            opacity: s2,
            transform: `translateY(${(1 - s2) * 22}px)`,
          }}
        >
          32 booked calls.
        </div>
        <div
          style={{
            fontFamily: SERIF,
            fontStyle: "italic",
            fontSize: 38,
            fontWeight: 400,
            color: C.fgSoft,
            marginTop: 36,
            letterSpacing: -0.4,
            opacity: interpolate(frame, [38, 56], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          }}
        >
          in seven days.
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ============================ main composition ============================
export const AutoGTM: React.FC = () => {
  const frame = useCurrentFrame();

  // --- timing windows ---
  const HOOK_END = 100;
  const REVEAL_END = 160;
  const EXPAND_END = 280;
  const PER_CARD = 60;
  const WALK_START = EXPAND_END;
  const WALK_END = WALK_START + CARDS.length * PER_CARD; // 280 + 360 = 640
  const FINAL_HOLD_END = WALK_END + 40; // 680
  const CLOSING_START = FINAL_HOLD_END;
  const CLOSING_END = CLOSING_START + 100; // 780

  // --- opacities for top-level scenes ---
  const hookOp = interpolate(frame, [0, 8, HOOK_END - 18, HOOK_END], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const infoOp = interpolate(
    frame,
    [HOOK_END - 10, HOOK_END + 10, CLOSING_START - 5, CLOSING_START + 25],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const closingOp = interpolate(
    frame,
    [CLOSING_START, CLOSING_START + 18, CLOSING_END, CLOSING_END + 20],
    [0, 1, 1, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  // --- per-card timings ---
  const centralIntro = HOOK_END + 10; // 110
  const catIntros = [REVEAL_END + 0, REVEAL_END + 15, REVEAL_END + 30]; // 160, 175, 190
  // cards stagger in fast during expand window
  const cardIntros = [
    REVEAL_END + 30, // 01 (col 0 row 0)
    REVEAL_END + 65, // 02
    REVEAL_END + 45, // 03 (col 1 row 0)
    REVEAL_END + 80, // 04
    REVEAL_END + 60, // 05 (col 2 row 0)
    REVEAL_END + 95, // 06
  ];

  // --- compute focused index and per-card focusness ---
  let focusedIdx = -1;
  let captionOpacity = 0;
  if (frame >= WALK_START && frame < WALK_END) {
    focusedIdx = Math.floor((frame - WALK_START) / PER_CARD);
    if (focusedIdx > CARDS.length - 1) focusedIdx = CARDS.length - 1;
  }
  const cardFocusness = (i: number): number => {
    const start = WALK_START + i * PER_CARD;
    const end = start + PER_CARD;
    return interpolate(
      frame,
      [start - 6, start + 4, end - 6, end + 4],
      [0, 1, 1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
    );
  };
  if (focusedIdx >= 0) {
    const start = WALK_START + focusedIdx * PER_CARD;
    captionOpacity = interpolate(
      frame,
      [start, start + 8, start + PER_CARD - 8, start + PER_CARD],
      [0, 1, 1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
    );
  }

  // when not in walk, baseline card opacity = 1; during walk, dim non-focused to 0.32
  const inWalk = frame >= WALK_START && frame < WALK_END;
  const baseCardOpacity = inWalk ? 0.32 : 1.0;

  return (
    <AbsoluteFill style={{ width: W, height: H, overflow: "hidden" }}>
      <Background />

      {/* Edges and infographic group */}
      <Edges opacity={infoOp} />
      <TopBar opacity={infoOp} />
      <CentralNode intro={centralIntro} opacity={infoOp} />

      {CATEGORIES.map((_, i) => (
        <CategoryLabel
          key={`cat-${i}`}
          catIdx={i}
          intro={catIntros[i]}
          opacity={infoOp}
        />
      ))}

      {CARDS.map((_, i) => (
        <AgentCard
          key={`card-${i}`}
          idx={i}
          intro={cardIntros[i]}
          focusness={cardFocusness(i)}
          baseOpacity={baseCardOpacity * infoOp}
        />
      ))}

      <Caption focusedIdx={focusedIdx} opacity={captionOpacity * infoOp} />

      {/* Hook overlay */}
      {hookOp > 0 && <HookScreen opacity={hookOp} />}

      {/* Closing overlay */}
      {closingOp > 0 && <ClosingScreen opacity={closingOp} />}
    </AbsoluteFill>
  );
};
