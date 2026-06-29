from manim import *
import numpy as np


class GradientDescent(Scene):
    """
    Real-life use case: how AI / machine learning finds the best answer.
    A ball rolls down a loss curve toward its minimum — the core idea behind
    every neural network training loop.
    """

    def construct(self):
        # --- Title sequence ---
        title = Text("Gradient Descent", font_size=52, weight=BOLD)
        sub = Text("how AI finds its way", font_size=24, color=GRAY).next_to(
            title, DOWN, buff=0.35
        )
        self.play(Write(title), run_time=1.1)
        self.play(FadeIn(sub, shift=UP * 0.2))
        self.wait(0.7)
        self.play(FadeOut(title), FadeOut(sub))

        # --- Loss curve ---
        ax = Axes(
            x_range=[0, 10, 2],
            y_range=[0, 55, 10],
            x_length=10,
            y_length=4.8,
            axis_config={
                "include_tip": False,
                "stroke_color": GREY_B,
                "stroke_width": 2,
            },
        ).shift(DOWN * 0.4)

        x_lab = Text("guess", font_size=22, color=GREY_B).next_to(
            ax.x_axis, RIGHT, buff=0.2
        )
        y_lab = Text("error", font_size=22, color=GREY_B).next_to(
            ax.y_axis, UP, buff=0.2
        )

        def loss(x: float) -> float:
            return 2 * (x - 5) ** 2 + 2

        curve = ax.plot(loss, color=BLUE, x_range=[0.4, 9.6], stroke_width=5)
        curve_label = Text("loss landscape", font_size=22, color=BLUE_B).move_to(
            ax.c2p(2.2, 38)
        )

        self.play(Create(ax), FadeIn(x_lab), FadeIn(y_lab), run_time=0.9)
        self.play(Create(curve), run_time=1.0)
        self.play(FadeIn(curve_label, shift=DOWN * 0.1))
        self.wait(0.4)

        # --- Ball ---
        t = ValueTracker(0.6)

        dot = Dot(
            ax.c2p(t.get_value(), loss(t.get_value())),
            color=YELLOW,
            radius=0.16,
        )
        dot.add_updater(
            lambda d: d.move_to(ax.c2p(t.get_value(), loss(t.get_value())))
        )

        trail = TracedPath(
            dot.get_center,
            stroke_color=YELLOW,
            stroke_opacity=[0, 0.65],
            stroke_width=4,
        )

        ball_label = Text("our guess", font_size=20, color=YELLOW).next_to(
            dot, UP, buff=0.2
        )
        ball_label.add_updater(lambda m: m.next_to(dot, UP, buff=0.2))

        self.play(GrowFromCenter(dot), FadeIn(ball_label))
        self.add(trail)
        self.wait(0.5)

        # Drop the helper label before the descent
        self.play(FadeOut(ball_label))
        ball_label.clear_updaters()

        # --- Gradient descent steps ---
        x = 0.6
        lr = 0.10  # learning rate
        # 11 steps converges nicely to x=5
        for _ in range(11):
            grad = 4 * (x - 5)  # d/dx of 2(x-5)^2+2
            x = x - lr * grad
            self.play(t.animate.set_value(x), run_time=0.32, rate_func=smooth)

        dot.clear_updaters()

        # --- "Found it" callout ---
        min_label = Text("found it", font_size=28, color=GREEN_B, weight=BOLD).next_to(
            dot, UP, buff=0.4
        )
        check_circle = Circle(radius=0.28, color=GREEN_B, stroke_width=4).move_to(
            dot.get_center()
        )
        self.play(Write(min_label), Create(check_circle))
        self.wait(0.5)

        # --- Outro ---
        outro = Text(
            "every neural network learns this way.",
            font_size=30,
            color=WHITE,
        ).to_edge(UP, buff=0.6)
        self.play(FadeIn(outro, shift=DOWN * 0.2))
        self.wait(1.4)
