"""Odd One Out art (6 Dec 2026 engraving restyle): cut the panel sheets in src/ into art/oddone/*.webp.
All pieces are opaque; each keeps the old file's exact pixel size (cover_exact), so no code change is needed.
Run: python art/oddone/cut_oddone.py
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from magenta import *

SIZE = {'back': (473, 600), 'blank': (475, 600), 'caught': (477, 600), 'civ': (477, 600), 'escape': (478, 600), 'oddone': (478, 600),
        'bg': (1600, 900), 'cover': (1280, 720), 'scene': (1280, 720)}
PANELS = {  # sheets of solid pictures on magenta gutters
    'oddone_r1_cards.png': ['back', 'civ', 'oddone'],
    'oddone_r2_cards.png': ['blank', 'caught', 'escape'],
}
FULL = {'oddone_r3_cover.png': [('cover', .5, .5)], 'oddone_r4_scene.png': [('scene', .5, .5)], 'oddone_r5_bg.png': [('bg', .5, .5)]}


def panels(path, n):
    """Solid rectangles between magenta gutters: column bands, then trim each to its own rows; shave 3 px of fringe."""
    im = Image.open(path).convert('RGB'); a = np.asarray(im); fg = ~is_mag(a)
    cols = bands(fg.mean(axis=0), thr=0.3, min_len=100)
    out = []
    for x0, x1 in cols:
        rows = bands(fg[:, x0:x1].mean(axis=1), thr=0.5, min_len=100)
        y0, y1 = max(rows, key=lambda r: r[1] - r[0])
        out.append(im.crop((x0 + 3, y0 + 3, x1 - 3, y1 - 3)))
    if len(out) != n: raise SystemExit('%s: %d panels, expected %d' % (os.path.basename(path), len(out), n))
    return out


def card_fit(pic, size, whole=False, ay=.5):
    """The game shows each card as a 2:3 centre crop (object-fit: cover) of a ~4:5 file. So: scale the 2:3 panel to the
    visible width (H*2/3), crop its height to H, and mirror-pad the hidden side strips out to W.
    whole=True (the card back, whose border must survive): fit the full height and pad the sides with black."""
    W, H = size; pic = pic.convert('RGB')
    if whole:
        f = H / pic.height; q = pic.resize((round(pic.width * f), H), Image.LANCZOS)
        out = Image.new('RGB', (W, H), q.getpixel((2, H // 2))); out.paste(q, ((W - q.width) // 2, 0)); return out
    v = round(H * 2 / 3); f = v / pic.width
    q = pic.resize((v, round(pic.height * f)), Image.LANCZOS)
    y = round((q.height - H) * ay) if q.height >= H else 0
    q = q.crop((0, y, v, y + H)) if q.height >= H else cover_exact(q, (v, H))
    a = np.asarray(q); padl = (W - v) // 2; padr = W - v - padl
    a = np.concatenate([a[:, :padl][:, ::-1], a, a[:, -padr:][:, ::-1]], axis=1)
    return Image.fromarray(a)


def fix_prow(im):
    """The gondola's prow ornament came out shaped like a euro sign: paint its teeth out, keep the curved neck."""
    from PIL import ImageDraw
    d = ImageDraw.Draw(im); bg = im.getpixel((430, 330))
    d.rectangle((328, 373, 353, 393), fill=bg); d.rectangle((373, 357, 406, 421), fill=bg)
    return im


def main():
    for sheet, names in PANELS.items():
        p = os.path.join(HERE, 'src', sheet)
        if not os.path.exists(p): continue
        for name, pic in zip(names, panels(p, len(names))):
            out = card_fit(pic, SIZE[name], whole=(name == 'back'))
            if name == 'escape': out = fix_prow(out)
            save_webp(out, os.path.join(HERE, name + '.webp'), 85); print(name, pic.size)
    for f, outs in FULL.items():
        p = os.path.join(HERE, 'src', f)
        if not os.path.exists(p): continue
        for name, ax, ay in outs:
            save_webp(cover_exact(Image.open(p), SIZE[name], ax, ay), os.path.join(HERE, name + '.webp'), 84); print(name)


if __name__ == '__main__':
    main()
