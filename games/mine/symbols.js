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
  const petals = (cx, cy, d, rr, n) => Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n; return c(f1(cx + d * Math.sin(a)), f1(cy - d * Math.cos(a)), rr); }).join('');

  // key: [ink, shapes]; the order is the engine's (SYMS): the first 31 are the easy deck
  const S = {
    umbrella: ['v', p('M8 54 A42 42 0 0 1 92 54 A10.5 9 0 0 0 71 54 A10.5 9 0 0 0 50 54 A10.5 9 0 0 0 29 54 A10.5 9 0 0 0 8 54 Z') + r(46, 7, 8, 10, 3) + l('M50 50 V80 a8 8 0 0 1 -16 0')],
    key: ['k', g('rotate(-30 50 50)', c(24, 50, 18) + cc(24, 50, 8) + r(38, 44, 54, 12, 3) + r(70, 54, 8, 14, 2) + r(82, 54, 9, 20, 2))],
    duck: ['u', p('M8 50 C16 56 24 58 32 56 C42 54 52 56 58 58 C70 52 86 56 88 68 C90 82 76 90 56 90 H38 C20 90 8 78 8 50 Z') + c(60, 36, 18) + c(60, 50, 12) + p('M74 30 L94 37 L74 44 Z') + cc(64, 32, 3.8) + pc('M30 68 C40 62 54 63 62 70 C52 77 38 76 30 68 Z')],
    anchor: ['u', c(50, 15, 9) + cc(50, 15, 4) + r(46, 22, 8, 66, 3) + r(30, 32, 40, 8, 4) + l('M16 54 A34 34 0 0 0 84 54') + p('M8 62 L16 44 L27 59 Z') + p('M92 62 L84 44 L73 59 Z')],
    apple: ['v', p('M50 32 C38 20 12 26 12 52 C12 76 30 92 50 86 C70 92 88 76 88 52 C88 26 62 20 50 32 Z') + l('M50 32 C50 24 52 17 56 11', 7) + e(68, 18, 12, 6, -30)],
    fish: ['u', p('M8 50 C24 24 60 22 76 46 L92 30 V70 L76 54 C60 78 24 76 8 50 Z') + cc(25, 46, 4.2) + lc('M40 36 C46 44 46 56 40 64', 5)],
    cat: ['k', c(50, 30, 17) + p('M34 24 L36 6 L48 16 Z') + p('M66 24 L64 6 L52 16 Z') + r(41, 40, 18, 12) + p('M28 92 C26 66 36 48 50 48 C64 48 74 66 72 92 Z') + l('M70 88 C88 88 92 68 84 54') + cc(43, 29, 3.8) + cc(57, 29, 3.8)],
    dog: ['v', r(14, 42, 58, 24, 12) + r(18, 58, 11, 32, 4) + r(55, 58, 11, 32, 4) + c(72, 34, 16) + r(76, 34, 18, 13, 5) + l('M18 46 L8 30') + p('M60 22 C52 28 50 46 57 56 C64 54 68 40 66 26 Z') + lc('M60 22 C52 28 50 46 57 56 C64 54 68 40 66 26 Z', 3) + cc(77, 28, 3.6)],
    hat: ['k', p('M22 66 C20 12 80 12 78 66 Z') + r(6, 62, 88, 15, 7.5) + rc(22, 52, 56, 7)],
    boot: ['j', p('M26 8 H60 V52 C76 52 92 58 92 74 V90 H26 Z') + rc(44, 84, 20, 6) + rc(26, 76, 66, 3)],
    glasses: ['k', ring(29, 54, 15) + ring(71, 54, 15) + l('M43 50 Q50 43 57 50', 7) + l('M14 50 L8 36', 7) + l('M86 50 L92 36', 7)],
    teapot: ['j', e(46, 64, 30, 24) + r(30, 34, 32, 8, 3) + c(46, 28, 6) + p('M70 58 L88 34 L94 38 L80 74 Z') + l('M18 52 C4 54 4 76 18 76')],
    bicycle: ['u', ring(22, 66, 15, 7) + ring(78, 66, 15, 7) + l('M22 66 L38 38 H66 L78 66 M38 38 L52 66 L66 38', 6) + r(30, 28, 18, 7, 3.5) + l('M66 38 L69 24 H80', 6)],
    guitar: ['v', g('rotate(35 50 50)', c(50, 72, 20) + c(50, 47, 15) + r(46, 14, 8, 34, 2) + r(42, 4, 16, 13, 3) + cc(50, 63, 6.5) + rc(41, 79, 18, 5, 2))],
    cactus: ['j', r(40, 8, 20, 76, 10) + l('M40 54 H27 V32', 12) + l('M60 62 H73 V42', 12) + r(28, 76, 44, 16, 4) + rc(28, 76, 44, 4)],
    balloon: ['u', e(50, 36, 26, 30) + p('M44 71 H56 L50 63 Z') + l('M50 71 C42 79 58 84 50 92', 6)],
    star: ['k', star(50, 53, 45, 19, 5)],
    heart: ['v', p('M50 88 C20 66 6 48 16 28 C26 10 46 14 50 30 C54 14 74 10 84 28 C94 48 80 66 50 88 Z')],
    moon: ['u', p('M66 8 A42 42 0 1 0 66 92 A58 58 0 0 1 66 8 Z')],
    sun: ['v', c(50, 50, 21) + rays(50, 50, 26, 45, 8, 13)],
    tree: ['j', c(50, 30, 22) + c(30, 46, 17) + c(70, 46, 17) + c(50, 52, 17) + r(43, 58, 14, 34, 3)],
    house: ['v', p('M6 50 L50 10 L94 50 Z') + r(16, 46, 68, 44) + rc(43, 64, 15, 26) + rc(24, 56, 13, 13) + r(66, 16, 11, 22)],
    car: ['k', r(6, 46, 88, 26, 8) + p('M24 48 L34 26 H64 L80 48 Z') + pc('M36 45 L42 31 H48 V45 Z') + pc('M54 45 V31 H61 L69 45 Z') + cc(27, 74, 13) + cc(73, 74, 13) + c(27, 74, 9) + c(73, 74, 9)],
    sailboat: ['u', p('M8 70 H92 L80 90 H20 Z') + r(47, 6, 6, 66) + p('M57 10 V64 H90 Z') + p('M43 20 V64 H14 Z')],
    bell: ['k', p('M50 15 C30 15 26 32 26 50 C26 64 18 70 12 78 H88 C82 70 74 64 74 50 C74 32 70 15 50 15 Z') + c(50, 86, 7) + c(50, 11, 5)],
    scissors: ['k', ring(30, 76, 11) + ring(70, 76, 11) + p('M34 66 L72 8 L80 12 L46 70 Z') + p('M66 66 L28 8 L20 12 L54 70 Z') + cc(50, 50, 3.8)],
    trumpet: ['u', r(8, 41, 7, 18, 3) + r(13, 44, 52, 12) + p('M60 40 L92 18 V82 L60 60 Z') + r(26, 26, 7, 18, 2) + r(37, 26, 7, 18, 2) + r(48, 26, 7, 18, 2) + l('M22 56 V72 H56 V56', 6)],
    snail: ['j', c(40, 46, 30) + lc('M40 46 m-5 0 a5 5 0 1 1 10 0 a10 10 0 1 1 -20 0 a15 15 0 1 1 30 0', 5) + r(6, 76, 82, 13, 6.5) + r(72, 48, 15, 41, 7.5) + l('M76 52 L70 32', 5) + l('M84 52 L90 32', 5) + c(70, 30, 4.5) + c(90, 30, 4.5)],
    bulb: ['k', c(50, 36, 28) + p('M35 56 H65 L60 72 H40 Z') + r(39, 70, 22, 18, 4) + rc(37, 75, 26, 3) + rc(37, 81, 26, 3) + lc('M40 38 L45 48 L50 38 L55 48 L60 38', 4.5)],
    candle: ['v', p('M50 6 C63 20 61 32 50 32 C39 32 37 20 50 6 Z') + r(48, 31, 4, 9) + r(34, 40, 32, 52, 3) + pc('M34 46 H50 V54 C50 58 44 58 44 54 V50 H34 Z')],
    ghost: ['u', p('M18 92 V44 C18 20 33 8 50 8 C67 8 82 20 82 44 V92 L71 81 L61 92 L50 81 L39 92 L29 81 Z') + ec(39, 40, 5, 6.5) + ec(61, 40, 5, 6.5) + ec(50, 60, 6, 8)],
    glove: ['v', p('M32 78 V36 C32 18 44 9 56 11 C70 13 78 25 78 40 V78 Z') + e(25, 52, 9, 17, -28) + r(30, 76, 50, 16, 3) + rc(30, 76, 50, 4) + lc('M24 46 C28 52 32 56 34 60', 4)],
    sock: ['v', p('M42 8 H74 V58 C74 78 62 90 44 90 H22 C10 90 6 76 16 70 L42 60 Z') + rc(42, 14, 32, 4) + rc(42, 23, 32, 4)],
    suitcase: ['k', r(8, 32, 84, 56, 8) + l('M37 32 V20 H63 V32', 7) + rc(25, 32, 6, 56) + rc(69, 32, 6, 56)],
    book: ['u', p('M6 20 C22 18 38 21 47 30 V88 C38 80 22 77 6 79 Z') + p('M94 20 C78 18 62 21 53 30 V88 C62 80 78 77 94 79 Z') + lc('M14 36 C24 35 32 37 39 42 M14 50 C24 49 32 51 39 56', 4) + lc('M86 36 C76 35 68 37 61 42 M86 50 C76 49 68 51 61 56', 4)],
    camera: ['k', r(6, 30, 88, 56, 8) + r(30, 19, 26, 14, 3) + cc(50, 58, 19) + c(50, 58, 11) + rc(72, 38, 12, 7, 2)],
    teddy: ['v', c(34, 15, 8) + c(66, 15, 8) + c(50, 30, 17) + e(50, 66, 22, 21) + c(28, 58, 9) + c(72, 58, 9) + c(35, 84, 9) + c(65, 84, 9) + cc(44, 27, 3.5) + cc(56, 27, 3.5) + ec(50, 37, 6, 4.5)],
    kite: ['j', p('M50 6 L78 36 L50 70 L22 36 Z') + lc('M50 10 V66 M27 36 H73', 4) + l('M50 70 C40 78 60 84 50 93', 5) + p('M40 76 L48 80 L40 84 Z') + p('M60 84 L52 88 L60 92 Z')],
    drum: ['u', l('M28 26 L12 8', 6) + l('M72 26 L88 8', 6) + r(14, 36, 72, 42) + e(50, 78, 36, 11) + e(50, 36, 36, 11) + ec(50, 35, 31, 7) + lc('M17 48 L30 72 L43 48 L56 72 L69 48 L82 72', 4.5)],
    clock: ['u', c(23, 22, 12) + c(77, 22, 12) + l('M30 82 L22 93 M70 82 L78 93', 7) + '<circle cx="50" cy="54" r="34" fill="none" stroke="' + CHALK + '" stroke-width="4"/>' + c(50, 54, 32) + cc(50, 54, 24) + l('M50 54 V37 M50 54 L61 61', 6)],
    mug: ['k', r(14, 22, 54, 66, 6) + l('M68 38 H76 C89 38 89 72 76 72 H68')],
    bottle: ['j', p('M39 6 H61 V14 H58 V30 C58 36 70 40 70 50 V88 C70 91 68 92 66 92 H34 C32 92 30 91 30 88 V50 C30 40 42 36 42 30 V14 H39 Z') + rc(30, 56, 40, 18)],
    pear: ['j', p('M50 20 C40 20 38 32 36 42 C30 52 18 60 20 74 C22 88 36 94 50 94 C64 94 78 88 80 74 C82 60 70 52 64 42 C62 32 60 20 50 20 Z') + l('M50 22 V8', 6) + e(62, 13, 10, 5, -25)],
    banana: ['j', p('M12 20 C20 20 24 26 26 34 C32 56 54 68 82 58 C90 55 95 60 92 68 C80 92 26 90 12 50 C8 38 6 26 12 20 Z') + r(9, 10, 10, 14, 3)],
    carrot: ['v', g('rotate(-28 50 50)', p('M37 30 H63 C63 52 57 74 50 94 C43 74 37 52 37 30 Z') + l('M44 26 L36 8 M50 26 V6 M56 26 L64 8', 7) + lc('M40 44 H48 M52 58 H59 M44 72 H51', 4))],
    mushroom: ['v', p('M6 54 C6 18 94 18 94 54 Z') + p('M37 58 H63 L65 92 H35 Z') + cc(28, 40, 6.5) + cc(53, 31, 6.5) + cc(75, 43, 5.5)],
    leaf: ['v', p('M16 84 C14 42 42 12 92 8 C90 56 60 84 16 84 Z') + lc('M20 80 C38 58 56 40 78 22', 5) + l('M18 82 L8 92', 7)],
    flower: ['u', petals(50, 36, 18, 12, 6) + cc(50, 36, 9) + l('M50 56 V92', 7) + e(62, 76, 11, 5.5, -30)],
    snowman: ['u', c(50, 70, 22) + c(50, 38, 15) + r(38, 8, 24, 15, 2) + r(31, 21, 38, 5, 2.5) + cc(45, 36, 3.2) + cc(55, 36, 3.2) + cc(50, 64, 3.6) + cc(50, 77, 3.6) + l('M30 62 L12 50 M70 62 L88 50', 5)],
    rocket: ['v', p('M50 6 C66 20 68 46 63 72 H37 C32 46 34 20 50 6 Z') + p('M37 48 L21 68 V82 L37 72 Z') + p('M63 48 L79 68 V82 L63 72 Z') + cc(50, 34, 8) + p('M42 76 H58 L50 93 Z')],
    plane: ['k', r(45, 6, 10, 86, 5) + p('M6 52 L45 34 H55 L94 52 V60 L55 54 H45 L6 60 Z') + p('M29 86 L45 77 H55 L71 86 V92 H29 Z')],
    hammer: ['k', p('M14 12 H68 C78 12 87 18 92 28 L74 27 V34 H14 Z') + r(40, 30, 12, 62, 4)],
    pencil: ['u', g('rotate(-40 50 50)', r(4, 40, 12, 20, 3) + r(19, 40, 55, 20) + p('M74 40 L96 50 L74 60 Z') + pc('M74 40 L87 46 V54 L74 60 Z') + rc(16, 40, 3, 20) + lc('M22 50 H70', 3))],
    bone: ['k', g('rotate(-30 50 50)', r(22, 43, 56, 14) + c(22, 41, 10) + c(22, 59, 10) + c(78, 41, 10) + c(78, 59, 10))],
    cherries: ['v', l('M30 58 C34 38 44 24 58 14', 5) + l('M68 60 C66 42 62 28 58 14', 5) + e(71, 12, 13, 6, -18) + c(30, 72, 17) + c(68, 74, 17)],
    padlock: ['u', l('M34 46 V32 C34 11 66 11 66 32 V46', 9) + r(20, 42, 60, 48, 8) + cc(50, 61, 6.5) + rc(47, 61, 6, 15, 2)],
    frog: ['j', e(50, 64, 36, 24) + c(31, 38, 13) + c(69, 38, 13) + cc(31, 36, 6) + cc(69, 36, 6) + c(31, 37, 2.8) + c(69, 37, 2.8) + lc('M34 62 C44 70 56 70 66 62', 4.5) + e(22, 86, 13, 6) + e(78, 86, 13, 6)]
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
