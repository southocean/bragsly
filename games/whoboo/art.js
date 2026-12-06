/* Who Goes Boo?: the art, drawn in code (docs/games/whoboo.md, Art direction). A mid-century gag cartoon in brush pen and
   ink wash: one loose ink line of uneven weight, flat grey-blue washes for the night, cream paper where a candle is lit, one
   warm colour (candle yellow) and one ghost colour (mint, only once the ghost is out). No gradients, no glow, no gloss.
   - sprite(): the symbols, put into the page once (outside #app); everything else <use>s them.
   - icon(k, cls): an inline <svg> that uses symbol k.
   - cover(): the 16:9 cover (art/whoboo/make_cover.py renders it to art/whoboo/cover.webp).
   - endArt(side): the end vignette (the sun over the roof, or the ghost waving from the Turret).
   Furniture draws in currentColor with its fill in var(--wb-f): a dark room tints it wash-on-wash, a lit room ink-on-cream.
   Works in the browser (window.WhoBooArt) and in node (require), so the cover is drawn by the same code as the game. */
(function (root) {
  'use strict';
  const INK = '#16181D', NIGHT = '#2E3440', WASH = '#4A5263', CREAM = '#F2EAD8', CANDLE = '#F2C14E', MINT = '#BFE3D0', SHEET = '#F7F3EA';
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const f1 = x => (Math.round(x * 10) / 10).toString();

  /* a brush stroke: a smooth path through points, each nudged by a seeded wobble (so a line looks drawn, never ruled) */
  function wob(pts, seed, amp, closed) {
    const r = rng(seed), P = pts.map(([x, y]) => [x + (r() - 0.5) * amp, y + (r() - 0.5) * amp]);
    const n = P.length, at = i => P[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
    let d = 'M' + f1(P[0][0]) + ' ' + f1(P[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      d += 'C' + f1(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f1(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + f1(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f1(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f1(p2[0]) + ' ' + f1(p2[1]);
    }
    return d + (closed ? 'Z' : '');
  }
  const S = (w, c) => ' fill="none" stroke="' + (c || 'currentColor') + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"';
  const FILL = 'var(--wb-f, ' + CREAM + ')';
  const shape = (d, w, fill) => '<path d="' + d + '" fill="' + (fill || FILL) + '" stroke="currentColor" stroke-width="' + (w || 4) + '" stroke-linejoin="round" stroke-linecap="round"/>';
  const line = (d, w) => '<path d="' + d + '"' + S(w || 4) + '/>';

  /* ---------- the sheet ghost: a bell of bedsheet, two eye holes, ordinary shoes underneath ---------- */
  function ghost(o) {
    o = o || {};
    const up = o.up, body = up
      ? [[50, 10], [64, 14], [72, 28], [86, 14], [94, 20], [80, 40], [78, 60], [84, 82], [74, 78], [64, 84], [54, 78], [44, 85], [34, 78], [24, 84], [18, 80], [22, 60], [20, 40], [6, 20], [14, 14], [28, 28], [36, 14]]
      : [[50, 10], [66, 16], [74, 34], [76, 56], [82, 82], [72, 78], [62, 84], [52, 78], [42, 85], [32, 78], [22, 84], [20, 80], [24, 56], [26, 34], [34, 16]];
    const fill = o.fill || SHEET;
    // a shorter sheet (o.hem: its lowest point) shows the socks: it's one of your friends under there
    const B = o.hem ? body.map(([x, y]) => [x, 10 + (y - 10) * (o.hem - 10) / 75]) : body;
    let h = '';
    if (o.socks) h += '<path d="M37 72 h8 v14 h-8 z M56 72 h8 v14 h-8 z" fill="' + SHEET + '" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<path d="M37 76 h8 M37 80 h8 M37 84 h8 M56 76 h8 M56 80 h8 M56 84 h8" stroke="#B0413A" stroke-width="2.2"/>';
    if (o.shoes !== false) h += '<path d="M33 84 h11 c3 0 6 3 6 6 v2 h-20 c0-4 1-8 3-8z" fill="#5B3A24" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M56 84 h11 c2 0 3 4 3 8 h-20 v-2 c0-3 3-6 6-6z" fill="#5B3A24" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M36 80 v5 M42 80 v5 M58 80 v5 M64 80 v5" stroke="' + INK + '" stroke-width="2.4"/>';
    h += '<path d="' + wob(B, o.seed || 3, 2.2, true) + '" fill="' + fill + '" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>';
    h += line(wob([[40, 46], [44, 64], [42, 76]], 9, 1.5), 2.2).replace('currentColor', INK) + line(wob([[60, 48], [57, 66], [60, 77]], 11, 1.5), 2.2).replace('currentColor', INK);
    h += '<ellipse cx="41" cy="32" rx="4.4" ry="6" fill="' + INK + '"/><ellipse cx="57" cy="31" rx="4.4" ry="6" fill="' + INK + '"/>';
    if (o.mouth) h += '<ellipse cx="49" cy="46" rx="6" ry="8" fill="' + INK + '"/>';
    return h;
  }

  /* ---------- the symbols (viewBox 0 0 100 100) ---------- */
  const SYM = {
    // the cursed objects
    portrait: shape('M18 8 h64 v84 h-64 z', 5, '#8A6A3A') + shape('M28 18 h44 v64 h-44 z', 3) +
      '<path d="' + wob([[50, 30], [60, 34], [62, 46], [56, 56], [44, 56], [38, 46], [40, 34]], 5, 2, true) + '" fill="none" stroke="currentColor" stroke-width="3"/>' +
      '<path d="M32 82 C 36 64, 64 64, 68 82" fill="none" stroke="currentColor" stroke-width="3"/>' +
      '<circle cx="46" cy="43" r="2.6" fill="currentColor"/><circle cx="55" cy="43" r="2.6" fill="currentColor"/>' + line('M43 38 l6 2 M58 38 l-6 2', 2.4) + line('M45 51 c3 -2 7 -2 10 0', 2.4),
    musicbox: shape('M12 46 h76 v40 h-76 z', 4.5, '#8A6A3A') + shape('M12 46 l10 -18 h76 l-10 18 z', 4, FILL) + line('M88 46 l10 -18', 4) + line('M20 66 h60', 3) +
      '<circle cx="50" cy="66" r="5" fill="currentColor"/>' + line('M94 64 h4 v-10', 4) +
      line('M30 20 c0 -6 6 -6 6 0 v-12 M44 14 c0 -6 6 -6 6 0 v-12', 2.6),
    dummy: '<path d="' + wob([[50, 12], [68, 18], [72, 40], [66, 58], [50, 64], [34, 58], [28, 40], [32, 18]], 4, 2, true) + '" fill="' + FILL + '" stroke="currentColor" stroke-width="4.5"/>' +
      '<circle cx="42" cy="34" r="4.5" fill="currentColor"/><circle cx="58" cy="34" r="4.5" fill="currentColor"/>' + line('M36 26 l9 3 M64 26 l-9 3', 3) +
      line('M40 46 h20 M42 46 v12 M58 46 v12', 3.4) + '<circle cx="34" cy="44" r="4" fill="#C9766A"/><circle cx="66" cy="44" r="4" fill="#C9766A"/>' +
      shape('M30 64 h40 l8 28 h-56 z', 4, NIGHT) + shape('M44 64 l6 8 l6 -8 z', 2.5, '#B0413A'),
    teeth: shape('M24 30 h52 l-4 60 h-44 z', 4, 'rgba(242,234,216,.35)') + line('M24 30 l2 16 h48 l2 -16', 3) +
      shape(wob([[30, 50], [50, 46], [70, 50], [66, 60], [50, 62], [34, 60]], 7, 1.2, true), 3.2, '#D98C8C') +
      shape('M34 58 h32 v6 h-32 z', 2.6, SHEET) + shape(wob([[32, 74], [50, 70], [68, 74], [64, 84], [50, 86], [36, 84]], 8, 1.2, true), 3.2, '#D98C8C') +
      shape('M36 70 h28 v6 h-28 z', 2.6, SHEET) + line('M14 46 l-6 -4 M14 56 h-8 M86 46 l6 -4 M86 56 h8', 3),
    // the items
    key: '<circle cx="28" cy="40" r="16" fill="none" stroke="currentColor" stroke-width="6"/>' + '<circle cx="28" cy="40" r="6" fill="currentColor"/>' +
      line('M42 48 L 86 74', 7) + line('M70 64 l-6 10 M80 70 l-6 10', 6),
    salt: shape('M34 30 h32 l4 60 h-40 z', 4.5) + shape('M36 14 h28 l2 16 h-32 z', 4, '#9AA0A8') + '<circle cx="44" cy="20" r="2" fill="currentColor"/><circle cx="52" cy="22" r="2" fill="currentColor"/><circle cx="58" cy="19" r="2" fill="currentColor"/>' +
      line('M40 56 h20', 3) + line('M20 8 l-6 -4 M80 8 l6 -4 M50 6 v-4', 2.6),
    camera: shape('M10 34 h80 v50 h-80 z', 4.5, NIGHT) + shape('M30 22 h22 l4 12 h-30 z', 4, NIGHT) +
      '<circle cx="50" cy="58" r="17" fill="' + FILL + '" stroke="currentColor" stroke-width="4.5"/><circle cx="50" cy="58" r="7" fill="currentColor"/>' + shape('M72 24 h14 v10 h-14 z', 3, CANDLE),
    // the events
    bats: [[30, 40, 1], [66, 30, .8], [58, 66, .9]].map(([x, y, k], i) => '<path transform="translate(' + x + ' ' + y + ') scale(' + k + ')" d="M0 0 c-6 -8 -14 -10 -24 -6 c4 2 6 6 4 10 c-4 -2 -8 -2 -10 2 c8 0 14 2 18 6 c2 -6 6 -8 12 -8 c6 0 10 2 12 8 c4 -4 10 -6 18 -6 c-2 -4 -6 -4 -10 -2 c-2 -4 0 -8 4 -10 c-10 -4 -18 -2 -24 6z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>').join(''),
    lift: shape('M22 8 h56 v84 h-56 z', 4.5) + line('M22 46 h56', 3.4) + shape('M30 18 h40 v22 h-40 z', 3, NIGHT) + line('M50 2 v16', 3) + shape('M40 56 l10 -8 l10 8 z M40 70 l10 8 l10 -8 z', 3, 'currentColor'),
    flicker: shape('M40 50 h20 v40 h-20 z', 4) + line('M50 50 v-6', 3) +
      '<path d="' + wob([[50, 14], [58, 30], [54, 42], [46, 42], [42, 30]], 6, 2, true) + '" fill="' + CANDLE + '" stroke="currentColor" stroke-width="3"/>' +
      line('M22 22 l8 8 M78 22 l-8 8 M14 44 h10 M86 44 h-10', 3.4),
    sleep: shape('M8 54 h84 v20 h-84 z', 4.5) + shape('M8 44 c0 -6 4 -8 8 -8 h20 v18 h-28 z', 3.4, SHEET) + line('M8 74 v14 M92 74 v14', 5) +
      '<text x="56" y="34" font-family="Georgia, serif" font-size="22" font-weight="700" fill="currentColor">z</text><text x="70" y="22" font-family="Georgia, serif" font-size="16" font-weight="700" fill="currentColor">z</text>',
    biscuits: '<ellipse cx="50" cy="70" rx="42" ry="14" fill="' + FILL + '" stroke="currentColor" stroke-width="4"/>' +
      [[34, 58], [56, 56], [46, 46]].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="13" fill="#C89A5A" stroke="currentColor" stroke-width="3.4"/><circle cx="' + (x - 4) + '" cy="' + (y - 2) + '" r="1.8" fill="currentColor"/><circle cx="' + (x + 4) + '" cy="' + (y + 3) + '" r="1.8" fill="currentColor"/>').join(''),
    // the ghost: hidden (a friend under a sheet: the cover's joke), out (mint), and BOO (arms up, mouth open)
    ghost: ghost(),
    ghostout: ghost({ fill: MINT, seed: 5 }),
    boo: ghost({ up: true, mouth: true, seed: 7 }),
    // the candle (me), the clock face (the strip)
    candle: shape('M40 46 h20 v44 h-20 z', 4, SHEET) + '<path d="M40 56 c6 2 8 -2 10 4" fill="none" stroke="currentColor" stroke-width="2.6"/>' + line('M50 46 v-6', 3) +
      '<path d="' + wob([[50, 8], [60, 26], [56, 38], [44, 38], [40, 26]], 6, 2, true) + '" fill="' + CANDLE + '" stroke="currentColor" stroke-width="3.4"/>' + shape('M28 90 h44', 5),
    clock: '<circle cx="50" cy="50" r="42" fill="' + FILL + '" stroke="currentColor" stroke-width="5"/>' +
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => { const a = i * Math.PI / 6, r1 = i % 3 ? 33 : 29; return line('M' + f1(50 + Math.sin(a) * r1) + ' ' + f1(50 - Math.cos(a) * r1) + 'L' + f1(50 + Math.sin(a) * 37) + ' ' + f1(50 - Math.cos(a) * 37), i % 3 ? 2.4 : 4); }).join('') +
      '<circle cx="50" cy="50" r="4" fill="currentColor"/>',
    door: shape('M30 12 h40 v80 h-40 z', 4.5, CANDLE) + '<circle cx="62" cy="54" r="3" fill="currentColor"/>',
    // the furniture: one silhouette a room
    attic: shape(wob([[16, 92], [16, 56], [30, 48], [70, 48], [84, 56], [84, 92]], 21, 1.5, true), 4) + line('M16 66 h68 M30 48 v44 M70 48 v44', 3) +
      line('M6 6 L 40 40 M6 6 L 30 6 M6 6 L 6 30 M6 22 C 14 18, 18 14, 22 6 M6 14 C 10 12, 12 10, 14 6', 2.2),
    boxroom: shape('M10 58 h44 v34 h-44 z', 4) + shape('M54 46 h36 v46 h-36 z', 4) + shape('M18 30 h34 v28 h-34 z', 4) + line('M32 58 v34 M72 46 v46 M35 30 v28', 2.6),
    tower: shape('M20 92 V 40 C 20 12, 80 12, 80 40 V 92 Z', 4.5, NIGHT) + line('M50 18 V 92 M20 54 H 80', 3.4) +
      '<circle cx="66" cy="34" r="7" fill="' + SHEET + '" stroke="currentColor" stroke-width="2.4"/>',
    nursery: shape('M18 32 v58 M82 32 v58', 5) + shape('M18 70 h64', 5) + line('M18 40 h64 M30 40 v30 M42 40 v30 M54 40 v30 M66 40 v30', 3) +
      line('M70 70 c8 6 18 6 24 0', 4) + '<circle cx="86" cy="22" r="7" fill="' + FILL + '" stroke="currentColor" stroke-width="3"/>' + line('M86 29 v8', 3),
    landing: line('M6 92 L 94 30', 5) + line('M6 76 L 94 14', 4) + [16, 32, 48, 64, 80].map(x => line('M' + x + ' ' + f1(76 - (x - 6) * 0.705) + ' v ' + 16, 3.2)).join('') + '<circle cx="94" cy="12" r="5" fill="currentColor"/>',
    bathroom: shape(wob([[8, 50], [92, 50], [88, 72], [74, 80], [26, 80], [12, 72]], 31, 1.5, true), 4.5) + line('M22 80 l-4 10 M78 80 l4 10', 4.5) +
      line('M86 50 V 24 C 86 14, 72 14, 72 24', 4) + line('M72 28 v4', 3),
    library: shape('M14 8 h72 v84 h-72 z', 4.5) + line('M14 36 h72 M14 64 h72', 3.6) +
      [[20, 14], [28, 16], [36, 12], [50, 18], [58, 14], [22, 42], [32, 44], [40, 40], [62, 42], [72, 44], [20, 70], [34, 72], [48, 68], [56, 70], [70, 72]].map(([x, y], i) => line('M' + x + ' ' + (y + 1) + ' V ' + (Math.floor((y - 8) / 28) * 28 + 35), i % 3 ? 4 : 5)).join(''),
    hall: shape('M36 6 h28 v20 h-28 z M38 26 h24 v66 h-24 z', 4.5) + '<circle cx="50" cy="16" r="7" fill="' + SHEET + '" stroke="currentColor" stroke-width="2.4"/>' +
      line('M50 30 V 70', 2.4) + '<circle cx="50" cy="72" r="6" fill="' + CANDLE + '" stroke="currentColor" stroke-width="2.6"/>',
    kitchen: shape('M12 50 h76 v42 h-76 z', 4.5) + shape('M20 60 h28 v24 h-28 z', 3) + line('M60 62 h18 M60 72 h18', 3.4) +
      shape('M28 36 c0 -10 30 -10 30 0 v14 h-30 z', 4, NIGHT) + line('M22 40 h6 M58 40 h6', 4) + line('M38 24 c-4 -6 4 -10 0 -18 M48 24 c-4 -6 4 -10 0 -18', 2.4),
    wine: [[24, 70], [58, 70], [41, 42]].map(([x, y]) => '<ellipse cx="' + x + '" cy="' + y + '" rx="17" ry="20" fill="' + FILL + '" stroke="currentColor" stroke-width="4"/><ellipse cx="' + x + '" cy="' + y + '" rx="7" ry="9" fill="none" stroke="currentColor" stroke-width="2.4"/>').join('') +
      line('M78 92 V 30 M90 92 V 30', 3.6) + line('M78 46 h12 M78 62 h12 M78 78 h12', 3),
    boiler: shape('M22 22 h44 v70 h-44 z', 4.5) + '<circle cx="44" cy="50" r="10" fill="' + FILL + '" stroke="currentColor" stroke-width="3"/>' + line('M44 50 l6 -5', 3) +
      line('M66 34 h16 V 6 M66 70 h22 V 92 M30 22 V 8', 6) + shape('M30 74 h28 v10 h-28 z', 3, CANDLE),
    laundry: line('M4 20 C 30 30, 70 30, 96 20', 3) + shape('M14 24 h22 v30 l-4 -4 l-4 4 l-4 -4 l-4 4 l-6 -4 z', 3.4, SHEET) + shape('M58 26 h26 l-2 18 h-22 z', 3.4) +
      shape('M30 66 h40 v26 h-40 z', 4) + '<circle cx="50" cy="66" r="10" fill="' + FILL + '" stroke="currentColor" stroke-width="3.4"/>' + line('M70 70 c10 0 12 -10 6 -14', 3.4)
  };

  function sprite() {
    return '<svg id="wb-sprite" xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">' +
      Object.keys(SYM).map(k => '<symbol id="wb-' + k + '" viewBox="0 0 100 100" overflow="visible">' + SYM[k] + '</symbol>').join('') + '</svg>';
  }
  const icon = (k, cls) => '<svg class="wb-i wb-i-' + k + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" aria-hidden="true"><use href="#wb-' + k + '"/></svg>';

  /* ---------- the cover: a sheet ghost with ordinary shoes in a lit doorway, arms up mid-BOO; the night all round ----------
     Off-centre right; a crooked banister and a picture frame in the wash on the left; a lot of empty night. */
  function cover() {
    const W = 1600, H = 900, r = rng(17);
    const brush = '<filter id="wbc-brush" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>';
    // the wash: two flat tones laid in loose bands (the brush shows at their edges)
    // the cover's night leans plum, off the navy of the other night covers on the front page
    const PLUM = '#382F40', PLUM2 = '#54485E';
    let wash = '<rect width="' + W + '" height="' + H + '" fill="' + PLUM + '"/>';
    for (let i = 0; i < 4; i++) { const y = 60 + i * 190 + r() * 40; wash += '<path d="' + wob([[-40, y], [400, y - 20 + r() * 40], [800, y + r() * 30], [1200, y - 10 + r() * 30], [1660, y + r() * 20], [1660, y + 60], [1200, y + 70], [800, y + 50 + r() * 20], [400, y + 64], [-40, y + 50]], 30 + i, 14, true) + '" fill="' + PLUM2 + '" opacity=".3"/>'; }
    // the floor: a darker band, boards in loose ink
    const fy = 770;
    let floor = '<path d="' + wob([[-40, fy], [600, fy + 6], [1660, fy - 4], [1660, H + 40], [-40, H + 40]], 40, 6, true) + '" fill="' + INK + '" opacity=".55"/>';
    // the doorway: a tall candle-yellow rectangle, the light spilling as a flat pool on the floor
    const dx = 960, dw = 300, dt = 170;
    const P = pts => 'M' + pts.map(q => q.join(' ')).join(' L ');
    const door = '<path d="' + P([[dx, fy], [dx, dt], [dx + dw, dt], [dx + dw, fy]]) + 'Z" fill="' + CANDLE + '"/>' +
      '<path d="' + P([[dx, fy], [dx + dw, fy], [dx + dw + 230, H + 10], [dx - 250, H + 10]]) + 'Z" fill="#C99A3C"/>' +
      '<path d="' + P([[dx - 16, fy + 4], [dx - 16, dt - 16], [dx + dw + 16, dt - 16], [dx + dw + 16, fy + 4]]) + '" fill="none" stroke="' + INK + '" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>' +
      // the open door leaf, in the wash, swung out into the room
      '<path d="' + P([[dx + dw + 18, dt - 12], [dx + dw + 128, dt + 34], [dx + dw + 128, fy - 26], [dx + dw + 18, fy + 4]]) + 'Z" fill="' + PLUM2 + '" stroke="' + INK + '" stroke-width="10" stroke-linejoin="round"/>' +
      '<circle cx="' + (dx + dw + 100) + '" cy="' + (fy - 300) + '" r="9" fill="' + INK + '"/>';
    // the ghost in the doorway: arms up, the shoes on the threshold; its shadow on the lit floor
    const gs = 4.4, gx = dx + dw / 2 - 50 * gs, gy = fy - 92 * gs;
    const g = '<ellipse cx="' + (dx + dw / 2) + '" cy="' + (fy + 40) + '" rx="190" ry="26" fill="' + INK + '" opacity=".35"/>' +
      '<g transform="translate(' + f1(gx) + ' ' + f1(gy) + ') scale(' + gs + ')" stroke-width="1">' + ghost({ up: true, mouth: true, seed: 7, socks: true, hem: 74 }).replace(/stroke-width="4"/g, 'stroke-width="2.4"').replace(/stroke-width="3"/g, 'stroke-width="1.8"').replace(/stroke-width="2\.2"/g, 'stroke-width="1.4"') + '</g>';
    // the banister climbing out of the dark on the left, a picture frame askew, a skirting line
    const bx0 = 40, by0 = fy + 30;
    let ban = '<path d="' + wob([[bx0 - 120, by0 + 60], [bx0 + 160, by0 - 150], [bx0 + 420, by0 - 320], [bx0 + 600, by0 - 420]], 51, 10, false) + '"' + S(13, INK) + '/>' +
      '<path d="' + wob([[bx0 - 120, by0 + 150], [bx0 + 160, by0 - 60], [bx0 + 420, by0 - 230], [bx0 + 600, by0 - 330]], 53, 10, false) + '"' + S(9, INK) + '/>';
    for (let i = 0; i < 9; i++) { const t = i / 8, x = bx0 - 60 + t * 640, y = by0 + 26 - t * 440; ban += '<path d="' + wob([[x, y], [x + 2, y + 50], [x, y + 90]], 60 + i, 5, false) + '"' + S(7, INK) + '/>'; }
    ban += '<circle cx="' + (bx0 + 606) + '" cy="' + (by0 - 430) + '" r="16" fill="' + INK + '"/>';
    const frame = '<g transform="rotate(-7 270 230) translate(-290 -20)"><path d="' + wob([[470, 160], [650, 164], [648, 360], [472, 356]], 61, 6, true) + '" fill="' + PLUM2 + '" stroke="' + INK + '" stroke-width="11" stroke-linejoin="round"/>' +
      '<path d="' + wob([[560, 215], [596, 236], [598, 290], [560, 312], [524, 290], [526, 236]], 63, 4, true) + '" fill="none" stroke="' + INK + '" stroke-width="6"/>' +
      '<circle cx="548" cy="256" r="5" fill="' + INK + '"/><circle cx="574" cy="256" r="5" fill="' + INK + '"/></g>';
    const skirt = '<path d="' + wob([[-40, fy - 26], [500, fy - 22], [dx - 30, fy - 28]], 70, 4, false) + '"' + S(5, INK) + ' opacity=".7"/>' +
      '<path d="' + wob([[dx + dw + 130, fy - 30], [1660, fy - 24]], 71, 4, false) + '"' + S(5, INK) + ' opacity=".7"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '"><defs>' + brush + '</defs>' + wash +
      '<g filter="url(#wbc-brush)">' + floor + skirt + frame + ban + door + '</g>' + g + '</svg>';
  }

  /* ---------- the end vignette ---------- */
  function endArt(side) {
    // heroes: the sun comes up behind the roof (all of it inside the frame); ghost: the house at night, the ghost waving from the Turret window
    if (side === 'heroes') return '<svg class="wb-endart" viewBox="0 0 120 100" aria-hidden="true"><rect width="120" height="100" rx="10" fill="' + CREAM + '"/>' +
      [[60, 8], [26, 22], [94, 22]].map(([x, y], i) => '<path d="M' + x + ' ' + y + ' v-5" stroke="' + INK + '" stroke-width="3" stroke-linecap="round" class="wb-ray" style="animation-delay:' + (i * 160) + 'ms"/>').join('') +
      '<circle cx="60" cy="48" r="26" fill="' + CANDLE + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M34 88 V 58 L 60 38 L 86 58 V 88 Z" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M53 88 v-15 h14 v15" fill="' + NIGHT + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/><path d="M10 88 h100" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/></svg>';
    return '<svg class="wb-endart" viewBox="0 0 120 100" aria-hidden="true"><rect width="120" height="100" rx="10" fill="' + NIGHT + '"/>' +
      '<path d="M24 92 V 56 L 52 34 L 80 56 V 92 Z" fill="' + WASH + '" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M80 92 V 40 H 104 V 92 Z M76 42 L 92 22 L 108 42 Z" fill="' + WASH + '" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<rect x="44" y="62" width="16" height="18" fill="' + CANDLE + '" stroke="' + INK + '" stroke-width="3"/><rect x="84" y="46" width="16" height="22" fill="' + CANDLE + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<g transform="translate(83 44) scale(.18)"><g class="wb-wave">' + ghost({ up: true, fill: MINT, shoes: false, seed: 5 }) + '</g></g><path d="M10 92 h100" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/></svg>';
  }

  const api = { INK, NIGHT, WASH, CREAM, CANDLE, MINT, SHEET, sprite, icon, cover, endArt, SYM, wob };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.WhoBooArt = api;
})(this);
