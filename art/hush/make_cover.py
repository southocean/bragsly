"""Hush placeholder cover, drawn in code (no image generation): a sepia sheet after Turner's Liber Studiorum and Cozens's
blots (docs/games/hush.md, Art direction). A skein of greylag geese in a V crosses the upper right of a wide sheet of laid
paper, flying south; below, a flat northern marsh: a far shore as one flat strip of sepia wash, the marsh in grey-green
with paper-white channels, a clump of reeds in the near left. On the far shore a windmill: its sails are the only red.
Flat washes with hard, ragged, tide-lined edges (displacement only, no blur), brushed strokes. No sun, no mountains, no
border, no text, no glow.
Writes art/hush/src/cover.svg and renders it with headless Edge (2x, then downscaled) to art/hush/cover.webp.
Run: python art/hush/make_cover.py
"""
import os, random, subprocess, tempfile, time
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
W, H = 1536, 864
INK, WASH, WASH2, PAPER, SAGE, SAGE2, RED = '#3A2A1E', '#8A7B69', '#BFB3A2', '#F2EBDD', '#A9B59A', '#7D8C6E', '#B4432B'
GOOSEC, BILL = '#706253', '#D07A3A'   # a greylag: grey-brown head and neck, an orange bill (pass 2)

# the game's own goose (games/hush/ui.js GOOSE), 120 x 64, flying right
GOOSE = ('<path d="M68 30 C62 22 54 15 44 9 L40 7.5 L44 12 L39 12.5 L46 16 C52 22 57 27 60 31 Z" fill="{w2}" transform="{ft}"/>'
         '<path d="M37 33.6 C32 32.6 27.5 34 25 36.4 C29 37.6 33.5 37.4 37.5 36.2 Z" fill="{g}"/>'
         '<path d="M34 35 C40 27 62 25.5 80 29.5 C84 31 84.5 34 80.5 36 C64 41.5 46 41.2 34 35 Z" fill="{w}"/>'
         '<ellipse cx="38.5" cy="36.4" rx="3.2" ry="1.7" fill="{paper}"/>'
         '<path d="M79 31.2 C85 29.6 90 28 96 26.8" fill="none" stroke="{g}" stroke-width="5.2" stroke-linecap="round"/>'
         '<ellipse cx="99" cy="26.2" rx="5" ry="3.7" fill="{g}"/>'
         '<path d="M103 24.4 L112.5 26.4 L103.3 28.2 Z" fill="{bill}" stroke="{ink}" stroke-width=".6"/>'
         '<g transform="{wt}"><path d="M66 30 C58 24 46 18 28 13 L26 21 C36 25.5 46 30.5 52 35 Z" fill="{w}" opacity=".85"/>'
         '<path d="M29 13.2 L14 9.5 L22 14 L12.5 14.8 L21.5 17.6 L13.5 19.8 L22.5 21.2 L27 21.4 C28.5 18.6 29.6 15.8 29 13.2 Z" fill="{ink}" opacity=".88"/>'
         '<path d="M28 21.2 C37 25.5 46 30 52 34.6" fill="none" stroke="{ink}" stroke-width="1.5" opacity=".6" stroke-linecap="round"/></g>')


DOWN = 'matrix(1 0 0 -.8 0 54)'   # the wing mirrored under the shoulder line (y 30), a little shorter


def goose(wing):
    # a number: the wing's angle on the up-stroke; 'd': the down-stroke (the wing folded below the body)
    wt = DOWN if wing == 'd' else 'rotate(%d 62 30)' % wing
    ft = DOWN if wing == 'd' else 'rotate(%d 62 30)' % round(wing * .7)
    return GOOSE.format(w=WASH, w2=WASH2, ink=INK, paper=PAPER, wt=wt, ft=ft, g=GOOSEC, bill=BILL)


def cover():
    rnd = random.Random(11)
    p = ['<defs>' +
         ('<pattern id="laid" width="9" height="7" patternUnits="userSpaceOnUse"><rect width="9" height="7" fill="%s"/><path d="M0 6.5 H9" stroke="#E7DFCE" stroke-width=".7"/></pattern>' % PAPER) +
         '<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .5" numOctaves="2" seed="4"/>'
         '<feColorMatrix values="0 0 0 0 .3  0 0 0 0 .22  0 0 0 0 .15  0 0 0 .07 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>'
         # a flat wash: a ragged hard edge, a darker dried tide-line, the paper showing through a little. No blur.
         '<filter id="wash" x="-5%" y="-30%" width="110%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".012 .05" numOctaves="4" seed="8" result="n"/>'
         '<feDisplacementMap in="SourceGraphic" in2="n" scale="22" xChannelSelector="R" yChannelSelector="G" result="d"/>'
         '<feMorphology in="d" operator="erode" radius="2.4" result="e"/><feComposite in="d" in2="e" operator="out" result="rim"/>'
         '<feColorMatrix in="rim" values=".68 0 0 0 0  0 .68 0 0 0  0 0 .68 0 0  0 0 0 .85 0" result="rim2"/>'
         '<feTurbulence type="fractalNoise" baseFrequency=".25" numOctaves="3" seed="2" result="g"/><feColorMatrix in="g" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.6 1.15" result="ga"/>'
         '<feComposite in="d" in2="ga" operator="in" result="dg"/><feMerge><feMergeNode in="dg"/><feMergeNode in="rim2"/></feMerge></filter>'
         '<filter id="ink" x="-10%" y="-20%" width="120%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="n"/>'
         '<feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>'
         '<filter id="brush" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".03 .25" numOctaves="2" seed="6" result="n"/>'
         '<feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter>'
         '</defs>']
    p.append('<rect width="%d" height="%d" fill="url(#laid)"/>' % (W, H))
    p.append('<rect width="%d" height="%d" fill="%s" filter="url(#grain)"/>' % (W, H, PAPER))
    # the far shore: one long flat strip of sepia wash on the horizon
    p.append('<path d="M-40 640 L380 634 C600 630 800 638 1040 633 C1240 629 1400 636 1600 632 L1600 668 L-40 672 Z" fill="%s" opacity=".55" filter="url(#wash)"/>' % WASH)
    # the windmill on the far shore: sepia body and cap, the sails in the one red
    mx, my = 470, 640
    p.append('<g filter="url(#ink)"><path d="M%d %d L%d %d L%d %d L%d %d Z" fill="%s"/>' % (mx - 17, my, mx - 10, my - 70, mx + 10, my - 70, mx + 17, my, INK) +
             '<path d="M%d %d L%d %d L%d %d Z" fill="%s"/>' % (mx - 13, my - 70, mx, my - 88, mx + 13, my - 70, INK) +
             ''.join('<g transform="rotate(%d %d %d)"><path d="M%d %d V%d" stroke="%s" stroke-width="4" stroke-linecap="round"/><path d="M%d %d h9 v-40 h-9 Z" fill="none" stroke="%s" stroke-width="2.6"/>'
                     '<path d="M%d %d h9 M%d %d h9 M%d %d h9" stroke="%s" stroke-width="1.6"/></g>' % (a, mx, my - 78, mx, my - 78, my - 140, RED, mx + 1, my - 96, RED,
                                                                                                         mx + 1, my - 106, mx + 1, my - 116, mx + 1, my - 126, RED)
                     for a in (40, 130, 220, 310)) + '</g>')
    # the marsh: a grey-green flat to the bottom, two paper channels of open water through it
    p.append('<path d="M-40 672 C200 664 480 670 760 666 C1040 662 1300 670 1600 664 L1600 %d L-40 %d Z" fill="%s" opacity=".62" filter="url(#wash)"/>' % (H + 40, H + 40, SAGE))
    p.append('<path d="M-40 744 C260 736 540 742 820 738 C1100 734 1340 742 1600 736 L1600 %d L-40 %d Z" fill="%s" opacity=".38" filter="url(#wash)"/>' % (H + 40, H + 40, SAGE2))
    p.append('<path d="M640 704 C820 700 1000 703 1240 699 L1250 712 C1010 716 820 713 650 716 Z" fill="%s" filter="url(#wash)"/>' % PAPER)
    p.append('<path d="M180 790 C420 784 700 789 980 785 L986 797 C700 801 430 797 186 801 Z" fill="%s" opacity=".9" filter="url(#wash)"/>' % PAPER)
    # reeds in the near left: brushed strokes, a few seed heads
    reeds = []
    for k in range(17):
        x0 = 40 + k * 13 + rnd.uniform(-5, 5); h = rnd.uniform(170, 330); lean = rnd.uniform(-38, 24)
        reeds.append('<path d="M%.0f %d C%.0f %.0f %.0f %.0f %.0f %.0f" stroke-width="%.1f"/>' % (x0, H + 10, x0 + lean * .2, H - h * .4, x0 + lean * .7, H - h * .75, x0 + lean, H - h, rnd.uniform(2.2, 4.2)))
    heads = ''.join('<rect x="%.0f" y="%.0f" width="9" height="34" rx="4.5" transform="rotate(%d %.0f %.0f)"/>' % (x, y, a, x + 4, y + 17)
                    for x, y, a in ((86, 560, -4), (140, 600, 6), (198, 640, 10)))
    p.append('<g filter="url(#brush)" fill="none" stroke="%s" stroke-linecap="round" opacity=".85">%s</g>' % (INK, ''.join(reeds)))
    p.append('<g filter="url(#ink)" fill="%s" opacity=".9">%s</g>' % (INK, heads))
    # the skein: nine geese in a V, flying right and a little up, in the upper right; wings at different beats
    lx, ly, s = 1330, 230, 1.1
    birds = []
    for i in range(9):
        k = (i + 1) // 2; side = -1 if i % 2 else 1
        x = lx - k * 88 - rnd.uniform(-8, 8); y = ly + (side * k * 40 if i else 0) + k * 6 + rnd.uniform(-6, 6)
        birds.append((x, y, [-6, 'd', 14, 'd', 22, 0, 'd', 8, 'd'][i], s * [1, .93, 1.06, .97, 1.04, .9, 1.08, .95, 1.01][i], -7 + [0, -3, 2, 4, -2, 3, -4, 1, -1][i]))
    # no two geese one copy: each its own wing phase, size and tilt
    for x, y, wing, sc, rot in sorted(birds, key=lambda b: b[1]):
        p.append('<g transform="translate(%.0f %.0f) rotate(%d) scale(%.2f) translate(-60 -32)" filter="url(#ink)">%s</g>' % (x, y, rot, sc, goose(wing)))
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
