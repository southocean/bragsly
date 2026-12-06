"""Going Gone placeholder cover, drawn in code (no image generation): art deco marquetry (docs/games/going.md, Art direction).
One absurd lot on a stepped plinth: a taxidermy walrus bust in a bowler hat, three-quarter view, cut flat at the chest and
standing on the top step, off-centre right, with a blank brass lot tag on a string; a single brass coin beside it; a half-sunburst inlay rising from the lower-left corner in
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
    # the lot: a walrus bust cut flat at the chest, standing on the top step on a low socle (the taxidermist's mount),
    # three-quarter view to the left, wholly inside the frame
    BX = 1235                                   # the bust's centre line
    p.append('<rect x="%d" y="606" width="330" height="34" fill="%s" %s/>' % (BX - 165, WOOD1, S))
    # the chest, cut flat along the socle
    p.append('<path d="M%d 606 C%d 540 %d 470 %d 452 L%d 452 C%d 470 %d 540 %d 606 Z" fill="%s" %s/>' % (
        BX - 150, BX - 150, BX - 120, BX - 70, BX + 80, BX + 130, BX + 150, BX + 150, WOOD2, S))
    # the head
    p.append('<path d="M%d 330 C%d 228 %d 175 %d 178 C%d 182 %d 245 %d 330 C%d 398 %d 440 %d 452 L%d 452 C%d 440 %d 398 %d 330 Z" fill="%s" %s/>' % (
        BX - 140, BX - 140, BX - 60, BX + 20, BX + 110, BX + 160, BX + 155, BX + 150, BX + 105, BX + 40, BX - 80, BX - 120, BX - 140, BX - 140, WOOD2, S))
    # the muzzle: two lobes in a lighter veneer, whisker pits as ebony dots in rows
    L1, L2 = (BX - 70, 382), (BX + 42, 388)
    p.append('<circle cx="%d" cy="%d" r="66" fill="%s" %s/>' % (L1[0], L1[1], WOOD3, S))
    p.append('<circle cx="%d" cy="%d" r="70" fill="%s" %s/>' % (L2[0], L2[1], WOOD3, S))
    for (mx, my) in (L1, L2):
        for r_, k in ((30, 5), (48, 6)):
            for j in range(k):
                a_ = math.radians(200 + j * (140 / (k - 1)))
                p.append('<circle cx="%.1f" cy="%.1f" r="3.6" fill="%s"/>' % (mx + r_ * math.cos(a_) * 0.9, my - r_ * math.sin(a_) * 0.55 + 16, EBONY))
    p.append('<ellipse cx="%d" cy="326" rx="30" ry="14" fill="%s"/>' % (BX - 14, EBONY))
    # the tusks: ivory, straight down over the chest, ending above the socle (the near one a little longer)
    p.append('<path d="M%d 436 L%d 436 L%d 568 Z" fill="%s" stroke="%s" stroke-width="3" stroke-linejoin="round"/>' % (BX - 88, BX - 56, BX - 72, IVORY, EBONY))
    p.append('<path d="M%d 444 L%d 444 L%d 590 Z" fill="%s" stroke="%s" stroke-width="3" stroke-linejoin="round"/>' % (BX + 22, BX + 60, BX + 44, IVORY, EBONY))
    # the eyes, deadpan: small and half-lidded, the far one smaller
    for (ex, ey, er) in ((BX - 82, 262, 11), (BX + 64, 256, 9)):
        p.append('<circle cx="%d" cy="%d" r="%d" fill="%s"/>' % (ex, ey, er, EBONY))
        p.append('<rect x="%d" y="%d" width="%d" height="%d" fill="%s"/>' % (ex - er - 2, ey - er - 2, 2 * er + 4, er + 1, WOOD2))
        p.append('<path d="M%d %d H%d" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % (ex - er - 3, ey - 1, ex + er + 3, EBONY))
    # the bowler hat, small, perched and tipped forward: ebony dome and brim, a brass band
    p.append('<g transform="rotate(-9 %d 178)">' % (BX + 8))
    p.append('<ellipse cx="%d" cy="186" rx="104" ry="18" fill="%s" stroke="%s" stroke-width="3"/>' % (BX + 8, EBONY, IVORY))
    p.append('<path d="M%d 182 C%d 100 %d 100 %d 182 Z" fill="%s" stroke="%s" stroke-width="3" stroke-linejoin="round"/>' % (BX - 66, BX - 66, BX + 82, BX + 82, EBONY, IVORY))
    p.append('<path d="M%d 162 L%d 162 L%d 179 L%d 179 Z" fill="%s"/>' % (BX - 64, BX + 80, BX + 82, BX - 66, BRASS))
    p.append('</g>')
    # the lot tag: a blank brass tag on a string round the neck (the one auction cue that reads small; no number, no text)
    TX, TY = BX + 92, 500
    p.append('<path d="M%d 452 Q%d 470 %d %d" fill="none" stroke="%s" stroke-width="3"/>' % (BX + 70, BX + 100, TX + 4, TY + 2, IVORY))
    p.append('<g transform="rotate(10 %d %d)">' % (TX + 30, TY + 24))
    p.append('<path d="M%d %d L%d %d L%d %d L%d %d L%d %d Z" fill="%s" stroke="%s" stroke-width="3" stroke-linejoin="round"/>' % (
        TX, TY + 12, TX + 14, TY, TX + 64, TY, TX + 64, TY + 46, TX + 14, TY + 46, BRASS, EBONY))
    p.append('<rect x="%d" y="%d" width="40" height="34" fill="none" stroke="%s" stroke-width="2.5"/>' % (TX + 18, TY + 6, BRASS2))
    p.append('<circle cx="%d" cy="%d" r="5" fill="%s" stroke="%s" stroke-width="2"/>' % (TX + 9, TY + 23, WALL, EBONY))
    p.append('</g>')
    # one brass coin on the top step beside the bust, a flat disc seen edge-on with a stepped rim
    CX = BX - 210
    p.append('<ellipse cx="%d" cy="634" rx="40" ry="11" fill="%s" stroke="%s" stroke-width="3"/>' % (CX, BRASS2, EBONY))
    p.append('<ellipse cx="%d" cy="628" rx="40" ry="11" fill="%s" stroke="%s" stroke-width="3"/>' % (CX, BRASS, EBONY))
    p.append('<ellipse cx="%d" cy="628" rx="27" ry="6.5" fill="none" stroke="%s" stroke-width="2.5"/>' % (CX, BRASS2))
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
