/* Fox & Owl: the art, drawn in code (docs/games/drop.md, Art direction). Mid-century office ephemera from a declassified
   file: typed index cards, round rubber stamps struck a little off-register with worn rubber, black redaction bars laid on
   with a marker, a scorched hole, a paperclip, on a manila folder. Flat print: no gradients, no glow, no gloss.
   - sprite(): the symbols, put into the page once (outside #app); icon(k) <use>s them.
   - stamp(team, o): a whole round stamp (ring, worn rubber, the head), as inline SVG markup.
   - cover(): the 16:9 cover (art/drop/make_cover.py renders it to art/drop/cover.webp).
   Works in the browser (window.DeadDropArt) and in node (require), so the cover is drawn by the same code as the game. */
(function (root) {
  'use strict';
  const INK = '#23211D', CARD = '#F4EEDD', MANILA = '#E6D6A8', KRAFT = '#C9A86A', FOX = '#C46A2B', OWL = '#2D6F78', BURN = '#4A2A1A';
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const f1 = x => (Math.round(x * 10) / 10).toString();

  /* ---------- the heads (viewBox 0 0 100 100), ink = currentColor, the paper shows through as CARD ---------- */
  // a fox, front on: tall ears, a narrow muzzle, pale cheeks cut out of the ink (cut-outs are holes: the paper shows through)
  const HEADS = {
    fox: { body: '<path d="M50 86 L33 64 L23 40 L19 12 L38 27 Q50 23 62 27 L81 12 L77 40 L67 64 Z"/>',
      // inner ears and slanted almond eyes cut out of a solid head: the silhouette carries the fox
      cut: '<path d="M27 21 L34 29 L29 32 Z M73 21 L66 29 L71 32 Z"/><path d="M34 44 Q40 41 45 46 Q39 49 34 44 Z M66 44 Q60 41 55 46 Q61 49 66 44 Z"/>',
      back: '' },
    // an owl, front on: ear tufts, two big eyes, a small beak
    owl: { body: '<path d="M30 30 L23 11 L41 23 Q50 20 59 23 L77 11 L70 30 Q81 47 74 66 Q65 86 50 87 Q35 86 26 66 Q19 47 30 30 Z"/>',
      cut: '<circle cx="39" cy="46" r="11.5"/><circle cx="61" cy="46" r="11.5"/><path d="M50 54 L45.5 62 L50 67 L54.5 62 Z"/>',
      back: '<circle cx="40" cy="47" r="5"/><circle cx="60" cy="47" r="5"/>' }
  };
  // a head as ink with holes: id makes the mask unique where it is drawn
  const head = (team, id) => '<defs><mask id="' + id + '" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#000"/><g fill="#fff">' + HEADS[team].body + '</g><g fill="#000">' + HEADS[team].cut + '</g><g fill="#fff">' + HEADS[team].back + '</g></mask></defs>' +
    '<rect width="100" height="100" fill="currentColor" mask="url(#' + id + ')"/>';

  // worn rubber: small specks where the stamp didn't take, the same every time (a mask in paper colour over the ink)
  function specks(seed, n, r0, cx, cy, R) {
    const r = rng(seed), out = [];
    for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R; out.push('<circle cx="' + f1(cx + Math.cos(a) * d) + '" cy="' + f1(cy + Math.sin(a) * d) + '" r="' + f1(r0 * (0.4 + r())) + '"/>'); }
    return out.join('');
  }
  // the round stamp: a heavy outer ring, a thin inner ring, the head; struck a hair off-register (a ghost of the ring)
  function stampBody(team, seed, upright) {
    const id = 'dd-wear-' + team + '-' + seed;
    return '<defs><mask id="' + id + '"><rect width="100" height="100" fill="#fff"/><g fill="#000">' + specks(seed, 60, 1.1, 50, 50, 48) + '</g></mask></defs>' +
      '<g mask="url(#' + id + ')"><circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" stroke-width="5.5"/>' +
      '<circle cx="50" cy="50" r="37.5" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<circle cx="51.2" cy="49.2" r="45" fill="none" stroke="currentColor" stroke-width="1" opacity=".35"/></g>' +
      // the head stays clean: wear specks inside it read as extra eyes
      '<g transform="translate(50 52)' + (upright ? ' rotate(' + upright + ')' : '') + ' scale(.68) translate(-50 -50)">' + head(team, id + 'h') + '</g>';
  }
  // the burn: a scorched hole, ragged, with a brown scorch round it (no glow: flat rings of colour)
  function burnBody(seed) {
    const r = rng(seed), ring = (R, jag, k) => { const pts = []; for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2, d = R * (1 - jag / 2 + r() * jag); pts.push(f1(50 + Math.cos(a) * d) + ' ' + f1(50 + Math.sin(a) * d * 0.82)); } return 'M' + pts.join(' L') + ' Z'; };
    return '<path d="' + ring(47, 0.22, 26) + '" fill="' + BURN + '" opacity=".28"/><path d="' + ring(38, 0.3, 22) + '" fill="' + BURN + '" opacity=".55"/>' +
      '<path d="' + ring(30, 0.34, 18) + '" fill="' + INK + '"/><path d="' + ring(23, 0.38, 16) + '" fill="' + KRAFT + '"/><path d="' + ring(14, 0.5, 12) + '" fill="#B8955A"/>';
  }
  // the redaction bar: a marker stroke, ragged at both ends (viewBox 0 0 100 20)
  // a marker bar with ends torn differently every time (the cover's bars)
  function barRagged(r) {
    const j = k => f1(k + (r() - 0.5) * 3);
    return '<path d="M' + j(2) + ' ' + j(5) + ' L' + j(6) + ' ' + j(3) + ' L' + j(94) + ' 2.5 L' + j(98) + ' ' + j(6) + ' L' + j(95) + ' ' + j(10) + ' L' + j(98) + ' ' + j(14) + ' L' + j(94) + ' 17.5 L' + j(6) + ' 17.5 L' + j(2) + ' ' + j(14) + ' L' + j(5) + ' ' + j(10) + ' Z" fill="' + INK + '"/>';
  }
  const BAR = '<path d="M2 5 L6 3 L94 2.5 L98 5 L96 8 L99 12 L95 16.5 L6 17.5 L1 14 L4 10 Z" fill="' + INK + '"/>';
  const CLIP = '<path d="M38 92 V22 Q38 8 50 8 Q62 8 62 22 V80 Q62 88 54 88 Q46 88 46 80 V30" fill="none" stroke="#7C7A73" stroke-width="5" stroke-linecap="round"/>';
  // a pen nib (the handler is writing) and an envelope seal (sent)
  const PEN = '<path d="M64 14 L86 36 L44 78 L22 82 L26 60 Z" fill="currentColor"/><path d="M26 60 L44 78" stroke="var(--dd-paper,' + CARD + ')" stroke-width="3"/><path d="M33 75 L22 82" stroke="var(--dd-paper,' + CARD + ')" stroke-width="3"/>';
  const ENV = '<path d="M10 26 H90 V76 H10 Z" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/><path d="M12 28 L50 56 L88 28" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/>';

  const SYM = {
    fox: '<symbol id="dd-fox" viewBox="0 0 100 100">' + stampBody('fox', 3) + '</symbol>',
    owl: '<symbol id="dd-owl" viewBox="0 0 100 100">' + stampBody('owl', 5) + '</symbol>',
    foxhead: '<symbol id="dd-foxhead" viewBox="0 0 100 100">' + head('fox', 'dd-hf') + '</symbol>',
    owlhead: '<symbol id="dd-owlhead" viewBox="0 0 100 100">' + head('owl', 'dd-ho') + '</symbol>',
    burn: '<symbol id="dd-burn" viewBox="0 0 100 100">' + burnBody(11) + '</symbol>',
    bar: '<symbol id="dd-bar" viewBox="0 0 100 20" preserveAspectRatio="none">' + BAR + '</symbol>',
    clip: '<symbol id="dd-clip" viewBox="0 0 100 100">' + CLIP + '</symbol>',
    pen: '<symbol id="dd-pen" viewBox="0 0 100 100">' + PEN + '</symbol>',
    env: '<symbol id="dd-env" viewBox="0 0 100 100">' + ENV + '</symbol>'
  };
  function sprite() { return '<svg id="dd-sprite" width="0" height="0" style="position:absolute" aria-hidden="true">' + Object.keys(SYM).map(k => SYM[k]).join('') + '</svg>'; }
  const icon = (k, cls) => '<svg class="dd-i dd-i-' + k + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 ' + (k === 'bar' ? 20 : 100) + '"' + (k === 'bar' ? ' preserveAspectRatio="none"' : '') + ' aria-hidden="true"><use href="#dd-' + k + '"/></svg>';

  /* ---------- the cover (1536 × 864) ---------- */
  function cover() {
    const W = 1536, H = 864, r = rng(21);
    let s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">';
    // the desk (kraft), the folder lying on it (manila), its tab top left
    s += '<rect width="' + W + '" height="' + H + '" fill="' + KRAFT + '"/>';
    s += '<path d="M430 40 H760 L794 88 H1430 V864 H430 Z" fill="' + INK + '" opacity=".14" transform="translate(12 10)"/>';
    s += '<path d="M430 40 H760 L794 88 H1430 V864 H430 Z" fill="' + MANILA + '"/>';
    // the folder: a darker kraft back edge along the bottom, the tab top left, a crease
    s += '<path d="M430 772 H1430" stroke="' + INK + '" stroke-opacity=".12" stroke-width="3"/>';
    // the paperclip's outer leg, under the card (drawn first, so the card hides where it goes under)
    const clipAt = '<g transform="translate(706 48) rotate(-6) scale(1.9)">', wire = d => '<path d="' + d + '" fill="none" stroke="#7C7A73" stroke-width="5" stroke-linecap="round"/>';
    s += clipAt + wire('M38 92 V22 Q38 8 50 8 Q62 8 62 22 V40') + '</g>';
    // the index card: tilted, off-centre, a hard shadow
    s += '<g transform="translate(560 170) rotate(-6)">';
    s += '<rect x="14" y="16" width="820" height="520" fill="' + INK + '" opacity=".14"/><rect width="820" height="520" fill="' + CARD + '"/>';
    s += '<path d="M0 98 H820" stroke="' + OWL + '" stroke-opacity=".55" stroke-width="3"/>';
    for (let y = 150; y < 500; y += 52) s += '<path d="M0 ' + y + ' H820" stroke="' + OWL + '" stroke-opacity=".16" stroke-width="2"/>';
    // the typed lines, all blacked out: marker bars of different lengths, a little crooked
    [[54, 52, 470], [62, 140, 640], [60, 192, 560], [66, 244, 700], [58, 296, 380], [64, 348, 600], [60, 400, 480]].forEach(([x, y, w], i) => {
      const t = (r() - 0.5) * 1.4;
      const fl = i % 2 ? ' translate(' + w + ' 0) scale(-1 1)' : '', h = (i ? 32 : 40) + Math.round(r() * 6);
      s += '<g transform="translate(' + x + ' ' + (y - 22) + ') rotate(' + f1(t) + ')' + fl + '"><svg width="' + w + '" height="' + h + '" viewBox="0 0 100 20" preserveAspectRatio="none">' + barRagged(r) + '</svg></g>';
    });
    s += '</g>';
    // the paperclip biting the card's top edge
    // ...and its inner loop on top of the card, with a hairline shadow: the clip bites the top edge
    const front = 'M62 34 V80 Q62 88 54 88 Q46 88 46 80 V30';
    s += clipAt + '<g transform="translate(1.5 2)" opacity=".2">' + wire(front).replace('#7C7A73', INK) + '</g>' + wire(front) + '</g>';
    // a smaller teal owl stamp, struck half off the card's lower left edge (the other ring)
    s += '<g transform="translate(600 690) rotate(-11)" color="' + OWL + '" opacity=".92"><svg x="-95" y="-95" width="190" height="190" viewBox="0 0 100 100">' + stampBody('owl', 9, 11) + '</svg></g>';
    // the fox stamp, struck hard across the lower right corner of the card, amber
    s += '<g transform="translate(1046 452) rotate(14)" color="' + FOX + '"><svg x="-170" y="-170" width="340" height="340" viewBox="0 0 100 100">' + stampBody('fox', 7, -14) + '</svg></g>';
    return s + '</svg>';
  }

  const api = { INK, CARD, MANILA, KRAFT, FOX, OWL, BURN, SYM, sprite, icon, cover, stampBody, burnBody, BAR, CLIP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DeadDropArt = api;
})(typeof self !== 'undefined' ? self : this);
