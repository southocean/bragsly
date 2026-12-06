"""Sure Thing art, drawn in code (placeholder cover until the painted one lands).
Art direction: docs/games/surething.md "## Art direction": 1960s TV title card, mid-century cut paper, flat screen-print
colour, four inks (studio teal, tangerine, warm cream, chocolate ink), one hard offset shadow, a little halftone, no glow.
Writes art/surething/src/cover.svg and renders it with headless Edge (2x, then downscaled) to art/surething/cover.webp.
Run: python art/surething/make_surething.py
"""
import os, subprocess, tempfile, random
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
TEAL, TANG, CREAM, INK = '#1F6E6E', '#EE8A2A', '#F3E9D2', '#2A1C14'
SIDE, SHADOW, DOT = '#4A3325', '#185A5A', '#1A6262'


def star(cx, cy, r, seed=3):
    """A five-point star with slightly uneven points, like one cut with scissors."""
    import math
    rnd = random.Random(seed)
    pts = []
    for k in range(10):
        a = -math.pi / 2 + k * math.pi / 5 + rnd.uniform(-0.03, 0.03)
        rr = (r if k % 2 == 0 else r * 0.47) * rnd.uniform(0.96, 1.03)
        pts.append('%.1f,%.1f' % (cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return 'M' + ' L'.join(pts) + ' Z'


def halftone(x0, y0, w, h, step, rmax, fade):
    """A patch of screen-print dots that shrink away from one corner (fade: 'tl' top-left)."""
    out = []
    for j in range(int(h / step) + 1):
        for i in range(int(w / step) + 1):
            x, y = x0 + i * step + (step / 2 if j % 2 else 0), y0 + j * step
            d = ((i * step) ** 2 + (j * step) ** 2) ** 0.5 / ((w ** 2 + h ** 2) ** 0.5)
            r = rmax * max(0.0, 1 - d * 1.35)
            if r > 0.8:
                out.append('<circle cx="%.1f" cy="%.1f" r="%.1f"/>' % (x, y, r))
    return ''.join(out)


def tv_set(dx=0, dy=0, shadow=False):
    """The 1960s cabinet set, turned three-quarters (its side shows on the right), on thin splayed legs."""
    c = SHADOW if shadow else None
    f = lambda col: c or col
    g = ['<g transform="translate(%d,%d)">' % (dx, dy)]
    # legs first (behind the cabinet)
    for x1, y1, x2, y2 in [(748, 612, 712, 772), (1078, 606, 1112, 762), (1172, 572, 1206, 712)]:
        g.append('<path d="M%d,%d L%d,%d" stroke="%s" stroke-width="13" stroke-linecap="round" fill="none"/>' % (x1, y1, x2, y2, f(INK)))
    # rabbit ears
    g.append('<path d="M928,312 L846,150 M934,312 L1018,132" stroke="%s" stroke-width="7" stroke-linecap="round" fill="none"/>' % f(INK))
    if not shadow:
        g.append('<circle cx="846" cy="150" r="11" fill="%s"/><circle cx="1018" cy="132" r="11" fill="%s"/>' % (CREAM, CREAM))
    g.append('<path d="M890,318 Q931,282 972,320 Z" fill="%s"/>' % f(INK))
    # the side (depth) and the front of the cabinet
    g.append('<path d="M1108,322 L1186,349 Q1196,352 1196,362 L1196,566 Q1196,576 1186,579 L1108,604 Z" fill="%s"/>' % f(SIDE))
    g.append('<path d="M718,300 L1094,316 Q1112,317 1112,334 L1112,590 Q1112,606 1095,607 L718,624 Q700,625 700,607 L700,318 Q700,300 718,300 Z" fill="%s"/>' % f(INK))
    if not shadow:
        # the cream bezel and the tangerine screen (a rounded CRT shape), the star on it
        g.append('<rect x="726" y="330" width="270" height="262" rx="54" fill="%s"/>' % CREAM)
        g.append('<rect x="740" y="344" width="242" height="234" rx="44" fill="%s"/>' % TANG)
        g.append('<path d="%s" fill="%s"/>' % (star(861, 466, 84), CREAM))
        # speaker grille and two knobs
        for k in range(5):
            y = 362 + k * 17
            g.append('<path d="M1024,%d L1084,%d" stroke="%s" stroke-width="6" stroke-linecap="round"/>' % (y, y + 1, CREAM))
        g.append('<circle cx="1054" cy="498" r="23" fill="%s"/><path d="M1054,498 L1066,482" stroke="%s" stroke-width="5" stroke-linecap="round"/>' % (TANG, INK))
        g.append('<circle cx="1054" cy="556" r="16" fill="%s"/><path d="M1054,556 L1046,544" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % (CREAM, INK))
    g.append('</g>')
    return ''.join(g)


def cover():
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 864" width="1536" height="864">'
            '<defs><filter id="cut" x="-0.05" y="-0.05" width="1.1" height="1.1">'
            '<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4"/>'
            '<feDisplacementMap in="SourceGraphic" scale="4"/></filter></defs>'
            + '<rect width="1536" height="864" fill="%s"/>' % TEAL +
            '<g fill="%s">%s</g>' % (DOT, halftone(40, 40, 520, 360, 26, 7.5, 'tl')) +
            '<g filter="url(#cut)">' + tv_set(24, 24, shadow=True) + tv_set() + '</g></svg>')


def render(svg, out, size):
    os.makedirs(SRC, exist_ok=True)
    name = os.path.splitext(os.path.basename(out))[0]
    open(os.path.join(SRC, name + '.svg'), 'w', encoding='utf-8').write(svg)
    W, H = size
    with tempfile.TemporaryDirectory() as td:
        html = os.path.join(td, 'p.html'); png = os.path.join(td, 'p.png')
        open(html, 'w', encoding='utf-8').write('<html><body style="margin:0">' + svg + '</body></html>')
        subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2',
                        '--window-size=%d,%d' % (W, H), '--screenshot=' + png, 'file:///' + html.replace('\\', '/')],
                       check=True, capture_output=True, timeout=120)
        im = Image.open(png).convert('RGB').resize((W, H), Image.LANCZOS)
    im.save(out, 'WEBP', quality=86, method=6)
    print('wrote', out, im.size)


if __name__ == '__main__':
    render(cover(), os.path.join(HERE, 'cover.webp'), (1536, 864))
