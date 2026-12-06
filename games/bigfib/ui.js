/* Big Fib: the phone and the big screen (docs/games/bigfib.md "Screens"). A back alley at night, printed as a risograph zine:
   Riso Blue night, newsprint cream, Sunflower for the moon and the shinies, Orange only for Liar! and a lost die
   (games/bigfib/art.js draws the dice, the moon face, the lids, the bottle cap and the raccoon).
   Phone (D11, one screen at 390 × 650 with 8 players):
     status   what happens now (whose turn, who called whom), Rules
     table    every raccoon as a tile in turn order from the player after me (me last): name, shinies, the dice under the lid
              (face down, face up at the reveal); the turn, the claim and the Liar! call are marked on the tiles
     claim    the standing claim big (who says it, at least N × face), the dice in the alley and the odds word; the reveal's
              counter and verdict land here; earlier claims of the round as a thin strip under it
     picker   on my turn: a count stepper and the five face chips, preset (the same claim the clock would make)
     my lid   my dice, always face up; the ones that count for the claim are marked
     row      [💬] [Raise] [Liar!]  ·  side window: [💬] [Back it] [Doubt it] with the chip on the row  ·  otherwise the wait slot
   Big screen: the alley at night, one bin per raccoon along the bottom, the claim plate in the middle with the public odds,
   the claim strip, the lids lifting one by one at the reveal, the clock plate, the play-by-play at the side.
   The shell routes data-act="bf-…" clicks here. */
(function () {
  'use strict';
  const t = I18N.scope('bigfib');
  const K = () => window.Arena;
  const CT = () => window.CardTable;
  const ART = () => window.BigFibArt;
  /* The open UI questions (docs/games/bigfib.md "UI choices"), settled the player-friendly way; each is one switch here.
     preset:  'most' = the picker starts on the smallest raise on the face I hold most (exactly what the clock plays at zero;
              opening: as many as I hold of it); 'min' = the smallest raise of all
     pickOdds: also show the odds word for the claim I'm about to make (off: the word sits on the standing claim only)
     tvOdds:  the big screen also shows the odds for the room (no lid known); off: the word is personal, so only phones show it
     lidTap:  tap my lid to cover it (for a crowded table); off = my dice are always face up */
  const OPT = { preset: 'most', pickOdds: false, tvOdds: false, lidTap: false };
  const bf = { guide: false, sel: null, seen: 0, covered: false, story: false, marked: '' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const since = v => Date.now() - ((v.receivedAt || Date.now()) - (v.stageAgo || 0));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const meOf = v => (v.players || []).find(p => p.name === v.me);
  const av = (n, cls) => K().av(n, cls);
  const sprite = () => ART() ? ART().sprite() : '';
  const use = (id, cls) => '<svg class="' + cls + '" viewBox="' + (/^bf-(d\d|backc?|capn?)$/.test(id) ? '0 0 40 40' : /lid/.test(id) ? '0 0 100 50' : id === 'bf-tail' ? '0 0 100 40' : id === 'bf-bin' ? '0 0 100 90' : '0 0 100 80') + '" aria-hidden="true"><use href="#' + id + '"></use></svg>';
  const die = (f, cls, attr) => '<i class="bf-die f' + f + (cls ? ' ' + cls : '') + '"' + (attr || '') + '>' + use('bf-d' + f, 'bf-dsvg') + '</i>';
  const back = (cls, attr, id) => '<i class="bf-die bk' + (cls ? ' ' + cls : '') + '"' + (attr || '') + '>' + use(id || 'bf-back', 'bf-dsvg') + '</i>';
  const capIco = cls => use('bf-cap', 'bf-cap' + (cls ? ' ' + cls : ''));
  const names2 = l => l.length === 2 ? t('end.and', { a: l[0], b: l[1] }) : l.join(', ');
  const who = (v, n) => (n === v.me ? t('you') : n);
  const matches = (dice, f) => dice.filter(d => d === f || d === 1).length;
  const turnKey = v => v.game + ':' + v.round + ':' + (v.bids || []).length;

  /* ---------- the odds word (the lobby's hint; a word, never a sum) ---------- */
  const oddsKey = p => p >= 0.9 ? 'sure' : p >= 0.65 ? 'likely' : p >= 0.4 ? 'coin' : p >= 0.15 ? 'risky' : 'long';
  const oddsPill = (p, cls) => '<span class="bf-odds o-' + oddsKey(p) + (cls ? ' ' + cls : '') + '">' + t('odds.' + oddsKey(p)) + '</span>';

  /* ---------- the picker: legal claims, the preset, my selection ---------- */
  const legal = (v, n, f) => n >= 1 && n <= v.total && f >= 2 && f <= 6 && (!v.bid || n > v.bid.n || (n === v.bid.n && f > v.bid.f));
  const minFor = (v, f) => { const b = v.bid, n = !b ? 1 : f > b.f ? b.n : b.n + 1; return legal(v, n, f) ? n : null; };
  const canRaise = v => [2, 3, 4, 5, 6].some(f => minFor(v, f) != null);
  function preset(v) {
    if (v.mark && legal(v, v.mark.n, v.mark.f)) return { n: v.mark.n, f: v.mark.f };
    const hand = v.hand || [];
    if (OPT.preset === 'min') { for (const f of [2, 3, 4, 5, 6]) { const n = minFor(v, f); if (n != null && (!v.bid || n === v.bid.n)) return { n, f }; } }
    const faces = [2, 3, 4, 5, 6].sort((a, b) => matches(hand, b) - matches(hand, a) || b - a);
    for (const f of faces) {
      const m = minFor(v, f); if (m == null) continue;
      // opening: as many as I hold of my best face (at least 1); a raise: the smallest one, like the clock
      return { n: v.bid ? m : Math.max(1, Math.min(v.total, matches(hand, f))), f };
    }
    return null;
  }
  function selOf(v) {
    if (bf.sel && bf.sel.key === turnKey(v) && legal(v, bf.sel.n, bf.sel.f)) return bf.sel;
    return preset(v);
  }
  function pickerHTML(v) {
    const s = selOf(v); if (!s) return '';
    const lo = minFor(v, s.f), hi = v.total;
    const faces = [2, 3, 4, 5, 6].map(f => {
      const ok = minFor(v, f) != null;
      return '<button class="bf-fc' + (f === s.f ? ' on' : '') + '" data-act="bf-f" data-f="' + f + '"' + (ok ? '' : ' disabled') + ' aria-pressed="' + (f === s.f) + '">' + die(f) + '</button>';
    }).join('');
    const odds = OPT.pickOdds && v.hints && window.BigFib ? oddsPill(window.BigFib.atLeast(s.n - matches(v.hand || [], s.f), v.unknown), 'pk') : '';
    return '<div class="bf-pick" data-key="pk' + turnKey(v) + '">' +
      '<div class="bf-step"><button class="bf-sb" data-act="bf-n" data-d="-1"' + (s.n <= lo ? ' disabled' : '') + ' aria-label="' + t('pick.less') + '">−</button>' +
      '<b class="bf-sn">' + s.n + '</b><button class="bf-sb" data-act="bf-n" data-d="1"' + (s.n >= hi ? ' disabled' : '') + ' aria-label="' + t('pick.more') + '">+</button></div>' +
      '<span class="bf-px">×</span><div class="bf-faces">' + faces + '</div>' + odds + '</div>';
  }

  /* ---------- the reveal's clock: when each lid lifts, when the verdict lands, when the die rolls away ---------- */
  function revealPlan(v) {
    const r = v.reveal; if (!r) return null;
    const order = r.order.filter(n => (r.dice[n] || []).length), lift = {}, cum = [];
    let c = 0;
    order.forEach((n, k) => { lift[n] = 700 + k * 450; c += matches(r.dice[n], r.bid.f); cum.push({ at: lift[n], c }); });
    const verdict = 900 + order.length * 450, lose = r.t ? r.t.count : verdict + 1200;
    return { r, order, lift, cum, verdict, lose };
  }

  /* ---------- phone: status ---------- */
  function statusText(v) {
    const st = v.stage, b = v.bid;
    if (st === 'roll') return t('st.roll', { r: v.round });
    if (st === 'bid') {
      if (v.turn === v.me) return b ? t('st.yourTurn') : t('st.yourOpen');
      return b ? t('st.turn', { name: v.turn }) : t('st.open', { name: v.turn });
    }
    if (st === 'side') {
      if (v.beat && v.canSide === false && v.sideOf && v.sideDone >= v.sideOf) return t('st.allIn');
      if (v.caller === v.me) return t('st.sideYou', { by: b.by });
      if (b && b.by === v.me) return t('st.sideOnYou', { name: v.caller });
      return t('st.side', { name: v.caller, by: b.by });
    }
    if (st === 'reveal') return t('st.reveal');
    return '';
  }
  function status(v) {
    const txt = statusText(v), len = txt.replace(/<[^>]*>/g, '').length;
    return '<div class="bf-status"><b class="bf-stxt' + (len > 38 ? ' xl' : len > 29 ? ' l' : '') + '">' + txt + '</b><button class="pk-guide-btn bf-rules-btn" data-act="bf-guide">' + t('rules.btn') + '</button></div>';
  }

  /* ---------- the table: one tile per raccoon, in turn order from the player after me ---------- */
  function seatRing(v) {
    const ps = v.players.slice(), i = ps.findIndex(p => p.name === v.me);
    return i < 0 ? ps : ps.slice(i + 1).concat(ps.slice(0, i + 1));
  }
  function seatDice(v, p, plan, el, tv) {
    const r = plan && plan.r;
    if (r && r.dice[p.name]) {
      const ds = r.dice[p.name], at = plan.lift[p.name] || 0, lost = r.loser === p.name;
      return ds.map((d, i) => {
        const hit = d === r.bid.f || d === 1, gone = lost && i === ds.length - 1;
        const vars = ' style="--at:' + Math.round(at - el) + 'ms' + (gone ? ';--lose:' + Math.round(plan.lose - el) + 'ms' : '') + '"';
        return '<span class="bf-dslot">' + back('rb', vars, tv ? 'bf-backc' : '') + die(d, 'rf' + (hit ? ' hit' : ' miss') + (gone ? ' lost' : ''), vars) + '</span>';
      }).join('');
    }
    const roll = v.stage === 'roll';
    if (!tv && p.name === v.me && !roll && v.hand && v.hand.length) return v.hand.map(d => die(d, 'own')).join('');
    return Array.from({ length: p.dice }, (_, i) => back(roll ? 'shake' : '', roll ? ' style="--i:' + i + '"' : '', tv ? 'bf-backc' : '')).join('');
  }
  function seatTag(v, p, plan, el) {
    const b = v.bid, st = v.stage;
    if (st === 'side') {
      if (b && p.name === b.by) return '<i class="bf-tag claim">' + t('tag.claim') + '</i>';
      if (p.name === v.caller) return '<i class="bf-tag liar">' + t('tag.liar') + '</i>';
      if (p.inSide && !p.gone) return '<i class="bf-tag tick' + (p.done ? ' on' : '') + '">' + (p.done ? '✓' : '…') + '</i>';
      return '';
    }
    if (st === 'reveal' && plan) {
      const r = plan.r;
      if (p.name === r.bid.by) return '<i class="bf-tag claim">' + t('tag.claim') + '</i>';
      if (p.name === r.caller) return '<i class="bf-tag liar">' + t('tag.liar') + '</i>';
      const sd = r.sides[p.name];
      if (!sd) return '';
      const right = r.right.indexOf(p.name) >= 0;
      return '<i class="bf-tag side ' + (right ? 'right' : 'wrong') + '" style="' + dl(plan.verdict - el) + '">' + t(sd === 'back' ? 'tag.back' : 'tag.doubt') + '</i>';
    }
    return '';
  }
  // the shinies: a bottle cap with the count printed on it (they break the dice ties, so they read like a die)
  function shiny(p, gain, plan, el) {
    return '<span class="bf-shn" aria-label="' + t('end.shinies', { n: p.score }) + '">' + use('bf-capn', 'bf-cap') + '<em>' + (gain ? p.score - 1 : p.score) + '</em>' +
      (gain ? '<em class="up" style="' + dl(plan.lose + 300 - el) + '">' + p.score + '</em>' : '') + '</span>';
  }
  function table(v) {
    const ring = seatRing(v), n = ring.length, plan = v.stage === 'reveal' ? revealPlan(v) : null, el = since(v);
    const cols = n <= 4 ? 2 : n <= 6 ? 3 : 4;
    const tiles = ring.map(p => {
      const me = p.name === v.me, plan2 = plan, gain = plan && (plan.r.winner === p.name || plan.r.right.indexOf(p.name) >= 0);
      const cls = (me ? ' me' : '') + (p.gone ? ' gone' : '') + (p.turn ? ' turn' : '') + (v.bid && v.bid.by === p.name && v.stage === 'bid' ? ' claimer' : '') +
        (plan && plan.r.loser === p.name ? ' loser' : '');
      const nm = me ? t('you') : p.name;
      return '<div class="bf-seat' + cls + '" data-bf-seat="' + esc(p.name) + '">' +
        '<div class="bf-sh">' + av(p.name, 'sm') + '<b class="' + (nm.length > 8 ? 'long' : '') + '">' + esc(nm) + '</b></div>' +
        '<div class="bf-sd">' + seatDice(v, p, plan2, el) + shiny(p, gain, plan, el) + '</div>' + seatTag(v, p, plan, el) + '</div>';
    }).join('');
    const k = plan ? 'rv' + v.game + '-' + v.round : '';
    const nd = Math.max(3, ...ring.map(p => (plan && plan.r.dice[p.name] ? plan.r.dice[p.name].length : p.dice) || 0));
    return '<div class="bf-table c' + cols + ' n' + n + '" style="--cols:' + cols + ';--nd:' + nd + '"' + (k ? ' data-key="' + k + '" data-keep="' + k + '"' : '') + '>' + tiles + '</div>';
  }

  /* ---------- the standing claim, big ---------- */
  function claimBig(v, b, tv) {
    return '<div class="bf-cbig">' + t('claim.big', { n: b.n, num: '<b class="bf-num">' + b.n + '</b>', die: '<span class="bf-x">×</span>' + die(b.f, 'big') }) + '</div>';
  }
  function claimHTML(v, tv) {
    const b = v.bid, st = v.stage, plan = st === 'reveal' ? revealPlan(v) : null, el = since(v);
    const alley = '<span class="bf-alley">' + back('ico') + t('alley', { n: v.total }) + '</span>';
    let body;
    if (plan) {
      const r = plan.r, rb = r.bid;
      const ticks = '<span class="bf-tick"><b class="z">0</b>' + plan.cum.map(x => '<b style="' + dl(x.at - el) + '">' + x.c + '</b>').join('') + '</span>';
      const verdict = '<i class="bf-verdict ' + (r.truth ? 'true' : 'fib') + '" style="' + dl(plan.verdict - el) + '">' + t(r.truth ? 'rev.true' : 'rev.fib') + '</i>';
      const loseTxt = r.out ? (r.loser === v.me && !tv ? t('rev.youOut') : t('rev.out', { name: r.loser })) : r.loser === v.me && !tv ? t('rev.youLose') : t(r.truth ? 'rev.loseCaller' : 'rev.loseBidder', { name: r.loser });
      body = '<div class="bf-cby">' + av(rb.by, tv ? 'md' : 'sm') + '<span>' + (rb.by === v.me && !tv ? t('says.you') : t('says', { name: rb.by })) + '</span></div>' +
        claimBig(v, rb, tv) +
        '<div class="bf-count"><span>' + t('rev.counting', { die: die(rb.f, 'sm') }) + '</span>' + ticks + '</div>' + verdict +
        '<p class="bf-out" style="' + dl(plan.lose - el) + '">' + loseTxt + '</p>' + payLine(v, r, tv, plan, el);
      const k = 'cl' + v.game + '-' + v.round + (tv ? 't' : '');
      return '<div class="bf-claim rv ' + (r.truth ? 'true' : 'fib') + (tv ? ' tv' : '') + '" data-key="' + k + '" data-keep="' + k + '">' + body + '</div>';
    }
    if (!b) {
      body = (tv ? '' : use('bf-rac-sly', 'bf-cerac')) + '<div class="bf-cbig none">' + t('claim.none') + '</div><div class="bf-cmeta">' + alley + '</div>';
      return '<div class="bf-claim empty' + (tv ? ' tv' : '') + (st === 'roll' ? ' roll' : '') + '" data-key="cn' + v.game + '-' + v.round + '">' + body + '</div>';
    }
    const odds = v.odds != null && (!tv || OPT.tvOdds) ? oddsPill(v.odds) + (tv ? '<small class="bf-onote">' + t('tv.odds') + '</small>' : '') : '';
    body = '<div class="bf-cby">' + av(b.by, tv ? 'md' : 'sm') + '<span>' + (b.by === v.me && !tv ? t('says.you') : t('says', { name: b.by })) + '</span></div>' +
      claimBig(v, b, tv) + '<div class="bf-cmeta">' + alley + odds + '</div>' +
      (st === 'side' ? '<i class="bf-stamp" data-key="st' + v.game + v.round + '">' + t('tag.liar') + '</i>' : '');
    return '<div class="bf-claim' + (st === 'side' ? ' called' : '') + (tv ? ' tv' : '') + '" data-key="cb' + v.game + '-' + v.round + '-' + (v.bids || []).length + '">' + body + '</div>';
  }
  // the right side's payoff, under the lost die: "Erik and you picked the right side: +1 shiny each"
  function payLine(v, r, tv, plan, el) {
    if (!r.right.length) return '';
    const mine = !tv && r.right.indexOf(v.me) >= 0, others = r.right.filter(n => tv || n !== v.me);
    const txt = mine && !others.length ? t('rev.youShiny') : t('rev.shiny', { names: names2(others.concat(mine ? [t('you.low')] : [])), n: r.right.length });
    return '<p class="bf-pay" style="' + dl(plan.lose + 300 - el) + '">' + capIco() + '<span>' + txt + '</span></p>';
  }
  // the earlier claims of this round, newest first (the standing one is big above, so it isn't repeated here)
  function histHTML(v, tv) {
    const all = (v.bids || []).slice(0, -1).reverse(), cap = tv ? 7 : 4;
    const bs = all.length > cap ? all.slice(0, cap - 1) : all, more = all.length - bs.length;
    return '<div class="bf-hist' + (tv ? ' tv' : '') + '">' + bs.map((b, i) => '<span class="bf-hc' + (i ? '' : ' new') + '">' + av(b.by, tv ? 'sm' : 'xs') + t('claim.short', { n: b.n, die: die(b.f, 'sm') }) + '</span>').join('') +
      (more ? '<span class="bf-hc more">' + t('hist.more', { n: more }) + '</span>' : '') + '</div>';
  }

  /* ---------- my lid: my dice, always face up ---------- */
  function mine(v) {
    if (!v.inGame) return '';
    const hand = v.hand || [], st = v.stage;
    const s = st === 'bid' && v.turn === v.me ? selOf(v) : null;
    const f = s ? s.f : v.bid ? v.bid.f : st === 'reveal' && v.reveal ? v.reveal.bid.f : null;
    const fc = s && v.bid && v.bid.f !== s.f ? v.bid.f : null; // on my turn: the claim I'm judging, when the picker is on another face
    const cover = OPT.lidTap && bf.covered;
    const plan = st === 'reveal' ? revealPlan(v) : null, el = since(v);
    // at the reveal the engine has already taken the loser's die: show the lid as it was, the last die rolling away
    const lost = plan && plan.r.loser === v.me, list = plan && plan.r.dice[v.me] ? plan.r.dice[v.me] : hand;
    const ds = cover ? hand.map(() => back()).join('') : list.map((d, i) => {
      const gone = lost && i === list.length - 1;
      return die(d, (f && (d === f || d === 1) ? 'hit' : '') + (fc && (d === fc || d === 1) ? ' ring' : '') + (gone ? ' lost' : ''), gone ? ' style="--lose:' + Math.round(plan.lose - el) + 'ms"' : '');
    }).join('');
    const moon = hand.indexOf(1) >= 0 && v.round <= 2;
    return '<div class="bf-mine' + (OPT.lidTap ? ' tap' : '') + ' n' + hand.length + '"' + (OPT.lidTap ? ' data-act="bf-lid"' : '') + '>' +
      '<span class="bf-ml' + (moon ? ' moon' : '') + '">' + (moon ? '<small data-fit>' + t('moon.how', { moon: die(1, 'sm') }) + '</small>' : use('bf-lid', 'bf-lidico')) + '<b>' + t('lid.you') + '</b></span><span class="bf-md">' + ds + '</span></div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    if (v.phase === 'over') return '<section class="pk-ph bfg over">' + sprite() + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn bf-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>';
    const st = v.stage, myTurn = st === 'bid' && v.turn === v.me && v.inGame;
    return '<section class="pk-ph bfg st-' + st + (myTurn ? ' myturn' : '') + ' n' + v.players.length + '">' + sprite() + status(v) +
      '<div class="bf-body">' + table(v) + claimHTML(v, false) + histHTML(v, false) + (myTurn ? pickerHTML(v) : '') + mine(v) + '</div>' +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clk = (zero, o) => (v.ms != null && v.msTotal && !v.beat ? Object.assign({ end, total: v.msTotal, zero }, o || {}) : null);
    const row = (h, cols, cls) => '<div class="pk-turn"><div class="pk-btns cols' + (cols || 1) + (cls ? ' ' + cls : '') + '">' + h + '</div></div>';
    const wait = (txt, o) => row(A.clockIn('<div class="pk-wait-row bf-wait"><span>' + txt + '</span></div>', o));
    const st = v.stage;
    if (st === 'roll') return wait(v.turn === v.me ? t('wait.youOpen') : t('wait.open', { name: v.turn }));
    if (st === 'bid') {
      if (v.turn === v.me) {
        const up = canRaise(v), c = clk(up ? t('clock.turn') : t('clock.call'), { ring: true, pending: true });
        const raise = '<button class="btn bf-raise' + (up && c ? ' timed' : '') + '" data-act="bf-raise"' + (up ? '' : ' disabled') + '>' + (up && c ? A.clock(c) : '') + '<span class="bf-bl" data-fit>' + (v.bid ? t('btn.raise') : t('btn.claim')) + '</span></button>';
        const liar = '<button class="btn bf-liar' + (!up && c ? ' timed' : '') + '" data-act="bf-liar"' + (v.bid ? '' : ' disabled') + '>' + (!up && c ? A.clock(c) : '') + '<span class="bf-bl" data-fit>' + t('btn.liar') + '</span></button>';
        return row(raise + liar, 2);
      }
      // the player before me who still takes a real turn (players who left are played at once by the raccoons)
      const ps = v.players, i = ps.findIndex(p => p.name === v.me);
      let prev = null;
      for (let k = 1; k < ps.length; k++) { const q = ps[(i - k + ps.length) % ps.length]; if (q.name === v.turn || (!q.gone && q.dice > 0)) { prev = q; break; } }
      return wait(prev && prev.name === v.turn ? t('wait.next') : t('wait.after', { name: prev ? prev.name : '' }), clk(t('clock.turn')));
    }
    if (st === 'side') {
      if (v.canSide) {
        const c = clk(t('clock.side'), { pending: !v.mySide, urgentAt: 3000 });
        const lab = k => t(k === 'back' ? 'btn.back' : 'btn.doubt'), long = Math.max(lab('back').length, lab('doubt').length) > 9;
        const b = k => '<button class="btn bf-side ' + k + (v.mySide === k ? ' on' : '') + (long ? ' long' : '') + '" data-act="bf-side" data-pick="' + k + '">' + (v.mySide === k ? '<i class="bf-ok">✓</i>' : av(k === 'back' ? v.bid.by : v.caller, 'xs')) + '<span class="bf-bl" data-fit>' + t(k === 'back' ? 'btn.back' : 'btn.doubt') + '</span></button>';
        return '<div class="pk-turn"><div class="pk-btns cols2 bf-sides' + (c ? ' timed' : '') + '">' + (c ? A.clock(c) : '') + b('back') + b('doubt') + '</div></div>';
      }
      if (v.beat) return wait(t('wait.lids'));
      return wait(t('wait.sides'), clk(t('clock.side'), { urgentAt: 3000 }));
    }
    if (st === 'reveal') {
      const plan = revealPlan(v), el = since(v), then = v.reveal && v.reveal.out ? t('wait.over') : t('wait.nextRound');
      if (!plan) return wait(t('wait.count'));
      return wait('<span class="bf-wsw"><b class="a" style="' + dl(plan.verdict - el) + '">' + t('wait.count') + '</b><b class="b" style="' + dl(plan.verdict - el) + '">' + then + '</b></span>');
    }
    return '';
  }

  /* ---------- the end: the winner, dice left, every call, the highlights ---------- */
  function endHTML(v, tv) {
    const ps = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.score - a.score), W = v.winners || [];
    const el = since(v), k = 'bfend' + v.game + (tv ? 't' : ''), per = v.per || 0;
    const title = !W.length ? t('end.title') : W.length === 1 && W[0] === v.me ? t('end.you') : t('end.win', { names: names2(W), n: W.length });
    const top = W.length ? (ps.find(p => p.name === W[0]) || {}).dice : null;
    const onShinies = top != null && ps.some(p => W.indexOf(p.name) < 0 && !p.gone && p.dice === top);
    const hist = v.hist || [], last = hist[hist.length - 1];
    const outName = v.why === 'out' && last && last.left && last.left[last.loser] === 0 ? last.loser : null;
    const subs = v.why === 'host' ? [t('end.host')] : v.why === 'empty' ? [t('end.empty')] :
      [outName ? (outName === v.me && !tv ? t('end.youOut') : t('end.out', { name: outName })) : '', onShinies ? t('end.onShinies') : ''].filter(Boolean);
    const sub = subs.join(' · ');
    const lost = !tv && v.inGame !== false && W.length && W.indexOf(v.me) < 0 && (v.players || []).some(p => p.name === v.me);
    const faces = W.slice(0, 3).map(n => av(n, tv ? 'md' : 'sm')).join('');
    const R0 = 400, RS = 140;
    const rows = '<ol class="bf-erank n' + ps.length + '">' + ps.map((p, i) => {
      const d = p.dice != null ? p.dice : 0;
      return '<li class="' + (W.indexOf(p.name) >= 0 ? 'win' : '') + (p.name === v.me ? ' me' : '') + (p.gone ? ' gone' : '') + '" style="' + dl(R0 + (ps.length - 1 - i) * RS - el) + '">' +
        '<span class="bf-rpos">' + (p.place <= 3 && !p.gone ? ['🥇', '🥈', '🥉'][p.place - 1] : p.place || '') + '</span>' + av(p.name, tv ? 'md' : 'sm') + '<b class="bf-rname">' + esc(who(v, p.name)) + '</b>' +
        '<span class="bf-rdice" aria-label="' + t('end.dice', { n: d }) + '">' + Array.from({ length: per }, (_, j) => j < d ? back('xs') : '<i class="bf-die gh xs"></i>').join('') + '</span>' +
        '<span class="bf-rsh">' + capIco() + '<em>' + p.score + '</em></span></li>';
    }).join('') + '</ol>';
    // as many calls as the phone has room for (a short phone at 7-8 players has no highlights box, so the story gets it)
    const tall = typeof innerHeight === 'number' && innerHeight > 720, n = ps.length;
    const fold = tv ? 6 : n <= 2 ? (tall ? 9 : 7) : n <= 4 ? 4 : n <= 6 ? 3 : tall ? 3 : 5, open = bf.story && !tv;
    const shown = open ? hist.slice().reverse() : hist.slice(-fold).reverse(), more = hist.length - shown.length;
    const story = shown.map(h => '<li class="' + (h.truth ? 'true' : 'fib') + (h === last && outName ? ' out' : '') + '"><span class="bf-sr">' + t('end.r', { r: h.round }) + '</span>' +
      '<span class="bf-sc">' + av(h.bid.by, 'xs') + t('claim.short', { n: h.bid.n, die: die(h.bid.f, 'sm') }) + '</span>' +
      '<span class="bf-sl">' + t('story.liar', { name: who(v, h.caller) }) + '</span>' +
      '<span class="bf-sv">' + t('story.count', { n: h.count }) + '</span>' +
      '<span class="bf-slose">' + back('xs') + (h === last && outName ? '<b class="bf-sout">' + t('story.out', { name: who(v, h.loser) }) + '</b>' : t('story.lose', { name: who(v, h.loser) })) + '</span></li>').join('');
    const toggle = tv ? (more > 0 ? '<li class="bf-sfold">' + t('end.more', { n: more }) + '</li>' : '') :
      (more > 0 || open) && hist.length > fold ? '<li><button class="bf-sfold" data-act="bf-story">' + (open ? t('end.less') : t('end.more', { n: more })) + '</button></li>' : '';
    const st = v.stats || {}, nm = Object.keys(st);
    const best = key => { let b = 0, w = []; nm.forEach(n => { const x = (st[n] || {})[key] || 0; if (x > b) { b = x; w = [n]; } else if (x === b && x > 0) w.push(n); }); return b ? { w, n: b } : null; };
    const hl = [], seen = [], live = ps.filter(p => !p.gone).length;
    const say = x => { if (!x) return null; const k = x.w.slice().sort().join('|'); if (x.w.length >= live || seen.indexOf(k) >= 0) return null; seen.push(k); return x; };
    const a = say(best('liesPassed')), c = say(best('callsRight')), s = say(best('sideRight')), bb = say(best('bigBid'));
    if (a) hl.push('<li>' + use('bf-rac-sly', 'bf-hico') + '<span>' + t('hl.liar', { name: names2(a.w.slice(0, 2).map(n => who(v, n))), n: a.n }) + '</span></li>');
    if (c) hl.push('<li>' + use('bf-rac-caught', 'bf-hico') + '<span>' + t('hl.caller', { name: names2(c.w.slice(0, 2).map(n => who(v, n))), n: c.n }) + '</span></li>');
    if (s) hl.push('<li>' + capIco('bf-hico') + '<span>' + t('hl.crowd', { name: names2(s.w.slice(0, 2).map(n => who(v, n))), n: s.n }) + '</span></li>');
    if (bb && !open && (tv || ps.length < 6)) hl.push('<li>' + use('bf-rac-smug', 'bf-hico') + '<span>' + t('hl.bold', { name: names2(bb.w.slice(0, 2).map(n => who(v, n))), n: bb.n }) + '</span></li>');
    const after = R0 + ps.length * RS + 200;
    return '<div class="bf-end' + (tv ? ' tv' : '') + (open ? ' open' : '') + ' n' + ps.length + '" data-key="' + k + (open ? 'o' : '') + '" data-keep="' + k + (open ? 'o' : '') + '">' +
      '<div class="bf-ehead">' + use(lost ? 'bf-rac-caught' : 'bf-rac-smug', 'bf-erac') + (faces ? '<span class="bf-ewin">' + faces + '</span>' : '') + '<div><h2>' + title + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div></div>' +
      '<div class="bf-ebox bf-erk"><h4>' + t('end.rank') + '</h4>' + rows + '</div>' +
      (hist.length ? '<div class="bf-ebox bf-story" style="' + dl(after - el) + '"><h4>' + t('end.story') + '</h4><ul>' + story + toggle + '</ul></div>' : '') +
      (hl.length && !open ? '<div class="bf-ebox bf-ehl" style="' + dl(after + 300 - el) + '"><h4>' + t('hl.title') + '</h4><ul>' + hl.join('') + '</ul></div>' : '') + '</div>';
  }

  /* ---------- rules ---------- */
  function rules() {
    const ex = [4, 1, 6, 4, 2, 1, 4, 5];
    return '<div class="pk-rules bf-rules">' + sprite() + '<p class="bf-rwho">' + t('rules.who') + '</p>' +
      '<p>' + t('rules.1') + '</p><p>' + t('rules.2') + '</p><p>' + t('rules.3') + '</p>' +
      '<h4>' + t('rules.sides') + '</h4><p>' + t('rules.sidesHow') + '</p>' +
      '<div class="bf-rsides"><span class="bf-rbtn back">' + use('bf-rac-sly', 'bf-rbav') + t('btn.back') + '</span><span class="bf-rbtn doubt">' + use('bf-rac-smug', 'bf-rbav') + t('btn.doubt') + '</span></div>' +
      '<h4>' + t('rules.count') + '</h4>' +
      '<p class="bf-rcap">' + t('rules.ex', { die: die(4, 'sm'), moon: die(1, 'sm') }) + '</p>' +
      '<div class="bf-rex">' + ex.map(d => die(d, d === 4 || d === 1 ? 'hit' : 'miss')).join('') + '</div>' +
      '<p class="bf-rcap">' + t('rules.exCap', { die: die(4, 'sm') }) + '</p>' +
      '<p>' + t('rules.4') + '</p><p class="bf-rwords">' + t('rules.words') + '</p>' +
      '<p class="bf-rhint">' + oddsPill(0.7) + '<span>' + t('rules.hint') + '</span></p></div>';
  }
  function phoneModal() {
    if (!bf.guide) return '';
    return '<div class="modal-bg" data-act="bf-guide"><div class="modal bf-modal"><div class="bf-mscroll"><h3>' + use('bf-rac-sly', 'bf-mrac') + t('name') + '</h3>' + rules() + '</div><button class="btn ghost bf-close" data-act="bf-guide">' + t('rules.close') + '</button></div></div>';
  }
  function lobbyOptsHTML(v, attr) {
    const o = Object.assign({ turnSec: 30, hints: 'on' }, v.bfOpts || {}), n = (v.claims || []).length, D = (window.BigFib || {}).DICE || {};
    const line = n >= 2 && n <= 8 ? '<p class="bf-lobline">' + t('lob.line', { n, d: D[n] || '' }) + '</p>' : '<p class="bf-lobline">' + t('lob.needs') + '</p>';
    const row = CT() && CT().optsRow ? CT().optsRow : (vv, a, key, label, list, oo) => '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(oo[key]) === String(x[0]) ? '' : ' ghost') + '" ' + a + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    return '<div class="pk-opts">' + line +
      row(v, attr, 'turnSec', t('opt.turn'), [20, 30, 45].map(s => [s, t('opt.sec', { n: s })]).concat([[0, t('opt.off')]]), o) +
      row(v, attr, 'hints', t('opt.hints'), [['on', t('opt.on')], ['off', t('opt.off')]], o) + '</div>';
  }

  /* ---------- big screen ---------- */
  function binHTML(v, p, plan, el) {
    const st = v.stage, b = v.bid, r = plan && plan.r;
    const lift = plan && plan.lift[p.name] != null ? plan.lift[p.name] : null;
    // one raccoon at a time: the one on turn peeks out sly; at the reveal the loser is caught
    let rac = '';
    if (st === 'bid' && p.turn) rac = '<i class="bf-rac" data-key="rc' + v.round + (v.bids || []).length + '">' + use('bf-rac-sly', 'bf-racsvg') + '</i><i class="bf-tail">' + use('bf-tail', 'bf-tailsvg') + '</i>';
    else if (st === 'side' && p.name === v.caller) rac = '<i class="bf-rac" data-key="rcc' + v.round + '">' + use('bf-rac-smug', 'bf-racsvg') + '</i>';
    else if (r && r.loser === p.name) rac = '<i class="bf-rac caught" style="' + dl(plan.verdict - el) + '">' + use('bf-rac-caught', 'bf-racsvg') + '</i>';
    const gain = r && (r.winner === p.name || r.right.indexOf(p.name) >= 0);
    const cls = (p.turn ? ' turn' : '') + (p.gone ? ' gone' : '') + (r && r.loser === p.name ? ' loser' : '') + (b && b.by === p.name && st === 'bid' ? ' claimer' : '');
    const ajar = rac && !(r && r.loser === p.name);
    return '<div class="bf-bin' + cls + '" data-bf-seat="' + esc(p.name) + '">' +
      '<div class="bf-bart">' + rac + '<i class="bf-blid' + (lift != null ? ' lift' : '') + (ajar ? ' ajar' : '') + '"' + (lift != null ? ' style="' + dl(lift - el) + '"' : '') + '>' + use('bf-lid', 'bf-lidsvg') + '</i>' + use('bf-bin', 'bf-binsvg') +
      '<div class="bf-bdice d' + (plan && r.dice[p.name] ? r.dice[p.name].length : p.dice) + '">' + seatDice(v, p, plan, el, true) + '</div></div>' +
      '<div class="bf-bname">' + av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' + shiny(p, gain, plan, el) + '</div>' + seatTag(v, p, plan, el) + '</div>';
  }
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="bf-tv over">' + sprite() + endHTML(v, true) + '</main>';
    const A = K(), st = v.stage, ps = v.players, n = ps.length, plan = st === 'reveal' ? revealPlan(v) : null, el = since(v);
    let clock = null;
    if (v.ms != null && v.msTotal && !v.beat) {
      const end = (v.receivedAt || Date.now()) + v.ms;
      if (st === 'bid') {
        const cr = v.bid ? canRaise(v) : true;
        clock = { end, total: v.msTotal, zero: cr ? t('clock.turn') : t('clock.call'), scope: 'turn', who: v.turn };
      } else if (st === 'side') clock = { end, total: v.msTotal, zero: t('clock.side'), scope: 'all', done: v.sideDone, of: v.sideOf, urgentAt: 3000 };
    }
    // the reveal writes its verdict, the lost die and the right side into the log at once: each line waits for its moment
    // (the verdict line at the verdict, the rest when the die rolls away), so the side panel never spoils the count
    const LATE = { held: 'verdict', caught: 'verdict', lose: 'lose', side: 'lose' };
    let fresh = !!plan;
    const logs = (v.log || []).slice(-10).reverse().map((l, i) => {
      const key = l && l.k ? l.k.replace(/^bigfib\.log\./, '') : '';
      const w = fresh && LATE[key];
      if (key === 'call') fresh = false;
      return '<li class="' + (i && !w ? '' : 'new') + (w ? ' late' : '') + '"' + (w ? ' style="' + dl(plan[w] - el) + '"' : '') + '>' + logText(l) + '</li>';
    }).join('');
    const k = plan ? 'tvrv' + v.game + '-' + v.round : '';
    const split = splitHTML(v, plan, el);
    return '<main class="bf-tv st-' + st + ' n' + n + (split ? ' split' : '') + '">' + sprite() +
      '<div class="bf-sky"><i class="bf-moon"></i><i class="bf-lamp"></i>' +
      '<div class="bf-tmid">' + claimHTML(v, true) + (split || histHTML(v, true)) + '</div>' +
      '<div class="bf-bins n' + n + '"' + (k ? ' data-key="' + k + '" data-keep="' + k + '"' : '') + '>' + ps.map(p => binHTML(v, p, plan, el)).join('') + '</div></div>' +
      '<aside class="bf-tlog"><h3>' + t('tv.log') + '</h3><ul>' + logs + '</ul></aside>' + A.tvClock(clock) + '</main>';
  }
  // Pick a Side on the big screen: the claimer (Back it) on the left, the caller (Doubt it) on the right; each player who
  // locks a side hops into the crowd between them (which side stays hidden); at the verdict the crowd splits behind the two,
  // and the right side gets its caps
  function splitHTML(v, plan, el) {
    const st = v.stage, r = plan && plan.r;
    if (st !== 'side' && !r) return '';
    const by = r ? r.bid.by : v.bid && v.bid.by, caller = r ? r.caller : v.caller;
    const waiting = v.players.filter(p => p.inSide && !p.gone);
    const crowd = r ? Object.keys(r.sides).filter(n => r.sides[n]) : waiting.map(p => p.name);
    if (!by || !caller || !crowd.length) return '';
    const tok = (n, cls) => '<i class="bf-tok' + (cls ? ' ' + cls : '') + '">' + av(n, 'sm') + '</i>';
    const group = k => {
      const ns = crowd.filter(n => r.sides[n] === k), right = ns.length && r.right.indexOf(ns[0]) >= 0;
      return '<span class="bf-grp' + (ns.length ? right ? ' right' : ' wrong' : '') + '" style="' + dl(plan.verdict - el) + '">' + ns.map(n => tok(n)).join('') +
        (right ? '<i class="bf-gcap" style="' + dl(plan.lose + 300 - el) + '">' + capIco() + '+1</i>' : '') + '</span>';
    };
    const pole = (k, n) => '<div class="bf-pole ' + k + '"><span class="bf-pav">' + av(n, 'md') + '<i class="bf-ptag ' + (k === 'back' ? 'claim' : 'liar') + '">' + t(k === 'back' ? 'tag.claim' : 'tag.liar') + '</i></span>' +
      '<b>' + t(k === 'back' ? 'btn.back' : 'btn.doubt') + '</b>' + (r ? group(k) : '') + '</div>';
    const mid = r ? '<span class="bf-crowd gone" style="' + dl(plan.verdict - el) + '">' + crowd.map(n => tok(n)).join('') + '</span>' :
      '<span class="bf-crowd">' + waiting.map(p => p.done ? tok(p.name, 'in') : '<i class="bf-tok wait"></i>').join('') + '</span>';
    return '<div class="bf-split' + (r ? ' rv' : '') + '"><h4>' + t('tv.sides') + '</h4><div class="bf-srow">' + pole('back', by) + mid + pole('doubt', caller) + '</div></div>';
  }
  function logText(l) {
    if (!l) return '';
    if (typeof l === 'string') return esc(l);
    const p = Object.assign({}, l.p || {});
    const f = p.f;
    if (f != null) p.f = '\u0001';
    let s = t(l.k.replace(/^bigfib\./, ''), p);
    if (f != null) s = s.split('\u0001').join(die(f, 'sm'));
    return s;
  }

  /* ---------- moments: sounds, the Liar! call, the lids, the lost die, the shinies ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  const seatEl = (root, n) => document.querySelector(root + ' [data-bf-seat="' + (window.CSS && CSS.escape ? CSS.escape(n) : n) + '"]');
  function sticker(el, text, cls) {
    if (!el) return;
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const s = document.createElement('div'); s.className = 'bf-sticker' + (cls ? ' ' + cls : ''); s.textContent = text;
    s.style.top = (r.top + r.height / 2) + 'px'; s.style.left = '-999px';
    document.body.appendChild(s);
    // clamp inside the phone frame (or the screen): measure first, then centre on the tile as far as the edges allow
    const box = (el.closest('.pk-ph') || document.body).getBoundingClientRect(), w = s.offsetWidth, L = Math.max(0, box.left) + 6, Rr = Math.min(innerWidth, box.right) - 6;
    s.style.left = Math.max(L + w / 2, Math.min(Rr - w / 2, r.left + r.width / 2)) + 'px';
    setTimeout(() => s.remove(), 1700);
  }
  function jolt(el, n) { if (el && el.animate) el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-' + n + 'px)' }, { transform: 'translateX(' + n + 'px)' }, { transform: 'translateX(0)' }], { duration: 260, iterations: 2 }); }
  function redEdge() { const d = document.createElement('div'); d.className = 'ct-hit me'; document.body.appendChild(d); d.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => d.remove(); }
  function flyCap(from, to, tv, delay) {
    if (!from || !to) return;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(); if (!a.width || !b.width) return;
    const s = tv ? 56 : 30, f = document.createElement('div'); f.className = 'bf-fly'; f.innerHTML = capIco(); document.body.appendChild(f);
    f.style.width = f.style.height = s + 'px';
    const x0 = a.left + a.width / 2 - s / 2, y0 = a.top + a.height / 2 - s / 2, x1 = b.left + b.width - s, y1 = b.top;
    f.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.4)', opacity: 0 }, { transform: 'translate(' + (x0 + x1) / 2 + 'px,' + (Math.min(y0, y1) - 50) + 'px) scale(1.2)', opacity: 1, offset: 0.45 },
      { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.8)', opacity: 1 }], { duration: 650, delay: delay || 0, easing: 'cubic-bezier(.25,.9,.35,1)', fill: 'both' }).onfinish = () => f.remove();
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), quiet = !tv && v.tvs, loud = tv || !quiet, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const root = tv ? '.bf-tv' : '.pk-ph.bfg';
    evs.forEach(e => {
      if (e.type === 'roll') { if (loud) A.sfx('rattle', 0.5); bf.sel = null; }
      else if (e.type === 'turn') {
        bf.sel = null;
        if (!tv && e.who === v.me && v.inGame) {
          if (loud || true) A.sfx('yourturn', 0.45);
          // the picker's preset is what the clock plays at zero: tell the engine (the mark)
          const s = preset(v); if (s && ctx && ctx.send && bf.marked !== turnKey(v)) { bf.marked = turnKey(v); ctx.send({ type: 'mark', n: s.n, f: s.f }); }
        }
      }
      else if (e.type === 'bid') {
        if (loud || e.who === v.me) A.sfx('knock', 0.55);
        if (e.auto) at(60, () => sticker(seatEl(root, e.who), t('auto'), 'auto'));
      }
      else if (e.type === 'call') {
        const mine = e.who === v.me || e.by === v.me;
        if (loud || mine) A.sfx('shout', 0.7);
        at(60, () => { sticker(seatEl(root, e.who), t('tag.liar'), 'liar'); jolt(document.querySelector(root + ' .bf-claim'), tv ? 8 : 4); });
        if (!tv && e.by === v.me) buzz([120]);
      }
      else if (e.type === 'sided') { if (tv) A.sfx('tick', 0.3); else if (e.who === v.me) A.sfx('snap', 0.45); }
      else if (e.type === 'reveal') {
        const plan = revealPlan(v); if (!plan) return;
        const el = since(v), r = plan.r;
        if (loud) A.sfx('flip', 0.5);
        plan.order.forEach(n => at(plan.lift[n] - el, () => { if (loud) A.sfx(matches(r.dice[n], r.bid.f) ? 'blip' : 'tick', 0.4); }));
        at(plan.verdict - el, () => { if (loud) A.sfx(r.truth ? 'gong' : 'boing', 0.55); });
        at(plan.lose - el, () => {
          const hit = r.loser === v.me, big = r.out, seat = seatEl(root, r.loser);
          if (loud || hit) A.sfx(hit || big ? 'thump' : 'miss', hit ? 0.9 : 0.55);
          // level 2 (a lost die), level 3 when it ends the game; the victim's phone gets the red edge and the buzz
          jolt(seat, tv ? (big ? 18 : 12) : big ? 10 : 6);
          if (!tv && hit) { redEdge(); buzz(big ? [300, 100, 300, 100, 300] : [300, 100, 300]); jolt(document.querySelector(root + ' .bf-body'), big ? 14 : 8); }
          else if (tv) jolt(document.querySelector('.bf-sky'), big ? 14 : 6);
          const from = document.querySelector(root + ' .bf-claim');
          at(300, () => {
            if (r.winner) sticker(seatEl(root, r.winner), t('rev.winShiny'), 'shiny');
            if (!tv && r.right.indexOf(v.me) >= 0) sticker(seatEl(root, v.me), t('rev.youShiny'), 'shiny');
            else if (!tv && (r.wrong || []).indexOf(v.me) >= 0) sticker(seatEl(root, v.me), t('rev.noShiny'), 'none');
          });
          [r.winner].concat(r.right).forEach((n, i) => flyCap(from, seatEl(root, n), tv, 150 + i * 90));
          if ((loud || r.winner === v.me || r.right.indexOf(v.me) >= 0) && (r.right.length || r.winner)) at(450, () => A.sfx('coin', 0.5));
        });
      }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        at(700, () => { if (loud || won) A.sfx('win', 0.8); if (CT() && (tv || won)) CT().confetti(tv ? 110 : 70); if (won) buzz([100, 50, 100, 50, 300]); });
      }
    });
  }

  /* ---------- taps ---------- */
  function setSel(v, ctx, s) {
    bf.sel = Object.assign({ key: turnKey(v) }, s);
    K().sfx('tick', 0.35); ctx.send({ type: 'mark', n: s.n, f: s.f }); ctx.render();
  }
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'bf-guide') { bf.guide = !bf.guide; ctx.render(); return; }
    if (a === 'bf-story') { bf.story = !bf.story; ctx.render(); return; }
    if (!v || v.phase !== 'play' || !v.inGame) return;
    if (a === 'bf-lid') { if (OPT.lidTap) { bf.covered = !bf.covered; ctx.render(); } return; }
    if (a === 'bf-side') { if (!v.canSide) return; const pick = el.dataset.pick; if (v.mySide === pick) return; K().sfx('snap', 0.45); ctx.send({ type: 'side', pick }); return; }
    if (v.stage !== 'bid' || v.turn !== v.me) return;
    const s = selOf(v);
    if (a === 'bf-n' && s) { const n = s.n + (+el.dataset.d); if (legal(v, n, s.f)) setSel(v, ctx, { n, f: s.f }); return; }
    if (a === 'bf-f' && s) { const f = +el.dataset.f, n = legal(v, s.n, f) ? s.n : minFor(v, f); if (n != null) setSel(v, ctx, { n, f }); return; }
    if (a === 'bf-raise' && s) { K().sfx('knock', 0.6); bf.sel = null; ctx.send({ type: 'bid', n: s.n, f: s.f }); return; }
    if (a === 'bf-liar' && v.bid) { ctx.send({ type: 'call' }); }
  }

  window.BigFibUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules, OPT,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first) => { const L0 = bf.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); bf.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording: bots at a quick human pace; my phone sets the claim in the picker, then taps Raise (or Liar!, or a side)
    recGap: 1300,
    recGapFor: (S, m) => (m.type === 'side' ? 600 : m.type === 'call' ? 900 : 1300),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.bfg ' + s);
      if (m.type === 'side') { const b = q('[data-act=bf-side][data-pick="' + m.pick + '"]'); if (!b) return false; b.click(); return true; }
      if (m.type === 'call') { const b = q('[data-act=bf-liar]'); if (!b || b.disabled) return false; b.click(); return true; }
      if (m.type === 'bid') {
        const fc = q('[data-act=bf-f][data-f="' + m.f + '"]'); if (!fc) return false;
        fc.click();
        const step = () => { const n = +(q('.bf-sn') || {}).textContent; if (!n) return; if (n === m.n) { const b = q('[data-act=bf-raise]'); if (b) b.click(); return; } const s = q('[data-act=bf-n][data-d="' + (n < m.n ? 1 : -1) + '"]'); if (!s || s.disabled) { const b = q('[data-act=bf-raise]'); if (b) b.click(); return; } s.click(); setTimeout(step, 260); };
        setTimeout(step, 380); return true;
      }
      return false;
    }
  };
})();
