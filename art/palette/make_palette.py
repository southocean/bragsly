"""Palette art (6 Dec 2026 restyle): minimal studio, ink and flat colour on paper, drawn in code.
Writes SVG sources to art/palette/src/*.svg and renders each with headless Edge (2x, then downscaled) to the
existing .webp names and pixel sizes. Run: python art/palette/make_palette.py [name ...]
Art direction: docs/games/palette.md "## Art direction".
"""
import math, os, random, subprocess, sys, tempfile
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
PAPER, INK = '#f3efe6', '#1d1d1b'
WHITE = '#fbf9f4'  # the pawn body: a touch lighter than paper so it reads on the paper bg too
HAT = {'beret': '#d8322a', 'bowler': '#2a3f8f', 'crown': '#e8b420', 'feather': '#4caf50', 'viking': '#f08a24',
       'wizard': '#7b3fb0', 'tophat': '#2a2a2a', 'cap': '#1f8f8a', 'party': '#f2c230', 'bobble': '#4aa8e8', 'boater': '#b07a3a'}

# ---------- the board's colours (port of engine.js cell()) ----------
COLS, ROWS = 30, 16
HUES = [[0, 24], [2, 40], [4, 57], [6, 74], [8, 96], [10, 116], [12, 136], [14, 156], [16, 176], [18, 196], [20, 224], [22, 252], [24, 274], [26, 298], [28, 326], [29, 352]]


def hue_of(c):
    for k in range(1, len(HUES)):
        if c <= HUES[k][0]:
            a, b = HUES[k - 1], HUES[k]
            return a[1] + (b[1] - a[1]) * (c - a[0]) / (b[0] - a[0])
    return HUES[-1][1]


def oklab(L, a, b):
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s]


def board(c, r):
    """The game board's colour at column c (0-29), row r (0-15)."""
    L = 0.95 - r * (0.64 / (ROWS - 1)); h = math.radians(hue_of(c))
    want = 0.215 * min(1, 0.35 + 1.3 * math.sin(math.pi * min(1, max(0, (L - 0.12) / 0.86))))
    ok = lambda rgb: all(-0.0005 <= x <= 1.0005 for x in rgb)
    lo, hi = 0, want
    rgb = oklab(L, hi * math.cos(h), hi * math.sin(h))
    if not ok(rgb):
        for _ in range(18):
            m = (lo + hi) / 2
            if ok(oklab(L, m * math.cos(h), m * math.sin(h))): lo = m
            else: hi = m
        rgb = oklab(L, lo * math.cos(h), lo * math.sin(h))
    enc = lambda x: 12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055
    return '#%02x%02x%02x' % tuple(round(enc(max(0, min(1, x))) * 255) for x in rgb)


# ---------- the hand: a slightly wobbly ink line ----------
def wobble(pts, amp, rnd, closed=False, step=6):
    """Densify a polyline and push it sideways by smooth noise: a steady hand, not a ruler."""
    if closed: pts = pts + [pts[0]]
    dense = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(1, int(math.hypot(x1 - x0, y1 - y0) / step))
        for i in range(n): dense.append((x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n))
    dense.append(pts[-1])
    k1, k2, p1, p2 = rnd.uniform(.02, .05), rnd.uniform(.07, .12), rnd.uniform(0, 6.3), rnd.uniform(0, 6.3)
    out = []
    for i, (x, y) in enumerate(dense):
        j = max(1, min(len(dense) - 2, i))
        dx = dense[j + 1][0] - dense[j - 1][0]; dy = dense[j + 1][1] - dense[j - 1][1]
        d = math.hypot(dx, dy) or 1; nx, ny = -dy / d, dx / d
        o = amp * (math.sin(i * k1 * 6.3 + p1) * .8 + math.sin(i * k2 * 6.3 + p2) * .2)
        if closed:  # close the loop without a jump
            o *= min(1, i / 5, (len(dense) - 1 - i) / 5)
        out.append((x + nx * o, y + ny * o))
    return out


def d_of(pts, closed=False):
    s = 'M%.1f %.1f' % pts[0] + ''.join(' L%.1f %.1f' % p for p in pts[1:])
    return s + (' Z' if closed else '')


def arc(cx, cy, rx, ry, a0=0, a1=360, rot=0, n=48):
    r = math.radians(rot); pts = []
    for i in range(n + 1):
        t = math.radians(a0 + (a1 - a0) * i / n); x, y = rx * math.cos(t), ry * math.sin(t)
        pts.append((cx + x * math.cos(r) - y * math.sin(r), cy + x * math.sin(r) + y * math.cos(r)))
    return pts


def bez(p0, p1, p2, n=24):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])
            for t in (i / n for i in range(n + 1))]


def chain(*segs):
    out = list(segs[0])
    for s in segs[1:]: out += list(s)[1:]
    return out


class Pic:
    def __init__(self, w, h, seed, lw, bg=None):
        self.w, self.h, self.lw, self.rnd, self.parts = w, h, lw, random.Random(seed), []
        if bg: self.parts.append('<rect width="%d" height="%d" fill="%s"/>' % (w, h, bg))

    def shape(self, pts, fill=None, closed=True, lw=None, amp=None, off=None, ink=INK):
        """Flat fill (a little out of register, like a print) + a wobbly ink outline on top."""
        lw = self.lw if lw is None else lw
        if amp is None:
            per = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:]))
            amp = max(lw, 4) * .22 * min(1, per / 500)
        if fill:
            ox, oy = off if off is not None else (self.rnd.uniform(-1, 1) * lw * .3, self.rnd.uniform(-1, 1) * lw * .3)
            self.parts.append('<path d="%s" fill="%s" transform="translate(%.1f %.1f)"/>' % (d_of(pts, closed), fill, ox, oy))
        if lw:
            self.parts.append('<path d="%s" fill="none" stroke="%s" stroke-width="%.1f" stroke-linecap="round" stroke-linejoin="round"/>'
                              % (d_of(wobble(pts, amp, self.rnd, closed), closed), ink, lw))

    def line(self, pts, lw=None, ink=INK, amp=None):
        self.shape(pts, None, False, lw, amp, ink=ink)

    def fill(self, pts, fill):
        self.parts.append('<path d="%s" fill="%s"/>' % (d_of(pts, True), fill))

    def dot(self, x, y, r, fill=INK):
        self.parts.append('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s"/>' % (x, y, r, fill))

    def raw(self, s): self.parts.append(s)

    def inner(self): return ''.join(self.parts)

    def svg(self):
        return '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">%s</svg>' % (self.w, self.h, self.w, self.h, self.inner())


def render(svg, out, size, paper_grain=False):
    os.makedirs(SRC, exist_ok=True)
    name = os.path.splitext(os.path.basename(out))[0]
    open(os.path.join(SRC, name + '.svg'), 'w', encoding='utf-8').write(svg)
    W, H = size
    with tempfile.TemporaryDirectory() as td:
        html = os.path.join(td, 'p.html'); png = os.path.join(td, 'p.png')
        open(html, 'w', encoding='utf-8').write('<html><body style="margin:0;background:transparent;overflow:hidden">' + svg + '</body></html>')
        subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2',
                        '--default-background-color=00000000', '--window-size=%d,%d' % (W, H), '--screenshot=' + png,
                        'file:///' + html.replace('\\', '/')], check=True, capture_output=True, timeout=120)
        im = Image.open(png).convert('RGBA').resize((W, H), Image.LANCZOS)
    if paper_grain:  # fine paper tooth, only on opaque pictures
        a = np.asarray(im).astype(np.float32); rs = np.random.default_rng(7)
        g = rs.normal(0, 3.0, (H, W, 1))
        a[..., :3] = np.clip(a[..., :3] + g, 0, 255)
        im = Image.fromarray(a.astype(np.uint8), 'RGBA').convert('RGB')
    im.save(out, 'WEBP', quality=88, method=6); print(os.path.basename(out), im.size)


# ---------- pawns ----------
def hat_shapes(p, hat, c, cx, top):
    """Each hat in the pawn's own HAT colour; top = the top of the head."""
    S = p.shape; lw = p.lw
    if hat == 'beret':
        S(arc(cx + 4, top + 4, 46, 15, rot=-8), c); S(arc(cx + 2, top - 13, 6, 6), c, lw=lw * .8)
    elif hat == 'bowler':
        S(chain(bez((cx - 30, top + 12), (cx - 30, top - 34), (cx, top - 34)), bez((cx, top - 34), (cx + 30, top - 34), (cx + 30, top + 12))), c)
        S(arc(cx, top + 13, 50, 8), c)
    elif hat == 'crown':
        S([(cx - 34, top + 14), (cx - 36, top - 26), (cx - 18, top - 6), (cx, top - 34), (cx + 18, top - 6), (cx + 36, top - 26), (cx + 34, top + 14)], c)
    elif hat == 'feather':
        S(chain(bez((cx + 8, top - 6), (cx + 34, top - 52), (cx + 74, top - 50)), bez((cx + 74, top - 50), (cx + 44, top - 20), (cx + 18, top + 2))), WHITE, lw=lw * .8)
        S(chain(bez((cx - 42, top + 14), (cx - 20, top - 32), (cx + 10, top - 26)), bez((cx + 10, top - 26), (cx + 40, top - 18), (cx + 46, top + 14))), c)
    elif hat == 'viking':
        for sg in (-1, 1):
            S(chain(bez((cx + sg * 30, top + 4), (cx + sg * 64, top - 2), (cx + sg * 58, top - 46)), bez((cx + sg * 58, top - 46), (cx + sg * 48, top - 18), (cx + sg * 26, top - 12))), WHITE, lw=lw * .8)
        S(chain(bez((cx - 35, top + 16), (cx - 35, top - 30), (cx, top - 30)), bez((cx, top - 30), (cx + 35, top - 30), (cx + 35, top + 16))), c)
    elif hat == 'wizard':
        S([(cx - 30, top + 6), (cx + 14, top - 78), (cx + 30, top + 6)], c); S(arc(cx, top + 8, 50, 9), c)
    elif hat == 'tophat':
        S([(cx - 26, top + 8), (cx - 24, top - 46), (cx + 24, top - 46), (cx + 26, top + 8)], c)
        p.fill([(cx - 23, top - 8), (cx + 23, top - 8), (cx + 23.5, top + 1), (cx - 23.5, top + 1)], WHITE)
        S(arc(cx, top + 9, 48, 8), c)
    elif hat == 'cap':
        S(chain(bez((cx - 36, top + 14), (cx - 34, top - 24), (cx + 4, top - 22)), bez((cx + 4, top - 22), (cx + 36, top - 18), (cx + 38, top + 10))), c)
        S(bez((cx + 8, top + 12), (cx + 50, top + 4), (cx + 62, top + 18)) + [(cx + 10, top + 18)], c, lw=lw * .9)
    elif hat == 'party':
        S([(cx - 26, top + 10), (cx - 4, top - 66), (cx + 26, top + 10)], c); S(arc(cx - 4, top - 72, 8, 8), WHITE, lw=lw * .8)
    elif hat == 'bobble':
        S(chain(bez((cx - 38, top + 16), (cx - 38, top - 34), (cx, top - 34)), bez((cx, top - 34), (cx + 38, top - 34), (cx + 38, top + 16))), c)
        p.line([(cx - 35, top + 4), (cx + 35, top + 4)], lw=lw * .7); S(arc(cx, top - 42, 13, 12), c)
    elif hat == 'boater':
        S([(cx - 28, top + 8), (cx - 27, top - 22), (cx + 27, top - 22), (cx + 28, top + 8)], c)
        p.fill([(cx - 26, top - 9), (cx + 26, top - 9), (cx + 26.5, top - 1), (cx - 26.5, top - 1)], WHITE)
        S(arc(cx, top + 9, 54, 9), c)


def pawn_parts(hat, lw=7.5, seed=None):
    p = Pic(256, 256, seed=seed if seed is not None else sum(map(ord, hat)), lw=lw)
    cx, hy, r = 128, 108, 34
    body = chain(bez((cx - 15, 138), (cx - 22, 182), (cx - 52, 224)), bez((cx - 52, 224), (cx, 240), (cx + 52, 224)), bez((cx + 52, 224), (cx + 22, 182), (cx + 15, 138)))
    p.shape(body, WHITE, off=(0, 0))
    p.shape(arc(cx, hy, r, r), WHITE, off=(0, 0))
    hat_shapes(p, hat, HAT[hat], cx, hy - r + 6)
    return p


# ---------- the mascot: an ink palette with colour dabs ----------
DABS = ['#d8322a', '#e8b420', '#1f8f8a', '#2a3f8f', '#f08a24']


def mascot_parts(mood):
    p = Pic(448, 448, seed={'think': 3, 'clue': 5, 'cheer': 9}[mood], lw=8)
    tilt = {'think': -10, 'clue': 6, 'cheer': -4}[mood]
    cx, cy = 224, {'think': 226, 'clue': 232, 'cheer': 226}[mood]
    ca, sa = math.cos(math.radians(tilt)), math.sin(math.radians(tilt))
    rot = lambda pts: [(cx + (x - cx) * ca - (y - cy) * sa, cy + (x - cx) * sa + (y - cy) * ca) for x, y in pts]
    # arms and legs: single ink lines
    if mood == 'think':
        p.line(bez((cx + 116, cy + 10), (cx + 156, cy + 64), (cx + 84, cy + 72)), lw=7)  # hand to chin
        p.line(bez((cx - 118, cy + 10), (cx - 160, cy + 40), (cx - 150, cy + 92)), lw=7)
        for i, (x, y, r) in enumerate([(cx + 120, cy - 132, 6), (cx + 142, cy - 160, 9), (cx + 170, cy - 196, 13)]):
            p.shape(arc(x, y, r, r), None, lw=5)  # thought dots, empty
    elif mood == 'clue':
        p.line([(cx + 118, cy - 18), (cx + 166, cy - 66)], lw=7)
        p.shape([(cx + 158, cy - 62), (cx + 212, cy - 126), (cx + 222, cy - 118), (cx + 170, cy - 52)], '#c9a46a', lw=5)  # brush handle
        p.shape([(cx + 208, cy - 120), (cx + 236, cy - 152), (cx + 240, cy - 130), (cx + 220, cy - 110)], '#1f8f8a', lw=5)  # wet tip
        p.line(bez((cx - 118, cy + 10), (cx - 160, cy + 40), (cx - 150, cy + 92)), lw=7)
    else:
        p.line([(cx - 116, cy - 14), (cx - 170, cy - 100)], lw=7); p.line([(cx + 120, cy - 14), (cx + 172, cy - 100)], lw=7)
        for (x, y, rr, c) in [(cx - 150, cy - 156, 13, '#d8322a'), (cx - 10, cy - 172, 10, '#e8b420'), (cx + 144, cy - 158, 12, '#4aa8e8')]:
            p.shape(arc(x, y, rr, rr), c, lw=5)
    legy = cy + 100
    if mood == 'cheer':
        p.line([(cx - 40, legy), (cx - 66, legy + 66)], lw=7); p.line([(cx + 40, legy), (cx + 72, legy + 60)], lw=7)
    else:
        p.line([(cx - 40, legy), (cx - 46, legy + 76)], lw=7); p.line([(cx + 40, legy), (cx + 44, legy + 76)], lw=7)
    # body: a kidney-shaped palette with a thumb notch
    body = chain(bez((cx - 120, cy - 30), (cx - 110, cy - 120), (cx + 10, cy - 116)), bez((cx + 10, cy - 116), (cx + 130, cy - 110), (cx + 128, cy - 6)),
                 bez((cx + 128, cy - 6), (cx + 124, cy + 106), (cx + 10, cy + 108)), bez((cx + 10, cy + 108), (cx - 50, cy + 110), (cx - 64, cy + 64)),
                 bez((cx - 64, cy + 64), (cx - 60, cy + 22), (cx - 92, cy + 26)), bez((cx - 92, cy + 26), (cx - 128, cy + 30), (cx - 120, cy - 30)))
    p.shape(rot(body), WHITE, off=(0, 0))
    p.shape(rot(arc(cx - 84, cy - 26, 12, 11)), None, lw=5.5)  # thumb hole: a ring (stays see-through-looking on any bg)
    spots = [(cx - 36, cy - 72, 18), (cx + 18, cy - 82, 17), (cx + 72, cy - 62, 18), (cx + 94, cy - 6, 17), (cx + 74, cy + 50, 17)]
    for (x, y, rr), c in zip(spots, DABS):
        q = rot([(x, y)])[0]; p.shape(arc(q[0], q[1], rr * 1.1, rr * .9, rot=p.rnd.uniform(0, 180)), c, lw=0)
    # face: two dots and a line
    (ex, ey), (fx, fy) = rot([(cx - 4, cy + 10), (cx + 40, cy + 10)])
    if mood == 'think':
        p.dot(ex + 5, ey - 6, 6.5); p.dot(fx + 5, fy - 6, 6.5)
        p.line(rot([(cx + 6, cy + 42), (cx + 32, cy + 38)]), lw=6)
    elif mood == 'clue':
        p.dot(ex, ey, 6.5); p.line(rot([(cx + 30, cy + 10), (cx + 50, cy + 8)]), lw=6)  # a wink
        p.line(rot(bez((cx + 2, cy + 32), (cx + 18, cy + 48), (cx + 38, cy + 30))), lw=6)
    else:
        p.line(rot(bez((cx - 16, cy + 14), (cx - 4, cy), (cx + 8, cy + 14))), lw=6)
        p.line(rot(bez((cx + 28, cy + 14), (cx + 40, cy), (cx + 52, cy + 14))), lw=6)
        p.shape(rot(bez((cx + 2, cy + 28), (cx + 20, cy + 66), (cx + 40, cy + 28)) + [(cx + 2, cy + 28)]), '#d8322a', lw=6)
    return p


# ---------- swatch grids ----------
def swatch(p, x, y, s, c):
    j = lambda: p.rnd.uniform(-1.8, 1.8)  # hand-cut paper chips, not a colour picker
    p.fill([(x + j(), y + j()), (x + s + j(), y + j()), (x + s + j(), y + s + j()), (x + j(), y + s + j())], c)


def place(p, parts, x, y, sc):
    p.raw('<g transform="translate(%.1f %.1f) scale(%.3f)">%s</g>' % (x, y, sc, parts.inner()))


def cover():
    p = Pic(1280, 720, seed=11, lw=5, bg=PAPER)
    s, g = 32, 6; cols, rows = 18, 14; x0 = 1280 - 84 - cols * (s + g); y0 = (720 - rows * (s + g)) // 2 + 3
    pick = (7, 6)
    for r in range(rows):
        for c in range(cols):
            swatch(p, x0 + c * (s + g), y0 + r * (s + g), s, board(round(c * (COLS - 1) / (cols - 1)), round(1 + r * (ROWS - 2) / (rows - 1))))
    px, py = x0 + pick[0] * (s + g) + s / 2, y0 + pick[1] * (s + g) + s / 2
    p.fill([(px - s / 2 - 4, py - s / 2 - 4), (px + s / 2 + 4, py - s / 2 - 4), (px + s / 2 + 4, py + s / 2 + 4), (px - s / 2 - 4, py + s / 2 + 4)], PAPER)
    swatch(p, px - s / 2, py - s / 2, s, board(round(pick[0] * (COLS - 1) / (cols - 1)), round(1 + pick[1] * (ROWS - 2) / (rows - 1))))
    p.shape(arc(px, py, 34, 31, a0=-80, a1=292, rot=-14), None, closed=False, lw=5.5)  # the picked colour: one hand-drawn loop
    sc = 1.15; place(p, pawn_parts('beret', lw=7, seed=5), 250 - 128 * sc, 520 - 240 * sc, sc)  # the player, alone on the paper
    return p.svg()


def scene():
    p = Pic(1280, 720, seed=21, lw=5, bg=PAPER)
    s, g = 30, 5; cols, rows = 22, 13; x0 = 1280 - 90 - cols * (s + g); y0 = (720 - rows * (s + g)) // 2 + 10
    for r in range(rows):
        for c in range(cols):
            swatch(p, x0 + c * (s + g), y0 + r * (s + g), s, board(round(c * (COLS - 1) / (cols - 1)), round(1 + r * (ROWS - 2) / (rows - 1))))
    tc, tr = 14, 6  # the target colour and its 3x3 scoring frame
    fx, fy = x0 + (tc - 1) * (s + g) - 7, y0 + (tr - 1) * (s + g) - 7; fw = 3 * (s + g) + 9
    p.shape([(fx, fy), (fx + fw, fy), (fx + fw, fy + fw), (fx, fy + fw)], None, lw=4.5)
    for (hat, c, r) in [('bowler', 15, 7), ('cap', 11, 4), ('bobble', 18, 9)]:
        x, y = x0 + c * (s + g) + s / 2, y0 + r * (s + g) + s / 2; sc = .4
        place(p, pawn_parts(hat, lw=9), x - 128 * sc, y - 236 * sc, sc)
    place(p, mascot_parts('clue'), 40, 170, .8)
    return p.svg()


def bg():
    p = Pic(1920, 1080, seed=31, lw=3, bg=PAPER)
    for x in range(64, 1920, 64): p.raw('<path d="M%d 0 V1080" stroke="#1d1d1b" stroke-opacity=".05" stroke-width="1.3"/>' % x)
    for y in range(64, 1080, 64): p.raw('<path d="M0 %d H1920" stroke="#1d1d1b" stroke-opacity=".05" stroke-width="1.3"/>' % y)
    for i, (c, r) in enumerate([(0, 6), (5, 7), (9, 7), (14, 8), (19, 8), (24, 9)]):  # a row of chips in the bottom-left margin
        swatch(p, 64 + i * 48, 1080 - 64 - 40, 40, board(c, r))
    return p.svg()


def main():
    want = set(sys.argv[1:]); go = lambda n: not want or n in want
    for h in HAT:
        if go('pawn-' + h) and os.path.exists(os.path.join(HERE, 'pawn-' + h + '.webp')):
            q = pawn_parts(h); fit = Pic(256, 256, 0, 0); place(fit, q, 128 - 128 * .84, 252 - 244 * .84, .84)
            render(fit.svg(), os.path.join(HERE, 'pawn-' + h + '.webp'), (256, 256))
    for m in ('think', 'clue', 'cheer'):
        if go('mascot-' + m):
            fit = Pic(448, 448, 0, 0); place(fit, mascot_parts(m), 224 - 224 * .8, 236 - 236 * .8, .8)
            render(fit.svg(), os.path.join(HERE, 'mascot-' + m + '.webp'), (448, 448))
    if go('cover'): render(cover(), os.path.join(HERE, 'cover.webp'), (1280, 720), True)
    if go('scene'): render(scene(), os.path.join(HERE, 'scene.webp'), (1280, 720), True)
    if go('bg'): render(bg(), os.path.join(HERE, 'bg.webp'), (1920, 1080), True)


if __name__ == '__main__':
    main()
