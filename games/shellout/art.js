/* Shell Out: every picture is drawn here in SVG (docs/games/shellout.md, Art direction): a 1930s Grand Prix poster played
   straight with garden snails. Flat screen-print colour, shape against shape, no outlines, one hard-edged violet shadow, no
   gradients, no glow. Numbers and names are never drawn into a picture (they are type in ui.js).
     snail(c)   a snail side on, facing right: the shell's spiral in the racer's colour (like a spinning wheel), a cream body,
                two eye stalks swept back a little. 64 x 40.
     slug()     the slug, ink, facing left (it goes the wrong way). 64 x 26.
     lettuce()  the finish: a lettuce head of ruffled leaves.
     pot()      the flowerpot the dice come out of.
     coin()     a flat marigold coin. */
(function () {
  'use strict';
  const COL = { r: '#E2472F', b: '#2F6FD6', y: '#F2B231', g: '#4E9A49' };
  const DARK = { r: '#A82A17', b: '#1D4A99', y: '#B57F12', g: '#2F6A2C' };   // the spiral: the same hue, darker (screen print's second pass)
  const CREAM = '#F1E7D2', CREAM2 = '#DCCDAE', BODY = '#C9A574', BODY2 = '#9E7C4E', INK = '#2A2230', VIOLET = '#3B2D57';
  // the spiral of a shell centred on (cx, cy): an Archimedean curve as one path (turns, outer radius)
  function spiral(cx, cy, R, turns) {
    let d = '', N = 64;
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = t * turns * Math.PI * 2 + Math.PI * 0.15, r = 1.2 + t * (R - 1.2);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      d += (i ? ' L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    return d;
  }
  const SP = spiral(26, 17.5, 12.2, 2.6);
  function snail(c, o) {
    o = o || {};
    const col = COL[c] || CREAM2, dk = DARK[c] || INK;
    return '<svg class="so-snail-svg' + (o.cls ? ' ' + o.cls : '') + '" viewBox="0 0 64 40" aria-hidden="true">' +
      (o.shadow === false ? '' : '<ellipse class="so-shd" cx="32" cy="37.4" rx="27" ry="2.6" fill="' + VIOLET + '" opacity=".32"/>') +
      // the body (warm tan, so it reads on the cream stones): the foot along the ground, the neck rising to the head at the
      // right; the eye stalks swept back a little
      '<path d="M3 36.4 C8 31.6 16 30.4 26 30.4 L44 30 C47.4 29.8 49 27.4 50 23.8 C51 20.4 53.6 18.8 56.6 19.6 C60 20.6 61.2 24.4 60 29 C58.8 33.8 55.2 36.8 49.6 37 L7 37.2 C4.6 37.2 3.2 37 3 36.4 Z" fill="' + BODY + '"/>' +
      '<path d="M7 37.2 L49.6 37 C54.4 36.9 57.6 35 59.2 32.4 C55.4 34.4 52 34.9 47.6 35 L9.6 35.4 Z" fill="' + BODY2 + '"/>' +
      '<path d="M53.6 21.4 L50.4 8.2" stroke="' + BODY + '" stroke-width="2.3" stroke-linecap="round"/>' +
      '<path d="M57.4 21.2 L58.4 7.2" stroke="' + BODY + '" stroke-width="2.3" stroke-linecap="round"/>' +
      '<circle cx="50.2" cy="7.6" r="2.1" fill="' + INK + '"/><circle cx="58.5" cy="6.6" r="2.1" fill="' + INK + '"/>' +
      '<circle cx="57.4" cy="25.2" r="1.1" fill="' + INK + '"/>' +
      // the shell: a disc in the racer's colour, the spiral cut into it in the darker pass, a cream rim where it sits on the body
      '<circle cx="26" cy="17.5" r="14.6" fill="' + col + '"/>' +
      '<path d="' + SP + '" fill="none" stroke="' + dk + '" stroke-width="2.7" stroke-linecap="round"/>' +
      '<path d="M12.6 24 C15 29.6 20 32.2 26 32.2 C32 32.2 37 29.6 39.4 24" fill="none" stroke="' + dk + '" stroke-width="1.6" opacity=".55"/>' +
      '</svg>';
  }
  function slug(o) {
    o = o || {};
    return '<svg class="so-slug-svg' + (o.cls ? ' ' + o.cls : '') + '" viewBox="0 0 64 26" aria-hidden="true">' +
      '<ellipse cx="32" cy="23.6" rx="28" ry="2" fill="' + VIOLET + '" opacity=".32"/>' +
      // facing left: the head at the left, a long body, a pointed tail at the right; a saddle (the mantle) on its back
      '<path d="M5 22 C4 17 7 12.6 12 12 C18 11.4 26 10.6 36 11.8 C46 13 54 17 61 22.4 C50 22.6 30 23 5 22 Z" fill="' + INK + '"/>' +
      '<path d="M14 12.6 C20 7.6 32 7.4 38 12.6 C30 13.6 22 13.6 14 12.6 Z" fill="#4A3D57"/>' +
      '<path d="M9 13 L5.4 4.4 M12.6 12.2 L11.4 3.4" stroke="' + INK + '" stroke-width="1.8" stroke-linecap="round"/>' +
      '<circle cx="5.2" cy="4" r="1.7" fill="' + CREAM + '"/><circle cx="11.3" cy="3" r="1.7" fill="' + CREAM + '"/>' +
      '</svg>';
  }
  function lettuce(o) {
    o = o || {};
    const G1 = '#9CCB5A', G2 = '#6FA640', G3 = '#C8E08E';
    return '<svg class="so-lettuce-svg' + (o.cls ? ' ' + o.cls : '') + '" viewBox="0 0 64 48" aria-hidden="true">' +
      '<ellipse cx="32" cy="45" rx="27" ry="2.4" fill="' + VIOLET + '" opacity=".3"/>' +
      '<path d="M6 40 C2 30 8 20 16 22 C14 12 26 8 30 16 C32 6 46 6 46 17 C54 12 62 22 56 30 C62 34 58 44 50 44 L12 44 C8 44 6 42 6 40 Z" fill="' + G2 + '"/>' +
      '<path d="M13 41 C10 33 15 26 22 28 C22 20 32 18 34 25 C38 19 48 21 46 29 C52 30 52 38 48 41 Z" fill="' + G1 + '"/>' +
      '<path d="M22 41 C21 35 25 31 30 33 C32 28 40 30 39 35 C42 36 42 40 40 41 Z" fill="' + G3 + '"/>' +
      '<path d="M32 43 L32 31 M32 38 L26 33 M32 36 L38 31" stroke="' + G2 + '" stroke-width="1.4" stroke-linecap="round" fill="none"/>' +
      '</svg>';
  }
  function pot(o) {
    o = o || {};
    return '<svg class="so-pot-svg' + (o.cls ? ' ' + o.cls : '') + '" viewBox="0 0 40 40" aria-hidden="true">' +
      '<path d="M7 9 H33 L29.5 36 H10.5 Z" fill="' + VIOLET + '"/><rect x="4.5" y="5" width="31" height="7" rx="1.5" fill="' + VIOLET + '"/>' +
      '<path d="M9 15 H31" stroke="' + CREAM + '" stroke-width="1.6" opacity=".55"/></svg>';
  }
  const coin = cls => '<svg class="so-coin' + (cls ? ' ' + cls : '') + '" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#B57F12"/><circle cx="10" cy="10" r="6.8" fill="#F2B231"/><path d="M10 5.6 V14.4" stroke="#B57F12" stroke-width="1.6" stroke-linecap="round"/></svg>';
  // a chequered flag strip (for the end): cream and ink squares
  const cheq = (w, h, n) => { let r = ''; const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < Math.round(h / s); j++) if ((i + j) % 2) r += '<rect x="' + (i * s).toFixed(1) + '" y="' + (j * s).toFixed(1) + '" width="' + s.toFixed(1) + '" height="' + s.toFixed(1) + '"/>'; return '<svg class="so-cheq" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><rect width="' + w + '" height="' + h + '" fill="' + CREAM + '"/><g fill="' + INK + '">' + r + '</g></svg>'; };
  window.ShellOutArt = { COL, DARK, CREAM, INK, VIOLET, snail, slug, lettuce, pot, coin, cheq, spiral };
})();
