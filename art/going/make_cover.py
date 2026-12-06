"""Sold! placeholder cover, drawn in code (no image generation): art deco marquetry (docs/games/going.md, Art direction).
One absurd lot on a stepped plinth: a gilded garden gnome on a low socle, deadpan, standing on the top step, off-centre
right, with a blank brass lot tag on an ebony string from his hat tip; a single brass coin beside it; a half-sunburst inlay rising from the lower-left corner in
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
    # the lot: a gilded garden gnome on a low socle on the top step, deadpan, a little too proud of himself;
    # the blank brass lot tag hangs from the tip of his hat (no ivory, no taxidermy: a harmless absurd lot)
    BX = 1235                                   # the gnome's centre line
    # the gnome is the gag: drawn a size up from the socle's foot so he outweighs the sunburst at thumbnail size
    p.append('<g transform="translate(%d 640) scale(1.22) translate(%d -640)">' % (BX, -BX))
    p.append('<rect x="%d" y="606" width="300" height="34" fill="%s" %s/>' % (BX - 150, WOOD1, S))
    # boots, peeping out under the coat
    for bx in (BX - 50, BX + 50):
        p.append('<ellipse cx="%d" cy="600" rx="44" ry="14" fill="%s" stroke="%s" stroke-width="3"/>' % (bx, EBONY, IVORY))
    # the coat: a gilded bell, flat facets in two golds
    p.append('<path d="M%d 596 C%d 540 %d 480 %d 452 L%d 452 C%d 480 %d 540 %d 596 Z" fill="%s" %s/>' % (
        BX - 118, BX - 116, BX - 92, BX - 70, BX + 70, BX + 92, BX + 116, BX + 118, BRASS2, S))
    p.append('<path d="M%d 596 L%d 470 L%d 470 L%d 596 Z" fill="%s"/>' % (BX - 30, BX - 12, BX + 12, BX + 30, BRASS))
    # the belt and its buckle
    p.append('<path d="M%d 540 L%d 540 L%d 562 L%d 562 Z" fill="%s" %s/>' % (BX - 104, BX + 104, BX + 110, BX - 110, EBONY, S))
    p.append('<rect x="%d" y="537" width="34" height="28" fill="none" stroke="%s" stroke-width="5"/>' % (BX - 17, BRASS))
    # arms folded on the belly, mittens meeting
    p.append('<path d="M%d 478 C%d 500 %d 520 %d 524" fill="none" stroke="%s" stroke-width="26" stroke-linecap="round"/>' % (BX - 84, BX - 70, BX - 40, BX - 14, BRASS))
    p.append('<path d="M%d 478 C%d 500 %d 520 %d 524" fill="none" stroke="%s" stroke-width="26" stroke-linecap="round"/>' % (BX + 84, BX + 70, BX + 40, BX + 14, BRASS))
    p.append('<circle cx="%d" cy="522" r="17" fill="%s" %s/>' % (BX, BRASS2, S))
    # the beard: a big gilded spade over the chest, combed in straight grooves
    p.append('<path d="M%d 380 C%d 450 %d 500 %d 520 C%d 500 %d 450 %d 380 Z" fill="%s" %s/>' % (
        BX - 72, BX - 74, BX - 30, BX, BX + 30, BX + 74, BX + 72, BRASS, S))
    for gx in (-40, -14, 14, 40):
        p.append('<path d="M%d 418 L%d %d" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % (BX + gx, BX + gx * 0.55, 486 - abs(gx) * 0.6, BRASS2))
    # the face: a round gilded face, cheeks, a big nose, deadpan half-lidded eyes
    p.append('<circle cx="%d" cy="372" r="56" fill="%s" %s/>' % (BX, BRASS, S))
    for (ex, ey, er) in ((BX - 24, 362, 9), (BX + 24, 362, 9)):
        p.append('<circle cx="%d" cy="%d" r="%d" fill="%s"/>' % (ex, ey, er, EBONY))
        p.append('<rect x="%d" y="%d" width="%d" height="%d" fill="%s"/>' % (ex - er - 2, ey - er - 2, 2 * er + 4, er + 1, BRASS))
        p.append('<path d="M%d %d H%d" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % (ex - er - 3, ey - 1, ex + er + 3, EBONY))
    p.append('<ellipse cx="%d" cy="392" rx="20" ry="17" fill="%s" %s/>' % (BX, BRASS2, S))
    # the moustache, a flat deco double wave over the beard
    p.append('<path d="M%d 410 C%d 398 %d 398 %d 414 C%d 398 %d 398 %d 410 C%d 424 %d 426 %d 418 C%d 426 %d 424 %d 410 Z" fill="%s" %s/>' % (
        BX - 50, BX - 30, BX - 10, BX, BX + 10, BX + 30, BX + 50, BX + 34, BX + 14, BX, BX - 14, BX - 34, BX - 50, BRASS2, S))
    # the hat: a tall ebony cone, tip flopping to the right, a brass band
    p.append('<path d="M%d 332 C%d 260 %d 200 %d 168 C%d 182 %d 196 %d 214 C%d 250 %d 290 %d 332 Z" fill="%s" stroke="%s" stroke-width="3" stroke-linejoin="round"/>' % (
        BX - 82, BX - 60, BX - 4, BX + 64, BX + 98, BX + 118, BX + 128, BX + 60, BX + 74, BX + 82, EBONY, IVORY))
    p.append('<path d="M%d 318 L%d 318 L%d 336 L%d 336 Z" fill="%s"/>' % (BX - 78, BX + 78, BX + 84, BX - 84, BRASS))
    # the lot tag: a blank brass tag on a thin ebony string from the hat's tip (no number, no text)
    TX, TY = BX + 112, 262
    p.append('<path d="M%d 214 Q%d 236 %d %d" fill="none" stroke="%s" stroke-width="3.5" stroke-linecap="round"/>' % (BX + 126, BX + 132, TX + 9, TY + 23, EBONY))
    p.append('<g transform="rotate(80 %d %d)">' % (TX + 9, TY + 23))
    p.append('<path d="M%d %d L%d %d L%d %d L%d %d L%d %d Z" fill="%s" stroke="%s" stroke-width="3" stroke-linejoin="round"/>' % (
        TX, TY + 12, TX + 14, TY, TX + 64, TY, TX + 64, TY + 46, TX + 14, TY + 46, BRASS, EBONY))
    p.append('<rect x="%d" y="%d" width="40" height="34" fill="none" stroke="%s" stroke-width="2.5"/>' % (TX + 18, TY + 6, BRASS2))
    p.append('<circle cx="%d" cy="%d" r="5" fill="%s" stroke="%s" stroke-width="2"/>' % (TX + 9, TY + 23, WALL, EBONY))
    p.append('</g>')
    p.append('</g>')
    # one brass coin on the top step beside the bust, a flat disc seen edge-on with a stepped rim
    CX = BX - 250
    p.append('<ellipse cx="%d" cy="630" rx="56" ry="15" fill="%s" stroke="%s" stroke-width="3"/>' % (CX, BRASS2, EBONY))
    p.append('<ellipse cx="%d" cy="622" rx="56" ry="15" fill="%s" stroke="%s" stroke-width="3"/>' % (CX, BRASS, EBONY))
    p.append('<ellipse cx="%d" cy="622" rx="38" ry="9" fill="none" stroke="%s" stroke-width="2.5"/>' % (CX, BRASS2))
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
