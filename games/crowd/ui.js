/* Crowd Pleaser: the phone and the big screen (docs/games/crowd.md, UI). The Board-family MOULD: the board IS the table and its
   centre is the stage. Everything is drawn from the CAST in the view (cast.spaces carry x / y, cast.board.grid is the side), so a
   cast with another ring, another size or more pieces needs no new layout code. Sizes inside the board are multiples of one cell
   (--cell), so the phone's 62 px cells and the TV's 120 px cells are the same CSS.
   Phone (D11 zones, one screen at 390 × 650 with 8 players and no TV):
     top      the sundown track (a sun along a bar, "Round 6 of 12"), the Fountain's pot, Rules
     status   whose turn, or what just happened
     buskers  everyone in one row: face, name, coins; the one on turn ringed in brass; tap one to light their pitches
     square   the ring of spaces; the centre is the stage: the two dice, then the landing card (it stays until the next roll)
     row      [reactions] [Stroll] [Dash]  |  [Claim / Draw a crowd] [Walk on]  |  the wait slot
   Big screen: the square on the left as a true square with the space names, the stage in the centre, a column of buskers on the
   right (face, name, coins, their pitches as paving swatches). Every string is in strings.js (D13); the shell routes data-act="cp-…". */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const T = () => window.CrowdPleaser;
  const ART = () => window.CrowdPleaserArt;
  const t = I18N.scope('crowd');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const cp = { sel: null, selKey: '', lit: null, guide: false, endAsk: 0, seen: 0, ctx: null, landT: 0, tvRender: null, sent: null, lastCall: undefined };
  const since = v => Date.now() - ((v.receivedAt || Date.now()) - (v.stageAgo || 0));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const av = (n, s) => K().av(n, s);
  const col = n => (K().colorOf ? K().colorOf(n) : '#888');
  const who = (v, n, tv) => (n === v.me && !tv ? t('you') : esc(n));
  const E = () => T() || { HOP_MS: 330, LAND_MS: 1500 };
  const cssq = s => (window.CSS && CSS.escape ? CSS.escape(s) : String(s).replace(/"/g, '\\"'));
  const SPACES = v => (v.cast && v.cast.spaces) || [];
  const GRID = v => (v.cast && v.cast.board && v.cast.board.grid) || 6;
  const NSP = v => (v.cast && v.cast.board && v.cast.board.n) || SPACES(v).length;
  const spName = sp => t('space.' + sp.name);
  const mover = v => (v.players || []).find(p => p.turn);

  /* ---------- the run: when the busker has hopped, the landing card reads (the hops are a beat to watch) ---------- */
  const afterDecision = v => v.stage === 'land' && Math.abs((v.msTotal || 0) - E().LAND_MS) < 5;
  function landAt(v) {
    const r = v.run; if (!r || (v.stage !== 'land' && v.stage !== 'decide') || afterDecision(v)) return 0;
    return 150 + E().HOP_MS * Math.min(Math.abs(r.steps || 0), 8);
  }
  const landed = v => since(v) >= landAt(v);
  // the space the run ends on (a card can move the busker on)
  function endSpace(v, r) {
    if (!r || r.to == null) return null;
    let i = r.to; const n = NSP(v);
    (r.fx || []).forEach(f => { if (f.t === 'goto' || f.t === 'jump') i = f.to; else if (f.t === 'back') i = ((i - f.n) % n + n) % n; });
    return i;
  }

  /* ---------- the sundown track and the sky ---------- */
  const sunFrac = v => (v.phase === 'over' ? 1 : v.rounds > 1 ? Math.max(0, Math.min(1, (v.round - 1) / (v.rounds - 1))) : 0);
  function sky(v) {
    const f = sunFrac(v), a = [243, 233, 210], b = [236, 200, 150];
    return 'rgb(' + a.map((x, i) => Math.round(x + (b[i] - x) * f)).join(',') + ')';
  }
  function topStrip(v, tv) {
    const f = sunFrac(v), A = ART(), pot = (v.pots || {}).fountain;
    return '<div class="cp-top' + (tv ? ' tv' : '') + (v.lastCall ? ' last' : '') + '"><div class="cp-sun" aria-label="' + esc(t('round', { n: v.round, of: v.rounds })) + '"><span class="cp-sbar"><i class="cp-sfill" style="width:' + (f * 100).toFixed(1) + '%"></i>' +
      '<span class="cp-sunpos" style="left:' + (f * 100).toFixed(1) + '%">' + A.sun() + '</span></span><b>' + (v.lastCall ? t('sun.last') : t('round', { n: v.round, of: v.rounds })) + '</b></div>' +
      (pot != null ? '<span class="cp-potpill" data-pot>' + A.pot() + '<b>' + t('pot', { n: pot }) + '</b></span>' : '') +
      (tv ? '' : '<button class="pk-guide-btn cp-rules-btn" data-act="cp-guide">' + t('rules.btn') + '</button>') + '</div>';
  }

  /* ---------- status ---------- */
  function outcome(v, r) {
    const fx = r.fx || [], has = k => fx.find(f => f.t === k), name = r.by;
    if (r.stuck) return t('st.stuck', { name });
    if ((r.bumped || []).length) return t('st.drowned', { name, who: r.bumped[0].name });
    const sp = SPACES(v)[endSpace(v, r)] || {}, sn = sp.name ? spName(sp) : '';
    let f;
    if ((f = has('claim'))) return t('st.claimed', { name, space: spName(SPACES(v)[f.space]) });
    if ((f = has('crowd'))) return t('st.crowded', { name, space: spName(SPACES(v)[f.space]) });
    if ((f = has('tip'))) return t('st.tipped', { name, owner: f.to, n: f.v });
    if ((f = has('pot')) && f.v) return t('st.pot', { name, n: f.v });
    if ((f = has('fine'))) return t('st.fine', { name, n: f.v });
    if ((f = has('bonus'))) return t('st.bonus', { name, n: f.v });
    if ((f = has('card'))) return t('st.card', { name, card: t('card.' + f.id) });
    if (r.passed && !has('cantClaim')) return t('st.pay', { name, n: r.passed });
    if (has('cantClaim')) return t('st.cant', { name });
    void sn;
    return t('st.walked', { name });
  }
  function statusOf(v, tv) {
    const st = v.stage, r = v.run, mine = !tv && v.turn === v.me;
    if (v.phase !== 'play') return { a: t('st.over') };
    if (st === 'pace') return mine ? { a: t('st.mine'), cls: 'me' } : { a: t('st.turn', { name: v.turn }) };
    if (st === 'pick') return mine ? { a: t('st.pickMe'), cls: 'me' } : { a: t('st.pick', { name: v.turn }) };
    if ((st === 'decide' || st === 'land') && r && !landed(v)) return { a: t('st.moves', { name: r.by, mode: t('die.' + r.mode), n: r.n }) };
    if (st === 'decide') {
      const k = (v.dec || {}).kind;
      if (mine && k === 'swap' && cp.sel) return { a: t('btn.swapWith', { name: cp.sel }), cls: 'me' };
      if (mine) return { a: t(k === 'crowd' ? 'st.crowd' : k === 'swap' ? 'st.swap' : 'st.claim'), cls: 'me' };
      return { a: t('st.decide', { name: v.turn }) };
    }
    if (st === 'land' && r) return { a: outcome(v, r) };
    return { a: t('st.turn', { name: v.turn }) };
  }

  /* ---------- the buskers: one chip each ---------- */
  function chips(v, tv) {
    const ps = v.players || [], swap = !tv && v.turn === v.me && v.stage === 'decide' && v.dec && v.dec.kind === 'swap' ? v.dec.opts : null;
    const pitchSw = p => (p.pitches || []).slice(0, 12).map(i => '<i class="cp-sw cp-pv' + (SPACES(v)[i] || {}).group + ((v.own[i] || {}).crowd ? ' crowd' : '') + '" style="--k:' + col(p.name) + '"></i>').join('');
    return '<div class="cp-pp n' + ps.length + (tv ? ' tv' : '') + '">' + ps.map(p => {
      const lit = swap && swap.indexOf(p.name) >= 0, sel = (swap && cp.sel === p.name) || (!swap && cp.lit === p.name);
      return '<' + (tv ? 'div' : 'button') + ' class="cp-p' + (p.turn ? ' turn' : '') + (p.name === v.me && !tv ? ' me' : '') + (p.gone ? ' gone' : '') + (lit ? ' lit' : '') + (sel ? ' sel' : '') + '" data-pname="' + esc(p.name) + '"' +
        (tv ? '' : ' data-act="cp-chip" data-n="' + esc(p.name) + '"') + '>' +
        '<span class="cp-pav">' + av(p.name, tv ? 'md' : 'sm') + '</span><b class="cp-pn">' + who(v, p.name, tv) + '</b>' +
        '<span class="cp-pc">' + ART().coin() + '<b>' + (p.coins == null ? '' : p.coins) + '</b></span>' + (tv ? '<span class="cp-ptk">' + pitchSw(p) + '</span>' : '') + '</' + (tv ? 'div' : 'button') + '>';
    }).join('') + '</div>';
  }

  /* ---------- the square ---------- */
  // which spaces each pace can reach from where the busker on turn stands (a ring): reach[i] = [stroll?, dash?]
  function reachOf(v) {
    const m = mover(v), out = {}; if (!m || v.stage !== 'pace' || v.phase !== 'play' || !v.cast.modes || (v.cast.board || {}).type !== 'ring') return out;
    const n = NSP(v), at = m.pieces && m.pieces[0] ? m.pieces[0].at : -1; if (at < 0) return out;
    v.cast.modes.forEach((md, k) => md.faces.forEach(f => { const i = (at + f) % n; (out[i] = out[i] || [0, 0])[k] = 1; }));
    return out;
  }
  function tokensByCell(v) {
    const by = {};
    (v.players || []).forEach(p => (p.pieces || []).forEach((pc, k) => { if (pc.at >= 0 && !pc.done) (by[pc.at] = by[pc.at] || []).push({ name: p.name, k, turn: p.turn, gone: p.gone }); }));
    return by;
  }
  function cellHTML(v, sp, tok, reach, tv) {
    const A = ART(), o = (v.own || {})[sp.i], pitch = sp.kind === 'pitch', lit = cp.lit && o && o.by === cp.lit, r = reach[sp.i];
    const here = (tok || []).some(x => x.turn);
    let h = '<div class="cp-cell k-' + sp.kind + (pitch ? ' cp-pv' + sp.group : '') + (pitch ? (o ? ' owned' : ' free') : '') + (o && o.crowd ? ' crowded' : '') + (lit ? ' cp-hi' : '') + (here ? ' here' : '') +
      (r && r[0] ? ' r1' : '') + (r && r[1] ? ' r2' : '') + '" data-sp="' + sp.i + '" style="grid-column:' + (sp.x + 1) + ';grid-row:' + (sp.y + 1) + (o ? ';--k:' + col(o.by) : '') + '">';
    if (pitch) {
      if (o) h += '<span class="cp-own" data-key="own' + sp.i + (o.crowd ? 'c' : '') + '">' + (o.crowd ? A.crowd() : '') + A.cap(col(o.by)) + '</span><b class="cp-tip">' + (v.tips[sp.i] != null ? v.tips[sp.i] : sp.tip) + '</b>';
      else h += '<b class="cp-no">' + sp.price + '</b>';
      if (tv) h += '<small class="cp-nm">' + esc(spName(sp)) + '</small>';
    } else {
      h += '<span class="cp-sp">' + A.special(sp.kind) + '</span>';
      if (sp.kind === 'pot') h += '<b class="cp-no pot">' + (Object.keys(v.pots || {}).length ? v.pots[Object.keys(v.pots)[0]] : 0) + '</b>';
      if (sp.kind === 'payday') h += '<b class="cp-no pay">+' + sp.n + '</b>';
      if (tv) h += '<small class="cp-nm">' + esc(spName(sp)) + '</small>';
    }
    if (r) h += (r[0] ? '<i class="cp-r1m"></i>' : '') + (r[1] ? '<i class="cp-r2m"></i>' : '');
    if (tok && tok.length) h += '<span class="cp-tks n' + Math.min(tok.length, 9) + '">' + tok.map(x => '<i class="cp-tok' + (x.turn ? ' mv' : '') + (x.gone ? ' gone' : '') + '" data-key="tok-' + esc(x.name) + '-' + x.k + '" data-tok="' + esc(x.name) + '-' + x.k + '">' + av(x.name, '') + '</i>').join('') + '</span>';
    return h + '</div>';
  }
  /* the stage: dice row, then the landing card. The two never move (static layout, §5) */
  function diceHTML(v) {
    const ms = (v.cast && v.cast.modes) || [], rolled = v.roll != null && (v.stage === 'land' || v.stage === 'decide' || v.stage === 'pick');
    const el = since(v);
    return '<div class="cp-dice">' + ms.map((m, k) => {
      const on = rolled && v.mode === m.id, off = rolled && v.mode !== m.id, lo = Math.min.apply(null, m.faces), hi = Math.max.apply(null, m.faces);
      const face = on ? '<b class="cp-dn" data-key="dn' + v.game + ':' + v.round + ':' + v.turn + ':' + v.roll + '" style="' + dl(-Math.min(el, 700)) + '">' + v.roll + '</b>' : '<b class="cp-dr">' + t('die.range', { a: lo, b: hi }) + '</b>';
      return '<span class="cp-dw' + (on ? ' on' : '') + (off ? ' off' : '') + '"><span class="cp-die d' + k + ' ' + m.id + '">' + face + '</span><span class="cp-dl"><i class="cp-rm r' + (k + 1) + '"></i><b>' + t('die.' + m.id) + '</b></span></span>';
    }).join('') + '</div>';
  }
  function cardHTML(v, tv) {
    const r = v.run, A = ART(), pending = (v.stage === 'land' || v.stage === 'decide') && r && !landed(v);
    const i = r && !r.stuck ? endSpace(v, r) : null, sp = i != null ? SPACES(v)[i] : null;
    if (!sp || pending) { const m = mover(v); return '<div class="cp-lc back" data-key="lcback">' + (pending || !m ? '<i class="cp-lcq">…</i>' : '<span class="cp-lcwho">' + av(m.name, 'lg') + '<b>' + who(v, m.name, tv) + '</b></span>') + '</div>'; }
    const o = (v.own || {})[i], fx = r.fx || [], has = k => fx.find(f => f.t === k), dec = v.stage === 'decide' ? v.dec : null;
    let head, body = '';
    const delay = v.stage === 'land' || v.stage === 'decide' ? landAt(v) - since(v) : -9999;
    if (sp.kind === 'pitch') {
      head = '<span class="cp-lcsw cp-pv' + sp.group + '"></span>';
      const tipFx = has('tip');
      if (!o) body = '<span class="cp-lcn"><b class="cp-no big">' + sp.price + '</b></span><span class="cp-lct"><b>' + t('land.free') + '</b>' + (dec && dec.kind === 'claim' ? '<small>' + t('land.claim', { n: dec.price }) + '</small>' : '<small>' + t('land.price', { n: sp.price }) + '</small>') + '</span>';
      else {
        const mine = o.by === r.by;
        body = '<span class="cp-lcn">' + A.cap(col(o.by)) + '</span><span class="cp-lct"><b>' + (mine ? (o.crowd && !has('crowd') ? t('land.crowded') : t('land.mine')) : '<span class="cp-lco">' + av(o.by, '') + '<em>' + esc(o.by) + '</em></span>') + '</b>' +
          '<small>' + (dec && dec.kind === 'crowd' ? t('land.crowdFor', { n: dec.price }) : t('land.tip', { n: v.tips[i] })) + (tipFx && tipFx.v ? ' · <u>−' + tipFx.v + '</u>' : '') + '</small></span>';
      }
    } else if (sp.kind === 'card') {
      const cf = has('card'); head = '<span class="cp-lcsp">' + A.word() + '</span>';
      body = '<span class="cp-lct wide"><b>' + (cf ? esc(t('card.' + cf.id)) : spName(sp)) + '</b><small>' + (cf ? esc(t('card.' + cf.id + '.text')) : '') + '</small></span>';
    } else {
      head = '<span class="cp-lcsp">' + A.special(sp.kind) + '</span>';
      const f = fx.filter(x => x.space === i && (x.t === 'pay' || x.t === 'pot' || x.t === 'fine' || x.t === 'bonus'))[0];
      const line = f ? (f.t === 'pay' ? t('fx.station', { n: f.v }) : f.t === 'pot' ? t('fx.pot', { n: f.v }) : f.t === 'fine' ? t('fx.fine', { n: f.v }) : t('fx.bonus', { n: f.v })) : '';
      body = '<span class="cp-lct wide"><b>' + (line || spName(sp)) + '</b></span>';
    }
    const foot = [];
    if ((r.bumped || []).length) foot.push('<li class="bump">' + t('fx.bump', { name: r.bumped.map(b => b.name).join(', ') }) + '</li>');
    if (r.passed && sp.kind !== 'payday') foot.push('<li>' + t('fx.pay', { n: r.passed }) + '</li>');
    const fr = has('free'); if (fr) foot.push('<li>' + t('fx.free', { space: spName(SPACES(v)[fr.space]) }) + '</li>');
    if (has('full')) foot.push('<li class="gold">' + t('fx.full') + '</li>');
    if (has('cantClaim')) foot.push('<li>' + t('fx.cant') + '</li>');
    const sw = has('swap'); if (sw) foot.push('<li>' + t('fx.swap', { name: sw.with }) + '</li>');
    return '<div class="cp-lc' + (sp.kind === 'pitch' ? ' pitch' : ' special') + '" data-key="lc' + v.game + ':' + v.round + ':' + r.by + ':' + r.n + ':' + i + '" style="' + (delay > 0 ? dl(delay) : '') + '"><div class="cp-lch">' + head + '<span class="cp-lcname">' + esc(spName(sp)) + '</span></div><div class="cp-lcb">' + body + '</div>' +
      (foot.length ? '<ul class="cp-lcf">' + foot.slice(0, 2).join('') + '</ul>' : '') + '</div>';
  }
  function boardHTML(v, tv) {
    const g = GRID(v), reach = reachOf(v), by = tokensByCell(v);
    return '<div class="cp-sq' + (tv ? ' tv' : '') + '"><div class="cp-board" style="--g:' + g + '">' + SPACES(v).map(sp => cellHTML(v, sp, by[sp.i], reach, tv)).join('') +
      '<div class="cp-stage" style="grid-row:2 / ' + g + ';grid-column:2 / ' + g + '">' + diceHTML(v) + cardHTML(v, tv) + '</div></div></div>';
  }

  /* ---------- the buttons ---------- */
  function turnsTill(v) { const ps = v.players || [], i = ps.findIndex(p => p.name === v.turn); let n = 0; for (let k = 1; k <= ps.length; k++) { const p = ps[(i + k) % ps.length]; if (p.gone) continue; n++; if (p.name === v.me) return n; } return 0; }
  function actions(v) {
    const A = K(), me = (v.players || []).find(p => p.name === v.me);
    if (!me || me.gone) return '';
    const st = v.stage, end = (v.receivedAt || Date.now()) + (v.ms || 0), mine = v.turn === v.me, ok = landed(v);
    const total = st === 'decide' ? (v.ms || 0) + (v.stageAgo || 0) : v.msTotal;
    const clk = (zero, pending) => (v.ms != null && total && (st === 'pace' || st === 'pick' || (st === 'decide' && ok)) ? { end, total, zero, pending: !!pending } : null);
    const row = (h, cols) => '<div class="pk-turn"><div class="pk-btns cp-btns cols' + cols + '">' + h + '</div></div>';
    const wait = (txt, c) => row(A.clockIn('<div class="pk-wait-row cp-wait"><span data-fit>' + txt + '</span></div>', c), 1);
    const range = m => { const lo = Math.min.apply(null, m.faces), hi = Math.max.apply(null, m.faces); return t('die.range', { a: lo, b: hi }); };
    if (st === 'pace' && mine) {
      const ms = v.cast.modes;
      return row(A.clockIn(ms.map((m, k) => '<button class="btn cp-b' + (k ? ' dash' : ' timed stroll') + '" data-act="cp-pace" data-mode="' + m.id + '"><span data-fit><i class="cp-bd d' + k + '">' + range(m) + '</i>' + t('btn.' + m.id) + '</span></button>').join(''), clk(t('clock.pace'), true)), ms.length);
    }
    if (st === 'decide' && mine && ok) {
      const d = v.dec || {};
      if (d.kind === 'swap') {
        const sel = cp.sel && (d.opts || []).indexOf(cp.sel) >= 0 ? cp.sel : null;
        return row(A.clockIn('<button class="btn cp-b swap' + (sel ? '' : ' ghost off') + '"' + (sel ? ' data-act="cp-swap"' : ' tabindex="-1"') + '><span data-fit>' + t('btn.swap') + '</span></button>' +
          '<button class="btn cp-b walk ghost timed" data-act="cp-walk"><span data-fit>' + t('btn.walk') + '</span></button>', clk(t('clock.walk'), true)), 2);
      }
      return row(A.clockIn('<button class="btn cp-b ' + (d.kind === 'crowd' ? 'crowd' : 'claim') + '" data-act="cp-' + d.kind + '"><span data-fit>' + t(d.kind === 'crowd' ? 'btn.crowd' : 'btn.claim') + '</span></button>' +
        '<button class="btn cp-b walk ghost timed" data-act="cp-walk"><span data-fit>' + t('btn.walk') + '</span></button>', clk(t('clock.walk'), true)), 2);
    }
    if (st === 'pick' && mine) return wait(t('st.pickMe'), clk(t('clock.pace')));
    if (st === 'pace') return wait(t('wait.you', { n: turnsTill(v) }), clk(t('clock.pace')));
    if (st === 'decide' && ok) return wait(t('wait.you', { n: turnsTill(v) }), clk(t('clock.walk')));
    if (st === 'decide' || st === 'land') return wait(ok ? t('wait.card') : t('wait.hop'));
    if (st === 'pick') return wait(t('wait.you', { n: turnsTill(v) }), clk(t('clock.pace')));
    return '';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    cp.ctx = ctx || cp.ctx;
    const key = v.game + ':' + v.round + ':' + v.turn + ':' + v.stage + ':' + (v.roll == null ? '' : v.roll);
    if (cp.selKey !== key) { cp.selKey = key; cp.sel = null; cp.sent = null; }
    if (v.phase === 'over') return '<section class="pk-ph cp over n' + v.players.length + '" style="--cp-sky:' + sky(v) + '">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn cp-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>';
    if ((v.stage === 'land' || v.stage === 'decide') && !landed(v) && ctx && ctx.render) { clearTimeout(cp.landT); cp.landT = setTimeout(() => ctx.render(), landAt(v) - since(v) + 30); }
    const s = statusOf(v);
    return '<section class="pk-ph cp st-' + v.stage + ' n' + v.players.length + '" style="--cp-sky:' + sky(v) + '">' + topStrip(v) +
      '<div class="cp-stl' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b></div>' + chips(v) + boardHTML(v, false) + '<div class="pk-act">' + actions(v) + '</div></section>';
  }

  /* ---------- the end: who tops the bill, the hats filling up, highlights ---------- */
  function endHTML(v, tv) {
    const el = since(v), ps = v.players || [], ws = (v.winners || []).filter(n => ps.some(p => p.name === n)), meWon = !tv && ws.indexOf(v.me) >= 0;
    const title = v.why === 'empty' ? t('end.empty') : v.why === 'host' && !ws.length ? t('end.host') : meWon && ws.length === 1 ? t('end.youTop') : ws.length > 1 ? t('end.tie', { name: ws[0], name2: ws[1] }) : ws.length ? t('end.top', { name: ws[0] }) : t('end.host');
    const sub = t(v.why === 'sundown' ? 'end.sundown' : v.why === 'last' ? 'end.last' : v.why === 'home' ? 'end.home' : v.why === 'empty' ? 'end.empty' : 'end.host');
    const head = '<div class="cp-ehead' + (meWon ? ' won' : '') + '">' + (ws.length ? '<span class="cp-ewav">' + av(ws[0], 'lg') + '</span>' : '') + '<div><h2 data-fit>' + title + '</h2><p class="cp-esub">' + sub + '</p></div></div>';
    const ranked = ps.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || (b.coins || 0) - (a.coins || 0)), sp = SPACES(v);
    const parts = p => { let pit = 0, crw = 0; (p.pitches || []).forEach(i => { const pr = (sp[i] || {}).price || 0; pit += pr; if ((v.own[i] || {}).crowd) crw += pr; }); return { c: p.coins || 0, p: pit, k: crw }; };
    const max = Math.max.apply(null, ranked.map(p => { const q = parts(p); return q.c + q.p + q.k; }).concat([1]));
    const n = ranked.length, T0 = 500;
    const rows = ranked.map((p, i) => {
      const q = parts(p), tot = q.c + q.p + q.k, d = T0 + (n - 1 - i) * 260;
      return '<li class="' + (ws.indexOf(p.name) >= 0 ? 'gold' : '') + (p.name === v.me && !tv ? ' me' : '') + (p.gone ? ' gone' : '') + '"><em>' + (p.place || '') + '</em>' + av(p.name, 'sm') + '<b class="cp-en">' + who(v, p.name, tv) + '</b>' +
        '<span class="cp-hb"><span class="cp-hbar" style="width:' + (tot / max * 100).toFixed(1) + '%;' + dl(d - el) + '"><i class="c" style="flex:' + q.c + '"></i><i class="p" style="flex:' + q.p + '"></i><i class="k" style="flex:' + q.k + '"></i></span></span>' +
        '<b class="cp-et" style="' + dl(d + 380 - el) + '">' + tot + '</b></li>';
    }).join('');
    const legend = '<p class="cp-leg"><span><i class="c"></i>' + t('end.coins') + '</span><span><i class="p"></i>' + t('end.pitches') + '</span><span><i class="k"></i>' + t('end.crowds') + '</span></p>';
    const hats = '<div class="cp-ebox cp-ehats"><h4>' + t('end.hats') + '</h4><ol>' + rows + '</ol>' + legend + '</div>';
    const hl = highlights(v, tv, T0 + n * 260 + 500 - el);
    const k = 'cpend' + v.game + (tv ? 't' : '');
    return '<div class="cp-end' + (tv ? ' tv' : '') + (n > 6 ? ' many' : '') + '" data-key="' + k + '">' + head + (tv ? '<div class="cp-ecols">' + hats + hl + '</div>' : hats + hl) + '</div>';
  }
  function highlights(v, tv, delay) {
    const st = v.stats || {}, out = [], names = (v.players || []).map(p => p.name);
    const best = k => { let b = null; names.forEach(n => { const x = (st[n] || {})[k]; if (x > 0 && (!b || x > b.n)) b = { name: n, n: x }; }); return b; };
    let b;
    if ((b = best('bigTip'))) out.push(t('hl.bigTip', { name: b.name, n: b.n }));
    if ((b = best('drowns')) && b.n >= 1) out.push(t('hl.drowned', { name: b.name, n: b.n }));
    if ((b = best('jackpot'))) out.push(t('hl.jackpot', { name: b.name, n: b.n }));
    if ((b = best('bestDash'))) out.push(t('hl.dash', { name: b.name, n: b.n }));
    if (!out.length) return '';
    return '<div class="cp-ebox cp-ehl" style="' + dl(delay) + '"><h4>' + t('hl.title') + '</h4><ul>' + out.slice(0, tv ? 4 : 3).map(x => '<li>' + x + '</li>').join('') + '</ul></div>';
  }

  /* ---------- rules and the lobby ---------- */
  function rules() {
    const A = ART(); if (!A) return '';
    return '<div class="pk-rules cp-rules"><img class="rules-cover" src="art/crowd/cover.webp?v=1" alt="" onerror="this.remove()">' +
      '<p>' + t('rules.1') + '</p><p><b>' + t('rules.2') + '</b></p>' +
      '<p class="cp-rl"><span class="cp-die d0 stroll sm"><b>1–4</b></span><span>' + t('rules.stroll') + '</span></p>' +
      '<p class="cp-rl"><span class="cp-die d1 dash sm"><b>3–8</b></span><span>' + t('rules.dash') + '</span></p>' +
      '<p class="cp-rl"><span class="cp-ri">' + A.cap('#2F6FD6') + '</span><span>' + t('rules.3') + '</span></p>' +
      '<p class="cp-rl"><span class="cp-ri">' + A.station() + '</span><span>' + t('rules.4') + '</span></p><p>' + t('rules.5') + '</p></div>';
  }
  function phoneModal(v) {
    if (!cp.guide) return '';
    return '<div class="modal-bg" data-act="cp-guide"><div class="modal cp-modal"><div class="cp-mscroll"><h3>' + t('name') + '</h3>' + rules() +
      (v && v.canEnd && v.phase === 'play' ? '<button class="btn ghost cp-endbtn" data-act="cp-endgame">' + (cp.endAsk ? t('end.ask') : t('end.hostBtn')) + '</button>' : '') +
      '</div><button class="btn ghost cp-close" data-act="cp-guide">' + t('rules.close') + '</button></div></div>';
  }
  function optsRow(attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  function lobbyOptsHTML(v, attr) {
    const G = T(), o = Object.assign({}, G ? G.DEFAULTS : { turnSec: 20, length: 'full' }, v.opts || {});
    return '<div class="pk-opts"><p class="cp-lobline">' + t('opt.line') + '</p>' +
      optsRow(attr, 'turnSec', t('opt.turnSec'), [15, 20, 30].map(n => [n, t('opt.turnSec.n', { n })]).concat([[0, t('opt.turnSec.0')]]), o) +
      optsRow(attr, 'length', t('opt.length'), [['full', t('opt.length.full')], ['short', t('opt.length.short')]], o) + '</div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (!ART()) return '<main class="cp-tv"></main>';
    if (v.phase === 'over') return '<main class="cp-tv over" style="--cp-sky:' + sky(v) + '">' + endHTML(v, true) + '</main>';
    const st = v.stage, s = statusOf(v, true), end = (v.receivedAt || Date.now()) + (v.ms || 0), ok = landed(v);
    let clock = null;
    if (v.ms != null && v.msTotal && (st === 'pace' || st === 'pick' || (st === 'decide' && ok))) clock = { end, total: st === 'decide' ? v.ms + (v.stageAgo || 0) : v.msTotal, zero: t(st === 'decide' ? 'tv.clock.walk' : 'tv.clock.pace', { name: v.turn }), scope: 'round' };
    if (v.phase === 'play' && (st === 'land' || (st === 'decide' && !ok)) && !ok && cp.tvRender) { clearTimeout(cp.tvLand); cp.tvLand = setTimeout(() => cp.tvRender(), landAt(v) - since(v) + 30); }
    return '<main class="cp-tv st-' + st + '" style="--cp-sky:' + sky(v) + '">' + boardHTML(v, true) +
      '<div class="cp-side">' + topStrip(v, true) + '<b class="cp-tst' + (s.cls ? ' ' + s.cls : '') + '" data-fit>' + s.a + '</b>' + chips(v, true) + '</div>' + K().tvClock(clock) + '</main>';
  }

  /* ---------- moments: the hop, the bump, tips, claims ---------- */
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  function center(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  // slide a token along the spaces `list` (indices) and end where it stands now: one hop a space (WAAPI on transform)
  function hop(root, el, list, delay, per, lift) {
    const R = document.querySelector(root); if (!el || !R || calm() || !el.animate) return;
    const fin = el.closest('.cp-cell'); if (!fin) return;
    const cellOf = i => R.querySelector('.cp-cell[data-sp="' + i + '"]'), cEnd = center(fin);
    const idx = list.slice(); if (String(idx[idx.length - 1]) !== fin.dataset.sp) idx.push(+fin.dataset.sp);
    const pts = idx.map(i => { const c = cellOf(i); if (!c) return null; const q = center(c); return { x: q.x - cEnd.x, y: q.y - cEnd.y }; }).filter(Boolean);
    const n = pts.length - 1; if (n < 1) return;
    const h = lift == null ? Math.min(28, fin.getBoundingClientRect().height * 0.3) : lift, frames = [];
    pts.forEach((o, i) => {
      frames.push({ transform: 'translate(' + o.x.toFixed(1) + 'px,' + o.y.toFixed(1) + 'px)', offset: i / n });
      if (i < n) { const o2 = pts[i + 1]; frames.push({ transform: 'translate(' + ((o.x + o2.x) / 2).toFixed(1) + 'px,' + ((o.y + o2.y) / 2 - h).toFixed(1) + 'px)', offset: (i + 0.5) / n }); }
    });
    el.animate(frames, { duration: per * n, delay, easing: 'linear', fill: 'backwards' });
  }
  function sticker(root, el, text, cls, delay) {
    at(delay || 0, () => {
      const host = typeof el === 'string' ? document.querySelector(root + ' ' + el) : el; if (!host) return;
      const r = host.getBoundingClientRect(); if (!r.width) return;
      const s = document.createElement('div'); s.className = 'cp-sticker' + (cls ? ' ' + cls : ''); s.textContent = text;
      s.style.left = '-999px'; document.body.appendChild(s);
      const box = (host.closest('.pk-ph, .cp-tv') || document.body).getBoundingClientRect(), w = s.offsetWidth;
      s.style.top = Math.max(box.top + 8, r.top - s.offsetHeight - 2) + 'px';
      s.style.left = Math.max(box.left + 8 + w / 2, Math.min(box.right - 8 - w / 2, r.left + r.width / 2)) + 'px';
      setTimeout(() => s.remove(), 1700);
    });
  }
  function fly(from, to, html, cls, delay, dur) {
    at(delay || 0, () => {
      const a = typeof from === 'string' ? document.querySelector(from) : from, b = typeof to === 'string' ? document.querySelector(to) : to;
      if (!a || !b || calm()) return;
      const p = center(a), q = center(b), e = document.createElement('div');
      e.className = 'cp-fly ' + (cls || ''); e.innerHTML = html; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; document.body.appendChild(e);
      const dx = q.x - p.x, dy = q.y - p.y;
      const an = e.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + (dx / 2).toFixed(0) + 'px), calc(-50% + ' + (dy / 2 - 40).toFixed(0) + 'px)) scale(1.25)', opacity: 1, offset: 0.5 },
        { transform: 'translate(calc(-50% + ' + dx.toFixed(0) + 'px), calc(-50% + ' + dy.toFixed(0) + 'px)) scale(.7)', opacity: 0.2 }], { duration: dur || 650, easing: 'cubic-bezier(.3,.1,.4,1)' });
      an.onfinish = () => { e.remove(); b.animate && b.animate([{ transform: 'scale(1.2)' }, { transform: 'none' }], { duration: 260 }); };
    });
  }
  function jolt(el, px) { if (!el || !el.animate || calm()) return; el.animate([0, 1, 2, 3, 4, 5].map(i => ({ transform: 'translate(' + ((i % 2 ? 1 : -1) * px * (1 - i / 6)).toFixed(1) + 'px,' + ((i % 3 - 1) * px * 0.3 * (1 - i / 6)).toFixed(1) + 'px)' })).concat([{ transform: 'none' }]), { duration: 380, easing: 'ease-out' }); }
  function events(evs, v, ctx, first, tv) {
    if (first) { cp.lastCall = !!v.lastCall; return; }
    const A = K(), quiet = !tv && v.tvs, loud = tv || !quiet, root = tv ? '.cp-tv' : '.pk-ph.cp', N = NSP(v), HOP = E().HOP_MS;
    const buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const q = s => document.querySelector(root + ' ' + s), chip = n => root + ' .cp-p[data-pname="' + cssq(n) + '"]';
    const mv = {}; evs.forEach(e => { if (e.type === 'move') mv[e.by] = e; });
    const landIn = by => (mv[by] ? 150 + HOP * Math.min(Math.abs(mv[by].steps || 1), 8) : 0);
    const sfx = (e, name, vol) => { if (loud || e.by === v.me || e.who === v.me || e.to === v.me) A.sfx(name, vol); };
    evs.forEach(e => {
      if (e.type === 'turn') { if (!tv && e.who === v.me) { A.sfx('yourturn', 0.6); buzz([50, 30, 50]); } }
      else if (e.type === 'roll') sfx(e, 'rattle', 0.6);
      else if (e.type === 'move') {
        const list = []; const n = e.steps >= 0 ? e.steps : 0; for (let k = 0; k <= n; k++) list.push((e.from + k) % N);
        const apply = () => hop(root, q('.cp-tok[data-tok="' + cssq(e.by) + '-' + e.pi + '"]'), list, 120, HOP);
        if (tv) apply(); else requestAnimationFrame(apply);
        for (let k = 1; k <= Math.min(n, 8); k++) at(120 + HOP * k - 60, () => { if (loud || e.by === v.me) A.sfx('tick', 0.25); });
      } else if (e.type === 'bump') {
        const d = landIn(e.by), list = []; let i = e.from; for (let k = 0; k < 8 && (list.push(i), i !== e.to); k++) i = (i - 1 + N) % N;
        const apply = () => hop(root, q('.cp-tok[data-tok="' + cssq(e.who) + '-0"]'), list, d + 160, 150, 8);
        if (tv) apply(); else requestAnimationFrame(apply);
        at(d, () => { if (loud || e.by === v.me || e.who === v.me) { A.sfx('boing', 0.7); A.sfx('shout', 0.35); } jolt(q('.cp-board'), tv ? 9 : 6); });
        sticker(root, '.cp-tok[data-tok="' + cssq(e.by) + '-0"]', t('pop.drowned'), 'big brick', d + 30);
        if (e.who === v.me) at(d, () => buzz([80, 40, 80]));
      } else if (e.type === 'tip') {
        const d = landIn(e.by);
        at(d, () => { sfx(e, 'coin', 0.45); });
        for (let k = 0; k < Math.min(4, Math.ceil(e.n / 2)); k++) fly(chip(e.by), chip(e.to), ART().coin(), tv ? 'tv' : '', d + 80 + k * 90, 600);
        if (e.n >= 8) sticker(root, '.cp-p[data-pname="' + cssq(e.to) + '"]', t('pop.bigTip'), 'gold big', d + 700);
        if (e.by === v.me && e.n >= 4) at(d, () => buzz([60, 40, 60]));
      } else if (e.type === 'claim' || e.type === 'crowd') {
        sfx(e, 'snap', 0.55);
        const cell = '.cp-cell[data-sp="' + e.space + '"]';
        fly(chip(e.by), root + ' ' + cell, ART().cap(col(e.by)), tv ? 'tv cap' : 'cap', 20, 560);
        at(560, () => { const c = q(cell); if (c && c.animate && !calm()) c.animate([{ transform: 'scale(1.14)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,1.6,.5,1)' }); });
        if (e.type === 'crowd') sticker(root, cell, t('pop.crowd'), '', 620);
      } else if (e.type === 'full') sticker(root, '.cp-cell.owned', t('pop.full'), 'gold', landIn(e.by) + 700);
      else if (e.type === 'pot') {
        const d = landIn(e.by);
        at(d, () => sfx(e, 'win', 0.45));
        if (e.n >= 4) sticker(root, '.cp-potpill', t('pop.jackpot'), 'gold big', d + 100);
        for (let k = 0; k < Math.min(5, Math.ceil(e.n / 2)); k++) fly(root + ' .cp-potpill', chip(e.by), ART().coin(), tv ? 'tv' : '', d + 60 + k * 90, 650);
      } else if (e.type === 'card') at(landIn(e.by), () => sfx(e, 'flip', 0.5));
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        at(900, () => { if (loud) A.sfx('gong', 0.5); });
        at(2600, () => { if (loud || won) A.sfx(won ? 'win' : 'chip', 0.6); if ((won || tv) && C()) C().confetti(tv ? 80 : 50); if (won) buzz([100, 50, 100, 50, 300]); });
      }
    });
    if (v.lastCall && cp.lastCall === false && v.phase === 'play') { sticker(root, '.cp-sun', t('pop.last'), 'brick big', 200); if (loud) at(200, () => A.sfx('gong', 0.6)); }
    cp.lastCall = !!v.lastCall;
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    cp.ctx = ctx;
    const v = ctx.view, A = K();
    if (a === 'cp-guide') { cp.guide = !cp.guide; ctx.render(); return; }
    if (a === 'cp-endgame') { if (!cp.endAsk) { cp.endAsk = 1; ctx.render(); setTimeout(() => { cp.endAsk = 0; ctx.render(); }, 4000); } else { cp.guide = false; ctx.send({ type: 'endgame' }); } return; }
    if (a === 'cp-chip') {
      const n = el.dataset.n, swap = v && v.phase === 'play' && v.turn === v.me && v.stage === 'decide' && v.dec && v.dec.kind === 'swap' && v.dec.opts.indexOf(n) >= 0;
      if (swap) cp.sel = cp.sel === n ? null : n; else cp.lit = cp.lit === n ? null : n;
      A.sfx('blip', 0.3); ctx.render(); return;
    }
    if (!v || v.phase !== 'play' || v.turn !== v.me) return;
    const send = m => { if (cp.sent) return; cp.sent = a; if (ctx.buzz) ctx.buzz(20); ctx.send(m); };
    if (a === 'cp-pace') { if (v.stage !== 'pace') return; A.sfx('rattle', 0.5); send({ type: 'pace', mode: el.dataset.mode }); return; }
    if (a === 'cp-piece') { if (v.stage !== 'pick') return; send({ type: 'move', piece: +el.dataset.i }); return; }
    if (v.stage !== 'decide') return;
    if (a === 'cp-claim') send({ type: 'claim' });
    else if (a === 'cp-crowd') send({ type: 'crowd' });
    else if (a === 'cp-walk') send({ type: 'walk' });
    else if (a === 'cp-swap') { if (cp.sel) send({ type: 'swap', who: cp.sel }); }
  }

  window.CrowdPleaserUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => { cp.ctx = ctx || cp.ctx; events(evs, v, ctx, first, false); },
    tvEvents: (evs, v, first, rerender) => {
      if (rerender) cp.tvRender = rerender;
      const L0 = cp.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); cp.seen = evs.length ? evs[evs.length - 1].seq : L0;
    },
    // the recording: my phone plays through the real buttons
    recGap: 1500,
    recGapFor: (S, m) => (m.type === 'pace' ? 1400 : m.type === 'swap' ? 1800 : 2200),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.cp ' + s), tap = s => { const e = q(s); if (e) e.click(); return !!e; };
      if (m.type === 'pace') return tap('[data-act=cp-pace][data-mode=' + m.mode + ']');
      if (m.type === 'claim' || m.type === 'crowd' || m.type === 'walk') return tap('[data-act=cp-' + m.type + ']');
      if (m.type === 'swap') { if (!tap('[data-act=cp-chip][data-n="' + cssq(m.who) + '"]')) return false; setTimeout(() => tap('[data-act=cp-swap]'), 700); return true; }
      return false;
    }
  };
})();
