/* Pass the Pencil: the art, drawn in code (docs/games/pencil.md, Art direction): graphite and blue ballpoint on cream cartridge
   paper, one red-pencil accent, loose lines that overshoot their corners and are gone over twice, light hatching for shade.
   No fills but a little red pencil, no shadows, no glow. Every line goes through one seeded "hand" (line, ring, hatch), so the
   pieces, the cover (art/pencil/make_cover.py) and the game share it, and a re-render draws the very same wobble.
   window.PencilArt: sprite() (the <symbol>s, put in the page once), icon(k, cls), fairy(pose, cls), cover(), SYM. Node: require. */
(function (root) {
  'use strict';
  const INK = { g: '#45464A', b: '#2C4FA0', r: '#C2412F', p: '#F3ECDA', rule: '#BFD2E8', u: '#AFC6E2', n: '#1F3A78' };
  // a seeded random (the same picture on every render)
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const f1 = n => Math.round(n * 10) / 10;
  // a smooth path through points (Catmull-Rom as cubic Béziers)
  function smooth(p) {
    if (p.length < 2) return '';
    let d = 'M' + f1(p[0][0]) + ' ' + f1(p[0][1]);
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += 'C' + f1(b[0] + (c[0] - a[0]) / 6) + ' ' + f1(b[1] + (c[1] - a[1]) / 6) + ' ' + f1(c[0] - (e[0] - b[0]) / 6) + ' ' + f1(c[1] - (e[1] - b[1]) / 6) + ' ' + f1(c[0]) + ' ' + f1(c[1]);
    }
    return d;
  }
  /* The hand. line(points, o): a pencil line through the points, wobbled, overshooting a little at both ends, drawn `pass`
     times (a sketcher goes over a line twice). o: { c: colour key, w: width, j: wobble, pass, seed, over, op, dash } */
  function line(pts, o) {
    o = o || {};
    const R = rng(o.seed || 1), j = o.j == null ? 1.2 : o.j, passes = o.pass || 2, out = [];
    // long straight runs get extra points, so the wobble is along the whole line
    const P = [];
    pts.forEach((q, i) => { if (i) { const a = pts[i - 1], L = Math.hypot(q[0] - a[0], q[1] - a[1]), n = Math.min(6, Math.floor(L / 28)); for (let k = 1; k <= n; k++) P.push([a[0] + (q[0] - a[0]) * k / (n + 1), a[1] + (q[1] - a[1]) * k / (n + 1)]); } P.push(q); });
    for (let ps = 0; ps < passes; ps++) {
      const q = P.map(p => [p[0] + (R() - 0.5) * 2 * j, p[1] + (R() - 0.5) * 2 * j]);
      const ov = o.over == null ? 1 : o.over;
      if (ov && q.length > 1) { // overshoot: run past the corners a little
        const a = q[0], b = q[1], y = q[q.length - 1], z = q[q.length - 2], la = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, lz = Math.hypot(y[0] - z[0], y[1] - z[1]) || 1, k1 = (2 + R() * 3) * ov, k2 = (2 + R() * 4) * ov;
        q[0] = [a[0] - (b[0] - a[0]) / la * k1, a[1] - (b[1] - a[1]) / la * k1]; q[q.length - 1] = [y[0] + (y[0] - z[0]) / lz * k2, y[1] + (y[1] - z[1]) / lz * k2];
      }
      out.push('<path d="' + smooth(q) + '" fill="none" stroke="' + (INK[o.c] || o.c || INK.g) + '" stroke-width="' + f1((o.w || 2.2) * (ps ? 0.7 : 1)) + '" stroke-linecap="round" stroke-linejoin="round"' +
        (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') + ' opacity="' + (o.op || 1) * (ps ? 0.55 : 0.95) + '"/>');
    }
    return out.join('');
  }
  // a ring (circle or ellipse), not quite closed: it runs past its start
  function ring(cx, cy, rx, ry, o) {
    o = o || {}; const R = rng((o.seed || 3) + 7), pts = [], a0 = R() * 6.28, n = Math.max(10, Math.round((rx + ry) / 3));
    for (let i = 0; i <= n + 2; i++) { const a = a0 + (i / n) * Math.PI * 2 * (o.arc || 1); pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    return line(pts, Object.assign({ over: 0 }, o));
  }
  // hatching: parallel strokes at an angle, clipped to a polygon (shade, or the red pencil's colour)
  let clipN = 0;
  function hatch(poly, o) {
    o = o || {}; const R = rng((o.seed || 5) + 11), id = 'pch' + (o.id || ++clipN), gap = o.gap || 5, ang = (o.ang == null ? -35 : o.ang) * Math.PI / 180;
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, r = Math.hypot(Math.max(...xs) - cx, Math.max(...ys) - cy) + 4;
    let h = '';
    for (let t = -r; t <= r; t += gap * (0.8 + R() * 0.4)) {
      const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
      h += '<path d="M' + f1(cx + nx * t - dx * r) + ' ' + f1(cy + ny * t - dy * r) + 'L' + f1(cx + nx * t + dx * r + (R() - 0.5) * 3) + ' ' + f1(cy + ny * t + dy * r + (R() - 0.5) * 3) + '"/>';
    }
    return '<clipPath id="' + id + '"><path d="M' + poly.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z"/></clipPath><g clip-path="url(#' + id + ')" stroke="' + (INK[o.c] || INK.g) + '" stroke-width="' + (o.w || 1.1) + '" stroke-linecap="round" opacity="' + (o.op || 0.6) + '">' + h + '</g>';
  }
  const dot = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (INK[c] || INK.g) + '"/>';
  const star = (cx, cy, R1, R2, rot) => Array.from({ length: 10 }, (_, i) => { const a = (rot || -90) * Math.PI / 180 + i * Math.PI / 5, r = i % 2 ? R2 : R1; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

  /* ---------- the pieces (viewBox 0 0 100 100) ---------- */
  const SYM = {};
  // the star the room gives: red pencil, hatched (on) or just drawn (off)
  const ST = star(50, 53, 42, 18);
  SYM.star = hatch(ST, { c: 'r', gap: 4.2, op: 0.85, w: 1.6, id: 'st' }) + line(ST.concat([ST[0], ST[1]]), { c: 'r', w: 3.4, seed: 21, j: 1.4 });
  SYM.staroff = line(ST.concat([ST[0], ST[1]]), { c: 'g', w: 3, seed: 22, j: 1.4, op: 0.8 });
  // undo: a curl back, its arrowhead
  SYM.undo = line([[78, 72], [80, 50], [66, 32], [44, 30], [26, 40]], { w: 6, seed: 31, j: 1 }) + line([[22, 20], [24, 42], [46, 46]], { w: 6, seed: 32, j: 1 });
  // the eraser: a rubber block on a slant, its band hatched
  SYM.eraser = line([[18, 62], [52, 28], [84, 52], [50, 86], [18, 62]], { w: 4.5, seed: 41 }) + hatch([[18, 62], [34, 46], [66, 70], [50, 86]], { gap: 4, op: 0.7, id: 'er' }) + line([[34, 46], [66, 70]], { w: 3.4, seed: 42 });
  // the dares, as pencil marks
  SYM.oneline = line([[6, 70], [22, 62], [30, 40], [20, 30], [12, 44], [30, 58], [50, 52], [56, 32], [46, 26], [40, 40], [58, 58], [78, 50], [84, 30], [74, 24], [70, 38], [94, 54]], { c: 'b', w: 4.5, seed: 51, pass: 1, j: 0.6 });
  SYM.five = [18, 34, 50, 66].map((x, i) => line([[x, 18], [x + 2, 84]], { w: 6, seed: 60 + i })).join('') + line([[8, 70], [88, 30]], { c: 'r', w: 6, seed: 65 });
  SYM.mono = line([[20, 80], [70, 30]], { w: 22, seed: 71, pass: 1, j: 0.4, op: 0.9 }) + line([[70, 30], [86, 14]], { w: 8, seed: 72, pass: 1 }) + line([[13, 72], [28, 87]], { w: 4, seed: 73 });
  SYM.fat = line([[16, 66], [36, 40], [58, 62], [84, 34]], { w: 22, seed: 81, pass: 1, j: 1.5, op: 0.95 });
  SYM.tiny = line([[12, 12], [88, 12], [88, 88], [12, 88], [12, 12]], { w: 3.2, seed: 91, dash: '7 6', pass: 1 }) + ring(50, 50, 7, 7, { c: 'r', w: 4, seed: 92 });
  SYM.upside = line([[22, 44], [30, 24], [52, 16], [72, 26]], { w: 5, seed: 101 }) + line([[62, 14], [74, 28], [58, 34]], { w: 5, seed: 102 }) +
    line([[78, 56], [70, 76], [48, 84], [28, 74]], { w: 5, seed: 103, c: 'r' }) + line([[38, 86], [26, 72], [42, 66]], { w: 5, seed: 104, c: 'r' });
  SYM.blind = line([[8, 52], [30, 30], [70, 30], [92, 52], [70, 72], [30, 72], [8, 52]], { w: 4.5, seed: 111 }) + ring(50, 51, 12, 12, { w: 4, seed: 112 }) + dot(50, 51, 5, 'g') + line([[16, 86], [86, 16]], { c: 'r', w: 6, seed: 113 });
  SYM.lefty = line([[30, 92], [26, 62], [16, 46], [14, 34], [24, 34], [32, 50], [32, 18], [40, 14], [44, 22], [46, 44], [48, 10], [56, 8], [60, 16], [60, 44], [64, 16], [72, 14], [76, 22], [74, 48], [80, 30], [88, 30], [88, 40], [80, 66], [72, 92]], { w: 4.2, seed: 121, j: 0.9 });
  SYM.pencil = line([[16, 84], [64, 36]], { c: 'r', w: 16, seed: 131, pass: 1, j: 0.3 }) + line([[64, 36], [80, 20]], { w: 6, seed: 132, pass: 1 }) + line([[78, 22], [86, 14]], { c: 'r', w: 4, seed: 133, pass: 1 });
  SYM.check = line([[16, 54], [40, 78], [86, 22]], { c: 'b', w: 9, seed: 141, j: 1.4 });
  SYM.book = line([[18, 14], [80, 14], [80, 88], [18, 88], [18, 14]], { w: 4, seed: 151 }) + [24, 38, 52, 66, 80].map((y, i) => ring(18, y - 4, 5, 4, { w: 2.6, seed: 152 + i, arc: 0.8 })).join('') + line([[34, 32], [66, 32]], { c: 'b', w: 2.6, seed: 158 });

  /* the pencil fairy: a stubby pencil with paper wings; poses: send (holding a page out), shrug, crown (the winner) */
  function fairy(pose, cls) {
    const s = pose === 'shrug' ? 7 : 0, tilt = pose === 'shrug' ? -8 : pose === 'send' ? 10 : 0;
    // a wing is a torn-off scrap of ruled paper, folded once
    const wing = (side) => { const k = side < 0 ? 1 : -1, x0 = side < 0 ? 39 : 61, up = pose === 'crown' ? -9 : pose === 'shrug' ? -5 : 0;
      const w = [[x0, 42], [x0 + side * 25, 26 + up], [x0 + side * 31, 44 + up * 0.5], [x0, 54]];
      return '<path d="M' + w.map(q => q.join(' ')).join('L') + 'Z" fill="' + INK.p + '"/>' +
        [0, 1, 2].map(i => line([[x0 + side * 3, 45 + i * 3.4], [x0 + side * (21 + i * 3), 31 + up * 0.8 + i * 5]], { c: 'rule', w: 1.5, seed: 310 + i + k * 5, pass: 1, over: 0 })).join('') +
        line(w.concat([w[0]]), { w: 1.7, seed: 300 + k, over: 0.4, j: 0.7 }) + line([[x0, 48], [x0 + side * 28, 35 + up * 0.7]], { w: 1.1, seed: 305 + k, pass: 1, op: 0.6 }); };
    const body = [[39, 32], [61, 32], [61, 70], [39, 70]];
    let h = '<g transform="rotate(' + tilt + ' 50 60)">' + wing(-1) + wing(1) +
      '<path d="M39 32H61V70H39Z" fill="' + INK.p + '"/>' + hatch(body, { c: 'r', gap: 3.4, op: 0.55, w: 1.3, id: 'fb' + pose }) +
      line([[39, 32], [61, 32], [61, 70], [39, 70], [39, 32]], { w: 2.2, seed: 321, over: 0.6 }) +
      // the sharpened wood and the lead
      '<path d="M39 70L61 70L50 90Z" fill="' + INK.p + '"/>' + line([[39, 70], [50, 90], [61, 70]], { w: 2.2, seed: 324 }) + '<path d="M46.7 84L53.3 84L50 90Z" fill="' + INK.g + '"/>' +
      // the eraser cap and its band
      line([[40, 32], [40, 23], [60, 23], [60, 32]], { w: 2.2, seed: 325 }) + line([[39, 28], [61, 28]], { w: 1.4, seed: 326, pass: 1 }) +
      // the face
      '<ellipse cx="50" cy="47" rx="9" ry="8" fill="' + INK.p + '"/>' + dot(46, 45 + s * 0.1, 2.3, 'g') + dot(54, 45 + s * 0.1, 2.3, 'g') +
      (pose === 'shrug' ? line([[45.5, 52], [50, 50.8], [54.5, 52]], { w: 1.8, seed: 327, pass: 1 }) : line([[45, 50.5], [50, 54], [55, 50.5]], { w: 1.8, seed: 327, pass: 1 }));
    // arms (and what they hold)
    if (pose === 'send') h += line([[59, 50], [70, 46], [76, 40]], { w: 1.8, seed: 331 }) + line([[41, 50], [32, 58]], { w: 1.8, seed: 332 }) +
      '<g transform="rotate(14 82 34)"><path d="M72 22H92V46H72Z" fill="' + INK.p + '"/>' + line([[72, 22], [92, 22], [92, 46], [72, 46], [72, 22]], { w: 1.8, seed: 333, over: 0.5 }) + line([[76, 30], [88, 28], [84, 38], [78, 36]], { c: 'b', w: 1.4, seed: 334, pass: 1 }) + '</g>';
    else if (pose === 'shrug') h += line([[59, 52], [70, 50], [76, 40]], { w: 1.8, seed: 331 }) + line([[41, 52], [30, 50], [24, 40]], { w: 1.8, seed: 332 }) + line([[73, 38], [76, 40], [79, 37]], { w: 1.6, seed: 335, pass: 1 }) + line([[21, 37], [24, 40], [27, 38]], { w: 1.6, seed: 336, pass: 1 });
    else h += line([[59, 50], [68, 40], [70, 30]], { w: 1.8, seed: 331 }) + line([[41, 50], [32, 40], [30, 30]], { w: 1.8, seed: 332 });
    if (pose === 'crown') h += '<path d="M41 22L40 10L46 16L50 7L54 16L60 10L59 22Z" fill="' + INK.p + '"/>' + hatch([[41, 22], [40, 10], [46, 16], [50, 7], [54, 16], [60, 10], [59, 22]], { c: 'r', gap: 2.6, op: 0.85, id: 'fc' }) + line([[41, 22], [40, 10], [46, 16], [50, 7], [54, 16], [60, 10], [59, 22], [41, 22]], { c: 'r', w: 2, seed: 337, over: 0.4 });
    h += '</g>';
    return '<svg class="pn-fairy pn-p-' + pose + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" aria-hidden="true">' + h + '</svg>';
  }

  /* the cover: one red pencil, stubby and chewed, on a diagonal across a cream page, off-centre left; from its tip a looping blue
     ballpoint line runs right and turns into a small wobbly cat. Nothing else. 1536 × 864. */
  function cover() {
    const W = 1536, H = 864;
    // the pencil, drawn lying flat (tip to the right), then laid on its diagonal
    const P = [];
    const body = [[14, -34], [352, -34], [352, 34], [14, 34]];
    const chew = [[14, -34], [4, -25], [12, -15], [1, -5], [10, 5], [-1, 15], [8, 25], [14, 34]];
    P.push('<path d="M14 -34H352V34H14Z" fill="' + INK.p + '"/>');
    P.push(hatch(body, { c: 'r', gap: 3.6, op: 0.9, w: 2.2, ang: -62, id: 'cvb', seed: 7 }));
    P.push(hatch([[14, 10], [352, 10], [352, 34], [14, 34]], { c: 'r', gap: 3.2, op: 0.55, w: 2, ang: 20, id: 'cvb2', seed: 8 }));
    P.push(line([[16, -34], [352, -34]], { c: 'g', w: 3.4, seed: 701 }) + line([[16, 34], [352, 34]], { c: 'g', w: 3.4, seed: 702 }) + line([[20, -12], [352, -12]], { c: 'r', w: 2, seed: 703, op: 0.8 }) + line([[20, 11], [352, 11]], { c: 'r', w: 2, seed: 704, op: 0.8 }));
    P.push(line(chew, { c: 'g', w: 3, seed: 705, j: 1.6 }));
    // tooth marks near the chewed end
    [[34, -20], [52, -8], [40, 14], [64, 22], [74, -24]].forEach((q, i) => { P.push(line([[q[0] - 6, q[1] - 2], [q[0], q[1] + 2], [q[0] + 6, q[1] - 2]], { c: 'g', w: 2, seed: 710 + i, pass: 1, op: 0.75 })); });
    // the sharpened wood (scalloped where the paint stops), shaded on one side, and the red lead
    const cone = [[352, -34], [452, -7], [452, 7], [352, 34]];
    P.push('<path d="M352 -34L452 -7L452 7L352 34Z" fill="' + INK.p + '"/>' + hatch([[352, 6], [452, 3], [452, 7], [352, 34]], { gap: 4, op: 0.55, w: 1.5, ang: 30, id: 'cvc' }));
    P.push(line([[352, -34], [362, -24], [356, -12], [364, 0], [356, 12], [362, 24], [352, 34]], { c: 'r', w: 2.6, seed: 720, j: 0.8 }));
    P.push(line([[352, -34], [446, -8]], { c: 'g', w: 3, seed: 721 }) + line([[352, 34], [446, 8]], { c: 'g', w: 3, seed: 722 }));
    P.push('<path d="M440 -9.5L478 0L440 9.5Z" fill="' + INK.b + '"/>' + line([[440, -9.5], [478, 0], [440, 9.5]], { c: 'n', w: 2.2, seed: 723, over: 0.4 }));
    const PS = 1.32, tr = 'translate(300 540) rotate(-33) scale(' + PS + ') translate(-240 0)', pencil = '<g transform="' + tr + '">' + P.join('') + '</g>';
    // a solid silhouette under the grainy drawing, so the page's ruling stops at the pencil's edge
    const solid = '<path transform="' + tr + '" d="M4 -34H352L478 0L352 34H4Z" fill="#F6F0E0"/>';
    // where the tip lands on the page
    const a = -33 * Math.PI / 180, tip = [300 + Math.cos(a) * (478 - 240) * PS, 540 + Math.sin(a) * (478 - 240) * PS];
    // the looping ballpoint line (a prolate cycloid), running right and down to the cat
    const loops = [], x0 = tip[0] + 2, y0 = tip[1] + 4, end = [968, 664], N = 240, turns = 3;
    for (let i = 0; i <= N; i++) { const t = i / N, th = t * turns * Math.PI * 2, ax = (end[0] - x0 - 40) / (turns * Math.PI * 2);
      const k = Math.min(1, t * 5) * (1 - Math.max(0, t - 0.82) * 4.5);
      loops.push([x0 + ax * th - 44 * Math.sin(th) * k + 40 * t, y0 + (end[1] - y0) * (t * t * 0.55 + t * 0.45) - 46 * (1 - Math.cos(th)) * k]); }
    // the cat: one line (base, right side, right ear, head, left ear, left side, back along the base, the tail)
    const C = [[0, 283], [60, 285], [150, 284], [172, 262], [181, 220], [171, 172], [156, 142], [172, 116], [171, 86], [163, 64], [160, 30], [137, 55], [114, 51], [92, 55], [74, 27], [67, 63], [59, 90], [63, 118], [80, 136],
      [66, 162], [55, 212], [57, 260], [70, 285], [120, 288], [168, 287], [206, 290], [242, 272], [254, 238], [240, 212], [224, 220]];
    const cx = 972, cy = 276, sc = 1.36, cat = C.map(p => [cx + p[0] * sc, cy + p[1] * sc]);
    const run = loops.concat([[cat[0][0] - 6, cat[0][1] + 1]]).concat(cat);
    const face = '<g transform="translate(' + cx + ' ' + cy + ') scale(' + sc + ') translate(' + (-cx) + ' ' + (-cy) + ')">' + dot(cx + 98, cy + 94, 6.5, 'b') + dot(cx + 138, cy + 94, 6.5, 'b') + line([[cx + 112, cy + 108], [cx + 118, cy + 113], [cx + 124, cy + 108]], { c: 'b', w: 3, seed: 741, pass: 1 }) +
      line([[cx + 96, cy + 112], [cx + 66, cy + 106]], { c: 'b', w: 3.4, seed: 742, pass: 1 }) + line([[cx + 96, cy + 119], [cx + 68, cy + 124]], { c: 'b', w: 3.4, seed: 743, pass: 1 }) +
      line([[cx + 140, cy + 112], [cx + 170, cy + 105]], { c: 'b', w: 3.4, seed: 744, pass: 1 }) + line([[cx + 140, cy + 119], [cx + 168, cy + 125]], { c: 'b', w: 3.4, seed: 745, pass: 1 }) + '</g>';
    const pen = line(run, { c: 'b', w: 11, seed: 740, pass: 1, j: 0.9, over: 0.3 }) + line(run.map(q => [q[0] + 1.5, q[1] + 1]), { c: 'n', w: 5, seed: 746, pass: 1, j: 1.4, op: 0.85 });
    const grain = '<filter id="pcgrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.35" result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/></filter>' +
      '<filter id="pcpaper"><feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="3" seed="9"/><feColorMatrix type="matrix" values="0 0 0 0 0.27  0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0.06 0"/></filter>';
    // a page from a ruled sketchbook: blue lines, a red margin, the bound edge in the owner's red cover
    let rule = '';
    for (let y = 96; y < 820; y += 62) rule += line([[0, y], [1512, y + 2]], { c: 'u', w: 2.4, seed: 800 + y, pass: 1, j: 0.4, op: 0.9 });
    rule += line([[176, 36], [178, 832]], { c: 'r', w: 2.4, seed: 799, pass: 1, j: 0.4, op: 0.55 }) + '<rect x="-40" y="34" width="74" height="800" fill="#9E3326"/>' + Array.from({ length: 12 }, (_, i) => ring(17, 40 + i * 70, 10, 10, { c: 'p', w: 4, seed: 820 + i })).join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '"><defs>' + grain + '</defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="#3B3F4A"/>' + '<g transform="rotate(-1.6 768 432)"><rect x="-40" y="34" width="1560" height="800" fill="#1E2230" opacity=".45" transform="translate(10 12)"/><rect x="-40" y="34" width="1560" height="800" fill="' + INK.p + '"/><rect x="-40" y="34" width="1560" height="800" filter="url(#pcpaper)"/>' +
      rule + '</g>' + solid + '<g filter="url(#pcgrain)">' + pencil + pen + face + '</g></svg>';
  }

  function sprite() {
    return '<svg id="pn-sprite" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      Object.keys(SYM).map(k => '<symbol id="pn-' + k + '" viewBox="0 0 100 100">' + SYM[k] + '</symbol>').join('') + '</defs></svg>';
  }
  const icon = (k, cls) => '<svg class="pn-i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" aria-hidden="true"><use href="#pn-' + k + '"/></svg>';
  const api = { INK, SYM, sprite, icon, fairy, cover, line, ring, hatch };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PencilArt = api;
})(this);
