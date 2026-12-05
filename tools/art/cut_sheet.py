"""Cut a magenta ChatGPT sheet into transparent webp pieces.
  python tools/art/cut_sheet.py <sheet.png> <outdir> <cols> <rows> name1,name2,... [--max 440] [--square 256] [--full]
--square N pads each piece onto an N x N transparent square (pawns, avatars); --full keeps full panels (scene cards) and
crops them to rectangles instead of keying (for panels with their own backgrounds); default keys magenta to transparent.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

def is_mag(a):
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    return (r > 170) & (b > 170) & (g < 110) & (np.abs(r - b) < 90)


def bands(frac, thr=0.04, min_len=24):
    on = frac > thr; out = []; i = 0; n = len(on)
    while i < n:
        if on[i]:
            j = i
            while j < n and on[j]: j += 1
            if j - i >= min_len: out.append((i, j))
            i = j
        else: i += 1
    return out


def split_sheet(path, expect=None, cols=None):
    """Rows = bands where >4% of a row is non-magenta; inside each row, columns the same way (or an even split)."""
    im = Image.open(path).convert('RGB'); a = np.asarray(im); fg = ~is_mag(a)
    pieces = []
    rows = fg.mean(axis=1)
    for y0, y1 in bands(rows):
        # grow the band while rows still hold a few piece pixels (thin tips: finials, sparkles, horns fall under the 4% test)
        while y0 > 0 and rows[y0 - 1] > 0.001: y0 -= 1
        while y1 < len(rows) and rows[y1] > 0.001: y1 += 1
        sub = fg[y0:y1]
        if cols:
            xs = np.where(sub.mean(axis=0) > 0.04)[0]; x0, x1 = xs.min(), xs.max() + 1
            cb = [(round(x0 + (x1 - x0) * k / cols), round(x0 + (x1 - x0) * (k + 1) / cols)) for k in range(cols)]
        else:
            cb = bands(sub.mean(axis=0), thr=0.02, min_len=16)
        for x0, x1 in cb:
            # tighten vertically to this cell
            ys = np.where(fg[y0:y1, x0:x1].mean(axis=1) > 0.002)[0]  # 0.002, not 0.01: keeps thin tips
            cy0, cy1 = y0 + ys.min(), y0 + ys.max() + 1
            m = 8
            pieces.append(im.crop((max(0, x0 - m), max(0, cy0 - m), min(im.width, x1 + m), min(im.height, cy1 + m))))
    if expect and len(pieces) != expect:
        raise SystemExit(f'{os.path.basename(path)}: found {len(pieces)} pieces, expected {expect}')
    return pieces


def key_alpha(cell, keep='all', pockets=True, min_part=40):
    """Magenta -> transparent: flood from the border through magenta-ish pixels, drop closed pure-magenta pockets,
    unmix the pink fringe on the edge, drop specks. keep='largest' keeps only the main component."""
    a = np.asarray(cell.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    loose = (r > 150) & (b > 150) & (g < 130)
    lab, n = ndi.label(loose)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, border[border > 0])
    if pockets:
        pure = (r > 215) & (b > 215) & (g < 60)
        pl, pn = ndi.label(pure)
        if pn:
            sizes = ndi.sum(pure, pl, range(1, pn + 1))
            big = np.where(sizes >= 60)[0] + 1
            bg |= np.isin(pl, big)
    alpha = np.where(bg, 0.0, 1.0)
    # fringe: pixels near the background that still carry magenta get unmixed
    near = ndi.maximum_filter(bg.astype(np.uint8), size=5).astype(bool) & ~bg
    spill = np.clip(np.minimum(r, b) - g, 0, None)  # how much magenta is mixed in
    k = np.clip(spill / 200.0, 0, 1)
    alpha = np.where(near, alpha * (1 - k), alpha)
    out = a.copy()
    sub = np.where(near, spill * 0.9, 0)
    out[..., 0] = np.clip(r - sub, 0, 255); out[..., 2] = np.clip(b - sub, 0, 255)
    # specks / largest
    solid = alpha > 0.5
    lab, n = ndi.label(solid)
    if n:
        sizes = ndi.sum(solid, lab, range(1, n + 1))
        if keep == 'largest':
            good = [int(np.argmax(sizes)) + 1]
        else:
            good = list(np.where(sizes >= min_part)[0] + 1)
        keepm = ndi.binary_dilation(np.isin(lab, good), iterations=2)
        alpha = np.where(keepm, alpha, 0)
    rgba = np.dstack([out, alpha * 255]).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA')
    bb = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    return im.crop(bb) if bb else im


def unpink(im):
    """Pale lavender left in thin wisps (thin steam picks up the magenta): turn it into warm white."""
    a = np.asarray(im).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = (np.minimum(r, b) - g > 20) & (r > 150) & (b > 150)
    lum = np.clip(0.5 * r + 0.3 * g + 0.2 * b + 30, 0, 255)
    for i, k in enumerate((1.0, 0.98, 0.94)): a[..., i] = np.where(m, lum * k, a[..., i])
    return Image.fromarray(a.astype(np.uint8), 'RGBA')



def split_by_parts(path, cols=3, rows=2):
    """Each connected blob of art goes to the grid cell its centre falls in (no slivers of a neighbour, nothing clipped)."""
    im = Image.open(path).convert('RGB'); a = np.asarray(im); fg = ~is_mag(a)
    fg = ndi.binary_opening(fg, iterations=1)
    lab, n = ndi.label(fg)
    if not n: return []
    idx = list(range(1, n + 1))
    sizes = ndi.sum(fg, lab, idx); cents = ndi.center_of_mass(fg, lab, idx)
    H, W = fg.shape; cells = {}
    for i, sz, (cy, cx) in zip(idx, sizes, cents):
        if sz < 30: continue
        k = min(rows - 1, int(cy / H * rows)) * cols + min(cols - 1, int(cx / W * cols))
        cells.setdefault(k, []).append(i)
    out = []
    for k in range(cols * rows):
        m = np.isin(lab, cells.get(k, []))
        ys, xs = np.where(m); pad = 10
        y0, y1, x0, x1 = max(0, ys.min() - pad), min(H, ys.max() + 1 + pad), max(0, xs.min() - pad), min(W, xs.max() + 1 + pad)
        crop = a[y0:y1, x0:x1].copy(); mm = ndi.binary_dilation(m[y0:y1, x0:x1], iterations=4)
        crop[~mm] = (255, 0, 255)  # anything that isn't this cell's art becomes background
        out.append(Image.fromarray(crop))
    return out



def main():
    a = sys.argv[1:]
    sheet, outdir, cols, rows, names = a[0], a[1], int(a[2]), int(a[3]), a[4].split(',')
    opt = lambda k, d=None: (a[a.index(k) + 1] if k in a else d)
    MAX = int(opt('--max', 440)); SQ = opt('--square'); FULL = '--full' in a
    os.makedirs(outdir, exist_ok=True)
    for name, cell in zip(names, split_by_parts(sheet, cols, rows)):
        if name in ('', '-'): continue
        if FULL:
            arr = np.asarray(cell.convert('RGB')); fg = ~is_mag(arr); ys, xs = np.where(fg)
            im = cell.convert('RGB').crop((xs.min() + 3, ys.min() + 3, xs.max() - 2, ys.max() - 2))
        else:
            im = unpink(key_alpha(cell))
        f = MAX / max(im.size); im = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
        if SQ:
            n = int(SQ); im.thumbnail((n - 8, n - 8), Image.LANCZOS); bg = Image.new('RGBA', (n, n), (0, 0, 0, 0))
            bg.alpha_composite(im.convert('RGBA'), ((n - im.width) // 2, (n - im.height) // 2)); im = bg
        im.save(os.path.join(outdir, name + '.webp'), 'WEBP', quality=84, method=6); print(name, im.size)


if __name__ == '__main__':
    main()
