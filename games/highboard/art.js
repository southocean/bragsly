/* High Board: the art, drawn in code (docs/games/highboard.md, Art direction). After Matisse's late gouache cut-outs: shapes cut
   with scissors from paper painted flat in gouache, laid on chalk-white paper. Scissor curves and slightly uneven edges, no
   outlines, no shading, no gradients, no glow. Five colours: ultramarine, coral, lemon, sea green, on chalk; ink only for text.
   - sprite(): the symbols, put into the page once (outside #app); icons <use> them.
   - wave(w, h, o): the pool's water, a cut-paper band with a scissor-cut top edge.
   - cover(): the 16:9 cover (art/highboard/make_cover.py renders it to art/highboard/cover.webp).
   Works in the browser (window.HighBoardArt) and in node (require), so the cover is drawn by the same code as the game. */
(function (root) {
  'use strict';
  const PAPER = '#F6F1E6', BLUE = '#2340A8', CORAL = '#E5603F', LEMON = '#F0C23B', GREEN = '#2F8A68', INK = '#1A2238';
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const f1 = x => (Math.round(x * 10) / 10).toString();

  /* ---------- scissor shapes ---------- */
  // a closed shape through points, smoothed (Catmull-Rom as cubic Béziers): a hand-cut curve, never a perfect geometric one
  function closed(pts, tension) {
    const n = pts.length, k = (tension == null ? 1 : tension) / 6;
    let d = 'M' + f1(pts[0][0]) + ' ' + f1(pts[0][1]);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += ' C' + f1(p1[0] + (p2[0] - p0[0]) * k) + ' ' + f1(p1[1] + (p2[1] - p0[1]) * k) + ' ' + f1(p2[0] - (p3[0] - p1[0]) * k) + ' ' + f1(p2[1] - (p3[1] - p1[1]) * k) + ' ' + f1(p2[0]) + ' ' + f1(p2[1]);
    }
    return d + 'Z';
  }
  // a tapered limb along a centre line: widths per point; the two sides joined round the ends (a cut strip of paper)
  function limb(c, w, seed) {
    const r = rng(seed || 1), L = [], R = [];
    for (let i = 0; i < c.length; i++) {
      const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
      const hw = w[i] / 2 * (0.94 + r() * 0.12);
      L.push([c[i][0] - dy * hw, c[i][1] + dx * hw]); R.push([c[i][0] + dy * hw, c[i][1] - dx * hw]);
    }
    // round the ends with one point beyond each tip
    const e = c.length - 1, tip = (p, q, s) => { const dx = p[0] - q[0], dy = p[1] - q[1], m = Math.hypot(dx, dy) || 1; return [p[0] + dx / m * s, p[1] + dy / m * s]; };
    return closed(L.concat([tip(c[e], c[e - 1], w[e] * 0.45)], R.reverse(), [tip(c[0], c[1], w[0] * 0.45)]));
  }
  // a wobbly ellipse: a cut circle is never quite round
  function blobE(cx, cy, rx, ry, rot, seed, k) {
    const r = rng(seed || 3), n = 9, out = [], a0 = (rot || 0) * Math.PI / 180;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, j = 1 + (r() - 0.5) * (k == null ? 0.08 : k), x = Math.cos(a) * rx * j, y = Math.sin(a) * ry * j;
      out.push([cx + x * Math.cos(a0) - y * Math.sin(a0), cy + x * Math.sin(a0) + y * Math.cos(a0)]); }
    return closed(out);
  }
  // a Matisse leaf / frond: a stem with lobes on alternate sides
  function frond(x, y, h, lean, seed) {
    const r = rng(seed), lobes = 4 + Math.floor(r() * 2), pts = [];
    const L = [], R = [];
    for (let i = 0; i <= lobes; i++) {
      const t = i / lobes, cx = x + lean * t * t * h, cy = y - t * h, w = (1 - t) * h * 0.18 + h * 0.03;
      const out = (i % 2 ? 1.5 : 0.8) * w;
      L.push([cx - out, cy + (i % 2 ? -h * 0.05 : 0)]); R.unshift([cx + (i % 2 ? 0.8 : 1.5) * w, cy + (i % 2 ? 0 : -h * 0.05)]);
    }
    return closed(L.concat([[x + lean * h + (r() - 0.5) * 4, y - h * 1.06]], R));
  }

  /* ---------- the figures ---------- */
  // the diver, side on, belly first: body level, arms flung, knees bent up behind (a 600 × 300 box)
  function flopper(col) {
    const p = [];
    p.push(blobE(300, 160, 128, 46, -4, 11, 0.06));                                 // the body
    p.push(blobE(446, 146, 40, 36, 0, 12, 0.06));                                   // the head, tucked against the arm (no gap)
    p.push(limb([[392, 138], [440, 96], [490, 62], [534, 40]], [50, 40, 30, 24], 13));   // an arm flung up and forward
    p.push(limb([[388, 176], [432, 214], [470, 248], [500, 266]], [48, 38, 28, 22], 14)); // an arm reaching down
    p.push(limb([[200, 150], [140, 118], [112, 70], [96, 32]], [60, 48, 36, 28], 15));    // a knee bent up behind
    p.push(limb([[206, 182], [130, 176], [70, 140], [44, 108]], [60, 46, 34, 26], 16));   // the other leg
    p.push(blobE(538, 34, 17, 11, -30, 17)); p.push(blobE(504, 272, 16, 10, 30, 18));     // the hands, leaf-shaped
    p.push(limb([[96, 34], [88, 14], [82, -2]], [26, 15, 5], 19)); p.push(limb([[46, 110], [30, 94], [18, 82]], [24, 14, 5], 20));   // the feet, pointed
    return p.map(d => '<path d="' + d + '" fill="' + col + '"/>').join('');
  }
  // the diver in a clean swan dive: head first, arms spread wide like wings (a 300 × 300 box, travelling down-right)
  // the winner: standing tall on the end of the board, arms up in a V (a 300 x 300 box, the board at the bottom)
  function champ(col) {
    const p = [];
    p.push(blobE(150, 148, 34, 58, 0, 21, 0.05));                                              // the body
    p.push(blobE(150, 64, 25, 25, 0, 22));                                                     // the head, clear of the body
    p.push(limb([[128, 108], [100, 72], [80, 34]], [22, 17, 13], 23));                          // an arm up
    p.push(limb([[172, 108], [200, 72], [220, 34]], [22, 17, 13], 24));                         // the other
    p.push(blobE(76, 24, 12, 16, -25, 25)); p.push(blobE(224, 24, 12, 16, 25, 26));            // the hands
    p.push(limb([[138, 196], [132, 238], [128, 270]], [26, 20, 16], 27));                       // a leg
    p.push(limb([[162, 196], [168, 238], [172, 270]], [26, 20, 16], 28));                       // the other
    p.push(blobE(122, 274, 18, 8, 0, 29)); p.push(blobE(178, 274, 18, 8, 0, 30));              // the feet
    return p.map(d => '<path d="' + d + '" fill="' + col + '"/>').join('');
  }
  const swan = champ;   // the old name (the sprite's 'swan' symbol)

  /* ---------- the symbols (viewBox 0 0 100 100) ---------- */
  const ringSym = () => {
    // a rubber ring: a paper-white torus with four coral bands and an open hole (the tile shows through)
    const outer = blobE(50, 50, 43, 43, 0, 31, 0.04), inner = blobE(50, 50, 19, 19, 0, 32, 0.04);
    const pt = (ang, rr) => [50 + Math.cos(ang) * rr, 50 + Math.sin(ang) * rr];
    const bands = [0, 90, 180, 270].map(a => { const A = (a + 22) * Math.PI / 180, B = (a + 46) * Math.PI / 180, M = (a + 34) * Math.PI / 180;
      return closed([pt(A, 21), pt(A, 40.5), pt(M, 41.5), pt(B, 40.5), pt(B, 21), pt(M, 20)], 0.15); });
    return '<path d="' + outer + ' ' + inner + '" fill="' + PAPER + '" fill-rule="evenodd" stroke="' + INK + '" stroke-opacity=".3" stroke-width="2"/>' +
      '<path d="' + bands.join(' ') + '" fill="' + CORAL + '"/>';
  };
  const SYM = {
    ring: ringSym(),
    whistle: '<path d="' + closed([[14, 44], [58, 36], [76, 40], [88, 54], [84, 72], [66, 80], [48, 74], [40, 60], [16, 60]], 0.9) + '" fill="' + CORAL + '"/>' +
      '<path d="' + blobE(66, 60, 9, 9, 0, 41) + '" fill="' + PAPER + '"/><path d="' + closed([[54, 37], [66, 20], [78, 22], [70, 40]], 0.6) + '" fill="' + CORAL + '"/>',
    splash: '<path d="' + wavePath(4, 74, 92, 20, 3, 51) + '" fill="' + BLUE + '"/>' +
      [[50, 18, 0], [26, 36, -28], [74, 36, 28]].map(([x, y, r], i) => '<path transform="rotate(' + r + ' ' + x + ' ' + (y + 14) + ')" d="' + closed([[x, y], [x + 8, y + 14], [x + 9, y + 24], [x, y + 30], [x - 9, y + 24], [x - 8, y + 14]], 0.5) + '" fill="' + BLUE + '"/>').join(''),
    twist: '<path d="' + limb([[50, 52], [58, 46], [60, 36], [50, 28], [36, 32], [30, 48], [38, 64], [56, 70], [72, 62], [80, 44], [74, 24], [58, 12]], [8, 10, 11, 12, 13, 14, 15, 16, 16, 15, 13, 10], 61) + '" fill="' + INK + '"/>',
    ladder: '<path d="' + closed([[22, 6], [32, 6], [34, 96], [20, 96]], 0.2) + ' ' + closed([[68, 6], [78, 6], [80, 96], [66, 96]], 0.2) + ' ' + [22, 44, 66, 88].map(y => closed([[30, y - 4], [70, y - 6], [70, y + 4], [30, y + 6]], 0.2)).join(' ') + '" fill="' + CORAL + '"/>',
    dive: '<path d="' + closed([[50, 4], [66, 40], [74, 62], [68, 84], [50, 94], [32, 84], [26, 62], [34, 40]], 0.5) + '" fill="#9FB4FF"/>',
    star: '<path d="' + closed([[50, 6], [60, 34], [90, 26], [68, 50], [92, 74], [62, 68], [52, 96], [42, 68], [10, 76], [32, 52], [8, 28], [40, 34]], 0.35) + '" fill="' + LEMON + '"/>',
    gold: '<path d="' + closed([[30, 4], [44, 4], [52, 34], [44, 40]], 0.3) + ' ' + closed([[70, 4], [56, 4], [48, 34], [56, 40]], 0.3) + '" fill="' + CORAL + '"/><path d="' + blobE(50, 62, 30, 30, 0, 71, 0.06) + '" fill="' + LEMON + '"/>',
    top: '<path d="' + closed([[4, 62], [80, 56], [96, 58], [96, 70], [80, 72], [4, 76]], 0.25) + '" fill="' + CORAL + '"/><path d="' + closed([[20, 76], [30, 76], [32, 98], [18, 98]], 0.2) + '" fill="' + CORAL + '"/>' +
      '<path d="' + closed([[50, 10], [56, 28], [74, 26], [60, 38], [68, 54], [50, 44], [32, 54], [40, 38], [26, 26], [44, 28]], 0.3) + '" fill="' + LEMON + '"/>',
    flop: '<g transform="translate(2 18) scale(.16)">' + flopper(BLUE) + '</g>',
    swan: '<g transform="translate(4 2) scale(.31)">' + swan(BLUE) + '</g>',
    back: '<path d="' + [0, 1, 2, 3].map(i => wavePath(0, 18 + i * 22, 100, 8, 3.5, 81 + i)).join(' ') + '" fill="' + PAPER + '" opacity=".9"/>',
    drop: '<path d="' + closed([[50, 8], [66, 44], [70, 66], [58, 86], [42, 86], [30, 66], [34, 44]], 0.7) + '" fill="' + BLUE + '"/>',
    weed: [frond(40, 98, 86, -0.2, 91), frond(66, 98, 60, 0.4, 92)].map(d => '<path d="' + d + '" fill="' + GREEN + '"/>').join('')
  };
  // a wavy strip (for the card back and the water): a band of height h whose top edge is a scissor wave
  function wavePath(x, y, w, h, amp, seed) {
    const r = rng(seed), n = Math.max(4, Math.round(w / (w > 300 ? 70 : 14))), top = [], bot = [];
    for (let i = 0; i <= n; i++) { const xx = x + w * i / n; top.push([xx, y + Math.sin(i * 1.7 + seed) * amp + (r() - 0.5) * amp * 0.6]); bot.unshift([xx, y + h + Math.sin(i * 1.3 + seed * 2) * amp * 0.5]); }
    return closed(top.concat(bot), 0.7);
  }
  function sprite() {
    return '<svg id="hb-sprite" width="0" height="0" style="position:absolute" aria-hidden="true"><defs><clipPath id="hb-ringclip"><path d="' + blobE(50, 50, 42, 42, 0, 31, 0.05) + '"/></clipPath>' +
      Object.keys(SYM).map(k => '<symbol id="hb-' + k + '" viewBox="0 0 100 100">' + SYM[k] + '</symbol>').join('') + '</defs></svg>';
  }
  const icon = (k, cls) => '<svg class="hb-i hb-i-' + k + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" aria-hidden="true"><use href="#hb-' + k + '"/></svg>';

  // the pool: a band of water w × h with a scissor-cut top, and two paper wave cut-outs inside
  function wave(w, h, o) {
    o = o || {};
    const seed = o.seed || 5, body = wavePath(0, h * 0.18, w, h, h * 0.08, seed);
    const marks = [0.22, 0.58, 0.83].map((t, i) => wavePath(w * t, h * (0.5 + i * 0.1), w * 0.12, h * 0.07, h * 0.04, seed + 10 + i));
    return '<path d="' + body + '" fill="' + BLUE + '"/><path d="' + marks.join(' ') + '" fill="' + PAPER + '" opacity=".85"/>';
  }

  /* ---------- the cover ---------- */
  // one subject: the diver, belly first, halfway down from the board; the board and its ladder top left; the sun; most of it paper
  function cover() {
    const W = 1536, H = 864, p = ['<rect width="' + W + '" height="' + H + '" fill="' + PAPER + '"/>'];
    // the high board: a coral plank coming in from the left edge, its post down to the frame
    p.push('<path d="' + closed([[-20, 200], [330, 176], [380, 178], [384, 206], [334, 214], [-20, 236]], 0.25) + '" fill="' + CORAL + '"/>');
    [[40, 66], [150, 176]].forEach(([a, b], i) => p.push('<path d="' + closed([[a, 226], [b, 226], [b + 4, 700], [a - 6, 700]], 0.1) + '" fill="' + CORAL + '"/>'));
    // the ladder's rungs: six of them (the game's six rungs to the top)
    for (let i = 0; i < 6; i++) { const y = 290 + i * 74; p.push('<path d="' + closed([[60, y], [156, y - 3], [158, y + 14], [60, y + 16]], 0.2) + '" fill="' + CORAL + '"/>'); }
    // the water, low: a cut band with a scissor-wave top, paper wave cut-outs
    p.push('<g transform="translate(0 690)">' + wave(W, 200, { seed: 9 }) + '</g>');
    // the summer sun, top right (lemon, cut a little uneven)
    p.push('<path d="' + blobE(1316, 190, 96, 92, 0, 7, 0.05) + '" fill="' + LEMON + '"/>');
    // the diver: halfway down, belly first, arms flung wide: the flop is coming
    p.push('<g transform="translate(560 250) rotate(14) scale(1.18)">' + flopper(BLUE) + '</g>');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + p.join('') + '</svg>';
  }

  // the end art: the winner's swan dive (or the flop when nobody won)
  const endArt = won => '<svg class="hb-endart" viewBox="0 0 100 100" aria-hidden="true">' +
    (won ? '<path d="' + blobE(80, 18, 12, 12, 0, 81, 0.05) + '" fill="' + LEMON + '"/><path d="' + closed([[2, 70], [62, 66], [64, 74], [2, 78]], 0.2) + '" fill="' + CORAL + '"/><g transform="translate(14 2.6) scale(.23)">' + champ(BLUE) + '</g>'
      : '<g transform="translate(8 34) scale(.15)">' + flopper(CORAL) + '</g>') +
    '<path d="' + wavePath(0, 82, 100, 20, 2.4, 7) + '" fill="' + BLUE + '"/></svg>';

  const api = { PAPER, BLUE, CORAL, LEMON, GREEN, INK, sprite, icon, wave, cover, endArt, SYM, flopper, swan };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HighBoardArt = api;
})(this);
