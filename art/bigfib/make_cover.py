"""Lids Up placeholder cover, drawn in code (no image generation): a risograph zine poster of the alley at night.
The bins, lids, dice, cap and raccoon come from games/bigfib/art.js (via node), so the cover matches the game.
Two spot inks (Riso Blue, Sunflower) plus an Orange accent and Riso Black line; halftone dots and a slight
misregistration instead of shading, on a cream paper margin. A small crescent low on the left and a streetlamp's yellow pool, the raccoon bottom left
(no disc in the top-right corner, so it stands apart from Picnic and Called It!). No gradients, no glow, no gloss.
Writes art/bigfib/src/cover.svg and renders it with headless Edge (2x, then downscaled) to art/bigfib/cover.webp.
Run: python art/bigfib/make_cover.py
"""
import json, os, subprocess, tempfile, time
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
W, H = 1536, 864

js = "const A=require(process.argv[1]);process.stdout.write(JSON.stringify({C:A.C,k:Object.fromEntries(A.KEYS.map(k=>[k,A.inner(k)]))}))"
data = json.loads(subprocess.run(['node', '-e', js, os.path.join(ROOT, 'games', 'bigfib', 'art.js')], capture_output=True, text=True, check=True).stdout)
C, K = data['C'], data['k']
BOX = {'bf-lid': (100, 50), 'bf-lidup': (100, 50), 'bf-bin': (100, 90), 'bf-cap': (40, 40), 'bf-capn': (40, 40), 'bf-back': (40, 40), 'bf-tail': (100, 40)}


def put(k, x, y, s, rot=0):
    """One art.js symbol centred at x,y, scaled s, turned rot degrees."""
    w, h = BOX.get(k, (40, 40) if k.startswith('bf-d') else (100, 80))
    return '<g transform="translate(%g %g) rotate(%g) scale(%g) translate(%g %g)">%s</g>' % (x, y, rot, s, -w / 2, -h / 2, K[k])


def cover():
    p = []
    M = 34  # the cream paper margin of a printed zine page
    p.append('<defs><pattern id="ht" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">'
             '<circle cx="7" cy="7" r="2" fill="%s" opacity=".12"/></pattern>'
             '<pattern id="htd" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">'
             '<circle cx="5" cy="5" r="2.3" fill="%s" opacity=".4"/></pattern>'
             '<clipPath id="pg"><rect x="%d" y="%d" width="%d" height="%d" rx="22"/></clipPath></defs>' % (C['paper'], C['ink'], M, M, W - 2 * M, H - 2 * M))
    p.append('<rect width="%d" height="%d" fill="%s"/>' % (W, H, C['paper']))
    # the blue plate, a hair off the black line (the misregistration), then the night inside it
    p.append('<rect x="%d" y="%d" width="%d" height="%d" rx="22" fill="%s"/>' % (M + 9, M + 9, W - 2 * M, H - 2 * M, C['blue']))
    p.append('<g clip-path="url(#pg)">')
    p.append('<rect width="%d" height="%d" fill="%s"/><rect width="%d" height="%d" fill="url(#ht)"/>' % (W, H, C['deep'], W, H))
    # no moon in the corner (Picnic and Called It! have a disc top right): a thin crescent low on the left sky, small
    p.append('<path d="M118 128 A44 44 0 1 0 150 206 A34 34 0 1 1 118 128Z" transform="translate(4 4)" fill="%s" opacity=".6"/>' % C['blue'])
    p.append('<path d="M118 128 A44 44 0 1 0 150 206 A34 34 0 1 1 118 128Z" fill="%s" stroke="%s" stroke-width="4"/>' % (C['yel'], C['ink']))
    # the ground
    p.append('<path d="M0 668 H%d V%d H0 Z" fill="%s"/><path d="M0 668 H%d V%d H0 Z" fill="url(#htd)"/>' % (W, H, C['night'], W, H))
    p.append('<path d="M0 668 H%d" stroke="%s" stroke-width="6"/>' % (W, C['ink']))
    # the streetlamp: a post at the right and its Sunflower pool on the ground (flat shapes, no glow)
    p.append('<ellipse cx="1060" cy="740" rx="300" ry="62" fill="%s" opacity=".85"/>' % C['yel'])
    p.append('<path d="M1060 120 V668" stroke="%s" stroke-width="22"/><path d="M1060 120 V668" stroke="%s" stroke-width="12"/>' % (C['ink'], C['night']))
    p.append('<path d="M1060 130 Q1060 92 1010 92 H960" fill="none" stroke="%s" stroke-width="14"/>' % C['ink'])
    p.append('<path d="M930 92 H990 L1004 132 H916 Z" fill="%s" stroke="%s" stroke-width="6" stroke-linejoin="round"/>' % (C['yel'], C['ink']))
    p.append('<path d="M916 132 L840 300 H1080 L1004 132 Z" fill="%s" opacity=".12"/>' % C['yel'])
    # one quiet bin at the far right, lid shut
    p.append(put('bf-bin', 1290, 600, 2.6))
    p.append(put('bf-lid', 1290, 470, 2.7))
    # the hero, bottom left: the lid flung up, the raccoon peeking, its ringed tail out the back, a die held up high
    p.append(put('bf-tail', 640, 610, 3.0, -28))
    p.append(put('bf-lidup', 300, 300, 4.4, -10))
    p.append(put('bf-rac-sly', 400, 372, 3.5))
    # the arm up over the rim, the paw behind the die it holds up
    p.append('<path d="M530 478 Q560 400 588 352" fill="none" stroke="%s" stroke-width="32" stroke-linecap="round"/>' % C['ink'])
    p.append('<path d="M530 478 Q560 400 588 352" fill="none" stroke="%s" stroke-width="22" stroke-linecap="round"/>' % C['coat'])
    p.append('<ellipse cx="592" cy="346" rx="26" ry="20" fill="%s" stroke="%s" stroke-width="6"/>' % (C['coat'], C['ink']))
    p.append(put('bf-d6', 600, 296, 2.9, 16))
    p.append(put('bf-bin', 400, 640, 4.2))
    # on the ground: a moon die, a hidden die, a bottle cap
    p.append(put('bf-d1', 820, 760, 2.2, -12))
    p.append(put('bf-back', 930, 780, 1.9, 9))
    p.append(put('bf-cap', 160, 790, 1.7, 0))
    p.append('</g>')
    p.append('<rect x="%d" y="%d" width="%d" height="%d" rx="22" fill="none" stroke="%s" stroke-width="7"/>' % (M, M, W - 2 * M, H - 2 * M, C['ink']))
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
