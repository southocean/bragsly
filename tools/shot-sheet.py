"""Contact sheets: several shots in one image, so an agent reads one image instead of six (docs/COST.md).
An image costs about (width x height) / 750 tokens after the API scales it to about 1.15 megapixels, so a single 780x1520
phone shot costs about 1,500 tokens. A sheet of six phones costs about 1,500 for all six. Enough to judge layout, fit,
spacing and colour; open the single shot for small text.

Usage: python tools/shot-sheet.py <shots dir> <out prefix> [regex]
  -> <out prefix>-1.jpg, -2.jpg, ...: phones 6 to a sheet (3 x 2), TV shots 4 to a sheet (2 x 2), each labelled with its file name.
Prints the sheets it wrote and which shots are on each.
"""
import os, re, sys
from PIL import Image, ImageDraw, ImageFont

src, out = sys.argv[1], sys.argv[2]
pat = re.compile(sys.argv[3]) if len(sys.argv) > 3 else None
files = sorted(f for f in os.listdir(src) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')) and (not pat or pat.search(f)))
if not files:
    sys.exit('no shots match')
try:
    font = ImageFont.truetype('arial.ttf', 22)
except OSError:
    font = ImageFont.load_default()

def sheets(group, cols, rows, cell):
    per = cols * rows
    for i in range(0, len(group), per):
        yield group[i:i + per], cols, rows, cell

phones, tvs = [], []
for f in files:
    w, h = Image.open(os.path.join(src, f)).size
    (phones if h > w else tvs).append(f)

n = 0
for group, cols, rows, (cw, ch) in list(sheets(phones, 3, 2, (390, 760))) + list(sheets(tvs, 2, 2, (800, 450))):
    used_rows = (len(group) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * (cw + 10) + 10, used_rows * (ch + 40) + 10), (40, 40, 46))
    d = ImageDraw.Draw(sheet)
    for k, f in enumerate(group):
        im = Image.open(os.path.join(src, f)).convert('RGB')
        im.thumbnail((cw, ch), Image.LANCZOS)
        x, y = 10 + (k % cols) * (cw + 10), 10 + (k // cols) * (ch + 40)
        d.text((x, y), f[:38], fill=(255, 230, 140), font=font)
        sheet.paste(im, (x, y + 30))
    n += 1
    path = f'{out}-{n}.jpg'
    sheet.save(path, 'JPEG', quality=80)
    print(path, ':', ' '.join(group))
