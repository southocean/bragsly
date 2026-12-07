/* Crowd Pleaser: every picture is drawn here in code (docs/games/crowd.md, Art direction): a 1920s-30s sheet-music cover played
   straight with street buskers. Even black line, flat ink colour on warm paper, no gradients, no glow, no gloss. The six paving
   patterns are the pairs (a pair reads by its paving, not by a colour bar). Numbers and names are never drawn into a picture.
     paving      six tiles injected as .cp-pvA … .cp-pvF (background-image)
     cap(col)    a flat cap in a busker's colour (never a top hat)       crowd()   the band of tiny heads behind a cap
     coin()      a flat brass coin                                      sun()     the sundown track's sun
     station() fountain() permit() bandstand() word()   the five specials
     pot()       a little pile of coins for the Fountain strip           hat()     an upturned flat cap with coins in it */
(function () {
  'use strict';
  const INK = '#1E1A18', CREAM = '#F3E9D2', CREAM2 = '#E6D9BA', BRASS = '#C9962E', GREEN = '#2E5E4E', BRICK = '#B0452F';
  const svg = (vb, cls, body, extra) => '<svg class="cp-svg' + (cls ? ' ' + cls : '') + '" viewBox="' + vb + '" aria-hidden="true"' + (extra || '') + '>' + body + '</svg>';
  const L = (w) => 'stroke="' + INK + '" stroke-width="' + (w || 1.6) + '" stroke-linecap="round" stroke-linejoin="round"';

  /* ---------- the paving: six tiles, line colour bottle green, drawn as SVG data URIs ---------- */
  const tile = (w, h, body) => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><g fill="none" stroke="' + GREEN + '" stroke-opacity=".5" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">' + body + '</g></svg>') + '")';
  const TILES = {
    // herringbone: rows of zigzag
    A: tile(12, 12, '<path d="M0 3 L3 0 L6 3 L9 0 L12 3 M0 9 L3 6 L6 9 L9 6 L12 9 M3 0 V6 M9 0 V6 M0 3 V9 M6 3 V9 M12 3 V9 M3 6 V12 M9 6 V12"/>'),
    // setts: staggered rounded stones
    B: tile(16, 16, '<ellipse cx="4" cy="4" rx="3.4" ry="2.9"/><ellipse cx="12" cy="4" rx="3.4" ry="2.9"/><ellipse cx="8" cy="12" rx="3.4" ry="2.9"/><ellipse cx="0" cy="12" rx="3.4" ry="2.9"/><ellipse cx="16" cy="12" rx="3.4" ry="2.9"/>'),
    // flagstones: big irregular slabs
    C: tile(30, 30, '<path d="M0 9 H30 M0 20 H30 M8 0 V9 M21 0 V9 M13 9 V20 M26 9 V20 M5 20 V30 M18 20 V30"/>'),
    // brick basketweave: two bricks flat, two on end, swapped on the next row
    D: tile(16, 16, '<rect x="0.5" y="0.5" width="7" height="3.5"/><rect x="0.5" y="4" width="7" height="3.5"/><rect x="8.5" y="0.5" width="3.5" height="7"/><rect x="12" y="0.5" width="3.5" height="7"/><rect x="0.5" y="8.5" width="3.5" height="7"/><rect x="4" y="8.5" width="3.5" height="7"/><rect x="8.5" y="8.5" width="7" height="3.5"/><rect x="8.5" y="12" width="7" height="3.5"/>'),
    // fan cobbles: overlapping scales
    E: tile(16, 16, '<circle cx="0" cy="0" r="8"/><circle cx="16" cy="0" r="8"/><circle cx="8" cy="8" r="8"/><circle cx="0" cy="16" r="8"/><circle cx="16" cy="16" r="8"/>'),
    // diamond tiles
    F: tile(14, 14, '<path d="M7 0 L14 7 L7 14 L0 7 Z"/><path d="M7 3.5 L10.5 7 L7 10.5 L3.5 7 Z" stroke-opacity=".6"/>')
  };
  try {
    if (typeof document !== 'undefined' && !document.getElementById('cp-paving')) {
      const st = document.createElement('style'); st.id = 'cp-paving';
      st.textContent = Object.keys(TILES).map(k => '.cp-pv' + k + '{background-image:' + TILES[k] + ';background-size:' + ({ A: 12, B: 16, C: 30, D: 16, E: 16, F: 14 }[k]) + 'px}').join('');
      document.head.appendChild(st);
    }
  } catch (e) { /* no document: node */ }

  /* ---------- the pieces ---------- */
  // a flat cap, three-quarter side view: a dome with a stitched seam, a short stiff peak and a button on top
  function cap(col, o) {
    o = o || {};
    return svg('0 0 42 24', 'cp-capsvg' + (o.cls ? ' ' + o.cls : ''),
      '<path d="M3 20 C1.5 13.5 8 9.5 17 9 C26 8.5 33 10.5 37 17 L37.5 20.5 C28 18.6 12 19 3 21.5 Z" fill="' + col + '" ' + L(1.7) + '/>' +
      '<path d="M26 18.8 C31 18.2 37 19 40 21.6 C37 23.6 30 23 26 21.8 Z" fill="' + INK + '" ' + L(1.2) + '/>' +
      '<path d="M17 9.3 C15.6 12.4 15 16 15.4 19.4 M26 9.8 C26.2 12.6 26.4 15.6 26.2 18.8" fill="none" ' + L(1.1) + ' opacity=".55"/>' +
      '<circle cx="17.5" cy="9" r="1.6" fill="' + INK + '"/>');
  }
  // a crowd: three tiny heads behind the cap (one dot eye each, no mouths)
  function crowd(o) {
    o = o || {};
    const head = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + CREAM + '" ' + L(1.3) + '/><circle cx="' + (x + r * .25) + '" cy="' + (y - r * .1) + '" r="' + (r * .16) + '" fill="' + INK + '"/>';
    return svg('0 0 44 14', 'cp-crowdsvg' + (o.cls ? ' ' + o.cls : ''), head(8, 8, 5.2) + head(22, 6.4, 5.6) + head(36, 8, 5.2));
  }
  function coin(o) {
    o = o || {};
    return svg('0 0 20 20', 'cp-coinsvg' + (o.cls ? ' ' + o.cls : ''), '<circle cx="10" cy="10" r="8.6" fill="' + BRASS + '" ' + L(1.5) + '/><circle cx="10" cy="10" r="5" fill="none" stroke="' + INK + '" stroke-width="1" opacity=".5"/>');
  }
  function sun(o) {
    o = o || {};
    let rays = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; rays += '<path d="M' + (12 + Math.cos(a) * 8.2).toFixed(1) + ' ' + (12 + Math.sin(a) * 8.2).toFixed(1) + ' L' + (12 + Math.cos(a) * 11.2).toFixed(1) + ' ' + (12 + Math.sin(a) * 11.2).toFixed(1) + '" ' + L(1.7) + '/>'; }
    return svg('0 0 24 24', 'cp-sunsvg' + (o.cls ? ' ' + o.cls : ''), rays + '<circle cx="12" cy="12" r="6" fill="' + BRASS + '" ' + L(1.6) + '/>');
  }
  // the Station: a clock on a post
  function station(o) {
    o = o || {};
    return svg('0 0 40 40', 'cp-spsvg' + (o.cls ? ' ' + o.cls : ''),
      '<path d="M20 31 V38 M14 38 H26" fill="none" ' + L(2) + '/><circle cx="20" cy="17" r="13" fill="' + CREAM + '" ' + L(2) + '/><circle cx="20" cy="17" r="10" fill="none" stroke="' + GREEN + '" stroke-width="1.3"/>' +
      '<path d="M20 17 V9.5 M20 17 L26 20.5" fill="none" ' + L(2) + '/><circle cx="20" cy="17" r="1.6" fill="' + BRICK + '"/>');
  }
  // the Fountain: a bowl with a jet and a few drops
  function fountain(o) {
    o = o || {};
    return svg('0 0 40 40', 'cp-spsvg' + (o.cls ? ' ' + o.cls : ''),
      '<path d="M6 27 C6 34 34 34 34 27 Z" fill="' + GREEN + '" ' + L(2) + '/><path d="M20 27 V14" fill="none" ' + L(2) + '/>' +
      '<path d="M20 14 C14 14 11 9 11 6 M20 14 C26 14 29 9 29 6" fill="none" ' + L(1.7) + '/><path d="M20 14 V5" fill="none" ' + L(1.7) + '/>' +
      '<circle cx="14" cy="23" r="2.2" fill="' + BRASS + '" ' + L(1.2) + '/><circle cx="26" cy="23.5" r="2.2" fill="' + BRASS + '" ' + L(1.2) + '/>');
  }
  // the Permit check: a rubber stamp
  function permit(o) {
    o = o || {};
    return svg('0 0 40 40', 'cp-spsvg' + (o.cls ? ' ' + o.cls : ''),
      '<rect x="12" y="4" width="16" height="6" rx="3" fill="' + BRICK + '" ' + L(1.8) + '/><path d="M16 10 V20 H24 V10" fill="' + CREAM + '" ' + L(1.8) + '/>' +
      '<rect x="7" y="20" width="26" height="8" rx="2" fill="' + BRICK + '" ' + L(1.8) + '/><path d="M5 34 H35" fill="none" ' + L(2.2) + '/><path d="M10 37.5 H30" fill="none" stroke="' + BRICK + '" stroke-width="1.6" stroke-linecap="round"/>');
  }
  // the Bandstand: a round roof on posts, a pennant
  function bandstand(o) {
    o = o || {};
    return svg('0 0 40 40', 'cp-spsvg' + (o.cls ? ' ' + o.cls : ''),
      '<path d="M20 3 V9" fill="none" ' + L(1.6) + '/><path d="M20 3 L27 5.5 L20 8 Z" fill="' + BRICK + '" ' + L(1.2) + '/>' +
      '<path d="M5 19 C6 12 13 9 20 9 C27 9 34 12 35 19 Z" fill="' + BRASS + '" ' + L(1.9) + '/><path d="M10 19 V32 M20 19 V32 M30 19 V32" fill="none" ' + L(1.9) + '/><path d="M4 33 H36" fill="none" ' + L(2.2) + '/>');
  }
  // Word on the street: a speech bubble
  function word(o) {
    o = o || {};
    return svg('0 0 40 40', 'cp-spsvg' + (o.cls ? ' ' + o.cls : ''),
      '<path d="M6 8 H34 C36 8 37 9 37 11 V23 C37 25 36 26 34 26 H20 L12 33 V26 H6 C4 26 3 25 3 23 V11 C3 9 4 8 6 8 Z" fill="' + CREAM + '" ' + L(1.9) + '/>' +
      '<circle cx="12" cy="17" r="1.7" fill="' + INK + '"/><circle cx="20" cy="17" r="1.7" fill="' + INK + '"/><circle cx="28" cy="17" r="1.7" fill="' + INK + '"/>');
  }
  const SPECIAL = { payday: station, pot: fountain, fine: permit, bonus: bandstand, card: word };
  // an upturned flat cap on the cobbles with coins in it
  function hat(o) {
    o = o || {};
    return svg('0 0 44 24', 'cp-hatsvg' + (o.cls ? ' ' + o.cls : ''),
      '<ellipse cx="22" cy="21" rx="19" ry="2" fill="' + INK + '" opacity=".2"/>' +
      '<circle cx="15" cy="9.5" r="4.4" fill="' + BRASS + '" ' + L(1.3) + '/><circle cx="24" cy="7.5" r="4.4" fill="' + BRASS + '" ' + L(1.3) + '/><circle cx="31" cy="10" r="4" fill="' + BRASS + '" ' + L(1.3) + '/>' +
      '<path d="M3 11 C6 20 38 20 41 11 C34 14 10 14 3 11 Z" fill="' + BRICK + '" ' + L(1.7) + '/>');
  }
  // a pile of coins (the pot)
  function pot(o) {
    o = o || {};
    return svg('0 0 26 22', 'cp-potsvg' + (o.cls ? ' ' + o.cls : ''),
      '<circle cx="8" cy="15" r="6" fill="' + BRASS + '" ' + L(1.4) + '/><circle cx="18" cy="15" r="6" fill="' + BRASS + '" ' + L(1.4) + '/><circle cx="13" cy="8" r="6" fill="' + BRASS + '" ' + L(1.4) + '/>');
  }
  window.CrowdPleaserArt = { INK, CREAM, CREAM2, BRASS, GREEN, BRICK, cap, crowd, coin, sun, station, fountain, permit, bandstand, word, hat, pot, special: (kind, o) => (SPECIAL[kind] || word)(o), TILES };
})();
