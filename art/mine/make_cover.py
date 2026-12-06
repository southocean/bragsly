"""Mine! placeholder cover, drawn in code (no image generation): the moment of spotting (docs/games/mine.md, Art direction).
One flat Isotype pointing hand in ink enters from the lower left, its fingertip on the rubber duck of a big tilted chalk disc
cropped by the right edge; the disc shows four big pictograms only (duck, umbrella, key, passport). Saffron field, one
hard-edged offset shadow under the disc, nothing else: no text, no gradients, no glow, no gloss.
The symbols and the hand come from games/mine/symbols.js (via node), so the cover matches the game.
Writes art/mine/src/cover.svg and renders it with headless Edge (2x, then downscaled) to art/mine/cover.webp.
Run: python art/mine/make_cover.py
"""
import json, os, subprocess, tempfile, time
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
W, H = 1536, 864

js = ("const A=require(process.argv[1]);process.stdout.write(JSON.stringify({INK:A.INK,CHALK:A.CHALK,HAND:A.HAND,"
      "ink:A.INKOF,k:Object.fromEntries(A.KEYS.map(k=>[k,A.inner(k)]))}))")
D = json.loads(subprocess.run(['node', '-e', js, os.path.join(ROOT, 'games', 'mine', 'symbols.js')], capture_output=True, text=True, check=True).stdout)
INK, CHALK = D['INK'], D['CHALK']
SAFFRON, SHADOW = INK['s'], '#D9901C'


def sym(k, x, y, size, rot):
    """One symbol centred at x,y, size px across (its 84-unit box), turned rot degrees, in its own ink."""
    s = size / 84.0
    return '<g transform="translate(%g %g) rotate(%g) scale(%g) translate(-50 -50)" fill="%s" color="%s">%s</g>' % (
        x, y, rot, s, INK[D['ink'][k]], INK[D['ink'][k]], D['k'][k])


def cover():
    p = ['<rect width="%d" height="%d" fill="%s"/>' % (W, H, SAFFRON)]
    # the big claim disc, cropped right, a hard offset shadow under it (paper on a counter)
    cx, cy, R, tilt = 1170, 452, 500, -14
    p.append('<circle cx="%d" cy="%d" r="%d" fill="%s"/>' % (cx + 22, cy + 26, R, SHADOW))
    p.append('<circle cx="%d" cy="%d" r="%d" fill="%s" stroke="%s" stroke-width="22"/>' % (cx, cy, R, CHALK, INK['k']))
    # four big pictograms at different sizes and angles, each in its own packing circle; the duck nearest the hand
    g = ['<g transform="rotate(%g %d %d)">' % (tilt, cx, cy)]
    g.append(sym('duck', 930, 470, 270, 8))
    g.append(sym('umbrella', 1150, 210, 220, -18))
    g.append(sym('key', 1260, 520, 190, 32))
    g.append(sym('passport', 1060, 730, 190, -8))
    g.append('</g>')
    p += g
    # the hand: an Isotype mitten-hand drawn in the symbols' hand (rounded bars and blocks, chalk cuts for the folded fingers),
    # built pointing along +x with the fingertip at the origin, then turned up-right so the fingertip rests on the duck
    tipx, tipy, a = 872, 566, -27
    K, C = INK['k'], CHALK
    h = ['<g transform="translate(%g %g) rotate(%g) scale(1.25)">' % (tipx, tipy, a)]
    h.append('<rect x="-1100" y="-6" width="790" height="132" fill="%s"/>' % K)                      # the arm, off the lower-left edge
    h.append('<rect x="-360" y="-30" width="200" height="164" rx="56" fill="%s"/>' % K)               # the fist
    h.append('<rect x="-230" y="-24" width="230" height="48" rx="24" fill="%s"/>' % K)                # the pointing finger
    h.append('<rect x="-300" y="-58" width="128" height="46" rx="23" fill="%s"/>' % K)                # the thumb, over the fist
    h.append('<rect x="-286" y="-14" width="104" height="9" rx="4.5" fill="%s"/>' % C)                # thumb from finger
    for y in (44, 82):                                                                                # the folded fingers
        h.append('<rect x="-214" y="%d" width="60" height="9" rx="4.5" fill="%s"/>' % (y, C))
    h.append('<rect x="-372" y="-6" width="11" height="132" fill="%s"/>' % C)                         # the cuff line
    h.append('</g>')
    p += h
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
