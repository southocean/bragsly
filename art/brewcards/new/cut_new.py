"""Boom Brew art (6 Dec 2026 restyle: 1950s-60s limited-animation cartoon).
Cuts the magenta sheets src/brewR_sheet*.png into art/brewcards/new/<key>.webp, each at its old exact pixel size
(fit_exact), cuts the cover and scene into art/brew/, and re-cuts the TV cauldron's brew levels
(art/brew/cauldron-brew-1..4.webp, cauldron-over-3/4.webp) from the new cauldron so they line up with it.
Run: python art/brewcards/new/cut_new.py [preview]
The 5 Dec chibi sheets (src/brew_sheet*.png) are kept as history only.
"""
import colorsys, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, ART)
from magenta import *
from PIL import ImageDraw

SIZE = {'alter': (440, 433), 'alter5': (440, 432), 'attack': (440, 397), 'back': (440, 439), 'batwing': (440, 332), 'blind': (440, 439),
        'bomb': (386, 440), 'boom': (431, 440), 'bottom': (440, 423), 'catomic': (381, 440), 'cauldron': (426, 440), 'charm': (352, 440),
        'cheese': (372, 440), 'defuse': (362, 440), 'favor': (403, 440), 'frog': (416, 440), 'frogpeek': (407, 440), 'frogstir': (350, 440),
        'frogtrap': (440, 369), 'future': (371, 440), 'future5': (350, 440), 'garbage': (433, 440), 'garlic': (440, 431), 'gift': (410, 440),
        'mandrake': (395, 440), 'mark': (440, 415), 'mega': (401, 440), 'nope': (323, 440), 'pepper': (440, 404), 'reverse': (440, 409),
        'shuffle': (402, 440), 'skip': (440, 417), 'superskip': (365, 440), 'swap': (395, 440), 'targeted': (440, 396), 'toad': (440, 424)}

SHEETS = {
    'brewR_sheet1.png': ['frog', 'frogpeek', 'frogstir', 'cauldron', 'bomb', 'boom'],
    'brewR_sheet2.png': ['defuse', 'nope', 'attack', 'skip', 'future', 'favor'],
    'brewR_sheet3.png': ['shuffle', 'toad', 'mandrake', 'batwing', 'garlic', 'cheese'],
    'brewR_sheet4.png': ['back', 'mega', 'reverse', 'bottom', 'pepper', 'alter'],
    'brewR_sheet5.png': ['targeted', 'charm', 'superskip', 'future5', 'alter5', 'swap'],
    'brewR_sheet6.png': ['garbage', 'catomic', 'mark', 'blind', 'frogtrap', 'gift'],
}
FULL = {'brewR_cover.png': ('cover', (1280, 720)), 'brewR_scene.png': ('scene', (1536, 864))}

# the TV meter's brew levels: hue (degrees) per level; level 0 is the cauldron picture itself (poison lime)
LEVEL_HUE = {1: 58, 2: 42, 3: 26, 4: 6}


def brew_mask(im):
    """The poison-lime brew (and its bubbles) in the top part of the cauldron."""
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    lime = (al > .5) & (g >= r * .9) & (g > b + .25) & (mx > .5) & ((mx - mn) / (mx + 1e-6) > .45)
    H = lime.shape[0]; lime[int(H * .55):] = False  # the fire under the pot is lime too: keep only the brew
    lab, n = ndi.label(lime)
    if n:
        sizes = ndi.sum(lime, lab, range(1, n + 1)); lime = np.isin(lab, np.where(sizes >= 30)[0] + 1)
    return lime


def shift(im, mask, hue):
    """Recolour the masked pixels to `hue`, keeping each pixel's own saturation and value (a true HSV shift)."""
    a = np.asarray(im.convert('RGBA')).copy(); out = np.zeros_like(a)
    for y, x in zip(*np.where(mask)):
        h, s, v = colorsys.rgb_to_hsv(*(a[y, x, :3] / 255.0))
        rr, gg, bb = colorsys.hsv_to_rgb(hue / 360, min(1, s * 1.05), v * (0.98 if hue > 30 else 0.9))
        out[y, x] = (int(rr * 255), int(gg * 255), int(bb * 255), a[y, x, 3])
    return Image.fromarray(out, 'RGBA')


def drips(size, mask, col, n, seed):
    """Boil-over: flat drips in the level's brew colour with an ink outline, running from the brew's front edge
    over the copper lip and down the pot."""
    W, H = size; S = 4; rnd = np.random.default_rng(seed)
    ys, xs = np.where(mask); x0, x1 = xs.min(), xs.max()
    base = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0)); d = ImageDraw.Draw(base)
    spots = np.linspace(x0 + (x1 - x0) * .1, x1 - (x1 - x0) * .1, n) + rnd.uniform(-8, 8, n)
    shapes = []
    for i, x in enumerate(spots):
        col_ys = ys[np.abs(xs - x) < 3]
        if not len(col_ys): continue
        top = col_ys.max() - 6  # start inside the brew so the drip joins it
        L = rnd.uniform(58, 92) if i % 2 == 0 else rnd.uniform(36, 56); w = rnd.uniform(16, 22)
        shapes.append((x, top, L, w))
    for pad, c in ((5, (24, 20, 16, 255)), (0, tuple(col) + (255,))):  # ink first, colour on top
        for x, top, L, w in shapes:
            t = top + (6 if pad else 0)  # no ink across the brew itself
            d.rounded_rectangle([(x - w / 2 - pad) * S, (t - pad) * S, (x + w / 2 + pad) * S, (top + L + pad) * S], radius=int((w / 2 + pad) * S), fill=c)
            d.ellipse([(x - w * .64 - pad) * S, (top + L - w * .6 - pad) * S, (x + w * .64 + pad) * S, (top + L + w * .55 + pad) * S], fill=c)
    return base.resize((W, H), Image.LANCZOS)


def levels(cauldron_path):
    im = Image.open(cauldron_path).convert('RGBA'); m = brew_mask(im)
    if m.sum() < 500: print('cauldron: brew not found, levels skipped'); return
    for lv, hue in LEVEL_HUE.items():
        save_webp(shift(im, m, hue), os.path.join(ART, 'brew', 'cauldron-brew-%d.webp' % lv), 86); print('cauldron-brew-%d' % lv)
    for lv in (3, 4):
        lay = np.asarray(shift(im, m, LEVEL_HUE[lv])); col = np.median(lay[m][:, :3], axis=0).astype(int)
        save_webp(drips(im.size, m, col, 4 if lv == 3 else 6, lv), os.path.join(ART, 'brew', 'cauldron-over-%d.webp' % lv), 86); print('cauldron-over-%d' % lv)


def main():
    done = []
    for sheet, names in SHEETS.items():
        path = os.path.join(HERE, 'src', sheet)
        if not os.path.exists(path): continue
        for name, cell in zip(names, split_by_parts(path)):
            if not name: continue
            im = unpink(key_alpha(cell))
            save_webp(fit_exact(im, SIZE[name]), os.path.join(HERE, name + '.webp')); print(name); done.append(name)
    if 'cauldron' in done: levels(os.path.join(HERE, 'cauldron.webp'))
    for f, (name, size) in FULL.items():
        p = os.path.join(HERE, 'src', f)
        if os.path.exists(p): save_webp(cover_exact(Image.open(p), size), os.path.join(ART, 'brew', name + '.webp'), 84); print(name)
    if 'preview' in sys.argv:
        cols, cell = 6, 220; rows = (len(done) + cols - 1) // cols
        sheet = Image.new('RGBA', (cols * cell, rows * cell), (40, 170, 60, 255))
        for i, n in enumerate(done):
            im = Image.open(os.path.join(HERE, n + '.webp')).convert('RGBA'); im.thumbnail((cell - 8, cell - 8), Image.LANCZOS)
            sheet.alpha_composite(im, ((i % cols) * cell + (cell - im.width) // 2, (i // cols) * cell + (cell - im.height) // 2))
        sheet.convert('RGB').save(os.path.join(HERE, 'src', '_preview.png')); print('preview', sheet.size)


if __name__ == '__main__':
    main()
