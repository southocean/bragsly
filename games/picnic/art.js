/* Picnic Pass art, drawn in code: a 1950s–60s food-poster affiche (docs/games/picnic.md "## Art direction").
   Flat gouache shapes in four colours plus warm ink on cream, one line weight, one hard offset shadow per object (the
   misregistered print), no gradients, no glow. Each food is one simple silhouette, slightly tilted; the gull is the only
   wacky one (big beak, tiny body, wild eye). Names, numbers and olive pips are never in the art: the UI draws them.
   PicnicArt.sprite() is a hidden <svg> of <symbol id="pc-k-<kind>"> (viewBox 0 0 100 80) that the screens <use>;
   PicnicArt.svg(kind) is one standalone picture (the cover script, art/picnic/make_cover.py, uses it). */
(function (root) {
  'use strict';
  const C = { red: '#D9452B', blue: '#2F5D8C', yel: '#F2C230', olv: '#6B7A2E', cream: '#F4EAD5', ink: '#2A2420',
    ochre: '#C98A2E', crust: '#E0A630', choc: '#5B3A29', leaf: '#4F5B20', white: '#FFFDF7' };
  const LW = 2.6;

  // a tiny builder: every shape is drawn once for the offset print (harbour blue at full strength, 3 units off: the
  // misregistered second colour of a screen print) and once in colour
  function draw(fn) {
    const sh = [], body = [];
    const att = o => (o.t ? ' transform="' + o.t + '"' : '');
    const stroke = o => o.ns ? ' stroke="none"' : ' stroke="' + (o.sc || C.ink) + '" stroke-width="' + (o.w || LW) + '" stroke-linejoin="round" stroke-linecap="round"';
    const add = (tag, geo, fill, o) => {
      o = o || {};
      if (o.sh !== false && fill !== 'none') sh.push('<' + tag + ' ' + geo + att(o) + '/>');
      body.push('<' + tag + ' ' + geo + ' fill="' + fill + '"' + stroke(o) + att(o) + '/>');
    };
    const api = {
      path: (d, fill, o) => add('path', 'd="' + d + '"', fill, o),
      ell: (cx, cy, rx, ry, fill, o) => add('ellipse', 'cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '"', fill, o),
      rect: (x, y, w, h, r, fill, o) => add('rect', 'x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '"', fill, o),
      line: (d, col, w, o) => add('path', 'd="' + d + '"', 'none', Object.assign({ sc: col || C.ink, w: w || LW, sh: false }, o || {})),
      dot: (cx, cy, r, fill, o) => add('circle', 'cx="' + cx + '" cy="' + cy + '" r="' + r + '"', fill, Object.assign({ ns: true, sh: false }, o || {}))
    };
    fn(api);
    return '<g transform="translate(3 3)" fill="' + C.blue + '">' + sh.join('') + '</g>' + body.join('');
  }

  /* ---------- the foods ---------- */
  function berry(a, x, y, rot, s) {
    const t = 'translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + s + ')';
    a.path('M0 24 C-14 16 -20 2 -17 -8 C-14 -17 -5 -19 0 -15 C5 -19 14 -17 17 -8 C20 2 14 16 0 24Z', C.red, { t });
    [[-8, -5], [0, -8], [8, -5], [-10, 4], [0, 2], [10, 4], [-5, 12], [5, 12]].forEach(p => a.ell(p[0], p[1], 1.3, 2, C.yel, { t: t, ns: true, sh: false }));
    a.path('M-12 -13 L-7 -21 L-3 -15 L0 -24 L3 -15 L7 -21 L12 -13 Q0 -8 -12 -13Z', C.olv, { t });
  }
  function olive(a, x, y, rot, s) {
    const t = 'translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + s + ')';
    a.ell(0, 0, 10, 13, C.olv, { t });
    a.ell(0, -7, 4.2, 3.6, C.red, { t, w: 2 });
  }
  function fishEye(a, x, y) { a.dot(x, y, 3.6, C.cream, { ns: false, sc: C.ink, w: 2 }); a.dot(x + 0.6, y - 0.2, 1.6, C.ink); }

  const ART = {
    straw: a => { berry(a, 34, 47, -18, 0.82); berry(a, 60, 42, 14, 1.06); },
    bag: a => {
      const t = 'rotate(-24 50 40)';
      a.path('M12 40 C12 33 20 30 28 30 L74 30 C84 30 90 34 90 40 C90 46 84 50 74 50 L28 50 C20 50 12 47 12 40Z', C.crust, { t });
      ['M30 34 Q35 40 32 46', 'M42 34 Q47 40 44 46', 'M66 34 Q71 40 68 46', 'M78 35 Q82 40 80 45'].forEach(d => a.line(d, C.yel, 2.6, { t }));
      a.rect(50, 27, 11, 26, 2, C.cream, { t, sh: false });
      a.rect(52.6, 27.2, 2.4, 25.6, 0, C.red, { t, ns: true, sh: false }); a.rect(56.4, 27.2, 2.4, 25.6, 0, C.red, { t, ns: true, sh: false });
      a.rect(50, 27, 11, 26, 2, 'none', { t });
    },
    cheese: a => {
      a.path('M16 50 L86 40 L86 60 L16 70Z', C.crust);
      a.path('M16 50 L60 26 L86 40Z', C.yel);
      [[38, 59, 4.2, 3], [62, 53, 5, 3.6], [77, 56, 2.6, 2.2], [26, 63, 2.4, 1.8]].forEach(h => a.ell(h[0], h[1], h[2], h[3], C.ochre, { sh: false, w: 1.8 }));
      a.ell(60, 37, 4, 2.2, C.crust, { sh: false, w: 1.8 }); a.ell(45, 43, 2.4, 1.4, C.crust, { sh: false, w: 1.6 });
    },
    olive1: a => { sprig(a, 50); olive(a, 50, 50, 12, 1.45); },
    olive2: a => { sprig(a, 50); olive(a, 37, 50, -14, 1.2); olive(a, 63, 48, 14, 1.2); },
    olive3: a => { sprig(a, 50); olive(a, 27, 52, -18, 1.02); olive(a, 50, 46, 4, 1.02); olive(a, 73, 52, 18, 1.02); },
    // three fish, three silhouettes: the sardine small and silver, the mackerel long with tiger bars, the lobster red
    sardine: a => {
      const t = 'rotate(-10 50 40)';
      a.path('M22 41 Q40 31 62 38 L76 31 Q73 41 76 51 L62 44 Q40 52 22 41Z', C.white, { t });
      a.path('M24 39 Q40 31 61 37.5 L61 40 Q40 36 24 40.5Z', C.blue, { t, sh: false, w: 1.6 });
      a.line('M33 35.5 Q36 41 33 46', C.ink, 1.8, { t });
      a.dot(28, 39.5, 3, C.cream, { t, ns: false, sc: C.ink, w: 1.8 }); a.dot(28.5, 39.4, 1.3, C.ink, { t });
    },
    mackerel: a => {
      const t = 'rotate(8 50 40)';
      a.path('M6 41 Q26 27 58 33 Q70 35 78 39 L93 27 Q87 40 93 54 L78 44 Q70 48 58 50 Q26 56 6 41Z', C.cream, { t });
      a.path('M8 40 Q26 28 58 33.5 Q70 35.5 78 39.5 L77 41 Q60 38 40 40 Q22 42 8 40Z', C.blue, { t, sh: false, w: 2 });
      ['M28 31 Q31 35 28 39', 'M37 30 Q40 34 37 39', 'M46 30.5 Q49 35 46 39.5', 'M55 32 Q58 36 55 40', 'M64 34 Q66 37 64 40'].forEach(d => a.line(d, C.ink, 2, { t }));
      a.path('M6 41 Q26 27 58 33 Q70 35 78 39 L93 27 Q87 40 93 54 L78 44 Q70 48 58 50 Q26 56 6 41Z', 'none', { t, sh: false });
      a.path('M50 33 L56 24 L61 34Z', C.blue, { t, w: 1.8, sh: false }); a.path('M50 49 L55 56 L60 48Z', C.blue, { t, w: 1.8, sh: false });
      a.dot(16, 39.5, 3.4, C.cream, { t, ns: false, sc: C.ink, w: 2 }); a.dot(16.6, 39.3, 1.5, C.ink, { t });
    },
    lobster: a => {
      const t = 'translate(52 49) rotate(-24) scale(.8)';
      const mt = t + ' scale(-1 1)';
      a.line('M-3 -22 Q-8 -46 -2 -54', C.ink, 1.8, { t }); a.line('M3 -22 Q12 -44 24 -50', C.ink, 1.8, { t });
      a.line('M-8 -9 Q-17 -14 -20 -22', C.ink, 3.4, { t }); a.line('M8 -9 Q17 -14 20 -22', C.ink, 3.4, { t });
      ['M-9 0 L-17 4', 'M-9 6 L-16 11', 'M9 0 L17 4', 'M9 6 L16 11'].forEach(d => a.line(d, C.ink, 2.2, { t }));
      a.path('M-6 25 L6 25 L13 34 L0 30 L-13 34Z', C.red, { t });
      a.path('M-6 18 L6 18 L5.4 25 L-5.4 25Z', C.red, { t }); a.path('M-7 10 L7 10 L6 18 L-6 18Z', C.red, { t });
      a.ell(0, -1, 10, 14, C.red, { t });
      a.path('M-7 -13 Q0 -24 7 -13Z', C.red, { t });
      a.dot(-3.6, -16.5, 1.7, C.ink, { t }); a.dot(3.6, -16.5, 1.7, C.ink, { t });
      const claw = 'M0 9 C-10 3 -11 -10 -3 -15 C1 -17 6 -13 3 -8 L0 -4 L6 -6 C10 0 7 9 0 9Z';
      a.path(claw, C.red, { t: t + ' translate(-22 -33) scale(1.35)' }); a.path(claw, C.red, { t: mt + ' translate(-22 -33) scale(1.35)' });
    },
    lemon: a => {
      const t = 'rotate(-8 50 42)';
      a.path('M12 42 Q16 40 19 37 C26 24 46 19 64 23 C76 26 82 32 86 38 Q89 40 91 43 Q87 44 85 47 C78 56 66 61 50 61 C34 61 22 55 18 47 Q15 44 12 42Z', C.yel, { t });
      [[40, 34], [56, 31], [66, 44], [46, 50], [30, 44]].forEach(p => a.dot(p[0], p[1], 1.1, C.ochre, { t }));
      a.path('M58 24 Q66 6 86 8 Q80 24 58 24Z', C.olv, { t }); a.line('M60 23 Q70 14 82 10', C.leaf, 1.8, { t });
    },
    choc: a => {
      const t = 'rotate(-14 50 42)';
      a.rect(24, 14, 52, 44, 3, C.choc, { t });
      ['M24 25 L76 25', 'M24 36 L76 36', 'M41 14 L41 44', 'M59 14 L59 44'].forEach(d => a.line(d, '#7A5038', 2, { t }));
      a.path('M20 44 L24 39 L28 44 L32 39 L36 44 L40 39 L44 44 L48 39 L52 44 L56 39 L60 44 L64 39 L68 44 L72 39 L76 44 L80 39 L80 48 L20 48Z', C.cream, { t, sh: false, w: 2 });
      a.rect(18, 44, 64, 26, 2, C.red, { t });
      a.ell(50, 57, 12, 6.5, C.cream, { t, sh: false, w: 2 });
    },
    gull: a => {
      a.path('M74 48 L95 42 L91 55Z', C.white);                                          // tail
      a.path('M56 42 C64 30 79 26 94 29 C86 35 80 43 71 49Z', C.blue);                  // far wing
      a.line('M47 60 L44 70 M44 70 L40 71 M44 70 L46 73', C.red, 2.2);                  // legs dangling
      a.line('M55 60 L57 70 M57 70 L53 72 M57 70 L60 72', C.red, 2.2);
      a.path('M30 46 C30 34 42 28 54 30 C66 32 74 40 78 48 L76 54 C68 60 50 62 40 58 C34 56 30 52 30 46Z', C.white); // tiny body
      a.path('M50 37 C55 18 70 7 92 4 C86 15 81 25 70 38Z', C.blue);                    // near wing, up
      a.path('M86 7 L92 4 L89 12Z', C.ink, { sh: false, w: 1.6 });
      a.ell(38, 35, 13, 12, C.white);                                                     // big head
      a.path('M28 31 L2 37 Q12 46 29 44Z', C.yel);                                        // the beak, huge
      a.line('M5 39.5 L27 38', C.ink, 1.8);
      a.dot(11, 42, 2.2, C.red);
      a.dot(40, 31.5, 6.2, C.white, { ns: false, sc: C.ink, w: 2.2 });                    // the wild eye
      a.dot(42.4, 30.2, 2.3, C.ink);
      a.line('M32 22 L47 25', C.ink, 3);                                                  // the cheeky brow
    },
    // not a card: the basket (score totals) and the crate on the TV table
    basket: a => {
      a.path('M28 34 C28 10 72 10 72 34', 'none', { w: 5, sh: false });
      a.path('M28 34 C28 10 72 10 72 34', 'none', { sc: C.crust, w: 2.4, sh: false });
      a.path('M14 34 L86 34 L78 66 Q50 72 22 66Z', C.crust);
      ['M18 44 L82 44', 'M20 54 L80 54', 'M34 34 L36 69', 'M50 34 L50 70', 'M66 34 L64 69'].forEach(d => a.line(d, C.ochre, 2.2));
      a.path('M14 34 L86 34 L78 66 Q50 72 22 66Z', 'none', { sh: false });
      a.rect(10, 30, 80, 7, 3.5, C.red);
    },
    crate: a => {
      a.rect(12, 30, 76, 40, 2, C.crust);
      ['M12 43 L88 43', 'M12 57 L88 57'].forEach(d => a.line(d, C.ochre, 2.2));
      a.rect(12, 30, 76, 40, 2, 'none', { sh: false });
      berry(a, 30, 22, -10, 0.6); a.ell(52, 22, 12, 9, C.yel, { t: 'rotate(-10 52 22)' }); olive(a, 72, 22, 14, 0.8);
    }
  };
  function sprig(a, x) {
    a.line('M' + (x - 16) + ' 20 Q' + x + ' 14 ' + (x + 16) + ' 20', C.leaf, 2.6);
    a.path('M' + (x - 4) + ' 17 Q' + (x - 14) + ' 4 ' + (x - 26) + ' 8 Q' + (x - 18) + ' 20 ' + (x - 4) + ' 17Z', C.leaf, { w: 2, sh: false });
    a.path('M' + (x + 4) + ' 17 Q' + (x + 14) + ' 4 ' + (x + 26) + ' 8 Q' + (x + 18) + ' 20 ' + (x + 4) + ' 17Z', C.leaf, { w: 2, sh: false });
  }

  const cache = {};
  const inner = k => cache[k] || (cache[k] = draw(ART[k]));
  const KINDS = Object.keys(ART);
  // the hidden sprite every screen puts in once (data-keep: morph leaves it alone)
  const sprite = () => '<svg class="pc-sprite" data-keep="pc-sprite-1" aria-hidden="true" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden">' +
    KINDS.map(k => '<symbol id="pc-k-' + k + '" viewBox="0 0 100 80">' + inner(k) + '</symbol>').join('') + '</svg>';
  const svg = (k, w, h) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80"' + (w ? ' width="' + w + '" height="' + h + '"' : '') + '>' + inner(k) + '</svg>';
  const api = { C, KINDS, sprite, svg, inner };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PicnicArt = api;
})(this);
