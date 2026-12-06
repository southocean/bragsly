/* Called It!: the phone and the big screen. A mid-century card club: a teal felt table with a walnut rim in a navy room,
   a cream four-colour deck (Sun, Moon, Wave, Leaf) drawn in SVG, starbursts for the hot streak. Design: docs/games/calledit.md.
   Phone (D11 zones): top strip (the run of rounds, the meter chip, Rules) · status line (the moment, the trump card) ·
     the table (seats round an oval, me at the bottom, the trick in the middle on the lines to its players) ·
     my zone (the call picker or the follow-suit help, then my hand in one row) · the button row ([💬] [Call / Play / Next]).
   Big screen: the same table as a show, seats with totals, the trump card large, the meter gauge in the middle, the clock
   plate bottom centre (D12), the round board, the end with a chart and the story.
   Every string comes from strings.js through t() (D13). The shell routes data-act="ci-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const T = () => window.CalledIt;
  const t = I18N.scope('calledit');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const ci = { guide: false, lift: null, liftKey: '', lean: null, leanKey: '', born: {}, primed: false, seen: 0 };

  /* ---------- the deck, drawn in code ---------- */
  const SUITS = ['sun', 'moon', 'wave', 'leaf'];
  const RAYS = Array.from({ length: 8 }, (_, i) => '<rect x="45" y="3" width="10" height="17" rx="4" transform="rotate(' + (i * 45) + ' 50 50)"/>').join('');
  const PIP = {
    sun: '<circle cx="50" cy="50" r="24"/>' + RAYS,
    moon: '<path d="M60 11 A40 40 0 1 0 60 89 A44 44 0 0 1 60 11 Z"/>',
    wave: '<path d="M8 30 q10.5 -13 21 0 t21 0 t21 0 t21 0 M8 52 q10.5 -13 21 0 t21 0 t21 0 t21 0 M8 74 q10.5 -13 21 0 t21 0 t21 0 t21 0" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round"/>',
    leaf: '<g transform="rotate(28 50 50)"><path d="M50 6 C77 25 80 60 50 84 C20 60 23 25 50 6 Z"/><path d="M50 80 L50 97" stroke="currentColor" stroke-width="7" stroke-linecap="round"/></g>'
  };
  const pip = (s, cls) => '<svg class="ci-pip p-' + s + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" aria-hidden="true">' + PIP[s] + '</svg>';
  const sKey = c => SUITS[c.s];
  const sName = (k, n) => t('suit.' + k, { n: n || 1 });
  // the suit word alone in its ink, for lines that already show the card (the trump line)
  const suitWord = (k, n) => '<span class="ci-st s-' + k + '"><b>' + sName(k, n) + '</b></span>';
  const suitTag = (k, n) => '<span class="ci-st s-' + k + '">' + pip(k) + '<b>' + sName(k, n) + '</b></span>';
  // a card face: the number big top-left, one big pip bottom-right (NAM-NGU D4b: the face fills the card)
  function card(c, o) {
    o = o || {};
    const k = sKey(c), tag = o.tag || 'div';
    return '<' + tag + ' class="ci-card s-' + k + (c.r >= 10 ? ' two' : '') + (o.cls ? ' ' + o.cls : '') + '"' + (o.attrs || '') + '>' +
      '<b class="ci-r">' + c.r + '</b>' + pip(k, 'ci-big') + (o.trump ? TMARK : '') + '</' + tag + '>';
  }
  // the trump mark: a small starburst in the card's own ink, top right (the same on the turned trump card)
  const TMARK = '<svg class="ci-tmark" viewBox="0 0 100 100" aria-hidden="true"><polygon points="' + Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, r = i % 2 ? 22 : 50; return (50 + r * Math.sin(a)).toFixed(1) + ',' + (50 - r * Math.cos(a)).toFixed(1); }).join(' ') + '"/></svg>';
  // the starburst (the period's motif): 4 long rays, 4 short, a round heart
  const BURST = Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, r = i % 2 ? 13 : i % 4 ? 32 : 49; return (50 + r * Math.sin(a)).toFixed(1) + ',' + (50 - r * Math.cos(a)).toFixed(1); }).join(' ');
  const star = cls => '<svg class="ci-star' + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" aria-hidden="true"><polygon points="' + BURST + '"/></svg>';
  // the hot-streak badge: one fat starburst with the count inside, mustard, tomato from ×3 (the table's target)
  const BADGE = Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12, r = i % 2 ? 39 : 50; return (50 + r * Math.sin(a)).toFixed(1) + ',' + (50 - r * Math.cos(a)).toFixed(1); }).join(' ');
  const stars = n => !n ? '' : '<span class="ci-heat' + (n >= 3 ? ' hot' : '') + '"><svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="' + BADGE + '"/></svg><b>×' + n + '</b></span>';
  // the snapped streak: the same badge split down a jagged crack, the halves knocked apart
  const CRACK = '0 0,53% 0,45% 28%,59% 50%,47% 74%,55% 100%,0 100%', CRACKR = '53% 0,100% 0,100% 100%,55% 100%,47% 74%,59% 50%,45% 28%';
  const cracked = () => '<svg class="ci-crack" viewBox="-14 -6 128 112" aria-hidden="true"><g style="clip-path:polygon(' + CRACK + ')" transform="translate(-7 3) rotate(-10 50 50)"><polygon points="' + BADGE + '"/></g>' +
    '<g style="clip-path:polygon(' + CRACKR + ')" transform="translate(7 -3) rotate(9 50 50)"><polygon points="' + BADGE + '"/></g></svg>';

  /* ---------- small helpers ---------- */
  const meOf = v => v.players.find(p => p.name === v.me);
  const elapsed = (v, ago) => (ago || 0) + (Date.now() - (v.receivedAt || Date.now()));
  // entrances play once (NAM-NGU E3): stamp the first time a key is seen; later renders continue "elapsed ago" or drop the
  // animation. On the first render after a load nothing replays (everything already on screen counts as old).
  function born(k) {
    if (!(k in ci.born)) ci.born[k] = ci.primed ? Date.now() : Date.now() - 60000;
    return Date.now() - ci.born[k];
  }
  const runs = (ago, dur, delay) => ago < (delay || 0) + dur;
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  function prune() { const ks = Object.keys(ci.born); if (ks.length > 400) ks.slice(0, 200).forEach(k => delete ci.born[k]); }
  const names = l => l.map(esc).join(', ');
  const clk = (v, zero, more) => v.ms != null && v.msTotal && !v.beat ? Object.assign({ end: (v.receivedAt || Date.now()) + v.ms, total: v.msTotal, zero }, more || {}) : null;

  // the run of rounds as little bars (the rise and fall of hand sizes), the current one gold
  function arc(v, tv) {
    const mx = Math.max.apply(null, v.sizes.concat([1]));
    return '<span class="ci-arc' + (tv ? ' tv' : '') + '" aria-hidden="true">' + v.sizes.map((n, i) => '<i class="' + (i + 1 === v.round ? 'on' : i + 1 < v.round ? 'past' : '') + '" style="--h:' + (n / mx).toFixed(2) + '"></i>').join('') + '</span>';
  }
  // the tension meter (view.meter): wanted vs left, coloured by what it means
  function meterState(m) { return m.want > m.left ? 'hot' : m.want < m.left ? 'spare' : 'even'; }
  function meterChip(v) {
    const m = v.meter; if (!m || v.stage === 'reveal' || v.stage === 'score') return '';
    return '<span class="ci-meter ' + meterState(m) + '">' + t('meter.live', { want: m.want, left: m.left }) + '</span>';
  }
  // the reveal line: calls against tricks
  function revealLines(m) {
    const d = m.sum - m.n;
    return { a: t('meter.even', { sum: m.sum, n: m.n }), b: d > 0 ? t('meter.over', { n: d }) : d < 0 ? t('meter.under', { n: -d }) : '' , st: d > 0 ? 'hot' : d < 0 ? 'spare' : 'even' };
  }

  /* ---------- the table ---------- */
  // seat k of n round the oval: k = 0 at the bottom, then clockwise (the next player sits on your left)
  function seatXY(k, n, off) { const a = (k + (off || 0)) * 2 * Math.PI / n; return [0.5 - 0.5 * Math.sin(a), 0.5 + 0.5 * Math.cos(a)]; }
  function layout(v, tv) {
    const n = v.players.length, mi = v.players.findIndex(p => p.name === v.me), base = !tv && mi >= 0 ? mi : 0;
    const pos = {};
    v.players.forEach((p, i) => { pos[p.name] = seatXY((i - base + n) % n, n, tv ? 0.5 : 0); });
    // the phone: my seat is in my zone, so the others stretch up to the top edge of the oval (the bottom keeps my card)
    if (!tv && mi >= 0) {
      const ys = v.players.filter(p => p.name !== v.me).map(p => pos[p.name][1]), y0 = Math.min.apply(null, ys);
      if (y0 > 0 && y0 < 1) Object.keys(pos).forEach(k => { if (k !== v.me) pos[k] = [pos[k][0], (pos[k][1] - y0) / (1 - y0)]; });
    }
    return pos;
  }
  function pill(v, p, tv) {
    const shown = p.bid != null && (v.meter || p.name === v.me);
    if (v.stage === 'call' || v.stage === 'deal' || !v.meter) {
      if (!p.dealt) return '<span class="ci-pill off">·</span>';
      return '<span class="ci-pill ' + (p.called || v.beat ? 'ok' : 'wait') + '">' + (p.called || v.beat ? '✓' : '?') + '</span>';
    }
    if (!shown) return '<span class="ci-pill off">·</span>';
    const k = 'rv' + v.game + '-' + v.round + '-' + p.name + (tv ? 't' : ''), ago = born(k);
    const fl = runs(ago, 500, 0);
    return callPill(p.bid, p.won, fl ? 'flip' : '', fl ? dl(-ago) : '', k + p.bid + '-' + p.won + (fl ? 'f' : ''));
  }
  // the call, readable: the number called, then one dot per trick called that fills as tricks come in; an extra trick past
  // the call is a red dot (NAM-NGU §3: the call is the news at the reveal, so it is the big part)
  function callPill(bid, won, cls, style, keep) {
    const st = won > bid ? 'over' : won === bid ? 'hit' : '', n = Math.max(bid, won);
    const dots = n ? '<span class="ci-dots">' + Array.from({ length: n }, (_, i) => '<i class="' + (i < Math.min(won, bid) ? 'f' : i < bid ? 'h' : 'x') + '"></i>').join('') + '</span>' : '';
    return '<span class="ci-pill num ' + st + (cls ? ' ' + cls : '') + '"' + (keep ? ' data-keep="' + esc(keep) + '"' : '') + (style ? ' style="' + style + '"' : '') + '><b>' + bid + '</b>' + dots + '</span>';
  }
  function seatHTML(v, p, xy, tv) {
    const cls = (v.turn === p.name ? ' turn' : '') + (p.name === v.me && !tv ? ' me' : '') + (p.gone || !p.dealt ? ' gone' : '') + (xy ? '' : ' mybar');
    return '<div class="ci-seat' + cls + '" data-seat="' + esc(p.name) + '"' + (xy ? ' style="--x:' + xy[0].toFixed(3) + ';--y:' + xy[1].toFixed(3) + '"' : '') + '>' +
      '<span class="ci-sav">' + K().av(p.name, tv ? 'lg' : 'md') + stars(p.streak) + '</span>' +
      '<b class="ci-sn">' + (p.name === v.me && !tv ? t('you') : esc(p.name)) + '</b>' +
      '<span class="ci-srow">' + pill(v, p, tv) + (tv ? '<em class="ci-stot">' + p.score + '</em>' : '') + '</span></div>';
  }
  // the trick: each card on the line between its player and the centre, the winning one ringed; flies in from the seat;
  // in the trick's beat the cards hold, then sweep to the winner
  function trickHTML(v, pos, tv) {
    const sweeping = v.beat && v.beatThen === 'trick', list = sweeping && v.last ? v.last.cards : v.trick;
    if (!list || !list.length) return '';
    const win = sweeping && v.last ? v.last.winner : v.winning, wxy = pos[win] || [0.5, 0.5];
    const bel = sweeping ? elapsed(v, v.beatAgo) : 0;
    return list.map((x, i) => {
      const s = pos[x.who] || [0.5, 0.5];
      const k = 'tc' + v.game + '-' + v.round + '-' + x.c.id + (tv ? 't' : ''), ago = born(k), rot = ((x.c.id * 37) % 15) - 7;
      const fly = runs(ago, 520, 0) ? ' fly' : '', z = 20 + Math.round(((s[0] - 0.5) * 1.3 + (s[1] - 0.5)) * 10);
      // data-keep: a running animation's delay must not be rewritten by a later render (it would shift the timeline and
      // start the sweep early), so the element is left alone until its state (fly, sweep, winner) changes
      return '<div class="ci-tc' + fly + (x.who === win ? ' win' : '') + '" data-key="' + k + '" data-keep="' + k + fly + (sweeping ? 's' : '') + (x.who === win ? 'w' : '') + '" style="--sx:' + s[0].toFixed(3) + ';--sy:' + s[1].toFixed(3) +
        ';--wx:' + wxy[0].toFixed(3) + ';--wy:' + wxy[1].toFixed(3) + ';--rot:' + rot + 'deg;z-index:' + z + ';' + dl(-ago) + '">' +
        '<div class="ci-tci' + (sweeping ? ' sweep' : '') + '" data-keep="' + k + (sweeping ? 's' : '') + '" style="' + (sweeping ? dl(950 - bel) : '') + '">' + card(x.c) + '</div></div>';
    }).join('');
  }
  function midHTML(v, tv) {
    if (v.stage === 'reveal' && v.meter) {
      const r = revealLines(v.meter);
      return '<div class="ci-reveal ' + r.st + '" data-key="rvp' + v.game + '-' + v.round + (tv ? 't' : '') + '"><b' + (tv ? '' : ' data-fit') + '>' + r.a + '</b>' + (r.b ? '<small>' + r.b + '</small>' : '') + (tv ? gauge(v) : '') + '</div>';
    }
    return '';
  }
  // the TV's gauge: one cell per trick: wanted and still possible (gold), wanted but impossible (red: someone misses),
  // left that nobody wants (empty: someone goes over)
  function gauge(v) {
    const m = v.meter, want = v.stage === 'reveal' ? m.sum : m.want, left = v.stage === 'reveal' ? m.n : m.left, n = Math.max(want, left);
    return '<span class="ci-gauge">' + Array.from({ length: n }, (_, i) => '<i class="' + (i < Math.min(want, left) ? 'w' : i < want ? 'x' : 'e') + '"></i>').join('') + '</span>';
  }
  function tableHTML(v, tv) {
    const pos = layout(v, tv);
    return '<div class="ci-table n' + v.players.length + (tv ? ' tv' : '') + '"><i class="ci-felt">' + star('ci-fstar') + '</i>' +
      v.players.filter(p => tv || p.name !== v.me).map(p => seatHTML(v, p, pos[p.name], tv)).join('') + trickHTML(v, pos, tv) + midHTML(v, tv) + '</div>';
  }

  /* ---------- my zone ---------- */
  function syncDrafts(v) {
    const kc = v.game + ':' + v.round, kp = v.game + ':' + v.round + ':' + v.trickNo + ':' + (v.turn || '');
    if (ci.leanKey !== kc) { ci.leanKey = kc; ci.lean = null; }
    if (v.stage === 'call' && v.myLean != null && ci.lean == null) ci.lean = v.myLean;
    if (ci.liftKey !== kp) { ci.liftKey = kp; ci.lift = null; }
    if (v.myTurn && ci.lift == null && v.can.length === 1) ci.lift = v.can[0]; // one legal card: lifted for you, Play is ready
    if (v.myTurn && ci.lift != null && v.can.indexOf(ci.lift) < 0) ci.lift = null;
  }
  function pickerHTML(v) {
    const me = meOf(v), locked = !v.canCall, mine = locked ? v.myBid : ci.lean;
    return '<div class="ci-pick' + (locked ? ' locked' : '') + '" style="--n:' + (v.n + 1) + '">' + Array.from({ length: v.n + 1 }, (_, i) => {
      const on = mine === i;
      return locked ? '<span class="ci-num' + (on ? ' on' : '') + '">' + i + '</span>' : '<button class="ci-num' + (on ? ' on' : '') + '" data-act="ci-lean" data-n="' + i + '">' + i + '</button>';
    }).join('') + '</div>' + (me && !me.dealt ? '' : '');
  }
  // my row: the call picker while calling; otherwise my own seat plate (my call and tricks) beside the follow-suit help
  function helpHTML(v) {
    const me = meOf(v);
    if (v.stage === 'call' && me && me.dealt) return pickerHTML(v);
    return '<div class="ci-bar">' + (me ? seatHTML(v, me, null, false) : '') + helpLine(v) + '</div>';
  }
  function helpLine(v) {
    if (v.stage === 'play' && v.myTurn && v.help) {
      const h = v.help, tr = v.trump;
      const txt = h.k === 'lead' ? t('help.lead') : h.k === 'follow' ? t('help.follow', { suit: suitTag(h.suit) }) :
        h.hasTrump && tr && tr !== h.suit ? t('help.freeTrump', { suit: suitTag(h.suit, 2), trump: suitTag(tr) }) : t('help.free', { suit: suitTag(h.suit, 2) });
      return '<p class="ci-help"><span>' + txt + '</span></p>';
    }
    return '<p class="ci-help empty"></p>';
  }
  function handHTML(v) {
    const hand = v.hand || [], my = v.myTurn, n = Math.max(5, hand.length);
    const k0 = 'hand' + v.game + '-' + v.round, ago = born(k0);
    let prevTrump = false;
    return '<div class="ci-hand' + (my ? ' my' : '') + '" style="--n:' + n + '">' + hand.map((c, i) => {
      const ok = my && v.can.indexOf(c.id) >= 0, up = my && ci.lift === c.id, tr = sKey(c) === v.trump;
      const gap = tr && !prevTrump && i > 0; prevTrump = tr;
      const cls = (ok ? 'ok' : my ? 'no' : '') + (up ? ' up' : '') + (tr ? ' trump' : '') + (gap ? ' gap' : '') + (runs(ago, 400, i * 70) ? ' deal' : '');
      return card(c, { tag: ok ? 'button' : 'div', cls, trump: tr, attrs: ' data-k="h' + c.id + '"' + (/deal/.test(cls) ? ' data-keep="h' + c.id + cls + '"' : '') + ' style="--i:' + i + ';' + dl(i * 70 - ago) + '"' + (ok ? ' data-act="ci-card" data-id="' + c.id + '"' : '') });
    }).join('') + '</div>';
  }

  /* ---------- the round board ---------- */
  function boardHTML(v, tv) {
    const res = v.res; if (!res) return '';
    const el = elapsed(v, v.stageAgo), k = 'bd' + v.game + '-' + v.round + (tv ? 't' : '');
    const rows = res.rows.map(r => Object.assign({}, r, { p: v.players.find(p => p.name === r.name) }));
    const old = rows.slice().sort((a, b) => b.p.before - a.p.before || a.p.seat - b.p.seat), now = rows.slice().sort((a, b) => b.p.score - a.p.score || a.p.seat - b.p.seat);
    const SLIDE = 2600;
    return '<div class="ci-board' + (tv ? ' tv' : rows.length <= 5 ? ' few' : '') + '" data-key="' + k + '" data-keep="' + k + '" style="--n:' + rows.length + '">' +
      '<h3>' + t('st.score', { r: v.round }) + (tv ? '' : ' <small>' + t('round.cards', { n: v.n }) + '</small>') + '</h3><ol>' + now.map((r, i) => {
        const o = old.indexOf(r), at = 500 + o * 260, pos = now.findIndex(q => q.p.score === r.p.score) + 1, opos = old.findIndex(q => q.p.before === r.p.before) + 1;
        const snapped = !r.hit && r.snapped >= 2;
        const stamp = r.hit ? '<b class="ci-stamp" data-fit style="' + dl(at - el) + '">' + t('hit') + '</b>' : snapped ? '<b class="ci-stamp snap" data-fit style="' + dl(at - el) + '">' + t('stamp.snap') + '</b>' :
          '<b class="ci-missed" data-fit style="' + dl(at - el) + '">' + t(r.won > r.bid ? 'res.over' : 'res.short') + '</b>';
        const snap = snapped ? '<em class="ci-snap" style="' + dl(at + 150 - el) + '">' + cracked() + t('res.snap', { n: r.snapped }) + '</em>' : stars(r.streak);
        return '<li class="' + (r.name === v.me ? 'me' : '') + (r.hit ? ' hit' : '') + '" style="--i:' + i + ';--dy:' + (o - i) + ';z-index:' + (o > i ? 2 + o - i : 1) + ';' + dl(SLIDE - el) + '">' +
          '<span class="ci-bpos"><span class="o" style="' + dl(SLIDE - el) + '">' + opos + '</span><span class="n" style="' + dl(SLIDE - el) + '">' + pos + '</span></span>' + K().av(r.name, tv ? 'md' : 'sm') +
          '<span class="ci-bwho"><b>' + (r.name === v.me ? t('you') : esc(r.name)) + '</b>' + snap + '</span>' +
          '<span class="ci-bcall">' + callPill(r.bid, r.won) + '</span>' + stamp +
          '<span class="ci-bpts' + (r.pts ? '' : ' zero') + '" style="' + dl(at + 250 - el) + '">' + (r.pts ? t('pts.hit', { pts: r.pts }) : '0') + (r.bonus ? '<small data-fit>' + t('pts.bonus', { n: r.bonus }) + '</small>' : '') + '</span>' +
          '<em class="ci-btot"><span class="o" style="' + dl(SLIDE - 600 - el) + '">' + r.p.before + '</span><span class="n" style="' + dl(SLIDE - 600 - el) + '">' + r.p.score + '</span></em></li>';
      }).join('') + '</ol></div>';
  }

  /* ---------- the end ---------- */
  function story(v) {
    const st = v.stats || {}, ps = v.players.map(p => p.name), out = [];
    const most = (key, min) => { let best = 0, l = []; ps.forEach(n => { const x = (st[n] || {})[key] || 0; if (x > best) { best = x; l = [n]; } else if (x === best && x > 0) l.push(n); }); return best >= (min || 1) && l.length <= 2 ? { l, n: best } : null; };
    // a tile naming the same people as one already shown tells nothing new: skip it
    const seen = [], add = (k, l, txt, cls) => { const key = l.slice().sort().join('|'); if (out.length >= 3 || seen.indexOf(key) >= 0) return; seen.push(key); out.push([k, l, txt, cls]); };
    const s = most('best', 2); if (s) add('end.streak', s.l, t('end.streakN', { n: s.n }), 'streak');
    // the twist's story: the longest streak somebody lost
    const snap = {}; (v.hist || []).forEach(h => h.rows.forEach(r => { if (r.snapped > (snap[r.name] || 0)) snap[r.name] = r.snapped; }));
    let sb = 0, sl = []; ps.forEach(n => { const x = snap[n] || 0; if (x > sb) { sb = x; sl = [n]; } else if (x === sb && x > 0) sl.push(n); });
    if (sb >= 2 && sl.length <= 2) add('end.snap', sl, t('end.snapN', { n: sb }), 'snap');
    const z = most('zeros'); if (z) add('end.zeros', z.l, t('end.zerosN', { n: z.n }), 'zero');
    const w = most('sweeps'); if (w) add('end.sweeps', w.l, t('end.sweepsN', { n: w.n }), 'sweep');
    let best = -1, l = []; ps.forEach(n => { const x = st[n] || {}; if (!x.rounds) return; const r = (x.hits || 0) / x.rounds; if (r > best) { best = r; l = [n]; } else if (r === best) l.push(n); });
    if (best > 0 && l.length <= 2) add('end.sharp', l, t('end.sharpN', { pct: Math.round(best * 100) }), 'sharp');
    return out;
  }
  // one ink per player in the chart, by final place, with a matching swatch in the ranking
  const LINES = ['#E1A930', '#D9502F', '#4fb3a8', '#F3EBD8', '#7fa6d9', '#d98bb0', '#9bbf5a'];
  function lineCol(v, name) { const r = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.score - a.score || a.seat - b.seat); return LINES[Math.max(0, r.findIndex(p => p.name === name)) % LINES.length]; }
  function chartHTML(v, tv) {
    const H = v.hist || [], ps = v.players, R = H.length; if (!R) return '';
    const tot = {}; ps.forEach(p => { tot[p.name] = [0]; });
    H.forEach(h => ps.forEach(p => { const r = h.rows.find(x => x.name === p.name), a = tot[p.name]; a.push(a[a.length - 1] + (r ? r.pts : 0)); }));
    const mx = Math.max(10, ...ps.map(p => tot[p.name][R])), W = 300, Ht = 100;
    const X = i => (i / R * (W - 8) + 4).toFixed(1), Y = y => (Ht - 4 - y / mx * (Ht - 8)).toFixed(1);
    const W1 = v.winners || [];
    const lines = ps.slice().sort((a, b) => (W1.indexOf(a.name) >= 0) - (W1.indexOf(b.name) >= 0)).map(p => '<polyline class="' + (W1.indexOf(p.name) >= 0 ? 'win' : '') + (p.name === v.me ? ' me' : '') + '" points="' + tot[p.name].map((y, i) => X(i) + ',' + Y(y)).join(' ') + '" style="stroke:' + lineCol(v, p.name) + '"/>').join('');
    const grid = v.sizes.map((n, i) => '<line x1="' + X(i + 1) + '" x2="' + X(i + 1) + '" y1="' + (Ht - 4) + '" y2="' + (Ht - 4 - 3 - n * 1.6) + '"/>').join('');
    return '<figure class="ci-chart' + (tv ? ' tv' : '') + '"><figcaption>' + t('end.chart') + '</figcaption><svg viewBox="0 0 ' + W + ' ' + Ht + '" preserveAspectRatio="none">' +
      '<g class="ci-cgrid">' + grid + '</g>' + lines + '</svg></figure>';
  }
  function endHTML(v, tv) {
    const ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.score - a.score), W = v.winners || [];
    const el = elapsed(v, v.stageAgo), k = 'end' + v.game + (tv ? 't' : ''), st = v.stats || {};
    const title = !W.length ? '' : W.length > 1 ? t('end.tie', { names: W.map(n => n === v.me ? t('you') : n).join(' & ') }) : W[0] === v.me ? t('end.me') : t('end.one', { name: W[0] });
    const sub = v.why === 'host' ? t('end.host') : v.why === 'empty' ? t('end.empty') : '';
    const n = ranked.length, R0 = 500, RS = 220;
    const rows = '<ol class="ci-rank' + (n > 5 ? ' many' : '') + '">' + ranked.map((p, i) => { const s = st[p.name] || {};
      return '<li class="' + (p.place === 1 ? 'first' : '') + (p.name === v.me ? ' me' : '') + '" style="' + dl(R0 + (n - 1 - i) * RS - el) + '">' +
        '<span class="ci-rpos">' + (p.place === 1 ? star('gold') : p.place) + '</span>' + K().av(p.name, tv ? 'md' : 'sm') + '<b>' + (p.name === v.me && !tv ? t('you') : esc(p.name)) + '</b>' +
        '<small>' + t('end.hits', { hits: s.hits || 0, of: s.rounds || 0 }) + '</small><i class="ci-sw" style="background:' + lineCol(v, p.name) + '"></i><em>' + p.score + '</em></li>'; }).join('') + '</ol>';
    const sto = story(v), after = R0 + n * RS + 200;
    const hl = sto.length ? '<ul class="ci-story" style="' + dl(after - el) + '">' + sto.map(x => '<li class="' + x[3] + '"><span>' + t(x[0]) + '</span><b>' + x[1].map(n => n === v.me && !tv ? t('you') : esc(n)).join(', ') + '</b><small>' + x[2] + '</small></li>').join('') + '</ul>' : '';
    const head = '<div class="ci-endhead">' + star('ci-endstar') + '<div><h2>' + title + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div></div>';
    const wrap = '<div class="ci-end' + (tv ? ' tv' : '') + '" data-key="' + k + '" data-keep="' + k + '">';
    if (tv) return wrap + '<div class="ci-endl">' + head + rows + (n <= 5 ? hl : '') + '</div><div class="ci-endr">' + chartHTML(v, true) + (n <= 5 ? '' : hl) + '</div></div>';
    return wrap + head + rows + chartHTML(v, false) + hl + '</div>';
  }

  /* ---------- phone ---------- */
  function topHTML(v) {
    return '<div class="ci-top">' + arc(v) + '<b class="ci-round">' + t('round.short', { r: v.round, of: v.rounds }) + '</b>' + meterChip(v) +
      '<button class="pk-guide-btn" data-act="ci-guide">' + t('rules') + '</button></div>';
  }
  function statusText(v) {
    const st = v.stage;
    if (st === 'deal') return t('st.dealing', { n: v.n });
    if (st === 'call') {
      if (v.canCall || v.beat) return t('st.callShort');
      const live = v.players.filter(p => p.dealt && !p.gone);
      return t('st.callsIn', { k: live.filter(p => p.called).length, n: live.length });
    }
    if (st === 'reveal') return t('st.reveal');
    if (st === 'play') return v.myTurn ? '<span class="gold">' + t('st.turn') + '</span>' : t('st.trick', { k: Math.min(v.n, v.trickNo + 1), n: v.n });
    return '';
  }
  function trumpTag(v, tv) {
    if (!v.trumpCard) return '<span class="ci-trump none">' + t('noTrumps') + '</span>';
    return '<span class="ci-trump' + (tv ? ' tv' : '') + '">' + card(v.trumpCard, { cls: 'mini', trump: true }) + '<span' + (tv ? '' : ' data-fit') + '>' + t('trumps', { suit: suitWord(v.trump, 2) }) + '</span></span>';
  }
  function phone(v, ctx) {
    if (!ci.primed) setTimeout(() => { ci.primed = true; }, 0);
    prune();
    if (v.phase === 'over') return '<section class="pk-ph ci over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn ci-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>';
    syncDrafts(v);
    let body;
    if (v.stage === 'score') body = boardHTML(v, false);
    else body = '<div class="ci-status"><b data-fit>' + statusText(v) + '</b>' + trumpTag(v) + '</div>' + tableHTML(v, false) + '<div class="ci-mine">' + helpHTML(v) + handHTML(v) + '</div>';
    return '<section class="pk-ph ci st-' + v.stage + '">' + topHTML(v) + body + '<div class="pk-act">' + actions(v) + '</div></section>';
  }
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const wait = (txt, o) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn('<div class="pk-wait-row ci-wait"><span>' + txt + '</span></div>', o) + '</div></div>';
    const btn = (act, label, zero, on, cls) => '<div class="pk-turn"><div class="pk-btns cols1"><button class="btn timed ci-main' + (cls ? ' ' + cls : '') + '" data-act="' + act + '"' + (on ? '' : ' data-empty="1"') + '>' + A.clock(clk(v, zero, { ring: true, pending: true })) + label + '</button></div></div>';
    const st = v.stage;
    if (st === 'deal') return wait(t('wait.deal'));
    if (st === 'call') {
      if (v.beat) return wait(t('wait.allCalled'));
      if (v.canCall) return btn('ci-call', t('btn.call'), t('clock.call'), ci.lean != null);
      const left = v.players.filter(p => p.dealt && !p.gone && !p.called).map(p => p.name);
      return wait(t('wait.called', { n: left.length, names: names(left) }), clk(v, t('clock.call')));
    }
    if (st === 'reveal') return wait(v.lead === v.me ? t('wait.leadMe') : t('wait.lead', { name: v.lead }));
    if (st === 'play') {
      if (v.beat && v.last) return wait(v.last.winner === v.me ? t('wait.trickMe') : t('wait.trick', { name: v.last.winner }));
      if (v.myTurn) return btn('ci-play', t('btn.play'), t('clock.play'), ci.lift != null);
      return wait(t('st.turnOf', { name: v.turn || '' }), clk(v, t('clock.play')));
    }
    if (st === 'score') {
      if (v.beat) return wait(t('wait.allReady'));
      if (v.canReady) return btn('ci-next', t('btn.next'), t('clock.next'), true);
      const left = v.players.filter(p => !p.gone && !p.ready).map(p => p.name);
      return wait(t('wait.ready', { n: left.length, names: names(left) }), clk(v, t('clock.next')));
    }
    return '';
  }

  /* ---------- rules and lobby ---------- */
  function phoneModal() {
    if (!ci.guide) return '';
    return '<div class="modal-bg" data-act="ci-guide"><div class="modal ci-modal"><div class="ci-mscroll"><h3>🎯 ' + t('name') + '</h3>' + rules() + '</div><button class="btn ghost" data-act="ci-guide">' + I18N.t('close') + '</button></div></div>';
  }
  function rules() {
    const ex = [{ id: 21, s: 1, r: 9 }, { id: 24, s: 1, r: 12 }, { id: 40, s: 3, r: 2 }, { id: 12, s: 0, r: 13 }];
    return '<div class="pk-rules ci-rules"><p>' + t('r.intro') + '</p><p>' + t('r.trick') + '</p><p>' + t('r.call') + '</p>' +
      '<p>' + t('r.score') + '</p><p>' + t('r.streak') + '</p><p>' + t('r.deck') + '</p>' +
      '<div class="ci-rdeck">' + SUITS.map((s, i) => card({ id: i * 13 + 12, s: i, r: 13 })).join('') + '</div>' +
      '<p>' + t('r.round') + '</p><p>' + t('r.play') + '</p>' +
      '<div class="ci-rex">' + ex.map((c, i) => card(c, { cls: i === 2 ? 'win' : '' })).join('') + '</div><p class="ci-rcap">' + t('r.example') + '</p>' +
      '<p>' + t('r.seat') + '</p><div class="ci-rpills">' + callPill(2, 1) + callPill(2, 2) + callPill(1, 2) + '</div><p>' + t('r.meter') + '</p></div>';
  }
  function optsRow(attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  function lobbyOptsHTML(v, attr) {
    const E = T(), o = Object.assign({}, E ? E.DEFAULTS : { length: 'classic', callSec: 20, playSec: 20 }, v.ciOpts || {}), n = (v.claims || []).length;
    let line = '<p class="ci-lobline">' + t('opt.needs') + '</p>';
    if (E && n >= 3 && n <= 7) { const sz = E.roundSizes(o.length, n); line = '<p class="ci-lobline">' + t('opt.line', { n, r: sz.length, peak: Math.max.apply(null, sz) }) + '</p>'; }
    const secs = [[0, t('opt.off')], [15, t('opt.sec', { n: 15 })], [20, t('opt.sec', { n: 20 })], [30, t('opt.sec', { n: 30 })]];
    return '<div class="pk-opts">' + line + optsRow(attr, 'length', t('opt.length'), [['short', t('opt.short')], ['classic', t('opt.classic')], ['long', t('opt.long')]], o) +
      optsRow(attr, 'callSec', t('opt.callSec'), secs, o) + optsRow(attr, 'playSec', t('opt.playSec'), secs, o) + '</div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (!ci.primed) setTimeout(() => { ci.primed = true; }, 0);
    if (v.phase === 'over') return '<main class="ci-tv over">' + endHTML(v, true) + '</main>';
    const A = K(), st = v.stage, live = v.players.filter(p => p.dealt && !p.gone);
    let clock = null;
    if (st === 'call') clock = clk(v, t('clock.call'), { scope: 'all', done: live.filter(p => p.called).length, of: live.length });
    else if (st === 'play' && v.turn) clock = clk(v, t('clock.playWho', { name: v.turn }), { scope: 'round' });
    else if (st === 'score') clock = clk(v, t('clock.next'), { scope: 'round' });
    const head = '<div class="ci-thead">' + arc(v, true) + '<b>' + t('round.chip', { r: v.round, of: v.rounds }) + '</b><span>' + (st === 'call' ? t('st.call', { n: v.n }) : t('round.cards', { n: v.n })) + '</span></div>';
    // the turned trump card large beside the table, the rule under it (the one rule the room keeps asking about)
    const side = '<aside class="ci-tvtrump">' + (v.trumpCard ? card(v.trumpCard, { trump: true }) + '<p>' + t('trumps', { suit: suitWord(v.trump, 2) }) + '</p>' : '<p>' + t('noTrumps') + '</p>') +
      // the meter's fixed home on the TV: under the trump rule, never between seats
      (v.meter && st === 'play' ? '<div class="ci-tvmeter ' + meterState(v.meter) + '"><b>' + t('meter.live', { want: v.meter.want, left: v.meter.left }) + '</b>' + gauge(v) + '</div>' : '') + '</aside>';
    const body = st === 'score' ? '<div class="ci-tvboard">' + boardHTML(v, true) + '</div>' : '<div class="ci-tvplay">' + (st === 'deal' && !v.trumpCard ? '' : side) + tableHTML(v, true) + '</div>';
    return '<main class="ci-tv st-' + st + '">' + head + body + A.tvClock(clock) + '</main>';
  }

  /* ---------- moments: sound, shakes, stickers ---------- */
  function stickerOn(base, name, text, cls) {
    const seat = document.querySelector(base + ' .ci-seat[data-seat="' + (window.CSS && CSS.escape ? CSS.escape(name) : name) + '"]'); if (!seat) return;
    const r = seat.getBoundingClientRect(); if (!r.width) return;
    const d = document.createElement('div'); d.className = 'ci-stk' + (cls ? ' ' + cls : '') + (base === '.ci-tv' ? ' tv' : ''); d.textContent = text;
    Object.assign(d.style, { left: (r.left + r.width / 2) + 'px', top: (r.top + 4) + 'px' });
    document.body.appendChild(d); setTimeout(() => d.remove(), 1700);
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, base = tv ? '.ci-tv' : '.pk-ph.ci';
    const buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    evs.forEach(e => {
      if (e.type === 'deal') { if (loud) A.sfx('deal', 0.5); }
      else if (e.type === 'call') { if (!tv) { A.sfx('yourturn', 0.5); buzz([50]); } else A.sfx('turn', 0.4); }
      else if (e.type === 'called') { if (tv) A.sfx('tick', 0.4); else if (e.who === v.me) A.sfx('chip', 0.5); }
      else if (e.type === 'reveal') { if (loud) A.sfx('flip', 0.6); }
      else if (e.type === 'turn') { if (!tv && e.who === v.me) { A.sfx('yourturn', 0.35); buzz([40]); } }
      else if (e.type === 'play') {
        const mine = e.who === v.me;
        if (loud || mine) A.sfx(e.trumped ? 'thump' : 'snap', e.trumped ? 0.7 : 0.5);
        if (e.trumped && CT) setTimeout(() => { const els = document.querySelectorAll(base + ' .ci-tc'); CT.slam(els[els.length - 1], 1); }, 480);
      }
      else if (e.type === 'trick') {
        setTimeout(() => { if (loud) A.sfx('draw', 0.35); }, 950);
        if (e.over) { setTimeout(() => { stickerOn(base, e.winner, t('over'), 'over'); if (loud || e.winner === v.me) A.sfx('nope', 0.45); if (!tv && e.winner === v.me) { buzz([90]); if (CT) CT.shake(1, true); } }, 300); }
      }
      else if (e.type === 'score') {
        (e.rows || []).forEach((r, i) => {
          const at = 500 + i * 260, mine = r.name === v.me;
          if (r.hit) setTimeout(() => { if (loud || mine) A.sfx(mine ? 'win' : 'chip', mine ? 0.7 : 0.5); if (mine) buzz([60, 30, 90]); }, at);
          if (!r.hit && r.snapped >= 2) setTimeout(() => { const big = r.snapped >= 3; if (loud || mine) A.sfx('miss', big ? 0.7 : 0.45); if (big && CT && (tv || mine || !quiet)) CT.shake(mine ? 2 : 1, mine); if (mine) buzz(big ? [300, 100, 300] : [200]); }, at + 150);
        });
        const n = e.rows.length - 1, big = (e.rows || []).some(r => r.hit && ((r.bid === 0 && v.n >= 3) || (r.bid === v.n && v.n >= 2)));
        if (big) setTimeout(() => { if (loud) A.sfx('poppers', 0.6); if (CT && (tv || !quiet)) CT.confetti(50); }, 600 + n * 260);
      }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        setTimeout(() => { if (loud || won) A.sfx('win', 0.8); if (CT && (tv || won)) CT.confetti(110); if (won) buzz([100, 50, 100, 50, 300]); }, 900);
      }
    });
  }

  /* ---------- taps ---------- */
  function nope(el) { if (!el) return; el.classList.remove('ci-nope'); void el.offsetWidth; el.classList.add('ci-nope'); K().sfx('nope', 0.35); }
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'ci-guide') { ci.guide = !ci.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'ci-lean') { if (!v.canCall) return; ci.lean = +el.dataset.n; K().sfx('tick', 0.4); ctx.send({ type: 'lean', n: ci.lean }); ctx.render(); return; }
    if (a === 'ci-call') {
      if (!v.canCall) return;
      if (ci.lean == null) { nope(document.querySelector('.ci-pick')); return; }
      K().sfx('chip', 0.6); ctx.send({ type: 'call', n: ci.lean }); return;
    }
    if (a === 'ci-card') {
      if (!v.myTurn) return;
      const id = +el.dataset.id;
      if (ci.lift === id) { playLift(v, ctx); return; } // tap the lifted card again: play it
      ci.lift = id; K().sfx('blip', 0.35); ctx.send({ type: 'lean', id }); ctx.render(); return;
    }
    if (a === 'ci-play') { if (ci.lift == null) { nope(document.querySelector('.ci-hand')); return; } playLift(v, ctx); return; }
    if (a === 'ci-next') { if (v.canReady) { K().sfx('tick', 0.5); ctx.send({ type: 'ready' }); } }
  }
  function playLift(v, ctx) {
    if (!v.myTurn || ci.lift == null || v.can.indexOf(ci.lift) < 0) return;
    const id = ci.lift; ci.lift = null; ctx.send({ type: 'play', id });
  }

  window.CalledItUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules, card, pip,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first) => { const L0 = ci.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); ci.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording (test/record.mjs, REC=calleditphone): the phone taps its own call and cards like a player would
    recGap: 1100,
    recGapFor: (S, m) => (m.type === 'call' ? 1800 : m.type === 'play' ? 1300 : m.type === 'ready' ? 2600 : 1100),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.ci ' + s);
      if (m.type === 'call') { const b = q('[data-act=ci-lean][data-n="' + m.n + '"]'); if (!b) return false; b.click(); setTimeout(() => { const c = q('[data-act=ci-call]'); if (c) c.click(); }, 700); return true; }
      if (m.type === 'play') { const b = q('[data-act=ci-card][data-id="' + m.id + '"]'); if (!b) return false; if (ci.lift !== m.id) b.click(); setTimeout(() => { const c = q('[data-act=ci-play]'); if (c) c.click(); }, 650); return true; }
      if (m.type === 'ready') { const b = q('[data-act=ci-next]'); if (b) { b.click(); return true; } return false; }
      return false;
    }
  };
})();
