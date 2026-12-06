"""Picnic Pass placeholder cover, drawn in code (no image generation): a 1950s-60s food-poster affiche.
The foods and the gull come from games/picnic/art.js (via node), so the cover matches the cards.
Writes art/picnic/src/cover.svg and renders it with headless Edge (2x, then downscaled) to art/picnic/cover.webp.
Run: python art/picnic/make_cover.py
"""
import json, os, subprocess, tempfile
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
W, H = 1536, 864

js = "const A=require(process.argv[1]);process.stdout.write(JSON.stringify({C:A.C,k:Object.fromEntries(A.KINDS.map(k=>[k,A.inner(k)]))}))"
data = json.loads(subprocess.run(['node', '-e', js, os.path.join(ROOT, 'games', 'picnic', 'art.js')], capture_output=True, text=True, check=True).stdout)
C, K = data['C'], data['k']


def put(kind, x, y, s, rot=0, flip=False):
    """One art.js picture (100x80 box) centred at x,y, scaled s, turned rot degrees."""
    f = ' scale(-1 1)' if flip else ''
    return '<g transform="translate(%g %g) rotate(%g) scale(%g)%s translate(-50 -40)">%s</g>' % (x, y, rot, s, f, K[kind])


def cover():
    p = []
    p.append('<rect width="%d" height="%d" fill="%s"/>' % (W, H, C['blue']))
    # the sun: one flat disc, no glow
    p.append('<circle cx="1250" cy="250" r="120" fill="%s"/>' % C['yel'])
    # far harbour line and two flat clouds
    p.append('<path d="M0 520 H1536" stroke="%s" stroke-width="4" opacity=".35"/>' % C['cream'])
    for cx, cy, s in ((300, 210, 1), (820, 150, .8)):
        p.append('<g transform="translate(%g %g) scale(%g)" fill="%s"><rect x="-120" y="-22" width="240" height="44" rx="22"/><rect x="-60" y="-52" width="130" height="60" rx="30"/></g>' % (cx, cy, s, C['cream']))
    # the awning: scalloped red and cream stripes across the top
    sw = 96
    for i in range(W // sw + 1):
        col = C['red'] if i % 2 == 0 else C['cream']
        x = i * sw
        p.append('<path d="M%d 0 H%d V58 Q%d 98 %d 58 Z" fill="%s" stroke="%s" stroke-width="4"/>' % (x, x + sw, x + sw / 2, x, col, C['ink']))
    # the cloth: cream with a red check, tilted slightly into the picture
    p.append('<clipPath id="cl"><path d="M-20 600 L1556 560 V900 H-20 Z"/></clipPath>')
    p.append('<g clip-path="url(#cl)"><rect x="-20" y="540" width="1600" height="400" fill="%s"/>' % C['cream'])
    for i in range(0, 1600, 80):
        p.append('<rect x="%d" y="540" width="40" height="400" fill="%s" opacity=".55"/>' % (i - 20, C['red']))
    for j in range(540, 940, 80):
        p.append('<rect x="-20" y="%d" width="1600" height="40" fill="%s" opacity=".55" transform="rotate(-1.45 768 600)"/>' % (j, C['red']))
    p.append('</g><path d="M-20 600 L1556 560" stroke="%s" stroke-width="5"/>' % C['ink'])
    # the spread: basket, cheese, baguette, lemon, strawberries
    p.append(put('bag', 330, 690, 4.2, -14))
    p.append(put('basket', 640, 660, 4.6, 0))
    p.append(put('cheese', 960, 720, 3.4, 6))
    p.append(put('lemon', 1180, 660, 2.6, -10))
    p.append(put('straw', 1370, 740, 3.0, 8))
    # the thief: the gull mid-snatch with the lobster, flying off to the upper left
    p.append(put('lobster', 560, 330, 3.4, -18))
    p.append(put('gull', 760, 280, 5.6, -8))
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
