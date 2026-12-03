"""Engineering plates for storage systems, TCP and cgroup v2."""

from math import cos, sin, pi, radians, hypot
from plate import Plate, mono_font

TAU = 2 * pi
INK = "#313935"
WIRE = "#aaa17d"
LIT = "#c4b38e"
DARK = "#30332e"
AMBER = "#bd8859"
GREEN = "#85917d"
palette = {
    "iron": (66, 72, 66),
    "steel": (116, 120, 104),
    "copper": (151, 105, 72),
    "brass": (146, 133, 97),
    "graphite": (52, 58, 55),
    "ivory": (167, 157, 130),
    "sage": (100, 118, 104),
}


def tint(mat, k):
    rgb = palette.get(mat, mat)
    return tuple(max(0, min(255, round(i * k))) for i in rgb)


def xyloop(x, y, w, d, z):
    return [
        (x - w / 2, y - d / 2, z),
        (x + w / 2, y - d / 2, z),
        (x + w / 2, y + d / 2, z),
        (x - w / 2, y + d / 2, z),
        (x - w / 2, y - d / 2, z),
    ]


def circle(p, x, y, z, r, color, width=0.7, start=0, stop=TAU, n=72):
    p.line(
        [
            (
                x + r * cos(start + (stop - start) * i / n),
                y + r * sin(start + (stop - start) * i / n),
                z,
            )
            for i in range(n + 1)
        ],
        color,
        width,
    )


def cable(p, pts, thick=5, mat="brass"):
    p.line(pts, "#222825", thick + 2)
    p.line(pts, tint(mat, 0.76), thick)
    p.line([(x, y, z + 1) for x, y, z in pts], tint(mat, 1.28), max(0.7, thick * 0.28))


def grip(p, x, y, w, d, z, mat="iron"):
    p.slab(x, y, w, d, z, 5, mat)
    for i in range(int((w - 10) / 6)):
        ax = x - w / 2 + 7 + i * 6
        p.line(
            [(ax, y - d / 2 + 3, z + 5.5), (ax, y + d / 2 - 3, z + 5.5)],
            "#333a33",
            1.35,
        )
        p.line(
            [(ax + 1, y - d / 2 + 3, z + 5.5), (ax + 1, y + d / 2 - 3, z + 5.5)],
            "#899181",
            0.6,
        )


def fast(p, x, y, w, d, z, r=2.3):
    for dx in [-1, 1]:
        for dy in [-1, 1]:
            p.pin(x + dx * (w / 2 - 6), y + dy * (d / 2 - 6), z, r)


def ring_x(x, y, z, r, a):
    return x, y + r * cos(a), z + r * sin(a)


def lathe(p, x, y, z, profile, mat="brass", rim=True):
    """Turn a solid with profile (axial offset, radius), including chamfers."""
    angles = [2 * pi * i / 68 for i in range(69)]
    for (u, r), (v, s) in zip(profile, profile[1:]):
        faces = []
        for a, b in zip(angles, angles[1:]):
            m = (a + b) / 2
            depth = cos(m) + 0.84 * sin(m)
            if depth < -0.08:
                continue
            sheen = max(0, cos(m + 0.08) * 0.38 + sin(m + 0.08) * 0.92) ** 7
            k = 0.49 + 0.29 * max(0, sin(m)) + 0.31 * sheen + 0.08 * max(0, cos(m))
            faces.append(
                (
                    depth,
                    [
                        ring_x(x + u, y, z, r, a),
                        ring_x(x + v, y, z, s, a),
                        ring_x(x + v, y, z, s, b),
                        ring_x(x + u, y, z, r, b),
                    ],
                    tint(mat, k),
                )
            )
        for _, pts, fc in sorted(faces, key=lambda n: n[0]):
            p.face(pts, fc)
        if rim:
            arc = [ring_x(x + v, y, z, s, a) for a in angles if -1.0 < a < 2.28]
            if len(arc) > 1:
                p.line(arc, tint(mat, 1.30), 0.85)
    end, rad = profile[-1]
    p.face(
        [ring_x(x + end, y, z, rad, a) for a in angles],
        tint(mat, 0.64),
        tint(mat, 1.20),
        1.0,
    )
    if rad > 4:
        for q, k in [(0.90, 0.98), (0.78, 0.72)]:
            p.line(
                [ring_x(x + end + 0.15, y, z, q * rad, a) for a in angles],
                tint(mat, k),
                0.7,
            )


def socket(p, x, y, z, r, mat="brass"):
    lathe(
        p, x, y, z, [(0, r * 0.81), (2, r), (5, r), (7, r * 0.87), (10, r * 0.87)], mat
    )
    p.face(
        [ring_x(x + 10.2, y, z, 0.65 * r, TAU * i / 44) for i in range(44)],
        "#242a27",
        "#a99c78",
        0.9,
    )


def traces(p, x, y, z, w, d, n=6, vertical=False):
    for k in range(n):
        if vertical:
            pts = [
                (x - w / 2 + k * 3, y - d / 2, z),
                (x - w / 2 + k * 3, y - 4 - k, z),
                (x + w / 2 - k * 3, y + 7 - k, z),
                (x + w / 2 - k * 3, y + d / 2, z),
            ]
        else:
            pts = [
                (x - w / 2, y - d / 2 + k * 3, z),
                (x - 10 + k * 3, y - d / 2 + k * 3, z),
                (x + 3 + k * 3, y + d / 2 - k * 2.4, z),
                (x + w / 2, y + d / 2 - k * 2.4, z),
            ]
        p.line(pts, "#aa875f" if k % 3 == 0 else "#737560", 0.8)


def chip(p, x, y, w, d, z, mat="iron"):
    p.slab(x, y, w, d, z, 4, "graphite")
    p.slab(x, y, w - 5, d - 5, z + 4, 3, mat)
    for k in range(max(2, int((w - 6) / 6))):
        a = x - w / 2 + 5 + k * 6
        p.line([(a, y - d / 2 - 2, z + 1), (a, y - d / 2 + 1, z + 4)], "#a89e79", 1.3)
        p.line([(a, y + d / 2 - 1, z + 4), (a, y + d / 2 + 2, z + 1)], "#c2ac7e", 1.4)
    for k in range(max(2, int((d - 6) / 6))):
        a = y - d / 2 + 5 + k * 6
        p.line([(x - w / 2 - 2, a, z + 1), (x - w / 2 + 1, a, z + 4)], "#a89e79", 1.3)
    p.pin(x - w / 2 + 6, y - d / 2 + 6, z + 7.5, 1.3)


def arrow(p, x1, x2, y, z, mat):
    d = 1 if x2 > x1 else -1
    head = min(18, abs(x1 - x2) * 0.24)
    stem = 3.1
    pts = [
        (x1, y - stem, z),
        (x2 - d * head, y - stem, z),
        (x2 - d * head, y - 9, z),
        (x2, y, z),
        (x2 - d * head, y + 9, z),
        (x2 - d * head, y + stem, z),
        (x1, y + stem, z),
    ]
    p.face([(x, y0, z0 - 2) for x, y0, z0 in pts], tint(mat, 0.48))
    p.face(pts, tint(mat, 0.98), tint(mat, 1.28), 0.9)


def ring_ticks(p, x, y, z, r, n=50):
    for k in range(n):
        a = TAU * k / n
        s = r - (4 if k % 5 else 7)
        p.line(
            [(x + s * cos(a), y + s * sin(a), z), (x + r * cos(a), y + r * sin(a), z)],
            "#aba17e",
            0.6 if k % 5 else 1,
        )


def nfs(p):
    # A network interface and the remote storage sled are connected by four RPC paths.
    p.slab(-135, 3, 111, 145, 0, 14, "iron", 7)
    fast(p, -135, 3, 111, 145, 14)
    p.slab(-137, 2, 92, 128, 15, 4, "sage")
    traces(p, -141, -34, 19, 60, 27, 8)
    chip(p, -146, -9, 44, 42, 20, "steel")
    chip(p, -134, 37, 20, 23, 20)
    p.slab(-174, -4, 6, 119, 20, 36, "steel", 2)
    grip(p, -166, -20, 10, 67, 23)
    for i in range(12):
        y = -48 + 8 * i
        p.face(
            [(-175, y, 31), (-175, y + 4, 31), (-175, y + 4, 39), (-175, y, 39)], INK
        )
    p.slab(131, -12, 135, 152, 0, 13, "iron", 7)
    fast(p, 131, -12, 135, 152, 13)
    for j in range(3):
        x = 90 + j * 40
        p.slab(x, -11, 35, 128, 14, 46, "iron", 4)
        p.slab(x, -11, 30, 122, 60, 2, "sage", 4)
        for k in range(9):
            p.line(
                [(x - 11, -50 + k * 6.5, 62.3), (x + 10, -50 + k * 6.5, 62.3)],
                "#5b6658",
                1.2,
            )
        p.line(
            [(x - 11, 53, 40), (x - 11, 57, 42), (x + 11, 57, 42), (x + 11, 53, 40)],
            LIT,
            2,
        )
        p.pin(x, 42, 63, 2.3)
    for j in range(4):
        y = -49 + 32 * j
        lathe(p, -107, y, 29, [(0, 7), (6, 7), (8, 5)], "brass")
        curve = [
            (-99, y, 29),
            (-80, y, 29),
            (-45, y + 8, 14),
            (2, y + 8, 14),
            (37, y - 5, 38),
            (55, y - 5, 49),
            (68, y - 5, 49),
        ]
        cable(p, curve, 4.5, "copper" if j == 2 else "steel")
        lathe(p, 57, y - 5, 49, [(0, 5.5), (7, 5.5), (9, 7), (12, 7)], "brass")
    p.label("RPC TRANSPORT", (-2, 11, 15), (327, 115))
    p.label("NFS SERVER", (165, -32, 63), (914, 174))


def raid(p):
    # Shared logical extent strip floats above four independently striped disk cartridges.
    for j in range(4):
        x = -125 + j * 81
        p.slab(x, 7, 75, 125, 0, 12, "iron", 6)
        fast(p, x, 7, 75, 125, 12, 1.8)
        p.slab(x, 5, 64, 111, 12, 9, "graphite", 5)
        p.disc(x, -10, 22, 26, 3, "steel")
        circle(p, x, -10, 25.1, 21, "#9c9b85")
        p.disc(x, -10, 25, 6, 2, "brass")
        p.face(
            [(x + 9, 26, 24), (x + 15, 32, 24), (x + 4, -8, 26)],
            "#a99b73",
            "#d1c399",
            0.9,
        )
        p.slab(x, 38, 47, 10, 22, 3, "brass" if j % 2 == 0 else "sage", 2)
        for k in range(5):
            p.line([(x - 24 + k * 11, 69, 6), (x - 19 + k * 11, 69, 6)], "#aba889", 1.3)
        # Four separate map lands, half-bent contact fingers.
        cable(p, [(x, -21, 29), (x, -37, 33), (x, -37, 76), (x, -37, 95)], 2, "copper")
    p.slab(-4, -37, 310, 43, 94, 7, "graphite", 4)
    for k in range(16):
        p.slab(
            -149 + k * 19.4,
            -37,
            17.3,
            33,
            101,
            4,
            ["brass", "steel", "copper", "sage"][k % 4],
            1,
        )
        p.line(
            [(-154 + k * 19.4, -35, 105.5), (-144 + k * 19.4, -35, 105.5)], "#d1c3a4", 1
        )
    p.label("LOGICAL EXTENTS", (10, -37, 105), (760, 110))
    p.label("STRIPE SET", (-118, 41, 23), (155, 311))


def buffers(p):
    # A working cutaway of the socket send queue, line, receive queue.
    for x, m in [(-135, "copper"), (135, "brass")]:
        p.slab(x, 5, 115, 88, 0, 11, "iron", 8)
        fast(p, x, 5, 115, 88, 11)
        for dx in [-44, 44]:
            p.slab(x + dx, 3, 10, 53, 11, 37, "iron", 3)
        lathe(
            p, x - 53, 3, 55, [(0, 27), (4, 29), (8, 29), (11, 25), (17, 25)], "steel"
        )
        for k in range(7):
            px = x - 29 + k * 9.7
            lathe(
                p,
                px,
                3,
                55,
                [(0, 17), (1.3, 19), (4, 19), (5.5, 17)],
                m if (x < 0 or k < 4) else "iron",
                False,
            )
        # Curved side rails leave the row of queued packets exposed.
        for a in (0.31, 1.93, 3.56):
            y = 3 + 24 * cos(a)
            z = 55 + 24 * sin(a)
            cable(p, [(x - 40, y, z), (x + 42, y, z)], 2.3, "steel")
        lathe(p, x + 39, 3, 55, [(0, 25), (3, 28), (7, 28), (9, 23)], "steel")
    # Flexible link with periodic reinforcing rings and the in-flight payload.
    lathe(
        p, -87, 3, 55, [(0, 8), (9, 8), (13, 5), (147, 5), (151, 8), (171, 8)], "iron"
    )
    for px in range(-65, 76, 9):
        lathe(p, px, 3, 55, [(0, 6), (1.2, 6)], "brass", False)
    for px in (-45, 16):
        lathe(p, px, 3, 55, [(0, 6.5), (4, 8), (14, 8), (21, 5.8)], "copper")
    p.label("SEND BUFFER", (-146, 5, 74), (235, 154))
    p.label("RECEIVE BUFFER", (130, 5, 74), (825, 204))


def ceph(p):
    # Two NUMA sockets, their receive queues and IRQ wiring; the focus of the actual RADOS test.
    p.slab(0, 0, 345, 165, 0, 8, "graphite", 7)
    fast(p, 0, 0, 345, 165, 8)
    for j in range(13):
        xx = -141 + j * 23
        traces(p, xx, 55, 8.3, 16, 27, 3, True)
    for side in [-1, 1]:
        x = side * 105
        p.slab(x, -21, 95, 91, 10, 6, "steel")
        fast(p, x, -21, 95, 91, 16, 2.2)
        p.slab(x, -21, 78, 74, 16, 5, "graphite")
        for row in range(3):
            for col in range(3):
                xx = x - 23 + col * 23
                yy = -43 + row * 22
                p.slab(
                    xx,
                    yy,
                    20,
                    19,
                    21,
                    4,
                    ("copper" if side == 1 else "brass") if col == 1 else "sage",
                    1.5,
                )
                for k in range(4):
                    p.line(
                        [
                            (xx - 7, yy - 6 + k * 3, 25.3),
                            (xx + 7, yy - 6 + k * 3, 25.3),
                        ],
                        "#646855",
                        0.7,
                    )
        for j in range(4):
            yy = -29 + j * 12
            cable(
                p,
                [
                    (side * 12, 38 + j * 3, 19),
                    (side * (24 + j * 3), 34 + j * 3, 15),
                    (side * (35 + j * 3), yy, 13),
                    (x - side * 38, yy, 14),
                ],
                2,
                "brass" if side < 0 else "copper",
            )
        # memory bank tracks at the board edge, differentiated copper contacts
        for k in range(3):
            p.slab(x, 39 + k * 8, 73, 4, 9, 7, "sage", 1)
            for m in range(11):
                p.line(
                    [
                        (x - 32 + m * 6, 40 + k * 8, 16.2),
                        (x - 30 + m * 6, 40 + k * 8, 16.2),
                    ],
                    "#b7a87e",
                    0.6,
                )
    p.slab(0, 27, 53, 86, 11, 4, "sage")
    chip(p, 0, 16, 33, 25, 15, "steel")
    p.slab(0, 59, 37, 23, 15, 14, "brass")
    for k in range(8):
        p.line([(-13 + k * 3.7, 63, 29.6), (-13 + k * 3.7, 69, 29.6)], "#454a3f", 1)
    p.label("NUMA SOCKET", (-109, -38, 26), (235, 139))
    p.label("RX INTERRUPTS", (34, 28, 15), (875, 180))


def applique(p, point, s, sz=9):
    x, y = p.proj(*point)
    font = mono_font(sz * p.S)
    p.d.text(
        (x * p.S, y * p.S), s, font=font, fill="#c0b997", anchor="mm", stroke_width=0
    )


def terminal(p, x):
    p.slab(x, 5, 58, 95, 0, 12, "iron", 5)
    fast(p, x, 5, 58, 95, 12, 2)
    p.slab(x, -5, 29, 40, 12, 153, "graphite", 4)
    p.slab(x, -5, 34, 44, 162, 4, "steel", 3)
    for a in range(9):
        z = 25 + a * 14
        p.line([(x - 9, 15.5, z), (x + 6, 15.5, z)], "#908a70", 0.9)
    for z in (37, 88, 140):
        p.slab(x, -5, 32, 42, z, 6, "brass", 2)


def handshake(p):
    terminal(p, -150)
    for k, (z, left, mat, tag) in enumerate(
        [
            (140, True, "brass", "SYN"),
            (91, False, "sage", "SYN + ACK"),
            (42, True, "copper", "ACK"),
        ]
    ):
        # A pole's three sleeves and matching leads form a time-of-flight instrument.
        cable(p, [(-145, -5, z + 4), (-113, -5, z + 4)], 4, "brass")
        cable(p, [(112, -5, z + 4), (146, -5, z + 4)], 4, "brass")
        p.line([(-136, -5, z + 4), (137, -5, z + 4)], "#54594c", 0.8)
        xlo, xhi = (-113, 112) if left else (112, -113)
        arrow(p, xlo, xhi, -5, z + 5, mat)
        a = (k - 1) * 16
        applique(p, (a, -20, z + 9), tag, 10)
    terminal(p, 150)
    p.label("ACTIVE OPEN", (-150, 3, 156), (157, 83))
    p.label("LISTENING PEER", (150, -5, 154), (944, 129))


def slowstart(p):
    # A mechanical demonstrator of window growth. Rail length and visible cells double.
    p.slab(0, 0, 300, 182, 0, 9, "iron", 7)
    fast(p, 0, 0, 300, 182, 9)
    p.slab(0, 0, 284, 167, 9, 3, "graphite", 4)
    for row, n in enumerate([1, 2, 4, 8]):
        yy = -60 + row * 40
        p.slab(-128, yy, 13, 25, 12, 5, "steel", 2)
        p.pin(-127, yy, 17, 2.4)
        p.slab(8, yy, 245, 24, 12, 2, "iron", 3)
        for off in (-9, 9):
            cable(p, [(-113, yy + off, 15), (128, yy + off, 15)], 1.8, "brass")
        for j in range(8):
            xx = -98 + j * 30
            p.line(
                [
                    (xx - 10, yy - 7, 14.5),
                    (xx + 10, yy - 7, 14.5),
                    (xx + 10, yy + 7, 14.5),
                ],
                "#4b554c",
                0.7,
            )
        for j in range(n):
            xx = -98 + j * 30
            p.slab(xx, yy, 25, 17, 15, 6, "brass" if row % 2 == 0 else "copper", 2)
            p.line([(xx - 7, yy - 5, 21.3), (xx - 7, yy + 5, 21.3)], "#e0bf8a", 1.0)
            for k in range(3):
                p.line(
                    [
                        (xx + 1 + k * 2.2, yy - 4, 21.4),
                        (xx + 1 + k * 2.2, yy + 4, 21.4),
                    ],
                    "#6c6d57",
                    0.8,
                )
        if n < 8:
            slot = -98 + n * 30 - 15
            p.slab(slot, yy, 3, 29, 14, 10, "sage", 1)
        applique(p, (-134, yy, 21), str(n), 9)
    for j in range(33):
        x = -112 + j * 7.5
        p.line([(x, 80, 12.3), (x, 80 - (4 if j % 4 else 8), 12.3)], "#ada385", 0.8)
    p.label("CONGESTION WINDOW", (-70, -14, 20), (318, 76))
    p.label("ROUND-TRIP CLOCK", (87, 76, 13), (913, 446))


def dial(p, x, y, z, r):
    p.disc(x, y, z, r, 5, "brass")
    p.disc(x, y, z + 5, r * 0.91, 2, "graphite")
    ring_ticks(p, x, y, z + 7.2, r * 0.79, 50)
    circle(p, x, y, z + 7.3, r * 0.85, "#b3ad8c", 1)
    for a in [radians(220), radians(265), radians(310)]:
        p.line(
            [
                (x + r * 0.55 * cos(a), y + r * 0.55 * sin(a), z + 7.5),
                (x + r * 0.67 * cos(a), y + r * 0.67 * sin(a), z + 7.5),
            ],
            "#b4ab8a",
            1,
        )
    a = radians(316)
    p.face(
        [
            (x - 2, y - 2, z + 8),
            (x + r * 0.70 * cos(a), y + r * 0.70 * sin(a), z + 8),
            (x + 3, y + 4, z + 8),
        ],
        "#c7905f",
        "#d0a97f",
        0.65,
    )
    p.disc(x, y, z + 8.2, r * 0.086, 2, "brass")


def shutdown(p):
    # Four contact strips, two independent switches and a calibrated hold timer.
    p.slab(-7, 0, 325, 152, 0, 9, "iron", 8)
    fast(p, -7, 0, 325, 152, 9)
    p.slab(22, -1, 243, 128, 9, 4, "graphite", 5)
    for j, (tag, rev) in enumerate(
        [("FIN", False), ("ACK", True), ("FIN", True), ("ACK", False)]
    ):
        y = -48 + j * 31
        x0 = -70
        x1 = 102
        p.line([(x0, y, 15), (x1, y, 15)], "#606659", 1.2)
        for end in [-70, 103]:
            p.disc(end, y, 14, 5, 2, "steel")
            p.pin(end, y, 17, 1.9)
        a, b = (x1 - 7, x0 + 7) if rev else (x0 + 7, x1 - 7)
        arrow(p, a, b, y, 22, "copper" if tag == "FIN" else "steel")
        applique(p, (13, y - 9, 24), tag, 8)
    dial(p, -99, -10, 16, 44)
    # Blade switches opened at each end of the exchange.
    for x, sgn in [(-134, 1), (124, -1)]:
        y = 38
        p.slab(x, y, 24, 40, 10, 4, "sage", 2)
        p.disc(x, y + 12, 14, 6, 4, "brass")
        p.line([(x, y + 12, 18), (x + sgn * 7, y - 7, 42)], "#262d28", 7)
        p.line([(x, y + 12, 18), (x + sgn * 7, y - 7, 42)], "#b7a47a", 4.3)
        p.disc(x, y - 12, 14, 4, 2, "copper")
    p.label("TIME WAIT", (-110, -15, 24), (174, 152))
    p.label("HALF CLOSE", (124, 39, 36), (917, 261))


def xfs_tree(p):
    # Transparent visual hierarchy from inode to B+tree keys down to extent runs.
    levels = [
        [(0, -84, 143, 72)],
        [(-87, -29, 91, 64), (87, -29, 91, 64)],
        [(-148, 41, 37, 64), (-53, 41, 37, 64), (52, 41, 37, 64), (148, 41, 37, 64)],
    ]

    def branch(a, b, off=0):
        x, y, z, w = a
        u, v, h, bw = b
        cable(
            p,
            [
                (x + off, y + 14, z + 1),
                (x + off, y + 21, z - 12),
                (u, v - 23, h + 21),
                (u, v - 14, h + 7),
            ],
            2.8,
            "copper",
        )

    for j, b in enumerate(levels[1]):
        branch(levels[0][0], b, (-11, 11)[j])
    for i, group in enumerate(levels[1]):
        for j, b in enumerate(levels[2][2 * i : 2 * i + 2]):
            branch(group, b, (-11, 11)[j])
    # Etched nodes with clearly delineated keys; leaf surfaces hold variable extent runs.
    for j, row in enumerate(levels):
        for k, (x, y, z, w) in enumerate(row):
            p.slab(x, y, w + 7, 36, z, 3, "graphite", 3)
            p.slab(x, y, w, 32, z + 3, 4, ["steel", "sage", "brass"][j], 3)
            for xpos in (x - w / 2 + 5, x + w / 2 - 5):
                p.pin(xpos, y, z + 7, 1.5)
            if j < 2:
                for i in range(4):
                    p.slab(
                        x + (i - 1.5) * 10,
                        y,
                        8,
                        18,
                        z + 7,
                        2,
                        "iron" if i % 2 else "brass",
                        1,
                    )
                    p.line(
                        [
                            (x + (i - 1.5) * 10 - 2.5, y - 5, z + 9),
                            (x + (i - 1.5) * 10 - 2.5, y + 4, z + 9),
                        ],
                        "#c3b28c",
                        0.8,
                    )
            else:
                cursor = x - 22
                for i, wid in enumerate(
                    [[10, 17, 15], [17, 9, 16], [14, 18, 9], [8, 10, 24]][k]
                ):
                    p.slab(
                        cursor + wid / 2,
                        y,
                        wid - 1,
                        17,
                        z + 7,
                        2,
                        "copper" if (i + k) % 3 == 0 else "graphite",
                        1,
                    )
                    cursor += wid
                for i in range(2):
                    xx = x - 11 + i * 22
                    cable(
                        p,
                        [(xx, y + 13, z + 1), (xx, y + 19, z - 4), (xx, y + 31, 15)],
                        1.6,
                        "steel",
                    )
                p.slab(x, y + 36, 64, 13, 9, 6, "graphite", 1)
                for i in range(6):
                    p.slab(
                        x - 26 + i * 10.3,
                        y + 36,
                        8.7,
                        9,
                        15,
                        2,
                        "copper" if (i + k) % 4 < 2 else "iron",
                        1,
                    )
    p.label("INODE ROOT", (0, -84, 151), (365, 66))
    p.label("EXTENT RECORDS", (145, 41, 44), (944, 257))


def xfs_groups(p):
    # Disk address space laid out as four adjacent allocation groups, one raised away
    # from the others to expose superblock, metadata and long runs of data blocks.
    p.slab(-1, 0, 320, 156, 0, 12, "graphite", 6)
    fast(p, 0, 0, 320, 156, 12)
    for i in range(4):
        x = -112 + i * 74
        base = 15 if i != 2 else 64
        if i == 2:
            for dx in [-30, 30]:
                for yy in [-57, 57]:
                    p.line([(x + dx, yy, 13), (x + dx, yy, base)], "#808378", 0.8)
            p.slab(x, 0, 66, 135, 12, 2, "iron")
        p.slab(x, 0, 67, 135, base, 5, "steel" if i == 2 else "iron", 3)
        p.slab(x, -52, 53, 18, base + 5, 3, "brass", 2)
        for u in range(4):
            p.slab(
                x - 19 + u * 12.5,
                -53,
                10,
                12,
                base + 8,
                2,
                "copper" if u == 0 else "iron",
                1,
            )
        for j in range(7):
            for k in range(4):
                xx = x - 19.5 + 13 * k
                y = -32 + 13.2 * j
                mat = ["sage", "graphite", "graphite", "steel", "graphite", "iron"][
                    (j * 2 + k + i * 2) % 6
                ]
                p.slab(xx, y, 11.6, 11, base + 5, 1.8, mat, 1)
                if (j + k) % 4 == 0:
                    p.line(
                        [(xx - 3, y - 2, base + 7), (xx + 2, y - 2, base + 7)],
                        "#a3a289",
                        0.7,
                    )
        p.line([(x - 27, 61, base + 5.5), (x + 27, 61, base + 5.5)], "#cec2a1", 0.8)
    p.label("AG HEADERS", (37, -52, 73), (771, 95))
    p.label("DATA BLOCKS", (-102, 31, 23), (173, 239))


def cgroup(p):
    # Unified v2 tree: two process groups beneath one controller distribution board.
    p.slab(0, -62, 112, 62, 125, 6, "graphite", 5)
    fast(p, 0, -62, 112, 62, 131)
    for j, mat in enumerate(["brass", "sage", "copper", "steel"]):
        x = -34 + j * 23
        p.disc(x, -62, 131, 9.5, 3, mat)
        p.disc(x, -62, 134, 5.3, 2, "iron")
        a = radians(215 + j * 36)
        p.line(
            [(x, -62, 136.5), (x + 6 * cos(a), -62 + 6 * sin(a), 136.5)], "#dbceaa", 0.9
        )
    for sign in [-1, 1]:
        x = sign * 112
        for k in range(4):
            cable(
                p,
                [
                    (sign * (10 + k * 6), -36, 126),
                    (sign * (10 + k * 6), -24, 101 - k * 3),
                    (x - 9 + 6 * k, 0, 67 - k),
                    (x - 9 + 6 * k, 9, 45),
                ],
                2.1,
                ["brass", "sage", "copper", "steel"][k],
            )
        p.slab(x, 26, 112, 96, 3, 8, "iron", 6)
        fast(p, x, 26, 112, 96, 11)
        # Each leaf chassis encloses its assigned process cards and gauge, resembling a cutaway cage.
        p.slab(x, 26, 96, 80, 11, 4, "graphite", 4)
        for k in range(3 if sign == -1 else 2):
            px = x - 26 + k * 25
            p.slab(px, 27, 18, 38, 15, 15, "steel" if sign == -1 else "sage", 2)
            grip(p, px, 27, 15, 33, 30, "iron")
            p.slab(px, 49, 6, 2, 15, 4, "copper", 1)
        for px in [x - 47, x + 47]:
            for yy in [-12, 63]:
                p.slab(px, yy, 3, 3, 13, 27, "brass", 1)
        p.line(xyloop(x, 25, 94, 75, 41), "#a2a083", 1.5)
        p.slab(x, 1, 74, 13, 39, 3, "sage", 1)
        for m in range(7):
            p.line(
                [(x - 24 + m * 8, 0, 42.4), (x - 21 + m * 8, 0, 42.4)], "#bdbca2", 0.85
            )
    p.label("UNIFIED HIERARCHY", (10, -63, 136), (294, 76))
    p.label("LEAF CGROUP", (117, 34, 34), (930, 261))


entries = {
    "018": nfs,
    "032": raid,
    "033": buffers,
    "034": ceph,
    "036": handshake,
    "037": slowstart,
    "038": shutdown,
    "040": xfs_tree,
    "041": xfs_groups,
    "042": cgroup,
}


class FramedPlate(Plate):
    def __init__(self, article):
        super().__init__(seed=int(article) + 109)
        self.scale, self.center_y = {
            "036": (1.20, 300),
            "040": (1.20, 296),
            "042": (1.23, 288),
        }.get(article, (1.28, 267))

    def proj(self, x, y, z=0):
        u, v = super().proj(x, y, z)
        return (560 + (u - 560) * self.scale, self.center_y + (v - 300) * self.scale)


if __name__ == "__main__":
    import sys

    for article in sys.argv[1:] or entries:
        plate = FramedPlate(article)
        entries[article](plate)
        print(plate.save(article))
