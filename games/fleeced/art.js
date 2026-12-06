/* Fleeced: the art, drawn in code (docs/games/fleeced.md, Art direction). Cut-paper collage after Leo Lionni and Matisse's
   papiers découpés: flat sheets of paper cut with scissors (slightly wobbly edges, no outlines), each laid on the one below
   with a small hard offset shadow. Night indigo, wool, moss, moon ochre, wolf grey; berry only for a taking.
   - sprite(): the symbols, put into the page once (outside #app); everything else <use>s them.
   - cover(): the 16:9 cover (art/fleeced/make_cover.py renders it to art/fleeced/cover.webp).
   - hill(w, h, o): the low hill line of the meadow, for the TV and the cover.
   Works in the browser (window.FleecedArt) and in node (require), so the cover is drawn by the same hand as the game. */
(function (root) {
  'use strict';
  const NIGHT = '#1D2540', WOOL = '#F2EDE2', MOSS = '#4E6A3B', MOSS2 = '#3B5230', OCHRE = '#E2B54A', GREY = '#6E7079', BERRY = '#A8402E', INK = '#20232B', CLOUD = '#9AA3B5', SHADE = 'rgba(16,20,36,.28)';
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const f1 = x => (Math.round(x * 10) / 10).toString();

  /* ---------- cut paper ---------- */
  // a closed scissor-cut shape through points (a wobble on each), drawn with quadratic midpoints so the edge is soft but not smooth
  function cutPath(pts) {
    const n = pts.length, mid = i => [(pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2];
    let d = 'M' + f1(mid(n - 1)[0]) + ' ' + f1(mid(n - 1)[1]);
    for (let i = 0; i < n; i++) { const m = mid(i); d += 'Q' + f1(pts[i][0]) + ' ' + f1(pts[i][1]) + ' ' + f1(m[0]) + ' ' + f1(m[1]); }
    return d + 'Z';
  }
  // an oval of n points with a little scissor wobble
  function blob(cx, cy, rx, ry, n, seed, wob) {
    const r = rng(seed), pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.15, k = 1 + (r() - 0.5) * (wob || 0.08); pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    return cutPath(pts);
  }
  // wool: an oval of bumps (each bump a point pushed out, a valley pulled in)
  function wool(cx, cy, rx, ry, bumps, seed) {
    const r = rng(seed), pts = [];
    for (let i = 0; i < bumps * 2; i++) { const a = (i / (bumps * 2)) * Math.PI * 2, out = i % 2 ? 0.86 : 1.1 + (r() - 0.5) * 0.08; pts.push([cx + Math.cos(a) * rx * out, cy + Math.sin(a) * ry * out]); }
    return cutPath(pts);
  }
  // a piece of paper with its hard offset shadow
  const sheet = (d, fill, o) => '<path d="' + d + '" fill="' + SHADE + '" transform="translate(' + ((o && o.sx) || 1.6) + ' ' + ((o && o.sy) || 2.2) + ')"/><path d="' + d + '" fill="' + fill + '"/>';

  /* ---------- the flock (viewBox 0 0 100 100) ---------- */
  const legs = (col) => [30, 42, 58, 70].map((x, i) => '<path d="' + blob(x, 80, 3.4, 9, 6, 40 + i, 0.1) + '" fill="' + col + '"/>').join('');
  const face = (x, y, col, closed) => sheet(blob(x, y, 11, 13.5, 9, 7, 0.07), col, { sx: 1.2, sy: 1.6 }) +
    '<path d="' + blob(x - 11, y - 8, 6, 3.2, 7, 8) + '" fill="' + col + '" transform="rotate(-24 ' + (x - 11) + ' ' + (y - 8) + ')"/>' +
    (closed ? '<path d="M' + (x - 6) + ' ' + (y - 2) + ' q2.4 2.6 4.8 0" fill="none" stroke="' + WOOL + '" stroke-width="1.6" stroke-linecap="round"/><path d="M' + (x + 1.4) + ' ' + (y - 2) + ' q2.4 2.6 4.8 0" fill="none" stroke="' + WOOL + '" stroke-width="1.6" stroke-linecap="round"/>'
      : '<circle cx="' + (x - 3.6) + '" cy="' + (y - 2) + '" r="1.9" fill="' + WOOL + '"/><circle cx="' + (x + 3.8) + '" cy="' + (y - 2.4) + '" r="1.9" fill="' + WOOL + '"/>');
  const body = (fill, seed) => sheet(wool(48, 54, 32, 22, 9, seed || 3), fill);
  const SYM = {
    sheep: legs(INK) + body(WOOL, 3) + face(76, 46, INK),
    // a wolf in sheep's clothing: the same sheep, a grey tail out the back and one pointed ear poking up
    wolf: '<path d="M18 56 C 4 54, 2 40, 8 30 C 10 42, 16 46, 22 47 Z" fill="' + GREY + '"/>' + legs(GREY) + body(WOOL, 3) +
      '<path d="M68 40 L 70 16 L 82 36 Z" fill="' + GREY + '"/>' + face(76, 46, GREY),
    // the Sheepdog: a collie's head, white blaze, one ear folded
    dog: sheet(blob(50, 54, 30, 27, 11, 21, 0.06), '#7A4F2C') +
      '<path d="' + cutPath([[50, 28], [58, 46], [62, 78], [50, 84], [38, 78], [42, 46]]) + '" fill="' + WOOL + '"/>' +
      '<path d="M26 40 L 22 14 L 40 30 Z" fill="#5E3B20"/><path d="M74 40 L 82 18 L 66 30 Z" fill="#5E3B20" transform="rotate(16 74 40)"/>' +
      '<circle cx="39" cy="50" r="3.2" fill="' + INK + '"/><circle cx="61" cy="50" r="3.2" fill="' + INK + '"/>' +
      '<path d="' + blob(50, 74, 7, 5, 8, 23) + '" fill="' + INK + '"/>',
    // the Black Sheep: the same sheep in night wool
    black: legs(INK) + body('#2E3147', 5) + face(76, 46, INK) + '<path d="' + blob(44, 46, 8, 5, 8, 61) + '" fill="#43476A"/>',
    // a cloud: a taken sheep, drifting, eyes closed
    cloud: sheet(wool(50, 52, 38, 22, 8, 31), CLOUD) + face(74, 52, '#5B6478', true),
    // the moon and the sun: flat discs
    moon: sheet(blob(50, 50, 38, 38, 14, 51, 0.04), OCHRE) + '<path d="' + blob(38, 40, 7, 6, 8, 52) + '" fill="#CFA03C"/><path d="' + blob(60, 62, 5, 4, 8, 53) + '" fill="#CFA03C"/>',
    sun: sheet(blob(50, 50, 30, 30, 12, 55, 0.04), OCHRE) + [0, 1, 2, 3, 4, 5, 6, 7].map(i => '<path d="M50 6 l5 9 h-10 z" fill="' + OCHRE + '" transform="rotate(' + (i * 45) + ' 50 50)"/>').join(''),
    // three claw marks: a taking
    claw: [0, 1, 2].map(i => '<path d="M' + (28 + i * 18) + ' 12 C ' + (24 + i * 18) + ' 40, ' + (22 + i * 18) + ' 62, ' + (14 + i * 18) + ' 90 L ' + (20 + i * 18) + ' 90 C ' + (30 + i * 18) + ' 62, ' + (33 + i * 18) + ' 40, ' + (34 + i * 18) + ' 12 Z" fill="' + BERRY + '"/>').join(''),
    // the huddle: three wool puffs leaning together
    huddle: sheet(wool(30, 58, 20, 16, 7, 71), WOOL) + sheet(wool(70, 58, 20, 16, 7, 72), WOOL) + sheet(wool(50, 44, 22, 18, 8, 73), WOOL),
    // the shadow: a small grey-blue cloud with a dark underside
    shadow: '<path d="' + wool(50, 62, 36, 16, 7, 81) + '" fill="' + NIGHT + '" opacity=".5" transform="translate(2 6)"/>' + '<path d="' + wool(50, 54, 36, 18, 7, 81) + '" fill="' + CLOUD + '"/>',
    // a ballot for the vote: a folded paper slip
    ballot: sheet(cutPath([[22, 22], [80, 18], [84, 76], [20, 82]]), WOOL) + '<path d="M30 40 h40 M30 52 h34 M30 64 h22" stroke="' + INK + '" stroke-width="3" opacity=".35"/>',
    // the card back: a wool square
    back: sheet(blob(50, 50, 42, 42, 16, 91, 0.05), '#2B355A') + '<path d="' + wool(50, 52, 24, 18, 8, 92) + '" fill="' + WOOL + '" opacity=".9"/>'
  };
  const sprite = () => '<svg id="fc-sprite" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    Object.keys(SYM).map(k => '<symbol id="fc-' + k + '" viewBox="0 0 100 100" overflow="visible">' + SYM[k] + '</symbol>').join('') + '</defs></svg>';
  const icon = (k, cls) => '<svg class="fc-i fc-i-' + k + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" aria-hidden="true"><use href="#fc-' + k + '"/></svg>';

  /* ---------- the meadow ---------- */
  // a low hill line across w x h, filled to the bottom (moss at day, dark moss at night)
  function hill(w, h, o) {
    o = o || {};
    const r = rng(o.seed || 5), top = h * (o.top || 0.45), pts = [[-w * 0.2, h * 1.6]];
    const n = 9;
    for (let i = 0; i <= n; i++) pts.push([-w * 0.08 + (i / n) * w * 1.16, top + Math.sin(i * 1.3 + (o.seed || 5)) * h * 0.12 + (r() - 0.5) * h * 0.06]);
    pts.push([w * 1.2, h * 1.6]);
    const d = cutPath(pts);
    return '<path d="' + d + '" fill="' + (o.fill || MOSS2) + '"/>';
  }
  // the end picture: the flock at sunrise, or the wolves' tails at night
  function endArt(side) {
    if (side === 'wolves') return '<svg class="fc-endart" viewBox="0 0 120 100" aria-hidden="true"><use href="#fc-moon" x="58" y="0" width="56" height="56"/><use href="#fc-wolf" x="4" y="36" width="64" height="64"/><use href="#fc-wolf" x="48" y="44" width="56" height="56"/></svg>';
    return '<svg class="fc-endart" viewBox="0 0 120 100" aria-hidden="true"><use href="#fc-sun" x="64" y="0" width="52" height="52"/><use href="#fc-sheep" x="0" y="40" width="56" height="56"/><use href="#fc-sheep" x="40" y="46" width="52" height="52"/><use href="#fc-sheep" x="76" y="50" width="44" height="44"/></svg>';
  }

  /* ---------- the cover (1536 x 864) ---------- */
  function cover() {
    const W = 1536, H = 864;
    const sheepAt = (k, x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + SYM[k] + '</g>';
    // the flock walks right along the hill; the third is the wolf
    const flock = [['sheep', 300, 470, 2.6], ['sheep', 590, 430, 3.0], ['wolf', 920, 395, 3.35], ['sheep', 1270, 488, 2.5]];
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
      '<rect width="' + W + '" height="' + H + '" fill="' + NIGHT + '"/>' +
      // a huge moon cropped by the top-left corner
      '<g transform="translate(-230 -330) scale(7.2)">' + SYM.moon + '</g>' +
      // a far hill, then the near hill the flock walks on
      '<g transform="translate(0 430)">' + hill(W, 420, { seed: 3, top: 0.3, fill: '#2A3448' }) + '</g>' +
      '<g transform="translate(0 620)">' + hill(W, 320, { seed: 8, top: 0.2, fill: MOSS2 }) + '</g>' +
      flock.map(f => sheepAt(f[0], f[1], f[2], f[3])).join('') +
      '</svg>';
  }

  const api = { SYM, sprite, icon, hill, endArt, cover, wool, blob, cutPath, COL: { NIGHT, WOOL, MOSS, MOSS2, OCHRE, GREY, BERRY, INK, CLOUD } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FleecedArt = api;
})(this);
