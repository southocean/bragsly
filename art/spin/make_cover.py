"""Spin Cycle cover, drawn in code (no image generation): the moment a load flies out of the drum (docs/games/spin.md, Art direction).
Hot-pink Ben-Day field. A corner of a washing machine cropped by the lower-left edge (its body with a slot and a dial, the door with
a cream rim, ink outline, the glass dotted darker), and out of it a pair of tangerine-striped undies flung up and to the right, tilted, with three ink speed lines
behind it and one dark sock tumbling after; the speed lines start clear of the rim. Thick even ink outlines, flat fills, no text, no gradients, no glow, no gloss.
The garments and the load patterns come from games/spin/art.js (via node), so the cover matches the cards.
Writes art/spin/src/cover.svg and renders it with headless Edge (2x, then downscaled) to art/spin/cover.webp.
Run: python art/spin/make_cover.py
"""
import json, os, subprocess, tempfile, time
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
W, H = 1536, 864

js = ("const A=require(process.argv[1]);process.stdout.write(JSON.stringify({INK:A.INK,CREAM:A.CREAM,FIELD:A.FIELD,DOTS:A.DOTS,"
      "PAT:A.PATTERNS,G:A.G}))")
D = json.loads(subprocess.run(['node', '-e', js, os.path.join(ROOT, 'games', 'spin', 'art.js')], capture_output=True, text=True, check=True).stdout)
INK, CREAM, FIELD, DOTS = D['INK'], D['CREAM'], D['FIELD'], D['DOTS']


def garment(kind, load, x, y, size, rot, det):
    """One garment centred at x,y, size px across its 100-unit box, turned rot degrees, filled with its load."""
    s = size / 100.0
    return ('<g transform="translate(%g %g) rotate(%g) scale(%g) translate(-50 -50)" fill="url(#scp-%s)" style="--sc-det:%s">%s</g>'
            % (x, y, rot, s, load, det, D['G'][kind]))


def cover():
    defs = ('<defs>' + D['PAT'] +
            # the cover's own Ben-Day: bigger dots so they read at thumbnail size
            '<pattern id="bdc" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><rect width="34" height="34" fill="%s"/>'
            '<circle cx="8.5" cy="8.5" r="6.5" fill="%s"/><circle cx="25.5" cy="25.5" r="6.5" fill="%s"/></pattern>'
            '<pattern id="glass" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#3A2F45"/>'
            '<circle cx="5.5" cy="5.5" r="4" fill="#57476A"/><circle cx="16.5" cy="16.5" r="4" fill="#57476A"/></pattern></defs>') % (FIELD, DOTS, DOTS)
    p = [defs, '<rect width="%d" height="%d" fill="url(#bdc)"/>' % (W, H)]
    # the machine: a corner of its cream body (a slot and a dial on the top strip), so the door reads as a washer, not a plate
    p.append('<rect x="-80" y="292" width="742" height="700" rx="46" fill="%s" opacity=".35"/>' % INK)
    p.append('<rect x="-100" y="270" width="742" height="700" rx="46" fill="#F3E3C4" stroke="%s" stroke-width="22"/>' % INK)
    p.append('<path d="M-100 380 H642" stroke="%s" stroke-width="16"/>' % INK)
    p.append('<rect x="120" y="306" width="170" height="38" rx="10" fill="%s"/>' % INK)
    p.append('<circle cx="520" cy="325" r="30" fill="%s" stroke="%s" stroke-width="14"/><path d="M520 325 L536 306" stroke="%s" stroke-width="10" stroke-linecap="round"/>' % (CREAM, INK, INK))
    # the door: the cream rim, the dark glass, a cream glint stroke
    cx, cy = 250, 760
    p.append('<circle cx="%d" cy="%d" r="300" fill="%s" stroke="%s" stroke-width="22"/>' % (cx, cy, CREAM, INK))
    p.append('<circle cx="%d" cy="%d" r="215" fill="url(#glass)" stroke="%s" stroke-width="22"/>' % (cx, cy, INK))
    p.append('<path d="M%d %d A170 170 0 0 1 %d %d" fill="none" stroke="%s" stroke-width="18" stroke-linecap="round"/>' % (cx - 40, cy - 165, cx + 100, cy - 130, CREAM))
    # speed lines: from the door towards the undies, ink, rounded
    for (x1, y1, x2, y2, w) in ((730, 520, 870, 440, 26), (700, 410, 800, 352, 20), (770, 640, 900, 565, 20)):
        p.append('<path d="M%d %d L%d %d" stroke="%s" stroke-width="%d" stroke-linecap="round"/>' % (x1, y1, x2, y2, INK, w))
    # the undies, big, flung up-right; a hard offset shadow first
    p.append('<g opacity=".3" transform="translate(24 22)">' + garment('undies', 'k', 1070, 330, 620, -16, INK).replace('url(#scp-k)', INK) + '</g>')
    p.append(garment('undies', 'o', 1070, 330, 620, -16, INK))
    # one dark sock tumbling after, small, on the far side of the speed lines
    p.append(garment('sock', 'k', 1380, 700, 250, 38, CREAM))
    # a few flying drops: ink-outlined cream teardrops round the undies
    for (x, y, r, a) in ((790, 190, 26, -30), (1420, 160, 22, 40), (1330, 470, 18, 10), (1000, 640, 16, -60)):
        p.append('<path d="M0 %g C%g %g %g 0 0 %g C%g 0 %g %g 0 %g Z" transform="translate(%d %d) rotate(%d)" fill="%s" stroke="%s" stroke-width="8" stroke-linejoin="round"/>'
                 % (-r * 1.8, r * .6, -r * .6, r, r, -r, -r * .6, -r * 1.8, -r * 1.8, x, y, a, CREAM, INK))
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
