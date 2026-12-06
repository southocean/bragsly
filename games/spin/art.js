/* Spin Cycle art, drawn in code (docs/games/spin.md, Art direction): pop-art laundry in the manner of Lichtenstein's early
   consumer-object paintings (1961–63): thick even ink outlines, flat fills, Ben-Day dots for tone, no gradients, no gloss.
   The five loads are fills (colour AND pattern, so colour-blind players read them too): whites (white with a fine blue-grey dot), orange
   stripes, teal gingham, violet zigzags, darks (near-black, cream stitching). One SVG sprite holds the patterns and the
   eleven pictures (six garments, Out of Order, Spin, Heap, Bleach, Overflow); cards use them with <use>.
   window.SpinArt = { sprite(), card(id, o), back(o), swatch(load, o), glyph(kind, load, cls), INK, FIELD } */
(function (root) {
  'use strict';
  const INK = '#1B1720', CREAM = '#FFF4DE', FIELD = '#FF6FAE', DOTS = '#F2559B';
  const FILL = { w: '#FFFFFF', o: '#FF8A1F', t: '#12A594', v: '#7A4BD6', k: '#26222E' };
  const DET = { w: INK, o: INK, t: INK, v: INK, k: CREAM, x: INK };
  const SW = 'stroke="' + INK + '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
  const det = (d, w) => '<path d="' + d + '" fill="none" style="stroke:var(--sc-det,' + INK + ')" stroke-width="' + (w || 4) + '" stroke-linecap="round" stroke-linejoin="round"/>';

  // the load fills: 20-unit tiles in user space, so a pattern reads the same on a 20 px glyph and a 300 px cover
  const PATTERNS =
    '<pattern id="scp-w" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#FFFFFF"/><circle cx="2.5" cy="2.5" r="1.3" fill="#B9C3D6"/><circle cx="7.5" cy="7.5" r="1.3" fill="#B9C3D6"/></pattern>' +
    '<pattern id="scp-o" width="20" height="12" patternUnits="userSpaceOnUse"><rect width="20" height="12" fill="' + FILL.o + '"/><rect y="7" width="20" height="5" fill="#FFE0B8"/></pattern>' +
    '<pattern id="scp-t" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#D9F3EF"/><rect width="8" height="16" fill="' + FILL.t + '" opacity=".55"/><rect width="16" height="8" fill="' + FILL.t + '" opacity=".55"/></pattern>' +
    '<pattern id="scp-v" width="16" height="12" patternUnits="userSpaceOnUse"><rect width="16" height="12" fill="' + FILL.v + '"/><path d="M-2 8 L4 3 L12 9 L18 4" fill="none" stroke="#CDB8FF" stroke-width="2.6"/></pattern>' +
    '<pattern id="scp-k" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="' + FILL.k + '"/></pattern>' +
    // Ben-Day dots (the back, the field): pink dots on a darker pink, and ink dots for tone
    '<pattern id="scp-bd" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="' + FIELD + '"/><circle cx="2.5" cy="2.5" r="2.1" fill="' + DOTS + '"/><circle cx="7.5" cy="7.5" r="2.1" fill="' + DOTS + '"/></pattern>';

  // the pictures, each in a 100 × 100 box: shapes take the <use>'s fill (the load), outlines in ink, details in --sc-det
  const G = {
    sock: '<path d="M35 9 H63 V55 C63 60 66 62 71 63 L83 66 C95 70 95 88 83 90 L43 90 C28 90 24 74 31 64 L35 57 Z" ' + SW + '/>' + det('M35 21 H63') + det('M70 68 C74 74 74 82 70 89', 3),
    undies: '<path d="M10 24 H90 L86 46 C73 50 63 60 61 78 H39 C37 60 27 50 14 46 Z" ' + SW + '/>' + det('M12 33 H88') + det('M45 33 L50 39 L55 33', 3),
    tee: '<path d="M34 13 L21 17 L6 34 L19 45 L28 38 V89 H72 V38 L81 45 L94 34 L79 17 L66 13 C62 22 38 22 34 13 Z" ' + SW + '/>' + det('M28 38 L23 33 M72 38 L77 33', 3),
    jeans: '<path d="M25 9 H75 L84 91 H59 L50 40 L41 91 H16 Z" ' + SW + '/>' + det('M25 20 H75') + det('M50 20 V36', 3) + det('M31 26 C33 32 38 34 42 32 M69 26 C67 32 62 34 58 32', 3),
    dress: '<path d="M38 8 H62 L60 30 C71 40 79 60 88 91 H12 C21 60 29 40 40 30 Z" ' + SW + '/>' + det('M40 30 H60') + det('M45 8 V3 M55 8 V3', 4),
    hoodie: '<path d="M37 24 C35 7 65 7 63 24 L80 29 L95 75 L82 80 L73 54 V91 H27 V54 L18 80 L5 75 L20 29 Z" ' + SW + '/>' +
      '<ellipse cx="50" cy="22" rx="8" ry="7" fill="' + INK + '"/>' + det('M36 70 H64 M36 70 V80 H64 V70', 3) + det('M46 30 V40 M54 30 V40', 3),
    // the machine out of order: a taped cross over its door
    out: '<rect x="16" y="8" width="68" height="85" rx="9" ' + SW + '/>' + det('M16 25 H84', 4) + '<circle cx="72" cy="16.5" r="3.5" style="fill:var(--sc-det,' + INK + ')"/>' +
      '<circle cx="50" cy="59" r="23" fill="' + CREAM + '" ' + SW + '/>' +
      '<g transform="rotate(38 50 59)"><rect x="44" y="30" width="12" height="58" rx="2" fill="#F6E6A8" stroke="' + INK + '" stroke-width="3.5"/></g>' +
      '<g transform="rotate(-38 50 59)"><rect x="44" y="30" width="12" height="58" rx="2" fill="#F6E6A8" stroke="' + INK + '" stroke-width="3.5"/></g>',
    // the drum: a porthole with one sock tumbling in the suds (no arrows: this is a wash, not a road sign)
    spin: '<circle cx="50" cy="50" r="42" ' + SW + '/><circle cx="50" cy="50" r="29" fill="#CFEFF4" ' + SW + '/>' +
      '<path d="M22 58 C30 52 36 62 44 56 C52 50 58 62 66 56 C72 52 76 56 78 58 A29 29 0 0 1 22 58 Z" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<g transform="translate(50 46) rotate(-35) scale(.4) translate(-60 -50)"><path d="M35 9 H63 V55 C63 60 66 62 71 63 L83 66 C95 70 95 88 83 90 L43 90 C28 90 24 74 31 64 L35 57 Z" stroke="' + INK + '" stroke-width="9" stroke-linejoin="round"/></g>' +
      '<circle cx="35" cy="38" r="3.2" fill="#fff" stroke="' + INK + '" stroke-width="2"/><circle cx="66" cy="34" r="2.4" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' +
      det('M31 30 A24 24 0 0 1 44 23', 3.5),
    // a heap of washing, a sleeve and a sock hanging off it
    heap: '<path d="M8 88 C5 72 17 63 28 65 C27 50 43 41 54 50 C60 37 82 39 81 56 C93 58 96 77 92 88 Z" ' + SW + '/>' +
      det('M28 65 C36 72 47 71 54 62') + det('M54 50 C58 60 71 63 81 56') + det('M18 88 C20 80 28 76 36 78', 3),
    // the wilds: a jug of bleach with the five loads on its label; a machine foaming over
    bleach: '<path d="M27 34 C27 25 34 20 43 20 H51 V9 H65 V20 C76 22 81 30 81 38 V85 C81 90 77 93 72 93 H36 C31 93 27 90 27 85 Z" fill="#FFFFFF" ' + SW + '/>' +
      '<path d="M66 30 C74 30 74 44 66 44" fill="none" stroke="' + INK + '" stroke-width="4"/>' +
      '<g stroke="' + INK + '" stroke-width="2.5"><rect x="33" y="52" width="9" height="28" fill="url(#scp-w)"/><rect x="42" y="52" width="9" height="28" fill="url(#scp-o)"/><rect x="51" y="52" width="9" height="28" fill="url(#scp-t)"/><rect x="60" y="52" width="9" height="28" fill="url(#scp-v)"/><rect x="69" y="52" width="6" height="28" fill="url(#scp-k)"/></g>' +
      '<rect x="33" y="52" width="42" height="28" fill="none" stroke="' + INK + '" stroke-width="4"/>',
    over: '<rect x="16" y="28" width="68" height="65" rx="9" fill="#FFFFFF" ' + SW + '/>' + '<circle cx="50" cy="64" r="18" fill="' + CREAM + '" ' + SW + '/>' +
      '<g fill="#FFFFFF" stroke="' + INK + '" stroke-width="4"><circle cx="24" cy="26" r="11"/><circle cx="40" cy="17" r="13"/><circle cx="59" cy="19" r="12"/><circle cx="76" cy="27" r="11"/><circle cx="50" cy="31" r="10"/><circle cx="64" cy="72" r="9"/><circle cx="74" cy="82" r="7"/></g>' +
      '<g stroke="' + INK + '" stroke-width="2.5"><circle cx="13" cy="12" r="5" fill="url(#scp-o)"/><circle cx="88" cy="12" r="5" fill="url(#scp-t)"/><circle cx="91" cy="44" r="4.5" fill="url(#scp-v)"/><circle cx="8" cy="48" r="4.5" fill="url(#scp-k)"/></g>'
  };
  const KINDS = Object.keys(G);
  const symbols = KINDS.map(k => '<symbol id="scg-' + k + '" viewBox="0 0 100 100" overflow="visible">' + G[k] + '</symbol>').join('');
  // patterns live in a hidden-but-rendered sprite (a display:none SVG would drop its patterns in Chrome)
  const sprite = () => '<svg id="sc-sprite" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs>' + PATTERNS + '</defs>' + symbols + '</svg>';
  const kindOf = c => c.slice(2, c.lastIndexOf('-'));
  const PEN = { heap: 3, over: 5 };

  // a picture of a kind, filled with a load (wilds carry their own colours)
  function glyph(kind, load, cls) {
    const fill = load ? 'url(#scp-' + load + ')' : '#FFFFFF';
    return '<svg class="' + (cls || 'sc-g') + '" viewBox="0 0 100 100" aria-hidden="true" style="--sc-det:' + (DET[load || 'x']) + '"><use href="#scg-' + kind + '" fill="' + fill + '"/></svg>';
  }
  // one card: cream, an ink rim; the big picture fills it; the top-left index (a small picture, or +3 / +5 for a pile) shows
  // when the cards overlap in the hand
  function card(c, o) {
    o = o || {};
    const k = kindOf(c), load = c[0] === 'x' ? null : c[0], pen = PEN[k];
    const ix = pen ? '<b class="sc-ixn">+' + pen + '</b>' : glyph(k, load, 'sc-ixg');
    return '<span class="sc-card l-' + (load || 'x') + ' k-' + k + (o.cls ? ' ' + o.cls : '') + '"' + (o.attrs || '') + '>' +
      '<i class="sc-ix">' + ix + '</i>' + glyph(k, load, 'sc-art') + '</span>';
  }
  // the back: ink, a cream porthole, Ben-Day dots behind its glass
  const BACK = '<svg class="sc-bk" viewBox="0 0 60 84" preserveAspectRatio="none" aria-hidden="true"><rect x="1.5" y="1.5" width="57" height="81" rx="7" fill="' + INK + '" stroke="' + CREAM + '" stroke-width="2"/>' +
    '<circle cx="30" cy="42" r="19" fill="url(#scp-bd)" stroke="' + CREAM + '" stroke-width="4.5"/><path d="M19 36 A13 13 0 0 1 28 29" fill="none" stroke="' + CREAM + '" stroke-width="2.5" stroke-linecap="round"/></svg>';
  const back = o => '<span class="sc-back' + (o && o.cls ? ' ' + o.cls : '') + '"' + (o && o.attrs ? o.attrs : '') + '>' + BACK + '</span>';
  // a load swatch: a round patch of the fill with an ink rim (the load picker, the load in play)
  const swatch = (load, o) => '<svg class="sc-sw' + (o && o.cls ? ' ' + o.cls : '') + '" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="url(#scp-' + load + ')" stroke="' + INK + '" stroke-width="4"/></svg>';

  root.SpinArt = { sprite, card, back, swatch, glyph, G, INK, CREAM, FIELD, DOTS, FILL, DET, PATTERNS, symbols };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SpinArt;
})(typeof window !== 'undefined' ? window : this);
