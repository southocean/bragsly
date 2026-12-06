"""Shell Out cover, drawn in code (no image generation): docs/games/shellout.md, Art direction.
A 1930s Grand Prix poster played straight: one Ruby snail at a low angle charging out of the lower right toward us, its shell
spiral turning like a wheel, eye stalks swept back by the speed; cream speed streaks run back to the upper left; plain poster
violet. Flat screen-print colour, one hard violet shadow, no outlines, no text, no gradients, no glow.
Writes art/shellout/src/cover.svg and renders it with headless Edge (2x, then downscaled) to art/shellout/cover.webp.
Run: python art/shellout/make_cover.py   (python art/shellout/make_cover.py <png> also writes a PNG copy there)
"""
import math, os, subprocess, sys, tempfile, time
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
W, H = 1536, 864
VIOLET, SHADOW, CREAM, CREAM2 = '#3B2D57', '#281D3D', '#F1E7D2', '#DCCDAE'
ROAD = '#31254A'
RUBY, RUBY2, BODY, BODY2, INK = '#E2472F', '#A82A17', '#C9A574', '#9E7C4E', '#2A2230'
VX, VY = 40, 330                     # where the streaks run back to


def f(x):
    return ('%.1f' % x).rstrip('0').rstrip('.')


def pts(ps):
    return ' '.join(f(x) + ' ' + f(y) for x, y in ps)


def streak(x0, y0, w0, k):
    """a wedge from (x0, y0), w0 thick, running back k of the way to the vanishing point and thinning to a point"""
    x1, y1 = x0 + (VX - x0) * k, y0 + (VY - y0) * k
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy)
    nx, ny = -dy / L * w0 / 2, dx / L * w0 / 2
    return '<path d="M%s L%s L%s Z" fill="%s"/>' % (pts([(x0 + nx, y0 + ny)]), pts([(x0 - nx, y0 - ny)]), pts([(x1, y1)]), CREAM)


def spiral(cx, cy, rx, ry, rot, turns, phase):
    d, N = '', 160
    c, s = math.cos(rot), math.sin(rot)
    for i in range(N + 1):
        t = i / N
        a = t * turns * math.pi * 2 + phase
        r = 0.06 + t * 0.8
        x, y = math.cos(a) * r * rx, math.sin(a) * r * ry
        d += ('L' if i else 'M') + f(cx + x * c - y * s) + ' ' + f(cy + x * s + y * c) + ' '
    return d


def cover():
    o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d">' % (W, H, W, H),
         '<rect width="%d" height="%d" fill="%s"/>' % (W, H, VIOLET),
         # the road, seen from the ground: a darker wedge from the far upper left to the full width of the bottom edge,
         # its edge lines and a dashed centre line running back to the vanishing point (the low angle of a Grand Prix bill)
         '<path d="M%d %d L1536 600 L1536 864 L420 864 Z" fill="%s"/>' % (VX, VY, ROAD),
         '<path d="M%d %d L420 864" stroke="%s" stroke-width="10" opacity=".5"/>' % (VX, VY, CREAM),
         '<path d="M%d %d L1536 600" stroke="%s" stroke-width="10" opacity=".5"/>' % (VX, VY, CREAM)]
    for i in range(7):
        t0, t1 = .1 + i * .13, .1 + i * .13 + .06 * (1 + i * .25)
        x0, y0 = VX + (980 - VX) * t0, VY + (864 - VY) * t0
        x1, y1 = VX + (980 - VX) * t1, VY + (864 - VY) * t1
        o.append('<path d="M%s L%s" stroke="%s" stroke-width="%s" stroke-linecap="butt" opacity=".55"/>' % (pts([(x0, y0)]), pts([(x1, y1)]), CREAM, f(3 + 14 * t1)))
    # the snail, tilted into a harder diagonal and pushed toward us (cropped by the frame)
    o.append('<g>')
    # speed streaks behind the snail (long and thin above, a few short ones low by the ground)
    for x0, y0, w0, k in [(760, 150, 20, .82), (660, 250, 12, .7), (640, 520, 30, .9), (700, 640, 14, .8),
                          (860, 740, 22, .86), (620, 380, 8, .55), (980, 810, 10, .7)]:
        o.append(streak(x0, y0, w0, k))
    # the one hard shadow: the snail's footprint thrown down and to the left
    o.append('<path d="M330 300 C520 420 900 640 1150 790 C1260 850 1430 870 1536 864 L1536 864 L1060 864 C860 760 560 560 330 300 Z" fill="%s"/>' % SHADOW)
    # the foot: thin at the back (far, up the road), wide at the front where the head rises
    o.append('<path d="M360 282 C520 352 760 470 980 586 C1080 640 1160 690 1210 738 L1250 820 C1100 800 960 760 820 690 C640 600 470 440 360 282 Z" fill="%s"/>' % BODY)
    o.append('<path d="M360 282 C470 440 640 600 820 690 C960 760 1100 800 1250 820 L1262 846 C1080 834 920 790 780 714 C600 616 450 452 360 282 Z" fill="%s"/>' % BODY2)
    # the shell: a tilted disc in Ruby, the spiral cut in the darker pass, spinning like a wheel
    cx, cy, rx, ry, rot = 840, 390, 244, 276, math.radians(-18)
    deg = f(math.degrees(rot))
    o.append('<ellipse cx="%s" cy="%s" rx="%s" ry="%s" transform="rotate(%s %s %s)" fill="%s"/>' % (cx + 14, cy + 22, rx, ry, deg, cx + 14, cy + 22, SHADOW))
    o.append('<ellipse cx="%s" cy="%s" rx="%s" ry="%s" transform="rotate(%s %s %s)" fill="%s"/>' % (cx, cy, rx, ry, deg, cx, cy, RUBY))
    o.append('<path d="%s" fill="none" stroke="%s" stroke-width="30" stroke-linecap="round"/>' % (spiral(cx, cy, rx, ry, rot, 2.7, 0.4), RUBY2))
    # the head and neck, rising at the front, leaning back into the speed
    o.append('<path d="M1120 770 C1110 650 1150 540 1230 490 C1300 446 1400 450 1446 520 C1492 590 1480 700 1440 790 C1420 836 1300 862 1210 846 C1160 836 1126 810 1120 770 Z" fill="%s"/>' % BODY)
    o.append('<path d="M1446 540 C1482 610 1478 710 1440 790 C1420 836 1300 862 1210 846 C1290 840 1380 810 1418 740 C1446 690 1456 610 1446 540 Z" fill="%s"/>' % BODY2)
    # eye stalks, swept back toward the vanishing point; the eyes ink
    for (x0, y0), (x1, y1), r in [((1262, 500), (1150, 214), 30), ((1372, 476), (1306, 160), 34)]:
        mx, my = (x0 + x1) / 2 + 40, (y0 + y1) / 2 + 20
        o.append('<path d="M%s Q%s %s" fill="none" stroke="%s" stroke-width="30" stroke-linecap="round"/>' % (pts([(x0, y0)]), pts([(mx, my)]), pts([(x1, y1)]), BODY))
        o.append('<circle cx="%s" cy="%s" r="%s" fill="%s"/>' % (f(x1), f(y1), r, INK))
        o.append('<circle cx="%s" cy="%s" r="%s" fill="%s"/>' % (f(x1 + r * .3), f(y1 - r * .3), f(r * .28), CREAM))
    # a determined mouth line
    o.append('<path d="M1360 700 C1390 712 1420 706 1440 690" fill="none" stroke="%s" stroke-width="9" stroke-linecap="round"/>' % INK)
    # dust kicked up at the front
    for x, y, r in [(1080, 838, 26), (1030, 812, 16), (1290, 860, 20), (990, 846, 11)]:
        o.append('<circle cx="%d" cy="%d" r="%d" fill="%s"/>' % (x, y, r, CREAM2))
    o.append('</g>')
    o.append('</svg>')
    return '\n'.join(o)


def shoot(html_body, w, h, png):
    td = tempfile.mkdtemp()
    html = os.path.join(td, 'p.html')
    open(html, 'w', encoding='utf-8').write('<html><body style="margin:0;overflow:hidden;background:%s">' % VIOLET + html_body + '</body></html>')
    pr = subprocess.Popen([EDGE, '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=2',
                           '--user-data-dir=' + os.path.join(td, 'prof'), '--window-size=%d,%d' % (w, h), '--screenshot=' + png,
                           'file:///' + html.replace(os.sep, '/')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(240):
        if os.path.exists(png) and os.path.getsize(png) > 0:
            time.sleep(1); break
        time.sleep(0.5)
    pr.kill()


def main():
    os.makedirs(os.path.join(HERE, 'src'), exist_ok=True)
    svg = cover()
    open(os.path.join(HERE, 'src', 'cover.svg'), 'w', encoding='utf-8').write(svg)
    png = os.path.join(tempfile.mkdtemp(), 'c.png')
    shoot(svg, W, H, png)
    im = Image.open(png).convert('RGB').resize((W, H), Image.LANCZOS)
    out = os.path.join(HERE, 'cover.webp')
    im.save(out, 'WEBP', quality=88, method=6)
    if len(sys.argv) > 1:
        im.save(sys.argv[1])
    print('cover.webp', im.size)


if __name__ == '__main__':
    main()
