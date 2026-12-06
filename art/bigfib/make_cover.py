"""Big Fib placeholder cover, drawn in code (no image generation): a risograph zine poster of the alley at night.
The bins, lids, dice, cap and raccoon come from games/bigfib/art.js (via node), so the cover matches the game.
Two spot inks (Riso Blue, Sunflower) plus an Orange accent and Riso Black line; halftone dots and a slight
misregistration instead of shading. No gradients, no glow, no gloss.
Writes art/bigfib/src/cover.svg and renders it with headless Edge (2x, then downscaled) to art/bigfib/cover.webp.
Run: python art/bigfib/make_cover.py
"""
import json, os, subprocess, tempfile
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
W, H = 1536, 864

js = "const A=require(process.argv[1]);process.stdout.write(JSON.stringify({C:A.C,k:Object.fromEntries(A.KEYS.map(k=>[k,A.inner(k)]))}))"
data = json.loads(subprocess.run(['node', '-e', js, os.path.join(ROOT, 'games', 'bigfib', 'art.js')], capture_output=True, text=True, check=True).stdout)
C, K = data['C'], data['k']
BOX = {'bf-lid': (100, 50), 'bf-lidup': (100, 50), 'bf-bin': (100, 90), 'bf-cap': (40, 40), 'bf-back': (40, 40)}


def put(k, x, y, s, rot=0):
    """One art.js symbol centred at x,y, scaled s, turned rot degrees."""
    w, h = BOX.get(k, (40, 40) if k.startswith('bf-d') else (100, 80))
    return '<g transform="translate(%g %g) rotate(%g) scale(%g) translate(%g %g)">%s</g>' % (x, y, rot, s, -w / 2, -h / 2, K[k])


def cover():
    p = []
    # the night sky, Riso Blue with a halftone screen (the paper showing through)
    p.append('<defs><pattern id="ht" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">'
             '<circle cx="7" cy="7" r="1.9" fill="%s" opacity=".13"/></pattern>'
             '<pattern id="htd" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">'
             '<circle cx="5" cy="5" r="2.2" fill="%s" opacity=".35"/></pattern></defs>' % (C['paper'], C['ink']))
    p.append('<rect width="%d" height="%d" fill="%s"/><rect width="%d" height="%d" fill="url(#ht)"/>' % (W, H, C['blue'], W, H))
    # the moon: a flat Sunflower disc off the top-right edge, its blue second-ink copy a hair off
    p.append('<circle cx="1302" cy="168" r="196" fill="%s" opacity=".55"/>' % C['night'])
    p.append('<circle cx="1290" cy="156" r="196" fill="%s"/>' % C['yel'])
    for cx, cy, r in ((1210, 120, 26), (1330, 230, 18), (1380, 110, 12)):
        p.append('<circle cx="%d" cy="%d" r="%d" fill="%s" opacity=".18"/>' % (cx, cy, r, C['org']))
    # the alley wall line and the ground, darker ink with a coarse screen
    p.append('<path d="M0 640 H%d V%d H0 Z" fill="%s"/><path d="M0 640 H%d V%d H0 Z" fill="url(#htd)"/>' % (W, H, C['deep'], W, H))
    p.append('<path d="M0 640 H%d" stroke="%s" stroke-width="6"/>' % (W, C['ink']))
    # a closed bin at the back right (one quiet shape), its lid shut
    p.append(put('bf-bin', 1130, 560, 3.1))
    p.append(put('bf-lid', 1130, 405, 3.2))
    # the hero bin, lid flung up, the raccoon peeking out with a die
    p.append(put('bf-lidup', 455, 215, 4.6, -6))
    p.append(put('bf-rac-sly', 520, 282, 3.6))
    p.append(put('bf-bin', 520, 560, 4.4))
    # the paw holding the die over the rim
    p.append('<g transform="translate(700 410)">%s</g>' % (
        '<ellipse cx="0" cy="18" rx="30" ry="24" fill="%s" stroke="%s" stroke-width="7"/>' % (C['fur'], C['ink'])))
    p.append(put('bf-d5', 700, 360, 2.6, 14))
    # two dice and a bottle cap on the ground, a die face down (hidden)
    p.append(put('bf-d1', 840, 720, 2.4, -12))
    p.append(put('bf-back', 960, 760, 2.1, 9))
    p.append(put('bf-cap', 250, 760, 2.0, 0))
    return '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">%s</svg>' % (W, H, W, H, ''.join(p))


def render(svg, out):
    os.makedirs(os.path.join(HERE, 'src'), exist_ok=True)
    open(os.path.join(HERE, 'src', 'cover.svg'), 'w', encoding='utf-8').write(svg)
    with tempfile.TemporaryDirectory() as td:
        html = os.path.join(td, 'p.html'); png = os.path.join(td, 'p.png')
        open(html, 'w', encoding='utf-8').write('<html><body style="margin:0;overflow:hidden">' + svg + '</body></html>')
        subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2',
                        '--window-size=%d,%d' % (W, H), '--screenshot=' + png, 'file:///' + html.replace(os.sep, '/')],
                       check=True, capture_output=True, timeout=120)
        im = Image.open(png).convert('RGB').resize((W, H), Image.LANCZOS)
    im.save(out, 'WEBP', quality=88, method=6); print(os.path.basename(out), im.size)


if __name__ == '__main__':
    render(cover(), os.path.join(HERE, 'cover.webp'))
