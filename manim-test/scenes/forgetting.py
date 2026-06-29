from manim import *
import numpy as np


class Forgetting(Scene):
    """
    Real-life use case: the Ebbinghaus forgetting curve and why spaced repetition works.
    Without review, ~95% of what you learn is gone in 10 days.
    With 3 well-timed reviews, ~80% is retained.
    """

    def construct(self):
        # --- Title sequence ---
        title = Text("Why You Forget", font_size=58, weight=BOLD)
        sub = Text(
            "the forgetting curve (and how to beat it)",
            font_size=24,
            color=GRAY,
        ).next_to(title, DOWN, buff=0.35)
        self.play(Write(title), run_time=1.0)
        self.play(FadeIn(sub, shift=UP * 0.2))
        self.wait(0.7)
        self.play(FadeOut(title), FadeOut(sub))

        # --- Axes ---
        ax = Axes(
            x_range=[0, 10, 1],
            y_range=[0, 110, 25],
            x_length=10,
            y_length=4.4,
            axis_config={
                "include_tip": False,
                "stroke_color": GREY_B,
                "stroke_width": 2,
            },
        ).shift(DOWN * 0.5)
        x_lab = Text("days", font_size=20, color=GREY_B).next_to(
            ax.x_axis, RIGHT, buff=0.2
        )
        y_lab = Text("memory %", font_size=20, color=GREY_B).next_to(
            ax.y_axis, UP, buff=0.2
        )

        self.play(Create(ax), FadeIn(x_lab), FadeIn(y_lab), run_time=0.8)

        # --- Phase 1: without review ---
        caption = Text(
            "no review:", font_size=26, color=RED_B
        ).to_edge(UP, buff=0.5)
        self.play(FadeIn(caption))

        def memory_without(t: float) -> float:
            return float(100 * np.exp(-0.4 * t))

        curve_red = ax.plot(
            memory_without, color=RED, x_range=[0, 10], stroke_width=5
        )
        self.play(Create(curve_red), run_time=1.8)

        red_pt = ax.c2p(10, memory_without(10))
        red_dot = Dot(red_pt, color=RED, radius=0.1)
        red_lab = Text("5%", font_size=28, color=RED, weight=BOLD).next_to(
            red_dot, RIGHT, buff=0.2
        )
        self.play(GrowFromCenter(red_dot), Write(red_lab))
        self.wait(0.8)

        # --- Phase 2: with spaced repetition ---
        caption2 = Text(
            "with spaced repetition:", font_size=26, color=BLUE_B
        ).to_edge(UP, buff=0.5)
        self.play(Transform(caption, caption2))

        def memory_with(t: float) -> float:
            # piecewise decay; each segment resets to 100 at the start (review)
            if t < 1:
                return float(100 * np.exp(-0.5 * t))
            elif t < 3:
                return float(100 * np.exp(-0.3 * (t - 1)))
            elif t < 7:
                return float(100 * np.exp(-0.15 * (t - 3)))
            else:
                return float(100 * np.exp(-0.08 * (t - 7)))

        # Ranges stop just before the review point so the decay tail is visible
        seg_ranges = [(0, 0.999), (1, 2.999), (3, 6.999), (7, 10)]
        segments = [
            ax.plot(memory_with, x_range=list(r), color=BLUE, stroke_width=5)
            for r in seg_ranges
        ]

        review_pts = [1, 3, 7]
        jump_objs = []
        for rp in review_pts:
            y_low = memory_with(rp - 0.001)
            line = Line(
                ax.c2p(rp, y_low),
                ax.c2p(rp, 100),
                color=YELLOW,
                stroke_width=4,
            )
            tag = Text("review", font_size=14, color=YELLOW).next_to(
                ax.c2p(rp, 100), UP, buff=0.08
            )
            jump_objs.append((line, tag))

        # Animate: segment, then review jump, repeat
        self.play(Create(segments[0]), run_time=0.6)
        self.play(
            Create(jump_objs[0][0]),
            FadeIn(jump_objs[0][1]),
            run_time=0.35,
        )
        self.play(Create(segments[1]), run_time=0.7)
        self.play(
            Create(jump_objs[1][0]),
            FadeIn(jump_objs[1][1]),
            run_time=0.35,
        )
        self.play(Create(segments[2]), run_time=0.9)
        self.play(
            Create(jump_objs[2][0]),
            FadeIn(jump_objs[2][1]),
            run_time=0.35,
        )
        self.play(Create(segments[3]), run_time=0.8)

        blue_pt = ax.c2p(10, memory_with(10))
        blue_dot = Dot(blue_pt, color=BLUE, radius=0.1)
        blue_lab = Text("80%", font_size=28, color=BLUE, weight=BOLD).next_to(
            blue_dot, RIGHT, buff=0.2
        )
        self.play(GrowFromCenter(blue_dot), Write(blue_lab))
        self.wait(0.8)

        # --- Outro ---
        outro = Text(
            "review = remember.",
            font_size=38,
            color=WHITE,
            weight=BOLD,
        ).to_edge(DOWN, buff=0.5)
        self.play(FadeIn(outro, shift=UP * 0.15))
        self.wait(1.4)
