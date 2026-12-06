"""Pass the Pencil cover, drawn in code (no image generation): docs/games/pencil.md, Art direction.
One red pencil, stubby and chewed, on a diagonal across a cream page, off-centre left; from its tip a looping blue ballpoint
line runs right and turns into a small wobbly cat. Nothing else on the page.
The picture comes from games/pencil/art.js (via node), so the cover and the game share one hand.
Renders with headless Edge (2x, then downscaled) to art/pencil/cover.webp.
Run: python art/pencil/make_cover.py          (sheet of every piece: python art/pencil/make_cover.py sheet <out.png>)
"""
import os, subprocess, sys, tempfile, time
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
ART = os.path.join(ROOT, 'games', 'pencil', 'art.js')


def node(expr):
    js = 'const A=require(process.argv[1]);process.stdout.write(' + expr + ')'
    return subprocess.run(['node', '-e', js, ART], capture_output=True, text=True, check=True, encoding='utf-8').stdout


def shoot(html_body, w, h, png):
    td = tempfile.mkdtemp()
    html = os.path.join(td, 'p.html')
    open(html, 'w', encoding='utf-8').write('<html><body style="margin:0;overflow:hidden;background:#F3ECDA">' + html_body + '</body></html>')
    pr = subprocess.Popen([EDGE, '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=2',
                           '--user-data-dir=' + os.path.join(td, 'prof'), '--window-size=%d,%d' % (w, h), '--screenshot=' + png,
                           'file:///' + html.replace(os.sep, '/')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(240):
        if os.path.exists(png) and os.path.getsize(png) > 0:
            time.sleep(1); break
        time.sleep(0.5)
    pr.kill()


def main():
    if len(sys.argv) > 1 and sys.argv[1] == 'sheet':
        body = node("A.sprite()+'<div style=\"display:flex;flex-wrap:wrap;gap:24px;padding:24px\">'+Object.keys(A.SYM).map(k=>'<div style=\"text-align:center;font:14px sans-serif\"><svg width=\"110\" height=\"110\" viewBox=\"0 0 100 100\"><use href=\"#pn-'+k+'\"/></svg><br>'+k+'</div>').join('')+['send','shrug','crown'].map(p=>'<div style=\"text-align:center;font:14px sans-serif\"><div style=\"width:160px;height:160px\">'+A.fairy(p)+'</div>'+p+'</div>').join('')+'</div>'")
        shoot(body, 1000, 640, sys.argv[2])
        return
    svg = node('A.cover()')
    png = os.path.join(tempfile.mkdtemp(), 'c.png')
    shoot('<div style="width:1536px;height:864px">' + svg + '</div>', 1536, 864, png)
    im = Image.open(png).convert('RGB').resize((1536, 864), Image.LANCZOS)
    out = os.path.join(HERE, 'cover.webp')
    im.save(out, 'WEBP', quality=88, method=6)
    print('wrote', out, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
