/* Big Fib art, drawn in code: a risograph zine (docs/games/bigfib.md "## Art direction"). Two or three spot inks (Riso Blue,
   Sunflower, Orange accents) plus Riso Black line on newsprint cream; flat shapes, one chunky line weight, a slight
   misregistration (the colour layer sits a hair off the black line) and halftone dots for the fur. No gradients, no glow, no
   gloss. Dice and the moon face are drawn here (never painted pips). Names and numbers are never in the art: the UI draws them.
   A die's paper face follows the CSS variable --bf-face (the UI turns the dice that count for a claim Sunflower).
   BigFibArt.sprite() is a hidden <svg> of <symbol>s the screens <use>:
     bf-d1 … bf-d6   die faces (viewBox 0 0 40 40); face 1 is the moon (a Sunflower crescent), wild
     bf-back         a hidden die (Riso Blue, halftone); bf-backc the cream one with a blue halftone (the big screen)
     bf-cap          the shiny: a bottle cap (viewBox 0 0 40 40); bf-capn the same without the inner ring (a count prints on it)
     bf-lid / bf-lidup   the bin lid closed and lifted (viewBox 0 0 100 50)
     bf-bin          the bin body (viewBox 0 0 100 90)
     bf-rac-sly / bf-rac-smug / bf-rac-caught   the raccoon peeking (viewBox 0 0 100 80): the three moods the reveal needs
     bf-tail         its ringed tail (viewBox 0 0 100 40)
   BigFibArt.svg(id, w, h) is one standalone picture (the cover script, art/bigfib/make_cover.py, uses inner()). */
(function (root) {
  'use strict';
  const C = { blue: '#0078BF', night: '#0A5A92', deep: '#073F69', yel: '#FFB511', org: '#FF6C2F', ink: '#2B2B2B', paper: '#F2EBDC',
    moss: '#4C8C3A', fur: '#5C9BCB', coat: '#8EA4B6', rim: '#DCE3E8', mask: '#2B2B2B' };
  const LW = 2.6;
  const S = (o) => ' stroke="' + (o && o.sc || C.ink) + '" stroke-width="' + (o && o.w || LW) + '" stroke-linejoin="round" stroke-linecap="round"';

  /* ---------- dice ---------- */
  const PIPS = { 2: [[12, 12], [28, 28]], 3: [[11, 11], [20, 20], [29, 29]], 4: [[12, 12], [28, 12], [12, 28], [28, 28]],
    5: [[11, 11], [29, 11], [20, 20], [11, 29], [29, 29]], 6: [[12, 10.5], [28, 10.5], [12, 20], [28, 20], [12, 29.5], [28, 29.5]] };
  function die(f) {
    // the colour layer sits 1.2 px off the line layer (the riso misregistration), the paper face on top
    let s = '<rect x="4.6" y="4.6" width="34.6" height="34.6" rx="8" fill="' + C.blue + '" style="fill:var(--bf-off,' + C.blue + ')" opacity=".45"/>' +
      '<rect x="2.4" y="2.4" width="35.2" height="35.2" rx="8" fill="' + C.paper + '" style="fill:var(--bf-face,' + C.paper + ')"' + S() + '/>';
    if (f === 1) {
      // the moon: a Sunflower crescent over its blue second-ink copy, a hair off (the misregistration)
      s += '<path d="M24.5 9.6 A11 11 0 1 0 30.4 27.8 A8.6 8.6 0 1 1 24.5 9.6Z" transform="translate(1.3 1.3)" fill="' + C.blue + '" opacity=".4"/>' +
        '<path d="M24.5 9.6 A11 11 0 1 0 30.4 27.8 A8.6 8.6 0 1 1 24.5 9.6Z" fill="' + C.yel + '"' + S({ w: 2.2 }) + '/>';
    } else {
      PIPS[f].forEach(p => { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (f === 6 ? 3.5 : 3.9) + '" fill="' + C.ink + '"/>'; });
    }
    return s;
  }
  function back() {
    let dots = '';
    for (let y = 9; y <= 31; y += 5.5) for (let x = 9 + ((y / 5.5) % 2 ? 2.75 : 0); x <= 32; x += 5.5) dots += '<circle cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r="1.25"/>';
    return '<rect x="2.4" y="2.4" width="35.2" height="35.2" rx="8" fill="' + C.blue + '"' + S() + '/><g fill="' + C.paper + '" opacity=".28">' + dots + '</g>';
  }

  // the cream back for the big screen: a paper die with a Riso Blue halftone (reads against the blue lid from the sofa)
  function backc() {
    let dots = '';
    for (let y = 9; y <= 31; y += 5.5) for (let x = 9 + ((y / 5.5) % 2 ? 2.75 : 0); x <= 32; x += 5.5) dots += '<circle cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r="1.6"/>';
    return '<rect x="2.4" y="2.4" width="35.2" height="35.2" rx="8" fill="' + C.paper + '"' + S() + '/><g fill="' + C.blue + '" opacity=".75">' + dots + '</g>';
  }

  /* ---------- the shiny: a bottle cap ---------- */
  function cap(plain) {
    const pts = [];
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? 15.2 : 17.6; pts.push((20 + Math.cos(a) * r).toFixed(2) + ',' + (20 + Math.sin(a) * r).toFixed(2)); }
    return '<polygon points="' + pts.join(' ') + '" transform="translate(1.2 1.2)" fill="' + C.org + '" opacity=".45"/>' +
      '<polygon points="' + pts.join(' ') + '" fill="' + C.yel + '"' + S({ w: 2.2 }) + '/>' +
      (plain ? '' : '<circle cx="20" cy="20" r="9.5" fill="none"' + S({ w: 2 }) + '/>');
  }

  /* ---------- the bin and its lid ---------- */
  function lid(up) {
    const g = '<ellipse cx="50" cy="40" rx="44" ry="7" fill="' + C.deep + '"' + S() + '/>' +
      '<path d="M8 39 Q12 18 50 16 Q88 18 92 39 Z" fill="' + C.fur + '"' + S() + '/>' +
      '<path d="M22 30 Q50 22 78 30" fill="none" stroke="' + C.paper + '" stroke-width="2" opacity=".45" stroke-linecap="round"/>' +
      '<path d="M40 16 Q40 7 50 7 Q60 7 60 16" fill="none"' + S({ w: 3.4 }) + '/>';
    return up ? '<g transform="rotate(-24 10 40) translate(-4 -6)">' + g + '</g>' : g;
  }
  function bin() {
    let ribs = '';
    for (let x = 22; x <= 78; x += 14) ribs += '<path d="M' + x + ' 14 L' + (x + (x - 50) * 0.12).toFixed(1) + ' 82" stroke="' + C.ink + '" stroke-width="2" opacity=".55"/>';
    return '<path d="M12 8 H88 L80 86 H20 Z" transform="translate(2 2)" fill="' + C.ink + '" opacity=".25"/>' +
      '<path d="M12 8 H88 L80 86 H20 Z" fill="' + C.night + '"' + S() + '/>' + ribs +
      '<rect x="8" y="4" width="84" height="10" rx="4" fill="' + C.fur + '"' + S() + '/>';
  }

  /* ---------- the raccoon (one per picture): big mask, small body, all expression ---------- */
  function raccoon(mood) {
    const caught = mood === 'caught', smug = mood === 'smug';
    const ear = caught ? C.org : C.ink;
    let s = '';
    // round ears with pale rims (an orange inner when caught: the doc's "a caught raccoon's ears")
    s += '<path d="M17 33 Q11 9 28 9 Q40 10 41 22 Z" fill="' + C.rim + '"' + S() + '/><path d="M21 29 Q18 15 28 14 Q35 15 36 22 Z" fill="' + ear + '"/>';
    s += '<path d="M83 33 Q89 9 72 9 Q60 10 59 22 Z" fill="' + C.rim + '"' + S() + '/><path d="M79 29 Q82 15 72 14 Q65 15 64 22 Z" fill="' + ear + '"/>';
    // head, then the halftone fur
    s += '<path d="M14 46 Q14 18 50 17 Q86 18 86 46 Q86 72 50 76 Q14 72 14 46Z" fill="' + C.coat + '"' + S() + '/>';
    let dots = '';
    for (let y = 24; y <= 44; y += 5) for (let x = 24 + ((y / 5) % 2 ? 2.5 : 0); x <= 76; x += 5) dots += '<circle cx="' + x + '" cy="' + y + '" r="1.1"/>';
    s += '<g fill="' + C.ink + '" opacity=".3">' + dots + '</g>';
    // cream brow and cheeks, the black mask over the eyes
    s += '<path d="M30 33 Q50 24 70 33 Q60 36 50 34 Q40 36 30 33Z" fill="' + C.paper + '"/>';
    s += '<path d="M16 46 Q22 36 36 38 Q46 40 50 44 Q54 40 64 38 Q78 36 84 46 Q80 56 66 54 Q56 53 50 50 Q44 53 34 54 Q20 56 16 46Z" fill="' + C.mask + '"/>';
    s += '<path d="M30 58 Q50 50 70 58 Q66 74 50 74 Q34 74 30 58Z" fill="' + C.paper + '"' + S({ w: 2 }) + '/>';
    // eyes
    if (caught) s += '<circle cx="35" cy="46" r="6.4" fill="' + C.paper + '"/><circle cx="65" cy="46" r="6.4" fill="' + C.paper + '"/><circle cx="35" cy="46" r="2.2" fill="' + C.ink + '"/><circle cx="65" cy="46" r="2.2" fill="' + C.ink + '"/>';
    else if (smug) s += '<path d="M29 47 Q35 42 41 47" fill="none" stroke="' + C.paper + '" stroke-width="3" stroke-linecap="round"/><path d="M59 47 Q65 42 71 47" fill="none" stroke="' + C.paper + '" stroke-width="3" stroke-linecap="round"/>';
    else s += '<path d="M29 46 Q35 41 41 46 Q35 49 29 46Z" fill="' + C.paper + '"/><circle cx="37" cy="46" r="1.9" fill="' + C.ink + '"/>' +
      '<path d="M59 45 Q65 40 71 45 Q65 49 59 45Z" fill="' + C.paper + '"/><circle cx="67" cy="45" r="1.9" fill="' + C.ink + '"/>' +
      '<path d="M27 40 L42 42" stroke="' + C.paper + '" stroke-width="2" stroke-linecap="round"/>';
    // nose and mouth: the sly half-grin, the smug grin, the caught "o"
    s += '<ellipse cx="50" cy="58" rx="4.4" ry="3" fill="' + C.ink + '"/>';
    if (caught) s += '<ellipse cx="50" cy="67" rx="3.4" ry="4" fill="' + C.org + '"' + S({ w: 2 }) + '/>';
    else if (smug) s += '<path d="M40 64 Q50 72 61 63" fill="none"' + S({ w: 2.4 }) + '/>';
    else s += '<path d="M47 65 Q55 69 62 62" fill="none"' + S({ w: 2.4 }) + '/>';
    return s;
  }

  /* ---------- the ringed tail (viewBox 0 0 100 40): pokes out from behind a bin ---------- */
  function tail() {
    const body = 'M4 30 Q30 38 60 26 Q80 18 94 8 Q98 18 90 26 Q72 40 42 40 Q18 40 4 30Z';
    let s = '<path d="' + body + '" fill="' + C.coat + '"' + S() + '/>';
    s += '<clipPath id="bf-tc"><path d="' + body + '"/></clipPath><g clip-path="url(#bf-tc)" fill="' + C.ink + '">';
    [22, 44, 64, 82].forEach(x => { s += '<rect x="' + x + '" y="0" width="9" height="40" transform="rotate(-24 ' + x + ' 30)"/>'; });
    s += '</g><path d="' + body + '" fill="none"' + S() + '/>';
    return s;
  }

  const SYMS = {
    'bf-back': ['0 0 40 40', back()], 'bf-backc': ['0 0 40 40', backc()], 'bf-cap': ['0 0 40 40', cap()], 'bf-capn': ['0 0 40 40', cap(true)],
    'bf-lid': ['0 0 100 50', lid(false)], 'bf-lidup': ['0 0 100 50', lid(true)], 'bf-bin': ['0 0 100 90', bin()], 'bf-tail': ['0 0 100 40', tail()],
    'bf-rac-sly': ['0 0 100 80', raccoon('sly')], 'bf-rac-smug': ['0 0 100 80', raccoon('smug')], 'bf-rac-caught': ['0 0 100 80', raccoon('caught')]
  };
  for (let f = 1; f <= 6; f++) SYMS['bf-d' + f] = ['0 0 40 40', die(f)];
  let cached = '';
  function sprite() {
    if (!cached) cached = '<svg class="bf-sprite" width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true">' +
      Object.keys(SYMS).map(k => '<symbol id="' + k + '" viewBox="' + SYMS[k][0] + '">' + SYMS[k][1] + '</symbol>').join('') + '</svg>';
    return cached;
  }
  const inner = k => SYMS[k][1];
  const svg = (k, w, h) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + SYMS[k][0] + '" width="' + w + '" height="' + h + '">' + SYMS[k][1] + '</svg>';

  const api = { C, sprite, inner, svg, KEYS: Object.keys(SYMS) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BigFibArt = api;
})(this);
