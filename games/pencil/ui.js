/* Pass the Pencil: the phone and the big screen. A sketchbook passed round a café table: cream cartridge paper, graphite and
   blue ballpoint, one red pencil (games/pencil/art.js). Design: docs/games/pencil.md.
   Phone (D11 zones): the top strip (the book's pages; Rules) · the status line · the table (the slip you were handed taped
     above your page: a text field, the square drawing pad, or the drawing to guess; in the reveal the open book) · my private
     zone (idea chips, the drawing tools) · the button row ([💬] [Send ◔] or [Done ◔] [↶ Undo]; in the reveal [Next ◔] [⭐ Star]
     for the presenter, [⭐ Star] [wait slot ◔] for everyone else).
   Big screen: a spectator. During play the table from above, every sketchbook in front of whoever holds it, closing with a ✓;
     on the pass they all slide one seat on. In the reveal the open book as a two-page spread, drawings replaying stroke by
     stroke, the dare stamp slamming on. It never shows a prompt, a drawing or a dare before the reveal.
   Drawings live in view.blobs (the server sends each one once); pages point at them with ink: id.
   Every string is in strings.js (D13). The shell routes data-act="pn-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const T = () => window.Pencil;
  const ART = () => window.PencilArt;
  const t = I18N.scope('pencil');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const COL = ['#F3ECDA', '#45464A', '#2C4FA0', '#C2412F', '#3E7D4F', '#E0AE2E', '#DE7A2C', '#7A5236'];  // 0 is the eraser: paper
  const GRID = 512, REPLAY = 2500, STAMP_AT = 2700, GUESS_REPLAY = 1100;
  const pn = { guide: false, endAsk: 0, seen: 0, ctx: null, v: null, rerender: null, sent: {}, album: null, raf: 0,
    pad: { key: '', strokes: [], cur: null, col: 1, brush: 1, lastDraft: 0, draftT: 0, sentDraft: '', fadeAt: {} },
    txt: { key: '', val: '', dice: '', lastDraft: 0, draftT: 0, sentDraft: '' }, lastT: 0 };
  const since = (v, ago) => (ago || 0) + (Date.now() - (v.receivedAt || Date.now()));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const meOf = v => v.players.find(p => p.name === v.me);
  const who = (v, n, tv) => (n === v.me && !tv ? t('you') : esc(n));
  const av = (n, s) => K().av(n, s);
  const icon = (k, cls) => (ART() ? ART().icon(k, cls) : '');
  function sprite() { if (typeof document === 'undefined' || document.getElementById('pn-sprite') || !ART()) return; const d = document.createElement('div'); d.innerHTML = ART().sprite(); document.body.appendChild(d.firstChild); }
  const ink = () => T().ink;
  const blob = (v, id) => (v && v.blobs && id ? v.blobs[id] : null);
  const working = v => v.phase === 'play' && (v.stage === 'write' || v.stage === 'draw' || v.stage === 'guess');
  const taskKey = v => v.game + ':' + v.k;
  const isSent = v => !!(v.task && (v.task.done || pn.sent[taskKey(v)]));
  const andList = l => (l.length < 2 ? l.join('') : t('and', { a: l.slice(0, -1).join(', '), b: l[l.length - 1] }));

  /* ---------- the ink on a canvas: painted after each render; a replay draws the strokes in order over REPLAY ms ---------- */
  function strokesOf(d) { try { return ink().decode(d || []); } catch (e) { return []; } }
  function paint(cv, strokes, prog, alphaOf) {
    const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, W = Math.max(1, Math.round(r.width * dpr));
    if (cv.width !== W || cv.height !== W) { cv.width = W; cv.height = W; }
    const g = cv.getContext('2d'), sc = W / GRID, BR = (T() && T().ink.BRUSH) || [4, 9, 18, 40];
    g.clearRect(0, 0, W, W); g.lineCap = 'round'; g.lineJoin = 'round';
    let left = prog == null || prog >= 1 ? Infinity : Math.floor(strokes.reduce((a, s) => a + s.pts.length, 0) * prog);
    for (let i = 0; i < strokes.length && left > 0; i++) {
      const s = strokes[i], pts = s.pts.slice(0, Math.min(s.pts.length, left)); left -= s.pts.length;
      const a = alphaOf ? alphaOf(s, i) : 1; if (a <= 0) continue;
      g.globalAlpha = a; g.strokeStyle = g.fillStyle = COL[s.c] || COL[1]; g.lineWidth = BR[s.w] * sc;
      if (s.c === 0) g.globalCompositeOperation = 'destination-out'; else g.globalCompositeOperation = 'source-over';
      if (pts.length === 1) { g.beginPath(); g.arc(pts[0][0] * sc, pts[0][1] * sc, BR[s.w] * sc / 2, 0, Math.PI * 2); g.fill(); continue; }
      g.beginPath(); g.moveTo(pts[0][0] * sc, pts[0][1] * sc);
      for (let k = 1; k < pts.length; k++) { const p = pts[k - 1], q = pts[k]; g.quadraticCurveTo(p[0] * sc, p[1] * sc, (p[0] + q[0]) / 2 * sc, (p[1] + q[1]) / 2 * sc); }
      const z = pts[pts.length - 1]; g.lineTo(z[0] * sc, z[1] * sc); g.stroke();
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  // <canvas> for a drawing in a blob; data-rp: when its replay started (epoch ms), data-rl: how long the replay takes
  const inkCv = (id, cls, rpAt, rl) => '<canvas class="pn-ink' + (cls ? ' ' + cls : '') + '" data-ink="' + esc(id) + '" data-key="ink-' + esc(id) + (rpAt ? '-r' : '') + '" data-keep="ink-' + esc(id) + '-' + Math.round(rpAt || 0) + '"' + (rpAt ? ' data-rp="' + Math.round(rpAt) + '" data-rl="' + (rl || REPLAY) + '"' : '') + ' data-own></canvas>';
  function paintAll() {
    if (typeof document === 'undefined') return;
    const v = pn.v; let more = false;
    document.querySelectorAll('canvas.pn-ink').forEach(cv => {
      const d = blob(v, cv.dataset.ink) || blob(pn.lastBlobs, cv.dataset.ink); if (!d) return;
      const rp = +cv.dataset.rp || 0, rl = +cv.dataset.rl || REPLAY, prog = rp ? Math.min(1, (Date.now() - rp) / rl) : 1;
      const r = cv.getBoundingClientRect(), sig = cv.dataset.ink + ':' + Math.round(r.width) + ':' + cv.width + ':' + (prog < 1 ? prog.toFixed(3) : 'done') + ':' + d.length;
      if (cv._sig === sig || !r.width) { if (prog < 1) more = true; return; }
      cv._sig = sig; paint(cv, strokesOf(d), prog); if (prog < 1) more = true;
    });
    const pad = document.querySelector('canvas.pn-padc');
    if (pad && pad.getBoundingClientRect().width && pad._w !== Math.round(pad.getBoundingClientRect().width)) redrawPad();
    if (pn.v && pn.v.task && pn.v.task.dare === 'blind' && Object.keys(pn.pad.fadeAt).length) { redrawPad(); more = true; }
    cancelAnimationFrame(pn.raf); if (more) pn.raf = requestAnimationFrame(paintAll);
  }
  const later = f => { if (typeof window !== 'undefined') setTimeout(() => { f(); }, 0); };

  /* ---------- the drawing pad (my page while I draw) ---------- */
  const P = pn.pad;
  function padFor(v) {
    const key = taskKey(v);
    if (P.key === key) return;
    P.key = key; P.cur = null; P.fadeAt = {}; P.sentDraft = ''; P.lastDraft = 0; clearTimeout(P.draftT);
    const dr = v.task && v.task.draft && v.task.draft.ink ? blob(v, v.task.draft.ink) : null;   // after a reload: my draft
    P.strokes = dr ? strokesOf(dr) : [];
    const dare = v.task && v.task.dare;
    P.col = 1; P.brush = dare === 'fat' ? 3 : 1;
  }
  const inkCount = () => P.strokes.filter(s => s.c !== 0).length;
  const hasInk = () => P.strokes.some(s => s.c !== 0);
  function redrawPad() {
    const cv = typeof document !== 'undefined' && document.querySelector('canvas.pn-padc'); if (!cv) return;
    cv._w = Math.round(cv.getBoundingClientRect().width);
    const now = Date.now(), blind = pn.v && pn.v.task && pn.v.task.dare === 'blind';
    const list = P.cur ? P.strokes.concat([P.cur]) : P.strokes;
    paint(cv, list, null, blind ? (s, i) => { const at = P.fadeAt[i]; if (at == null) return 1; const a = 1 - (now - at) / 650; if (a <= 0) delete P.fadeAt[i]; return Math.max(0, a); } : null);
  }
  // what the dare allows right now ('' = fine, else the reason as a string key)
  function refuse(dare, eraser) {
    if (dare === 'oneline' && (hasInk() || eraser)) return 'dare.oneline';
    if (dare === 'five' && P.strokes.length >= 5) return 'dare.five';
    return '';
  }
  function toGrid(cv, e) {
    const r = cv.getBoundingClientRect(), dare = pn.v && pn.v.task && pn.v.task.dare;
    let x = (e.clientX - r.left) / r.width * GRID, y = (e.clientY - r.top) / r.height * GRID;
    const TINY = (T() && T().ink.TINY) || [171, 341];
    if (dare === 'tiny') { x = Math.max(TINY[0], Math.min(TINY[1], x)); y = Math.max(TINY[0], Math.min(TINY[1], y)); }
    return [Math.max(0, Math.min(GRID - 1, Math.round(x))), Math.max(0, Math.min(GRID - 1, Math.round(y)))];
  }
  // fewer points before sending: drop points closer than 2 units, then Douglas–Peucker at 1 unit
  function simplify(pts) {
    const a = [pts[0]];
    for (let i = 1; i < pts.length; i++) { const p = a[a.length - 1], q = pts[i]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) >= 2 || i === pts.length - 1) a.push(q); }
    if (a.length < 3) return a;
    const keep = new Uint8Array(a.length); keep[0] = keep[a.length - 1] = 1;
    (function rdp(i, j) { let md = 0, mi = -1; const [x1, y1] = a[i], [x2, y2] = a[j], L = Math.hypot(x2 - x1, y2 - y1) || 1;
      for (let k = i + 1; k < j; k++) { const d = Math.abs((y2 - y1) * a[k][0] - (x2 - x1) * a[k][1] + x2 * y1 - y2 * x1) / L; if (d > md) { md = d; mi = k; } }
      if (md > 1 && mi > 0) { keep[mi] = 1; rdp(i, mi); rdp(mi, j); } })(0, a.length - 1);
    return a.filter((_, i) => keep[i]);
  }
  const encoded = () => ink().encode(P.strokes);
  function sendDraft(force) {
    const ctx = pn.ctx, v = pn.v; if (!ctx || !v || !v.task || v.task.kind !== 'draw' || isSent(v)) return;
    const d = encoded(), sig = JSON.stringify(d); if (!force && sig === P.sentDraft) return;
    P.sentDraft = sig; P.lastDraft = Date.now(); ctx.send({ type: 'draft', d });
  }
  function queueDraft() { clearTimeout(P.draftT); const wait = Math.max(0, P.lastDraft + 3000 - Date.now()); P.draftT = setTimeout(() => sendDraft(), wait); }
  const nopeEl = el => { if (!el) return; el.classList.remove('pn-no'); void el.offsetWidth; el.classList.add('pn-no'); K().sfx('nope', 0.3); };
  // pointer drawing: one finger at a time (a resting palm is ignored); coalesced events for smooth lines
  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', e => {
      const cv = e.target.closest && e.target.closest('canvas.pn-padc'); if (!cv) return;
      const v = pn.v; if (!v || !v.task || v.task.kind !== 'draw' || isSent(v) || v.beat) return;
      e.preventDefault();
      if (P.cur) return;
      const dare = v.task.dare, er = P.col === 0, why = refuse(dare, er);
      if (why) { nopeEl(document.querySelector('.pn-stamp')); return; }
      try { cv.setPointerCapture(e.pointerId); } catch (x) { /* */ }
      P.cur = { c: dare === 'mono' && !er ? 1 : P.col, w: dare === 'fat' ? 3 : P.brush, pts: [toGrid(cv, e)], id: e.pointerId };
      redrawPad();
    }, { passive: false });
    document.addEventListener('pointermove', e => {
      if (!P.cur || e.pointerId !== P.cur.id) return;
      const cv = document.querySelector('canvas.pn-padc'); if (!cv) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      (evs.length ? evs : [e]).forEach(x => { const q = toGrid(cv, x), p = P.cur.pts[P.cur.pts.length - 1]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) >= 1) P.cur.pts.push(q); });
      redrawPad();
    });
    const up = e => {
      if (!P.cur || e.pointerId !== P.cur.id) return;
      const s = P.cur; P.cur = null; s.pts = simplify(s.pts); delete s.id;
      P.strokes.push(s);
      const lim = T().ink;
      if (ink().size(encoded()) > lim.MAX_CHARS || P.strokes.length > lim.MAX_STROKES) { P.strokes.pop(); K().toast(t('ink.full')); }
      else if (pn.v && pn.v.task && pn.v.task.dare === 'blind') P.fadeAt[P.strokes.length - 1] = Date.now();
      redrawPad(); queueDraft(); paintAll();
      if (pn.ctx) pn.ctx.render();
    };
    document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    // a long press on Undo clears the page (a slip of the finger needs many undos, a fresh start needs one press)
    let lp = 0;
    document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-act=pn-undo]'); if (!b) return; clearTimeout(lp);
      lp = setTimeout(() => { if (!P.strokes.length) return; P.strokes = []; P.fadeAt = {}; pn.lpDone = Date.now(); K().sfx('rattle', 0.4); redrawPad(); queueDraft(); if (pn.ctx) pn.ctx.render(); }, 700); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => document.addEventListener(k, () => clearTimeout(lp)));
    // the text box: the draft, a live counter, Enter sends
    document.addEventListener('input', e => {
      if (!e.target || e.target.id !== 'pn-txt') return;
      const mx = (pn.v && pn.v.maxLen) || 60;
      if (Array.from(e.target.value).length > mx) e.target.value = Array.from(e.target.value).slice(0, mx).join('');
      pn.txt.val = e.target.value; if (pn.txt.dice && pn.txt.val !== pn.txt.dice) pn.txt.dice = '';
      const n = Array.from(pn.txt.val).length, c = document.getElementById('pn-count');
      if (c) { c.textContent = n + '/' + mx; c.classList.toggle('pn-near', n > mx - 10); }
      queueText();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'pn-txt') { e.preventDefault(); const b = document.querySelector('[data-act=pn-send]'); if (b) b.click(); } });
    window.addEventListener('resize', () => later(paintAll));
  }
  function sendText(force) {
    const ctx = pn.ctx, v = pn.v; if (!ctx || !v || !v.task || v.task.kind === 'draw' || isSent(v)) return;
    const txt = pn.txt.val; if (!force && txt === pn.txt.sentDraft) return;
    pn.txt.sentDraft = txt; pn.txt.lastDraft = Date.now(); ctx.send({ type: 'draft', text: txt });
  }
  function queueText() { clearTimeout(pn.txt.draftT); pn.txt.draftT = setTimeout(() => sendText(), Math.max(400, pn.txt.lastDraft + 2000 - Date.now())); }
  // just before zero the latest draft goes in (the engine uses it at zero: "pencils down")
  function armLast(v) {
    clearTimeout(pn.lastT);
    if (!working(v) || v.beat || isSent(v) || v.ms == null) return;
    pn.lastT = setTimeout(() => { if (v.task.kind === 'draw') sendDraft(); else sendText(); }, Math.max(0, (v.receivedAt || Date.now()) + v.ms - Date.now() - 1800));
  }

  /* ---------- the status line ---------- */
  function status(v, tv) {
    if (v.stage === 'reveal' && v.reveal) { const r = v.reveal;
      return { a: r.owner === v.me && !tv ? t('rv.bookMe') : t('rv.book', { name: r.owner }) }; }
    if (!working(v)) return { a: '' };
    const page = t('page', { k: v.k + 1, L: v.L });
    if (v.beat) return { a: t('sent'), b: page };
    if (tv || !v.task) return { a: t('tv.do.' + v.stage), b: page };
    if (isSent(v)) return { a: t('sent'), b: page };
    return { a: t('do.' + v.stage), b: page, cls: 'pn-me' };
  }
  const stLine = (s, cls) => '<div class="pn-st' + (s.cls ? ' ' + s.cls : '') + (cls ? ' ' + cls : '') + '"><b data-fit>' + s.a + '</b>' + (s.b ? '<small>' + s.b + '</small>' : '') + '</div>';

  /* ---------- pieces of paper ---------- */
  // the dare stamp: on my slip while I draw (with the five counter), on the drawing at the reveal (slams on after the replay)
  function stampHTML(dare, o) {
    o = o || {};
    if (!dare) return '';
    const cnt = dare === 'five' && o.count != null ? '<em class="pn-cnt">' + t('dare.count', { n: o.count, of: 5 }) + '</em>' : '';
    return '<span class="pn-stamp' + (o.cls ? ' ' + o.cls : '') + '"' + (o.at != null ? ' style="' + dl(o.at) + '"' : '') + '>' + icon(dare, 'pn-sti') +
      '<b>' + (o.big ? t('stamp.' + dare) : t('dare')) + '</b>' + (o.big ? '' : '<small>' + t('dare.' + dare) + '</small>') + cnt + '</span>';
  }
  // the slip I was handed, taped above my page
  function slipHTML(v) {
    const task = v.task, dare = task.dare, prev = task.prev;
    if (!prev || prev.kind !== 'text') return '';
    return '<div class="pn-slip' + (dare ? ' pn-dared' : '') + (dare === 'upside' ? ' pn-flip' : '') + '" data-key="slip' + taskKey(v) + '" style="' + dl(-since(v, v.stageAgo)) + '"><i class="pn-tape"></i>' +
      '<small>' + t('draw.from') + '</small><b data-fit>' + esc(prev.text) + '</b>' + stampHTML(dare, { count: inkCountFor(dare) }) + '</div>';
  }
  const inkCountFor = dare => (dare === 'five' ? P.strokes.length : null);
  const faces = (v, tv) => '<div class="pn-faces' + (tv ? ' pn-big' : '') + '">' + v.players.filter(p => !p.gone).map(p => '<span class="pn-face' + (p.done || v.beat ? ' pn-ok' : '') + (p.name === v.me && !tv ? ' pn-me' : '') + '">' + av(p.name, tv ? 'md' : 'sm') + (p.done || v.beat ? '<i class="pn-tick">' + icon('check') + '</i>' : '') + '</span>').join('') + '</div>';

  /* ---------- the table while we play ---------- */
  function textBox(v, ph) {
    const key = taskKey(v);
    if (pn.txt.key !== key) { pn.txt.key = key; const dr = v.task.draft && v.task.draft.text; pn.txt.val = dr || ''; pn.txt.dice = ''; pn.txt.sentDraft = dr || ''; pn.txt.lastDraft = 0; }
    const n = Array.from(pn.txt.val).length, mx = v.maxLen || 60;
    later(() => { const ta = document.getElementById('pn-txt'); if (ta && document.activeElement !== ta && ta.value !== pn.txt.val) ta.value = pn.txt.val; });
    return '<div class="pn-in"><textarea id="pn-txt" data-key="pn-txt-' + key + '" maxlength="' + mx + '" rows="2" enterkeyhint="send" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="' + esc(ph) + '">' + esc(pn.txt.val) + '</textarea>' +
      '<span class="pn-count' + (n > mx - 10 ? ' pn-near' : '') + '" id="pn-count">' + n + '/' + mx + '</span></div>';
  }
  function playTable(v) {
    const task = v.task, el = since(v, v.stageAgo);
    if (!task) return '<div class="pn-mid"><div class="pn-sheet pn-watch">' + (ART() ? ART().fairy('send', 'pn-wfairy') : '') + '</div>' + faces(v) + '</div>';
    if (isSent(v)) {
      const s = task.sent; later(paintAll);
      const body = s && s.ink ? inkCv(s.ink, 'pn-sentink') : '<p class="pn-sentt">' + esc(s ? s.text : (task.kind === 'draw' ? '' : pn.txt.val)) + '</p>';
      return '<div class="pn-mid"><div class="pn-sheet pn-sentp" data-key="sent' + taskKey(v) + '">' + body + '<span class="pn-sentmk">' + icon('check') + t('sent') + '</span></div>' + faces(v) + '</div>';
    }
    if (task.kind === 'write') {
      const me = meOf(v);
      return '<div class="pn-mid"><div class="pn-sheet pn-write" style="--pn-own:' + K().colorOf(v.me) + '"><i class="pn-spiral"></i><small class="pn-p1">' + t('write.mine') + '</small>' + textBox(v, t('write.hint')) + '</div></div>' +
        '<div class="pn-mine"><small>' + t('write.ideas') + '</small><div class="pn-ideas">' + (task.ideas || []).map((x, i) => '<button class="pn-idea' + (pn.txt.val === x ? ' pn-on' : '') + '" data-act="pn-idea" data-i="' + i + '"><span data-fit>' + esc(x) + '</span></button>').join('') + '</div></div>' + (me ? '' : '');
    }
    if (task.kind === 'draw') {
      padFor(v);
      const dare = task.dare, TINY = (T() && T().ink.TINY) || [171, 341], tb = (TINY[0] / GRID * 100).toFixed(1), tw = ((TINY[1] - TINY[0]) / GRID * 100).toFixed(1);
      later(() => { redrawPad(); paintAll(); });
      return '<div class="pn-mid">' + slipHTML(v) + '<div class="pn-pad"><div class="pn-sq' + (dare ? ' pn-d-' + dare : '') + '" data-key="padsq' + P.key + '">' +
        '<canvas class="pn-padc" data-key="pad' + P.key + '" data-keep="pad' + P.key + '" data-own></canvas>' +
        (dare === 'tiny' ? '<i class="pn-tiny" style="left:' + tb + '%;top:' + tb + '%;width:' + tw + '%;height:' + tw + '%"></i>' : '') +
        (!P.strokes.length ? '<span class="pn-padhint">' + t('draw.hint') + '</span>' : '') + '</div></div></div>' + toolsHTML(v);
    }
    // guess: the drawing I was handed (it draws itself in as the book arrives), my guess under it
    const pv = task.prev, rp = el < GUESS_REPLAY + 400 ? (v.receivedAt || Date.now()) - el : 0;
    later(paintAll);
    return '<div class="pn-mid pn-gmid"><div class="pn-pad pn-gpad"><div class="pn-sq pn-gsq">' + (pv && pv.ink ? inkCv(pv.ink, 'pn-gink', rp, GUESS_REPLAY) : '') + '</div></div>' +
      '<div class="pn-sheet pn-guess">' + textBox(v, t('guess.hint')) + '</div></div>';
  }
  // the drawing tools: seven colours and the eraser, the brush as one button that cycles; a dare greys out what it forbids
  function toolsHTML(v) {
    const dare = v.task.dare, mono = dare === 'mono', fat = dare === 'fat', one = dare === 'oneline';
    const sw = [1, 2, 3, 4, 5, 6, 7].map(c => { const off = mono && c !== 1, on = (mono ? c === 1 && P.col !== 0 : P.col === c);
      return '<button class="pn-sw' + (on ? ' pn-on' : '') + '" data-act="pn-col" data-c="' + c + '" style="--c:' + COL[c] + '"' + (off ? ' disabled' : '') + ' aria-label="' + esc(t('col.' + c)) + '"></button>'; }).join('');
    const BR = [6, 10, 16, 24], b = fat ? 3 : P.brush;
    return '<div class="pn-tools">' + sw + '<button class="pn-er' + (P.col === 0 ? ' pn-on' : '') + '" data-act="pn-col" data-c="0"' + (one ? ' disabled' : '') + ' aria-label="' + esc(t('tool.eraser')) + '">' + icon('eraser') + '</button>' +
      '<button class="pn-br" data-act="pn-brush"' + (fat ? ' disabled' : '') + ' aria-label="' + esc(t('tool.brush.' + b)) + '"><i style="width:' + BR[b] + 'px;height:' + BR[b] + 'px"></i></button></div>';
  }

  /* ---------- the reveal: the open book ---------- */
  const byLine = (pg, v, tv) => pg.auto ? t('rv.fairy', { name: pg.by === v.me && !tv ? t('you.lc') : pg.by }) : t(pg.k === 0 ? 'rv.wrote' : pg.kind === 'draw' ? 'rv.drew' : 'rv.guessed', { name: pg.by === v.me && !tv ? t('you') : pg.by });
  function pageHTML(v, pg, o) {
    o = o || {};
    if (!pg) return '<div class="pn-page pn-empty"></div>';
    const marks = (pg.auto ? '<span class="pn-mark pn-auto">' + (ART() ? ART().fairy('shrug', 'pn-mfairy') : '') + '</span>' : pg.clock ? '<span class="pn-mark">' + t('clock.sent') + '</span>' : '');
    let body;
    if (pg.kind === 'draw') {
      const rp = o.replay ? o.replay : 0;
      body = '<div class="pn-art">' + inkCv(pg.ink, '', rp, o.rl) + (pg.dare ? stampHTML(pg.dare, { big: true, cls: 'pn-on-art', at: rp ? STAMP_AT - (Date.now() - rp) : -2000 }) : '') + '</div>';
    } else body = '<div class="pn-txtp"><p>' + esc(pg.text) + '</p></div>';
    const st = o.stars != null ? '<span class="pn-pst' + (o.stars ? '' : ' pn-zero') + '">' + icon(o.stars ? 'star' : 'staroff') + '<b>' + o.stars + '</b></span>' : '';
    return '<div class="pn-page pn-k-' + pg.kind + (o.cls ? ' ' + o.cls : '') + '" data-key="pg' + (o.key || '') + pg.k + '">' + body +
      '<div class="pn-by">' + av(pg.by, o.tv ? 'sm' : 'xs') + '<span>' + byLine(pg, v, o.tv) + '</span>' + st + '</div>' + marks + '</div>';
  }
  // a small page for the strip (tap to star it)
  function thumb(v, pg, r, tv) {
    const can = !tv && r.canStar.indexOf(pg.k) >= 0, mine = !tv && r.myStar === pg.k, cnt = r.counts ? r.counts[pg.k] : null;
    const tag = can ? 'button' : 'div';
    return '<' + tag + ' class="pn-th' + (r.page === pg.k ? ' pn-cur' : '') + (mine ? ' pn-starred' : '') + (can ? ' pn-can' : '') + '" data-key="th' + r.ci + '-' + pg.k + '"' + (can ? ' data-act="pn-star" data-k="' + pg.k + '"' : '') + '>' +
      (pg.kind === 'draw' ? inkCv(pg.ink, 'pn-thi') : '<span class="pn-tht"><b>' + (pg.k + 1) + '</b>' + icon('pencil') + '</span>') +
      (mine ? '<i class="pn-thstar">' + icon('star') + '</i>' : '') + (cnt != null && cnt ? '<i class="pn-thn">' + icon('star') + cnt + '</i>' : '') + '</' + tag + '>';
  }
  function coverHTML(v, owner, tv) {
    return '<div class="pn-cover" style="--pn-own:' + K().colorOf(owner) + '" data-key="cov' + esc(owner) + '"><i class="pn-spiral"></i>' + av(owner, tv ? 'xl' : 'lg') +
      '<b data-fit>' + (owner === v.me && !tv ? t('rv.bookMe') : t('rv.book', { name: owner })) + '</b></div>';
  }
  // the summary: the whole chain at once (first and last page marked), so the room can point at where it went wrong; tap to star
  function summaryHTML(v, r, tv) {
    const el = since(v, r.pageAgo), last = r.pages.length - 1, n = r.pages.length;
    const cell = pg => { const can = !tv && r.canStar.indexOf(pg.k) >= 0, mine = !tv && r.myStar === pg.k, cnt = r.counts ? r.counts[pg.k] : 0, tag = can ? 'button' : 'div';
      return '<' + tag + ' class="pn-cp pn-k-' + pg.kind + (pg.k === 0 || pg.k === last ? ' pn-cpend' : '') + (mine ? ' pn-starred' : '') + '"' + (can ? ' data-act="pn-star" data-k="' + pg.k + '"' : '') + ' style="' + dl(pg.k * 90 - el) + '">' +
        (pg.kind === 'draw' ? '<span class="pn-cpa">' + inkCv(pg.ink, 'pn-cpi') + '</span>' : '<p>' + esc(pg.text) + '</p>') +
        '<small>' + av(pg.by, tv ? 'sm' : 'xs') + (cnt ? '<em>' + icon('star') + cnt + '</em>' : '') + (mine ? '<i class="pn-cpmine">' + icon('star') + '</i>' : '') + '</small></' + tag + '>'; };
    const cols = tv ? n : n <= 6 ? 2 : 3;
    return '<div class="pn-sum' + (r.full ? ' pn-sumfull' : '') + (tv ? ' pn-big' : '') + '" data-key="sum' + r.ci + '" style="--pn-cols:' + cols + '"><div class="pn-chain">' + r.pages.map(cell).join('') + '</div>' +
      (r.full ? '<b class="pn-full" style="' + dl(600 - el) + '">' + t('rv.full') + '</b>' : '') + '</div>';
  }
  // the page before, so a page on the phone always has its set-up next to it (the TV has the spread)
  function setupHTML(v, pg) {
    if (!pg) return '';
    if (pg.kind === 'draw') return '<div class="pn-setup pn-k-draw" data-key="su' + pg.k + '"><span class="pn-sua">' + inkCv(pg.ink, 'pn-sui') + '</span><small>' + byLine(pg, v) + '</small></div>';
    return '<div class="pn-setup pn-k-text" data-key="su' + pg.k + '"><i class="pn-tape"></i><small>' + byLine(pg, v) + '</small><b>' + esc(pg.text) + '</b></div>';
  }
  function revealPhone(v) {
    const r = v.reveal, el = since(v, r.pageAgo), start = (v.receivedAt || Date.now()) - r.pageAgo;
    if (r.page < 0) return '<div class="pn-mid pn-rmid">' + coverHTML(v, r.owner) + '</div>';
    const strip = r.page >= v.L ? '' : '<div class="pn-strip">' + r.pages.map(pg => thumb(v, pg, r)).join('') + '</div>';
    let main;
    if (r.page >= v.L) main = summaryHTML(v, r, false);
    else { const pg = r.pages[r.page]; main = setupHTML(v, r.page ? r.pages[r.page - 1] : null) + pageHTML(v, pg, { replay: pg.kind === 'draw' && el < REPLAY + 3000 ? start : 0, key: r.ci + '-' }); }
    later(paintAll);
    return '<div class="pn-mid pn-rmid">' + strip + main + (r.page >= v.L ? '' : '') + '</div>';
  }

  /* ---------- the buttons ---------- */
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clk = (zero, more) => (v.ms != null && v.msTotal && !v.beat ? Object.assign({ end, total: v.msTotal, zero }, more || {}) : null);
    const wait = (txt, zero) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn('<div class="pk-wait-row pn-wait"><span data-fit>' + txt + '</span></div>', zero ? clk(zero) : null) + '</div></div>';
    const row = (h, zero, cls) => '<div class="pk-turn"><div class="pk-btns ' + (cls || 'cols1') + '">' + A.clockIn(h, zero ? clk(zero, { pending: true }) : null) + '</div></div>';
    if (v.stage === 'reveal' && v.reveal) {
      const r = v.reveal, cur = r.page >= 0 && r.page < v.L ? r.page : -1, can = cur >= 0 && r.canStar.indexOf(cur) >= 0, on = cur >= 0 && r.myStar === cur;
      const zero = r.page < v.L ? t('clock.page') : r.ci + 1 < r.n ? t('clock.book') : t('clock.results');
      const star = '<button class="btn ghost pn-starb' + (on ? ' pn-on' : '') + '" data-act="pn-star" data-k="' + cur + '"' + (can ? '' : ' disabled') + '>' + icon(on ? 'star' : 'staroff', 'pn-bi') + '<span data-fit>' + t(on ? 'btn.starred' : 'btn.star') + '</span></button>';
      if (r.canNext) {
        const lab = r.page < v.L ? t('btn.next') : r.ci + 1 < r.n ? t('btn.nextBook') : t('btn.results');
        return row('<button class="btn timed pn-next" data-act="pn-next"><span data-fit>' + lab + '</span></button>' + star, zero, 'pn-two');
      }
      return '<div class="pk-turn"><div class="pk-btns pn-two">' + A.clockIn('<div class="pk-wait-row pn-wait"><span data-fit>' + t('rv.presents', { name: r.presenter }) + '</span></div>', clk(zero)) + star + '</div></div>';
    }
    if (!working(v)) return '';
    if (v.beat) return wait(t('do.passing'));
    const kind = v.stage;
    if (isSent(v) || !v.task) {
      const left = v.players.filter(p => !p.gone && !p.done).map(p => p.name);
      return wait(left.length === 1 ? t('do.wait', { n: 1, name: left[0] === v.me ? t('you.lc') : left[0] }) : t('do.wait', { n: left.length }), t('clock.' + kind));
    }
    if (kind === 'draw') return row('<button class="btn timed pn-done" data-act="pn-done"' + (hasInk() ? '' : ' data-empty="1"') + '>' + icon('check', 'pn-bi') + '<span data-fit>' + t('btn.done') + '</span></button>' +
      '<button class="btn ghost pn-undo" data-act="pn-undo"' + (P.strokes.length ? '' : ' disabled') + '>' + icon('undo', 'pn-bi') + '<span data-fit>' + t('btn.undo') + '</span></button>', t('clock.draw'), 'pn-two');
    return row('<button class="btn timed pn-send" data-act="pn-send"' + (pn.txt.val.trim() ? '' : ' data-empty="1"') + '><span data-fit>' + t('btn.send') + '</span></button>', t('clock.' + kind));
  }

  /* ---------- the top strip: the book's pages (where we are), Rules ---------- */
  function topHTML(v) {
    let dots = '';
    if (working(v)) dots = Array.from({ length: v.L }, (_, k) => '<i class="' + (k < v.k ? 'pn-past' : k === v.k ? 'pn-cur' : '') + (k % 2 ? ' pn-d' : '') + '"></i>').join('');
    else if (v.stage === 'reveal' && v.reveal) dots = Array.from({ length: v.reveal.n }, (_, k) => '<i class="pn-bk' + (k < v.reveal.ci ? ' pn-past' : k === v.reveal.ci ? ' pn-cur' : '') + '"></i>').join('');
    return '<div class="pn-top"><span class="pn-dots">' + dots + '</span><button class="pk-guide-btn" data-act="pn-guide">' + t('land.rules') + '</button></div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    sprite(); pn.ctx = ctx; pn.lastBlobs = pn.v && pn.v.blobs ? pn.v : pn.lastBlobs; pn.v = v;
    if (v.phase === 'over') { later(paintAll); return '<section class="pk-ph pn-ph pn-over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn pn-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>'; }
    armLast(v);
    let body = '';
    if (working(v)) body = playTable(v);
    else if (v.stage === 'reveal' && v.reveal) body = revealPhone(v);
    const s = status(v);
    return '<section class="pk-ph pn-ph pn-st-' + v.stage + (v.task && v.task.kind === 'draw' && !isSent(v) ? ' pn-drawing' : '') + '">' + topHTML(v) + stLine(s) + body + '<div class="pk-act">' + actions(v) + '</div></section>';
  }

  /* ---------- the end: the winner, the highlights, the album ---------- */
  function endHTML(v, tv) {
    const W = v.winners || [], top = W.length ? (v.players.find(p => p.name === W[0]) || {}).score || 0 : 0, el = since(v, v.stageAgo), A = v.album || [], aw = v.awards || {};
    const title = !top ? t('end.none') : W.length > 1 ? t('end.share', { names: andList(W.map(n => who(v, n, tv))) }) : W[0] === v.me && !tv ? t('end.winMe', { n: top }) : t('end.win', { name: W[0], n: top });
    const sub = v.why === 'host' ? t('end.early') : v.why === 'empty' ? t('end.empty') : '';
    const card = (kind, x) => { if (!x) return ''; const b = A.find(bk => bk.j === x.j), pg = b && b.pages[x.k]; if (!pg) return '';
      return '<div class="pn-hl pn-k-' + pg.kind + '"><h4>' + icon('star') + t(kind === 'draw' ? 'end.bestDraw' : 'end.bestGuess') + '</h4>' + (pg.kind === 'draw' ? '<div class="pn-hlart">' + inkCv(pg.ink, '', el < REPLAY + 1200 ? (v.receivedAt || Date.now()) - el + 500 : 0) + (pg.dare ? stampHTML(pg.dare, { big: true, cls: 'pn-on-art', at: -2000 }) : '') + '</div>' : '<p data-fit>' + esc(pg.text) + '</p>') +
        '<small>' + av(pg.by, 'xs') + '<span>' + who(v, pg.by, tv) + ' · ' + t('rv.stars', { n: x.stars }) + '</span></small></div>'; };
    const fullOwners = (aw.full || []).map(j => (A.find(b => b.j === j) || {}).owner || '');
    const mine = !tv && v.me ? fullOwners.indexOf(v.me) : -1;
    if (mine > 0) fullOwners.unshift(...fullOwners.splice(mine, 1));
    const possessives = fullOwners.map((name, i) => mine >= 0 && i === 0 ? t('end.your') : t('end.whose', { name }));
    const full = possessives.length ? '<p class="pn-fulls">' + icon('upside') + '<span>' + t('end.fullCircles', { n: possessives.length, names: andList(possessives) }) + '</span></p>' : '';
    const ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.score - a.score);
    const shown = tv || pn.rankAll ? ranked : ranked.filter((p, i) => i < 3 || p.name === v.me), more = ranked.length - shown.length;
    const rank = '<ol class="pn-rank">' + shown.map((p, i) => '<li class="' + (p.place === 1 && p.score ? 'pn-first' : '') + (p.name === v.me && !tv ? ' pn-me' : '') + '" style="' + dl(300 + i * 120 - el) + '">' + av(p.name, tv ? 'md' : 'xs') + '<b>' + who(v, p.name, tv) + '</b><em>' + icon('star') + p.score + '</em></li>').join('') + (more > 0 ? '<li class="pn-more"><button data-act="pn-rank">' + t('rv.more', { n: more }) + '</button></li>' : !tv && ranked.length > 3 ? '<li class="pn-more"><button data-act="pn-rank">' + t('rv.less') + '</button></li>' : '') + '</ol>';
    // the album: every book, first page and last page; tap one to leaf through it
    const books = '<div class="pn-album">' + A.map((b, i) => { const a = b.pages[0], z = b.pages[b.pages.length - 1];
      return '<' + (tv ? 'div' : 'button') + ' class="pn-abook' + (b.full ? ' pn-afull' : '') + '" style="--pn-own:' + K().colorOf(b.owner) + ';' + dl(900 + i * 90 - el) + '"' + (tv ? '' : ' data-act="pn-book" data-i="' + i + '"') + '>' + (b.full ? '<i class="pn-afi">' + icon('upside') + '</i>' : '') +
        (b.pages[1] && b.pages[1].ink ? '<span class="pn-abi">' + inkCv(b.pages[1].ink, 'pn-abc') + '</span>' : '') + '<b>' + av(b.owner, 'xs') + '<span>' + esc(b.owner) + '</span></b><small>' + esc(a && a.text) + '</small><i>' + icon('oneline') + '</i><small>' + esc(z && z.text) + '</small></' + (tv ? 'div' : 'button') + '>'; }).join('') + '</div>';
    const head = '<div class="pn-endhead">' + (ART() ? ART().fairy(top ? 'crown' : 'shrug', 'pn-efairy') : '') + '<div><h2 data-fit>' + title + '</h2>' + (sub ? '<p class="pn-endsub">' + sub + '</p>' : '') + '</div></div>';
    const hl = '<div class="pn-hls">' + card('draw', aw.draw) + card('guess', aw.guess) + '</div>';
    const k = 'end' + v.game + (tv ? 't' : '');
    if (tv) return '<div class="pn-end pn-big" data-key="' + k + '"><div class="pn-endl">' + head + rank + full + '</div><div class="pn-endr">' + hl + '<h4>' + t('end.album') + '</h4>' + books + '</div></div>';
    return '<div class="pn-end" data-key="' + k + '">' + head + rank + hl + full + '<h4>' + t('end.album') + '</h4>' + books + '</div>';
  }
  // one book of the album, leafed through in a sheet (phone)
  function bookModal(v) {
    const b = (v.album || [])[pn.album]; if (!b) return '';
    later(paintAll);
    return '<div class="modal-bg" data-act="pn-book" data-i="-1"><div class="modal pn-modal pn-bookm"><h3>' + av(b.owner, 'sm') + ' ' + (b.owner === v.me ? t('rv.bookMe') : t('rv.book', { name: b.owner })) + '</h3><div class="pn-mscroll">' +
      b.pages.map(pg => pageHTML(v, pg, { stars: pg.stars || 0, key: 'al' + b.j + '-' })).join('') + (b.full ? '<b class="pn-full pn-still">' + t('rv.full') + '</b>' : '') +
      '</div><button class="btn ghost" data-act="pn-book" data-i="-1">' + I18N.t('close') + '</button></div></div>';
  }

  /* ---------- rules and lobby ---------- */
  function rules() {
    sprite();
    const D = (T() && T().DARES) || ['oneline', 'five', 'mono', 'fat', 'tiny', 'upside', 'blind', 'lefty'];
    return '<div class="pk-rules pn-rules"><img class="rules-cover" src="art/pencil/cover.webp?v=1" alt="" onerror="this.remove()">' +
      ['rules.1', 'rules.2'].map(k => '<p>' + t(k) + '</p>').join('') + '<p class="pn-rdare">' + t('rules.3') + '</p>' +
      '<ul class="pn-rdares">' + D.map(d => '<li>' + icon(d) + '<span>' + t('dare.' + d) + '</span></li>').join('') + '</ul>' +
      ['rules.4', 'rules.5', 'rules.6', 'rules.7'].map(k => '<p>' + t(k) + '</p>').join('') + '</div>';
  }
  function phoneModal(v) {
    if (v && v.phase === 'over' && pn.album != null) return bookModal(v);
    if (!pn.guide) return '';
    return '<div class="modal-bg" data-act="pn-guide"><div class="modal pn-modal"><div class="pn-mscroll"><h3>' + t('name') + '</h3>' + rules() +
      (v.canEnd && v.phase === 'play' ? '<button class="btn ghost pn-endbtn" data-act="pn-endgame">' + (pn.endAsk ? t('end.ask') : t('end.hostBtn')) + '</button>' : '') +
      '</div><button class="btn ghost" data-act="pn-guide">' + I18N.t('close') + '</button></div></div>';
  }
  function optsRow(attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  function lobbyOptsHTML(v, attr) {
    const E = T(), o = Object.assign({}, E ? E.DEFAULTS : { drawSec: 60, guessSec: 30, dares: 'some', length: 'full' }, v.pnOpts || {}), sec = n => t('opt.sec', { n });
    return '<div class="pk-opts">' +
      optsRow(attr, 'dares', t('opt.dares'), [['off', t('opt.dares.off')], ['some', t('opt.dares.some')], ['all', t('opt.dares.all')]], o) +
      optsRow(attr, 'drawSec', t('opt.drawSec'), [[45, sec(45)], [60, sec(60)], [90, sec(90)]], o) +
      optsRow(attr, 'guessSec', t('opt.guessSec'), [[20, sec(20)], [30, sec(30)], [45, sec(45)]], o) +
      optsRow(attr, 'length', t('opt.length'), [['short', t('opt.length.short')], ['full', t('opt.length.full')]], o) + '</div>';
  }

  /* ---------- big screen ---------- */
  // the table from above: each sketchbook in front of whoever holds it now (book j sits at seat j + k); on the pass they slide on
  function seatXY(i, n) { const a = Math.PI / 2 + (i / n) * Math.PI * 2; return { x: 50 + Math.cos(a) * 41, y: 50 + Math.sin(a) * 37 }; }
  function tvTable(v) {
    const n = v.players.length, k = working(v) ? v.k : 0;
    const seats = v.players.map((p, i) => { const q = seatXY(i, n); return '<div class="pn-tseat' + (p.gone ? ' pn-gone' : '') + '" data-key="ts-' + esc(p.name) + '" style="left:' + q.x.toFixed(1) + '%;top:' + q.y.toFixed(1) + '%">' + av(p.name, 'lg') + '<b>' + esc(p.name) + '</b></div>'; }).join('');
    const books = v.players.map((o, j) => { const i = (j + k) % n, q = seatXY(i, n), x = 50 + (q.x - 50) * 0.66, y = 50 + (q.y - 50) * 0.6, holder = v.players[i], done = holder && (holder.done || v.beat);
      return '<div class="pn-tbook' + (done ? ' pn-done' : '') + '" data-key="tb' + j + '" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%;--pn-own:' + K().colorOf(o.name) + '"><i class="pn-spiral"></i>' + (!done && !v.beat ? '<i class="pn-tpen" style="animation-delay:-' + (j * 0.37).toFixed(2) + 's">' + icon('pencil') + '</i>' : '') + (done ? '<i class="pn-tick">' + icon('check') + '</i>' : '') + '</div>'; }).join('');
    return '<div class="pn-ttable">' + '<div class="pn-tmid">' + (ART() ? ART().fairy(v.beat ? 'send' : 'shrug', 'pn-tfairy') : '') + '<b>' + t(v.beat ? 'do.passing' : 'tv.do.' + v.stage) + '</b><small>' + t('page', { k: v.k + 1, L: v.L }) + '</small></div>' + books + seats + '</div>';
  }
  function tvReveal(v) {
    const r = v.reveal, el = since(v, r.pageAgo), start = (v.receivedAt || Date.now()) - r.pageAgo;
    const head = '<div class="pn-thead">' + av(r.presenter, 'md') + '<b data-fit>' + t('rv.presents', { name: r.presenter }) + '</b><span class="pn-dots pn-big">' + Array.from({ length: v.L + 2 }, (_, k) => '<i class="' + (k - 1 < r.page ? 'pn-past' : k - 1 === r.page ? 'pn-cur' : '') + '"></i>').join('') + '</span><small>' + t('rv.of', { i: r.ci + 1, n: r.n }) + '</small></div>';
    if (r.page < 0) return head + '<div class="pn-spread pn-title">' + coverHTML(v, r.owner, true) + '</div>';
    later(paintAll);
    if (r.page >= v.L) return head + '<div class="pn-spread pn-sums">' + summaryHTML(v, r, true) + '</div>';
    const cur = r.pages[r.page], prev = r.page ? r.pages[r.page - 1] : null;
    return head + '<div class="pn-spread"><div class="pn-left">' + (prev ? pageHTML(v, prev, { tv: true, key: r.ci + 'l' }) : coverHTML(v, r.owner, true)) + '</div>' +
      '<div class="pn-right">' + pageHTML(v, cur, { tv: true, key: r.ci + 'r', replay: cur.kind === 'draw' && el < REPLAY + 3000 ? start : 0 }) + '</div></div>';
  }
  function tvHTML(v) {
    sprite(); pn.lastBlobs = pn.v && pn.v.blobs ? pn.v : pn.lastBlobs; pn.v = v;
    if (v.phase === 'over') { later(paintAll); return '<main class="pn-tv pn-over">' + endHTML(v, true) + '</main>'; }
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    let clock = null, body = '';
    if (working(v)) {
      if (v.ms != null && !v.beat && v.msTotal) clock = { end, total: v.msTotal, zero: t('tv.clock.all', { label: t('clock.' + v.stage), done: v.progress ? v.progress.done : 0, of: v.progress ? v.progress.of : 0 }), scope: 'round' };
      body = tvTable(v);
    } else if (v.stage === 'reveal' && v.reveal) {
      const r = v.reveal, zero = r.page < v.L ? t('clock.page') : r.ci + 1 < r.n ? t('clock.book') : t('clock.results');
      if (v.ms != null && v.msTotal) clock = { end, total: v.msTotal, zero: t('tv.clock.present', { name: r.presenter, label: zero }), scope: 'round', urgentAt: 1500 };
      body = tvReveal(v);
    }
    return '<main class="pn-tv pn-st-' + v.stage + '"><i class="pn-desk pn-l"></i><i class="pn-desk pn-r"></i>' + body + K().tvClock(clock) + '</main>';
  }

  /* ---------- moments: sound and juice (the ladder: a page in < a page turned < a dare stamp < full circle < the end) ---------- */
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const base = tv ? '.pn-tv' : '.pk-ph.pn-ph', at = (ms, f) => setTimeout(f, Math.max(0, ms));
    evs.forEach(e => {
      if (e.type === 'step') { if (tv) A.sfx('shuffle', 0.4); else if (v.task && !v.task.done) { A.sfx('yourturn', 0.6); buzz([50, 40, 50]); } }
      else if (e.type === 'sent') { if (tv) A.sfx(e.auto ? 'boing' : 'tick', 0.35); }
      else if (e.type === 'reveal') { if (loud) A.sfx('gong', 0.55); }
      else if (e.type === 'page') {
        if (loud) A.sfx('flip', 0.5);
        const r = v.reveal; if (!r) return;
        if (e.page >= 0 && e.page < v.L && r.pages[e.page] && r.pages[e.page].dare) at(STAMP_AT, () => { if (loud) A.sfx('thump', 0.7); const el = document.querySelector(base + ' .pn-stamp.pn-on-art'); if (el && CT && CT.slam) CT.slam(el, 1); });
        if (e.full) at(600, () => { if (loud) { A.sfx('poppers', 0.7); A.sfx('laugh', 0.5); } if (CT && CT.confetti && (tv || !quiet)) CT.confetti(tv ? 110 : 60); const el = document.querySelector(base + ' .pn-full'); if (el && CT && CT.slam) CT.slam(el, 2); });
        if (e.page === v.L && e.owner === v.me && !tv) buzz([40]);
      }
      else if (e.type === 'star') { if (tv) A.sfx('chip', 0.4); }
      else if (e.type === 'book') { if (loud) A.sfx('chips', 0.5); }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        at(400, () => { if (tv || won || !quiet) A.sfx('win', 0.7); if ((tv || won) && CT && CT.confetti) CT.confetti(tv ? 140 : 80); if (won) buzz([100, 50, 100, 50, 300]); });
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'pn-guide') { pn.guide = !pn.guide; ctx.render(); return; }
    if (a === 'pn-endgame') { if (!pn.endAsk) { pn.endAsk = 1; ctx.render(); setTimeout(() => { pn.endAsk = 0; ctx.render(); }, 4000); } else { pn.guide = false; ctx.send({ type: 'endgame' }); } return; }
    if (a === 'pn-rank') { pn.rankAll = !pn.rankAll; ctx.render(); return; }
    if (a === 'pn-book') { const i = +el.dataset.i; pn.album = i >= 0 ? i : null; K().sfx('flip', 0.4); ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'pn-star') {
      const k = +el.dataset.k, r = v.reveal; if (!r || k < 0) return;
      const off = r.myStar === k; K().sfx(off ? 'tick' : 'chip', 0.5); if (!off && ctx.buzz) ctx.buzz(20);
      ctx.send({ type: 'star', k: off ? -1 : k }); return;
    }
    if (a === 'pn-next') { K().sfx('flip', 0.4); ctx.send({ type: 'next' }); return; }
    if (v.beat || !v.task || isSent(v)) return;
    if (a === 'pn-idea') { const x = (v.task.ideas || [])[+el.dataset.i]; if (!x) return; pn.txt.val = x; pn.txt.dice = x; const ta = document.getElementById('pn-txt'); if (ta) ta.value = x; K().sfx('rattle', 0.4); queueText(); ctx.render(); return; }
    if (a === 'pn-send') {
      const ta = document.getElementById('pn-txt'), txt = ((ta && ta.value) || pn.txt.val).trim();
      if (!txt) { nopeEl(document.querySelector('.pn-in')); return; }
      pn.sent[taskKey(v)] = true; clearTimeout(pn.txt.draftT); if (ta) ta.blur();
      K().sfx('snap', 0.6); if (ctx.buzz) ctx.buzz(20);
      ctx.send(v.task.kind === 'write' ? { type: 'write', text: txt, dice: !!pn.txt.dice && txt === pn.txt.dice.trim() } : { type: 'guess', text: txt });
      ctx.render(); return;
    }
    if (a === 'pn-col') { const c = +el.dataset.c; P.col = c; K().sfx('tick', 0.25); ctx.render(); return; }
    if (a === 'pn-brush') { P.brush = (P.brush + 1) % 4; K().sfx('tick', 0.25); ctx.render(); return; }
    if (a === 'pn-undo') { if (pn.lpDone && Date.now() - pn.lpDone < 600) return; if (!P.strokes.length) return; P.strokes.pop(); P.fadeAt = {}; K().sfx('tick', 0.3); redrawPad(); queueDraft(); ctx.render(); return; }
    if (a === 'pn-done') {
      if (!hasInk()) { nopeEl(document.querySelector('.pn-sq')); return; }
      pn.sent[taskKey(v)] = true; clearTimeout(P.draftT);
      K().sfx('snap', 0.6); if (ctx.buzz) ctx.buzz(25);
      ctx.send({ type: 'draw', d: encoded() }); ctx.render();
    }
  }

  window.PencilUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { pn.rerender = rerender; const L0 = pn.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); pn.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording (REC=pencilrec): "you" play through the real screen: an idea chip, a drawing stroked onto the pad, a typed guess
    recGap: 1800,
    recGapFor: (S, m) => (m.type === 'draw' ? 5200 : m.type === 'write' || m.type === 'guess' ? 3000 : 1600),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.pn-ph ' + s), tap = s => { const e = q(s); if (e) e.click(); return !!e; };
      if (m.type === 'write') { if (!tap('[data-act=pn-idea][data-i="0"]')) return false; setTimeout(() => tap('[data-act=pn-send]'), 1400); return true; }
      if (m.type === 'guess') {
        const ta = document.getElementById('pn-txt'); if (!ta) return false; const txt = m.text; let i = 0; ta.focus();
        const iv = setInterval(() => { i += 2; ta.value = txt.slice(0, i); ta.dispatchEvent(new Event('input', { bubbles: true })); if (i >= txt.length) { clearInterval(iv); setTimeout(() => { tap('[data-act=pn-send]'); ta.blur(); }, 400); } }, 70);
        return true;
      }
      if (m.type === 'draw') {
        const cv = q('canvas.pn-padc'); if (!cv) return false;
        const r = cv.getBoundingClientRect(), S = strokesOf(m.d), ev = (type, p, id) => cv.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: id, clientX: r.left + p[0] / GRID * r.width, clientY: r.top + p[1] / GRID * r.height, pointerType: 'touch', isPrimary: true }));
        let si = 0;
        (function next() {
          if (si >= S.length) { setTimeout(() => tap('[data-act=pn-done]'), 500); return; }
          const s = S[si++], id = 10 + si; if (s.c && s.c !== P.col) { const b = q('[data-act=pn-col][data-c="' + s.c + '"]'); if (b) b.click(); }
          ev('pointerdown', s.pts[0], id); let k = 1;
          const iv = setInterval(() => { if (k >= s.pts.length) { clearInterval(iv); ev('pointerup', s.pts[s.pts.length - 1], id); setTimeout(next, 120); return; } ev('pointermove', s.pts[k++], id); }, 16);
        })();
        return true;
      }
      if (m.type === 'next') return tap('[data-act=pn-next]');
      if (m.type === 'star') return tap('[data-act=pn-star][data-k="' + m.k + '"]');
      return false;
    }
  };
})();
