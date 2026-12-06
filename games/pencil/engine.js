/* Pass the Pencil: the drawing telephone chain (our take on the genre of Telephone Pictionary, Telestrations and Gartic Phone).
   Pure state machine on the room (s.pn); no DOM. Works in the browser and in the Worker.

   The table: n players (3–10) sit in seat order; there are n sketchbooks, one per player (its owner). Every step, every
   player works on one sketchbook at once, then all books pass one seat on: you always receive from the player before you.
     step 0  write   each owner writes a prompt in their own book (or taps one of 3 ideas). Clock: writeMs.
     step 1  draw    draw the prompt you were handed. Some drawings come with a DARE (our twist, below). Clock: drawSec.
     step 2  guess   write what the drawing you were handed shows (you never see the prompt). Clock: guessSec.
     step 3  draw    draw that guess … and so on, alternating, for L steps.
   L (the chain's length) is odd, so every chain ends on a guess: L = n if n is odd, n − 1 if even (min 3); "short" caps it at 5.
   L ≤ n, so no player ever touches the same book twice.
   Everyone done → a short beat (the last ✓ shows, NAM-NGU §5b), then the books pass. At zero, an unfinished task takes the
   player's draft (the phone sends drafts as they draw or type), else the pencil fairy fills it (a bot doodle or guess, marked
   auto), so a chain never breaks.

   The twist, DARES: a drawing step may carry a dare, shown only to its drawer and revealed to the room with the drawing.
   oneline (one stroke), five (5 strokes max), mono (graphite only), fat (the fattest brush only), tiny (inside a small box),
   upside (draw it upside down: the engine turns it the right way up for the guesser), blind (the ink fades as you draw:
   the phone's job), lefty (your other hand: the honour system). The engine enforces what it can see by coercing the
   drawing (first stroke only, first 5, recolour, rebrush, clamp to the box, rotate), never by refusing it.
   opts.dares: off | some (about a third of each drawing round, never the first drawing when there are more) | all.

   The reveal: one book at a time, its owner presents (their phone has Next, the clock presses it for them). Pages: the title
   (whose book), then every step in order, then the summary (first prompt vs last guess: "Full circle!" when they match).
   Books go from the closest chain to the wildest (bad news last, NAM-NGU §5c). While a book is open everyone may give one
   ⭐ to one revealed step that is not their own (and not filled in by the fairy); bots give theirs when the book closes.
   Each star is a point. Most stars wins; ties share.

   Drawings travel as compact stroke data (the "ink" format):
     drawing = [stroke, …]   at most MAX_STROKES strokes and MAX_CHARS characters in all (≈ 6 KB as JSON).
     stroke  = one string: colour digit '0'–'7', brush digit '0'–'3', then 3 base64url characters per point.
     point   = 18 bits: x · 512 + y, both 0–511 on a square grid (0,0 top left); 3 chars → (v >> 12, v >> 6 & 63, v & 63).
     colour  0 eraser (paper), 1 graphite, 2 ballpoint blue, 3 red, 4 green, 5 yellow, 6 orange, 7 brown (hex in the UI).
     brush   0 fine, 1 medium, 2 bold, 3 fat: BRUSH = grid units of line width.
   One point is a dot. The phone simplifies its strokes before sending (drop points closer than ~2 units, then a
   Douglas–Peucker pass); anything over the caps is cut from the end, never refused.

   Browser: window.Pencil = make(window.Engine, window.PencilPrompts, window.PencilDoodles). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E, P, D) {
    if (!P && typeof require === 'function') P = require('./prompts.en.js');
    if (!D && typeof require === 'function') D = require('./doodles.js');
    const DEFAULTS = { drawSec: 60, guessSec: 30, dares: 'some', length: 'full' };
    const OPTS_OK = { drawSec: [45, 60, 90], guessSec: [20, 30, 45], dares: ['off', 'some', 'all'], length: ['short', 'full'] };
    const WRITE_SEC = { 20: 40, 30: 45, 45: 60 };   // the first prompt: a little longer than a guess
    const MAXLEN = 60;
    const GRID = 512, MAX_CHARS = 6000, MAX_STROKES = 200, NCOL = 8, BRUSH = [4, 9, 18, 40];
    const DONE_MS = 900;              // a phase finishes on screen: the last ✓ lands first (NAM-NGU §5b)
    const PASS_MS = 1200;             // the books slide to the next seat: added to the step's clock, so it costs nobody time
    const TITLE_MS = 2600, TEXT_MS = 4500, DRAW_MS = 7000, SUM_MS = 6500, MIN_PAGE_MS = 1200;
    const DARES = ['oneline', 'five', 'mono', 'fat', 'tiny', 'upside', 'blind', 'lefty'];
    const TINY = [171, 341];          // the tiny dare's box: the middle third of the page, both ways
    const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const B64I = {}; for (let i = 0; i < 64; i++) B64I[B64[i]] = i;
    const STROKE_RE = /^[0-7][0-3](?:[A-Za-z0-9_-]{3})+$/;

    const rnd = n => Math.floor(Math.random() * n);
    const pick = a => a[rnd(a.length)];
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    const isBot = (s, n) => /^bot:/.test((s.claims || {})[n] || '');
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.pnOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const chainLen = (n, length) => { let L = Math.max(3, n % 2 ? n : n - 1); if (length === 'short') L = Math.min(L, 5); return L; };
    const kindOf = k => (k === 0 ? 'write' : k % 2 ? 'draw' : 'guess');
    const stageMs = (s, k) => { const o = opts(s); return (k === 0 ? WRITE_SEC[o.guessSec] || 45 : k % 2 ? o.drawSec : o.guessSec) * 1000 + (k ? PASS_MS : 0); };
    function clean(t) {
      t = String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
      return Array.from(t).slice(0, MAXLEN).join('').trim();
    }
    // words for comparing: lower case, no accents, no little words, a plural's s dropped
    const words = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^\p{L}\p{N}]+/u)
      .filter(w => w && P.stop.indexOf(w) < 0).map(w => (w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w));
    // how close the last guess came to the first prompt: 0 (nothing alike) … 1 (the same words)
    function closeness(a, b) {
      const A = Array.from(new Set(words(a))), B = Array.from(new Set(words(b)));
      if (!A.length || !B.length) return 0;
      return A.filter(w => B.indexOf(w) >= 0).length / Math.max(A.length, B.length);
    }
    const fullCircle = (a, b) => closeness(a, b) >= 0.6;

    /* ---------- the ink codec (shared with the UI: Pencil.ink) ---------- */
    const clampG = v => Math.max(0, Math.min(GRID - 1, Math.round(+v || 0)));
    const encPt = (x, y) => { const v = clampG(x) * GRID + clampG(y); return B64[v >> 12] + B64[(v >> 6) & 63] + B64[v & 63]; };
    // [{ c, w, pts: [[x, y], …] }] → drawing
    function encode(strokes) {
      return (strokes || []).filter(st => st && st.pts && st.pts.length).map(st =>
        String(Math.max(0, Math.min(NCOL - 1, st.c | 0))) + String(Math.max(0, Math.min(BRUSH.length - 1, st.w | 0))) + st.pts.map(p => encPt(p[0], p[1])).join(''));
    }
    function decode(d) {
      return (d || []).map(str => {
        const pts = [];
        for (let i = 2; i + 3 <= str.length; i += 3) {
          const v = (B64I[str[i]] << 12) | (B64I[str[i + 1]] << 6) | B64I[str[i + 2]];
          pts.push([v >> 9, v & 511]);
        }
        return { c: +str[0], w: +str[1], pts };
      });
    }
    // what arrives from a phone: keep the well-formed strokes, cut from the end at the caps
    function cleanInk(d) {
      if (!Array.isArray(d)) return null;
      const out = []; let chars = 0;
      for (const st of d) {
        if (typeof st !== 'string' || !STROKE_RE.test(st)) continue;
        if (out.length >= MAX_STROKES || chars + st.length > MAX_CHARS) break;
        out.push(st); chars += st.length;
      }
      return out;
    }
    const inked = d => (d || []).some(st => st[0] !== '0');       // at least one stroke that is not the eraser
    const inkSize = d => (d || []).reduce((a, st) => a + st.length, 0);
    // the dare, enforced on what the engine can see
    function applyDare(d, dare) {
      if (!dare || dare === 'blind' || dare === 'lefty') return d;
      let st = decode(d);
      if (dare === 'oneline') { const first = st.find(x => x.c !== 0); st = first ? [first] : []; }
      else if (dare === 'five') st = st.slice(0, 5);
      else if (dare === 'mono') st.forEach(x => { if (x.c !== 0) x.c = 1; });
      else if (dare === 'fat') st.forEach(x => { x.w = 3; });
      else if (dare === 'tiny') st.forEach(x => { x.pts = x.pts.map(p => [Math.max(TINY[0], Math.min(TINY[1], p[0])), Math.max(TINY[0], Math.min(TINY[1], p[1]))]); });
      else if (dare === 'upside') st.forEach(x => { x.pts = x.pts.map(p => [GRID - 1 - p[0], GRID - 1 - p[1]]); });
      return encode(st);
    }

    /* ---------- the pencil fairy: bot doodles and guesses ---------- */
    function doodleKeys(text) {
      const ws = words(text), keys = [];
      ws.forEach(w => { if (keys.length >= 2) return; const d = D.DOODLES.find(x => x.words.indexOf(w) >= 0 && keys.indexOf(x.k) < 0); if (d) keys.push(d.k); });
      return keys.length ? keys : [pick(D.DOODLES).k];
    }
    // one doodle, scaled and placed, drawn with a wobbly hand
    function strokesOf(doodle, ox, oy, sc) {
      const T = (x, y) => [ox + (x - 256) * sc + (Math.random() * 8 - 4), oy + (y - 256) * sc + (Math.random() * 8 - 4)];
      const out = [];
      doodle.parts.forEach(pt => {
        const t = pt[0], c = pt[1], a = pt.slice(2), pts = [];
        const ring = (cx, cy, rx, ry, f, to, closed) => { const N = 18; for (let i = 0; i <= N; i++) { const ang = (f + (to - f) * i / N) * Math.PI / 180; pts.push(T(cx + rx * Math.cos(ang), cy + ry * Math.sin(ang))); } };
        if (t === 'o') ring(a[0], a[1], a[2], a[2], 0, 360);
        else if (t === 'e') ring(a[0], a[1], a[2], a[3], 0, 360);
        else if (t === 'a') ring(a[0], a[1], a[2], a[2], a[3], a[4]);
        else if (t === 'd') pts.push(T(a[0], a[1]));
        else { for (let i = 0; i + 1 < a.length; i += 2) pts.push(T(a[i], a[i + 1])); if (t === 'z') pts.push(pts[0].slice()); }
        out.push({ c, w: t === 'd' ? 2 : 1, pts });
      });
      return out;
    }
    function botDrawing(text, dare) {
      const keys = doodleKeys(text), sts = [];
      if (keys.length === 1) sts.push(...strokesOf(D.byKey[keys[0]], 256, 256, 0.9));
      else { sts.push(...strokesOf(D.byKey[keys[0]], 136, 256, 0.48)); sts.push(...strokesOf(D.byKey[keys[1]], 376, 256, 0.48)); }
      let d = encode(sts);
      if (dare === 'upside') d = applyDare(d, 'upside');        // an honest bot draws it upside down, so it lands the right way up
      return { d: cleanInk(d), src: keys };
    }
    const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
    // a bot "misheard" a text: one word swapped for a neighbour, or for something random
    function drift(text) {
      const raw = String(text || '').split(/(\s+)/), idx = [];
      raw.forEach((w, i) => { const k = w.toLowerCase().replace(/[^a-z]/g, ''); if (k.length >= 3 && P.stop.indexOf(k) < 0) idx.push(i); });
      if (!idx.length) return cap(pick(P.nouns));
      const hit = idx.filter(i => P.drift[raw[i].toLowerCase().replace(/[^a-z]/g, '')]);
      if (hit.length && Math.random() < 0.85) { const i = pick(hit); raw[i] = P.drift[raw[i].toLowerCase().replace(/[^a-z]/g, '')]; }
      else { const i = idx[idx.length - 1]; raw[i] = pick(P.nouns).replace(/^an? /, ''); }
      return cap(clean(raw.join('')));
    }
    function botGuess(g, j, k) {
      const sh = g.sheets[j], prev = sh.steps[k - 1];
      if (prev && prev.src && prev.src.length && Math.random() < 0.8) return cap(prev.src.map(x => D.byKey[x] ? D.byKey[x].name : x).join(' and '));
      const base = sh.steps[k - 2]; return drift(base ? base.text : pick(P.prompts));
    }
    function freshPrompt(g) {
      const free = P.prompts.map((_, i) => i).filter(i => g.used.indexOf(i) < 0);
      const i = free.length ? pick(free) : rnd(P.prompts.length); g.used.push(i); return P.prompts[i];
    }

    /* ---------- the table ---------- */
    const seatIx = (g, n) => g.order.indexOf(n);
    const whoAt = (g, j, k) => g.order[(j + k) % g.n];                      // who works on book j at step k
    const bookOf = (g, n, k) => (seatIx(g, n) - k + g.n) % g.n;       // which book n works on at step k
    const taskDone = (s, n) => { const g = s.pn; return !!g.sheets[bookOf(g, n, g.k)].steps[g.k]; };
    const allDone = s => live(s).every(p => taskDone(s, p.name));
    const stat = (s, n, k, v) => { const st = s.pn.stats[n] || (s.pn.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 3) return 'Pass the Pencil needs at least 3 players';
      if (names.length > 10) return 'Pass the Pencil is for 3–10 players';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      const o = opts(s), n = names.length, L = chainLen(n, o.length);
      const g = s.pn = { stage: 'write', k: 0, n, L, order: names.slice(), sheets: names.map(nm => ({ owner: nm, steps: [] })),
        dares: {}, drafts: {}, ideas: {}, used: [], beat: null, deadline: null, stageAt: 0, rv: null, stats: {}, winners: [], why: null, awards: null };
      names.forEach(nm => { g.ideas[nm] = [freshPrompt(g), freshPrompt(g), freshPrompt(g)]; });
      dealDares(s);
      log(s, '✏️ Pass the Pencil · ' + n + ' players · ' + L + ' pages');
      toStep(s, Date.now(), 0);
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.pn = null; return E.again(s); }

    // the dares for every drawing step, decided up front: spread so nobody gets many more than anyone else
    function dealDares(s) {
      const g = s.pn, mode = opts(s).dares, count = {}, last = {};
      g.order.forEach(n => { count[n] = 0; last[n] = null; });
      if (mode === 'off') return;
      for (let k = 1; k < g.L; k += 2) {
        if (mode === 'some' && k === 1 && g.L > 3) continue;                 // the first drawing of a chain is plain when more follow
        g.dares[k] = g.order.map(() => null);
        let books = g.order.map((_, j) => j);
        if (mode === 'some') {
          const m = Math.max(1, Math.round(g.n / 3));
          books = shuffle(books).sort((a, b) => count[whoAt(g, a, k)] - count[whoAt(g, b, k)]).slice(0, m);
        }
        books.forEach(j => {
          const who = whoAt(g, j, k), opt = DARES.filter(x => x !== last[who]);
          const dare = pick(opt); g.dares[k][j] = dare; count[who]++; last[who] = dare;
        });
      }
    }
    const dareOf = (g, j, k) => (g.dares[k] ? g.dares[k][j] : null) || null;

    function toStep(s, now, k) {
      const g = s.pn;
      g.k = k; g.stage = kindOf(k); g.beat = null; g.drafts = {}; g.stageAt = now; g.deadline = now + stageMs(s, k);
      ev(s, { type: 'step', k, stage: g.stage });
      if (k) log(s, g.stage === 'draw' ? '✏️ Page ' + (k + 1) + ': draw' : '💭 Page ' + (k + 1) + ': guess');
      s.players.forEach(p => { if (p.gone) fill(s, p.name, now, true); });
      if (allDone(s)) beat(s, now);
    }
    function beat(s, now) { const g = s.pn; g.beat = { at: now, until: now + DONE_MS }; g.deadline = g.beat.until; }
    // a finished page: into the book
    function put(s, n, step) {
      const g = s.pn, j = bookOf(g, n, g.k);
      g.sheets[j].steps[g.k] = Object.assign({ kind: g.k % 2 ? 'draw' : 'text', by: n }, step);
      delete g.drafts[n];
    }
    // the clock ran out (or the player left): their draft if any, else the pencil fairy's
    function fill(s, n, now, quiet) {
      const g = s.pn, j = bookOf(g, n, g.k), k = g.k;
      if (g.sheets[j].steps[k]) return;
      const dr = g.drafts[n];
      if (k % 2) {
        const dare = dareOf(g, j, k);
        if (dr && dr.d && inked(dr.d)) { put(s, n, { d: applyDare(dr.d, dare), dare, clock: true }); return; }
        const b = botDrawing(g.sheets[j].steps[k - 1].text, dare); put(s, n, { d: applyDare(b.d, dare), dare, src: b.src, auto: true }); stat(s, n, 'auto');
      } else {
        if (dr && dr.text) { put(s, n, { text: dr.text, clock: true }); return; }
        put(s, n, { text: k === 0 ? freshPrompt(g) : botGuess(g, j, k), auto: true }); stat(s, n, 'auto');
      }
      if (!quiet) ev(s, { type: 'sent', who: n, auto: true });
    }
    function afterStep(s, now) { const g = s.pn; if (g.k + 1 < g.L) toStep(s, now, g.k + 1); else toReveal(s, now); }

    /* ---------- the reveal ---------- */
    function toReveal(s, now) {
      const g = s.pn;
      // from the closest chain to the wildest; chains the fairy filled a lot go early
      const key = g.sheets.map((sh, j) => { const last = sh.steps[g.L - 1], autos = sh.steps.filter(x => x && x.auto).length;
        sh.close = closeness(sh.steps[0].text, last.text); sh.full = fullCircle(sh.steps[0].text, last.text);
        return { j, v: (1 - sh.close) - 0.5 * autos / g.L + Math.random() * 0.01 }; });
      g.rv = { order: key.sort((a, b) => a.v - b.v).map(x => x.j), ci: 0, page: -1, pageAt: now, stars: {}, once: {} };
      g.stage = 'reveal'; g.beat = null; g.stageAt = now; g.deadline = now + TITLE_MS;
      log(s, '📖 The books come home');
      ev(s, { type: 'reveal', n: g.rv.order.length });
      ev(s, { type: 'page', ci: 0, page: -1, owner: g.sheets[g.rv.order[0]].owner });
    }
    const pageMs = (g, page) => (page < 0 ? TITLE_MS : page >= g.L ? SUM_MS : page % 2 ? DRAW_MS : TEXT_MS);
    const curBook = g => g.sheets[g.rv.order[g.rv.ci]];
    function advance(s, now) {
      const g = s.pn, rv = g.rv;
      if (rv.page < g.L) rv.page++;
      else {
        closeBook(s);
        if (rv.ci + 1 >= rv.order.length) { finish(s, null); return; }
        rv.ci++; rv.page = -1; rv.stars = {}; rv.once = {};
      }
      rv.pageAt = now; g.deadline = now + pageMs(g, rv.page);
      ev(s, { type: 'page', ci: rv.ci, page: rv.page, owner: curBook(g).owner, full: rv.page === g.L ? !!curBook(g).full : undefined });
    }
    // the steps a voter may star in the open book: revealed, not their own, not the fairy's
    function starable(s, n, upto) {
      const g = s.pn, sh = curBook(g), out = [];
      for (let k = 0; k <= Math.min(upto, g.L - 1); k++) { const st = sh.steps[k]; if (st && st.by !== n && !st.auto) out.push(k); }
      return out;
    }
    function botStar(s, n) {
      const g = s.pn, sh = curBook(g), can = starable(s, n, g.L - 1);
      if (!can.length) return null;
      const people = can.filter(k => !isBot(s, sh.steps[k].by)), draws = (people.length ? people : can).filter(k => k % 2);
      const list = draws.length && Math.random() < 0.7 ? draws : people.length ? people : can;
      return pick(list);
    }
    function closeBook(s) {
      const g = s.pn, rv = g.rv, sh = curBook(g);
      live(s).forEach(p => { if (isBot(s, p.name) && !(p.name in rv.stars)) { const k = botStar(s, p.name); if (k != null) rv.stars[p.name] = k; } });
      sh.steps.forEach(st => { st.stars = 0; st.from = []; });
      Object.keys(rv.stars).forEach(v => { const st = sh.steps[rv.stars[v]]; if (!st || st.by === v || st.auto) return;
        st.stars++; st.from.push(v); const p = byName(s, st.by); if (p) { p.score++; p.chips = p.score; } stat(s, st.by, 'stars'); });
      const most = Math.max(0, ...sh.steps.map(st => st.stars));
      sh.top = most ? sh.steps.map((st, k) => (st.stars === most ? k : -1)).filter(k => k >= 0) : [];
      sh.closed = true;
      if (sh.full) sh.steps.forEach(st => { if (!st.auto) stat(s, st.by, 'full'); });
      log(s, sh.full ? { k: 'pencil.log.full', p: { name: sh.owner } } : '📕 ' + sh.owner + '’s book');
      ev(s, { type: 'book', ci: rv.ci, owner: sh.owner, full: !!sh.full, top: sh.top.slice() });
    }
    function finish(s, why) {
      const g = s.pn; g.stage = 'end'; g.beat = null; g.deadline = null; g.why = why || null; g.stageAt = Date.now();
      const ranked = s.players.slice().sort((a, b) => b.score - a.score);
      let place = 0, last = null;
      ranked.forEach((p, i) => { if (p.score !== last) { place = i + 1; last = p.score; } p.place = place; });
      g.winners = ranked.filter(p => p.place === 1).map(p => p.name);
      // the album's highlights: the most-starred drawing and guess, and the books that came full circle
      const best = kind => { let b = null; g.sheets.forEach((sh, j) => sh.steps.forEach((st, k) => { if (k && st && st.kind === kind && st.stars && (!b || st.stars > b.stars)) b = { j, k, by: st.by, stars: st.stars }; })); return b; };
      g.awards = { draw: best('draw'), guess: best('text'), full: g.sheets.map((sh, j) => (sh.full && sh.closed ? j : -1)).filter(j => j >= 0) };
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, '🏆 Most stars: ' + g.winners.join(', '));
      ev(s, { type: 'gameover', winners: g.winners.slice(), why: why || null });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.pn, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, 'host'); return null; }
      const T = msg.type;
      if (T === 'write' || T === 'guess' || T === 'draw' || T === 'draft') {
        if (g.stage !== 'write' && g.stage !== 'draw' && g.stage !== 'guess') return 'Not now';
        if (g.beat) return 'One moment';
        const j = bookOf(g, name, g.k);
        if (g.sheets[j].steps[g.k]) return T === 'draft' ? null : 'Already sent';
        if (T === 'draft') {
          if (g.stage === 'draw') { const d = cleanInk(msg.d); if (d) g.drafts[name] = { d }; }
          else { const t = clean(msg.text); if (t) g.drafts[name] = { text: t }; else delete g.drafts[name]; }
          return null;
        }
        if ((T === 'draw') !== (g.stage === 'draw') || (T === 'write') !== (g.stage === 'write')) return g.stage === 'draw' ? 'Time to draw' : g.stage === 'write' ? 'Time to write a prompt' : 'Time to guess';
        if (T === 'draw') {
          const d = cleanInk(msg.d); if (!d || !inked(d)) return 'Draw something first';
          const dare = dareOf(g, j, g.k), src = Array.isArray(msg.src) ? msg.src.filter(x => D.byKey[x]).slice(0, 2) : null;
          put(s, name, Object.assign({ d: applyDare(d, dare), dare }, src && src.length ? { src } : {}));
          if (dare) stat(s, name, 'dares');
        } else {
          const t = clean(msg.text); if (!t) return T === 'write' ? 'Write something first' : 'Write a guess first';
          put(s, name, Object.assign({ text: t }, T === 'write' && msg.dice && g.ideas[name] && g.ideas[name].indexOf(t) >= 0 ? { dice: true } : {}));
        }
        ev(s, { type: 'sent', who: name });
        if (allDone(s)) beat(s, now);
        return null;
      }
      if (T === 'next') {
        if (g.stage !== 'reveal') return 'Not now';
        const owner = curBook(g).owner, o = byName(s, owner), presenterHere = o && !o.gone && !isBot(s, owner);
        if (name !== owner && !(name === hostOf(s) && !presenterHere)) return 'It’s ' + owner + '’s book';
        if (now - g.rv.pageAt < MIN_PAGE_MS) return 'One moment';
        advance(s, now); return null;
      }
      if (T === 'star') {
        if (g.stage !== 'reveal') return 'Not now';
        const rv = g.rv;
        if (msg.k == null || msg.k === -1) { delete rv.stars[name]; return null; }
        const k = +msg.k, sh = curBook(g);
        if (!(k >= 0 && k < g.L) || k > rv.page) return 'Not revealed yet';
        const st = sh.steps[k];
        if (!st) return 'No such page';
        if (st.by === name) return 'Not your own page';
        if (st.auto) return 'The pencil fairy did that one';
        if (rv.stars[name] === k) delete rv.stars[name]; else rv.stars[name] = k;
        if (!rv.once[name]) { rv.once[name] = 1; ev(s, { type: 'star', who: name }); }   // the room hears a star once per voter per book
        return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const g = s.pn;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) { g.beat = null; afterStep(s, now); return true; }
      if (g.stage === 'write' || g.stage === 'draw' || g.stage === 'guess') {
        live(s).forEach(p => fill(s, p.name, now));
        log(s, '⏰ Pencils down');
        beat(s, now); return true;
      }
      if (g.stage === 'reveal') { advance(s, now); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.pn && s.pn.deadline ? [s.pn.deadline] : []);
    function needed(s) {
      const g = s.pn; if (!g || s.phase !== 'play' || g.beat) return [];
      if (g.stage === 'write' || g.stage === 'draw' || g.stage === 'guess') return live(s).map(p => p.name).filter(n => !taskDone(s, n));
      return [];   // the reveal runs on its clock; stars are a choice, not a duty
    }
    function botMove(s, name) {
      const g = s.pn, p = byName(s, name); if (!g || s.phase !== 'play' || g.beat || !p || p.gone) return null;
      if (g.stage === 'write' || g.stage === 'draw' || g.stage === 'guess') {
        if (taskDone(s, name)) return null;
        const j = bookOf(g, name, g.k), k = g.k, dr = g.drafts[name];
        // an away player's own work comes first
        if (k % 2) {
          if (dr && dr.d && inked(dr.d)) return { type: 'draw', d: dr.d };
          const b = botDrawing(g.sheets[j].steps[k - 1].text, dareOf(g, j, k)); return { type: 'draw', d: b.d, src: b.src };
        }
        if (dr && dr.text) return { type: k ? 'guess' : 'write', text: dr.text };
        if (!k) { const idea = pick(g.ideas[name] || [freshPrompt(g)]); return { type: 'write', text: idea, dice: true }; }
        return { type: 'guess', text: botGuess(g, j, k) };
      }
      if (g.stage === 'reveal') {
        if (name in g.rv.stars) return null;
        const can = starable(s, name, g.rv.page); return can.length ? { type: 'star', k: pick(can) } : null;
      }
      return null;
    }
    // a player who leaves keeps the seat; the fairy does their pages, the game goes on without waiting
    function kick(s, name) {
      const g = s.pn, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, '🚪 ' + name + ' left');
      const now = Date.now();
      if (live(s).length < 2) { finish(s, 'empty'); return null; }
      if (g.beat) return null;
      if (g.stage === 'write' || g.stage === 'draw' || g.stage === 'guess') { fill(s, name, now); if (allDone(s)) beat(s, now); }
      return null;
    }

    /* ---------- view ---------- */
    /* Drawings leave the view as blobs (view.blobs = { id: ink }, pages carry ink: id): the server sends each socket a blob
       only when it changed, so stroke data is not pushed again on every update (server/src/index.js, unchanged). */
    const pageOut = (st, k, withDare, ref) => {
      if (!st) return null;
      const o = { k, kind: st.kind, by: st.by };
      if (st.kind === 'draw') { o.ink = ref(st.d); if (withDare && st.dare) o.dare = st.dare; } else o.text = st.text;
      if (st.auto) o.auto = true; if (st.clock) o.clock = true; if (st.dice) o.dice = true;
      return o;
    };
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.pn || { sheets: [], order: [], stats: {}, winners: [], k: 0, L: 0 };
      const me = name ? byName(s, name) : null, o = opts(s), st = g.stage, over = s.phase === 'over', working = st === 'write' || st === 'draw' || st === 'guess';
      let task = null, reveal = null, album = null;
      const blobs = {}, blob = id => d => { blobs[id] = d; return id; };
      if (s.pn && me && !me.gone && working) {
        const j = bookOf(g, me.name, g.k), sh = g.sheets[j], mine = sh.steps[g.k], prev = g.k ? sh.steps[g.k - 1] : null, dr = g.drafts[me.name];
        task = { k: g.k, kind: kindOf(g.k), done: !!mine,
          prev: prev ? (prev.kind === 'draw' ? { kind: 'draw', ink: blob('prev')(prev.d) } : { kind: 'text', text: prev.text }) : null,   // never who, never the dare
          dare: g.k % 2 ? dareOf(g, j, g.k) : null,
          sent: mine ? (mine.kind === 'draw' ? { ink: blob('sent')(mine.d) } : { text: mine.text }) : null,
          draft: !mine && dr ? (dr.d ? { ink: blob('draft')(dr.d) } : { text: dr.text }) : null,
          ideas: g.k === 0 ? (g.ideas[me.name] || []).slice() : null };
      }
      if (s.pn && st === 'reveal') {
        const rv = g.rv, sh = curBook(g), owner = sh.owner, ow = byName(s, owner), here = ow && !ow.gone && !isBot(s, owner);
        const sum = rv.page >= g.L;
        reveal = { ci: rv.ci, n: rv.order.length, owner, presenter: here ? owner : hostOf(s), page: rv.page, pageAgo: now - rv.pageAt, minPageMs: MIN_PAGE_MS,
          pages: sh.steps.slice(0, Math.max(0, Math.min(rv.page + 1, g.L))).map((x, k) => pageOut(x, k, true, blob('b' + rv.order[rv.ci] + 'p' + k))),
          full: sum ? !!sh.full : null,
          counts: sum ? sh.steps.map((_, k) => Object.keys(rv.stars).filter(v => rv.stars[v] === k).length) : null,
          myStar: me && me.name in rv.stars ? rv.stars[me.name] : null, nStars: Object.keys(rv.stars).length,
          canStar: me && !me.gone ? starable(s, me.name, rv.page) : [],
          canNext: !!me && (me.name === owner ? here : me.name === hostOf(s) && !here) };
      }
      if (s.pn && over) {
        album = (g.rv ? g.rv.order : g.sheets.map((_, j) => j)).map(j => { const sh = g.sheets[j];
          return { j, owner: sh.owner, full: !!sh.full, top: sh.top || [], pages: sh.steps.map((x, k) => Object.assign(pageOut(x, k, true, blob('b' + j + 'p' + k)) || {}, x ? { stars: x.stars || 0, from: (x.from || []).slice() } : {})) }; });
      }
      const total = { write: stageMs(s, 0), draw: stageMs(s, 1), guess: stageMs(s, 2), reveal: g.rv ? pageMs(g, g.rv.page) : 0 }[st] || 0;
      return {
        gameId: 'pencil', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, score: p.score, chips: p.score, gone: !!p.gone, alive: !p.gone, place: p.place, seat: i,
          done: s.pn && working ? taskDone(s, p.name) : false })),
        stage: st || null, k: g.k || 0, L: g.L || 0, kind: s.pn && working ? kindOf(g.k) : null,
        beat: !!g.beat, beatAgo: g.beat ? now - g.beat.at : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.beat ? DONE_MS : total, stageAgo: g.stageAt ? now - g.stageAt : 0, passMs: g.k ? PASS_MS : 0,
        progress: s.pn && working ? { done: live(s).filter(p => taskDone(s, p.name)).length, of: live(s).length } : null,
        task, reveal, album, awards: over ? g.awards : null, blobs: Object.keys(blobs).length ? blobs : null,
        ink: { grid: GRID, maxChars: MAX_CHARS, maxStrokes: MAX_STROKES, brush: BRUSH, colours: NCOL, tiny: TINY },
        maxLen: MAXLEN, winners: g.winners || [], why: g.why || null,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30).map(line => name && line && line.k === 'pencil.log.full' && line.p.name === name ? { k: 'pencil.log.fullMe' } : line),
        events: s.events.slice(), winner: s.winner, notices: []
      };
    }

    const ink = { encode, decode, clean: cleanInk, size: inkSize, inked, applyDare, GRID, MAX_CHARS, MAX_STROKES, BRUSH, NCOL, TINY };
    const QUIET = ['draft'];   // drafts are stored, never broadcast (the server's quiet path)
    return { QUIET, DEFAULTS, OPTS_OK, MAXLEN, DARES, DONE_MS, PASS_MS, TITLE_MS, TEXT_MS, DRAW_MS, SUM_MS, MIN_PAGE_MS, WRITE_SEC,
      chainLen, kindOf, closeness, fullCircle, clean, ink, botDrawing, drift, doodleKeys, P, D,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Pencil = make(root.Engine, root.PencilPrompts, root.PencilDoodles);
})(this);
