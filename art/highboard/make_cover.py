"""High Board cover, drawn in code (no image generation): docs/games/highboard.md, Art direction.
After Matisse's late gouache cut-outs: chalk paper, one ultramarine figure (the diver, belly first, a breath above the water),
the coral board's end top left, the water as a cut band low down, two sea-green fronds, three lemon drops. No outlines, no
gradients, no text. The picture comes from games/highboard/art.js (via node), so the cover and the game share one hand.
Writes art/highboard/src/cover.svg and renders it with headless Edge (2x, then downscaled) to art/highboard/cover.webp.
Run: python art/highboard/make_cover.py          (sheet: python art/highboard/make_cover.py sheet  -> src/_sheet.png, every symbol)
"""
import os, subprocess, sys, tempfile, time
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
ART = os.path.join(ROOT, 'games', 'highboard', 'art.js')


def node(expr):
    js = 'const A=require(process.argv[1]);process.stdout.write(' + expr + ')'
    return subprocess.run(['node', '-e', js, ART], capture_output=True, text=True, check=True, encoding='utf-8').stdout


def shoot(html_body, w, h, png):
    td = tempfile.mkdtemp()
    html = os.path.join(td, 'p.html')
    open(html, 'w', encoding='utf-8').write('<html><body style="margin:0;overflow:hidden;background:#F6F1E6">' + html_body + '</body></html>')
    # headless Edge sometimes writes the screenshot and then doesn't exit: wait for the file, then stop it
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
    if len(sys.argv) > 1 and sys.argv[1] == 'sheet':
        body = node("A.sprite()+'<div style=\"display:flex;flex-wrap:wrap;gap:24px;padding:24px\">'+Object.keys(A.SYM).map(k=>'<div style=\"text-align:center;font:14px sans-serif\"><svg width=\"160\" height=\"160\" viewBox=\"0 0 100 100\"><use href=\"#hb-'+k+'\"/></svg><br>'+k+'</div>').join('')+'</div><svg width=\"900\" height=\"260\" style=\"margin:24px\">'+A.wave(900,260,{seed:5})+'</svg>'")
        out = os.path.join(HERE, 'src', '_sheet.png')
        shoot(body, 1200, 900, out)
        print(out)
        return
    svg = node('A.cover()')
    open(os.path.join(HERE, 'src', 'cover.svg'), 'w', encoding='utf-8').write(svg)
    png = os.path.join(tempfile.mkdtemp(), 'c.png')
    shoot(svg, 1536, 864, png)
    im = Image.open(png).convert('RGB').resize((1536, 864), Image.LANCZOS)
    out = os.path.join(HERE, 'cover.webp')
    im.save(out, 'WEBP', quality=88, method=6)
    print('cover.webp', im.size)


if __name__ == '__main__':
    main()
