from manim import *


class Hello(Scene):
    def construct(self):
        title = Text("Manim engine test", font_size=48)
        sub = Text("vizz / manim-test", font_size=22, color=GRAY).next_to(title, DOWN, buff=0.4)

        self.play(Write(title), run_time=1.2)
        self.play(FadeIn(sub, shift=UP * 0.2))
        self.wait(0.3)

        circle = Circle(radius=1.2, color=BLUE).shift(DOWN * 1.5)
        square = Square(side_length=2.0, color=YELLOW).shift(DOWN * 1.5)

        self.play(title.animate.scale(0.6).to_edge(UP), FadeOut(sub))
        self.play(Create(circle))
        self.play(Transform(circle, square), run_time=1.0)
        self.play(Rotate(circle, angle=PI / 2), run_time=0.8)
        self.wait(0.4)
