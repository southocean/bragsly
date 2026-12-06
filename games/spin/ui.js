/* Spin Cycle: the phone and the big screen. A pop-art laundromat (games/spin/art.js): bubblegum field with Ben-Day dots,
   cream cards with ink rims, the five loads as colour + pattern. Design: docs/games/spin.md.
   Phone (D11 zones): the top strip (hand n of N, Rules) · the status line · the table (the others round the top, the machine
     door in the middle with the pile inside it and the load in play behind its glass, the deck beside it, the direction on the
     door's rim) · my basket (one row, swipe sideways when it is long; playable cards stand up, the rest dim) · the button row
     ([💬] [Draw / Take n / Keep ◔] [Put down], or [Pass ◔] in a Spin, or the wait slot).
   Big screen: the same table, larger, everyone round the door; the latest moves in a side column; the clock plate (D12).
   Every string is in strings.js (D13). The shell routes data-act="sc-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const T = () => window.SpinCycle;
  const ART = () => window.SpinArt;
  const t = I18N.scope('spin');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const LOADS = ['w', 'o', 't', 'v', 'k'];
  const kindOf = c => c.slice(2, c.lastIndexOf('-'));
  const loadOf = c => (c[0] === 'x' ? null : c[0]);
  const isWild = c => c[0] === 'x';
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sc = { sel: null, selKey: '', pick: false, guide: false, endAsk: 0, seen: 0, ctx: null, v: null, warm: false, born: new Map() };
  const since = (v, ago) => (ago || 0) + (Date.now() - (v.receivedAt || Date.now()));
  const av = (n, s) => K().av(n, s);
  const who = (v, n, tv) => (n === v.me && !tv ? t('you') : esc(n));
  const cardName = c => (isWild(c) ? t('kind.' + kindOf(c)) : t('card', { adj: t('adj.' + c[0]), kind: t('kind.' + kindOf(c)) }));
  function sprite() { if (typeof document === 'undefined' || document.getElementById('sc-sprite') || !ART()) return; const d = document.createElement('div'); d.innerHTML = ART().sprite(); document.body.appendChild(d.firstChild); }
  // entrances play once (NAM-NGU E3): the first time a key is drawn is its birth; later renders continue from there. Keys
  // already on screen at the first render (a reload, a late join) count as long landed.
  function ago(k) { if (!sc.born.has(k)) sc.born.set(k, Date.now() - (sc.warm ? 0 : 60000)); if (sc.born.size > 400) sc.born.delete(sc.born.keys().next().value); return Date.now() - sc.born.get(k); }
  const enter = (k, delay, dur) => { const a = ago(k); return a > (delay || 0) + (dur || 600) + 100 ? 'animation:none' : 'animation-delay:' + Math.round((delay || 0) - a) + 'ms'; };

  /* ---------- the order round the table: me at the bottom, then the others clockwise from my left ---------- */
  function others(v) {
    const n = v.players.length, mi = v.players.findIndex(p => p.name === v.me), base = mi < 0 ? 0 : mi;
    const out = []; for (let k = 1; k <= n; k++) { const p = v.players[(base + k) % n]; if (mi < 0 || p.name !== v.me) out.push(p); }
    return mi < 0 ? v.players.slice() : out;
  }
  // the others on an arc over the door: from my left, over the top, round to my right
  function arcXY(i, k) {
    if (k === 1) return { x: 50, y: 11 };
    if (k < 5) { const a = Math.PI - (i + 0.5) / k * Math.PI; return { x: 50 + Math.cos(a) * 41, y: 52 - Math.sin(a) * 41 }; }   // π (left) … 0 (right)
    // 5–7 others: the arc runs past level, down the sides beside the door, so the seats don't bunch on top
    const d = 0.5, a = Math.PI + d - (i + 0.5) / k * (Math.PI + 2 * d);
    return { x: 50 + Math.cos(a) * 42, y: 53 - Math.sin(a) * 40 };
  }
  // the big screen: everyone round an oval, the first seat at the bottom
  function ovalXY(i, n) {
    const a = Math.PI / 2 + (i / n) * Math.PI * 2;
    return { x: 50 + Math.cos(a) * 43, y: 50 + Math.sin(a) * 43 };   // 43: the top seat's count clears the load tag
  }

  /* ---------- seats ---------- */
  function seatHTML(v, p, xy, tv) {
    const st = v.stage, last = p.count === 1 && (st === 'turn' || st === 'spin' || st === 'tumble');
    const on = p.turn && !v.beat, nx = p.next && st === 'turn' && !v.beat, cls = (on ? ' on' : '') + (nx ? ' next' : '') + (last ? ' last' : '') + (p.gone ? ' gone' : '') + (p.name === v.me ? ' me' : '');
    const tick = (st === 'spin' && p.passed) || (st === 'board' && p.ready) ? '<i class="sc-ok">✓</i>' : '';
    const win = (st === 'out' && v.result && v.result.winner === p.name) ? '<i class="sc-win">' + t('stk.out') + '</i>' : '';
    return '<div class="sc-seat' + cls + '" data-seat="' + esc(p.name) + '" data-key="s-' + esc(p.name) + '" style="left:' + xy.x.toFixed(1) + '%;top:' + xy.y.toFixed(1) + '%">' +
      '<span class="sc-av">' + av(p.name, tv ? 'lg' : 'md') + tick + '</span>' +
      '<b class="sc-nm">' + (p.gone ? '<s>' + who(v, p.name, tv) + '</s>' : who(v, p.name, tv)) + '</b>' +
      (p.gone ? '<small class="sc-left">' + t('seat.left') + '</small>' : last ? '<em class="sc-lastt">' + t('seat.last') + '</em>' : '<span class="sc-cnt">' + ART().back({ cls: 'sc-mini' }) + '<b>' + p.count + '</b></span>') +
      win + '</div>';
  }

  /* ---------- the machine door: the pile behind the glass, the load in play, the direction ---------- */
  const lie = c => { let h = 2166136261; for (const ch of c) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return '--r:' + ((h % 21) - 10) + 'deg;--dx:' + (((h >>> 5) % 9) - 4) + 'px;--dy:' + (((h >>> 9) % 7) - 3) + 'px'; };
  function doorHTML(v, tv) {
    const top = v.top, el = since(v, v.stageAgo);
    const under = (v.under || []).slice(-3).map(c => ART().card(c, { cls: 'sc-under', attrs: ' style="' + lie(c) + '"' })).join('');
    const topH = top ? ART().card(top, { cls: 'sc-top' + (v.top && isWild(v.top) ? ' wild' : ''), attrs: ' data-key="top-' + top + '" style="' + lie(top) + ';' + enter('top-' + top + (tv ? 't' : ''), 380, 420) + '"' }) : '';
    // the rim turns the way play goes: continuous, from time, so a re-render never restarts it (E3); a Spin whirls it
    const whirl = (v.stage === 'spin' || v.stage === 'tumble') ? ' whirl' : '';
    const spinDelay = -((Date.now() % 12000)) + 'ms';
    const pend = v.pending ? '<b class="sc-pend" data-key="pend-' + v.pending + '" style="' + enter('pend-' + v.pending + (tv ? 't' : ''), 0, 400) + '">' + t('pile.n', { n: v.pending }) + '</b>' : '';
    const load = v.color ? '<span class="sc-glass l-' + v.color + '" title="' + t('load.' + v.color) + '"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="100" fill="url(#scp-' + v.color + ')"/></svg></span>' : '';
    const loadTag = v.color ? '<i class="sc-loadtag l-' + v.color + '">' + ART().swatch(v.color) + '<b>' + t('load.' + v.color) + '</b></i>' : '';
    void el;
    return '<div class="sc-door' + (tv ? ' tv' : '') + '">' +
      '<span class="sc-rim' + (v.dir < 0 ? ' ccw' : '') + whirl + '" data-keep="rim-' + v.dir + whirl + '" data-key="rim-' + v.dir + whirl + '" style="animation-delay:' + spinDelay + '" aria-hidden="true"><i></i><i></i><i></i></span>' +
      load + '<div class="sc-pile">' + under + topH + pend + '</div>' + loadTag + '</div>';
  }
  function deckHTML(v) { return '<div class="sc-deck" title="' + t('deck') + '">' + ART().back({ cls: 'dk' }) + ART().back({ cls: 'dk two' }) + '<b>' + v.deck + '</b></div>'; }
  // the load picker for a wild: five big patches round the door (one tap: big, well apart)
  function pickerHTML(v) {
    if (!sc.pick || !sc.sel || !isWild(sc.sel)) return '';
    return '<div class="sc-picker">' + LOADS.map((l, i) => { const a = -Math.PI / 2 + i / 5 * Math.PI * 2;
      return '<button class="sc-pk" data-act="sc-load" data-load="' + l + '" style="left:' + (50 + Math.cos(a) * 54).toFixed(1) + '%;top:' + (50 + Math.sin(a) * 52).toFixed(1) + '%" aria-label="' + t('load.' + l) + '">' + ART().swatch(l) + '<b>' + t('load.' + l) + '</b></button>'; }).join('') + '</div>';
  }
  function tableHTML(v) {
    const os = others(v), k = os.length;
    return '<div class="sc-table n' + k + '">' + doorHTML(v, false) + deckHTML(v) + os.map((p, i) => seatHTML(v, p, arcXY(i, k), false)).join('') + pickerHTML(v) + '</div>';
  }

  /* ---------- the status line ---------- */
  function status(v, tv) {
    const st = v.stage, me = !tv && v.me, turnP = v.turn;
    if (st === 'turn') {
      if (me && turnP === v.me) {
        if (sc.pick && sc.sel && isWild(sc.sel)) return { a: t('st.pick'), cls: 'me' };
        if (v.pending) return { a: t('st.pileMe', { n: v.pending }), cls: 'hot' };
        if (v.drew) return { a: t('st.drew'), cls: 'me' };
        return { a: t('st.me'), cls: 'me' };
      }
      if (tv) return { a: v.pending ? t('st.pileTv', { name: turnP, n: v.pending }) : t('st.other', { name: turnP }), cls: v.pending ? 'hot' : '' };
      const nx = nextOf(v, turnP);
      return { a: nx === v.me ? t('st.thenMe') : nx ? t('st.then', { name: nx }) : t('st.other', { name: turnP }) };
    }
    if (st === 'spin') { const nx = nextOf(v, v.me); return { a: me && !v.myPass && nx && !v.beat ? t('st.spin', { name: nx }) : t('st.spinWait'), cls: 'sc-spin' }; }
    if (st === 'tumble') return { a: t('st.tumble'), cls: 'sc-spin' };
    if (st === 'out') { const w = v.result && v.result.winner; return { a: me && w === v.me ? t('st.outMe') : t('st.out', { name: w }), cls: 'out' }; }
    if (st === 'board') return { a: t('st.board', { n: v.handNo }) };
    return { a: '' };
  }
  // the next live seat from n in the current direction
  function nextOf(v, n) {
    const ps = v.players, L = ps.length, i = ps.findIndex(p => p.name === n); if (i < 0) return null;
    for (let k = 1; k < L; k++) { const p = ps[((i + v.dir * k) % L + L) % L]; if (!p.gone) return p.name; }
    return null;
  }

  /* ---------- my basket ---------- */
  function selOf(v) {
    const key = v.game + ':' + v.handNo + ':' + v.stage + ':' + (v.turn || '') + ':' + (v.drew || '') + ':' + v.pending + ':' + v.hand.length;
    if (sc.selKey !== key) {
      sc.selKey = key; sc.pick = false;
      sc.sel = v.drew || (v.stage === 'spin' && !v.myPass ? v.suggest : null);
    }
    if (sc.sel && v.hand.indexOf(sc.sel) < 0) sc.sel = null;
    return sc.sel;
  }
  function handHTML(v) {
    const my = v.myTurn, sel = selOf(v), spin = v.stage === 'spin' && !v.myPass && !v.beat, n = v.hand.length;
    const got = v.swap && v.swap.got;
    return '<div class="sc-hand' + (my ? ' my' : '') + (spin ? ' sc-spinning' : '') + (v.stage === 'board' ? ' off' : '') + (n > 9 ? ' long' : '') + '" data-key="hand" style="--n1:' + Math.max(1, n - 1) + '">' + v.hand.filter(isWild).concat(v.hand.filter(c => !isWild(c))).map(c => {
      const can = my ? v.playable.indexOf(c) >= 0 : spin;
      const cls = (can ? ' can' : my ? ' dim' : '') + (c === sel ? ' sel' : '') + (c === got ? ' got' : '') + (v.stage === 'spin' && c === v.myPass ? ' psd' : '');
      return ART().card(c, { cls: 'in' + cls, attrs: ' data-act="sc-card" data-c="' + c + '" data-k="' + c + '" role="button" aria-label="' + esc(cardName(c)) + '"' });
    }).join('') + '</div>';
  }

  /* ---------- the buttons ---------- */
  function actions(v) {
    const A = K(), me = v.players.find(p => p.name === v.me);
    if (!me || me.gone) return '';
    const st = v.stage, end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clk = (zero, pending) => (v.ms != null && v.msTotal && !v.beat ? { end, total: v.msTotal, zero, pending: !!pending } : null);
    const wait = (txt, zero) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn('<div class="pk-wait-row sc-wait"><span data-fit>' + txt + '</span></div>', zero ? clk(zero) : null) + '</div></div>';
    const row = (a, b, zero) => '<div class="pk-turn"><div class="pk-btns sc-two">' + A.clockIn(a + b, clk(zero, true)) + '</div></div>';
    if (st === 'turn') {
      if (v.myTurn) {
        const sel = sc.sel, canPut = sel && v.playable.indexOf(sel) >= 0 && (!isWild(sel) || false);
        const left = v.drew ? '<button class="btn timed sc-end" data-act="sc-keep"><span data-fit>' + t('btn.keep') + '</span></button>'
          : v.pending ? '<button class="btn timed sc-end" data-act="sc-draw"><span data-fit>' + t('btn.take', { n: v.pending }) + '</span></button>'
          : '<button class="btn timed sc-end" data-act="sc-draw"><span data-fit>' + t('btn.draw') + '</span></button>';
        const right = '<button class="btn sc-put" data-act="sc-put"' + (canPut ? '' : ' disabled') + '><span data-fit>' + t('btn.play') + '</span></button>';
        return row(left, right, v.drew ? t('clock.keep') : v.pending ? t('clock.take') : t('clock.turn'));
      }
      return wait(v.pending ? t('wait.pile', { name: v.turn, n: v.pending }) : t('wait.other', { name: v.turn }), v.pending ? t('clock.take') : t('clock.turn'));
    }
    if (st === 'spin') {
      if (!v.myPass && !v.beat && v.hand.length) return row('<button class="btn timed sc-pass" data-act="sc-pass"' + (sc.sel ? '' : ' disabled') + '><span data-fit>' + t('btn.pass') + '</span></button>', '<span class="pk-slot"></span>', t('clock.pass'));
      const left = v.players.filter(p => !p.gone && p.count && !p.passed).length;
      return wait(v.beat ? t('wait.tumble') : t('wait.passed', { n: left }), v.beat ? null : t('clock.pass'));
    }
    if (st === 'tumble') return wait(t('wait.tumble'));
    if (st === 'out') return wait(t('wait.out', { name: v.result ? v.result.winner : '' }));
    if (st === 'board') {
      if ((v.ready || []).indexOf(v.me) < 0) return '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn('<button class="btn timed sc-next" data-act="sc-ready"><span data-fit>' + t('btn.next') + '</span></button>', clk(t('clock.next'))) + '</div></div>';
      const rest = v.players.filter(p => !p.gone && (v.ready || []).indexOf(p.name) < 0).map(p => p.name);
      return wait(rest.length <= 2 ? t('wait.ready', { who: rest.map(esc).join(', ') }) : t('wait.readyN', { n: rest.length }), t('clock.next'));
    }
    return '';
  }

  /* ---------- the hand's board (in the table zone) ---------- */
  function boardHTML(v, tv) {
    const r = v.result; if (!r) return '';
    const el = since(v, v.stageAgo), rows = v.players.slice().sort((a, b) => b.score - a.score || a.seat - b.seat);
    const leftOf = n => (r.rows.find(x => x.name === n) || { left: [] }).left;
    const W = r.winner;
    const head = '<div class="sc-bhead">' + av(W, tv ? 'xl' : 'lg') + '<div><h3 data-fit>' + (W === v.me && !tv ? t('board.wonMe') : t('board.won', { name: W })) + '</h3>' +
      '<b class="sc-bgain">' + t('board.gain', { n: r.gain }) + '</b></div></div>';
    const list = '<div class="sc-brows' + (rows.length > 5 ? ' dense' : '') + '">' + rows.map((p, i) => {
      const left = leftOf(p.name), won = p.name === W;
      const cards = won ? '<em class="sc-bempty">' + t('board.empty') + '</em>' : '<span class="sc-bcards">' + left.slice(0, tv ? 16 : 6).map(c => ART().card(c, { cls: 'xs' })).join('') + (left.length > (tv ? 16 : 6) ? '<i class="sc-more">+' + (left.length - (tv ? 16 : 6)) + '</i>' : '') + '</span>';
      return '<div class="sc-brow' + (won ? ' won' : '') + (p.name === v.me && !tv ? ' me' : '') + '" style="' + 'animation-delay:' + Math.round(250 + i * 120 - el) + 'ms">' +
        '<span class="sc-bav">' + av(p.name, tv ? 'md' : 'sm') + '</span><b class="sc-bnm">' + who(v, p.name, tv) + ((v.ready || []).indexOf(p.name) >= 0 ? '<i class="sc-ok sc-okn">✓</i>' : '') + '</b>' + cards +
        '<b class="sc-btot">' + p.score + '</b></div>';
    }).join('') + '</div>';
    return '<div class="sc-board' + (tv ? ' tv' : '') + '" data-key="board-' + v.game + '-' + v.handNo + '">' + head + '<h4>' + t('board.totals') + '</h4>' + list + '</div>';
  }

  /* ---------- the end ---------- */
  function highlights(v, tv) {
    const st = v.stats || {}, names = v.players.map(p => p.name), out = [];
    const best = key => { let b = 0, l = []; names.forEach(n => { const x = (st[n] || {})[key] || 0; if (x > b) { b = x; l = [n]; } else if (x && x === b) l.push(n); }); return b && l.length <= 2 ? { l, n: b } : null; };
    const nm = l => (l.length < 2 ? who(v, l[0], tv) : t('and', { a: who(v, l[0], tv), b: who(v, l[1], tv) }));
    const p = best('pileMax'); if (p && p.n >= 4) out.push(t('hl.pile', { name: nm(p.l), n: p.n }));
    const o = best('over'); if (o) out.push(t('hl.over', { name: nm(o.l), n: o.n }));
    const s = best('spins'); if (s && s.n >= 2) out.push(t('hl.spins', { name: nm(s.l), n: s.n }));
    const b = best('bestHand'); if (b && (v.hist || []).length > 1) out.push(t('hl.best', { name: nm(b.l), n: b.n }));
    const q = best('outs'); if (q && q.n >= 2) out.push(t('hl.outs', { name: nm(q.l), n: q.n }));
    return out.length ? '<ul class="sc-hl">' + out.slice(0, tv ? 4 : 3).map(x => '<li>' + x + '</li>').join('') + '</ul>' : '';
  }
  // a column a hand for each player: how the points came in
  function chartHTML(v, tv) {
    const H = v.hist || []; if (!H.length) return '';
    const max = Math.max(1, ...v.players.map(p => p.score));
    const rows = v.players.slice().sort((a, b) => (a.place || 9) - (b.place || 9) || b.score - a.score);
    const legend = H.length > 1 ? '<span class="sc-leg">' + H.map((h, j) => '<span><i class="h' + (j % 5) + '"></i>' + t('end.hand', { n: h.hand }) + '</span>').join('') + '</span>' : '';
    return '<div class="sc-chart' + (tv ? ' tv' : '') + '"><div class="sc-chead"><h4>' + t('end.chart') + '</h4>' + legend + '</div><ol>' + rows.map((p, i) => {
      let prev = 0;
      const segs = H.map((h, j) => { const tot = h.scores[p.name] || 0, d = tot - prev; prev = tot; return d ? '<i class="h' + (j % 5) + '" style="width:' + (d / max * 100).toFixed(1) + '%" title="' + t('end.hand', { n: h.hand }) + '"><b>' + (d / max > 0.12 ? t('board.gain', { n: d }) : '') + '</b></i>' : ''; }).join('');
      return '<li class="' + ((v.winners || []).indexOf(p.name) >= 0 ? 'won' : '') + (p.name === v.me && !tv ? ' me' : '') + '" style="animation-delay:' + (300 + i * 140) + 'ms">' + av(p.name, 'sm') + '<b class="sc-cnm">' + who(v, p.name, tv) + '</b><span class="sc-bar">' + segs + '</span><b class="sc-ctot">' + p.score + '</b></li>';
    }).join('') + '</ol></div>';
  }
  function decided(v, tv) {
    const H = v.hist || []; if (H.length < 2 || !(v.winners || []).length) return '';
    // the hand that put the winner in front for good
    const W = v.winners[0]; let at = H[H.length - 1];
    for (let i = H.length - 1; i >= 0; i--) { const lead = Object.keys(H[i].scores).every(n => n === W || H[i].scores[n] < H[i].scores[W]); if (!lead) break; at = H[i]; }
    return '<p class="sc-dec">' + (at.winner === v.me && !tv ? t('end.storyMe', { hand: at.hand, n: at.gain }) : t('end.story', { hand: at.hand, name: at.winner, n: at.gain })) + '</p>';
  }
  function endHTML(v, tv) {
    const W = v.winners || [], won = W.indexOf(v.me) >= 0 && !tv;
    const title = !W.length ? t('end.none') : W.length > 1 ? t('end.tie') : won ? t('end.winMe') : t('end.win', { name: W[0] });
    const faces = W.length ? '<span class="sc-efaces">' + W.slice(0, 3).map(n => av(n, tv ? 'xl' : 'lg')).join('') + '</span>' : '';
    return '<div class="sc-end' + (tv ? ' tv' : '') + '" data-key="end' + v.game + (tv ? 't' : '') + '">' +
      '<div class="sc-ehead">' + faces + '<h2 data-fit>' + title + '</h2></div>' + decided(v, tv) + chartHTML(v, tv) + highlights(v, tv) + '</div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    sprite(); sc.ctx = ctx; sc.v = v;
    if (v.phase === 'over') {
      const h = '<section class="pk-ph sc over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn sc-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>';
      sc.warm = true; return h;
    }
    const s = status(v), st = v.stage;
    const mid = st === 'board' ? boardHTML(v, false) : tableHTML(v);
    const h = '<section class="pk-ph sc st-' + st + (v.myTurn ? ' myturn' : '') + '">' +
      '<div class="sc-topbar"><span class="sc-hands">' + dots(v) + '<b>' + t('hand.of', { n: v.handNo, of: v.hands }) + '</b></span><button class="pk-guide-btn" data-act="sc-guide">' + t('land.rules') + '</button></div>' +
      '<div class="sc-st' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b></div>' +
      '<div class="sc-mid">' + mid + '</div>' + handHTML(v) +
      '<div class="pk-act">' + actions(v) + '</div></section>';
    sc.warm = true;
    // a long basket: on my turn (or a drawn card), slide the first card I can put down into view, once per turn
    const want = v.myTurn ? (v.drew || v.playable.filter(c => !isWild(c))[0]) : null, sk = want ? v.game + ':' + v.handNo + ':' + (v.top || '') + ':' + v.deck + ':' + want : '';
    if (want && sc.scrolled !== sk && v.hand.length > 6) {
      sc.scrolled = sk;
      setTimeout(() => { const el = document.querySelector('.pk-ph.sc .sc-hand [data-c="' + want + '"]'), hd = el && el.parentNode; if (!hd || hd.scrollWidth <= hd.clientWidth) return;
        const r = el.getBoundingClientRect(), rh = hd.getBoundingClientRect(); if (r.left < rh.left || r.right > rh.right) hd.scrollTo({ left: hd.scrollLeft + r.left - rh.left - 24, behavior: 'smooth' }); }, 60);
    }
    return h;
  }
  const dots = v => '<span class="sc-dots">' + Array.from({ length: v.hands }, (_, i) => '<i class="' + (i + 1 < v.handNo ? 'done' : i + 1 === v.handNo ? 'now' : '') + '"></i>').join('') + '</span>';

  /* ---------- rules and lobby ---------- */
  function rules(v) {
    sprite();
    const ex = (c, mark) => '<span class="sc-rx' + (mark ? ' ' + mark : '') + '">' + ART().card(c, { cls: 'rs' }) + (mark === 'yes' || mark === 'no' ? '<b class="sc-rk">' + (mark === 'yes' ? '✓' : '✗') + '</b>' : '') + '</span>';
    const off = v && v.scOpts && !v.scOpts.pileOn;
    return '<div class="pk-rules sc-rules"><img class="rules-cover" src="art/spin/cover.webp?v=1" alt="" onerror="this.remove()">' +
      '<p>' + t('rules.1') + '</p><div class="sc-rrow">' + ex('o-sock-1', 'top') + '<span class="sc-rarr">→</span>' + ex('o-tee-1', 'yes') + ex('t-sock-1', 'yes') + ex('x-bleach-1', 'yes') + ex('v-jeans-1', 'no') + '</div>' +
      '<p>' + t('rules.2') + '</p><p>' + t('rules.3') + '</p><div class="sc-rrow">' + ex('k-out-1') + ex('t-heap-1') + ex('x-bleach-2') + ex('x-over-1') + '</div>' +
      '<p>' + (off ? t('rules.off') : t('rules.4')) + '</p><p>' + t('rules.5') + '</p><div class="sc-rrow">' + ex('v-spin-1') + '</div><p>' + t('rules.6') + '</p></div>';
  }
  function phoneModal(v) {
    if (!sc.guide) return '';
    return '<div class="modal-bg" data-act="sc-guide"><div class="modal sc-modal"><div class="sc-mscroll"><h3>' + t('name') + '</h3>' + rules(v) +
      (v.canEnd && v.phase === 'play' ? '<button class="btn ghost sc-endbtn" data-act="sc-endgame">' + (sc.endAsk ? t('end.ask') : t('end.hostBtn')) + '</button>' : '') +
      '</div><button class="btn ghost" data-act="sc-guide">' + I18N.t('close') + '</button></div></div>';
  }
  function optsRow(attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  // minutes for the lobby, from the sim (docs/games/spin.md): a hand runs about 2.6 min plus 0.45 a player at a real table
  const minutes = (hands, n) => Math.max(3, Math.round(hands * (2.6 + 0.45 * Math.max(2, n))));
  function lobbyOptsHTML(v, attr) {
    const E = T(), o = Object.assign({}, E ? E.DEFAULTS : { hands: 2, turnSec: 20, pileOn: 1 }, v.scOpts || {});
    o.pileOn = o.pileOn ? 1 : 0;
    const n = (v.claims || []).length || 4, big = n >= 6;   // 6–8 players play at most 2 hands (engine CAP7): no 3 to pick
    if (big && o.hands > 2) o.hands = 2;
    return '<div class="pk-opts">' +
      optsRow(attr, 'hands', t('opt.hands'), big ? [[1, '1'], [2, '2']] : [[1, '1'], [2, '2'], [3, '3']], o) + (big ? '<p class="hint sc-cap">' + t('opt.handsCap') + '</p>' : '') +
      optsRow(attr, 'turnSec', t('opt.turnSec'), [[15, t('opt.sec', { n: 15 })], [20, t('opt.sec', { n: 20 })], [30, t('opt.sec', { n: 30 })], [0, t('opt.off')]], o) +
      optsRow(attr, 'pileOn', t('opt.pileOn'), [[1, t('opt.on')], [0, t('opt.off')]], o) +
      '<p class="hint sc-min">' + t('minutes', { n: minutes(o.hands, n) }) + '</p></div>';
  }

  /* ---------- big screen ---------- */
  function logRow(v, e) {
    const x = e.p || {};
    return '<li>' + (x.name ? av(x.name, 'sm') : '') + '<span class="sc-lt">' + I18N.msg(e) + '</span>' + (x.card ? ART().card(x.card, { cls: 'xs' }) : '') + '</li>';
  }
  function tvHTML(v) {
    sprite();
    if (v.phase === 'over') { const h = '<main class="sc-tv over">' + endHTML(v, true) + '</main>'; sc.warm = true; return h; }
    const st = v.stage, s = status(v, true), end = (v.receivedAt || Date.now()) + (v.ms || 0), lv = v.players.filter(p => !p.gone && p.count);
    let clock = null;
    if (v.ms != null && v.msTotal && !v.beat) {
      if (st === 'turn') clock = { end, total: v.msTotal, zero: v.pending ? t('tv.clock.take', { name: v.turn, n: v.pending }) : v.drew ? t('tv.clock.keep', { name: v.turn }) : t('tv.clock.turn', { name: v.turn }), scope: 'round' };
      else if (st === 'spin') clock = { end, total: v.msTotal, zero: t('tv.clock.pass', { done: lv.filter(p => p.passed).length, of: lv.length }), scope: 'round' };
      else if (st === 'board') clock = { end, total: v.msTotal, zero: t('clock.next'), scope: 'round' };
    }
    const n = v.players.length;
    const table = st === 'board' ? '<div class="sc-ttable sc-tboard">' + boardHTML(v, true) + '</div>' :
      '<div class="sc-ttable n' + n + '">' + doorHTML(v, true) + deckHTML(v) + v.players.map((p, i) => seatHTML(v, p, ovalXY(i, n), true)).join('') + '</div>';
    const logs = (v.log || []).filter(e => e && e.k && !/\.(deal|start|tumble)$/.test(e.k)).slice(-8).reverse();
    return '<main class="sc-tv st-' + st + '">' +
      '<div class="sc-thead"><span class="sc-hands">' + dots(v) + '<b>' + t('hand.of', { n: v.handNo, of: v.hands }) + '</b></span><div class="sc-tst' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b></div></div>' +
      '<div class="sc-tbody">' + table + '<aside class="sc-tlog"><h4>' + t('tv.log') + '</h4><ol>' + (logs.length ? logs.map(e => logRow(v, e)).join('') : '<li class="none">' + t('tv.logEmpty') + '</li>') + '</ol></aside></div>' +
      K().tvClock(clock) + '</main>';
  }

  /* ---------- moments: flights, stickers, sound ---------- */
  function q(root, sel) { return document.querySelector(root + ' ' + sel); }
  const seatEl = (root, n) => document.querySelector(root + ' [data-seat="' + (window.CSS && CSS.escape ? CSS.escape(n) : n) + '"]');
  function fly(from, to, html, o) {
    o = o || {};
    if (!from || !to || calm()) return;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(); if (!a.width || !b.width) return;
    const f = document.createElement('div'); f.className = 'sc-fly' + (o.cls ? ' ' + o.cls : ''); f.innerHTML = html; document.body.appendChild(f);
    const w = o.w || 60, h = o.h || 84;
    f.style.width = w + 'px'; f.style.height = h + 'px';
    const x0 = a.left + a.width / 2 - w / 2, y0 = a.top + a.height / 2 - h / 2, x1 = b.left + b.width / 2 - w / 2, y1 = b.top + b.height / 2 - h / 2;
    const r0 = o.r0 || 0, r1 = o.r1 || 0;
    f.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) rotate(' + r0 + 'deg) scale(' + (o.s0 || 0.7) + ')', opacity: 1 },
      { transform: 'translate(' + (x0 + x1) / 2 + 'px,' + (Math.min(y0, y1) - (o.arc == null ? 30 : o.arc)) + 'px) rotate(' + (r0 + r1) / 2 + 'deg) scale(1)', opacity: 1, offset: 0.5 },
      { transform: 'translate(' + x1 + 'px,' + y1 + 'px) rotate(' + r1 + 'deg) scale(' + (o.s1 || 1) + ')', opacity: o.fade ? 0 : 1 }], { duration: o.ms || 450, delay: o.delay || 0, easing: 'cubic-bezier(.25,.9,.35,1)', fill: 'both' }).onfinish = () => f.remove();
  }
  // a dark pill on a seat (or the door), kept 8 px inside the panel
  function sticker(el, text, cls) {
    if (!el) return;
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const s = document.createElement('div'); s.className = 'sc-stk' + (cls ? ' ' + cls : ''); s.innerHTML = text;
    s.style.top = (r.top + r.height * 0.35) + 'px'; s.style.left = '-999px'; document.body.appendChild(s);
    const box = (el.closest('.pk-ph, .sc-tv') || document.body).getBoundingClientRect(), w = s.offsetWidth, L = Math.max(0, box.left) + 8, R = Math.min(innerWidth, box.right) - 8;
    s.style.left = Math.max(L + w / 2, Math.min(R - w / 2, r.left + r.width / 2)) + 'px';
    setTimeout(() => s.remove(), 1700);
  }
  function splash(text, tv) {
    if (calm()) return;
    const host = document.querySelector(tv ? '.sc-tv' : '.pk-ph.sc'); if (!host) return;
    const r = host.getBoundingClientRect(), s = document.createElement('div'); s.className = 'sc-splash' + (tv ? ' tv' : ''); s.innerHTML = '<b>' + text + '</b>';
    s.style.left = (r.left + r.width / 2) + 'px'; s.style.top = (r.top + r.height * 0.42) + 'px'; s.style.maxWidth = (r.width - 16) + 'px';
    document.body.appendChild(s); setTimeout(() => s.remove(), 1800);
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, root = tv ? '.sc-tv' : '.pk-ph.sc';
    const buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const at = (ms, f) => setTimeout(f, ms);
    const handEl = () => q(root, '.sc-hand');
    const fromOf = n => (!tv && n === v.me ? handEl() : seatEl(root, n));
    evs.forEach(e => {
      if (e.type === 'deal') { if (loud) { A.sfx('shuffle', 0.5); at(350, () => A.sfx('deal', 0.6)); } }
      else if (e.type === 'turn') {
        if (!tv && e.who === v.me) { A.sfx('yourturn', 0.6); buzz([50, 40, 50]); }
      }
      else if (e.type === 'play') {
        const mine = !tv && e.by === v.me, k = kindOf(e.card);
        if (loud || mine) A.sfx('snap', 0.7);
        at(10, () => fly(fromOf(e.by), q(root, '.sc-pile'), ART().card(e.card), { w: tv ? 96 : 60, h: tv ? 134 : 84, r0: -12, r1: 4, ms: 420, s0: mine ? 1 : 0.5 }));
        if (k === 'heap' || k === 'over') {
          const to = nextOf(v, e.by) || '', lvl = e.pending >= 8 ? 2 : 1;
          at(420, () => {
            if (loud || to === v.me) A.sfx(k === 'over' ? 'erupt' : 'thump', 0.7);
            sticker(seatEl(root, to) || q(root, '.sc-pile'), e.pending > (k === 'over' ? 5 : 3) ? t('stk.pile', { n: e.pending }) : t('stk.take', { n: e.pending }), 'pen');
            if (tv && CT) CT.shake(lvl, false); else if (!tv && to === v.me && CT) { CT.shake(lvl, true); buzz([80]); }
            if (k === 'over' && CT) CT.slam(q(root, '.sc-pile'), 2);
          });
        } else if (isWild(e.card)) { at(420, () => { if (loud) A.sfx('fizz', 0.35); }); }
      }
      else if (e.type === 'skip') {
        at(430, () => { if (loud || e.who === v.me) A.sfx('skip', 0.6); sticker(seatEl(root, e.who) || handEl(), t('stk.skip'), 'skip'); if (!tv && e.who === v.me && CT) { CT.shake(1, true); buzz([60]); } else if (tv && CT) CT.shake(1, false); });
      }
      else if (e.type === 'spin') {
        at(430, () => { if (loud) A.sfx('reverse', 0.6); sticker(q(root, '.sc-door'), t('stk.spin'), 'sc-spin'); });
      }
      else if (e.type === 'passed') { if (tv) A.sfx('tick', 0.4); else if (e.who === v.me) A.sfx('chip', 0.4); }
      else if (e.type === 'tumble') {
        if (loud) A.sfx('shuffle', 0.6);
        (e.moves || []).forEach((m, i) => {
          const from = fromOf(m.from), to = fromOf(m.to);
          const face = !tv && v.swap && m.from === v.me ? ART().card(v.swap.gave) : !tv && v.swap && m.to === v.me ? ART().card(v.swap.got) : ART().back();
          at(80 + i * 60, () => fly(from, to, face, { w: tv ? 70 : 46, h: tv ? 98 : 64, r0: -20, r1: 20 * v.dir, ms: 700, arc: 50, s0: 0.8 }));
        });
        if (!tv && v.swap) at(900, () => A.sfx('flip', 0.4));
      }
      else if (e.type === 'draw') {
        if (e.n && (loud || e.who === v.me)) A.sfx('draw', 0.45);
        if (e.n) at(10, () => fly(q(root, '.sc-deck'), fromOf(e.who), ART().back(), { w: tv ? 60 : 40, h: tv ? 84 : 56, ms: 420, arc: 20, s1: 0.8 }));
      }
      else if (e.type === 'take') {
        const me = !tv && e.who === v.me, n = e.n || 0, lvl = n >= 10 ? 3 : n >= 6 ? 2 : 1;
        for (let i = 0; i < Math.min(n, 8); i++) at(i * 70, () => fly(q(root, '.sc-deck'), fromOf(e.who), ART().back(), { w: tv ? 60 : 40, h: tv ? 84 : 56, ms: 460, arc: 26, s1: 0.8 }));
        at(200, () => {
          if (loud || me) A.sfx(lvl === 3 ? 'megaBoom' : lvl === 2 ? 'explode' : 'draw', lvl === 3 ? 0.55 : 0.6);
          if (CT) CT.shake(lvl, me);
          if (me) buzz(lvl === 3 ? [300, 100, 300] : [120]);
          if (lvl >= 2) splash(me ? t('splash.pileMe', { n }) : t('splash.pile', { name: e.who, n }), tv);
          else sticker(seatEl(root, e.who) || handEl(), t('stk.take', { n }), 'pen');
        });
      }
      else if (e.type === 'last') { at(500, () => { if (loud || e.who === v.me) A.sfx('blip', 0.5); sticker(seatEl(root, e.who) || handEl(), t('stk.last'), 'last'); }); }
      else if (e.type === 'timeup') { at(0, () => sticker(seatEl(root, e.who) || handEl(), t('stk.slow'), 'slow')); }
      else if (e.type === 'out') {
        const me = !tv && e.who === v.me;
        at(500, () => {
          if (me) { A.sfx('chipsWin', 0.7); if (CT) CT.confetti(70); buzz([80, 40, 80, 40, 200]); } else if (loud) { A.sfx('win', 0.5); if (tv && CT) CT.confetti(60); }
        });
      }
      else if (e.type === 'board') { if (loud) A.sfx('chips', 0.5); }
      else if (e.type === 'ready') { if (tv) A.sfx('tick', 0.3); }
      else if (e.type === 'reshuffle') { if (loud) A.sfx('shuffle', 0.4); }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        at(400, () => { if (won || tv) { A.sfx('win', 0.7); if (CT) CT.confetti(won ? 110 : 80); } else if (loud) A.sfx('chips', 0.5); if (won) buzz([100, 50, 100, 50, 300]); });
      }
    });
  }

  /* ---------- taps ---------- */
  function nope(el) { if (!el) return; el.classList.remove('sc-no'); void el.offsetWidth; el.classList.add('sc-no'); K().sfx('nope', 0.25); }
  function put(v, ctx, c, load) {
    if (!c || v.playable.indexOf(c) < 0) return;
    if (isWild(c) && !load) { sc.pick = true; ctx.render(); return; }
    sc.sel = null; sc.pick = false;
    ctx.send({ type: 'play', card: c, color: isWild(c) ? load : undefined });
  }
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'sc-guide') { sc.guide = !sc.guide; ctx.render(); return; }
    if (a === 'sc-endgame') { if (!sc.endAsk) { sc.endAsk = 1; ctx.render(); setTimeout(() => { sc.endAsk = 0; ctx.render(); }, 4000); } else { sc.guide = false; ctx.send({ type: 'endgame' }); } return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'sc-ready') { K().sfx('knock', 0.4); ctx.send({ type: 'ready' }); return; }
    if (v.beat) return;
    if (a === 'sc-card') {
      const c = el.dataset.c;
      if (v.stage === 'spin' && !v.myPass) { sc.sel = c; K().sfx('tick', 0.4); ctx.render(); return; }
      if (!v.myTurn) return;
      if (v.playable.indexOf(c) < 0) { nope(el); return; }
      if (sc.sel === c) { if (isWild(c)) { sc.pick = !sc.pick; ctx.render(); return; } put(v, ctx, c); return; }
      sc.sel = c; sc.pick = isWild(c); K().sfx('tick', 0.4); ctx.render(); return;
    }
    if (a === 'sc-load') { put(v, ctx, sc.sel, el.dataset.load); return; }
    if (a === 'sc-put') { put(v, ctx, sc.sel); return; }
    if (a === 'sc-draw') { if (!v.myTurn) return; sc.sel = null; sc.pick = false; ctx.send({ type: 'draw' }); return; }
    if (a === 'sc-keep') { if (!v.myTurn) return; sc.sel = null; ctx.send({ type: 'keep' }); return; }
    if (a === 'sc-pass') { if (v.stage !== 'spin' || v.myPass || !sc.sel) return; ctx.send({ type: 'pass', card: sc.sel }); return; }
  }

  window.SpinCycleUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: () => rules(null),
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first) => { const L0 = sc.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); sc.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording (REC=spinphone): "you" play through the real taps
    recGap: 1600,
    recGapFor: (S, m) => (m.type === 'play' && m.card && m.card[0] === 'x' ? 2400 : 1600),
    recTap(m) {
      const qq = s => document.querySelector('.pk-ph.sc ' + s), tap = s => { const e = qq(s); if (e) e.click(); return !!e; };
      if (m.type === 'play') { tap('[data-act=sc-card][data-c="' + m.card + '"]'); setTimeout(() => { if (m.color) tap('[data-act=sc-load][data-load="' + m.color + '"]'); else tap('[data-act=sc-put]'); }, 700); return true; }
      if (m.type === 'pass') { tap('[data-act=sc-card][data-c="' + m.card + '"]'); setTimeout(() => tap('[data-act=sc-pass]'), 600); return true; }
      if (m.type === 'draw') return tap('[data-act=sc-draw]');
      if (m.type === 'keep') return tap('[data-act=sc-keep]');
      if (m.type === 'ready') return tap('[data-act=sc-ready]');
      return false;
    }
  };
})();
