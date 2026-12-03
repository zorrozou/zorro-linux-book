"""Original mechanical plates for the Linux kernel and IPC series."""

from math import pi, sin, cos, sqrt
import numpy as np
from plate import Plate

gold = "#b9a17b"
light = "#d1c2a0"
dim = "#6b6b56"
dark = "#303832"
copper = "#ad7958"
sage = "#8c9a82"
METALS = {
    "brass": (156, 139, 100),
    "iron": (105, 112, 101),
    "graphite": (76, 84, 76),
    "steel": (149, 154, 139),
    "copper": (163, 116, 79),
    "sage": (129, 143, 123),
    "ivory": (184, 177, 145),
}


def shade(rgb, k):
    return "#" + "".join(f"{min(235, max(16, round(v * k))):02x}" for v in rgb)


def xyarc(p, x, y, z, r, a=0, b=2 * pi, col=gold, w=1):
    p.line(
        [
            (x + r * cos(t), y + r * sin(t), z)
            for t in np.linspace(a, b, max(12, round((b - a) * r / 2)))
        ],
        col,
        w,
    )


def path(p, pts, col=gold, w=1):
    p.line(pts, col, w)


def B(p, x, y, w, d, z, h, mat="brass", r=3):
    p.slab(x, y, w, d, z, h, mat, r)


def D(p, x, y, z, r, h=4, mat="brass", hole=0):
    p.disc(x, y, z, r, h, mat, hole)


def pin(p, x, y, z, r=3):
    p.pin(x, y, z, r)


def rod(p, a, b, r, mat="brass", r2=None, end=True):
    """Turned brass/iron shaft with cylindrical reflections; sized in world units."""
    a = np.array(a, dtype=float)
    b = np.array(b, dtype=float)
    az = b - a
    az /= np.linalg.norm(az)
    ref = np.array((0.0, 0.0, 1.0)) if abs(az[2]) < 0.92 else np.array((0.0, 1.0, 0.0))
    u = np.cross(az, ref)
    u /= np.linalg.norm(u)
    v = np.cross(az, u)
    n = 32
    radii = [u * cos(2 * pi * i / n) + v * sin(2 * pi * i / n) for i in range(n)]
    far = a + r * np.array(radii)
    close = b + (r if r2 is None else r2) * np.array(radii)
    viewer = np.array((0.994, 1.642, 1.292))
    source = np.array((-0.45, -0.38, 0.806))
    base = METALS[mat]
    order = sorted(range(n), key=lambda i: float(radii[i] @ viewer))
    facing = float(az @ viewer) > 0
    if end:
        p.face((far if facing else close).tolist(), shade(base, 0.56))
    for i in order:
        j = (i + 1) % n
        unit = (radii[i] + radii[j]) / 2
        strength = (
            0.51
            + 0.22 * max(0, float(unit @ source))
            + 0.32 * max(0, float(unit @ np.array((0.20, -0.85, 0.48)))) ** 7
            + 0.14 * max(0, float(unit @ np.array((-0.3, 0.78, 0.54)))) ** 12
        )
        p.face(
            [tuple(far[i]), tuple(far[j]), tuple(close[j]), tuple(close[i])],
            shade(base, strength),
        )
    if end:
        p.face(
            (close if facing else far).tolist(),
            shade(base, 0.76),
            shade(base, 1.14),
            0.8,
        )


def axes(c, u, v, a, r):
    return tuple(c[i] + r * (u[i] * cos(a) + v[i] * sin(a)) for i in range(3))


def ring(p, c, u, v, r, tube, mat="brass", a=0, b=2 * pi):
    # The line is turned into a round ribbon with a fine edge and rolled highlight.
    pts = [
        axes(c, u, v, t, r)
        for t in np.linspace(a, b, max(24, int(r * 1.7 * (b - a) / (2 * pi))))
    ]
    base = METALS[mat]
    path(p, pts, shade(base, 0.36), tube * 2 + 2.3)
    path(p, pts, shade(base, 0.79), tube * 2)
    path(
        p,
        [(x, y, z + tube * 0.40) for x, y, z in pts],
        shade(base, 1.08),
        max(1, tube * 0.55),
    )


def linked(p, pts, mat="brass", radius=3):
    base = METALS[mat]
    path(p, pts, shade(base, 0.40), radius * 2 + 2)
    path(p, pts, shade(base, 0.80), radius * 2)
    path(
        p,
        [(x, y, z + radius * 0.38) for x, y, z in pts],
        shade(base, 1.15),
        max(1, radius * 0.55),
    )


def xyplate(p, pts, z, h, mat="brass"):
    rgb = METALS[mat]
    pts = list(pts)
    for i in sorted(
        range(len(pts)), key=lambda i: sum(pts[i]) + sum(pts[(i + 1) % len(pts)])
    ):
        q = pts[i]
        v = pts[(i + 1) % len(pts)]
        p.face(
            [(*q, z), (*v, z), (*v, z + h), (*q, z + h)],
            shade(rgb, 0.53),
            shade(rgb, 0.69),
            0.55,
        )
    p.face([(*q, z + h) for q in pts], shade(rgb, 0.83), shade(rgb, 1.10), 0.9)


def board(p, x, y, w, d, z, h, mat="iron"):
    B(p, x, y, w, d, z, h, mat, 8)
    for dx in [-1, 1]:
        for dy in [-1, 1]:
            pin(p, x + dx * (w / 2 - 8), y + dy * (d / 2 - 8), z + h + 0.25, 2.5)


def groove(p, x1, x2, y, z, col=dim):
    for dx in range(round(x1), round(x2), 6):
        path(p, [(dx, y, z), (dx + 1.5, y + 3, z)], col, 0.7)


def label(p, text, target, pixel):
    p.label(text, target, pixel)


def marks(p, c, ra, rb, a, b, n, major=4, col=gold):
    for i, t in enumerate(np.linspace(a, b, n)):
        rr = ra if i % major == 0 else ra + (rb - ra) * 0.49
        path(
            p,
            [
                (c[0] + rr * cos(t), c[1] + rr * sin(t), c[2]),
                (c[0] + rb * cos(t), c[1] + rb * sin(t), c[2]),
            ],
            col,
            1 if i % major == 0 else 0.65,
        )


def narrow_beam(p, a, b, w, z, h, mat="brass"):
    dx, dy = b[0] - a[0], b[1] - a[1]
    l = sqrt(dx * dx + dy * dy)
    ax, ay = -dy * w / (2 * l), dx * w / (2 * l)
    xyplate(
        p,
        [
            (a[0] + ax, a[1] + ay),
            (b[0] + ax, b[1] + ay),
            (b[0] - ax, b[1] - ay),
            (a[0] - ax, a[1] - ay),
        ],
        z,
        h,
        mat,
    )


def panels(p, groups):
    for x, y, w, d, z, mat in groups:
        B(p, x, y, w, d, z, 3, mat, 2)


def chip(p, x, y, w, d, z, labelled=False):
    B(p, x, y, w + 5, d + 5, z, 2, "steel", 2)
    B(p, x, y, w, d, z + 2, 6, "graphite", 2)
    for i in range(6, int(w) - 4, 7):
        for s in (-1, 1):
            path(
                p,
                [
                    (x - w / 2 + i, y + s * (d / 2 - 2), z + 7),
                    (x - w / 2 + i, y + s * (d / 2 + 4), z + 3),
                ],
                gold,
                1,
            )
    for j in range(5, int(d) - 4, 7):
        for s in (-1, 1):
            path(
                p,
                [
                    (x + s * (w / 2 - 2), y - d / 2 + j, z + 7),
                    (x + s * (w / 2 + 4), y - d / 2 + j, z + 3),
                ],
                gold,
                0.8,
            )
    if labelled:
        for j in range(3):
            path(
                p,
                [
                    (x - w * 0.31, y - d * 0.16 + j * 4, z + 8.1),
                    (
                        x - w * 0.31 + w * (0.38 - 0.08 * j),
                        y - d * 0.16 + j * 4,
                        z + 8.1,
                    ),
                ],
                dim,
                0.85,
            )


def cpu(p):
    # Pin grid, package and exposed die are deliberately separated in Z.
    board(p, -5, 0, 307, 186, -9, 13, "graphite")
    for x in range(-137, 134, 12):
        for y in range(-77, 78, 13):
            D(p, x, y, 5, 2.8, 2, "brass")
    board(p, -18, -3, 224, 141, 42, 9, "sage")
    for x in [-110, 76]:
        for y in range(-55, 62, 7):
            path(p, [(x, y, 51.3), (x + 8, y, 51.3), (x + 14, y + 5, 51.3)], gold, 0.7)
    B(p, -15, 0, 158, 106, 52, 7, "graphite", 4)
    for i in range(4):
        x = -47 + (i % 2) * 64
        y = -25 + (i // 2) * 50
        B(p, x, y, 57, 43, 59, 4, "copper" if i in (0, 2) else "steel", 1)
        for j in range(6):
            B(p, x - 17 + j * 7, y, 4, 30, 63, 1, "iron" if i % 2 else "brass", 0)
            path(
                p,
                [(x - 19 + j * 7, y - 16, 64.2), (x - 19 + j * 7, y + 15, 64.2)],
                light,
                0.45,
            )
    for x in [-139, 120]:
        for y in [-70, 57]:
            rod(p, (x, y, 5), (x, y, 29), 3, "steel")
    # Freestanding circular quota dial in front on its own slotted base.
    D(p, 120, 55, 8, 43, 8, "iron")
    D(p, 120, 55, 16, 36, 6, "brass")
    D(p, 120, 55, 22, 28, 3, "graphite")
    marks(p, (120, 55, 26), 21, 26, 0, 2 * pi, 32)
    xyarc(p, 120, 55, 27, 17, -pi * 0.95, pi * 0.15, copper, 3)
    narrow_beam(p, (119, 55), (139, 49), 3, 26, 2, "ivory")
    pin(p, 120, 55, 28, 3)
    label(p, "CPUSET", (-65, -24, 64), (105, 128))
    label(p, "CFS QUOTA", (142, 52, 26), (875, 416))


def throttle(p):
    # Industrial handwheel and opposed couplings as a single flow restrictor.
    rod(p, (-210, 0, 54), (205, 0, 54), 22, "iron")
    for x in (-194, -180, -112, 102, 167, 181):
        rod(p, (x, 0, 54), (x + 6, 0, 54), 32 if abs(x) > 160 else 28, "brass")
    for x in (-167, -159, -151, 145, 151, 157):
        ring(p, (x, 0, 54), (0, 1, 0), (0, 0, 1), 23, 1, "steel")
    for x, dx in [(-111, 62), (47, 62)]:
        rod(
            p,
            (x, 0, 54),
            (x + dx, 0, 54),
            28 if x < 0 else 44,
            "iron",
            44 if x < 0 else 28,
        )
    rod(p, (-49, 0, 54), (49, 0, 54), 44, "iron")
    for x in (-38, 31):
        rod(p, (x, 0, 54), (x + 7, 0, 54), 46, "brass")
    D(p, -2, 0, 77, 41, 13, "graphite")
    D(p, -2, 0, 90, 34, 7, "steel")
    rod(p, (-2, 0, 95), (-2, 0, 152), 9, "brass")
    for z in range(108, 144, 5):
        D(p, -2, 0, z, 10, 1.4, "steel")
    for t in np.linspace(0, 2 * pi, 5, endpoint=False):
        rod(
            p,
            (-2 + 8 * cos(t), 8 * sin(t), 150),
            (-2 + 68 * cos(t), 68 * sin(t), 160),
            3.7,
            "iron",
        )
    ring(p, (-2, 0, 160), (1, 0, 0), (0, 1, 0), 69, 6, "copper")
    D(p, -2, 0, 149, 12, 6, "brass")
    pin(p, -2, 0, 156, 4)
    for x in (-187, 183):
        for ang in np.linspace(0, 2 * pi, 6, endpoint=False):
            y = 26 * cos(ang)
            z = 54 + 26 * sin(ang)
            rod(p, (x, y, z), (x + 6, y, z), 2.4, "steel")
    label(p, "THROTTLE", (-30, -49, 161), (145, 104))
    label(p, "BLOCK I/O", (167, -12, 69), (925, 307))


def block_stack(p):
    # An exploded sequence of gates shows where the I/O budget is enforced.
    board(p, 0, 0, 279, 151, -8, 20, "graphite")
    for a in [-95, -42, 11, 64]:
        B(p, a, 1, 41, 101, 13, 4, "iron", 3)
        for i in range(5):
            path(
                p, [(a - 13, -36 + i * 17, 17.6), (a + 11, -36 + i * 17, 17.6)], gold, 1
            )
    for x, y in [(-114, -56), (111, -56), (-114, 55), (111, 55)]:
        rod(p, (x, y, 17), (x, y, 114), 2.7, "steel")
    for z, w, d, mat in [(50, 239, 123, "sage"), (105, 218, 101, "brass")]:
        board(p, 0, 0, w, d, z, 6, mat)
        for x in range(-89, 85, 16):
            B(p, x, 0, 7, d * 0.59, z + 6.1, 0.9, "graphite", 2)
            path(p, [(x - 4, -d * 0.34, z + 7), (x - 4, d * 0.3, z + 7)], light, 0.7)
    for i, y in enumerate((-38, -14, 10, 34)):
        x = -66 + i * 13
        linked(
            p,
            [(-175, y, 146), (x - 15, y, 146), (x, y + 8, 146), (x + 26, y + 8, 146)],
            "copper" if i % 2 else "steel",
            2.8,
        )
        B(p, x + 37, y + 8, 17, 11, 144, 5, "brass", 1.5)
    label(p, "REQUEST QUEUE", (-130, -35, 146), (84, 116))
    label(p, "BLOCK LAYER", (97, 37, 110), (936, 205))
    label(p, "DEVICE", (115, 45, 10), (907, 410))


def memory_limit(p):
    board(p, 0, 0, 313, 133, -7, 12, "graphite")
    for k, y in enumerate((-31, 19, 61)):
        B(p, 2, y, 269, 13, 6, 8, "iron", 3)
        h = (98, 79, 56)[k]
        w = (231, 249, 219)[k]
        B(p, -3, y, w, 4, 15, h, "sage", 2)
        for xi in np.linspace(-w * 0.39, w * 0.39, 8):
            B(p, xi, y + 3, 19, 3, 30, h * 0.58, "graphite", 1)
            for j in range(4):
                path(
                    p,
                    [(xi - 6 + j * 3.8, y + 5, 26), (xi - 6 + j * 3.8, y + 5, 30)],
                    gold,
                    0.85,
                )
        for xi in range(-int(w * 0.48), int(w * 0.48), 6):
            path(p, [(xi, y + 2.2, 16), (xi, y + 2.2, 24)], gold, 1.7)
        for x in [-136, 135]:
            B(p, x, y, 12, 16, 12, 13, "brass", 2)
    # A freestanding marked limit rail sits above the DIMMs with a movable stop.
    rod(p, (-137, -40, 136), (134, -40, 136), 3, "steel")
    for x in range(-129, 130, 12):
        path(p, [(x, -40, 140), (x, -40, 146 if x % 3 else 149)], dim, 0.8)
    B(p, 50, -40, 12, 16, 125, 20, "copper", 2)
    path(p, [(50, -39, 123), (50, -39, 113)], copper, 1)
    label(p, "PAGE CHARGE", (-80, -29, 97), (120, 127))
    label(p, "LIMIT", (51, -39, 136), (900, 135))


def net(p):
    # Token hopper meters packets onto a common egress link.
    board(p, -8, 4, 307, 128, -8, 10, "graphite")
    for y in (-39, -12, 15):
        for x in (-134, -110, -86):
            B(p, x, y, 15, 8, 7, 4, "sage" if y < 0 else "brass", 1)
        linked(
            p,
            [(-142, y + 7, 4), (-43, y + 7, 4), (-15, 13, 4), (64, 13, 4)],
            "steel",
            1,
        )
    for x in [-34, 59]:
        B(p, x, 4, 12, 38, 4, 15, "iron", 2)
        rod(p, (x, 4, 18), (x, 4, 75), 4, "brass")
    # A raised, pierced token magazine, with individual discs visible in its throat.
    for z in (67, 131):
        D(p, 12, 4, z, 46, 5, "brass", 31)
    for i in range(8):
        a = i * pi / 4
        x = 12 + 39 * cos(a)
        y = 4 + 39 * sin(a)
        rod(p, (x, y, 72), (x, y, 130), 2.1, "steel")
    for j in range(3):
        D(p, 11, 3, 78 + j * 8, 27, 4, "copper")
        xyarc(p, 11, 3, 82.1 + j * 8, 20, 0, 2 * pi, light, 0.7)
    for j in range(2):
        D(p, 10, 3, 151 + j * 19, 24, 3.5, "brass")
        xyarc(p, 10, 3, 154.7 + j * 19, 17, 0, 2 * pi, dim, 0.85)
    for x in (77, 103, 129):
        B(p, x, 13, 15, 11, 7, 4, "copper", 1)
    B(p, 15, 20, 70, 14, 12, 10, "iron", 2)
    label(p, "CLASS QUEUES", (-105, -33, 8), (105, 247))
    label(p, "TOKEN BUCKET", (32, -16, 133), (840, 115))
    label(p, "EGRESS", (126, 13, 12), (906, 397))


def io_seek(p):
    # A carriage and access arm pick one cylinder across a partially exposed platter.
    board(p, -6, 5, 321, 177, -11, 12, "graphite")
    D(p, -44, -6, 2, 86, 6, "iron")
    D(p, -44, -6, 8, 83, 3, "steel")
    for i, r in enumerate(range(20, 82, 4)):
        xyarc(
            p,
            -44,
            -6,
            11.1,
            r,
            0.01,
            2 * pi,
            shade(METALS["iron"], 0.64 + i % 3 * 0.13),
            0.8,
        )
    for a, r in [(2.6, 63), (3.1, 49), (4.25, 69), (5.0, 37), (0.75, 59)]:
        xyarc(p, -44, -6, 11.6, r, a - 0.10, a + 0.10, copper, 3)
    D(p, -44, -6, 12, 12, 3, "brass")
    D(p, -44, -6, 15, 6, 1, "graphite")
    for y in [-74, 66]:
        B(p, 100, y, 74, 20, 1, 9, "iron", 2)
    for x in [77, 115]:
        rod(p, (x, -72, 14), (x, 76, 14), 4.3, "steel")
    B(p, 96, 18, 56, 38, 14, 12, "brass", 3)
    arm = [(98, 5), (99, 30), (80, 38), (-70, 9), (-81, 4), (-65, 0), (50, 2)]
    xyplate(p, arm, 26, 4, "steel")
    p.face([(76, 11, 30.2), (73, 25, 30.2), (-44, 6, 30.2)], dark, dim, 0.5)
    pin(p, 85, 18, 30.2, 6)
    for x in range(-150, 135, 11):
        path(p, [(x, 74, 1.2), (x, 79, 1.2)], dim, 0.7)
    label(p, "REQUESTS", (-77, -60, 11), (126, 154))
    label(p, "DISPATCH", (82, 15, 30), (922, 230))


def lock(p):
    # A cylinder pin lock clamps a single leaf of a file deck.
    for i in range(5):
        x = -34 + i * 3
        y = 21 - i * 4
        B(p, x, y, 203, 120, i * 5, 3, "iron" if i % 2 == 0 else "sage", 2)
        if i == 4:
            for j in range(6):
                path(
                    p,
                    [
                        (x - 80, y - 22 + j * 9, 23.5),
                        (x - 12 + (j % 3) * 9, y - 22 + j * 9, 23.5),
                    ],
                    dim,
                    0.8,
                )
    B(p, -71, -17, 44, 11, 23, 3, "brass", 2)
    x = 38
    y = 9
    # Shackle is drawn behind its thick rectangular brass bow case.
    for sx in (-34, 34):
        rod(p, (x + sx, y, 81), (x + sx, y, 133), 7.5, "steel")
    pts = [(x + 34 * cos(t), y, 134 + 34 * sin(t)) for t in np.linspace(0, pi, 55)]
    linked(p, pts, "steel", 7.6)
    B(p, x, y, 98, 40, 27, 68, "brass", 8)
    B(p, x, y + 20, 80, 2, 39, 40, "iron", 2)
    for sx in (-31, 31):
        path(p, [(x + sx, y + 22, 42), (x + sx, y + 22, 75)], gold, 0.65)
    # Keyhole with a narrow, tapered lower opening on the front face.
    c = (x + 2, y + 22.1, 65)
    p.face(
        [axes(c, (1, 0, 0), (0, 0, 1), t, 7) for t in np.linspace(0, 2 * pi, 32)],
        "#202821",
        gold,
        0.7,
    )
    p.face(
        [
            (x, y + 22.2, 64),
            (x + 4, y + 22.2, 64),
            (x + 8, y + 22.2, 47),
            (x - 4, y + 22.2, 47),
        ],
        "#202821",
    )
    label(p, "EXCLUSIVE LOCK", (71, 9, 145), (860, 113))
    label(p, "FILE", (-104, 38, 17), (113, 351))


def semaphore(p):
    # A three-arm turnstile and a separate stack of permits.
    D(p, 20, 4, -2, 85, 7, "iron")
    xyarc(p, 20, 4, 5.5, 76, 0, 2 * pi, gold, 0.7)
    D(p, 20, 4, 5, 43, 6, "brass")
    rod(p, (20, 4, 11), (20, 4, 94), 23, "iron", 17)
    for z in (17, 21, 84, 91):
        D(p, 20, 4, z, 25 if z < 24 else 20, 2, "brass")
    D(p, 20, 4, 95, 34, 9, "brass")
    for a in [3.65, 5.45, 1.29]:
        x = 20 + 110 * cos(a)
        y = 4 + 110 * sin(a)
        rod(p, (20 + 21 * cos(a), 4 + 21 * sin(a), 99), (x, y, 93), 4.6, "steel")
        rod(p, (x, y, 93), (x + 7 * cos(a), y + 7 * sin(a), 93), 5.9, "brass")
    D(p, 20, 4, 104, 25, 3, "graphite")
    pin(p, 20, 4, 108, 5)
    B(p, -124, -17, 86, 72, -3, 7, "graphite", 4)
    for z in (4, 12, 20, 28):
        D(p, -124, -17, z, 25, 5, "copper")
        xyarc(p, -124, -17, z + 5.3, 18, 0, 2 * pi, gold, 0.6)
    for z, r in [(58, 22), (91, 21)]:
        D(p, -124, -17, z, r, 4, "brass")
        xyarc(p, -124, -17, z + 4.1, r - 5, 0, 2 * pi, dim, 0.6)
    label(p, "PERMITS", (-131, -18, 94), (144, 122))
    label(p, "ACQUIRE / RELEASE", (104, 19, 94), (896, 221))


def pipe(p):
    # Separation on the common axis exposes a FIFO byte stream, then closes again.
    def flange(x):
        rod(p, (x, 0, 61), (x + 9, 0, 61), 42, "iron")
        for t in np.linspace(0, 2 * pi, 8, endpoint=False):
            y = 34 * cos(t)
            z = 61 + 34 * sin(t)
            rod(p, (x + 9, y, z), (x + 12, y, z), 2.5, "brass")

    rod(p, (-194, 0, 61), (-62, 0, 61), 29, "iron")
    flange(-194)
    flange(-73)
    # Open mouth on the sectioned pipe, soot-dark interior and machined rim.
    rod(p, (-63, 0, 61), (-61.5, 0, 61), 26, "brass")
    p.face(
        [
            axes((-61.1, 0, 61), (0, 1, 0), (0, 0, 1), t, 21)
            for t in np.linspace(0, 2 * pi, 52)
        ],
        "#212a26",
        dim,
        1,
    )
    # An open half-shell leaves the middle eight bytes visible.
    for i in range(25):
        t0 = pi + i * pi / 25
        t1 = pi + (i + 1) * pi / 25
        pts = [
            (-59, 29 * cos(t0), 61 + 29 * sin(t0)),
            (62, 29 * cos(t0), 61 + 29 * sin(t0)),
            (62, 29 * cos(t1), 61 + 29 * sin(t1)),
            (-59, 29 * cos(t1), 61 + 29 * sin(t1)),
        ]
        p.face(pts, shade(METALS["iron"], 0.38 + 0.31 * (0.5 + 0.5 * cos(t0 - 3.5))))
    for i in range(6):
        x = -49 + i * 18
        rod(p, (x, 0, 65), (x + 9, 0, 65), 8, "brass" if i % 2 else "copper")
    for y in (-29, 29):
        path(p, [(-59, y, 61), (62, y, 61)], gold, 1.6)
    rod(p, (65, 0, 61), (180, 0, 61), 29, "iron")
    flange(64)
    flange(174)
    p.face(
        [
            axes((184, 0, 61), (0, 1, 0), (0, 0, 1), t, 25)
            for t in np.linspace(0, 2 * pi, 60)
        ],
        "#202925",
        gold,
        1,
    )
    for x in (-157, -149, 137, 145):
        ring(p, (x, 0, 61), (0, 1, 0), (0, 0, 1), 29, 1, "brass")
    label(p, "WRITE END", (-138, -21, 75), (128, 122))
    label(p, "BYTE STREAM", (9, 1, 70), (666, 142))
    label(p, "READ END", (172, 13, 86), (941, 284))


def message(p):
    # Each discrete envelope has a priority/type tab and remains a separate object.
    board(p, -1, 4, 255, 133, -7, 10, "iron")
    B(p, 0, -61, 247, 5, 4, 27, "graphite", 2)
    for i in range(5):
        x = -92 + i * 44
        y = -4
        B(p, x, y, 7, 103, 3, 18 + i * 1.5, "brass", 2)
        # Standing card, with the folded flap traced on its near vertical face.
        h = 66 if i != 2 else 115
        pos = 25 if i == 2 else 0
        pts = [
            (x + 2, -45, 18 + pos),
            (x + 2, 37, 18 + pos),
            (x - 5, 37, h + pos),
            (x - 5, -45, h + pos),
        ]
        p.face(pts, shade(METALS["sage" if i % 2 == 0 else "brass"], 0.85), light, 1)
        path(
            p,
            [
                (x - 4, -45, h + pos - 2),
                (x - 0.3, -3, h + pos - 31),
                (x - 4, 36, h + pos - 2),
            ],
            gold,
            1.2,
        )
        p.face(
            [
                (x - 5, -40, h + pos),
                (x - 5, -18, h + pos),
                (x - 5, -18, h + 7 + pos),
                (x - 5, -40, h + 7 + pos),
            ],
            copper,
            gold,
            0.75,
        )
    for y in (55,):
        B(p, 0, y, 247, 5, 4, 27, "graphite", 2)
        path(p, [(-113, y + 2.7, 26), (115, y + 2.7, 26)], gold, 0.9)
    label(p, "MESSAGE TYPE", (-11, -35, 144), (240, 90))
    label(p, "QUEUE", (101, 49, 20), (902, 316))


def priority(p):
    # A physical beam and unequal weights evoke nice weights without suggesting FIFO order.
    D(p, 2, 1, -3, 56, 8, "graphite")
    D(p, 2, 1, 5, 44, 6, "brass")
    for y in (-15, 14):
        p.face(
            [(-34, y, 11), (31, y, 11), (0, y, 107)],
            shade(METALS["iron"], 0.69),
            gold,
            1.1,
        )
    rod(p, (0, -19, 102), (0, 19, 102), 7, "steel")
    p.face(
        [
            (-131, 3, 80),
            (-129, 3, 87),
            (132, 3, 124),
            (138, 3, 119),
            (14, 3, 96),
            (-9, 3, 95),
        ],
        "#9c8d70",
        light,
        1.2,
    )
    for x, z, r, qty in [(-125, 83, 39, 3), (128, 120, 40, 2)]:
        for a in (-2.4, -0.65, 1.57):
            xx = x + r * cos(a)
            yy = r * sin(a)
            path(p, [(x, 3, z - 1), (xx, yy, 30 + (z - 83))], gold, 1.5)
        h = 26 + (z - 83)
        D(p, x, 0, h, r, 4, "brass")
        for i in range(qty):
            D(p, x, 0, h + 4 + i * 6, 18 - i * 2, 5, "iron" if x < 0 else "copper")
        pin(p, x, 0, h + 4 + qty * 6, 2.4)
    label(p, "NICE WEIGHT", (-130, -12, 41), (119, 169))
    label(p, "FAIR SHARE", (73, 3, 114), (867, 139))


def reclaim(p):
    # Two destinations. Anonymous pages migrate to disk under reclaim pressure.
    board(p, -97, 7, 129, 126, -4, 9, "graphite")
    for k in range(5):
        z = 6 + k * 9
        x = -104 + k * 3
        B(p, x, -3, 94, 70, z, 5, "iron" if k % 2 == 0 else "sage", 2)
        for j in range(4):
            path(
                p,
                [(x - 30, -23 + j * 8, z + 5.2), (x + 14, -23 + j * 8, z + 5.2)],
                dim,
                0.8,
            )
    for z, x, y in [(81, -67, -9), (110, -29, -10), (131, 14, -15)]:
        B(p, x, y, 56, 44, z, 3, "brass", 1)
        for j in range(3):
            path(
                p,
                [
                    (x - 18, y - 12 + j * 8, z + 3.1),
                    (x + 6 + j * 2, y - 12 + j * 8, z + 3.1),
                ],
                dim,
                0.85,
            )
    # Watermark graduations on the page rack and a spindle-backed swap device.
    rod(p, (-149, -45, 4), (-149, -45, 116), 3, "brass")
    for z in (37, 63, 90):
        path(p, [(-149, -45, z), (-133, -45, z)], gold, 1.5)
    board(p, 107, 4, 117, 124, -4, 15, "iron")
    for z in (14, 23, 32):
        D(p, 103, 3, z, 46, 4, "steel")
    D(p, 103, 3, 36, 43, 1.2, "iron")
    for r in (17, 24, 31, 38):
        xyarc(p, 103, 3, 37.4, r, 0, 2 * pi, gold, 0.6)
    D(p, 103, 3, 38, 10, 2, "brass")
    for x in range(-23, 61, 12):
        linked(p, [(x, 21, 10), (x + 7, 21, 10)], "copper", 1.2)
    label(p, "WATERMARK", (-145, -45, 90), (101, 131))
    label(p, "SWAP", (117, 14, 37), (907, 338))


def deadline(p):
    # Different release positions and deadlines live on one horizontal clock face.
    cx = -20
    cy = 0
    D(p, cx, cy, -6, 108, 13, "iron")
    D(p, cx, cy, 7, 103, 5, "brass")
    D(p, cx, cy, 12, 97, 3, "graphite")
    D(p, cx, cy, 15, 77, 1, "iron")
    for r in (37, 52, 65, 77, 93):
        xyarc(p, cx, cy, 16.1, r, 0, 2 * pi, gold if r in (77, 93) else dim, 0.65)
    marks(p, (cx, cy, 16.2), 80, 91, -pi * 0.92, pi * 0.94, 65)
    for r, start, end, mat in [
        (40, 2.9, 4.9, "sage"),
        (54, 3.45, 5.77, "copper"),
        (67, 4.55, 6.2, "brass"),
    ]:
        xyarc(p, cx, cy, 16.8, r, start, end, shade(METALS[mat], 1.23), 3.2)
        for t in (start, end):
            x = cx + r * cos(t)
            y = cy + r * sin(t)
            D(p, x, y, 16.8, 2.5, 1.4, mat)
    for a, r, w, mat, z in [(4.75, 69, 2.8, "iron", 20), (5.77, 86, 3.7, "brass", 23)]:
        x = cx + r * cos(a)
        y = cy + r * sin(a)
        xyplate(
            p, [(cx - 6, cy + 1), (cx + 1, cy - 6), (x, y), (cx + 3, cy + 4)], z, 2, mat
        )
    D(p, cx, cy, 24, 7, 3, "steel")
    pin(p, cx, cy, 28, 3)
    # Detached crown and controller slots, like a precision chronograph under assembly.
    rod(p, (74, 0, 5), (126, 0, 5), 5, "brass")
    rod(p, (109, 0, 5), (139, 0, 5), 15, "iron")
    for x in range(111, 138, 3):
        ring(p, (x, 0, 5), (0, 1, 0), (0, 0, 1), 15, 1, "brass")
    label(p, "ELIGIBLE", (-63, -44, 18), (150, 161))
    label(p, "VIRTUAL DEADLINE", (47, -45, 25), (874, 135))


def shared(p):
    # Two separate virtual mappings arrive at one physical page.
    for x in (-114, 114):
        board(p, x, -23, 103, 92, 14, 7, "iron")
        for i in range(3):
            for j in range(3):
                xx = x - 27 + i * 23
                yy = -48 + j * 24
                B(
                    p,
                    xx,
                    yy,
                    20,
                    19,
                    21,
                    3,
                    "copper" if i == (2 if x < 0 else 0) and j == 1 else "graphite",
                    1,
                )
                path(p, [(xx - 6, yy - 4, 24.2), (xx + 4, yy - 4, 24.2)], dim, 0.65)
        # Bussing wires branch from the highlighted virtual pages.
        xi = x + (19 if x < 0 else -27)
        for j in range(3):
            linked(
                p,
                [
                    (xi + j * 3, -22, 24),
                    (xi + j * 3, 13 + j * 4, 24),
                    (x * 0.37 + j * 3, 32 + j * 4, 12),
                    (x * 0.37 + j * 3, 72, 12),
                ],
                "copper" if j == 1 else "brass",
                1.25,
            )
    board(p, 0, 71, 123, 77, -5, 9, "sage")
    chip(p, 0, 70, 82, 46, 4, True)
    for x in (-132, 131):
        for y in [-52, 4]:
            rod(p, (x, y, -8), (x, y, 13), 3, "brass")
    label(p, "VIRTUAL PAGE", (-111, -41, 24), (124, 134))
    label(p, "SECOND MAPPING", (86, -19, 25), (900, 187))
    label(p, "PHYSICAL PAGE", (19, 76, 12), (831, 411))


def cache(p):
    # A brass cabinet with one removable page, a tagged dirty leaf and a pinned one.
    board(p, -3, 5, 270, 121, -8, 12, "iron")
    for x, mats in [(-82, "sage"), (0, "brass"), (82, "iron")]:
        B(p, x, 2, 67, 93, 4, 8, "graphite", 3)
        for j in range(3):
            B(p, x, 3, 59, 82, 13 + j * 5, 3, mats, 2)
        B(p, x, 3, 52, 74, 28, 3, "iron", 2)
        for j in range(4):
            path(
                p,
                [(x - 18, -19 + j * 11, 31.1), (x + 11, -19 + j * 11, 31.1)],
                gold,
                0.8,
            )
    for n, (x, z, m) in enumerate([(-100, 104, "sage"), (-7, 73, "copper")]):
        B(p, x, -5, 59, 81, z, 4, m, 3)
        for j in range(5):
            path(
                p,
                [
                    (x - 17, -30 + j * 12, z + 4.2),
                    (x + 7 + (j % 2) * 6, -30 + j * 12, z + 4.2),
                ],
                gold,
                0.85,
            )
        for side in (-1, 1):
            for zz in range(38, z - 4, 9):
                path(
                    p, [(x + side * 22, 22, zz), (x + side * 22, 22, zz + 3)], dim, 0.6
                )
        if n:
            B(p, x - 15, -38, 13, 10, z + 4.5, 1.4, "brass", 1)
    # Retaining strap on the third page.
    B(p, 82, 4, 15, 87, 31, 4, "brass", 2)
    for y in (-31, 39):
        pin(p, 82, y, 35.3, 3)
    label(p, "CLEAN PAGE", (-107, -15, 108), (107, 125))
    label(p, "DIRTY", (-8, -26, 77), (803, 150))
    label(p, "RETAINED", (81, 37, 35), (904, 366))


ART = {
    "001": cpu,
    "002": throttle,
    "003b": block_stack,
    "005": memory_limit,
    "006": net,
    "008": io_seek,
    "009": lock,
    "010": semaphore,
    "011": pipe,
    "012": message,
    "013": priority,
    "014": reclaim,
    "015": deadline,
    "016": shared,
    "017": cache,
}
# Frame each instrument rather than fixing the same camera distance on all subjects.
FRAMES = {
    "001": (1.28, 312),
    "002": (1.24, 283),
    "003b": (1.27, 277),
    "005": (1.35, 285),
    "006": (1.35, 287),
    "008": (1.26, 326),
    "009": (1.58, 286),
    "010": (1.42, 288),
    "011": (1.27, 282),
    "012": (1.44, 286),
    "013": (1.35, 282),
    "014": (1.37, 269),
    "015": (1.66, 314),
    "016": (1.31, 309),
    "017": (1.36, 275),
}


class FramedPlate(Plate):
    def __init__(self, id):
        super().__init__(seed=int(id.rstrip("b")) + 311)
        self.zoom, self.axis_y = FRAMES[id]

    def proj(self, x, y, z=0):
        u, v = super().proj(x, y, z)
        return (560 + (u - 560) * self.zoom, 276 + (v - self.axis_y) * self.zoom)


if __name__ == "__main__":
    import sys

    for article in sys.argv[1:] or ART:
        plate = FramedPlate(article)
        ART[article](plate)
        print(plate.save(article))
