/* Thumbs Down: the art, drawn in code (docs/games/thumbs.md, Art direction). A Roman arena floor mosaic: flat shapes laid in
   square tesserae on a pale limestone ground, each object ringed in one row of lamp-black stones, the arena's sand, Pompeian
   red, verdigris and the Emperor's purple used sparingly. Flat colour, no gradients, no glow, no gloss.
   - sprite(): the patterns and symbols, put into the page once (outside #app); everything else <use>s them.
   - icon(k, cls): one symbol as an inline svg.
   - ring(w, h): the arena's tessera border (an ellipse of square stones), for the table.
   - cover(): the 16:9 cover, a real mosaic (every tessera is a rect; art/thumbs/make_cover.py renders it to cover.webp).
   Works in the browser (window.ThumbsArt) and in node (require), so the cover is drawn by the same code as the game. */
(function (root) {
  'use strict';
  const INK = '#22201D', LIME = '#EDE3CC', LIME2 = '#E1D4B8', SAND = '#D8B26E', SAND2 = '#C89D57', RED = '#A3322A', RED2 = '#7E241E',
    VERD = '#3F7466', PURP = '#5A2D5C', SKIN = '#C98A4B', SKIN2 = '#B0733A';
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const f1 = x => (Math.round(x * 10) / 10).toString();
  const S = 'stroke="' + INK + '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';

  // the tessera grain: a faint grid of stones, laid over plain surfaces so they are never flat (D5), quiet under words
  const PATTERNS =
    '<pattern id="td-tess" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="none"/><path d="M0 8.5H9M8.5 0V9" stroke="' + INK + '" stroke-width=".7" opacity=".09"/></pattern>' +
    '<pattern id="td-tessd" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="none"/><path d="M0 8.5H9M8.5 0V9" stroke="#000" stroke-width=".9" opacity=".22"/></pattern>' +
    // the card back: Pompeian red stones with a black running border
    '<pattern id="td-backp" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="' + RED + '"/><rect x=".6" y=".6" width="8.8" height="8.8" fill="' + RED2 + '" opacity=".25"/></pattern>';

  // the fist with the thumb down, in a 100 box (rotate 180 for up): sleeve from the top, the fist, four finger bands, the thumb
  const FIST =
    '<path d="M36 -2h34v20H36z" fill="' + RED + '" ' + S + '/>' +
    '<rect x="24" y="16" width="56" height="50" rx="14" fill="' + SKIN + '" ' + S + '/>' +
    '<path d="M44 29h34M44 41h34M44 53h32" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
    '<rect x="26" y="50" width="20" height="44" rx="10" fill="' + SKIN + '" ' + S + '/>' +
    '<path d="M31 84h10" stroke="' + INK + '" stroke-width="3" stroke-linecap="round" opacity=".55"/>';

  const SYM = {
    // the cards
    sword: '<g transform="rotate(40 50 50)"><path d="M44 18 50 4l6 14v44H44z" fill="' + LIME + '" ' + S + '/><path d="M50 12v46" stroke="' + INK + '" stroke-width="2.5" opacity=".5"/>' +
      '<rect x="32" y="60" width="36" height="9" rx="4" fill="' + SAND + '" ' + S + '/><rect x="45" y="69" width="10" height="16" fill="' + INK + '"/><circle cx="50" cy="89" r="6.5" fill="' + SAND + '" ' + S + '/></g>',
    shield: '<rect x="25" y="8" width="50" height="84" rx="12" fill="' + RED + '" ' + S + '/><path d="M50 12v76" stroke="' + INK + '" stroke-width="3" opacity=".55"/>' +
      '<path d="M31 30h38M31 70h38" stroke="' + SAND + '" stroke-width="4"/><circle cx="50" cy="50" r="10" fill="' + SAND + '" ' + S + '/>',
    bread: '<ellipse cx="50" cy="56" rx="38" ry="27" fill="' + SAND + '" ' + S + '/><path d="M30 50q6-10 14-12M45 46q6-10 14-12M60 50q6-9 12-10" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M18 64q32 14 64 0" fill="none" stroke="' + SAND2 + '" stroke-width="5"/>',
    lions: (() => { let p = ''; for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2; p += '<circle cx="' + f1(50 + Math.cos(a) * 33) + '" cy="' + f1(52 + Math.sin(a) * 33) + '" r="14" fill="' + SAND2 + '" ' + S + '/>'; }
      return p + '<circle cx="50" cy="52" r="33" fill="' + SAND2 + '"/><circle cx="50" cy="54" r="24" fill="' + SAND + '" ' + S + '/>' +
        '<circle cx="33" cy="34" r="6" fill="' + SAND + '" ' + S + ' stroke-width="3.5"/><circle cx="67" cy="34" r="6" fill="' + SAND + '" ' + S + ' stroke-width="3.5"/>' +
        '<circle cx="41" cy="50" r="3.6" fill="' + INK + '"/><circle cx="59" cy="50" r="3.6" fill="' + INK + '"/><path d="M44 58h12l-6 7z" fill="' + INK + '"/><path d="M50 65v4M41 70q9 6 18 0" fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round"/>'; })(),
    // the thumbs
    down: FIST,
    up: '<g transform="rotate(180 50 50)">' + FIST + '</g>',
    // the roles
    emp: (() => { let p = ''; for (let side = -1; side <= 1; side += 2) for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + side * (0.45 + i * 0.36), x = 50 + Math.cos(a) * 32, y = 56 - Math.sin(a) * -32;
        p += '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="9" ry="4.5" transform="rotate(' + f1(a * 180 / Math.PI + 90 * side) + ' ' + f1(x) + ' ' + f1(y) + ')" fill="' + VERD + '" stroke="' + INK + '" stroke-width="3"/>'; }
      return p + '<path d="M44 88l6-6 6 6" fill="none" stroke="' + PURP + '" stroke-width="6" stroke-linecap="round"/>'; })(),
    guard: '<path d="M22 88 74 20" ' + S + '/><path d="M74 20 86 6 82 26z" fill="' + LIME + '" ' + S + '/><path d="M24 86 30 78" stroke="' + SAND + '" stroke-width="9"/><circle cx="50" cy="52" r="16" fill="' + VERD + '" ' + S + '/><circle cx="50" cy="52" r="5" fill="' + SAND + '"/>',
    rebel: '<rect x="12" y="34" width="38" height="24" rx="12" fill="none" stroke="' + INK + '" stroke-width="9"/><path d="M64 34h12a12 12 0 0 1 0 24H64" fill="none" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M54 26 60 18M56 66 62 74M52 46h6" stroke="' + RED + '" stroke-width="5" stroke-linecap="round"/>',
    usurper: '<path d="M46 26 50 6l4 20v42h-8z" fill="' + LIME + '" ' + S + '/><path d="M50 10v54" stroke="' + RED + '" stroke-width="3"/><rect x="34" y="66" width="32" height="8" rx="3" fill="' + INK + '"/><path d="M46 74h8v14h-8z" fill="' + PURP + '" ' + S + '/>',
    // the heroes
    twin: '<g transform="translate(-6 0) scale(.9)"><use href="#td-sword"/></g><g transform="translate(96 0) scale(-.9 .9)"><use href="#td-sword"/></g>',
    archer: '<path d="M30 10q46 40 0 80" fill="none" stroke="' + SAND2 + '" stroke-width="8" stroke-linecap="round"/><path d="M30 10q46 40 0 80" fill="none" ' + S + ' stroke-width="2.5"/><path d="M30 10v80" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<path d="M18 50h66" ' + S + '/><path d="M84 50l-12-7v14z" fill="' + RED + '" ' + S + '/><path d="M18 50l-6-6M18 50l-6 6" ' + S + '/>',
    brute: '<path d="M26 90 22 86 46 58q6-30 22-42 14-8 20 4 4 14-14 32L32 92z" fill="' + SAND2 + '" ' + S + '/>' +
      '<path d="M64 22l-6-8M80 30l8-6M74 46l8 6M58 40l-8-2" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/><path d="M26 90l14-16" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/>',
    trident: '<path d="M50 92V30" stroke="' + INK + '" stroke-width="7" stroke-linecap="round"/><path d="M30 10v18q0 10 20 10t20-10V10M50 8v30" fill="none" stroke="' + INK + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M26 14l4-8 4 8M46 12l4-8 4 8M66 14l4-8 4 8" fill="' + LIME + '" ' + S + ' stroke-width="3"/><rect x="45" y="60" width="10" height="16" fill="' + SAND + '" ' + S + ' stroke-width="3"/>',
    medic: '<path d="M50 94V24" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>' +
      [[50, 18, 0], [36, 34, -50], [64, 34, 50], [34, 56, -50], [66, 56, 50], [38, 76, -50], [62, 76, 50]].map(([x, y, a]) => '<ellipse cx="' + x + '" cy="' + y + '" rx="7" ry="13" transform="rotate(' + a + ' ' + x + ' ' + y + ')" fill="' + VERD + '" stroke="' + INK + '" stroke-width="3.5"/>').join(''),
    fav: '<path d="M50 54V94" stroke="' + INK + '" stroke-width="5"/><ellipse cx="36" cy="76" rx="11" ry="6" transform="rotate(-30 36 76)" fill="' + VERD + '" stroke="' + INK + '" stroke-width="3"/><ellipse cx="64" cy="70" rx="11" ry="6" transform="rotate(30 64 70)" fill="' + VERD + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<circle cx="50" cy="34" r="24" fill="' + RED + '" ' + S + '/><path d="M50 34m-4 0a4 4 0 1 1 8 0a8 8 0 1 1-16 0a12 12 0 1 1 24 0" fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round"/>',
    veteran: '<path d="M30 36q16-28 46-14" fill="none" stroke="' + RED + '" stroke-width="12" stroke-linecap="round"/><path d="M30 36q16-28 46-14" fill="none" stroke="' + INK + '" stroke-width="3" stroke-dasharray="2 6"/>' +
      '<path d="M28 60L8 72l4 7 24-11z" fill="' + SAND2 + '" ' + S + '/><path d="M22 62Q20 32 52 30T84 58z" fill="' + SAND + '" ' + S + '/>' +
      '<path d="M72 56h20l-5 7H72z" fill="' + SAND2 + '" ' + S + '/><path d="M54 60h18l-2 24q-8 7-16 0z" fill="' + SAND + '" ' + S + '/><circle cx="62" cy="72" r="3" fill="' + INK + '"/>',
    chariot: '<circle cx="50" cy="50" r="38" fill="none" stroke="' + INK + '" stroke-width="9"/><circle cx="50" cy="50" r="38" fill="none" stroke="' + SAND2 + '" stroke-width="3"/>' +
      [0, 60, 120].map(a => '<path d="M50 50 ' + f1(50 + Math.cos(a * Math.PI / 180) * 36) + ' ' + f1(50 + Math.sin(a * Math.PI / 180) * 36) + 'M50 50 ' + f1(50 - Math.cos(a * Math.PI / 180) * 36) + ' ' + f1(50 - Math.sin(a * Math.PI / 180) * 36) + '" stroke="' + INK + '" stroke-width="5"/>').join('') +
      '<circle cx="50" cy="50" r="10" fill="' + SAND + '" ' + S + '/>',
    tamer: '<path d="M12 90 30 70" stroke="' + INK + '" stroke-width="10" stroke-linecap="round"/><path d="M30 70C48 50 36 28 58 20S94 24 88 46 70 60 74 74" fill="none" stroke="' + RED2 + '" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M78 78l8 4M74 82l2 8M80 72l8-2" stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round"/>',
    thief: '<path d="M30 40q-14 46 20 50t20-50z" fill="' + SAND2 + '" ' + S + '/><path d="M32 40q18-8 36 0" fill="none" ' + S + '/><path d="M40 30q10 12 20 0" fill="none" stroke="' + RED + '" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="74" cy="78" r="12" fill="' + SAND + '" ' + S + '/><path d="M74 72v12" stroke="' + INK + '" stroke-width="3"/>',
    hothead: '<path d="M50 94q-30 0-30-28 0-20 16-34 0 14 10 18 0-24 18-44 2 22 14 34t2 54q-6 0-30 0z" fill="' + RED + '" ' + S + '/><path d="M50 90q-14 0-14-14 0-10 8-18 2 10 8 10 0-10 8-18 8 16 4 30-4 10-14 10z" fill="' + SAND + '" stroke="' + INK + '" stroke-width="3"/>',
    // the deck, a card back, the out stamp
    back: '<rect x="18" y="6" width="64" height="88" rx="8" fill="url(#td-backp)" ' + S + '/><rect x="27" y="15" width="46" height="70" rx="3" fill="none" stroke="' + SAND + '" stroke-width="3" stroke-dasharray="5 2"/><path d="M50 30 66 50 50 70 34 50z" fill="' + SAND + '" stroke="' + INK + '" stroke-width="3"/>'
  };

  function sprite() {
    return '<svg id="td-sprite" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + PATTERNS +
      Object.keys(SYM).map(k => '<symbol id="td-' + k + '" viewBox="0 0 100 100" overflow="visible">' + SYM[k] + '</symbol>').join('') + '</defs></svg>';
  }
  const icon = (k, cls) => '<svg class="td-i td-i-' + k + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" aria-hidden="true"><use href="#td-' + k + '"/></svg>';
  // the arena's border: an ellipse of square stones (two rings), drawn by a dashed stroke
  const ring = () => '<svg class="td-ringsvg" viewBox="0 0 200 140" preserveAspectRatio="none" aria-hidden="true">' +
    '<ellipse cx="100" cy="70" rx="96" ry="66" fill="' + SAND + '" stroke="' + INK + '" stroke-width="4.5" stroke-dasharray="3.6 1.1" vector-effect="non-scaling-stroke"/>' +
    '<ellipse cx="100" cy="70" rx="90" ry="60" fill="url(#td-tess)" stroke="' + RED + '" stroke-width="3" stroke-dasharray="3 1.1" vector-effect="non-scaling-stroke"/></svg>';

  /* ---------- the cover: a real mosaic ---------- */
  // signed distance to a rounded rect (x0, y0, x1, y1, r)
  const rr = (x, y, x0, y0, x1, y1, r) => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2 - r, hy = (y1 - y0) / 2 - r;
    const qx = Math.abs(x - cx) - hx, qy = Math.abs(y - cy) - hy; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
  function cover(o) {
    o = o || {}; const W = 1536, H = 864, T = o.tile || 15, R = rng(o.seed || 17);
    // the subject, off-centre right: the arm from the top, the fist, the thumb down towards the sand
    const sleeve = (x, y) => rr(x, y, 905, -60, 1115, 190, 18);
    const palm = (x, y) => rr(x, y, 835, 170, 1120, 470, 70);
    const K = [[1118, 222], [1132, 294], [1132, 366], [1112, 436]];   // the four curled fingers: knuckle bumps on the right
    const knuck = (x, y) => Math.min.apply(null, K.map(([kx, ky]) => Math.hypot(x - kx, y - ky) - 46));
    const fist = (x, y) => Math.min(palm(x, y), knuck(x, y));
    const thumb = (x, y) => rr(x, y, 856, 392, 968, 742, 56);
    const groove = (x, y) => (x > 1030 && x < 1185 && [258, 330, 402].some(g => Math.abs(y - g) < T * 0.55) && fist(x, y) < -T * 0.9);
    const nail = (x, y) => rr(x, y, 884, 640, 940, 718, 24) < 0;
    const cuff = (x, y) => Math.abs(y - 165) < T * 0.9 && sleeve(x, y) < 0;
    const sandTop = H - 118, HAND = '#E3A964', HAND2 = '#C98A4B';
    const pick = (x, y) => {
      const sk = Math.min(fist(x, y), thumb(x, y)), sl = sleeve(x, y);
      if (sk < 0 && sk > -T * 1.15) return INK;                          // one row of black stones round the hand
      if (thumb(x, y) < 0 && y > 455 && Math.abs(palm(x, y)) < T * 0.6) return INK;   // the thumb stands apart from the fist
      if (sk < 0) {
        if (groove(x, y)) return INK;
        if (nail(x, y)) return LIME2;
        if (sk > -T * 2.2) return HAND2;                                 // a contour row, laid along the outline
        return R() < 0.25 ? HAND2 : HAND;
      }
      if (sl < 0 && sl > -T * 1.05) return INK;
      if (sl < 0) return cuff(x, y) ? SAND : R() < 0.2 ? LIME2 : LIME;
      if (Math.abs(y - sandTop) < T * 0.6) return INK;                   // the arena's edge
      if (y > sandTop) return Math.abs(y - sandTop - 30) < T * 0.5 ? INK : R() < 0.3 ? SAND2 : SAND;
      return R() < 0.22 ? RED2 : RED;
    };
    let out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '"><rect width="' + W + '" height="' + H + '" fill="#5E201B"/>';
    // andamento: near the figure the stones turn and follow its outline (rows at set distances), the grid fills the rest
    const D = (x, y) => Math.min(fist(x, y), thumb(x, y), sleeve(x, y));
    // inside, a union's distance is only a bound: keep a row only where the outline really is that close
    const edge = (x, y, r) => { for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; if (D(x + Math.cos(a) * (r + T * 0.35), y + Math.sin(a) * (r + T * 0.35)) > 0) return true; } return false; };
    const BAND = [-1.6 * T, 2.6 * T], inBand = (x, y) => { const d = D(x, y); return d > BAND[0] && d < BAND[1] && y < sandTop - T * 0.7 && (d > 0 || edge(x, y, -d)); };
    for (let row = 0, y = 0; y < H; row++, y += T) {
      const off = (row % 2) * T * 0.35;   // rows lie a little offset, as laid by hand
      for (let x = -off; x < W; x += T) {
        const cx = x + T / 2, cy = y + T / 2;
        if (inBand(cx, cy) && !groove(cx, cy)) continue;
        const c = pick(cx, cy), j = (R() - 0.5) * 1.6, k = (R() - 0.5) * 1.6, sz = T - 1.8 - R() * 1.2;
        out += '<rect x="' + f1(x + 0.9 + j) + '" y="' + f1(y + 0.9 + k) + '" width="' + f1(sz) + '" height="' + f1(sz) + '" fill="' + c + '"/>';
      }
    }
    // the contour rows: inside the hand a row of shade, then the black outline, then three rows of ground hugging it
    const rows = [
      { d: -1.5 * T, col: (x, y) => (sleeve(x, y) < Math.min(fist(x, y), thumb(x, y)) ? LIME2 : nail(x, y) ? LIME2 : HAND2) },
      { d: -0.5 * T, col: () => INK },
      { d: 0.5 * T, col: () => (R() < 0.5 ? RED2 : RED) },
      { d: 1.5 * T, col: () => (R() < 0.22 ? RED2 : RED) },
      { d: 2.5 * T, col: () => (R() < 0.22 ? RED2 : RED) }];
    const STEP = 2, cand = rows.map(() => []);
    for (let y = 0; y < sandTop - T * 0.7; y += STEP) for (let x = 600; x < 1400; x += STEP) {
      const d = D(x, y); rows.forEach((r, i) => { if (Math.abs(d - r.d) < STEP * 0.6 && (r.d > 0 || edge(x, y, -r.d))) cand[i].push([x, y]); });
    }
    rows.forEach((r, i) => {
      const C = cand[i], got = [], grid = {}, key = (x, y) => Math.floor(x / T) + ',' + Math.floor(y / T), min = T * 0.98;
      for (let n = C.length - 1; n > 0; n--) { const m = Math.floor(R() * (n + 1)); const t0 = C[n]; C[n] = C[m]; C[m] = t0; }
      C.sort((a, b) => a[1] - b[1] || a[0] - b[0]);   // laid in order, top to bottom, so the row closes up without gaps
      for (const [x, y] of C) {
        let ok = true;
        for (let gx = -1; gx <= 1 && ok; gx++) for (let gy = -1; gy <= 1 && ok; gy++) for (const [px, py] of grid[(Math.floor(x / T) + gx) + ',' + (Math.floor(y / T) + gy)] || []) if (Math.hypot(px - x, py - y) < min) { ok = false; break; }
        if (!ok) continue;
        (grid[key(x, y)] = grid[key(x, y)] || []).push([x, y]); got.push([x, y]);
      }
      got.forEach(([x, y]) => {
        const gx = D(x + 1, y) - D(x - 1, y), gy = D(x, y + 1) - D(x, y - 1), a = Math.atan2(gy, gx) * 180 / Math.PI, sz = T - 1.8 - R() * 1.2;
        out += '<rect x="' + f1(x - sz / 2) + '" y="' + f1(y - sz / 2) + '" width="' + f1(sz) + '" height="' + f1(sz) + '" fill="' + r.col(x, y) + '" transform="rotate(' + f1(a + (R() - 0.5) * 6) + ' ' + f1(x) + ' ' + f1(y) + ')"/>';
      });
    });
    return out + '</svg>';
  }
  // the end art: the Emperor's laurel, the rebels' broken chain or the usurper's dagger, big, on a plain stone ground
  const endArt = side => '<svg class="td-endart" viewBox="0 0 100 100" aria-hidden="true"><use href="#td-' + (side === 'emp' ? 'emp' : side === 'rebel' ? 'rebel' : side === 'usurper' ? 'usurper' : 'down') + '"/></svg>';

  const api = { SYM, sprite, icon, ring, cover, endArt, COL: { INK, LIME, SAND, RED, VERD, PURP } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ThumbsArt = api;
})(this);
