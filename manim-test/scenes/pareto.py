from manim import *


class Pareto(Scene):
    """
    Real-life use case: the 80/20 rule (Pareto principle).
    Most of your results come from a small fraction of your tasks.
    """

    def construct(self):
        # --- Title sequence ---
        title = Text("The 80/20 Rule", font_size=58, weight=BOLD)
        sub = Text(
            "what actually moves the needle",
            font_size=24,
            color=GRAY,
        ).next_to(title, DOWN, buff=0.35)
        self.play(Write(title), run_time=1.0)
        self.play(FadeIn(sub, shift=UP * 0.2))
        self.wait(0.7)
        self.play(FadeOut(title), FadeOut(sub))

        # --- 10 task bars: heights sum to ~100, top 2 are 80% ---
        values = [40, 40, 3, 3, 3, 3, 3, 3, 1, 1]
        n = len(values)
        bar_w = 0.7
        gap = 0.25
        total_w = n * bar_w + (n - 1) * gap
        start_x = -total_w / 2 + bar_w / 2
        baseline_y = -2.4

        bars = VGroup()
        for i, v in enumerate(values):
            h = v / 10  # 40 → 4 units tall
            bar = Rectangle(
                width=bar_w,
                height=h,
                fill_color=BLUE_D,
                fill_opacity=0.9,
                stroke_color=BLUE_E,
                stroke_width=1,
            )
            bar.move_to([start_x + i * (bar_w + gap), baseline_y + h / 2, 0])
            bars.add(bar)

        labels = VGroup()
        for i in range(n):
            label = Text(str(i + 1), font_size=18, color=GREY_B)
            label.next_to(bars[i], DOWN, buff=0.18)
            labels.add(label)

        baseline = Line(
            [start_x - bar_w / 2 - 0.1, baseline_y, 0],
            [start_x + total_w - bar_w / 2 + 0.1, baseline_y, 0],
            color=GREY_C,
            stroke_width=2,
        )

        self.play(Create(baseline), run_time=0.4)
        self.play(
            LaggedStart(
                *[GrowFromEdge(b, DOWN) for b in bars], lag_ratio=0.07
            ),
            run_time=1.6,
        )
        self.play(FadeIn(labels), run_time=0.5)

        # Caption #1
        caption = Text(
            "10 tasks on your list", font_size=30, color=WHITE
        ).to_edge(UP, buff=0.8)
        self.play(Write(caption))
        self.wait(0.8)

        # --- Highlight top 2 bars ---
        caption2 = Text(
            "but only 2 actually move the needle",
            font_size=30,
            color=WHITE,
        ).to_edge(UP, buff=0.8)
        self.play(Transform(caption, caption2))

        top = [0, 1]
        rest = [i for i in range(n) if i not in top]

        self.play(
            *[bars[i].animate.set_fill(ORANGE, opacity=1) for i in top],
            *[bars[i].animate.set_fill(opacity=0.2) for i in rest],
            *[labels[i].animate.set_opacity(0.25) for i in rest],
            run_time=1.0,
        )
        self.wait(0.7)

        # --- Big readout ---
        self.play(FadeOut(caption))
        result = Text(
            "20% effort  →  80% results",
            font_size=44,
            color=ORANGE,
            weight=BOLD,
        ).to_edge(UP, buff=0.8)
        self.play(Write(result))
        self.wait(0.9)

        # --- Outro ---
        outro = Text(
            "find your top 20%.", font_size=36, color=WHITE
        ).to_edge(DOWN, buff=0.5)
        self.play(FadeIn(outro, shift=UP * 0.2))
        self.wait(1.4)
