/* Thumbs Down: the phone and the big screen. A Roman arena drawn as floor mosaic: flat shapes, one dark ring of stones,
   limestone ground, the sand oval in the middle (games/thumbs/art.js). Design: docs/games/thumbs.md.
   Phone (D11 zones): the top strip (who is still in, by role; Rules) · the status line · the table (everyone round the sand,
     me at the bottom; life, cards and hero on each seat; the deck, the last play and the crowd's vote on the plate in the
     middle; a Sword flies from the striker to the target, §4d) · my bar (hold to see my role; my hero and reach) · my hand
     (five cards at most, oldest on the left) · the button row ([💬] [End turn ◔] [Strike], or [Down ◔] [Spare]).
   Big screen: the same table, larger, with the play-by-play in a side column and the clock plate bottom centre (D12).
     It is a spectator: its view has no hidden roles, hands or thumbs until they are public.
   Every string is in strings.js (D13). The shell routes data-act="td-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const T = () => window.ThumbsDown;
  const ART = () => window.ThumbsArt;
  const t = I18N.scope('thumbs');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  const td = { sel: null, target: null, selKey: '', peek: false, peekKey: '', peekT: 0, guide: false, endAsk: 0, seen: 0, ctx: null, v: null, drop: null };
  const since = (v, ago) => (ago || 0) + (Date.now() - (v.receivedAt || Date.now()));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const meOf = v => v.players.find(p => p.name === v.me);
  const pOf = (v, n) => v.players.find(p => p.name === n);
  const who = (v, n, tv) => (n === v.me && !tv ? t('you') : esc(n));
  const whoLc = (v, n, tv) => (n === v.me && !tv ? t('you.lc') : esc(n));
  const andList = l => (l.length < 2 ? l.join('') : t('and', { a: l.slice(0, -1).join(', '), b: l[l.length - 1] }));
  const av = (n, s) => K().av(n, s);
  const icon = (k, cls) => ART().icon(k, cls);
  const kindOf = c => (c ? String(c)[0] : null);
  const ROLE_ORDER = { emp: 0, guard: 1, rebel: 2, usurper: 3 };
  function sprite() { if (typeof document === 'undefined' || document.getElementById('td-sprite') || !ART()) return; const d = document.createElement('div'); d.innerHTML = ART().sprite(); document.body.appendChild(d.firstChild); }
  const aliveN = v => v.players.filter(p => !p.out).length;
  const showdown = v => v.phase === 'play' && v.stage !== 'deal' && aliveN(v) <= 2;
  const VERD = { flip: 120, step: 90, tally: 1150, stamp: 1650 };   // the verdict's beat (§5b): thumbs turn, the tally, the stamp
  const verdictDone = v => v.stage === 'verdict' && since(v, v.stageAgo) >= VERD.stamp;

  // until the stamp lands, the fallen look as they did when they fell: not out, no role, the old counts, no log line
  // (§5c: nothing spoils the verdict before the thumbs have turned)
  // whoever draws the verdict before its stamp books one redraw for the stamp moment, so it lands (a reload too)
  function arm(v, re) {
    if (!re || typeof setTimeout === 'undefined') return;
    const key = v.turns + '|' + (v.verdict && v.verdict.who), left = VERD.stamp - since(v, v.stageAgo) + 40;
    if (td.armKey === key + re.name) return; td.armKey = key + re.name;
    setTimeout(() => { td.armKey = null; re(); }, Math.max(0, left));
  }
  function shownView(v, re) {
    if (v.phase !== 'play' || v.stage !== 'verdict' || !v.verdict || verdictDone(v)) return v;
    arm(v, re);
    const vd = v.verdict, w = Object.assign({}, v);
    w.players = v.players.map(p => (p.name === vd.who ? Object.assign({}, p, { out: false, alive: true, life: 0, role: p.name === v.emp ? p.role : null }) : p));
    if (!vd.spared && vd.role && vd.role !== 'emp' && v.counts) w.counts = { all: v.counts.all, left: Object.assign({}, v.counts.left, { [vd.role]: v.counts.left[vd.role] + 1 }) };
    const L = (v.log || []).slice(); while (L.length && /log\.(out|outNoVote|spared)$/.test(String(L[L.length - 1].k || ''))) L.pop(); w.log = L;
    return w;
  }
  const coupN = v => { const E = T(); return E && E.TUNE && v && v.players ? E.TUNE.coupMax[v.players.length] || 0 : 0; };
  const nextOf = v => { const n = v.players.length, i = v.players.findIndex(p => p.name === v.turn); for (let k = 1; k < n; k++) { const p = v.players[(i + k) % n]; if (!p.out) return p.name; } return null; };

  /* ---------- my selection while it is my turn: a card, and for a Sword a target ---------- */
  function selOf(v) {
    const key = v.game + ':' + v.turnNo;
    if (!v.myTurn || td.selKey !== key) { td.selKey = key; td.sel = null; td.target = null; }
    if (td.sel && v.hand.indexOf(td.sel) < 0) { td.sel = null; td.target = null; }
    if (td.target) { const p = pOf(v, td.target); if (!p || p.out || !p.reach) td.target = null; }
    if (kindOf(td.sel) === 's' && !td.target) { const r = inReach(v); if (r.length === 1) td.target = r[0].name; }
    return { card: td.sel, kind: kindOf(td.sel), target: td.target };
  }
  const inReach = v => v.players.filter(p => p.reach && !p.out && p.name !== v.me);

  /* ---------- the top strip: who is still in, by role (public totals) ---------- */
  function counts(v, tv) {
    const c = v.counts; if (!c) return '<span class="td-counts"></span>';
    const empOut = (pOf(v, v.emp) || {}).out;
    const one = (r, n, all) => '<span class="td-ct r-' + r + (n ? '' : ' none') + '" title="' + esc(t('left.' + r, { n })) + '">' + icon(r) + '<b>' + n + (tv ? '<small>/' + all + '</small>' : '') + '</b></span>';
    return '<span class="td-counts' + (tv ? ' tv' : '') + '">' +
      '<span class="td-ct r-emp' + (empOut ? ' none' : '') + '" title="' + esc(t('left.emp')) + '">' + icon('emp') + '</span>' +
      one('guard', c.left.guard, c.all.guard) + one('rebel', c.left.rebel, c.all.rebel) + (c.all.usurper ? one('usurper', c.left.usurper, c.all.usurper) : '') + '</span>';
  }

  /* ---------- the status line ---------- */
  function status(v, tv) {
    const st = v.stage, me = !tv && v.me;
    if (st === 'deal') return { a: t('st.deal') };
    if (st === 'turn') {
      if (me && v.myTurn) return { a: t('st.me'), cls: 'me' };
      return { a: t('st.other', { name: v.turn }) };
    }
    if (st === 'thumbs') return me && v.fallen === v.me ? { a: t('st.thumbsMe'), cls: 'fall' } : { a: t('st.thumbs', { name: v.fallen }), cls: 'vote' };
    if (st === 'verdict' && v.verdict) {
      const vd = v.verdict, mine = me && vd.who === v.me;
      if (!verdictDone(v)) return { a: t('pl.fell', { name: vd.who }) };
      if (vd.spared) return { a: mine ? t('st.spareMe') : t('st.spared', { name: vd.who }), cls: 'ok' };
      return { a: mine ? t('st.outMe') : t('st.out', { name: vd.who }), cls: 'lost' };
    }
    return { a: '' };
  }

  /* ---------- the table: seats round the sand, me at the bottom ---------- */
  const se = (c, k) => Math.sign(c) * Math.pow(Math.abs(c), k);
  function seatXY(k, n, tv) {
    if (!tv && n >= 8) return rectXY(k, n);
    const a = Math.PI / 2 + (k / n) * Math.PI * 2, ex = tv ? 0.62 : 0.6;
    return { x: 50 + se(Math.cos(a), ex) * (tv ? 43 : 41), y: (tv ? 47 : 50) + se(Math.sin(a), ex) * (tv ? 38 : 41) };
  }
  // 8 on a phone: seats spaced evenly along a rectangle's edge, me at bottom centre (§4b: no two neighbours squeeze)
  function rectXY(k, n) {
    const W = 272, H = 214, P = 2 * (W + H);
    const legs = [[W / 2, t => [W / 2 - t, H]], [H, t => [0, H - t]], [W, t => [t, 0]], [H, t => [W, t]], [W / 2, t => [W - t, H]]];
    let r = (k / n) * P, xy = [W / 2, H];
    for (const [len, f] of legs) { if (r <= len) { xy = f(r); break; } r -= len; }
    return { x: 10 + (xy[0] / W) * 80, y: 12 + (xy[1] / H) * 76 };
  }
  function lifeHTML(p) {
    if (p.out) return '<span class="td-life out"><i class="td-rtag r-' + esc(p.role || '') + '">' + (p.role ? t('role.' + p.role) : t('seat.out')) + '</i></span>';
    if (p.max > 6) return '<span class="td-life num"><i class="on"></i><b>' + p.life + '</b><small>/' + p.max + '</small></span>';
    let h = ''; for (let i = 0; i < p.max; i++) h += '<i class="' + (i < p.life ? 'on' : '') + '"></i>';
    return '<span class="td-life' + (p.life <= 1 ? ' low' : '') + '">' + h + '</span>';
  }
  // what the last play did to this seat: a −1, a block, a heal (fades by itself: the delay is how long ago it happened)
  function fxFor(v, name) {
    const L = v.last; if (!L || v.lastAgo == null) return '';
    const ago = since(v, v.lastAgo), at = L.k === 's' ? 520 : L.k === 'l' ? 380 : 0;
    let cls = '', txt = '';
    if (L.k === 's' && L.to === name) { if (L.blocked) { cls = 'blk'; txt = icon('shield') + (L.blocked > 1 ? '<b>×2</b>' : ''); } else { cls = 'hit'; txt = '<b>−1</b>'; } }
    else if (L.k === 'l') { if ((L.hits || []).indexOf(name) >= 0) { cls = 'hit'; txt = '<b>−1</b>'; } else if ((L.blocks || []).indexOf(name) >= 0) { cls = 'blk'; txt = icon('shield'); } else if ((L.safe || []).indexOf(name) >= 0) { cls = 'safe'; txt = icon('tamer'); } }
    else if (L.k === 'b' && L.by === name) { cls = 'heal'; txt = '<b>+' + L.n + '</b>'; }
    if (!cls) return '';
    return '<i class="td-fx ' + cls + '" data-key="fx' + L.at + '-' + esc(name) + '" style="' + dl(at - ago) + '">' + txt + '</i>';
  }
  function seatHTML(v, p, k, n, o) {
    const q = seatXY(k, n, o.tv), me = p.name === v.me && !o.tv;
    const aim = o.aim && p.reach && !p.out && p.name !== v.me, tgt = aim && td.target === p.name;
    const reachHint = o.reachShow && p.reach && !p.out && p.name !== v.me;
    const done = (v.stage === 'deal' || (v.stage === 'thumbs' && !v.beat)) && p.done && !p.fallen;
    const tok = v.stage === 'verdict' && p.thumb != null ? '<i class="td-tok ' + (p.thumb ? 'up' : 'down') + '" data-key="tk' + v.turns + '-' + esc(p.name) + '" style="' + dl(VERD.flip + k * VERD.step - since(v, v.stageAgo)) + '">' + icon(p.thumb ? 'up' : 'down') + '</i>' : '';
    const cls = (me ? ' me' : '') + (p.turn ? ' turn' : '') + (p.out ? ' out' : '') + (p.gone ? ' gone' : '') + (aim ? ' aim' : '') + (tgt ? ' tgt' : '') + (reachHint ? ' inreach' : '') + (p.fallen ? ' fallen' : '') + (p.name === v.emp ? ' emp' : '');
    return '<div class="td-seat' + cls + '" data-key="s-' + esc(p.name) + '" data-pname="' + esc(p.name) + '" style="left:' + q.x.toFixed(1) + '%;top:' + q.y.toFixed(1) + '%"' +
      (aim ? ' data-act="td-aim" data-n="' + esc(p.name) + '" role="button"' : '') + '>' +
      '<span class="td-av">' + av(p.name, o.tv ? 'lg' : 'md') + (p.name === v.emp ? icon('emp', 'td-laurel') : '') +
      (p.hero ? '<i class="td-hb" title="' + esc(t('hero.' + p.hero)) + '">' + icon(p.hero) + '</i>' : '') +
      (!p.out && v.stage !== 'deal' ? '<i class="td-cnt">' + p.count + '</i>' : '') +
      (done ? '<i class="td-ok">✓</i>' : '') + tok + fxFor(v, p.name) + '</span>' +
      '<b class="td-nm">' + (p.gone ? '<s>' + who(v, p.name, o.tv) + '</s>' : who(v, p.name, o.tv)) + '</b>' + (o.tv && p.hero ? '<small class="td-hn">' + t('hero.' + p.hero) + '</small>' : '') + (p.out && !o.tv && p.name === v.me ? '' : lifeHTML(p)) + '</div>';
  }
  // the Sword flies from the striker toward the target and stays beside them a moment (§4d)
  function flyHTML(v, pos, tv) {
    const L = v.last; if (!L || L.k !== 's' || v.lastAgo == null || v.stage !== 'turn') return '';
    const a = pos[L.by], b = pos[L.to]; if (!a || !b) return '';
    const x1 = b.x + (50 - b.x) * 0.3, y1 = b.y + (50 - b.y) * 0.3;
    const deg = Math.atan2((y1 - a.y) * 0.8, x1 - a.x) * 180 / Math.PI + 50;
    return '<i class="td-fly' + (L.blocked ? ' blk' : '') + '" data-key="fly' + L.at + '" style="--x0:' + a.x.toFixed(1) + '%;--y0:' + a.y.toFixed(1) + '%;--x1:' + x1.toFixed(1) + '%;--y1:' + y1.toFixed(1) + '%;--r:' + deg.toFixed(0) + 'deg;' + dl(-since(v, v.lastAgo)) + '">' + icon('sword') + '</i>';
  }
  function tableHTML(v, tv) {
    const n = v.players.length, mi = tv ? -1 : v.players.findIndex(p => p.name === v.me), base = mi < 0 ? 0 : mi;
    const sel = !tv && v.myTurn ? selOf(v) : { kind: null };
    const aim = !tv && v.myTurn && v.swordsLeft > 0 && v.hand.some(c => kindOf(c) === 's');
    const pos = {}; v.players.forEach((p, i) => { pos[p.name] = seatXY((i - base + n) % n, n, tv); });
    return '<div class="td-table n' + n + (tv ? ' tv' : '') + (aim ? ' aiming' : '') + (showdown(v) ? ' sd' : '') + '">' +
      '<div class="td-ring" aria-hidden="true">' + ART().ring() + '</div>' + plateHTML(v, tv, sel) +
      v.players.map((p, i) => seatHTML(v, p, (i - base + n) % n, n, { tv, aim, reachShow: !tv && v.myTurn && sel.kind === 's' })).join('') + flyHTML(v, pos, tv) + '</div>';
  }

  /* ---------- the plate in the middle: the deck, the last play, the crowd ---------- */
  const cardMini = (c, cls) => '<span class="td-mini k-' + kindOf(c) + (cls ? ' ' + cls : '') + '">' + icon({ s: 'sword', h: 'shield', b: 'bread', l: 'lions' }[kindOf(c)]) + '</span>';
  function hintOf(v, sel) {
    const me = meOf(v) || {};
    if (td.drop && Date.now() - td.drop.at < 3500 && td.drop.key === v.game + ':' + v.turnNo) return t('drop', { n: td.drop.n });
    if (!sel.kind) return v.hand.length ? t('hint.play') : t('empty.hand');
    if (sel.kind === 's') return v.swordsLeft <= 0 ? t('hint.used') : !inReach(v).length ? t('hint.noTarget') : t('hint.target');
    if (sel.kind === 'h') return t('hint.shield');
    if (sel.kind === 'b') return me.life >= me.max ? t('hint.full') : t('hint.bread', { n: Math.min(me.max - me.life, v.hero === 'medic' ? 2 : 1) });
    if (sel.kind === 'l') return t('hint.lions');
    return '';
  }
  function plateHTML(v, tv, sel) {
    const st = v.stage, el = since(v, v.stageAgo);
    let h = '';
    if (st === 'deal') {
      const c = v.counts ? v.counts.all : {};
      h = '<b class="td-empname">' + icon('emp') + '<span>' + t('pl.emp', { name: v.emp }) + '</span></b><ul class="td-split">' + ['guard', 'rebel', 'usurper'].filter(r => c[r]).map(r => '<li class="r-' + r + '">' + icon(r) + '<span>' + t('left.' + r, { n: c[r] }) + '</span></li>').join('') + '</ul>';
    } else if (st === 'turn') {
      const L = v.last, lions = L && L.k === 'l' ? '<span class="td-roar" data-key="roar' + L.at + '" style="' + dl(-since(v, v.lastAgo)) + '">' + icon('lions') + '</span>' : '';
      h = '<div class="td-pile"><span class="td-deck">' + icon('back') + '<b>' + v.deck + '</b></span>' + (v.discardTop ? cardMini(v.discardTop, 'disc') : '<span class="td-mini empty"></span>') + lions + '</div>' +
        (showdown(v) ? '<small class="td-sd">' + t('st.showdown') + '</small>' : !tv && v.myTurn ? '<small class="td-hint">' + hintOf(v, sel) + '</small>' : '');
    } else if (st === 'thumbs') {
      h = '<span class="td-fallen">' + av(v.fallen, tv ? 'xl' : 'lg') + '</span>' +
        '<span class="td-crowd">' + icon('up', 'td-cu') + '<b>' + (v.beat ? t('wait.all') : tv ? t('pl.fell', { name: v.fallen }) : t('pl.votes', { n: v.votesIn })) + '</b>' + icon('down', 'td-cd') + '</span>';
    } else if (st === 'verdict' && v.verdict) {
      const vd = v.verdict;
      h = '<span class="td-fallen' + (verdictDone(v) && !vd.spared ? ' gone' : '') + '">' + av(vd.who, tv ? 'xl' : 'lg') + '</span>' +
        (vd.voted ? '<span class="td-tally" style="' + dl(VERD.tally - el) + '"><b class="up">' + icon('up') + vd.ups + '</b>' + (vd.bonus ? '<b class="fav" title="' + esc(t('pl.bonus')) + '">+' + icon('fav') + vd.bonus + '</b>' : '') + '<b class="down">' + icon('down') + vd.downs + '</b></span>' : '<small class="td-novote">' + t('pl.noVote') + '</small>') +
        '<b class="td-stamp ' + (vd.spared ? 'ok' : 'no') + '" style="' + dl((vd.voted ? VERD.stamp : 500) - el) + '">' + (vd.spared ? t('pl.spared') : t('pl.out')) +
        (!vd.spared && vd.role ? ' · ' + t('role.' + vd.role) : '') + '</b>';
    }
    return '<div class="td-plate st-' + st + '">' + h + '</div>';
  }

  /* ---------- my bar: the held role card, my hero, my reach ---------- */
  function cardFace(v) {
    const r = v.role;
    return '<div class="td-cf r-' + r + '">' + icon(r, 'td-cfart') + '<h3>' + t('role.' + r) + '</h3><p class="td-cfl">' + (r === 'usurper' && coupN(v) >= 2 ? t('goal.coup', { n: coupN(v) }) : t('goal.' + r) + (r === 'rebel' && coupN(v) >= 2 ? ' ' + t('goal.rebelCoup') : '')) + '</p>' +
      (v.hero ? '<div class="td-cfh">' + icon(v.hero) + '<p><b>' + t('hero.' + v.hero) + '</b>' + t('skill.' + v.hero) + '</p></div>' : '') + '</div>';
  }
  function mineHTML(v) {
    const me = meOf(v); if (!me || !v.role) return '';
    const big = v.stage === 'deal' && !v.seen;
    if (me.out) return '<div class="td-bar"><div class="td-mine out r-' + v.role + '">' + icon(v.role, 'td-back') + '<b data-fit>' + t('my.out', { role: t('role.' + v.role) }) + '</b></div>' +
      (v.hero ? '<div class="td-me-h">' + icon(v.hero) + '<span><b>' + t('hero.' + v.hero) + '</b><small>' + t('skill.' + v.hero) + '</small></span></div>' : '') + '</div>';
    return '<div class="td-bar"><div class="td-mine' + (big ? ' call' : '') + (td.peek ? ' open' : '') + '" data-act="td-peek">' + icon('back', 'td-back') + '<b data-fit>' + (td.peek ? t('my.close') : big ? t('my.peekBig') : t('my.peek')) + '</b></div>' +
      (v.hero ? '<div class="td-me-h">' + icon(v.hero) + '<span><b>' + t('hero.' + v.hero) + '</b><small>' + t('skill.' + v.hero) + '</small></span></div>' : '') +
      (v.hero === 'archer' ? '' : '<span class="td-reach">' + t('my.reach', { n: v.reach }) + '</span>') + '</div>';
  }
  const openCard = v => (td.peek && v.role ? '<div class="td-open" data-act="td-peek">' + cardFace(v) + '</div>' : '');

  /* ---------- my hand: oldest on the left (it goes first when the hand is full) ---------- */
  function handHTML(v) {
    const me = meOf(v); if (!me) return '';
    if (me.out) return '<div class="td-hand none"><span>' + t('wait.out') + '</span></div>';
    if (!v.hand.length) return '<div class="td-hand none"><span>' + t('empty.hand') + '</span></div>';
    const can = v.myTurn && v.stage === 'turn' && !v.beat, sel = can ? selOf(v) : {};
    return '<div class="td-hand n' + v.hand.length + (can ? ' live' : '') + '">' + v.hand.map(c => {
      const k = kindOf(c), on = sel.card === c, nm = { s: 'sword', h: 'shield', b: 'bread', l: 'lions' }[k];
      return '<' + (can ? 'button' : 'div') + ' class="td-card k-' + k + (on ? ' sel' : '') + '" data-key="c-' + c + '"' + (can ? ' data-act="td-card" data-c="' + c + '"' : '') + '>' +
        icon(nm) + '<b>' + t('card.' + k) + '</b></' + (can ? 'button' : 'div') + '>';
    }).join('') + '</div>';
  }

  /* ---------- the buttons ---------- */
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const st = v.stage, end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clk = zero => (v.ms != null && !v.beat && v.msTotal && st !== 'verdict' ? { end, total: v.msTotal, zero } : null);
    const wait = (txt, zero) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn('<div class="pk-wait-row td-wait"><span data-fit>' + txt + '</span></div>', zero ? clk(zero) : null) + '</div></div>';
    const two = (a, b, zero) => '<div class="pk-turn"><div class="pk-btns td-two">' + A.clockIn(a + b, clk(zero) && Object.assign(clk(zero), { pending: true })) + '</div></div>';
    const one = (b, zero) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn(b, clk(zero) && Object.assign(clk(zero), { pending: true })) + '</div></div>';
    if (v.beat) return wait(t('wait.all'));
    if (st === 'deal') {
      if (!v.seen) return one('<button class="btn timed td-go" data-act="td-seen"><span data-fit>' + t('btn.seen') + '</span></button>', t('clock.deal'));
      const left = v.players.filter(p => !p.done && !p.gone).map(p => p.name);
      return wait(left.length <= 2 ? t('wait.names', { who: left.join(', ') }) : t('wait.seen', { n: left.length }), t('clock.deal'));
    }
    if (st === 'turn') {
      if (!v.myTurn) { const nx = nextOf(v); return wait(nx === v.me ? t('st.thenMe') : t('st.then', { name: nx || '' }), t('clock.turn')); }
      const sel = selOf(v), mine = me;
      let lab = t('btn.play'), ok = false, cls = '';
      if (sel.kind === 's') { lab = t('btn.strike'); ok = v.swordsLeft > 0 && !!sel.target; cls = ''; }
      else if (sel.kind === 'b') { lab = t('btn.eat'); ok = mine.life < mine.max; }
      else if (sel.kind === 'l') { lab = t('btn.release'); ok = true; }
      const icn = sel.kind && sel.kind !== 'h' ? icon({ s: 'sword', b: 'bread', l: 'lions' }[sel.kind], 'td-bi') : '';
      return two('<button class="btn timed ghost td-endt" data-act="td-end"><span data-fit>' + t('btn.end') + '</span></button>',
        '<button class="btn td-playb' + cls + '" data-act="td-play"' + (ok ? '' : ' disabled') + '>' + icn + '<span data-fit>' + lab + '</span></button>', t('clock.turn'));
    }
    if (st === 'thumbs') {
      if (v.fallen === v.me) return wait(t('wait.crowd'), t('clock.thumbs'));
      if (v.myThumb == null) return two('<button class="btn timed td-down" data-act="td-thumb" data-up="0">' + icon('down', 'td-bi') + '<span data-fit>' + t('btn.down') + '</span></button>',
        '<button class="btn td-up" data-act="td-thumb" data-up="1">' + icon('up', 'td-bi') + '<span data-fit>' + t('btn.up') + '</span></button>', t('clock.thumbs'));
      return wait(t('wait.voted', { v: t(v.myThumb ? 'btn.up' : 'btn.down') }), t('clock.thumbs'));
    }
    if (st === 'verdict') return wait(verdictDone(v) ? t('wait.resume') : t('wait.verdict'));
    return '';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    sprite(); td.ctx = ctx; td.v = v; v = shownView(v, ctx && ctx.render ? function phoneRe() { td.ctx && td.ctx.render(); } : null);
    const key = v.phase + ':' + v.stage + ':' + v.turnNo;
    if (td.peekKey !== key) { td.peekKey = key; if (!holding) td.peek = false; }
    if (v.phase === 'over') { td.peek = false; return '<section class="pk-ph td over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn td-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>'; }
    const s = status(v);
    return '<section class="pk-ph td st-' + v.stage + '">' +
      '<div class="td-top">' + counts(v) + '<span class="td-round">' + t('round', { n: v.round || 1 }) + '</span><button class="pk-guide-btn" data-act="td-guide">' + t('land.rules') + '</button></div>' +
      '<div class="td-st' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b></div>' +
      '<div class="td-mid">' + tableHTML(v, false) + openCard(v) + '</div>' +
      mineHTML(v) + handHTML(v) +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }

  /* ---------- the end ---------- */
  function highlights(v, tv) {
    const st = v.stats || {}, names = v.players.map(p => p.name), out = [];
    const best = (key, min) => { let b = null, l = []; names.forEach(n => { const x = (st[n] || {})[key] || 0; if (x < (min || 1)) return; if (b == null || x > b) { b = x; l = [n]; } else if (x === b) l.push(n); }); return b != null && l.length <= 2 ? { l, n: b } : null; };
    const nm = l => andList(l.map(n => who(v, n, tv)));
    const a = best('dmg', 2); if (a) out.push(t('hl.hits', { name: nm(a.l), n: a.n }));
    const b = best('blocks', 2); if (b) out.push(t('hl.blocks', { name: nm(b.l), n: b.n }));
    const R = v.roles || {}, side = r => (r === 'emp' || r === 'guard' ? 'e' : r);
    // the brag: a thumbs up for someone on the other side (the crowd fooled), or a spare that mattered
    const fooled = (v.verdicts || []).find(x => x.voted && R[x.who] !== 'emp' && x.ups.some(u => side(R[u]) !== side(R[x.who])));
    if (fooled) { const u = fooled.ups.filter(x => side(R[x]) !== side(R[fooled.who])); if (u.length <= 2) out.push(t('hl.fooled', { name: nm(u), who: nm([fooled.who]), role: t('role.' + R[fooled.who]) })); }
    const sv = (v.verdicts || []).find(x => x.spared); if (sv) out.push(t('hl.saved', { name: who(v, sv.who, tv), role: t('role.' + R[sv.who]) }));
    const d = best('downs', 2); if (d) out.push(t('hl.thumbs', { name: nm(d.l), n: d.n }));
    const l = best('lions', 2); if (l) out.push(t('hl.lions', { name: nm(l.l), n: l.n }));
    return out.length ? '<ul class="td-hl">' + out.slice(0, tv ? 5 : 3).map(x => '<li>' + x + '</li>').join('') + '</ul>' : '';
  }
  // the falls, in order: who went out (or was spared), whose blow (or whose lions) did it, and how the crowd voted
  function falls(v, tv, el, t0) {
    const K2 = v.kills || [], V = v.verdicts || [], seen = {};
    if (!V.length) return '';
    let out = 0;
    const tally = x => (x.voted ? '<span class="td-ftally"><i class="up">' + icon('up') + x.ups.length + '</i>' + (x.bonus ? '<i class="fav">+' + icon('fav') + x.bonus + '</i>' : '') + '<i class="down">' + icon('down') + x.downs.length + '</i></span>' : '');
    return '<ol class="td-falls' + (V.length >= 5 ? ' many' : '') + '">' + V.map((x, i) => {
      const j = seen[x.who] = (seen[x.who] || 0) + 1, k = K2.filter(y => y.who === x.who)[j - 1] || {};
      const by = k.by ? '<b>' + whoLc(v, k.by, tv) + '</b>' : '?', nm = '<b>' + who(v, x.who, tv) + '</b>';
      const line = x.spared ? t('end.spare', { who: nm }) : t(k.why === 'l' ? 'end.fallLions' : 'end.fall', { n: ++out, who: nm, by });
      const coup = v.why === 'coup' && !x.spared && x.who === v.emp && k.by === v.coupBy ? ' <i class="td-ctag">' + t('end.coupTag') + '</i>' : '';
      return '<li class="' + (x.spared ? 'spared' : 'out') + (coup ? ' coup' : '') + '" style="' + dl(t0 + i * 200 - el) + '">' + av(x.who, 'xs') + '<span>' + line + coup + '</span>' + tally(x) + '</li>';
    }).join('') + '</ol>';
  }
  function endHTML(v, tv) {
    const side = v.side, el = since(v, v.stageAgo), R = v.roles || {}, S = v.stats || {};
    const title = side === 'emp' ? t('end.emp') : side === 'rebel' ? t('end.rebel') : side === 'usurper' ? t('end.usurper') : v.why === 'empty' ? t('end.empty') : v.why === 'bored' ? t('end.bored') : t('end.host');
    const won = v.winners.indexOf(v.me) >= 0;
    // roles turn over one by one, the Emperor's side first, then the Rebels, the Usurper last
    const order = v.players.slice().sort((a, b) => ROLE_ORDER[R[a.name]] - ROLE_ORDER[R[b.name]] || a.seat - b.seat);
    const R0 = 500, RS = 240, n = order.length;
    const rows = '<ol class="td-roles' + (n > 4 ? ' two' : '') + '" style="--rows:' + (n > 4 ? Math.ceil(n / 2) : n) + '">' + order.map((p, i) => { const r = R[p.name], win = v.winners.indexOf(p.name) >= 0;
      return '<li class="r-' + r + (p.name === v.me && !tv ? ' me' : '') + (win ? ' won' : '') + (p.out ? ' out' : '') + '" style="' + dl(R0 + i * RS - el) + '">' + av(p.name, tv ? 'md' : 'sm') +
        '<span class="td-rn"><b>' + who(v, p.name, tv) + '</b><small>' + (p.hero ? icon(p.hero) + t('hero.' + p.hero) : '') + ((S[p.name] || {}).spared ? ' · ' + t('end.spared', { n: S[p.name].spared }) : '') + '</small></span>' +
        '<i class="td-rstamp r-' + r + '" style="' + dl(R0 + i * RS + 140 - el) + '">' + icon(r) + '<span>' + t('role.' + r) + '</span></i></li>'; }).join('') + '</ol>';
    const after = R0 + n * RS + 300;
    const art = side && ART() ? ART().endArt(side) : '';
    const head = '<div class="td-endhead">' + art + '<div><h2 class="td-endt" data-fit>' + title + '</h2>' + (v.why === 'coup' && v.coupBy ? '<p class="td-coup">' + icon('usurper') + '<span>' + t('end.coup', { name: '<b>' + who(v, v.coupBy, tv) + '</b>' }) + '</span></p>' : '') +
      (!tv && v.inGame && side ? '<p class="td-mine-res ' + (won ? 'won' : '') + '">' + t(won ? 'end.won' : 'end.lost') + '</p>' : '') + '</div></div>';
    const standing = v.players.filter(p => !p.out).map(p => who(v, p.name, tv));
    const story = '<div class="td-story" style="' + dl(after - el) + '"><h4>' + t('end.falls') + '</h4>' + falls(v, tv, el, after) +
      (standing.length && side ? '<p class="td-standing">' + t('end.standing') + ': <b>' + andList(standing) + '</b></p>' : '') + highlights(v, tv) + '</div>';
    const k = 'end' + v.game + (tv ? 't' : '');
    return '<div class="td-end side-' + (side || 'none') + (tv ? ' tv' : '') + '" data-key="' + k + '">' + head +
      (tv ? '<div class="td-endcols"><div><h4>' + t('end.roles') + '</h4>' + rows + '</div>' + story + '</div>' : '<h4>' + t('end.roles') + '</h4>' + rows + story) + '</div>';
  }

  /* ---------- rules and lobby ---------- */
  function rules() {
    sprite();
    const E = T(), heroes = E && E.HEROES ? (Array.isArray(E.HEROES) ? E.HEROES : Object.keys(E.HEROES)) : ['twin', 'archer', 'brute', 'trident', 'medic', 'fav', 'veteran', 'chariot', 'tamer', 'thief', 'hothead'];
    return '<div class="pk-rules td-rules"><img class="rules-cover" src="art/thumbs/cover.webp?v=1" alt="" onerror="this.remove()">' +
      '<p>' + t('rules.1') + '</p><p>' + t('rules.2') + '</p>' +
      '<ul class="td-rcards">' + ['s', 'h', 'b', 'l'].map(k => '<li class="k-' + k + '"><span class="td-card k-' + k + '">' + icon({ s: 'sword', h: 'shield', b: 'bread', l: 'lions' }[k]) + '<b>' + t('card.' + k) + '</b></span><small>' + t('cardFx.' + k) + '</small></li>').join('') + '</ul>' +
      '<p>' + t('rules.3') + '</p><p class="td-rthumb">' + icon('down') + '<span>' + t('rules.4') + '</span></p><p>' + t('rules.5') + '</p><p>' + t('rules.6') + '</p>' +
      '<h4>' + t('rules.hero') + '</h4><ul class="td-rheroes">' + heroes.map(h => '<li>' + icon(h) + '<span><b>' + t('hero.' + h) + '</b> ' + t('skill.' + h) + '</span></li>').join('') + '</ul></div>';
  }
  function phoneModal(v) {
    if (!td.guide) return '';
    return '<div class="modal-bg" data-act="td-guide"><div class="modal td-modal"><div class="td-mscroll"><h3>' + t('name') + '</h3>' + rules() +
      (v.canEnd && v.phase === 'play' ? '<button class="btn ghost td-endbtn" data-act="td-endgame">' + (td.endAsk ? t('end.ask') : t('end.hostBtn')) + '</button>' : '') +
      '</div><button class="btn ghost" data-act="td-guide">' + I18N.t('close') + '</button></div></div>';
  }
  function optsRow(attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  function lobbyOptsHTML(v, attr) {
    const E = T(), o = Object.assign({}, E ? E.DEFAULTS : { turnSec: 30, thumbs: 1 }, v.tdOpts || {});
    o.thumbs = o.thumbs ? 1 : 0;
    return '<div class="pk-opts">' +
      optsRow(attr, 'turnSec', t('opt.turnSec'), [[20, t('opt.turnSec.n', { n: 20 })], [30, t('opt.turnSec.n', { n: 30 })], [45, t('opt.turnSec.n', { n: 45 })], [0, t('opt.turnSec.0')]], o) +
      optsRow(attr, 'thumbs', t('opt.thumbs'), [[1, t('opt.on')], [0, t('opt.off')]], o) + '</div>';
  }

  /* ---------- big screen ---------- */
  function logText(l) { if (!l) return ''; if (typeof l === 'string') return esc(l); return t(String(l.k).replace(/^thumbs\./, ''), l.p || {}); }
  function tvHTML(v) {
    sprite();
    if (v.phase === 'over') return '<main class="td-tv over">' + endHTML(v, true) + '</main>';
    v = shownView(v, td.rerender ? function tvRe() { td.rerender(); } : null);
    const st = v.stage, s = status(v, true), end = (v.receivedAt || Date.now()) + (v.ms || 0);
    let clock = null;
    if (v.ms != null && !v.beat && v.msTotal && st !== 'verdict') {
      if (st === 'deal') clock = { end, total: v.msTotal, zero: t('clock.deal'), scope: 'round' };
      else if (st === 'turn') clock = { end, total: v.msTotal, zero: t('tv.clock.turn', { name: v.turn }), scope: 'round' };
      else if (st === 'thumbs') clock = { end, total: v.msTotal, zero: t('tv.clock.thumbs', { done: v.votesIn, of: v.voters }), scope: 'round' };
    }
    const logs = (v.log || []).slice(-12).reverse().map((l, i) => '<li class="' + (i ? '' : 'new') + '">' + logText(l) + '</li>').join('');
    return '<main class="td-tv st-' + st + '">' +
      '<div class="td-thead">' + counts(v, true) + '<div class="td-tst' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b></div><span class="td-round">' + t('round', { n: v.round || 1 }) + '</span></div>' +
      '<div class="td-tbody"><div class="td-tleft">' + tableHTML(v, true) + '</div>' +
      '<aside class="td-tlog"><h4>' + t('tv.log') + '</h4><ul>' + logs + '</ul></aside></div>' + K().tvClock(clock) + '</main>';
  }

  /* ---------- moments: sound and shake (the juice ladder: a block < a hit < a hit on me < a fall < the end) ---------- */
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, base = tv ? '.td-tv' : '.pk-ph.td';
    const mine = n => !tv && n === v.me, loud = n => tv || !quiet || mine(n);
    const buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const later = (ms, f) => setTimeout(f, ms);
    const shake = (lv, me) => CT && CT.shake && CT.shake(lv, me);
    evs.forEach(e => {
      if (e.type === 'deal') { if (tv || !quiet) A.sfx('deal', 0.6); }
      else if (e.type === 'seen') { if (tv) A.sfx('tick', 0.3); }
      else if (e.type === 'turn') {
        if (mine(e.who)) { A.sfx('yourturn', 0.7); buzz([60, 40, 60]); if (e.dropped) td.drop = { n: e.dropped, at: Date.now(), key: v.game + ':' + e.turnNo }; }
        else if (tv || !quiet) A.sfx('turn', 0.3);
      }
      else if (e.type === 'sword') {
        const hitMe = mine(e.to);
        if (tv || !quiet || hitMe || mine(e.by)) A.sfx('flick', 0.5);
        later(480, () => {
          if (e.blocked) { if (loud(e.to) || mine(e.by)) A.sfx('blocked', 0.6); }
          else { if (loud(e.to) || mine(e.by)) A.sfx('attack', 0.7); shake(hitMe ? 2 : 1, hitMe); if (hitMe) buzz([90]); }
        });
      }
      else if (e.type === 'lions') {
        const me = (e.hits || []).indexOf(v.me) >= 0 && !tv;
        if (tv || !quiet || me || mine(e.by)) { A.sfx('shout', 0.6); later(200, () => A.sfx('thump', 0.7)); }
        later(380, () => { shake(me ? 2 : 1, me); if (me) buzz([80, 40, 80]); });
      }
      else if (e.type === 'bread') { if (loud(e.by)) A.sfx('saved', 0.5); }
      else if (e.type === 'rescue') { if (loud(e.who)) later(560, () => A.sfx('saved', 0.7)); }
      else if (e.type === 'skill') { if (mine(e.who)) A.sfx('draw', 0.4); }
      else if (e.type === 'reshuffle') { if (tv) A.sfx('shuffle', 0.4); }
      else if (e.type === 'fall') {
        later(560, () => { if (tv || !quiet || mine(e.who)) { A.sfx('explode', 0.6); later(300, () => A.sfx('gong', 0.5)); } shake(mine(e.who) ? 3 : 2, mine(e.who)); if (mine(e.who)) buzz([120, 60, 120]); else if (e.vote) buzz([40]); });
      }
      else if (e.type === 'voted') { if (tv) A.sfx('tick', 0.4); }
      else if (e.type === 'verdict') {
        if (e.voted) [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => later(VERD.flip + i * VERD.step, () => { if (tv) A.sfx('flip', 0.25); }));
        later(e.voted ? VERD.stamp : 500, () => {
          if (tv || !quiet || mine(e.who)) A.sfx(e.spared ? 'saved' : 'thump', 0.8);
          if (e.spared) { if (tv) later(150, () => A.sfx('laugh', 0.5)); }
          else { shake(mine(e.who) ? 3 : 1, mine(e.who)); if (mine(e.who)) buzz([200]); }
          const el = document.querySelector(base + ' .td-stamp'); if (el && CT && CT.slam) CT.slam(el, e.spared ? 1 : 2);
        });
      }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        later(400, () => {
          if (tv || won || !quiet) A.sfx(e.side ? 'win' : 'gong', 0.7);
          if (e.side) { later(500, () => A.sfx('shout', 0.4)); if ((tv || won) && CT && CT.confetti) CT.confetti(tv ? 140 : 80); }
          if (won) buzz([100, 50, 100, 50, 300]);
        });
      }
    });
  }

  /* ---------- taps ---------- */
  function nope(el) { if (!el) return; el.classList.remove('td-no'); void el.offsetWidth; el.classList.add('td-no'); K().sfx('nope', 0.3); }
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'td-guide') { td.guide = !td.guide; ctx.render(); return; }
    if (a === 'td-endgame') { if (!td.endAsk) { td.endAsk = 1; ctx.render(); setTimeout(() => { td.endAsk = 0; ctx.render(); }, 4000); } else { td.guide = false; ctx.send({ type: 'endgame' }); } return; }
    // desktop: a click opens the card for 4 s (or until clicked again, or the stage moves on); phones hold (below)
    if (a === 'td-peek') { if (!holding) { td.peek = !td.peek; clearTimeout(td.peekT); if (td.peek) td.peekT = setTimeout(() => { td.peek = false; td.ctx && td.ctx.render(); }, 4000); ctx.render(); } return; }
    if (!v || v.phase !== 'play' || v.beat) return;
    if (a === 'td-seen') { td.peek = false; K().sfx('flip', 0.4); ctx.send({ type: 'seen' }); return; }
    if (a === 'td-thumb') { if (v.myThumb != null || v.stage !== 'thumbs') return; K().sfx('knock', 0.5); if (ctx.buzz) ctx.buzz(20); ctx.send({ type: 'thumb', up: el.dataset.up === '1' }); return; }
    if (!v.myTurn) return;
    selOf(v);
    if (a === 'td-card') {
      const c = el.dataset.c, k = kindOf(c);
      if (td.sel === c) { td.sel = null; td.target = null; K().sfx('tick', 0.3); ctx.render(); return; }
      if (k === 's' && v.swordsLeft <= 0) { td.sel = c; nope(el); ctx.render(); return; }
      td.sel = c; if (k !== 's') td.target = null;
      K().sfx(k === 'h' ? 'nope' : 'draw', 0.35); ctx.render(); return;
    }
    if (a === 'td-aim') {
      const n = el.dataset.n;
      if (kindOf(td.sel) !== 's') { const sw = v.hand.find(c => kindOf(c) === 's'); if (!sw || v.swordsLeft <= 0) { nope(el); return; } td.sel = sw; }
      td.target = td.target === n ? null : n; K().sfx('targeted', 0.4); ctx.render(); return;
    }
    if (a === 'td-play') {
      const s = selOf(v); if (!s.card) return;
      if (s.kind === 's' && !s.target) { nope(document.querySelector('.pk-ph.td .td-plate')); return; }
      K().sfx(s.kind === 's' ? 'flick' : s.kind === 'b' ? 'saved' : 'thump', 0.5); if (ctx.buzz) ctx.buzz(25);
      ctx.send(s.kind === 's' ? { type: 'play', card: s.card, target: s.target } : { type: 'play', card: s.card });
      td.sel = null; td.target = null; return;
    }
    if (a === 'td-end') { td.sel = null; td.target = null; K().sfx('turn', 0.4); ctx.send({ type: 'end' }); }
  }
  // hold the card to see it (let go and it closes)
  let holding = false;
  if (typeof document !== 'undefined') {
    const down = e => { const el = e.target.closest && e.target.closest('.td-mine, .td-open'); if (!el) return; holding = true; td.peek = true; td.ctx && td.ctx.render(); };
    const up = () => { if (!holding) return; setTimeout(() => { holding = false; }, 50); td.peek = false; td.ctx && td.ctx.render(); };
    document.addEventListener('touchstart', down, { passive: true }); document.addEventListener('touchend', up); document.addEventListener('touchcancel', up);
  }

  window.ThumbsUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { if (rerender) { td.rerender = rerender; if (v.phase === 'play') shownView(v, function tvRe() { td.rerender(); }); } const L0 = td.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); td.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording (REC=thumbsrec): "you" play through the real buttons: a card, a face for a Sword, then the button
    recGap: 1700,
    recGapFor: (S, m) => (m.type === 'seen' ? 3600 : m.type === 'play' ? (m.target ? 2600 : 1800) : 1500),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.td ' + s), tap = s => { const e = q(s); if (e) e.click(); return !!e; };
      const cssq = x => (window.CSS && CSS.escape ? CSS.escape(x) : x);
      if (m.type === 'seen') { tap('[data-act=td-peek]'); setTimeout(() => tap('[data-act=td-peek]'), 1800); setTimeout(() => tap('[data-act=td-seen]'), 2400); return true; }
      if (m.type === 'play') {
        if (!tap('[data-act=td-card][data-c="' + cssq(m.card) + '"]')) return false;
        if (m.target) { setTimeout(() => { if (!q('.td-seat.tgt')) tap('[data-act=td-aim][data-n="' + cssq(m.target) + '"]'); }, 700); setTimeout(() => tap('[data-act=td-play]'), 1500); }
        else setTimeout(() => tap('[data-act=td-play]'), 800);
        return true;
      }
      if (m.type === 'end') return tap('[data-act=td-end]');
      if (m.type === 'thumb') return tap('[data-act=td-thumb][data-up="' + (m.up ? 1 : 0) + '"]');
      return false;
    }
  };
})();
