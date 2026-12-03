"""Eight mechanical studies for the journal's Shell series."""

from math import sin, cos, pi, sqrt, atan2
from plate import Plate

BRASS = "#af9c70"
DIM = "#726e59"
LITE = "#d1be8a"
COPPER = "#ba855d"
DARK = "#242d2a"
PATINA = "#889486"


def circ(p, x, y, z, r, co=DIM, w=0.7, a=0, b=2 * pi):
    p.line(
        [
            (x + r * cos(a + (b - a) * i / 80), y + r * sin(a + (b - a) * i / 80), z)
            for i in range(81)
        ],
        co,
        w,
    )


def face(p, pts, co="#554f42", edge=BRASS, w=1):
    p.face(pts, co, edge, w)


def tube(p, pts, wide=7, metal="brass"):
    col = {
        "brass": ("#302e27", "#75684e", "#b4a482"),
        "copper": ("#342c27", "#8a604a", "#c2926d"),
        "sage": ("#272d29", "#626e61", "#9da48c"),
        "steel": ("#222b2b", "#64706a", "#adb3a2"),
        "dark": ("#1b2322", "#3e4945", "#727b6e"),
    }[metal]
    p.line(pts, col[0], wide + 2)
    p.line(pts, col[1], wide)
    projected = [p.proj(*a) for a in pts]
    p.stroke(
        [(x, y - wide * 0.23) for x, y in projected], col[2], max(0.7, wide * 0.18)
    )


def bez(start, a, b, end, n=48):
    return [
        tuple(
            (1 - t) ** 3 * start[k]
            + 3 * (1 - t) ** 2 * t * a[k]
            + 3 * (1 - t) * t * t * b[k]
            + t**3 * end[k]
            for k in range(3)
        )
        for t in (i / n for i in range(n + 1))
    ]


def tick(p, x, y, z, r, ang, col=BRASS, short=5):
    c, s = cos(ang), sin(ang)
    p.line(
        [(x + (r - short) * c, y + (r - short) * s, z), (x + r * c, y + r * s, z)],
        col,
        0.85,
    )


def screws(p, x, y, w, d, z, pad=7):
    for ax in [-1, 1]:
        for ay in [-1, 1]:
            p.pin(x + ax * (w / 2 - pad), y + ay * (d / 2 - pad), z, 2.9)


def slot(p, x, y, z, length, breadth=3, color="#242d2a"):
    face(
        p,
        [
            (x - length / 2, y - breadth / 2, z),
            (x + length / 2, y - breadth / 2, z),
            (x + length / 2, y + breadth / 2, z),
            (x - length / 2, y + breadth / 2, z),
        ],
        color,
        "#938d74",
        0.65,
    )


def gears(p, x, y, z, r, n=20, metal="brass"):
    pts = []
    for i in range(n):
        for aa, rr in ((0, r - 3), (0.17, r), (0.68, r), (0.83, r - 3)):
            a = (i + aa) * 2 * pi / n
            pts.append((x + rr * cos(a), y + rr * sin(a), z))
    p.line(pts + [pts[0]], BRASS, 1.5)
    p.disc(x, y, z - 2, r - 4, 4, material=metal)
    circ(p, x, y, z + 2, r - 7, DIM, 1)
    for j in range(7):
        a = j * 2 * pi / 7
        p.disc(
            x + 0.63 * r * cos(a),
            y + 0.63 * r * sin(a),
            z + 2,
            0.106 * r,
            0.6,
            material="graphite",
        )
    p.disc(x, y, z + 2, r * 0.27, 4, material="steel")
    p.pin(x, y, z + 6, r * 0.12)


def xyz(center, ax, ay, u, v):
    return tuple(center[i] + ax[i] * u + ay[i] * v for i in range(3))


def annulus(p, center, ax, ay, ro, ri, co="#756b52", edge=LITE):
    apts = []
    for i in range(96):
        a = i / 96 * 2 * pi
        b = (i + 1) / 96 * 2 * pi
        point = lambda r, t: xyz(center, ax, ay, r * cos(t), r * sin(t))
        face(p, [point(ro, a), point(ro, b), point(ri, b), point(ri, a)], co, None)
        apts.append(point(ro, a))
    p.line(apts + [apts[0]], edge, 1)
    ipts = [
        xyz(center, ax, ay, ri * cos(i / 96 * 2 * pi), ri * sin(i / 96 * 2 * pi))
        for i in range(97)
    ]
    p.line(ipts, edge, 1)


# A compact single-stroke engraving alphabet. Coordinates lie on the local metal plane.
letters = {
    "A": ["05 20 45", "13 33"],
    "B": ["05 00 30 41 32 02", "32 43 34 04"],
    "C": ["40 10 01 04 15 45"],
    "D": ["05 00 20 41 44 25 05"],
    "E": ["40 00 05 45", "02 32"],
    "F": ["05 00 40", "02 32"],
    "G": ["40 10 01 04 15 45 43 23"],
    "H": ["00 05", "40 45", "02 42"],
    "I": ["00 40", "20 25", "05 45"],
    "J": ["10 40 44 35 15 04"],
    "K": ["00 05", "40 02 45"],
    "L": ["00 05 45"],
    "M": ["05 00 22 40 45"],
    "N": ["05 00 45 40"],
    "O": ["10 30 41 44 35 15 04 01 10"],
    "P": ["05 00 30 41 32 02"],
    "Q": ["10 30 41 44 35 15 04 01 10", "23 45"],
    "R": ["05 00 30 41 32 02", "22 45"],
    "S": ["40 10 01 12 32 43 34 05"],
    "T": ["00 40", "20 25"],
    "U": ["00 04 15 35 44 40"],
    "V": ["00 25 40"],
    "W": ["00 15 23 35 40"],
    "X": ["00 45", "40 05"],
    "Y": ["00 22 40", "22 25"],
    "Z": ["00 40 05 45"],
    "0": ["10 30 41 44 35 15 04 01 10"],
    "1": ["02 20 25", "05 45"],
    "2": ["01 10 30 41 32 05 45"],
    "3": ["00 30 41 22 43 34 05"],
    "4": ["00 03 43", "40 45"],
    "5": ["40 00 02 32 43 34 05"],
    "6": ["40 10 01 04 15 35 44 43 32 02"],
    "7": ["00 40 15"],
    "8": ["10 30 41 32 12 01 10", "12 03 14 34 43 32"],
    "9": ["42 12 01 10 30 41 44 35 05"],
    ">": ["00 42 05"],
    "|": ["20 25"],
    "/": ["40 05"],
    "-": ["02 42"],
    ".": ["24 25"],
    " ": [],
}


def engrave(p, x, y, z, s, size=1.5, col=LITE):
    x -= len(s) * 3 * size
    for char in s:
        for ln in letters.get(char, []):
            pts = [
                (x + int(k[0]) * size, y + (int(k[1]) - 2.5) * size, z)
                for k in ln.split()
            ]
            p.line(pts, col, max(0.65, 0.58 * size))
        x += 6 * size


def plate_find(p):
    # Engraved file tree on a field survey tablet, with a suspended search loupe.
    p.slab(-13, 1, 380, 187, -5, 10, "iron", 12)
    p.slab(-13, 1, 368, 175, 5, 3, "graphite", 9)
    screws(p, -13, 1, 371, 179, 9, 8)
    xs = [-131, -65, 8, 78]
    ys = [[0], [-46, 42], [-61, -23, 25, 61], [-65, -40, -21, 8, 29, 57]]
    pairs = [
        [(0, 0), (0, 1)],
        [(0, 0), (0, 1), (1, 2), (1, 3)],
        [(0, 0), (0, 1), (1, 2), (2, 3), (2, 4), (3, 5)],
    ]
    for level, connections in enumerate(pairs):
        for a, b in connections:
            x0, x1 = xs[level : level + 2]
            y0, y1 = ys[level][a], ys[level + 1][b]
            xe = x0 + (x1 - x0) * 0.43
            pts = [
                (x0, y0, 11),
                (xe - 3, y0, 11),
                (xe, y0 + (y1 - y0) * 0.07, 11),
                (xe, y1 - (y1 - y0) * 0.07, 11),
                (xe + 3, y1, 11),
                (x1, y1, 11),
            ]
            pick = (level, a, b) in [(0, 0, 1), (1, 1, 2), (2, 2, 4)]
            p.line(pts, "#b38d5f" if pick else "#65736a", 2.7 if pick else 1.65)
    for level, values in enumerate(ys):
        for idx, value in enumerate(values):
            x = xs[level]
            y = value
            if level != 3:
                p.slab(
                    x,
                    y,
                    20 if level else 29,
                    14 if level else 18,
                    10,
                    4,
                    "sage" if level else "brass",
                    1.7,
                )
                p.slab(x - 4, y - 7, 8, 4, 10, 4, "sage" if level else "brass", 1)
            else:
                p.slab(x, y, 12, 7, 10, 2, "copper" if idx == 4 else "steel", 1.4)
    # Marginal index and range marks belong to the instrument, outside the tree.
    for i in range(37):
        xx = -171 + i * 9
        p.line(
            [(xx, -75, 9), (xx, -75 + (5 if i % 5 == 0 else 2.3), 9)], "#93917b", 0.65
        )
    engrave(p, -123, 62, 9, "ROOT", 1.0, "#aea88d")
    engrave(p, 89, -75, 9, "PATH", 1.0, "#a49c81")
    cx, cy = 62, 9
    # A transparent optical centre reveals every small directory under it.
    tube(p, [(cx + 42, cy + 39, 48), (cx + 106, cy + 88, 43)], 13, "brass")
    tube(p, [(cx + 72, cy + 64, 46), (cx + 149, cy + 117, 38)], 20, "dark")
    for i in range(12):
        t = i / 13
        p.line(
            [
                (cx + 74 + 70 * t - 2, cy + 64 + 51 * t + 4, 45 - 7 * t),
                (cx + 74 + 70 * t + 2, cy + 64 + 51 * t - 4, 45 - 7 * t),
            ],
            "#9b9175",
            0.9,
        )
    ax = (1, 0, 0.12)
    ay = (0, 1, -0.1)
    for z in [42, 44, 48, 51, 54]:
        annulus(
            p,
            (cx, cy, z),
            ax,
            ay,
            61,
            55,
            "#595848" if z < 51 else "#9a8e6a",
            "#b1a581",
        )
    for a, b, r in [(0.27, 0.87, 50), (3.12, 4.42, 51), (3.28, 3.95, 48)]:
        pts = [
            xyz((cx, cy, 53), ax, ay, r * cos(t), r * sin(t))
            for t in [a + (b - a) * i / 30 for i in range(31)]
        ]
        p.line(pts, "#9da697", 1.15)
    p.label("SEARCH ROOT", (-130, 0, 17), (148, 132))
    p.label("NAME TEST", (78, 29, 13), (944, 169))


def plate_sed(p):
    # Stepped magnetic recording deck with independent tape reels and a small exchange head.
    p.slab(-2, 2, 360, 184, -7, 18, "iron", 14)
    p.slab(-2, 2, 345, 171, 11, 3, "graphite", 9)
    screws(p, -2, 2, 345, 171, 14, 8)
    for x in [-88, 81]:
        p.disc(x, -13, 14, 63, 8, material="iron")
        p.disc(x, -13, 22, 58, 14, material="copper")
        for r in [56, 53, 50, 47, 44, 41, 38]:
            circ(p, x, -13, 35, r, "#92755f", 0.6)
        p.disc(x, -13, 35, 62, 3, material="steel")
        for j in range(5):
            a = 2 * pi * j / 5 + 0.14
            px, py = x + 33 * cos(a), -13 + 33 * sin(a)
            p.disc(px, py, 38, 12, 1, material="graphite")
            circ(p, px, py, 39, 11, "#9f997d", 0.9)
        p.disc(x, -13, 38, 14, 8, material="brass")
        p.pin(x, -13, 46, 4)
    # Vent slots and countersunk fixings around the replaceable playback head.
    for i in range(10):
        xx = -140 + i * 19
        slot(p, xx, -69, 14, 11, 1.8)
    for x in [-36, 31]:
        p.pin(x, 38, 15, 3)
    tape = [
        (-141, 3, 32),
        (-140, 43, 29),
        (-123, 56, 29),
        (-50, 64, 29),
        (34, 64, 29),
        (102, 60, 29),
        (126, 47, 29),
        (135, 20, 32),
    ]
    face(
        p, tape + [(x, y, z - 9) for x, y, z in reversed(tape)], "#826449", "#b5986e", 1
    )
    for x in [-125, 116]:
        p.disc(x, 52, 15, 9, 18, material="steel")
        p.disc(x, 52, 33, 12, 3, material="brass")
        p.pin(x, 52, 36, 3)
    p.slab(-4, 43, 62, 25, 16, 23, "iron", 3)
    p.slab(-4, 45, 51, 25, 39, 4, "steel", 3)
    for i in range(-17, 18, 5):
        p.line([(i + 1, 35, 44), (i + 1, 55, 44)], "#797965", 0.7)
    p.label("PATTERN SPACE", (-94, -42, 40), (147, 123))
    p.label("HOLD SPACE", (85, -44, 40), (926, 138))
    p.label("EXCHANGE", (-2, 50, 46), (742, 452))


def plate_flock(p):
    # Two keyed bolts converge on one mechanical interlock. One dog engages the gate.
    p.slab(0, 2, 350, 150, -9, 17, "iron", 12)
    p.slab(0, 2, 339, 138, 8, 3, "graphite", 8)
    screws(p, 0, 2, 338, 138, 11)
    for y in [-30, 33]:
        p.slab(-30, y, 216, 25, 11, 5, "steel", 3)
        slot(p, -28, y, 16, 206, 5)
        for x in [-111, -58, 9, 68]:
            p.slab(x, y, 17, 33, 16, 21, "iron", 2)
            for dy in [-12, 12]:
                p.pin(x, y + dy, 37, 2)
    for y, end in [(-30, 71), (33, -12)]:
        tube(p, [(-152, y, 29), (end, y, 29)], 13, "brass" if y < 0 else "steel")
        tube(p, [(-147, y, 29), (-111, y, 29)], 19, "dark")
        for i in range(6):
            p.line([(-143 + i * 4, y - 4, 31), (-143 + i * 4, y + 4, 31)], "#aba080", 1)
        tube(p, [(-88, y, 29), (-88, y, 51), (-99, y, 57)], 5, "brass")
        p.disc(-99, y, 56, 6, 4, material="brass")
    # Large latch barrel, shackle openwork, copper stripe indicates the occupied bolt.
    p.slab(66, 0, 66, 89, 11, 40, "brass", 6)
    p.slab(66, 0, 55, 77, 51, 3, "iron", 4)
    for yy in [-31, 31]:
        p.disc(50, yy, 54, 9, 4, material="brass")
    u = [(50, -31, 56), (50, -31, 89)]
    u.extend(
        [(50, -31 * cos(i * pi / 40), 89 + 31 * sin(i * pi / 40)) for i in range(41)]
    )
    u.extend([(50, 31, 86), (50, 31, 56)])
    tube(p, u, 13, "steel")
    p.disc(80, 0, 54, 12, 3, material="brass")
    slot(p, 80, 0, 57, 14, 3)
    for y in [-39, 39]:
        for i in range(5):
            p.line([(99 + i * 7, y - 2, 12), (101 + i * 7, y + 2, 12)], DIM, 0.8)
    p.label("LOCK HOLDER", (-63, -30, 30), (157, 146))
    p.label("EXCLUSIVE", (51, -10, 114), (903, 130))
    p.label("WAITER", (-39, 33, 28), (288, 443))


def plate_builtin(p):
    # A three-key operating keyboard. Its mechanism stays inside a single cast body.
    body = [
        (-161, -63),
        (108, -63),
        (162, -36),
        (162, 47),
        (137, 70),
        (-139, 70),
        (-161, 46),
    ]

    def skin(z):
        return [(x, y, z) for x, y in body]

    for i in range(len(body)):
        j = (i + 1) % len(body)
        face(
            p,
            [skin(0)[i], skin(0)[j], skin(32)[j], skin(32)[i]],
            "#464b43" if i < 4 else "#363e38",
            "#8b8970",
            0.8,
        )
    face(p, skin(32), "#444c42", "#a6a183", 1.3)
    for x, y in [(-143, -45), (-142, 45), (142, 41), (102, -48)]:
        p.pin(x, y, 33, 4)
    for i in range(13):
        slot(p, 102 + (i % 2) * 9, -29 + int(i / 2) * 8, 33, 5, 2.3)
    for i, (x, txt) in enumerate([(-101, "CD"), (-30, "READ"), (42, "TRAP")]):
        p.slab(x, 2, 55, 72, 32, 3, "graphite", 8)
        # Stem and stepped key cap.
        p.slab(x, 2, 17, 17, 35, 19 + i * 3, "brass", 2)
        p.slab(x, 2, 49, 53, 54 + i * 3, 6, "iron", 6)
        face(
            p,
            [
                (x - 24, -24, 60 + i * 3),
                (x + 24, -24, 60 + i * 3),
                (x + 20, -19, 77 + i * 3),
                (x - 20, -19, 77 + i * 3),
            ],
            "#74715c",
            BRASS,
            0.7,
        )
        face(
            p,
            [
                (x - 24, 28, 60 + i * 3),
                (x + 24, 28, 60 + i * 3),
                (x + 20, 22, 77 + i * 3),
                (x - 20, 22, 77 + i * 3),
            ],
            "#615844",
            BRASS,
            0.7,
        )
        face(
            p,
            [
                (x + 24, -24, 60 + i * 3),
                (x + 24, 28, 60 + i * 3),
                (x + 20, 22, 77 + i * 3),
                (x + 20, -19, 77 + i * 3),
            ],
            "#6d6855",
            DIM,
            0.7,
        )
        face(
            p,
            [
                (x - 20, -19, 77 + i * 3),
                (x + 20, -19, 77 + i * 3),
                (x + 20, 22, 77 + i * 3),
                (x - 20, 22, 77 + i * 3),
            ],
            "#585f51",
            "#b5ac88",
            1,
        )
        engrave(p, x, 2, 77.5 + i * 3, txt, 1.45, LITE)
    # Sidewall traces and opposing faceplates around the casting.
    for h in [5, 9, 23]:
        p.line([(xx, yy, h) for xx, yy in body + [body[0]]], "#777b66", 0.6)
    for xx in range(-113, 80, 8):
        p.line([(xx, 70, 6), (xx + 2, 70, 16)], "#8a8973", 0.75)
    engrave(p, 106, 37, 33, "BASH", 1.1, "#aba588")
    for x in range(-109, 82, 11):
        p.line([(x, 52, 34), (x + 2, 60, 34)], DIM, 0.9)
    p.label("SHELL BUILTINS", (39, -13, 82), (882, 143))
    p.label("CURRENT PROCESS", (-116, 55, 31), (224, 419))


def plate_redirect(p):
    # Patch panel with FD 0, 1 and 2 and braided leads redirected to new endpoints.
    p.slab(-2, -1, 357, 167, -4, 16, "iron", 8)
    p.slab(-2, -1, 345, 155, 12, 6, "steel", 5)
    screws(p, -2, -1, 346, 155, 18, 8)
    for x in [-108, 0, 108]:
        p.slab(x, -2, 82, 124, 18, 3, "graphite", 4)
        for y in [-37, 30]:
            p.disc(x, y, 21, 18, 5, material="brass")
            p.disc(x, y, 26, 14, 2, material="iron")
            p.disc(x, y, 28, 7.5, 1, material="graphite")
            circ(p, x, y, 28.7, 8.5, "#b9b295", 0.9)
        slot(p, x, 51, 22, 34, 2)
        for j in range(4):
            p.pin(x - 14 + j * 9, 59, 22, 1.4)
    for x, lbl in zip([-108, 0, 108], ["0", "1", "2"]):
        engrave(p, x, -58, 22, lbl, 1.8, LITE)
    cables = [
        ((-108, 31), (-108, -37), "sage", 84, -14),
        ((0, 30), (108, -37), "copper", 115, 38),
        ((108, 30), (0, -37), "dark", 88, 41),
    ]
    for (x1, y1), (x2, y2), material, height, ox in cables:
        for x, y in [(x1, y1), (x2, y2)]:
            p.disc(x, y, 28, 11, 15, material="iron")
            p.disc(x, y, 43, 9, 4, material="brass")
            for j in [31, 35, 39]:
                circ(p, x, y, j, 10.5, "#9d967a", 0.6)
        curve = bez(
            (x1, y1, 47),
            (x1 - ox, y1 + 45, height + 14),
            (x2 + ox, y2 - 54, height + 18),
            (x2, y2, 47),
            70,
        )
        tube(p, curve, 7, "copper" if material == "copper" else material)
    for i in range(9):
        xx = -79 + i * 19
        p.line([(xx, 64, 18), (xx + 6, 64, 18)], "#a29f85", 0.8)
    p.label("FILE DESCRIPTORS", (-110, -58, 23), (129, 135))
    p.label("REDIRECTION", (72, 8, 99), (932, 132))


def plate_syntax(p):
    # A rail switch feeding a loop: the diverging tongue makes the condition tangible.
    def race(y, z):
        points = [(-76, y, z), (43, y, z)]
        rr = 47 - y
        points.extend(
            [
                (43 + rr * cos(a), 47 + rr * sin(a), z)
                for a in [-pi / 2 + i * pi / 50 for i in range(51)]
            ]
        )
        points.append((-76, 94 - y, z))
        points.extend(
            [
                (-76 + rr * cos(a), 47 + rr * sin(a), z)
                for a in [pi / 2 + i * pi / 50 for i in range(51)]
            ]
        )
        return points

    # offset whole mechanism to centre frame / show inlet and branch.
    def off(pts):
        return [(x, y - 30, z) for x, y, z in pts]

    rail1 = [(-212, -11, 15), (-77, -11, 15), (43, -11, 15)]
    rail2 = [(-212, 1, 15), (-77, 1, 15), (43, 1, 15)]
    branch1 = bez((-35, -11, 15), (15, -12, 15), (52, -65, 15), (185, -75, 15))
    branch2 = bez((-35, 1, 15), (15, 0, 15), (55, -52, 15), (185, -63, 15))
    for i in range(0, 111, 5):
        path = off(race(1, 5))
        a = path[min(i, len(path) - 2)]
        b = path[min(i + 1, len(path) - 1)]
        vx = b[0] - a[0]
        vy = b[1] - a[1]
        L = sqrt(vx * vx + vy * vy) or 1
        if L < 9:
            perp = (-vy / L, vx / L)
            tube(
                p,
                [
                    (a[0] - 16 * perp[0], a[1] - 16 * perp[1], 5),
                    (a[0] + 8 * perp[0], a[1] + 8 * perp[1], 5),
                ],
                5,
                "dark",
            )
    for y in [-35, 69]:
        for x in range(-73, 44, 15):
            p.slab(x, y, 6, 30, 1, 4, "iron", 1)
    for x in range(-205, -125, 14):
        p.slab(x, -35, 7, 28, 1, 4, "iron", 1)
    for j in range(5, 48, 4):
        a = branch1[j]
        b = branch2[j]
        tube(p, [(a[0], a[1] - 36, 5), (b[0], b[1] - 24, 5)], 5, "dark")
    for y in [-11, 1]:
        tube(p, off(race(y, 15)), 5, "steel")
    for pts in [rail1, rail2]:
        tube(p, off(pts), 5, "steel")
    for pts in [branch1, branch2]:
        tube(p, off(pts), 5, "brass")
    # Switch lever mechanism anchored just behind the point blades.
    p.slab(-19, -71, 50, 23, 0, 10, "iron", 4)
    screws(p, -19, -71, 46, 22, 10, 4)
    p.disc(-18, -70, 10, 7, 7, material="steel")
    tube(p, [(-18, -70, 15), (-10, -81, 42), (-5, -87, 62)], 5, "brass")
    p.disc(-5, -87, 62, 5, 5, material="copper")
    tube(p, [(-18, -67, 13), (-23, -47, 14), (-46, -37, 15)], 3, "copper")
    p.label("CONDITION", (-6, -86, 63), (256, 145))
    p.label("BREAK", (148, -99, 15), (944, 166))
    p.label("LOOP", (44, 68, 16), (759, 437))


def plate_execution(p):
    # Tumbler bank. A single input shaft traverses the lookup stages; its far end couples to PATH.
    for x in [-147, 107]:
        p.slab(x, 0, 34, 103, -8, 12, "iron", 4)
        screws(p, x, 0, 32, 101, 4, 5)
        pts = [(x - 5, -42, 4), (x - 5, -18, 50), (x - 5, 15, 53), (x - 5, 40, 4)]
        face(p, pts, "#635f4c", BRASS, 1)
        face(p, [(xx + 10, yy, zz) for xx, yy, zz in pts], "#73705c", BRASS, 1)
    tube(p, [(-181, 0, 48), (162, 0, 48)], 13, "steel")
    circplane = ((0, 1, 0), (0, 0, 1))
    for idx, x in enumerate([-119, -76, -29, 20, 66]):
        r = [39, 46, 57, 47, 39][idx]
        mat = ["#6c6751", "#566055", "#83745b", "#53605a", "#6f6551"][idx]
        # Thick vertical disk faces; quadrilateral edge facets catch the raking light.
        for j in range(92):
            a = j * 2 * pi / 92
            b = (j + 1) * 2 * pi / 92
            point = lambda xx, t: (xx, r * cos(t), 48 + r * sin(t))
            val = int(54 + 29 * max(0, sin(a)) + 17 * max(0, cos(a)))
            face(
                p,
                [point(x, a), point(x, b), point(x + 14, b), point(x + 14, a)],
                "#%02x%02x%02x" % (val + 9, val + 6, val - 4),
                None,
            )
        # Forward circular face and cut-out inner ring.
        annulus(p, (x + 14, 0, 48), *circplane, r, r * 0.22, mat, "#c2b896")
        for j in range(30):
            a = j * 2 * pi / 30
            p.line(
                [(x + 14, r * f * cos(a), 48 + r * f * sin(a)) for f in [0.9, 0.99]],
                "#c6b89a" if j % 3 == 0 else "#8e9178",
                0.7,
            )
        for j in range(6):
            a = j * 2 * pi / 6 + 0.3
            c = (x + 15, 0.625 * r * cos(a), 48 + 0.625 * r * sin(a))
            annulus(p, c, *circplane, 4, 2, "#aaa182", "#414c42")
    p.slab(151, -2, 52, 78, -4, 17, "iron", 4)
    p.slab(151, -2, 45, 66, 13, 40, "steel", 4)
    for j in range(5):
        slot(p, 150, -19 + j * 9, 53, 32, 2)
    p.label("COMMAND LOOKUP", (-68, -7, 92), (157, 130))
    p.label("PATH", (159, 2, 48), (957, 162))
    p.label("BUILTIN", (31, 31, 76), (679, 454))


def plate_env(p):
    # Stacked parent/child cartridge trays, bridged by exported contacts.
    trays = [(-62, 18, 0, 206, 133, "iron"), (72, -30, 116, 160, 111, "steel")]
    for ix, (x, y, z, w, d, kind) in enumerate(trays):
        if ix:
            for j in [-1, 1]:
                px = x + j * 49
                tube(
                    p,
                    [(px - 58, y + 37, 25), (px - 32, y + 35, 64), (px, y + 17, 116)],
                    4,
                    "brass",
                )
        p.slab(x, y, w, d, z, 12, kind, 8)
        p.slab(x, y, w - 12, d - 12, z + 12, 3, "graphite", 5)
        screws(p, x, y, w - 9, d - 9, z + 15, 6)
        for j in range(3 if not ix else 2):
            yy = y - 31 + j * 28
            p.slab(x - 2, yy, w - 49, 21, z + 15, 3, "iron", 2)
            p.slab(x - 8, yy, w - 66, 12, z + 18, 2, "copper" if j == 0 else "sage", 1)
            for k in range(8):
                xk = x - w / 2 + 32 + k * 6.4
                p.line([(xk, yy - 3, z + 20), (xk, yy + 3, z + 20)], "#b7ad87", 1)
            for k in range(3):
                xx = x + w / 2 - 37 - k * 7
                slot(p, xx, yy, z + 20, 3, 2, "#5a584a")
        engrave(p, x, y + d * 0.4, z + 16, "CHILD" if ix else "PARENT", 1.1, "#b1aa8e")
    p.label("PARENT SHELL", (-133, 52, 17), (161, 145))
    p.label("EXPORTED", (57, -56, 137), (920, 108))
    p.label("LOCAL", (-116, 40, 20), (239, 429))


plates = {
    "007": plate_find,
    "020": plate_sed,
    "021": plate_flock,
    "022": plate_builtin,
    "023": plate_redirect,
    "024": plate_syntax,
    "025": plate_execution,
    "026": plate_env,
}


class FramedPlate(Plate):
    def __init__(self, key):
        self.zoom, self.cy = {
            "007": (1.17, 320),
            "020": (1.22, 325),
            "021": (1.25, 324),
            "022": (1.32, 314),
            "023": (1.22, 312),
            "024": (1.23, 320),
            "025": (1.33, 285),
            "026": (1.28, 284),
        }[key]
        super().__init__(seed=100 + int(key))

    def proj(self, x, y, z=0):
        u, v = super().proj(x, y, z)
        return 560 + (u - 560) * self.zoom, 274 + (v - self.cy) * self.zoom


if __name__ == "__main__":
    import sys

    for article in sys.argv[1:] or plates:
        plate = FramedPlate(article)
        plates[article](plate)
        print(plate.save(article))
