"""Going Gone placeholder cover, drawn in code (no image generation): art deco marquetry (docs/games/going.md, Art direction).
One absurd lot on a stepped plinth: a taxidermy walrus bust in a bowler hat, three-quarter view, off-centre right and cropped
by the frame's edge; a single brass coin on the plinth's top step; a half-sunburst inlay rising from the lower-left corner in
two wood tones; plain macassar above. Every piece is one flat veneer tone with a faint even grain, joined to its neighbours by
thin ivory stringing. No text, no people, no gavel, no gradients, no glow, no gloss.
Writes art/going/src/cover.svg and renders it with headless Edge (2x, then downscaled) to art/going/cover.webp.
Run: python art/going/make_cover.py
"""
import math, os, subprocess, tempfile, time
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
W, H = 1536, 864
WALL, WALL2, IVORY, BRASS, BRASS2, SAGE, EBONY = '#4A2E1F', '#3D2619', '#EDE3CC', '#B8893A', '#8F6828', '#9DAA8C', '#1C1714'
WOOD1, WOOD2, WOOD3 = '#6B4429', '#8A5D3B', '#A97C52'
S = 'stroke="%s" stroke-width="3" stroke-linejoin="round"' % IVORY   # the ivory stringing between veneer pieces


def cover():
    p = []
    # the wall: one macassar field with a faint even grain (long horizontal fibres), framed by one ivory stringing line
    p.append('<defs><filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".004 .22" numOctaves="2" seed="7"/>'
             '<feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .13 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>')
    p.append('<rect width="%d" height="%d" fill="%s"/>' % (W, H, WALL))
    p.append('<rect width="%d" height="%d" fill="%s" filter="url(#grain)"/>' % (W, H, WALL))
    # the half-sunburst inlay from the lower-left corner: 12 even rays in two wood tones, a brass quarter-disc at its heart
    cx, cy, R = 30, H - 30, 470
    n = 12
    for i in range(n):
        a0, a1 = (math.pi / 2) * i / n, (math.pi / 2) * (i + 1) / n
        x0, y0, x1, y1 = cx + R * math.cos(a0), cy - R * math.sin(a0), cx + R * math.cos(a1), cy - R * math.sin(a1)
        p.append('<path d="M%d %d L%.1f %.1f A%d %d 0 0 0 %.1f %.1f Z" fill="%s" %s/>' % (cx, cy, x0, y0, R, R, x1, y1, WOOD1 if i % 2 else WOOD2, S))
    p.append('<path d="M%d %d L%d %d A150 150 0 0 1 %d %d Z" fill="%s" %s/>' % (cx, cy, cx, cy - 150, cx + 150, cy, BRASS, S))
    # the stepped plinth, off-centre right and cropped by the right edge: sage top, ebony, walnut
    p.append('<rect x="860" y="736" width="720" height="140" fill="%s" %s/>' % (WOOD1, S))
    p.append('<rect x="918" y="684" width="660" height="52" fill="%s" %s/>' % (EBONY, S))
    p.append('<rect x="972" y="640" width="610" height="44" fill="%s" %s/>' % (SAGE, S))
    # one brass coin on the top step, a flat disc seen edge-on with a stepped rim
    p.append('<ellipse cx="1030" cy="634" rx="40" ry="11" fill="%s" stroke="%s" stroke-width="3"/>' % (BRASS2, EBONY))
    p.append('<ellipse cx="1030" cy="628" rx="40" ry="11" fill="%s" stroke="%s" stroke-width="3"/>' % (BRASS, EBONY))
    p.append('<ellipse cx="1030" cy="628" rx="27" ry="6.5" fill="none" stroke="%s" stroke-width="2.5"/>' % BRASS2)
    # the walrus bust: shoulders on the top step, running off the right edge
    p.append('<path d="M1085 640 C1080 520 1150 430 1290 410 C1400 396 1520 400 1600 410 L1600 640 Z" fill="%s" %s/>' % (WOOD2, S))
    # a turned wooden socle under the shoulders (the taxidermist's mount)
    p.append('<rect x="1110" y="600" width="490" height="40" fill="%s" %s/>' % (WOOD1, S))
    # the head, three-quarter view to the left
    p.append('<path d="M1080 330 C1080 220 1170 165 1270 168 C1370 172 1430 240 1425 330 C1420 400 1370 440 1290 448 L1170 448 C1110 440 1080 395 1080 330 Z" fill="%s" %s/>' % (WOOD2, S))
    # the muzzle: two lobes in a lighter veneer, whisker pits as ebony dots in rows
    p.append('<circle cx="1150" cy="392" r="74" fill="%s" %s/>' % (WOOD3, S))
    p.append('<circle cx="1268" cy="398" r="78" fill="%s" %s/>' % (WOOD3, S))
    for (mx, my) in ((1150, 392), (1268, 398)):
        for r_, k in ((34, 5), (54, 6)):
            for j in range(k):
                a = math.radians(200 + j * (140 / (k - 1)))
                p.append('<circle cx="%.1f" cy="%.1f" r="4" fill="%s"/>' % (mx + r_ * math.cos(a) * 0.9, my - r_ * math.sin(a) * 0.55 + 18, EBONY))
    # the nose pad between the lobes
    p.append('<ellipse cx="1204" cy="330" rx="34" ry="16" fill="%s"/>' % EBONY)
    # the tusks: long, ivory, straight down past the socle (one nearer, a little longer)
    p.append('<path d="M1128 446 L1166 446 L1150 700 Z" fill="%s" stroke="%s" stroke-width="3" stroke-linejoin="round"/>' % (IVORY, EBONY))
    p.append('<path d="M1246 452 L1290 452 L1278 728 Z" fill="%s" stroke="%s" stroke-width="3" stroke-linejoin="round"/>' % (IVORY, EBONY))
    # the eyes, deadpan: small and half-lidded (a flat lid line across each), the far one smaller
    for (ex, ey, er) in ((1140, 262, 12), (1300, 254, 10)):
        p.append('<circle cx="%d" cy="%d" r="%d" fill="%s"/>' % (ex, ey, er, EBONY))
        p.append('<rect x="%d" y="%d" width="%d" height="%d" fill="%s"/>' % (ex - er - 2, ey - er - 2, 2 * er + 4, er + 1, WOOD2))
        p.append('<path d="M%d %d H%d" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % (ex - er - 3, ey - 1, ex + er + 3, EBONY))
    # the bowler hat, small, perched and tipped a little forward: ebony dome and brim, a brass band
    p.append('<g transform="rotate(-9 1262 168)">')
    p.append('<ellipse cx="1262" cy="176" rx="116" ry="20" fill="%s" stroke="%s" stroke-width="3"/>' % (EBONY, IVORY))
    p.append('<path d="M1180 172 C1180 82 1344 82 1344 172 Z" fill="%s" stroke="%s" stroke-width="3" stroke-linejoin="round"/>' % (EBONY, IVORY))
    p.append('<path d="M1182 150 L1342 150 L1344 168 L1180 168 Z" fill="%s"/>' % BRASS)
    p.append('</g>')
    # the frame: one ivory stringing line, inset (drawn last so the plinth and the bust run under it to the edge)
    p.append('<rect x="22" y="22" width="%d" height="%d" fill="none" stroke="%s" stroke-width="4"/>' % (W - 44, H - 44, IVORY))
    p.append('<path d="M0 0 H%d V%d H0 Z M22 22 V%d H%d V22 Z" fill="%s" fill-rule="evenodd"/>' % (W, H, H - 22, W - 22, WALL2))
    return '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">%s</svg>' % (W, H, W, H, ''.join(p))


def render(svg, out):
    os.makedirs(os.path.join(HERE, 'src'), exist_ok=True)
    open(os.path.join(HERE, 'src', 'cover.svg'), 'w', encoding='utf-8').write(svg)
    td = tempfile.mkdtemp()
    html = os.path.join(td, 'p.html'); png = os.path.join(td, 'p.png')
    open(html, 'w', encoding='utf-8').write('<html><body style="margin:0;overflow:hidden">' + svg + '</body></html>')
    # headless Edge sometimes writes the screenshot and then doesn't exit: wait for the file, then stop it
    pr = subprocess.Popen([EDGE, '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=2',
                           '--user-data-dir=' + os.path.join(td, 'prof'), '--window-size=%d,%d' % (W, H), '--screenshot=' + png,
                           'file:///' + html.replace(os.sep, '/')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(240):
        if os.path.exists(png) and os.path.getsize(png) > 0:
            time.sleep(1); break
        time.sleep(0.5)
    pr.kill()
    im = Image.open(png).convert('RGB').resize((W, H), Image.LANCZOS)
    im.save(out, 'WEBP', quality=88, method=6); print(os.path.basename(out), im.size)


if __name__ == '__main__':
    render(cover(), os.path.join(HERE, 'cover.webp'))
