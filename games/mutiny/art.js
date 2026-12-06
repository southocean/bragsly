/* Mutiny: the art, drawn in code (docs/games/mutiny.md, Art direction). Thomas Bewick's wood-engraved vignettes: black
   (lamp black) cut with fine parallel white lines (bone paper), one spot colour laid on as a second block, and edges that
   break up into paper instead of sitting in a frame. No gradients, no glow, no gloss.
   - sprite(): the patterns and symbols, put into the page once (outside #app); everything else <use>s them.
   - sea(w, h, o): an engraved night sea, its lines breaking up towards the edges (the vignette fade, made of line breaks).
   - cover(): the 16:9 cover (art/mutiny/make_cover.py renders it to art/mutiny/cover.webp).
   Works in the browser (window.MutinyArt) and in node (require), so the cover is drawn by the same code as the game. */
(function (root) {
  'use strict';
  const INK = '#1E1C1A', BONE = '#EEE7D7', SLATE = '#3F5B63', OX = '#8C2B1F', BRASS = '#B38B3F';
  // a tiny seeded random, so a vignette is the same every time it is drawn
  const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const f1 = x => (Math.round(x * 10) / 10).toString();

  /* ---------- the engraving: patterns ---------- */
  // white-line engraving: lamp black with bone lines cut through it, at one density everywhere (spacing 3, line 1.1)
  const PATTERNS =
    '<pattern id="mu-eng" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)"><rect width="3" height="3" fill="' + INK + '"/><rect y="1.9" width="3" height="1.1" fill="' + BONE + '"/></pattern>' +
    '<pattern id="mu-eng2" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(62)"><rect width="3" height="3" fill="' + INK + '"/><rect y="1.9" width="3" height="1.1" fill="' + BONE + '"/></pattern>' +
    // the rope's lay: slate (or oxblood) strands, the twist cut in fine lines
    '<pattern id="mu-lay" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="4" height="4" fill="' + SLATE + '"/><rect y="2.6" width="4" height="1.4" fill="' + INK + '"/></pattern>' +
    '<pattern id="mu-layx" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="4" height="4" fill="' + OX + '"/><rect y="2.6" width="4" height="1.4" fill="' + INK + '"/></pattern>' +
    '<pattern id="mu-layk" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="4" height="4" fill="' + BONE + '"/><rect y="2.4" width="4" height="1.6" fill="' + INK + '"/></pattern>' +
    // the card back: fine horizontal lines on bone (a calm sea)
    '<pattern id="mu-back" width="6" height="4" patternUnits="userSpaceOnUse"><rect width="6" height="4" fill="' + BONE + '"/><rect y="3" width="6" height=".9" fill="' + INK + '" opacity=".55"/></pattern>';

  /* ---------- the symbols (viewBox 0 0 100 100 unless said) ---------- */
  // a rope along a path: black edge, then the twisted lay inside
  const rope = (d, lay, w) => '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' + (w + 4) + '" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="url(#' + lay + ')" stroke-width="' + w + '" stroke-linecap="round"/>';
  // frayed strands at a rope's end (x, y), splaying along angle a (deg)
  function fray(x, y, a, col, seed) {
    const r = rng(seed), out = [];
    for (let i = 0; i < 7; i++) {
      const sp = (i - 3) * 9 + (r() - 0.5) * 6, L = 9 + r() * 8, A = (a + sp) * Math.PI / 180, B = (a + sp * 1.6) * Math.PI / 180;
      const mx = x + Math.cos(A) * L * 0.55, my = y + Math.sin(A) * L * 0.55, ex = x + Math.cos(B) * L, ey = y + Math.sin(B) * L;
      out.push('<path d="M' + f1(x) + ' ' + f1(y) + 'Q' + f1(mx) + ' ' + f1(my) + ' ' + f1(ex) + ' ' + f1(ey) + '" fill="none" stroke="' + col + '" stroke-width="' + (i % 2 ? 1.6 : 2.4) + '" stroke-linecap="round"/>');
    }
    return out.join('');
  }
  const SHORE = '<path d="M0 62 C 14 58, 26 50, 40 52 C 52 54, 60 46, 72 46 C 84 46, 92 52, 100 54 V 66 H 0 Z" fill="url(#mu-eng)"/>';
  const LIGHTS = [[22, 54], [44, 51], [58, 48], [76, 47], [88, 51]];
  const SYM = {
    // the captain's hat: a bicorne, engraved, a brass cockade
    hat: '<path d="M6 66 C 16 30, 40 22, 50 22 C 60 22, 84 30, 94 66 C 78 58, 22 58, 6 66 Z" fill="url(#mu-eng)" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M10 64 C 30 57, 70 57, 90 64" fill="none" stroke="' + INK + '" stroke-width="5"/>' +
      '<circle cx="50" cy="44" r="9" fill="' + BRASS + '" stroke="' + INK + '" stroke-width="3"/><circle cx="50" cy="44" r="3" fill="' + INK + '"/>',
    // Hold: the rope in a clean knot (slate)
    hold: rope('M4 70 C 22 70, 30 62, 40 50 C 50 36, 66 32, 70 42 C 74 52, 60 60, 50 52 C 42 46, 48 34, 60 30 C 74 26, 84 30, 96 30', 'mu-lay', 9),
    // Cut: the rope parted, the cut strands fraying in oxblood
    cut: rope('M4 72 C 18 68, 30 62, 40 56', 'mu-lay', 9) + fray(42, 55, -28, OX, 7) + rope('M62 44 C 72 38, 84 32, 96 28', 'mu-lay', 9) + fray(60, 46, 152, OX, 11),
    // crew: a sailor's watch cap, knitted: ribbed crown, a thick rolled brim, a little knot on top
    cap: '<path d="M20 70 C 18 34, 34 18, 50 18 C 66 18, 82 34, 80 70 Z" fill="' + BONE + '" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      [-24, -16, -8, 0, 8, 16, 24].map(x => '<path d="M' + (50 + x * 1.25) + ' 68 C ' + (50 + x * 1.2) + ' 46, ' + (50 + x * 0.8) + ' 30, ' + (50 + x * 0.35) + ' 21" fill="none" stroke="' + INK + '" stroke-width="' + (x % 16 ? 1.3 : 2.4) + '"/>').join('') +
      '<path d="M14 66 C 14 60, 86 60, 86 66 L 87 84 C 87 90, 13 90, 13 84 Z" fill="url(#mu-eng2)" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      [20, 30, 40, 50, 60, 70, 80].map(x => '<path d="M' + x + ' 64 v24" stroke="' + BONE + '" stroke-width="1.6"/>').join('') +
      '<path d="M44 20 C 42 12, 58 12, 56 20" fill="' + INK + '"/><circle cx="50" cy="13" r="5" fill="' + INK + '"/>',
    // mutineer: a knife through a belt, an oxblood rag tied to the grip
    knife: '<path d="M8 62 h84 v12 h-84 Z" fill="url(#mu-eng)" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<path d="M30 18 L 46 20 L 62 70 L 56 76 Z" fill="' + BONE + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/><path d="M36 24 L 54 66" stroke="' + INK + '" stroke-width="1.1"/>' +
      '<path d="M52 72 L 64 68 L 72 92 L 62 96 Z" fill="' + INK + '"/>' +
      '<path d="M60 74 C 70 70, 80 78, 88 74 C 84 82, 76 84, 70 88 C 74 92, 66 96, 62 90 Z" fill="' + OX + '" stroke="' + INK + '" stroke-width="2"/>',
    // the lantern of a whisper: brass frame, the flame drawn the engraver's way (cut-away white lines round it, no glow)
    lantern: '<g stroke="' + INK + '" stroke-linecap="round">' + [[-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7], [1, 0], [0.7, 0.7], [-0.7, 0.7]].map(([x, y]) => '<path d="M' + f1(50 + x * 30) + ' ' + f1(56 + y * 30) + 'L' + f1(50 + x * 42) + ' ' + f1(56 + y * 42) + '" stroke-width="2"/>').join('') + '</g>' +
      '<path d="M40 14 h20 M50 8 v6" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><path d="M36 22 h28 l-4 8 h-20 Z" fill="' + BRASS + '" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<path d="M38 30 h24 v40 h-24 Z" fill="' + BONE + '" stroke="' + INK + '" stroke-width="3"/><path d="M50 30 v40" stroke="' + INK + '" stroke-width="2"/>' +
      '<path d="M50 40 C 56 48, 55 56, 50 60 C 45 56, 44 48, 50 40 Z" fill="' + BRASS + '" stroke="' + INK + '" stroke-width="1.5"/>' +
      '<path d="M34 70 h32 l-3 8 h-26 Z" fill="url(#mu-eng)" stroke="' + INK + '" stroke-width="2.5"/>',
    // the whisper: two heads close together in the dark, a lantern's light between them
    whisper: '<path d="M14 92 C 14 70, 22 58, 32 56 C 24 50, 24 30, 38 26 C 52 22, 58 38, 52 52 C 60 58, 62 74, 60 92 Z" fill="url(#mu-eng)" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<path d="M90 92 C 90 72, 84 62, 76 60 C 82 52, 82 36, 70 33 C 60 31, 54 44, 60 56 C 54 62, 54 76, 56 92 Z" fill="url(#mu-eng2)" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<circle cx="57" cy="40" r="3" fill="' + BRASS + '"/>',
    // Mutiny!: a flag at the masthead, oxblood
    flag: '<path d="M30 8 v90" stroke="' + INK + '" stroke-width="4"/><path d="M26 98 h8" stroke="' + INK + '" stroke-width="4"/>' +
      '<path d="M32 12 C 48 6, 58 18, 76 12 C 82 10, 88 12, 92 14 C 86 24, 88 32, 92 40 C 76 34, 64 46, 48 40 C 42 38, 36 38, 32 40 Z" fill="' + OX + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M40 18 C 52 16, 62 24, 80 20 M40 28 C 54 26, 64 32, 84 28" fill="none" stroke="' + INK + '" stroke-width="1.1"/>',
    // home port: the harbour lights on a dark shore, brass
    shore: SHORE,
    port: SHORE +
      LIGHTS.map(([x, y]) => '<circle cx="' + x + '" cy="' + (y - 3) + '" r="2.6" fill="' + BRASS + '" stroke="' + INK + '" stroke-width="1"/><path d="M' + x + ' ' + (y + 18) + ' v10 M' + (x - 2) + ' ' + (y + 32) + ' h4" stroke="' + BRASS + '" stroke-width="1.6"/>').join(''),
    // the knot and the cut, as small glyphs for the track (a made leg, a lost leg)
    gknot: '<path d="M14 66 C 30 66, 36 50, 50 38 C 62 28, 74 36, 66 50 C 58 62, 42 52, 50 40 C 58 30, 74 32, 86 32" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>',
    gcut: '<path d="M10 72 L 38 52" stroke="currentColor" stroke-width="9" stroke-linecap="round"/><path d="M62 46 L 90 26" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M40 50 l10 -2 M40 50 l6 8 M40 50 l12 4 M60 48 l-10 2 M60 48 l-6 -8 M60 48 l-12 -4" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>'
  };
  function sprite() {
    return '<svg id="mu-sprite" xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs>' + PATTERNS +
      Object.keys(SYM).map(k => '<symbol id="mu-' + k + '" viewBox="0 0 100 100" overflow="visible">' + SYM[k] + '</symbol>').join('') + '</defs></svg>';
  }
  const icon = (k, cls) => '<svg class="mu-i mu-i-' + k + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" aria-hidden="true"><use href="#mu-' + k + '"/></svg>';

  /* ---------- the end's vignette (inline, so its parts can move): ms is the end screen's age ---------- */
  function endArt(side, ms) {
    const d = x => 'animation-delay:' + Math.round(x - (ms || 0)) + 'ms';
    if (side === 'crew') return '<svg class="mu-i mu-endart mu-endport" viewBox="0 0 100 100" aria-hidden="true"><use href="#mu-shore"/>' +
      LIGHTS.map(([x, y], i) => '<g class="mu-light" style="' + d(600 + i * 350) + '"><circle cx="' + x + '" cy="' + (y - 4) + '" r="4.2" fill="' + BRASS + '" stroke="' + INK + '" stroke-width="1.3"/><path d="M' + x + ' ' + (y + 16) + ' v12 M' + (x - 2.5) + ' ' + (y + 31) + ' h5" stroke="' + BRASS + '" stroke-width="2.2"/></g>').join('') + '</svg>';
    return '<svg class="mu-i mu-endart mu-endflag" viewBox="0 0 100 100" aria-hidden="true"><path d="M30 8 v90" stroke="' + INK + '" stroke-width="4"/><path d="M26 98 h8" stroke="' + INK + '" stroke-width="4"/>' +
      '<g class="mu-flagup" style="' + d(500) + '"><path d="M32 12 C 48 6, 58 18, 76 12 C 82 10, 88 12, 92 14 C 86 24, 88 32, 92 40 C 76 34, 64 46, 48 40 C 42 38, 36 38, 32 40 Z" fill="' + OX + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M40 18 C 52 16, 62 24, 80 20 M40 28 C 54 26, 64 32, 84 28" fill="none" stroke="' + INK + '" stroke-width="1.1"/></g></svg>';
  }

  /* ---------- the engraved sea ---------- */
  // o: { seed, lines, amp, edge (0..1 how far in the break-up reaches), top (0..1 the band's top), ink }
  // Each line runs across the band; near the edges it breaks into shorter dashes with longer gaps, and thins: the vignette.
  function sea(w, h, o) {
    o = o || {};
    const r = rng(o.seed || 3), n = o.lines || 18, top = h * (o.top == null ? 0 : o.top), amp = o.amp == null ? 2.2 : o.amp, edge = o.edge == null ? 0.32 : o.edge;
    const fadeTop = o.fadeTop == null ? 0.35 : o.fadeTop, ink = o.ink || INK, out = [];
    for (let i = 0; i < n; i++) {
      const y0 = top + (h - top) * (i + 0.5) / n, depth = (i + 0.5) / n;   // 0 at the top of the band, 1 at the bottom
      const k = 0.015 + r() * 0.01, ph = r() * 6.28;
      let x = -r() * 20;
      while (x < w) {
        // distance from the nearest side edge (0 at the edge, 1 well inside), and from the top of the band
        const ex = Math.min(x, w - x) / (w * edge), ey = depth / fadeTop, d = Math.max(0, Math.min(1, ex, ey));
        if (d < 0.08 || r() > 0.25 + d) { x += 6 + r() * 16; continue; }
        const L = 10 + d * (40 + r() * 80), sw = 0.5 + d * (o.heavy || 1.0);
        const pts = []; for (let s = 0; s <= L; s += 6) { const xx = Math.min(w, x + s); pts.push(f1(xx) + ' ' + f1(y0 + Math.sin(xx * k + ph) * amp)); }
        out.push('<path d="M' + pts.join('L') + '" stroke="' + ink + '" stroke-width="' + f1(sw) + '" fill="none" stroke-linecap="round"/>');
        x += L + 4 + (1 - d) * 18 + r() * 8;
      }
    }
    return out.join('');
  }

  /* ---------- the cover: a broad sailor's knife sawing through a laid rope over a night sea ---------- */
  // White-line engraving: the sea is a black band low across the frame, cut with fine bone lines, and it fades into the paper
  // at its top edge (the ink lines thin out and break) and at the sides (they break into dashes). The rope parts under the
  // blade; four thick oxblood strands spring apart from the cut. Ink, bone, the rope's slate and the oxblood: nothing else.
  function nightSea(W, H, top, seed) {
    const r = rng(seed), out = [], step = 7;
    for (let y = top; y < H + step; y += step) {
      const depth = Math.min(1, (y - top) / ((H - top) * 0.55));         // 0 at the band's top edge, 1 from about half way down
      const sw = 0.6 + depth * 9, k = 0.006 + r() * 0.004, ph = r() * 6.28, amp = 2 + depth * 3;
      let x = -r() * 30;
      while (x < W) {
        const ex = Math.min(1, Math.min(x, W - x) / (W * 0.2)), dd = Math.min(ex, 0.15 + depth * 1.6);
        if (dd < 0.1 || r() > 0.3 + dd) { x += 10 + r() * 30; continue; }
        const L = 20 + dd * dd * (260 + r() * 500), pts = [];
        for (let t = 0; t <= L; t += 10) { const xx = Math.min(W, x + t); pts.push(f1(xx) + ' ' + f1(y + Math.sin(xx * k + ph) * amp)); }
        out.push('<path d="M' + pts.join('L') + '" stroke="' + INK + '" stroke-width="' + f1(sw * Math.max(0.35, dd)) + '" fill="none" stroke-linecap="round"/>');
        x += L + 2 + (1 - dd) * 34 + r() * 4;
      }
    }
    return out.join('');
  }
  function cover() {
    const W = 1536, H = 864, p = ['<rect width="' + W + '" height="' + H + '" fill="' + BONE + '"/>'];
    p.push(nightSea(W, H, 500, 9));
    // a laid rope on a gentle diagonal: ink edge, slate body, the strands as slanted cuts with a bone light on each
    const ropeAt = (x1, y1, x2, y2, w, id) => {
      const L = Math.hypot(x2 - x1, y2 - y1), ax = (x2 - x1) / L, ay = (y2 - y1) / L, nx = -ay, ny = ax, h = w / 2, out = [];
      out.push('<path d="M' + f1(x1) + ' ' + f1(y1) + ' L ' + f1(x2) + ' ' + f1(y2) + '" stroke="' + INK + '" stroke-width="' + (w + 14) + '"/>');
      out.push('<path d="M' + f1(x1) + ' ' + f1(y1) + ' L ' + f1(x2) + ' ' + f1(y2) + '" stroke="' + SLATE + '" stroke-width="' + w + '"/>');
      for (let t = -40; t < L + 40; t += 30) {
        const sx = x1 + ax * t + nx * h, sy = y1 + ay * t + ny * h, ex = x1 + ax * (t + 62) - nx * h, ey = y1 + ay * (t + 62) - ny * h;
        out.push('<path d="M' + f1(sx) + ' ' + f1(sy) + ' Q ' + f1((sx + ex) / 2 + ax * 12) + ' ' + f1((sy + ey) / 2 + ay * 12) + ' ' + f1(ex) + ' ' + f1(ey) + '" fill="none" stroke="' + INK + '" stroke-width="8"/>');
        const bx = x1 + ax * (t + 14) + nx * h * 0.55, by = y1 + ay * (t + 14) + ny * h * 0.55, dx = x1 + ax * (t + 46) - nx * h * 0.15, dy = y1 + ay * (t + 46) - ny * h * 0.15;
        out.push('<path d="M' + f1(bx) + ' ' + f1(by) + ' L ' + f1(dx) + ' ' + f1(dy) + '" stroke="' + BONE + '" stroke-width="2.4" stroke-linecap="round"/>');
      }
      const c = 'M' + f1(x1 + nx * (h + 7)) + ' ' + f1(y1 + ny * (h + 7)) + ' L ' + f1(x2 + nx * (h + 7)) + ' ' + f1(y2 + ny * (h + 7)) + ' L ' + f1(x2 - nx * (h + 7)) + ' ' + f1(y2 - ny * (h + 7)) + ' L ' + f1(x1 - nx * (h + 7)) + ' ' + f1(y1 - ny * (h + 7)) + ' Z';
      return '<clipPath id="' + id + '"><path d="' + c + '"/></clipPath><g clip-path="url(#' + id + ')">' + out.join('') + '</g>';
    };
    const ang = Math.atan2(-300, 1600), ux = Math.cos(ang), uy = Math.sin(ang), cx = 760, cy = 400, gap = 118, RW = 86;
    p.push(ropeAt(cx - ux * 1000, cy - uy * 1000, cx - ux * gap, cy - uy * gap, RW, 'cv-r1'));
    p.push(ropeAt(cx + ux * gap, cy + uy * gap, cx + ux * 1000, cy + uy * 1000, RW, 'cv-r2'));
    // the cut strands: four thick oxblood strands springing out of each cut end, curling away (ink edge first)
    const r = rng(23), strands = [], nx = -uy, ny = ux;
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      // from the cut end of each part, the four strands spring towards the gap and splay up and down out of the rope's line
      const off = (i - 1.5) * 20, ex0 = cx + side * ux * gap, ey0 = cy + side * uy * gap, dx = -side * ux, dy = -side * uy;
      const sx = ex0 + nx * off * 0.8, sy = ey0 + ny * off * 0.8, L = 74 + r() * 26, th = Math.atan2(ny, nx) * (i < 2 ? -1 : 1) * 0 + Math.atan2((i < 2 ? -1 : 1) * ny, (i < 2 ? -1 : 1) * nx) + (i < 2 ? -1 : 1) * side * ((i === 0 || i === 3) ? 0.15 : 0.75);
      const curl = side * (i < 2 ? 0.45 : -0.45), qx = sx + Math.cos(th) * L, qy = sy + Math.sin(th) * L;
      const mx = sx + Math.cos(th + curl) * L * 0.6, my = sy + Math.sin(th + curl) * L * 0.6;
      const d = 'M' + f1(sx) + ' ' + f1(sy) + ' Q ' + f1(mx) + ' ' + f1(my) + ' ' + f1(qx) + ' ' + f1(qy);
      strands.push('<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="30" stroke-linecap="round"/>');
      strands.push('<path d="' + d + '" fill="none" stroke="' + OX + '" stroke-width="21" stroke-linecap="round"/>');
      strands.push('<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="2.2" stroke-dasharray="6 8" stroke-linecap="round"/>');
    }
    p.push(strands.join(''));
    // the knife: a broad sheath knife, one edge with a belly, a straight spine, a riveted wooden grip; its edge in the cut,
    // the grip up and to the left, the point past the rope over the sea (local x along the knife, y towards the edge)
    const K = 42, kx = cx - 96 * Math.cos(K * Math.PI / 180) + 4, ky = cy - 96 * Math.sin(K * Math.PI / 180) - 44;
    const grip = '<path d="M-330 -40 C -350 -40, -356 -10, -352 8 C -350 34, -342 52, -318 52 L -26 50 L -26 -50 Z" fill="url(#cv-wood)" stroke="' + INK + '" stroke-width="9" stroke-linejoin="round"/>' +
      [-280, -180, -80].map(x => '<circle cx="' + x + '" cy="2" r="11" fill="' + BONE + '" stroke="' + INK + '" stroke-width="5"/>').join('');
    const bolster = '<path d="M-30 -60 L 6 -60 L 6 66 L -30 66 Z" fill="' + BONE + '" stroke="' + INK + '" stroke-width="8"/><path d="M-20 -50 v108 M-8 -50 v108" stroke="' + INK + '" stroke-width="2.4"/>';
    const blade = '<path d="M4 -52 L 352 -52 C 392 -44, 424 -18, 448 14 C 360 70, 200 78, 4 64 Z" fill="' + BONE + '" stroke="' + INK + '" stroke-width="9" stroke-linejoin="round"/>' +
      // the bevel and the engraver's shading under the spine: long lines along the blade, never across it
      '<path d="M14 28 C 160 36, 320 30, 430 8" fill="none" stroke="' + INK + '" stroke-width="3.5"/>' +
      [-40, -32, -24, -16].map((y, i) => '<path d="M' + (30 + i * 20) + ' ' + y + ' L ' + (330 - i * 30) + ' ' + y + '" stroke="' + INK + '" stroke-width="' + (2.6 - i * 0.5) + '" stroke-linecap="round"/>').join('');
    p.push('<defs><pattern id="cv-wood" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(-4)"><rect width="16" height="16" fill="' + INK + '"/><rect y="10" width="16" height="3.2" fill="' + BONE + '"/></pattern></defs>');
    p.push('<g transform="translate(' + f1(kx) + ' ' + f1(ky) + ') rotate(' + K + ')">' + grip + bolster + blade + '</g>');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><defs>' + PATTERNS + '</defs>' + p.join('') + '</svg>';
  }

  const api = { INK, BONE, SLATE, OX, BRASS, sprite, icon, sea, cover, endArt, SYM };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MutinyArt = api;
})(this);
