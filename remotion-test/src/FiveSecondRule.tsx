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
  accent: "#e07a5f", // coral
  gold: "#c9a96e",
};

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS =
  "Inter, 'Helvetica Neue', system-ui, -apple-system, 'Segoe UI', sans-serif";

const TitleStage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 22, mass: 1.1 } });
  const sub = interpolate(frame, [22, 44], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ textAlign: "center", padding: 60 }}>
      <div
        style={{
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: 156,
          fontWeight: 400,
          color: C.fg,
          letterSpacing: -2,
          opacity: s,
          transform: `translateY(${(1 - s) * 28}px)`,
          lineHeight: 1.05,
        }}
      >
        the 5-second
        <br />
        rule
      </div>
      <div
        style={{
          fontFamily: SANS,
          fontSize: 22,
          fontWeight: 500,
          color: C.muted,
          marginTop: 40,
          letterSpacing: 5,
          textTransform: "uppercase",
          opacity: sub,
        }}
      >
        for when you don't feel like it
      </div>
    </div>
  );
};

const HesitationStage: React.FC = () => {
  const frame = useCurrentFrame();

  const questions = [
    { text: "should i go to the gym?", intro: 0 },
    { text: "should i send the message?", intro: 20 },
    { text: "should i get out of bed?", intro: 40 },
  ];

  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 56,
        padding: 80,
      }}
    >
      {questions.map((q, i) => {
        const local = frame - q.intro;
        const opacity = interpolate(local, [0, 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const y = interpolate(local, [0, 18], [22, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        return (
          <div
            key={i}
            style={{
              fontFamily: SERIF,
              fontStyle: "italic",
              fontSize: 60,
              fontWeight: 400,
              color: C.fg,
              letterSpacing: -1,
              opacity,
              transform: `translateY(${y}px)`,
              textAlign: "center",
              lineHeight: 1.2,
            }}
          >
            “{q.text}”
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const TrickStage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const labelOp = interpolate(frame, [0, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const s = spring({
    frame: frame - 10,
    fps,
    config: { damping: 22, mass: 1.1 },
  });
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 50,
        padding: 80,
      }}
    >
      <div
        style={{
          fontFamily: SANS,
          fontSize: 22,
          fontWeight: 500,
          color: C.muted,
          letterSpacing: 5,
          textTransform: "uppercase",
          opacity: labelOp,
        }}
      >
        the trick:
      </div>
      <div
        style={{
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: 112,
          fontWeight: 400,
          color: C.fg,
          letterSpacing: -1.8,
          textAlign: "center",
          opacity: s,
          transform: `scale(${0.85 + s * 0.15})`,
          lineHeight: 1.1,
        }}
      >
        count down.
        <br />
        <span style={{ color: C.accent }}>out loud.</span>
      </div>
    </AbsoluteFill>
  );
};

const CountdownStage: React.FC = () => {
  const frame = useCurrentFrame();
  const digits = [5, 4, 3, 2, 1];
  const perDigit = 15;
  const goStart = digits.length * perDigit; // 75

  if (frame < goStart) {
    const idx = Math.min(digits.length - 1, Math.floor(frame / perDigit));
    const local = frame - idx * perDigit;
    const opacity = interpolate(local, [0, 3, 11, 15], [0, 1, 1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const scale = interpolate(
      local,
      [0, 4, 11, 15],
      [0.55, 1.12, 1.0, 0.94],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
    );
    return (
      <AbsoluteFill
        style={{ alignItems: "center", justifyContent: "center" }}
      >
        <div
          style={{
            fontFamily: SERIF,
            fontSize: 560,
            fontWeight: 400,
            color: C.fg,
            letterSpacing: -12,
            fontVariantNumeric: "tabular-nums",
            opacity,
            transform: `scale(${scale})`,
            lineHeight: 1,
          }}
        >
          {digits[idx]}
        </div>
      </AbsoluteFill>
    );
  }

  // "go." reveal
  const goLocal = frame - goStart;
  const goScale = interpolate(goLocal, [0, 8, 16], [0.45, 1.18, 1.02], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const goOpacity = interpolate(goLocal, [0, 4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: 360,
          fontWeight: 400,
          color: C.accent,
          letterSpacing: -10,
          opacity: goOpacity,
          transform: `scale(${goScale})`,
          lineHeight: 1,
        }}
      >
        go.
      </div>
    </AbsoluteFill>
  );
};

const OutroStage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 22, mass: 1.1 } });
  return (
    <div style={{ textAlign: "center", padding: 80 }}>
      <div
        style={{
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: 84,
          fontWeight: 400,
          color: C.fg,
          letterSpacing: -1.2,
          opacity: s,
          transform: `translateY(${(1 - s) * 22}px)`,
          lineHeight: 1.18,
        }}
      >
        your brain can't argue
        <br />
        with <span style={{ color: C.accent }}>motion.</span>
      </div>
    </div>
  );
};

export const FiveSecondRule: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: C.bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Sequence from={0} durationInFrames={80}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center" }}
        >
          <TitleStage />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={80} durationInFrames={90}>
        <HesitationStage />
      </Sequence>
      <Sequence from={170} durationInFrames={70}>
        <TrickStage />
      </Sequence>
      <Sequence from={240} durationInFrames={105}>
        <CountdownStage />
      </Sequence>
      <Sequence from={345} durationInFrames={75}>
        <AbsoluteFill
          style={{ alignItems: "center", justifyContent: "center" }}
        >
          <OutroStage />
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
};
