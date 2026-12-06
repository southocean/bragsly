"""Zingers art (6 Dec 2026 lithograph restyle): cut the magenta sheets in src/ into art/zingers/*.webp.
Every output keeps the old file's exact pixel size (fit_exact / cover_exact), so no code change is needed.
Run: python art/zingers/cut_zingers.py [preview]
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from magenta import *

SIZE = {'host-talk': (422, 440), 'host-laugh': (430, 440), 'host-shock': (416, 440), 'host-crown': (355, 440),
        'vote-rose': (256, 256), 'vote-tomato': (256, 256), 'trophy': (448, 448), 'fx-vs': (512, 512),
        'bg': (1920, 1080), 'bg-ph': (1080, 1920), 'cover': (1280, 720), 'scene': (1280, 720)}

# sheet -> (cols, rows, [names or None to skip])
SHEETS = {
    'zingers_r2_hosts.png': (4, 1, ['host-talk', 'host-laugh', 'host-shock', 'host-crown']),
    'zingers_r1_hosts.png': (3, 2, [None, None, None, None, None, 'vote-tomato']),
    'zingers_r3_props.png': (3, 1, ['trophy', 'fx-vs', 'vote-rose']),
}
FULL = {  # opaque pictures: file -> (name, anchor x, anchor y)
    'zingers_r4_cover.png': [('cover', .5, .5)],
    'zingers_r5_scene.png': [('scene', .5, .5)],
    'zingers_r6_bg.png': [('bg', .5, .5)],
    'zingers_r7_bgph.png': [('bg-ph', .5, .5)],
}


def quiet_spot(im):
    """The TV stage's floor spotlight came out loud: sink the mustard on the floor halfway into the black."""
    a = np.asarray(im).astype(np.float32); H, W = a.shape[:2]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = (r > 120) & (g > 80) & (b < 90) & (np.abs(r - g) < 90)
    m[: int(H * .8)] = False; m[:, : int(W * .12)] = False; m[:, int(W * .88):] = False
    a[m] = a[m] * .45 + np.array([30, 20, 12]) * .55
    return Image.fromarray(a.astype(np.uint8))


def main():
    done = []
    for sheet, (c, r, names) in SHEETS.items():
        p = os.path.join(HERE, 'src', sheet)
        if not os.path.exists(p): continue
        for name, cell in zip(names, split_by_parts(p, cols=c, rows=r)):
            if not name: continue
            im = unpink(key_alpha(cell))
            if name.startswith('host-'): im = paper_edge(im, 6)  # the black host must read on the dark stage
            save_webp(fit_exact(im, SIZE[name]), os.path.join(HERE, name + '.webp')); done.append(name); print(name)
    for f, outs in FULL.items():
        p = os.path.join(HERE, 'src', f)
        if not os.path.exists(p): continue
        for name, ax, ay in outs:
            im = cover_exact(Image.open(p), SIZE[name], ax, ay)
            if name == 'bg': im = quiet_spot(im)
            save_webp(im, os.path.join(HERE, name + '.webp'), 82); done.append(name); print(name)


if __name__ == '__main__':
    main()
