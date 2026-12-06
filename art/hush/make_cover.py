"""Hush placeholder cover, drawn in code (no image generation): a European ink-wash sheet after Cozens's blots and Turner's
sepia Liber Studiorum (docs/games/hush.md, Art direction). Mostly bare laid paper. One common crane in flight, small, in the
upper-right third, wings lifted; a soft grey ridge wash low at the left, fading up into the paper; a second, fainter wash
behind it for distance. The crane's crown is the only colour. No sun, no seal, no border, no text, no glow, no gloss.
Writes art/hush/src/cover.svg and renders it with headless Edge (2x, then downscaled) to art/hush/cover.webp.
Run: python art/hush/make_cover.py
"""
import os, subprocess, tempfile, time
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
W, H = 1536, 864
INK, WASH, WASH2, PAPER, RED = '#24201C', '#8E8A84', '#BDB8AF', '#F1ECE0', '#B8402A'


def crane():
    """The game's own crane (games/hush/ui.js, crane('lift')), in a 120x64 box, wings up."""
    return (
        '<g filter="url(#ink)">'
        '<path d="M63 30 C59 22 51 15 41 10 L35 8.5 L40.5 12.5 L33.5 12.8 L41 16 C47 22 51 27 54 31 Z" fill="%(w2)s" opacity=".9" transform="rotate(24 60 30)"/>'
        '<path d="M42 36.5 L6 40 M42.5 37.8 L8.5 43.5" fill="none" stroke="%(ink)s" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>'
        '<path d="M35 35 C43 29 62 28 77 31.5 C72 37 52 40.5 35 35 Z" fill="%(w)s" opacity=".88"/>'
        '<path d="M39 34.6 C34 33.6 30.5 34.6 28.5 36.6 C32.5 37 36 36.8 39.5 36 Z" fill="%(ink)s" opacity=".8"/>'
        '<path d="M75 31.5 C84 29.6 92 27.2 101 25.6" fill="none" stroke="%(ink)s" stroke-width="3.4" stroke-linecap="round"/>'
        '<path d="M87 29.2 C91.5 28.1 95.5 27.2 99.5 26.7" fill="none" stroke="%(paper)s" stroke-width="1.1" stroke-linecap="round"/>'
        '<circle cx="102.4" cy="25.3" r="3.5" fill="%(ink)s"/><circle cx="102.8" cy="22.9" r="1.6" fill="%(red)s"/>'
        '<path d="M105.6 25.4 L115.5 27.6" fill="none" stroke="%(ink)s" stroke-width="1.8" stroke-linecap="round"/>'
        '<g transform="rotate(34 60 30)"><path d="M65 30.5 C57 24 43 18 24 13.5 L22 21.5 C33 26 42 31 49 35 Z" fill="%(w)s" opacity=".78"/>'
        '<path d="M25 13.6 L11 10.5 L19 14.6 L9.5 15 L18 18 L10.5 19.8 L19.5 21.4 L23.5 21.6 C25 19 25.5 16 25 13.6 Z" fill="%(ink)s" opacity=".86"/>'
        '<path d="M24 21.4 C34 26 42 30.5 48.5 34.6" fill="none" stroke="%(ink)s" stroke-width="1.6" opacity=".7" stroke-linecap="round"/></g>'
        '</g>') % {'ink': INK, 'w': WASH, 'w2': WASH2, 'paper': PAPER, 'red': RED}


def cover():
    p = ['<defs>' +
         # laid paper: faint horizontal laid lines and a fibre grain
         ('<pattern id="laid" width="8" height="7" patternUnits="userSpaceOnUse"><rect width="8" height="7" fill="%s"/><path d="M0 6.5 H8" stroke="#E6E0D2" stroke-width=".8"/></pattern>' % PAPER) +
         '<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .5" numOctaves="2" seed="4"/>'
         '<feColorMatrix values="0 0 0 0 .36  0 0 0 0 .32  0 0 0 0 .27  0 0 0 .07 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>'
         # the wash: a blot pushed around by the paper (Cozens), soft at every edge
         '<filter id="wash" x="-10%" y="-40%" width="120%" height="180%"><feTurbulence type="fractalNoise" baseFrequency=".006 .016" numOctaves="4" seed="8" result="n"/>'
         '<feDisplacementMap in="SourceGraphic" in2="n" scale="70" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="9"/></filter>'
         '<filter id="ink" x="-10%" y="-20%" width="120%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="n"/>'
         '<feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation=".25"/></filter>'
         '<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/>'
         '<stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient>'
         '<linearGradient id="fadeR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".55" stop-color="#fff" stop-opacity=".7"/>'
         '<stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
         ('<mask id="m"><rect width="%d" height="%d" fill="url(#fade)"/></mask><mask id="mr"><rect width="%d" height="%d" fill="url(#fadeR)"/></mask>' % (W, H, W, H)) +
         '</defs>']
    p.append('<rect width="%d" height="%d" fill="url(#laid)"/>' % (W, H))
    p.append('<rect width="%d" height="%d" fill="%s" filter="url(#grain)"/>' % (W, H, PAPER))
    # the far wash, very faint, a long low line across most of the sheet
    p.append('<g mask="url(#mr)"><path d="M-60 %d L-60 640 C120 600 230 618 380 590 C520 564 640 600 780 606 C920 612 1040 588 1200 610 L1300 %d Z" '
             'fill="%s" opacity=".24" filter="url(#wash)" mask="url(#m)"/></g>' % (H + 60, H + 60, WASH))
    # the near ridge, low at the left, heavier, fading upwards into nothing
    p.append('<g mask="url(#mr)"><path d="M-60 %d L-60 700 C60 650 150 610 260 640 C340 662 380 690 470 676 C560 662 640 700 760 720 C860 736 940 760 1000 %d Z" '
             'fill="%s" opacity=".62" filter="url(#wash)" mask="url(#m)"/></g>' % (H + 60, H + 60, WASH))
    # one crane, small, in the upper-right third, flying right and a little up
    p.append('<g transform="translate(900 150) rotate(-6 120 64) scale(3.1)">%s</g>' % crane())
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
