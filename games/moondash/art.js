/* Moon Dash: the art, drawn in code (docs/games/moondash.md, Art direction). A risograph print: four inks on cream paper,
   overprinted, flat shapes with no outlines, shade only as halftone dots of the same ink, one ink a little off register.
   Inks: federal blue, fluorescent orange, sunflower; cream paper. No gradients, no glow.
   - sprite(): the symbols and the dot patterns, put into the page once (outside #app); icons <use> them.
   - icon(k, cls): an inline <svg> using a symbol.
   - sky(w, h, o): a halftone sky (dots that grow towards the top), with holes cut for the Moon and smoke.
   - cover(): the 16:9 cover (art/moondash/make_cover.py renders it to art/moondash/cover.webp).
   - endArt(won): the end screen's picture.
   Works in the browser (window.MoonDashArt) and in node (require), so the cover is drawn by the same code as the game. */
(function (root) {
  'use strict';
  const PAPER = '#F7EFDD', BLUE = '#2B4593', ORANGE = '#FF6A3D', SUN = '#FFC23A', LIGHT = '#C9D0E6';
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const f1 = x => (Math.round(x * 10) / 10).toString();

  /* ---------- the shapes (each in a 100 × 100 box) ---------- */
  // the rocket, nose up: an orange body, blue dots shading its right side, blue fins, a paper window. Off register: the fins.
  const ROCKET = '<path d="M50 4C66 18 69 46 64 76L36 76C31 46 34 18 50 4Z" fill="' + ORANGE + '"/>' +
    '<path d="M50 4C66 18 69 46 64 76L55 76C58 48 58 22 50 4Z" fill="url(#md-dots-b)" opacity=".55"/>' +
    '<path d="M37 54L17 80L20 86L38 77Z M63 54L83 80L80 86L62 77Z M47 66L53 66L54 86L46 86Z" fill="' + BLUE + '" transform="translate(1.4 .8)"/>' +
    '<circle cx="50" cy="36" r="10" fill="' + BLUE + '"/><circle cx="50.8" cy="35.4" r="6.2" fill="' + PAPER + '"/>';
  const FLAME = '<path d="M38 76C38 88 50 100 50 100C50 100 62 88 62 76Z" fill="' + SUN + '"/><path d="M43 76C43 84 50 93 50 93C50 93 57 84 57 76Z" fill="' + ORANGE + '" transform="translate(.8 0)"/>';
  // the gremlin: a small blue imp, big ears, orange eyes, a sunflower spanner
  const GREMLIN = '<path d="M30 34L4 14L12 40Z M70 34L96 14L88 40Z" fill="' + BLUE + '"/>' +
    '<path d="M28 34L12 22L17 38Z M72 34L88 22L83 38Z" fill="' + ORANGE + '" opacity=".75"/>' +
    '<ellipse cx="50" cy="42" rx="27" ry="23" fill="' + BLUE + '"/>' +
    '<ellipse cx="50" cy="78" rx="17" ry="15" fill="' + BLUE + '"/>' +
    '<path d="M36 70L20 62L18 67L34 77Z M38 90L32 99L39 99L44 92Z M62 90L68 99L61 99L56 92Z" fill="' + BLUE + '"/>' +
    '<path d="M64 70L82 60L86 64L68 78Z" fill="' + BLUE + '"/>' +
    '<path d="M80 44L88 40L92 46L88 50L94 60L89 63L83 53L78 55L75 49Z" fill="' + SUN + '"/>' +
    '<circle cx="39" cy="39" r="8" fill="' + ORANGE + '"/><circle cx="61" cy="39" r="8" fill="' + ORANGE + '"/>' +
    '<circle cx="41" cy="40" r="3" fill="' + PAPER + '"/><circle cx="63" cy="40" r="3" fill="' + PAPER + '"/>' +
    '<path d="M36 52Q50 62 64 52L60 56L56 52L52 57L48 52L44 57L40 52Z" fill="' + PAPER + '"/>';
  // the Moon: a sunflower disc with paper craters and blue dots on its shaded side
  const MOON = '<circle cx="50" cy="50" r="46" fill="' + SUN + '"/>' +
    '<path d="M50 4A46 46 0 0 1 50 96A34 46 0 0 0 50 4Z" fill="url(#md-dots-o)" opacity=".7"/>' +
    '<g fill="' + ORANGE + '" opacity=".55"><circle cx="34" cy="32" r="9"/><circle cx="56" cy="62" r="12"/><circle cx="28" cy="64" r="5"/></g>';
  // a cough of smoke: four blue-dotted puffs
  const PUFF = '<g fill="url(#md-dots-b)"><circle cx="30" cy="58" r="22"/><circle cx="56" cy="44" r="26"/><circle cx="74" cy="66" r="18"/><circle cx="46" cy="72" r="16"/></g>' +
    '<g fill="' + BLUE + '" opacity=".22"><circle cx="30" cy="58" r="22"/><circle cx="56" cy="44" r="26"/><circle cx="74" cy="66" r="18"/><circle cx="46" cy="72" r="16"/></g>';
  const CHUTE = '<path d="M8 46C8 18 30 6 50 6C70 6 92 18 92 46Z" fill="' + ORANGE + '"/>' +
    '<path d="M36 46C36 22 43 8 50 6C57 8 64 22 64 46Z" fill="' + PAPER + '"/>' +
    '<path d="M10 46L46 78L48 76L13 46Z M90 46L54 78L52 76L87 46Z M49 46L49 76L51 76L51 46Z" fill="' + BLUE + '"/>' +
    '<rect x="40" y="76" width="20" height="18" rx="3" fill="' + BLUE + '"/>';
  const BOOST = '<path d="M50 8L88 46L74 58L50 34L26 58L12 46Z" fill="' + ORANGE + '"/><path d="M50 44L88 82L74 94L50 70L26 94L12 82Z" fill="' + ORANGE + '" transform="translate(1 .6)"/>';
  const SLING = '<circle cx="50" cy="52" r="15" fill="' + SUN + '"/>' +
    '<path d="M50 10A42 42 0 1 1 10 56L24 56A28 28 0 1 0 50 24Z" fill="' + BLUE + '"/><path d="M2 48L18 70L32 48Z" fill="' + BLUE + '"/>';
  const SPANNER = '<path d="M22 8L38 4L46 16L40 30L74 70L84 66L96 76L92 92L76 96L66 84L70 74L36 34L22 40L8 32L4 18L16 26L24 22L26 14Z" fill="' + BLUE + '"/>';
  const HOURGLASS = '<path d="M22 6L78 6L78 14L56 50L78 86L78 94L22 94L22 86L44 50L22 14Z" fill="' + BLUE + '"/><path d="M34 18L66 18L50 40Z M32 86L68 86L50 68Z" fill="' + SUN + '"/>';
  const COAST = '<g transform="rotate(55 50 50) translate(10 6) scale(.8)">' + ROCKET + '</g><path d="M4 84Q40 98 96 68L96 76Q42 106 4 92Z" fill="' + SUN + '"/>';
  const BURN = '<path d="M50 2C50 2 82 34 82 62C82 82 68 96 50 96C32 96 18 82 18 62C18 40 36 30 36 14C44 22 46 34 46 34C52 22 50 2 50 2Z" fill="' + BLUE + '"/>' +
    '<path d="M50 44C50 44 66 60 66 74C66 86 58 92 50 92C42 92 34 86 34 74C34 62 44 58 50 44Z" fill="' + SUN + '"/>';
  const CHECK = '<path d="M14 52L38 76L86 22L96 32L38 92L4 62Z" fill="' + BLUE + '"/>';

  const SYM = { rocket: ROCKET, ship: ROCKET + FLAME, flame: FLAME, gremlin: GREMLIN, moon: MOON, puff: PUFF, chute: CHUTE, boost: BOOST, sling: SLING,
    spanner: SPANNER, hourglass: HOURGLASS, coast: COAST, burn: BURN, check: CHECK };

  // the halftone patterns: blue, orange and sunflower dots on nothing (they overprint whatever is under them)
  const pat = (id, col, step, r) => '<pattern id="' + id + '" width="' + step + '" height="' + step + '" patternUnits="userSpaceOnUse" patternTransform="rotate(15)"><circle cx="' + step / 2 + '" cy="' + step / 2 + '" r="' + r + '" fill="' + col + '"/></pattern>';
  function sprite() {
    return '<svg id="md-sprite" width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs>' +
      pat('md-dots-b', BLUE, 5, 1.5) + pat('md-dots-o', ORANGE, 5, 1.6) + pat('md-dots-s', SUN, 6, 2) +
      '</defs>' + Object.keys(SYM).map(k => '<symbol id="md-' + k + '" viewBox="0 0 100 100" overflow="visible">' + SYM[k] + '</symbol>').join('') + '</svg>';
  }
  const icon = (k, cls) => '<svg class="md-i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" aria-hidden="true"><use href="#md-' + k + '"/></svg>';

  /* ---------- the halftone sky: a grid of blue dots, bigger towards the top; holes for the Moon and puffs ---------- */
  function sky(w, h, o) {
    o = o || {};
    const step = o.step || 14, holes = o.holes || [], out = [], top = o.top == null ? 1 : o.top, low = o.low == null ? 0.15 : o.low;
    const a = (o.angle || 15) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    const n = Math.ceil(Math.hypot(w, h) / step) + 2;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const x = w / 2 + (i * ca - j * sa) * step, y = h / 2 + (i * sa + j * ca) * step;
      if (x < -step || y < -step || x > w + step || y > h + step) continue;
      const t = 1 - Math.max(0, Math.min(1, y / h));               // 1 at the top, 0 at the bottom
      let r = step * 0.42 * (low + (top - low) * t);
      let cut = 1;
      holes.forEach(hl => { const d = Math.hypot(x - hl[0], y - hl[1]); if (d < hl[2]) cut = 0; else if (d < hl[2] + step * 2) cut = Math.min(cut, (d - hl[2]) / (step * 2)); });
      r *= cut;
      if (r < 0.6) continue;
      out.push('<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '"/>');
    }
    return '<g fill="' + (o.col || BLUE) + '">' + out.join('') + '</g>';
  }

  /* ---------- the cover: a night-blue sky, one rocket launching nearly straight up on a fat cream plume, a gremlin
     dangling from its fin, the sunflower Moon waiting top right. Cream dots grow towards the plume. ---------- */
  // a paper knock-out: the same shapes stroked in cream underneath, then the inks on top
  const ko = (g, w) => '<g fill="' + PAPER + '" stroke="' + PAPER + '" stroke-width="' + w + '" stroke-linejoin="round">' + g.replace(/fill="[^"]*"/g, '') + '</g>' + g;
  function cover() {
    const W = 1536, H = 864;
    const rx = 600, ry = 330, rot = 12;
    const puffs = [[548, 640, 80], [700, 610, 70], [800, 690, 95], [460, 730, 100], [660, 770, 100], [330, 850, 120], [800, 860, 118], [560, 880, 130], [180, 900, 120], [960, 910, 110]];
    const plume = puffs.map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"/>').join('');
    const shade = puffs.map(p => '<circle cx="' + (p[0] + p[2] * 0.35) + '" cy="' + (p[1] + p[2] * 0.35) + '" r="' + p[2] * 0.5 + '"/>').join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' + sprite().replace('<svg id="md-sprite" width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true">', '<g>').replace(/<\/svg>$/, '</g>') +
      '<rect width="' + W + '" height="' + H + '" fill="' + BLUE + '"/>' +
      sky(W, H, { step: 26, holes: puffs.concat([[1210, 230, 200]]), top: 0.08, low: 0.5, col: PAPER }) +
      '<g transform="translate(1040 60) scale(3.4)">' + MOON + '</g>' +
      // the plume: cream puffs, shaded with blue dots, off register
      '<g fill="' + PAPER + '">' + plume + '</g><g fill="url(#md-dots-b)" transform="translate(3 2)">' + shade + '</g>' +
      // the rocket and the gremlin are printed on a paper knock-out (the cream shows round them), so blue stays readable on blue
      ko('<g transform="translate(' + rx + ' ' + ry + ') rotate(' + rot + ') translate(-180 -180) scale(3.6)">' +
        '<path d="M37 74C37 110 50 140 50 140C50 140 63 110 63 74Z" fill="' + SUN + '"/><path d="M43 74C43 100 50 122 50 122C50 122 57 100 57 74Z" fill="' + ORANGE + '" transform="translate(1 0)"/>' + ROCKET + '</g>', 3) +
      // the gremlin hangs from the right fin's tip by one hand, spanner out
      ko('<g transform="translate(' + (rx + 70) + ' ' + (ry + 120) + ') rotate(-24 50 50) scale(2.3)">' + GREMLIN + '</g>', 3.5) +
      '</svg>';
  }

  // the end picture: the winner's rocket parked on the Moon, or a fizzled one drifting down on its parachute
  const endArt = won => '<svg class="md-endart" viewBox="0 0 100 100" aria-hidden="true">' +
    (won ? '<g transform="translate(6 46) scale(.88)">' + MOON + '</g><g transform="translate(28 4) scale(.44)">' + ROCKET + '</g>'
      : '<g transform="translate(16 2) scale(.68)">' + CHUTE + '</g><g transform="translate(37 52) scale(.26) rotate(10 50 50)">' + ROCKET + '</g><g transform="translate(52 64) scale(.32)">' + PUFF + '</g>') + '</svg>';

  const api = { PAPER, BLUE, ORANGE, SUN, LIGHT, sprite, icon, sky, cover, endArt, SYM };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MoonDashArt = api;
})(this);
