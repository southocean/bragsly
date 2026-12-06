"""Who Goes Boo? cover, drawn in code (no image generation): docs/games/whoboo.md, Art direction.
A sheet ghost with a pair of ordinary brown shoes poking out, arms up mid-BOO, in a candle-yellow doorway; a crooked banister
and a picture frame in the night wash on the left; a lot of empty night. Brush ink and flat wash, no text, no glow.
The picture comes from games/whoboo/art.js (via node), so the cover and the game share one hand.
Writes art/whoboo/src/cover.svg and renders it with headless Edge (2x, then downscaled) to art/whoboo/cover.webp.
Run: python art/whoboo/make_cover.py          (sheet: python art/whoboo/make_cover.py sheet  -> src/_sheet.png, every symbol)
"""
import os, subprocess, sys, tempfile, time
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
ART = os.path.join(ROOT, 'games', 'whoboo', 'art.js')


def node(expr):
    js = 'const A=require(process.argv[1]);process.stdout.write(' + expr + ')'
    return subprocess.run(['node', '-e', js, ART], capture_output=True, text=True, check=True, encoding='utf-8').stdout


def shoot(html_body, w, h, png):
    td = tempfile.mkdtemp()
    html = os.path.join(td, 'p.html')
    open(html, 'w', encoding='utf-8').write('<html><body style="margin:0;overflow:hidden;background:#2E3440">' + html_body + '</body></html>')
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
        body = node("A.sprite()+'<div style=\"display:flex;flex-wrap:wrap;gap:14px;padding:14px;background:#F2EAD8;color:#16181D\">'+Object.keys(A.SYM).map(k=>'<div style=\"text-align:center;font:13px sans-serif\"><svg width=\"110\" height=\"110\" viewBox=\"0 0 100 100\"><use href=\"#wb-'+k+'\"/></svg><br>'+k+'</div>').join('')+'</div><div style=\"display:flex;flex-wrap:wrap;gap:14px;padding:14px;background:#2E3440;color:#4A5263;--wb-f:#3A4150\">'+Object.keys(A.SYM).slice(-12).map(k=>'<svg width=\"110\" height=\"110\" viewBox=\"0 0 100 100\"><use href=\"#wb-'+k+'\"/></svg>').join('')+'</div><div style=\"display:flex;gap:20px;padding:14px\">'+A.endArt('heroes').replace('<svg','<svg width=200')+A.endArt('ghost').replace('<svg','<svg width=200')+'</div>'")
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
