"""Perspective and etched surfaces for the technical journal illustration series."""

from pathlib import Path
from functools import lru_cache
from math import sin, cos, pi, hypot
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageColor

DEST = Path(__file__).resolve().parents[2] / "assets" / "journal" / "covers"


@lru_cache(maxsize=12)
def mono_font(size):
    fonts = (
        "/System/Library/Fonts/Supplemental/Courier New.ttf",
        "DejaVuSansMono.ttf",
        "LiberationMono-Regular.ttf",
        "NotoSansMono-Regular.ttf",
    )
    for name in fonts:
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default(size=size)


SWATCH = {
    "brass": "#a39569",
    "iron": "#626963",
    "steel": "#8d9184",
    "copper": "#ad7857",
    "graphite": "#515955",
    "sage": "#8a9982",
    "ivory": "#c2bba4",
}


def rgb(c):
    if isinstance(c, str):
        return ImageColor.getrgb(SWATCH.get(c, c))
    return tuple(c)


def tint(c, k):
    return tuple(max(0, min(255, round((v - 12) * k + 12))) for v in rgb(c))


def rounded(x, y, w, d, r):
    r = max(0, min(r, w / 2, d / 2))
    return [
        (cx + r * cos(a + i * pi / 12), cy + r * sin(a + i * pi / 12))
        for cx, cy, a in [
            (x + w / 2 - r, y - d / 2 + r, -pi / 2),
            (x + w / 2 - r, y + d / 2 - r, 0),
            (x - w / 2 + r, y + d / 2 - r, pi / 2),
            (x - w / 2 + r, y - d / 2 + r, pi),
        ]
        for i in range(7)
    ]


class Plate:
    width = 1120
    height = 548
    S = 2

    def __init__(self, seed=1):
        self.rng = np.random.default_rng(seed)
        W, H = self.width, self.height
        yy, xx = np.mgrid[:H, :W]
        warm = np.exp(-(((xx - 510) / 370) ** 2 + ((yy - 227) / 230) ** 2))
        cool = np.exp(-(((xx - 830) / 260) ** 2 + ((yy - 85) / 195) ** 2))
        grain = self.rng.normal(0, 1.12, (H, W))
        base = np.dstack(
            [
                k + warm * lift + cool * blu + grain
                for k, lift, blu in [(12, 31, 5), (17, 23, 8), (18, 16, 9)]
            ]
        )
        self.im = Image.fromarray(np.uint8(np.clip(base, 0, 255))).resize(
            (W * self.S, H * self.S), Image.Resampling.BICUBIC
        )
        self.d = ImageDraw.Draw(self.im)
        self.font = mono_font(20)
        for x in [43, W - 43]:
            for y in [35, H - 35]:
                self.stroke([(x - 4, y), (x + 4, y)], "#424943", 0.6)
                self.stroke([(x, y - 4), (x, y + 4)], "#424943", 0.6)

    def proj(self, x, y, z=0):
        return (560 + 1.52 * x - 0.92 * y, 339 + 0.38 * x + 0.62 * y - 1.08 * z)

    def coords(self, points):
        return [(round(x * self.S), round(y * self.S)) for x, y in points]

    def stroke(self, points, color="#aa9570", width=1):
        P = self.coords(points)
        if len(P) > 1:
            self.d.line(
                P, fill=rgb(color), width=max(1, round(width * self.S)), joint="curve"
            )

    def poly2(self, points, color, edge=None, width=1):
        P = list(points)
        self.d.polygon(self.coords(P), fill=rgb(color))
        if edge:
            self.stroke(P + [P[0]], edge, width)

    def line(self, points, color="#aa9570", width=1):
        self.stroke([self.proj(*v) for v in points], color, width)

    def face(self, points, color, edge=None, width=1):
        self.poly2([self.proj(*v) for v in points], color, edge, width)

    def slab(self, x, y, w, d, z, h, top="brass", radius=4):
        p = rounded(x, y, w, d, radius)
        a, b = z, z + h
        for (u, v), (s, t) in zip(p, p[1:] + p[:1]):
            dx, dy = s - u, t - v
            normal = (0.82 * dx + 0.5 * dy) / (hypot(dx, dy) or 1)
            self.face(
                [(u, v, a), (s, t, a), (s, t, b), (u, v, b)],
                tint(top, 0.42 + 0.15 * normal),
            )
        self.face([(u, v, b) for u, v in p], tint(top, 0.77), tint(top, 1.18), 0.85)
        if h >= 4 and min(w, d) > 15:
            lip = rounded(x, y, w - 3, d - 3, max(0, radius - 1))
            self.line([(u, v, b) for u, v in lip + [lip[0]]], tint(top, 0.55), 0.55)

    def disc(self, x, y, z, r, h=4, material="brass", hole=0):
        n = max(36, int(r * 1.5))
        angles = np.linspace(0, 2 * pi, n + 1)

        def ring(rad, e):
            return [self.proj(x + rad * cos(t), y + rad * sin(t), e) for t in angles]

        lower, upper = ring(r, z), ring(r, z + h)
        for i in range(n):
            self.poly2(
                [lower[i], lower[i + 1], upper[i + 1], upper[i]],
                tint(material, 0.48 + 0.16 * cos(angles[i] - 0.8)),
            )
        self.poly2(upper, tint(material, 0.85), tint(material, 1.2), 0.9)
        # Radial sectors softly model the directional reflection on the turned face.
        for i in range(n):
            hi = (
                0.64
                + 0.35 * max(0, cos(angles[i] + 2)) ** 7
                + 0.22 * max(0, cos(angles[i] - 0.95)) ** 8
            )
            start = self.proj(
                x + hole * cos(angles[i]), y + hole * sin(angles[i]), z + h
            )
            end = self.proj(
                x + hole * cos(angles[i + 1]), y + hole * sin(angles[i + 1]), z + h
            )
            self.poly2([start, upper[i], upper[i + 1], end], tint(material, hi))
        for rad, k in [(r, 0.99), (r * 0.97, 0.73), (r * 0.91, 0.69)]:
            if rad > hole:
                self.stroke(ring(rad, z + h), tint(material, k), 0.6)
        if hole > 0:
            self.poly2(ring(hole, z + h), "#272b29", tint(material, 1.05), 0.85)

    def pin(self, x, y, z, r=3):
        t = np.linspace(0, 2 * pi, 19)
        self.poly2(
            [self.proj(x + r * cos(a), y + r * sin(a), z) for a in t],
            "#65685b",
            "#aaa286",
            0.6,
        )
        self.line(
            [(x - 0.7 * r, y - 0.24 * r, z), (x + 0.7 * r, y + 0.24 * r, z)],
            "#363c38",
            0.85,
        )

    def label(self, text, target_world, position):
        a, b = position
        px, py = self.proj(*target_world)
        side = 1 if a < 560 else -1
        tw = self.font.getlength(text) / self.S
        start = a if side == 1 else a - tw
        edge = a + tw + 5 if side == 1 else a - tw - 5
        self.stroke([(px, py), (edge + 13 * side, b), (edge, b)], "#737567", 0.65)
        self.d.ellipse(
            self.coords([(px - 1.4, py - 1.4), (px + 1.4, py + 1.4)]), fill="#b69e72"
        )
        self.d.text(
            (start * self.S, (b - 6.0) * self.S), text, font=self.font, fill="#a0a08e"
        )

    def save(self, id):
        DEST.mkdir(parents=True, exist_ok=True)
        path = DEST / (str(id) + ".webp")
        self.im.resize((self.width, self.height), Image.Resampling.LANCZOS).save(
            path, quality=89, method=6
        )
        return path
