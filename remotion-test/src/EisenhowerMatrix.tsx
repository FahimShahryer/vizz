import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const C = {
  bg: "#0e0e10",
  fg: "#ebe6dc",
  muted: "#5a5a62",
  dim: "#2a2a2e",
  do: "#e07a5f",       // warm coral
  decide: "#7a9b76",   // sage
  delegate: "#c9a96e", // gold
  del: "#7d7d83",      // muted grey
};

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS =
  "Inter, 'Helvetica Neue', system-ui, -apple-system, 'Segoe UI', sans-serif";

const FW = 1920;
const FH = 1080;
const MW = 1080;
const MH = 620;
const CX = FW / 2;
const CY = FH / 2 + 40;
const ML = CX - MW / 2;
const MT = CY - MH / 2;
const MR = CX + MW / 2;
const MB = CY + MH / 2;

type QuadKey = "do" | "decide" | "delegate" | "del";

const QUADS: Record<
  QuadKey,
  { cx: number; cy: number; color: string; label: string }
> = {
  do: { cx: CX - MW / 4, cy: CY - MH / 4, color: C.do, label: "do" },
  decide: {
    cx: CX + MW / 4,
    cy: CY - MH / 4,
    color: C.decide,
    label: "decide",
  },
  delegate: {
    cx: CX - MW / 4,
    cy: CY + MH / 4,
    color: C.delegate,
    label: "delegate",
  },
  del: { cx: CX + MW / 4, cy: CY + MH / 4, color: C.del, label: "delete" },
};

type Task = { text: string; quad: QuadKey; slot: number; intro: number };

const TASKS: Task[] = [
  { text: "Server is down",     quad: "do",       slot: 0, intro: 50 },
  { text: "Plan Q3 strategy",   quad: "decide",   slot: 0, intro: 70 },
  { text: "Random sales call",  quad: "delegate", slot: 0, intro: 90 },
  { text: "Doomscrolling X",    quad: "del",      slot: 0, intro: 110 },
  { text: "Workout schedule",   quad: "decide",   slot: 1, intro: 130 },
  { text: "Boss needs update",  quad: "do",       slot: 1, intro: 150 },
];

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
          fontSize: 132,
          fontWeight: 400,
          color: C.fg,
          letterSpacing: -1.5,
          opacity: s,
          transform: `translateY(${(1 - s) * 24}px)`,
        }}
      >
        the eisenhower matrix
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
        what to actually do with your time
      </div>
    </div>
  );
};

const TaskCard: React.FC<{ task: Task }> = ({ task }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - task.intro;
  const s = spring({
    frame: local,
    fps,
    config: { damping: 17, mass: 0.95 },
  });
  const opacity = interpolate(local, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const quad = QUADS[task.quad];
  const yOff = (task.slot - 0.5) * 76;
  // shift target down a touch so quadrant label has clear space at top of cell
  const targetX = quad.cx - 140;
  const targetY = quad.cy + yOff + 12;
  const startX = -360;
  const startY = targetY;

  const x = startX + (targetX - startX) * s;
  const y = startY + (targetY - startY) * s;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: 280,
        height: 56,
        background: `${quad.color}1c`,
        border: `1.2px solid ${quad.color}`,
        borderRadius: 32,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: SANS,
        fontSize: 18,
        color: C.fg,
        fontWeight: 500,
        letterSpacing: 0.2,
        opacity,
      }}
    >
      {task.text}
    </div>
  );
};

const MatrixStage: React.FC = () => {
  const frame = useCurrentFrame();
  const lineProg = interpolate(frame, [0, 25], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rectOp = interpolate(frame, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const axisOp = interpolate(frame, [20, 40], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const quadOp = interpolate(frame, [30, 50], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <svg
        style={{ position: "absolute", left: 0, top: 0 }}
        width={FW}
        height={FH}
      >
        <rect
          x={ML}
          y={MT}
          width={MW}
          height={MH}
          stroke={C.dim}
          strokeWidth={1.2}
          fill="none"
          opacity={rectOp}
        />
        <line
          x1={ML}
          y1={CY}
          x2={ML + MW * lineProg}
          y2={CY}
          stroke={C.muted}
          strokeWidth={1.4}
        />
        <line
          x1={CX}
          y1={MT}
          x2={CX}
          y2={MT + MH * lineProg}
          stroke={C.muted}
          strokeWidth={1.4}
        />
      </svg>

      {/* X-axis labels (above matrix) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: MT - 56,
          width: FW,
          display: "flex",
          justifyContent: "center",
          fontFamily: SANS,
          fontSize: 16,
          fontWeight: 500,
          color: C.muted,
          letterSpacing: 5,
          textTransform: "uppercase",
          opacity: axisOp,
        }}
      >
        <span style={{ width: MW / 2, textAlign: "center" }}>urgent</span>
        <span style={{ width: MW / 2, textAlign: "center" }}>not urgent</span>
      </div>

      {/* Y-axis labels (left of matrix) */}
      <div
        style={{
          position: "absolute",
          left: ML - 240,
          top: MT,
          width: 220,
          height: MH,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-around",
          fontFamily: SANS,
          fontSize: 16,
          fontWeight: 500,
          color: C.muted,
          letterSpacing: 5,
          textTransform: "uppercase",
          textAlign: "right",
          opacity: axisOp,
        }}
      >
        <div>important</div>
        <div>not important</div>
      </div>

      {/* Quadrant labels (italic serif, corner of each cell) */}
      {(Object.keys(QUADS) as QuadKey[]).map((key) => {
        const q = QUADS[key];
        const isLeft = q.cx < CX;
        const isTop = q.cy < CY;
        const cornerY = isTop ? MT + 18 : CY + 18;
        return (
          <div
            key={key}
            style={{
              position: "absolute",
              left: isLeft ? ML + 36 : undefined,
              right: isLeft ? undefined : FW - MR + 36,
              top: cornerY,
              fontFamily: SERIF,
              fontStyle: "italic",
              fontSize: 58,
              fontWeight: 400,
              color: q.color,
              opacity: quadOp,
              letterSpacing: -1,
            }}
          >
            {q.label}
          </div>
        );
      })}

      {/* Task cards */}
      {TASKS.map((t, i) => (
        <TaskCard key={i} task={t} />
      ))}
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
          fontSize: 108,
          fontWeight: 400,
          color: C.fg,
          letterSpacing: -1.2,
          opacity: s,
          transform: `translateY(${(1 - s) * 18}px)`,
        }}
      >
        stop <span style={{ color: C.del }}>reacting.</span>
      </div>
      <div
        style={{
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: 108,
          fontWeight: 400,
          color: C.fg,
          letterSpacing: -1.2,
          marginTop: 8,
          opacity: sub,
        }}
      >
        start <span style={{ color: C.do }}>choosing.</span>
      </div>
    </div>
  );
};

export const EisenhowerMatrix: React.FC = () => {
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
      <Sequence from={90} durationInFrames={240}>
        <MatrixStage />
      </Sequence>
      <Sequence from={330} durationInFrames={90}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center" }}
        >
          <OutroStage />
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
};
