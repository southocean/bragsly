"""Crowd Pleaser cover, drawn in code (no image generation): docs/games/crowd.md, Art direction.
A 1920s-30s sheet-music cover played straight: ONE rubber-hose tuba busker, lower right and cropped by the frame, leaning back so far
that the bell points at the sky, one foot kicked up (it has just kicked a coin), his upturned flat cap on the cobbles at the lower edge
with the coin arcing towards it. Even black brush line, bendy tube limbs, dot eyes (no pie-cut eyes), no gloves, flat ink colours that
sit a little off-register under the line, two-thirds bare paper. No text, no crowd, no buildings, no gradients, no glow.
Writes art/crowd/src/cover.svg and renders it with headless Edge (2x, then downscaled) to art/crowd/cover.webp.
Run: python art/crowd/make_cover.py   (python art/crowd/make_cover.py <png> also writes a PNG copy there)
"""
import math, os, subprocess, sys, tempfile, time
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
W, H = 1536, 864
PAPER, INK, BRASS, GREEN, BRICK, SKIN = '#F3E9D2', '#1E1A18', '#C9962E', '#2E5E4E', '#B0452F', '#E6C39C'
OFF = (5, 4)          # the colour plate sits this far off the line plate


def tube(d, w, col, lw=7, off=OFF):
    """a bendy tube: a wide ink stroke, the colour on top and a little off-register"""
    return ('<path d="%s" fill="none" stroke="%s" stroke-width="%d" stroke-linecap="round" stroke-linejoin="round"/>' % (d, INK, w + 2 * lw) +
            '<path d="%s" fill="none" stroke="%s" stroke-width="%d" stroke-linecap="round" stroke-linejoin="round" transform="translate(%d %d)"/>' % (d, col, w, off[0], off[1]))


def solid(d, col, lw=7, off=OFF, extra=''):
    """a closed shape: the colour plate first, off-register, the black line over it"""
    return ('<path d="%s" fill="%s" transform="translate(%d %d)" %s/>' % (d, col, off[0], off[1], extra) +
            '<path d="%s" fill="none" stroke="%s" stroke-width="%d" stroke-linejoin="round" stroke-linecap="round" %s/>' % (d, INK, lw, extra))


def disc(cx, cy, r, col, lw=7):
    return ('<circle cx="%s" cy="%s" r="%s" fill="%s" transform="translate(%d %d)"/>' % (cx, cy, r, col, OFF[0], OFF[1]) +
            '<circle cx="%s" cy="%s" r="%s" fill="none" stroke="%s" stroke-width="%d"/>' % (cx, cy, r, INK, lw))


def figure():
    g = []
    # the hard flat shadow under the standing shoe
    g.append('<ellipse cx="1170" cy="868" rx="120" ry="14" fill="%s" opacity=".16"/>' % INK)
    # legs: the standing one planted low right, the kicked one flung up and forward (it just kicked the coin)
    g.append(tube('M1195 650 C1212 725 1128 748 1152 818', 46, GREEN))
    g.append(solid('M1100 830 C1104 800 1196 798 1210 820 C1222 842 1204 858 1150 858 C1112 858 1096 846 1100 830 Z', INK, 6, (0, 0)))
    g.append(tube('M1215 648 C1140 644 1050 622 978 548', 46, GREEN))
    g.append(solid('M934 545 C912 522 924 484 960 477 C992 471 1014 506 992 538 C976 560 950 562 934 545 Z', INK, 6, (0, 0)))
    g.append('<path d="M948 512 C958 498 978 496 988 510" fill="none" stroke="%s" stroke-width="5" stroke-linecap="round" opacity=".8"/>' % PAPER)
    # the torso, leaning right and back
    g.append(tube('M1188 660 C1214 565 1250 482 1288 410', 96, BRICK))
    g.append('<path d="M1226 560 C1244 520 1262 486 1276 458" fill="none" stroke="%s" stroke-width="5" stroke-linecap="round" opacity=".55"/>' % PAPER)
    g.append(tube('M1288 412 C1306 392 1318 370 1326 346', 32, SKIN))
    # the tuba: a hoop of tube, three valves, a pipe up to the mouth, and the bell flaring at the sky
    g.append(tube('M1100 520 A100 100 0 1 1 1100.1 520', 40, BRASS))
    for x in (1128, 1168, 1208):
        g.append(tube('M%d 424 L%d 392' % (x, x), 10, BRASS, 5, (2, 2)))
        g.append(disc(x, 386, 11, BRASS, 5))
    g.append(tube('M1210 444 C1250 424 1280 384 1268 338', 16, BRASS, 6))
    g.append(tube('M1150 422 C1124 336 1078 262 1050 222', 40, BRASS))
    g.append(solid('M918 138 C962 172 1022 196 1034 238 L1070 238 C1076 184 1094 122 1082 52 Z', BRASS, 7))
    g.append('<g transform="rotate(-28 1000 95)"><ellipse cx="1000" cy="95" rx="92" ry="31" fill="%s"/><ellipse cx="1000" cy="95" rx="92" ry="31" fill="none" stroke="%s" stroke-width="7"/><ellipse cx="1000" cy="95" rx="77" ry="21" fill="none" stroke="%s" stroke-width="5" transform="translate(%d %d)"/></g>' % (INK, INK, BRASS, 0, 0))
    # arms: sleeves in the shirt colour, bare mitten hands (no gloves, no cuffs)
    g.append(tube('M1280 440 C1288 524 1218 566 1150 524', 34, BRICK))
    g.append(disc(1146, 520, 25, SKIN, 6)); g.append(solid('M1130 540 C1118 548 1114 534 1126 528 Z', SKIN, 5))
    g.append(tube('M1270 414 C1250 346 1192 358 1172 402', 30, BRICK))
    g.append(disc(1168, 402, 22, SKIN, 6))
    # the head: back and up, cheeks puffed round the mouthpiece, one dot eye, a raised brow
    g.append(disc(1388, 302, 15, SKIN, 6))
    g.append(disc(1340, 300, 64, SKIN, 7))
    g.append(disc(1294, 330, 28, SKIN, 6))
    g.append(disc(1268, 298, 15, SKIN, 6))
    g.append('<circle cx="1310" cy="274" r="7" fill="%s"/>' % INK)
    g.append('<path d="M1292 252 C1304 240 1322 240 1334 250" fill="none" stroke="%s" stroke-width="6" stroke-linecap="round"/>' % INK)
    g.append(solid('M1286 264 C1292 222 1342 204 1388 226 C1414 240 1420 264 1406 277 C1372 264 1320 264 1286 264 Z', GREEN, 7))
    g.append(solid('M1288 266 C1264 266 1240 262 1226 250 C1248 242 1276 247 1294 255 Z', INK, 5, (0, 0)))
    g.append('<circle cx="1346" cy="214" r="6" fill="%s"/>' % INK)
    return '<g transform="translate(60 30)">' + ''.join(g) + '</g>'


def cobbles():
    out = []
    for r, y in enumerate(range(792, 864, 17)):
        for k in range(18):
            x = 560 + k * 56 + (28 if r % 2 else 0) + ((r * 37 + k * 11) % 9)
            out.append('<path d="M%d %d q10 -8 22 0" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round" opacity=".22"/>' % (x, y + (k * 7 % 5), INK))
    return ''.join(out)


def hat_and_coin():
    g = []
    g.append('<ellipse cx="770" cy="846" rx="150" ry="13" fill="%s" opacity=".16"/>' % INK)
    g.append(solid('M652 792 C662 850 868 852 880 792 Z', GREEN, 7))
    g.append(solid('M862 804 C894 792 934 802 950 818 C924 836 882 830 864 822 Z', INK, 6, (0, 0)))
    g.append('<ellipse cx="766" cy="792" rx="114" ry="23" fill="%s"/>' % INK)
    for x, y in ((728, 790), (772, 784), (812, 792)):
        g.append(disc(x, y, 17, BRASS, 5))
    g.append('<ellipse cx="766" cy="792" rx="114" ry="23" fill="none" stroke="%s" stroke-width="7"/>' % INK)
    # the coin the foot just kicked, and its dashed arc from the shoe
    g.append('<path d="M1004 560 C990 420 930 360 880 372" fill="none" stroke="%s" stroke-width="5" stroke-dasharray="3 14" stroke-linecap="round" opacity=".6"/>' % INK)
    g.append(disc(858, 390, 25, BRASS, 6))
    g.append('<circle cx="858" cy="390" r="12" fill="none" stroke="%s" stroke-width="3.5" opacity=".6" transform="translate(%d %d)"/>' % (INK, OFF[0], OFF[1]))
    return '<g transform="translate(60 0)">' + ''.join(g) + '</g>'


def cover():
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d"><rect width="%d" height="%d" fill="%s"/>' % (W, H, W, H, W, H, PAPER) +
            cobbles() + hat_and_coin() + figure() + '</svg>')


def shoot(html_body, w, h, png):
    td = tempfile.mkdtemp()
    html = os.path.join(td, 'p.html')
    open(html, 'w', encoding='utf-8').write('<html><body style="margin:0;overflow:hidden;background:%s">' % PAPER + html_body + '</body></html>')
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
