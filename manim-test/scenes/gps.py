from manim import *
import numpy as np


class GPS(Scene):
    """
    Real-life use case: how GPS pinpoints your location.
    Three satellite signals → three rings → exactly one point of intersection.

    Geometry tuned to fit comfortably inside the 16:9 frame.
    Final reveal happens on a clean stage (satellites faded out).
    """

    def construct(self):
        # --- Title sequence ---
        title = Text("How GPS Finds You", font_size=56, weight=BOLD)
        sub = Text(
            "three signals. one location.",
            font_size=24,
            color=GRAY,
        ).next_to(title, DOWN, buff=0.35)
        self.play(Write(title), run_time=1.0)
        self.play(FadeIn(sub, shift=UP * 0.2))
        self.wait(0.7)
        self.play(FadeOut(title), FadeOut(sub))

        # --- "You" point at origin ---
        user = Dot(ORIGIN, color=WHITE, radius=0.13)
        user_label = Text("you", font_size=18, color=GREY_B).next_to(
            user, DOWN, buff=0.22
        )
        self.play(GrowFromCenter(user), FadeIn(user_label))
        self.wait(0.4)

        # --- 3 satellites — radii chosen so all rings pass through ORIGIN
        # and stay inside the visible frame (~x∈[-7,7], y∈[-4,4]) ---
        sats_data = [
            {
                "pos": np.array([-2.0, 1.0, 0]),
                "dist": float(np.sqrt(5)),  # ≈ 2.236
                "color": BLUE_B,
                "name": "satellite 1",
            },
            {
                "pos": np.array([2.0, 1.0, 0]),
                "dist": float(np.sqrt(5)),
                "color": GREEN_B,
                "name": "satellite 2",
            },
            {
                "pos": np.array([0, -1.8, 0]),
                "dist": 1.8,
                "color": ORANGE,
                "name": "satellite 3",
            },
        ]

        captions = [
            "could be anywhere on this ring",
            "now narrowed to two spots",
            "three rings  →  exactly one point",
        ]

        sat_chrome = VGroup()  # collected so we can fade everything together later
        caption_obj = None

        for i, s in enumerate(sats_data):
            sat = (
                Triangle(
                    color=s["color"],
                    fill_color=s["color"],
                    fill_opacity=1,
                )
                .scale(0.14)
                .move_to(s["pos"])
            )
            # always-up labels keep them inside their rings, never near the bottom outro
            sat_label = Text(
                s["name"], font_size=14, color=s["color"]
            ).next_to(sat, UP, buff=0.12)
            circle = Circle(
                radius=s["dist"],
                color=s["color"],
                stroke_width=2.5,
            ).move_to(s["pos"])

            sat_chrome.add(sat, sat_label, circle)

            self.play(GrowFromCenter(sat), FadeIn(sat_label), run_time=0.5)
            self.play(Create(circle), run_time=1.3)

            new_cap = Text(
                captions[i], font_size=22, color=s["color"]
            ).to_edge(DOWN, buff=0.5)
            if caption_obj is None:
                caption_obj = new_cap
                self.play(FadeIn(caption_obj))
            else:
                self.play(Transform(caption_obj, new_cap))
            self.wait(0.8)

        # --- Highlight the intersection ---
        pulse = Circle(radius=0.32, color=YELLOW, stroke_width=4).move_to(ORIGIN)
        self.play(
            Flash(user, color=YELLOW, flash_radius=0.5, line_length=0.3),
            user.animate.set_color(YELLOW).scale(1.4),
            Create(pulse),
            run_time=0.6,
        )
        self.wait(0.4)

        # --- Clear the stage for the final reveal ---
        self.play(
            FadeOut(caption_obj),
            FadeOut(sat_chrome),
            FadeOut(user_label),
            run_time=0.8,
        )

        # --- Final lines on a clean stage ---
        final = Text(
            "found you.", font_size=46, color=YELLOW, weight=BOLD
        ).next_to(user, UP, buff=0.55)
        outro = Text(
            "every map app — 30 times a second.",
            font_size=22,
            color=GRAY,
        ).to_edge(DOWN, buff=0.9)
        self.play(Write(final))
        self.play(FadeIn(outro, shift=UP * 0.15))
        self.wait(1.5)
