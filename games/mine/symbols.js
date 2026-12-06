/* Mine!: the 57 lost things, drawn in code (docs/games/mine.md, Art direction). Isotype / Otl Aicher pictograms: solid flat
   silhouettes built from circles, rectangles and 45° angles, no outlines, no perspective, details cut out as chalk negative
   space. One hand for all 57: a 100 × 100 artboard, each silhouette filling about 84 × 84 round its visual centre (50, 50),
   lines as 8-unit rounded bars, cut-outs at least ~5 units wide so they survive a 28 px symbol. One ink per symbol.
   Browser: window.MineArt (the sprite goes into the page once, symbols are drawn with <use href="#mn-<key>">).
   Node: module.exports (art/mine/make_cover.py draws the cover from the same shapes). No text in any picture. */
(function (root) {
  'use strict';
  const CHALK = '#F8F4EA';
  // the five inks: vermilion, ultramarine, jade, ink (saffron is the field, never a symbol)
  const INK = { v: '#D9472B', u: '#2648A0', j: '#1E8466', k: '#1B1B1B', s: '#F0A830', chalk: CHALK };

  // tiny builders: filled ink (currentColor), chalk cut-outs, ink and chalk bars
  const c = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
  const cc = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + CHALK + '"/>';
  const e = (x, y, rx, ry, rot) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"' + (rot ? ' transform="rotate(' + rot + ' ' + x + ' ' + y + ')"' : '') + '/>';
  const ec = (x, y, rx, ry) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + CHALK + '"/>';
  const r = (x, y, w, h, rx) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + '/>';
  const rc = (x, y, w, h, rx) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + CHALK + '"/>';
  const p = d => '<path d="' + d + '"/>';
  const pc = d => '<path d="' + d + '" fill="' + CHALK + '"/>';
  const l = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 8) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const lc = (d, w) => '<path d="' + d + '" fill="none" stroke="' + CHALK + '" stroke-width="' + (w || 5) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const ring = (x, y, rr, w) => '<circle cx="' + x + '" cy="' + y + '" r="' + rr + '" fill="none" stroke="currentColor" stroke-width="' + (w || 8) + '"/>';
  const g = (tf, inner) => '<g transform="' + tf + '">' + inner + '</g>';
  const f1 = n => +n.toFixed(1);
  // a star / sun ray polygon
  function star(cx, cy, R, rr, n, a0) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) { const a = (a0 || 0) + i * Math.PI / n, d = i % 2 ? rr : R; pts.push(f1(cx + d * Math.sin(a)) + ',' + f1(cy - d * Math.cos(a))); }
    return '<polygon points="' + pts.join(' ') + '"/>';
  }
  function rays(cx, cy, r0, r1, n, half) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const a = i * 2 * Math.PI / n, h = half * Math.PI / 180;
      s += '<polygon points="' + [[a, r1], [a - h, r0], [a + h, r0]].map(([b, d]) => f1(cx + d * Math.sin(b)) + ',' + f1(cy - d * Math.cos(b))).join(' ') + '"/>';
    }
    return s;
  }
  // a regular polygon (the ball's patch)
  function poly(cx, cy, R, n, a0, cls) {
    const pts = []; for (let i = 0; i < n; i++) { const a = (a0 || 0) + i * 2 * Math.PI / n; pts.push(f1(cx + R * Math.sin(a)) + ',' + f1(cy - R * Math.cos(a))); }
    return '<polygon points="' + pts.join(' ') + '"' + (cls ? ' fill="' + cls + '"' : '') + '/>';
  }
  const spokes = (cx, cy, r0, r1, n, w) => Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n; return '<path d="M' + f1(cx + r0 * Math.sin(a)) + ' ' + f1(cy - r0 * Math.cos(a)) + ' L' + f1(cx + r1 * Math.sin(a)) + ' ' + f1(cy - r1 * Math.cos(a)) + '" stroke="' + CHALK + '" stroke-width="' + w + '" stroke-linecap="round"/>'; }).join('');
  const petals = (cx, cy, d, rr, n) => Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n; return c(f1(cx + d * Math.sin(a)), f1(cy - d * Math.cos(a)), rr); }).join('');

  // key: [ink, shapes]; the order is the engine's (SYMS): the first 31 are the easy deck
  const S = {
    umbrella: ['v', p('M8 54 A42 42 0 0 1 92 54 A10.5 9 0 0 0 71 54 A10.5 9 0 0 0 50 54 A10.5 9 0 0 0 29 54 A10.5 9 0 0 0 8 54 Z') + r(46, 7, 8, 10, 3) + l('M50 50 V80 a8 8 0 0 1 -16 0')],
    key: ['k', g('rotate(-30 50 50)', c(24, 50, 18) + cc(24, 50, 8) + r(38, 44, 54, 12, 3) + r(70, 54, 8, 14, 2) + r(82, 54, 9, 20, 2))],
    duck: ['u', p('M8 50 C16 56 24 58 32 56 C42 54 52 56 58 58 C70 52 86 56 88 68 C90 82 76 90 56 90 H38 C20 90 8 78 8 50 Z') + c(60, 36, 18) + c(60, 50, 12) + p('M74 30 L94 37 L74 44 Z') + cc(64, 32, 3.8) + pc('M30 68 C40 62 54 63 62 70 C52 77 38 76 30 68 Z')],
    passport: ['u', r(18, 6, 64, 88, 6) + '<circle cx="50" cy="40" r="17" fill="none" stroke="' + CHALK + '" stroke-width="5"/>' + '<ellipse cx="50" cy="40" rx="7" ry="17" fill="none" stroke="' + CHALK + '" stroke-width="4"/>' + lc('M33 40 H67', 4) + rc(30, 68, 40, 6, 3) + rc(37, 79, 26, 5, 2.5)],
    apple: ['v', p('M50 32 C38 20 12 26 12 52 C12 76 30 92 50 86 C70 92 88 76 88 52 C88 26 62 20 50 32 Z') + l('M50 32 C50 24 52 17 56 11', 7) + e(68, 18, 12, 6, -30)],
    bowtie: ['u', p('M6 24 C6 20 9 19 13 21 L44 38 V62 L13 79 C9 81 6 80 6 76 Z') + p('M94 24 C94 20 91 19 87 21 L56 38 V62 L87 79 C91 81 94 80 94 76 Z') + r(38, 34, 24, 32, 7) + lc('M18 38 L32 46 M18 62 L32 54 M82 38 L68 46 M82 62 L68 54', 4)],
    cat: ['k', c(50, 30, 17) + p('M34 24 L36 6 L48 16 Z') + p('M66 24 L64 6 L52 16 Z') + r(41, 40, 18, 12) + p('M28 92 C26 66 36 48 50 48 C64 48 74 66 72 92 Z') + l('M70 88 C88 88 92 68 84 54') + cc(43, 29, 3.8) + cc(57, 29, 3.8)],
    dog: ['v', r(14, 42, 58, 24, 12) + r(18, 58, 11, 32, 4) + r(55, 58, 11, 32, 4) + c(72, 34, 16) + r(76, 34, 18, 13, 5) + l('M18 46 L8 30') + p('M60 22 C52 28 50 46 57 56 C64 54 68 40 66 26 Z') + lc('M60 22 C52 28 50 46 57 56 C64 54 68 40 66 26 Z', 3) + cc(77, 28, 3.6)],
    hat: ['k', p('M22 66 C20 12 80 12 78 66 Z') + r(6, 62, 88, 15, 7.5) + rc(22, 52, 56, 7)],
    boot: ['j', p('M26 8 H60 V52 C76 52 92 58 92 74 V90 H26 Z') + rc(44, 84, 20, 6) + rc(26, 76, 66, 3)],
    glasses: ['k', ring(29, 54, 15) + ring(71, 54, 15) + l('M43 50 Q50 43 57 50', 7) + l('M14 50 L8 36', 7) + l('M86 50 L92 36', 7)],
    teapot: ['j', e(46, 64, 30, 24) + r(30, 34, 32, 8, 3) + c(46, 28, 6) + p('M70 58 L88 34 L94 38 L80 74 Z') + l('M18 52 C4 54 4 76 18 76')],
    bicycle: ['u', ring(22, 66, 15, 7) + ring(78, 66, 15, 7) + l('M22 66 L38 38 H66 L78 66 M38 38 L52 66 L66 38', 6) + r(30, 28, 18, 7, 3.5) + l('M66 38 L69 24 H80', 6)],
    guitar: ['v', g('rotate(35 50 50)', c(50, 72, 20) + c(50, 47, 15) + r(46, 14, 8, 34, 2) + r(42, 4, 16, 13, 3) + cc(50, 63, 6.5) + rc(41, 79, 18, 5, 2))],
    handbag: ['v', l('M30 44 C30 10 70 10 70 44', 8) + p('M18 40 H82 L90 90 H10 Z') + rc(14, 52, 72, 5) + cc(50, 60, 6)],
    balloon: ['u', e(50, 36, 26, 30) + p('M44 71 H56 L50 63 Z') + l('M50 71 C42 79 58 84 50 92', 6)],
    ball: ['j', c(50, 50, 42) + lc('M16 26 C38 38 38 62 16 74', 6) + lc('M84 26 C62 38 62 62 84 74', 6)],
    teeth: ['v', r(8, 18, 84, 32, 16) + r(8, 52, 84, 30, 15) + [16, 30, 44, 58, 72].map(x => rc(x + 1, 36, 11, 14, 3)).join('') + [22, 36, 50, 64].map(x => rc(x + 1, 52, 11, 13, 3)).join('')],
    headphones: ['k', l('M19 58 V48 C19 12 81 12 81 48 V58', 9) + r(8, 50, 24, 40, 10) + r(68, 50, 24, 40, 10) + rc(25, 56, 5, 28, 2.5) + rc(70, 56, 5, 28, 2.5)],
    sandal: ['v', g('rotate(18 50 50)', p('M50 4 C68 4 74 18 72 34 C70 48 64 56 64 70 C64 86 58 96 50 96 C42 96 36 86 36 70 C36 56 30 48 28 34 C26 18 32 4 50 4 Z') + lc('M50 20 L36 52 M50 20 L64 52', 7) + cc(50, 20, 5))],
    backpack: ['u', l('M38 22 C38 4 62 4 62 22', 7) + l('M22 34 C10 48 10 74 20 90', 6) + l('M78 34 C90 48 90 74 80 90', 6) + r(20, 18, 60, 76, 18) + rc(29, 54, 42, 32, 8) + r(34, 59, 32, 22, 5) + rc(29, 38, 42, 5, 2.5)],
    phone: ['k', r(26, 4, 48, 92, 10) + rc(31, 14, 38, 64, 3) + cc(50, 86, 4.5)],
    car: ['k', r(6, 46, 88, 26, 8) + p('M24 48 L34 26 H64 L80 48 Z') + pc('M36 45 L42 31 H48 V45 Z') + pc('M54 45 V31 H61 L69 45 Z') + cc(27, 74, 13) + cc(73, 74, 13) + c(27, 74, 9) + c(73, 74, 9)],
    sailboat: ['u', p('M8 70 H92 L80 90 H20 Z') + r(47, 6, 6, 66) + p('M57 10 V64 H90 Z') + p('M43 20 V64 H14 Z')],
    bell: ['k', p('M50 15 C30 15 26 32 26 50 C26 64 18 70 12 78 H88 C82 70 74 64 74 50 C74 32 70 15 50 15 Z') + c(50, 86, 7) + c(50, 11, 5)],
    scissors: ['k', ring(30, 76, 11) + ring(70, 76, 11) + p('M34 66 L72 8 L80 12 L46 70 Z') + p('M66 66 L28 8 L20 12 L54 70 Z') + cc(50, 50, 3.8)],
    trumpet: ['u', r(6, 42, 9, 16, 3) + r(13, 45, 50, 10) + p('M58 44 C70 44 78 30 94 20 V80 C78 70 70 56 58 56 Z') + r(26, 26, 7, 20, 2) + r(37, 26, 7, 20, 2) + r(48, 26, 7, 20, 2) + r(24, 22, 33, 6, 3) + l('M22 55 V72 H56 V55', 6)],
    wallet: ['j', r(6, 24, 80, 60, 8) + rc(6, 42, 80, 4) + rc(58, 34, 40, 30, 11) + r(62, 38, 32, 22, 9) + cc(80, 49, 4.5)],
    watch: ['j', r(36, 4, 28, 92, 7) + rc(36, 16, 28, 3) + rc(36, 81, 28, 3) + c(50, 50, 27) + cc(50, 50, 20) + l('M50 50 V38 M50 50 L59 55', 5) + r(75, 45, 7, 10, 2)],
    lipstick: ['v', r(28, 58, 44, 36, 4) + rc(28, 64, 44, 4) + r(35, 42, 30, 18, 2) + p('M38 42 V20 L62 6 V42 Z')],
    scarf: ['u', p('M14 26 C14 12 86 12 86 26 C86 40 14 40 14 26 Z') + ec(50, 25, 24, 6) + p('M26 34 H46 L44 80 H24 Z') + p('M48 34 H66 L76 74 H56 Z') + rc(24, 52, 22, 5) + rc(56, 50, 16, 5) + l('M27 86 V94 M35 86 V94 M43 86 V94', 4) + l('M59 80 V88 M67 80 V88 M75 80 V88', 4)],
    glove: ['v', p('M32 78 V36 C32 18 44 9 56 11 C70 13 78 25 78 40 V78 Z') + e(25, 52, 9, 17, -28) + r(30, 76, 50, 16, 3) + rc(30, 76, 50, 4) + lc('M24 46 C28 52 32 56 34 60', 4)],
    sock: ['v', p('M42 8 H74 V58 C74 78 62 90 44 90 H22 C10 90 6 76 16 70 L42 60 Z') + rc(42, 14, 32, 4) + rc(42, 23, 32, 4)],
    suitcase: ['k', r(8, 32, 84, 56, 8) + l('M37 32 V20 H63 V32', 7) + rc(25, 32, 6, 56) + rc(69, 32, 6, 56)],
    book: ['u', p('M6 20 C22 18 38 21 47 30 V88 C38 80 22 77 6 79 Z') + p('M94 20 C78 18 62 21 53 30 V88 C62 80 78 77 94 79 Z') + lc('M14 36 C24 35 32 37 39 42 M14 50 C24 49 32 51 39 56', 4) + lc('M86 36 C76 35 68 37 61 42 M86 50 C76 49 68 51 61 56', 4)],
    camera: ['k', r(6, 30, 88, 56, 8) + r(30, 19, 26, 14, 3) + cc(50, 58, 19) + c(50, 58, 11) + rc(72, 38, 12, 7, 2)],
    teddy: ['v', c(29, 14, 11) + c(71, 14, 11) + c(50, 34, 24) + e(50, 76, 22, 18) + e(24, 66, 10, 8, -30) + e(76, 66, 10, 8, 30) + e(30, 90, 12, 7) + e(70, 90, 12, 7) + cc(41, 29, 4) + cc(59, 29, 4) + ec(50, 43, 9, 6.5) + c(50, 40, 3)],
    kite: ['j', p('M50 6 L78 36 L50 70 L22 36 Z') + lc('M50 10 V66 M27 36 H73', 4) + l('M50 70 C40 78 60 84 50 93', 5) + p('M40 76 L48 80 L40 84 Z') + p('M60 84 L52 88 L60 92 Z')],
    drum: ['u', l('M28 26 L12 8', 6) + l('M72 26 L88 8', 6) + r(14, 36, 72, 42) + e(50, 78, 36, 11) + e(50, 36, 36, 11) + ec(50, 35, 31, 7) + lc('M17 48 L30 72 L43 48 L56 72 L69 48 L82 72', 4.5)],
    clock: ['u', c(23, 22, 12) + c(77, 22, 12) + l('M30 82 L22 93 M70 82 L78 93', 7) + '<circle cx="50" cy="54" r="34" fill="none" stroke="' + CHALK + '" stroke-width="4"/>' + c(50, 54, 32) + cc(50, 54, 24) + l('M50 54 V37 M50 54 L61 61', 6)],
    mug: ['k', r(14, 22, 54, 66, 6) + l('M68 38 H76 C89 38 89 72 76 72 H68')],
    bottle: ['j', p('M39 6 H61 V14 H58 V30 C58 36 70 40 70 50 V88 C70 91 68 92 66 92 H34 C32 92 30 91 30 88 V50 C30 40 42 36 42 30 V14 H39 Z') + rc(30, 56, 40, 18)],
    pear: ['j', p('M50 20 C40 20 38 32 36 42 C30 52 18 60 20 74 C22 88 36 94 50 94 C64 94 78 88 80 74 C82 60 70 52 64 42 C62 32 60 20 50 20 Z') + l('M50 22 V8', 6) + e(62, 13, 10, 5, -25)],
    banana: ['j', p('M12 20 C20 20 24 26 26 34 C32 56 54 68 82 58 C90 55 95 60 92 68 C80 92 26 90 12 50 C8 38 6 26 12 20 Z') + r(9, 10, 10, 14, 3)],
    ticket: ['v', p('M4 26 H96 V42 A8 8 0 0 0 96 58 V74 H4 V58 A8 8 0 0 0 4 42 Z') + rc(64, 30, 5, 9, 2) + rc(64, 45, 5, 9, 2) + rc(64, 60, 5, 9, 2) + rc(14, 40, 40, 6, 3) + rc(14, 53, 28, 6, 3)],
    cap: ['v', p('M8 66 C8 34 26 18 48 18 C70 18 84 34 84 60 V66 Z') + p('M56 58 H90 C97 58 98 70 90 72 H56 Z') + c(47, 16, 6) + lc('M47 22 C38 34 35 48 36 64', 4.5) + rc(8, 62, 50, 4)],
    dummy: ['v', e(50, 22, 11, 15) + p('M8 46 C8 34 30 32 50 32 C70 32 92 34 92 46 C92 58 70 60 50 60 C30 60 8 58 8 46 Z') + cc(24, 46, 5.5) + cc(76, 46, 5.5) + r(44, 56, 12, 10, 2) + ring(50, 78, 14, 8)],
    ring: ['u', '<circle cx="50" cy="64" r="26" fill="none" stroke="currentColor" stroke-width="11"/>' + p('M32 26 L40 12 H60 L68 26 L50 46 Z') + lc('M32 26 H68 M44 12 L50 26 L56 12', 3.5)],
    wig: ['v', p('M10 94 C2 52 16 6 50 6 C84 6 98 52 90 94 Z') + pc('M30 42 C40 42 52 34 62 26 C66 32 70 38 70 46 V70 C70 86 60 96 50 96 C40 96 30 86 30 70 Z') + lc('M36 8 C34 20 32 30 30 40', 4.5) + lc('M82 58 C86 66 86 76 82 86', 4)],
    rocket: ['v', p('M50 6 C66 20 68 46 63 72 H37 C32 46 34 20 50 6 Z') + p('M37 48 L21 68 V82 L37 72 Z') + p('M63 48 L79 68 V82 L63 72 Z') + cc(50, 34, 8) + p('M42 76 H58 L50 93 Z')],
    plane: ['k', r(45, 6, 10, 86, 5) + p('M6 52 L45 34 H55 L94 52 V60 L55 54 H45 L6 60 Z') + p('M29 86 L45 77 H55 L71 86 V92 H29 Z')],
    hammer: ['k', p('M14 12 H68 C78 12 87 18 92 28 L74 27 V34 H14 Z') + r(40, 30, 12, 62, 4)],
    pencil: ['u', g('rotate(-40 50 50)', r(4, 40, 12, 20, 3) + r(19, 40, 55, 20) + p('M74 40 L96 50 L74 60 Z') + pc('M74 40 L87 46 V54 L74 60 Z') + rc(16, 40, 3, 20) + lc('M22 50 H70', 3))],
    toothbrush: ['j', g('rotate(-30 50 50)', r(2, 50, 60, 12, 6) + r(58, 52, 18, 8) + r(72, 46, 26, 14, 4) + r(74, 26, 22, 22, 3) + rc(79, 26, 4, 16) + rc(87, 26, 4, 16))],
    cherries: ['v', l('M30 58 C34 38 44 24 58 14', 5) + l('M68 60 C66 42 62 28 58 14', 5) + e(71, 12, 13, 6, -18) + c(30, 72, 17) + c(68, 74, 17)],
    padlock: ['u', l('M33 48 V26 C33 2 67 2 67 26 V48', 9) + r(18, 44, 64, 50, 8) + cc(50, 64, 6.5) + rc(47, 64, 6, 16, 2)],
    comb: ['u', r(6, 24, 88, 20, 6) + Array.from({ length: 10 }, (_, i) => r(8 + i * 9, 40, 5, i % 2 ? 30 : 38, 2.5)).join('')]
  };
  const KEYS = Object.keys(S);
  const INKOF = {}; KEYS.forEach(k => { INKOF[k] = S[k][0]; });
  const inner = k => (S[k] ? S[k][1] : '');
  // one hidden sprite: every symbol a <g id="mn-<key>"> drawn in currentColor, centred on (50, 50)
  const sprite = () => '<svg id="mn-sprite" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden"><defs>' +
    KEYS.map(k => '<g id="mn-' + k + '" fill="currentColor">' + S[k][1] + '</g>').join('') + '</defs></svg>';

  // the crown (the leader's mark) and the pointing hand (the cover), in the same hand
  const CROWN = '<path d="M8 74 L4 30 L28 50 L50 18 L72 50 L96 30 L92 74 Z"/><rect x="8" y="76" width="84" height="12" rx="3"/>' + '<circle cx="4" cy="28" r="6"/><circle cx="50" cy="15" r="6"/><circle cx="96" cy="28" r="6"/>';
  const HAND = '<path d="M10 70 C10 56 18 48 30 46 L58 42 C62 41 64 37 62 33 L52 14 C50 9 53 4 58 5 C61 6 63 8 65 11 L82 40 C88 50 88 62 82 72 C74 86 58 92 40 92 H26 C16 92 10 84 10 70 Z"/>' +
    '<path d="M30 46 C34 54 46 58 58 56" fill="none" stroke="' + CHALK + '" stroke-width="4" stroke-linecap="round"/>';

  const api = { CHALK, INK, KEYS, INKOF, inner, sprite, CROWN, HAND };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MineArt = api;
})(this);
