/* High Board: the phone and the big screen. A summer lido's diving tower, as Matisse-style paper cut-outs on chalk paper
   (games/highboard/art.js). Design: docs/games/highboard.md.
   Phone (D11 zones): the top strip (round, goal, the deck, Rules) · the status line · the table: everyone else as a tower
     (their rungs stacked bottom-up in six slots, this round's score on top, their total underneath), in turn order from the
     seat after mine · the middle band (the deck, the flipped card turning over, the flop odds) · my ladder (six steps rising
     to the top board, my extras, this round and my total) · the button row ([💬] [Dive] [Climb ◔] and so on).
   Big screen: every tower side by side over the pool, the moment and the standings in a side column, the clock plate
     bottom centre (D12). Everything in this game is public except the order of the deck.
   Every string is in strings.js (D13). The shell routes data-act="hb-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const T = () => window.HighBoard;
  const ART = () => window.HighBoardArt;
  const t = I18N.scope('highboard');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const hb = { guide: false, endAsk: 0, sel: null, selKey: '', tuck: false, tuckKey: '', seen: 0, ctx: null, landT: 0, born: {} };
  const LAND = 700;                       // ms into a flip when the card lands on its ladder (the beat is FLIP_MS)
  const since = (v, ago) => (ago || 0) + (Date.now() - (v.receivedAt || Date.now()));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const born = k => (hb.born[k] || (hb.born[k] = Date.now()));
  const ago = k => Date.now() - born(k);
  const meOf = v => v.players.find(p => p.name === v.me);
  const who = (v, n, tv) => (n === v.me && !tv ? t('you') : n);   // raw: t() escapes {name}; HTML sites use whoH
  const whoH = (v, n, tv) => esc(who(v, n, tv));
  const av = (n, s) => K().av(n, s);
  const icon = (k, cls) => (ART() ? ART().icon(k, cls) : '');
  function sprite() { if (typeof document === 'undefined' || document.getElementById('hb-sprite') || !ART()) return; const d = document.createElement('div'); d.innerHTML = ART().sprite(); document.body.appendChild(d.firstChild); }
  const andList = l => (l.length < 2 ? l.join('') : t('and', { a: l.slice(0, -1).join(', '), b: l[l.length - 1] }));
  const C6 = v => (v.consts && v.consts.TOP_N) || 6;

  /* ---------- the flip: until the card lands, the actor's ladder is drawn as it was (nothing is spoiled) ---------- */
  const flipAgo = v => (v.beat && v.stage === 'flip' ? since(v, v.beatAgo) : null);
  function pres(v) {
    const L = v.last, a = flipAgo(v);
    if (!L || a == null || a >= LAND || L.act) return v.players;
    return v.players.map(p => {
      if (p.name !== L.who) return p;
      const r = Object.assign({}, p.row, { nums: p.row.nums.slice(), bonus: p.row.bonus.slice() }), c = L.c;
      if (L.res === 'flop') { r.st = 'in'; r.flopV = null; }
      else if (L.res === 'saved') r.ring = true;
      else if (L.res === 'add' || L.res === 'top') {
        if (c.k === 'n') r.nums.pop(); else if (c.k === 'plus3' || c.k === 'plus5') r.bonus.pop(); else if (c.k === 'dbl') r.dbl = false; else if (c.k === 'ring') r.ring = false;
        if (L.res === 'top') r.st = 'in';
      }
      r.score = T() ? T().scoreOf(Object.assign({}, r, { st: r.st === 'flop' ? 'in' : r.st })) : r.score;
      return Object.assign({}, p, { row: r });
    });
  }
  // the newest card on a ladder pops in once (keyed by the flip's number, so a re-render never replays it)
  const landed = v => { const L = v.last, a = flipAgo(v); return L && (a == null || a >= LAND) ? L : null; };

  /* ---------- the cards ---------- */
  const rot = (v, i) => (((v || 0) * 7 + i * 3) % 7 - 3) * 0.9;
  function card(c, o) {
    o = o || {};
    const cls = 'hb-c k-' + c.k + (o.cls ? ' ' + o.cls : ''), st = 'style="--r:' + rot(c.v || c.k.length, o.i || 0).toFixed(1) + 'deg' + (o.style ? ';' + o.style : '') + '"';
    if (c.k === 'n') return '<span class="' + cls + '" ' + st + '><b>' + c.v + '</b></span>';
    if (c.k === 'plus3' || c.k === 'plus5' || c.k === 'dbl') return '<span class="' + cls + '" ' + st + '><b>' + t('card.' + c.k) + '</b></span>';
    return '<span class="' + cls + '" ' + st + '>' + icon(c.k === 'ring' ? 'ring' : c.k) + '</span>';
  }
  const back = (cls, inner) => '<span class="hb-c hb-back' + (cls ? ' ' + cls : '') + '">' + icon('back') + (inner || '') + '</span>';
  // the extras of a ladder: the Ring, the style points summed, the Twist
  function extras(r, big) {
    const plus = r.bonus.reduce((a, k) => a + (k === 'plus3' ? 3 : 5), 0), out = [];
    if (r.ring) out.push('<i class="hb-x ring" title="' + t('card.name.ring') + '">' + icon('ring') + '</i>');
    if (r.dbl) out.push('<i class="hb-x dbl" title="' + t('card.name.dbl') + '">' + t('card.dbl') + '</i>');
    if (plus) out.push('<i class="hb-x plus" title="' + t('card.name.plus3') + '">+' + plus + '</i>');
    return '<span class="hb-xs' + (big ? ' hb-big' : '') + '">' + out.join('') + '</span>';
  }

  // Gold so far: the best banked dive this round (the round's target for everyone still climbing)
  function goldNow(v) {
    let best = 0, who = [];
    v.players.forEach(p => { const r = p.row; if (p.gone || (r.st !== 'dove' && r.st !== 'top')) return; if (r.score > best) { best = r.score; who = [p.name]; } else if (r.score === best && best > 0) who.push(p.name); });
    return best > 0 ? { best, who } : null;
  }
  const goldMark = () => '<i class="hb-goldnow">' + icon('gold') + '</i>';
  /* ---------- a tower (another player's ladder) ---------- */
  function scoreLabel(r, gold) {
    if (r.st === 'flop') return '<b class="hb-sc flop">' + t('row.flop') + '</b>';
    if (r.st === 'out') return '<b class="hb-sc hb-out">' + t('row.left') + '</b>';
    if (r.st === 'top') return '<b class="hb-sc hb-ontop">' + (gold ? goldMark() : icon('star')) + r.score + '</b>';
    if (r.st === 'dove') return '<b class="hb-sc dove' + (gold ? ' hb-isgold' : '') + '">' + (gold ? goldMark() : r.why === 'whistle' ? icon('whistle') : icon('drop')) + r.score + '</b>';
    return '<b class="hb-sc in">' + (r.nums.length || r.bonus.length || r.dbl ? r.score : '') + '</b>';
  }
  function stackHTML(v, p, r, big) {
    const L = landed(v), N = C6(v), out = [];
    for (let i = 0; i < N; i++) {
      const val = r.nums[i];
      if (val == null && r.st === 'flop' && r.flopV != null && i === r.nums.length) { out.push(card({ k: 'n', v: r.flopV }, { i: 9, cls: 'dup' })); continue; }
      if (val == null) { out.push('<span class="hb-slot' + (i === N - 1 ? ' topslot' : '') + '">' + (i === N - 1 && big ? '+' + v.consts.TOP_BONUS : '') + '</span>'); continue; }
      const fresh = L && L.who === p.name && L.c.k === 'n' && L.c.v === val && (L.res === 'add' || L.res === 'top');
      const hit = r.st === 'flop' && r.flopV === val, k = 'ld' + (L ? L.n : 0);
      out.push(card({ k: 'n', v: val }, { i, cls: (fresh ? 'hb-land' : '') + (hit ? ' hit' : ''), style: fresh ? 'animation-delay:-' + ago(k) + 'ms' : '' }));
    }
    return '<span class="hb-stack">' + out.join('') + '</span>';
  }
  function towerHTML(v, p, o) {
    const r = p.row, turn = v.phase === 'play' && v.turn === p.name && (v.stage === 'turn' || v.stage === 'flip' || v.stage === 'target');
    const pick = o.pick && o.pick.indexOf(p.name) >= 0, sel = pick && hb.sel === p.name;
    const L = landed(v), fresh = L && L.who === p.name && L.res === 'flop' ? ' freshflop' : '';
    const splashed = v.splash && v.splash.who === p.name ? ' splashed' : '';
    const G = goldNow(v), isGold = !!(G && G.who.indexOf(p.name) >= 0 && v.stage !== 'result' && v.stage !== 'done');
    const can = !pick && v.stage === 'target' && v.pick && v.pick.to.indexOf(p.name) >= 0 ? ' hb-canpick' : '';
    return '<div class="hb-tw st-' + r.st + (turn ? ' hb-turn' : '') + (pick ? ' pickable' + (hb.sel && !sel ? ' hb-calm' : '') : '') + (sel ? ' hb-picked' : '') + (p.gone ? ' gone' : '') + fresh + splashed + can + '" data-key="tw-' + esc(p.name) + '"' +
      (pick ? ' data-act="hb-tap" data-n="' + esc(p.name) + '" role="button"' : '') + '>' +
      (p.gone ? '<b class="hb-sc hb-out">' + t('row.left') + '</b>' : scoreLabel(r, isGold)) + stackHTML(v, p, r, o.tv) + extras(r, o.tv) +
      '<span class="hb-av">' + av(p.name, o.tv ? 'lg' : 'sm') + ((v.stage === 'result' || v.stage === 'done') && p.ready ? '<i class="hb-ok">✓</i>' : '') + '</span>' +
      '<b class="hb-nm">' + whoH(v, p.name, o.tv) + '</b><small class="hb-tot">' + p.total + '</small></div>';
  }
  function othersOf(v, players) {
    const n = players.length, mi = players.findIndex(p => p.name === v.me);
    if (mi < 0) return players.slice();
    const out = []; for (let k = 1; k < n; k++) out.push(players[(mi + k) % n]); return out;
  }

  /* ---------- the middle band: the deck, the moment, the odds ---------- */
  function momentHTML(v, tv) {
    const L = v.last, a = flipAgo(v);
    if (v.stage === 'target' && v.pick) return '<div class="hb-moment" data-key="pk' + v.game + '-' + (L ? L.n : 0) + '"><span class="hb-fly hb-still">' + card({ k: v.pick.card }, { cls: 'hb-big' }) + '</span>' +
      '<span class="hb-cap"><b>' + t('card.name.' + v.pick.card) + '</b><small>' + t('mid.help.' + v.pick.card) + '</small></span></div>';
    if (!L || a == null) return '<div class="hb-moment"></div>';
    const k = 'fl' + v.game + '-' + L.n;
    if (L.act === 'whistle') return '<div class="hb-moment" data-key="' + k + 'w"><span class="hb-cap hb-pop">' + icon('whistle', 'hb-capi') + '<b>' + t('mid.whistle') + '</b><small>' + t('mid.whistleOn', { name: who(v, L.tgt, tv) }) + '</small></span></div>';
    const up = L.who !== v.me || tv;
    let cap = L.res === 'flop' ? ['flop', t('mid.flop'), t('mid.flopSub', { name: who(v, L.who, tv), v: L.c.v })]
      : L.res === 'saved' ? ['saved', t('mid.saved'), '']
      : L.res === 'top' ? ['hb-ontop', t('mid.top', { n: v.consts.TOP_BONUS }), '']
      : L.res === 'wait' ? ['', t('card.name.' + L.c.k), t('mid.wait')]
      : L.res === 'lost' ? ['', t('mid.ringLost'), '']
      : L.res === 'pick' ? ['', t('card.name.' + L.c.k), '']
      : L.res === 'give' ? ['', t('card.name.ring'), '']
      : L.c.k !== 'n' ? ['', t('card.name.' + L.c.k), ''] : null;
    if (L.shuf) cap = cap ? [cap[0], cap[1], (cap[2] ? cap[2] + ' · ' : '') + t('mid.reshuffleN', { n: L.shuf })] : ['', t('mid.reshuffle'), t('mid.reshuffleN', { n: L.shuf })];
    return '<div class="hb-moment" data-key="' + k + '">' +
      '<span class="hb-fly' + (up ? ' hb-up' : ' hb-down') + (L.res === 'flop' ? ' flop' : '') + '" style="' + dl(-a) + '">' + card(L.c, { cls: 'hb-big' }) + '</span>' +
      (cap ? '<span class="hb-cap ' + cap[0] + '" style="' + dl(LAND - 150 - a) + '"><b>' + cap[1] + '</b>' + (cap[2] ? '<small>' + cap[2] + '</small>' : '') + '</span>' : '') + '</div>';
  }
  function oddsHTML(v, tv) {
    if (v.stage !== 'turn' || !v.turn || v.beat) return '<span class="hb-odds none"></span>';
    const p = v.players.find(q => q.name === v.turn); if (!p) return '<span class="hb-odds none"></span>';
    if (p.row.ring) return '<span class="hb-odds safe">' + icon('ring') + '<b>' + t('mid.safe') + '</b></span>';
    if (!p.row.nums.length || !v.odds) return '<span class="hb-odds none"></span>';
    const pc = Math.round(v.odds.p * 100), lvl = pc < 12 ? 0 : pc < 25 ? 1 : pc < 40 ? 2 : 3;
    return '<span class="hb-odds l' + lvl + '" title="' + t('mid.oddsTitle', { dup: v.odds.dup, deck: v.deck }) + '"><b>' + t('mid.odds', { p: pc }) + '</b></span>';
  }
  const deckHTML = v => '<span class="hb-deck">' + back('') + '<b>' + v.deck + '</b></span>';
  const midHTML = (v, tv) => '<div class="hb-midband">' + deckHTML(v) + momentHTML(v, tv) + oddsHTML(v, tv) + '</div>';

  /* ---------- my ladder: six steps rising to the top board ---------- */
  function meHTML(v, players, pickList) {
    const me = players.find(p => p.name === v.me); if (!me) return '';
    const r = me.row, N = C6(v), L = landed(v), turn = v.turn === v.me && (v.stage === 'turn' || v.stage === 'flip');
    const steps = [];
    for (let i = 0; i < N; i++) {
      const val = r.nums[i];
      if (val == null) { steps.push('<span class="hb-step' + (i === N - 1 ? ' topslot' : '') + '" style="--i:' + i + '">' + (i === N - 1 ? '<em>+' + v.consts.TOP_BONUS + '</em>' : '') + '</span>'); continue; }
      const fresh = L && L.who === v.me && L.c.k === 'n' && L.c.v === val && (L.res === 'add' || L.res === 'top');
      steps.push('<span class="hb-step" style="--i:' + i + '">' + card({ k: 'n', v: val }, { i, cls: (fresh ? 'hb-land' : '') + (r.st === 'flop' && r.flopV === val ? ' hit' : ''), style: fresh ? 'animation-delay:-' + ago('ld' + L.n) + 'ms' : '' }) + '</span>');
    }
    const pick = pickList && pickList.indexOf(v.me) >= 0, sel = pick && hb.sel === v.me;
    const fresh = L && L.who === v.me && L.res === 'flop' ? ' freshflop' : '';
    const sc = r.st === 'flop' ? '<b class="hb-mysc flop">' + t('row.flop') + '</b>' : '<b class="hb-mysc' + (r.st === 'top' ? ' hb-ontop' : r.st === 'dove' ? ' dove' : '') + '">' + (r.nums.length || r.bonus.length || r.dbl ? r.score : 0) + '</b>';
    return '<div class="hb-me st-' + r.st + (turn ? ' hb-turn' : '') + (pick ? ' pickable' + (hb.sel && !sel ? ' hb-calm' : '') : '') + (sel ? ' hb-picked' : '') + fresh + (v.splash && v.splash.who === v.me ? ' splashed' : '') + (!pick && v.stage === 'target' && v.pick && v.pick.to.indexOf(v.me) >= 0 ? ' hb-canpick' : '') + '"' + (pick ? ' data-act="hb-tap" data-n="' + esc(v.me) + '" role="button"' : '') + '>' +
      '<div class="hb-stairs">' + steps.join('') + (r.st === 'flop' && r.flopV != null ? card({ k: 'n', v: r.flopV }, { cls: 'dup', style: 'left:calc(' + ((Math.max(0, r.nums.indexOf(r.flopV)) + 0.5) * 100 / N).toFixed(1) + '% - 17px);bottom:' + (Math.max(0, r.nums.indexOf(r.flopV)) * 10 + 40) + 'px' }) : '') + '</div>' +
      '<div class="hb-myside">' + extras(r, true) + goldLine(v, r) + '<small>' + t('me.score') + '</small>' + sc + '<small class="hb-mytot">' + t('me.total') + ' <b>' + me.total + '</b> / ' + v.goal + '</small></div></div>';
  }

  function goldLine(v, r) {
    if (v.stage === 'result' || v.stage === 'done') return '';
    const G = goldNow(v);
    if (G && G.who.indexOf(v.me) >= 0) return '<small class="hb-gl hb-has">' + icon('gold') + t('me.goldHeld') + '</small>';
    if (r.st !== 'in' || !G) return '';
    return '<small class="hb-gl' + (r.score > G.best ? ' hb-has' : '') + '">' + icon('gold') + (r.score > G.best ? t('me.goldAhead', { n: G.best }) : t('me.toBeat', { n: G.best })) + '</small>';
  }
  /* ---------- the status line ---------- */
  function status(v, tv) {
    const st = v.stage, me = !tv && v.me, L = v.last;
    if (st === 'result' || st === 'done') return { a: v.tie ? t('st.tie') : t('st.result', { n: v.round }) };
    if (st === 'target' && v.pick) { if (me && v.pick.who === v.me) return { a: t('st.pickMe.' + v.pick.card), cls: 'hb-mine' }; return { a: t('st.pick.' + v.pick.card, { name: (v.pick.who) }) }; }
    if (st === 'flip' && v.splash) return v.splash.who === v.me && !tv ? { a: t('st.splashMe'), cls: 'hb-mine' } : { a: t('st.splashBy', { by: who(v, v.splash.by, tv), name: who(v, v.splash.who, tv) }) };
    if (st === 'flip' && L && L.act === 'whistle') return { a: t('st.whistleBlown', { name: who(v, L.who, tv) }) };
    if (st === 'flip' && L && L.who === v.me && me) {
      const done = flipAgo(v) >= LAND;
      if (done && L.res === 'flop') return { a: t('st.flopMe'), cls: 'flop' };
      if (done && L.res === 'top') return { a: t('st.top'), cls: 'hb-ontop' };
      if (done && L.res === 'saved') return { a: t('mid.saved'), cls: 'hb-mine' };
      if (done && L.res === 'lost') return { a: t('st.ringLost') };
      if (done) return { a: t('st.landed', { card: L.c.k === 'n' ? String(L.c.v) : t('card.name.' + L.c.k) }) };
      return { a: t('st.flipMe'), cls: 'hb-mine' };
    }
    // someone else's big moment (and every moment on the big screen) heads the board once the card lands
    if (st === 'flip' && L && L.who && flipAgo(v) >= LAND && (L.res === 'flop' || L.res === 'top')) {
      return L.res === 'flop' ? { a: t('st.flopBy', { name: who(v, L.who, tv) }), cls: 'flop' } : { a: t('st.topBy', { name: who(v, L.who, tv) }), cls: 'hb-ontop' };
    }
    if (v.turn === v.me && me && (st === 'turn' || st === 'flip')) { const r = (meOf(v) || {}).row || {}; return { a: (r.nums || []).length || (r.bonus || []).length || r.dbl ? t('st.you') : t('st.first'), cls: 'hb-mine' }; }
    if (v.turn) return { a: t('st.climbing', { name: (v.turn) }) };
    return { a: '' };
  }

  /* ---------- the round result: rows by total, the gain, a bar to the goal ---------- */
  function resultRows(v, tv, final) {
    const H = v.hist || [], h = H[H.length - 1] || { gain: {}, scores: {}, gold: [], flops: [], totals: {} }, prev = H[H.length - 2];
    const max = Math.max(v.goal, ...v.players.map(p => p.total));
    const rows = v.players.slice().sort((a, b) => b.total - a.total || a.seat - b.seat);
    const key = 'rs' + v.game + '-' + v.round, el = ago(key);
    return '<ol class="hb-rows' + (rows.length > 5 ? ' dense' : rows.length < 4 ? ' hb-few' : '') + '" style="--goal:' + (100 * v.goal / max).toFixed(1) + '%">' + rows.map((p, i) => {
      const g = (h.gain || {})[p.name] || 0, gold = !final && (h.gold || []).indexOf(p.name) >= 0, flop = (h.flops || []).indexOf(p.name) >= 0;
      const old = prev ? (prev.totals || {})[p.name] || 0 : 0;
      let segs = '';
      if (final) { let acc = 0; segs = H.map((x, j) => { const w = 100 * ((x.gain || {})[p.name] || 0) / max; const s = '<i class="hb-seg s' + (j % 2) + (j === H.length - 1 ? ' hb-last' : '') + '" style="left:' + acc.toFixed(1) + '%;width:' + w.toFixed(1) + '%"></i>'; acc += w; return s; }).join(''); }
      else segs = '<i class="hb-seg old" style="width:' + (100 * (p.total - g) / max).toFixed(1) + '%"></i><i class="hb-seg hb-new" style="left:' + (100 * (p.total - g) / max).toFixed(1) + '%;width:' + (100 * g / max).toFixed(1) + '%;' + dl(400 + i * 120 - el) + '"></i>';
      const medal = final && !p.gone && p.place && p.place <= 3 ? '<i class="hb-medal m' + p.place + '">' + p.place + '</i>' : '<i class="hb-medal">' + (i + 1) + '</i>';
      const gainTxt = final ? '<em class="hb-g"></em>' : p.gone ? '<em class="hb-g hb-left" data-fit>' + t('res.left') + '</em>' : flop ? '<em class="hb-g flop" data-fit>' + t('res.flop') + '</em>' : '<em class="hb-g">+' + g + '</em>';
      return '<li class="' + (p.name === v.me && !tv ? 'hb-mine' : '') + (gold ? ' gold' : '') + '" style="' + dl(150 + i * 90 - el) + '">' + medal + '<span class="hb-av">' + av(p.name, tv ? 'md' : 'sm') + (p.ready && !final ? '<i class="hb-ok">✓</i>' : '') + '</span>' +
        '<b class="hb-rn">' + whoH(v, p.name, tv) + '</b>' + (gold ? '<span class="hb-gold">' + icon('gold') + '</span>' : '<span class="hb-gold none"></span>') + gainTxt +
        '<span class="hb-bar">' + segs + '<i class="hb-goal"></i></span><b class="hb-rt">' + p.total + '</b></li>';
    }).join('') + '</ol>';
  }
  function resultHTML(v, tv) {
    const h = (v.hist || [])[v.hist.length - 1] || {};
    const names = l => andList(l.map(n => '<b>' + whoH(v, n, tv) + '</b>')), sc = h.scores || {}, story = [];
    if ((h.top || []).length) story.push('<li>' + icon('star') + '<span>' + t('res.topLine', { names: names(h.top), n: v.consts.TOP_BONUS }) + '</span></li>');
    if ((h.gold || []).length) story.push('<li>' + icon('gold') + '<span>' + t('res.goldLine', { names: names(h.gold), n: v.consts.GOLD, best: sc[h.gold[0]] || 0 }) + '</span></li>');
    if ((h.flops || []).length) story.push('<li class="hb-sflop"><i class="hb-sfl">' + t('res.flop') + '</i><span>' + t('res.flopLine', { names: names(h.flops), n: h.flops.length }) + '</span></li>');
    return '<div class="hb-res' + (tv ? ' hb-tvm' : '') + '"' + (tv ? '' : ' data-act="hb-tuck"') + '>' + resultRows(v, tv, false) + (story.length ? '<ul class="hb-story">' + story.join('') + '</ul>' : '') + '</div>';
  }

  /* ---------- the buttons ---------- */
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const st = v.stage, end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clk = zero => (v.ms != null && !v.beat && v.msTotal ? { end, total: v.msTotal, zero } : null);
    const wait = (txt, zero) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn('<div class="pk-wait-row hb-wait"><span data-fit>' + txt + '</span></div>', zero ? clk(zero) : null) + '</div></div>';
    const row = (html, zero, cls) => '<div class="pk-turn"><div class="pk-btns ' + (cls || 'hb-two') + '">' + A.clockIn(html, zero && clk(zero) && Object.assign(clk(zero), { pending: true })) + '</div></div>';
    const r = me.row, has = r.nums.length || r.bonus.length || r.dbl;
    if (st === 'turn' || (st === 'flip' && v.turn === v.me && !v.splash)) {
      if (v.turn === v.me) {
        const off = st !== 'turn' ? ' disabled' : '';
        return row('<button class="btn ghost hb-dive' + (has ? ' timed' : '') + '" data-act="hb-dive"' + (has ? off : ' disabled') + '>' + icon('dive', 'hb-bi') + '<span data-fit>' + t('btn.dive') + '</span></button>' +
          '<button class="btn hb-climb' + (has ? '' : ' timed') + '" data-act="hb-climb"' + off + '>' + icon('ladder', 'hb-bi') + '<span data-fit>' + t('btn.climb') + '</span></button>', st === 'turn' ? t(has ? 'clock.dive' : 'clock.climb') : null);
      }
      if (r.st !== 'in') return wait(t('wait.out.' + (r.st === 'top' ? 'top' : r.st === 'flop' ? 'flop' : 'dove'), { n: r.score }), st === 'turn' ? t('clock.pass') : null);
      const nx = nextClimber(v);
      return wait(nx === v.me ? t('wait.next') : t('wait.turn'), st === 'turn' ? t('clock.pass') : null);
    }
    if (st === 'target' && v.pick) {
      if (v.pick.who === v.me) {
        const ok = hb.sel && v.pick.to.indexOf(hb.sel) >= 0;
        const lab = v.pick.card === 'ring' ? t('btn.give') : t('card.name.' + v.pick.card);
        return row('<button class="btn timed hb-go" data-act="hb-pick"' + (ok ? '' : ' disabled') + '>' + icon(v.pick.card, 'hb-bi') + '<span data-fit>' + lab + '</span></button>', t('clock.pick'), 'cols1');
      }
      return wait(t(v.pick.to.indexOf(v.me) >= 0 ? 'wait.picked' : 'wait.notPicked'), t('clock.auto'));
    }
    if (st === 'flip') {
      if (v.splash && v.splash.who === v.me && r.st === 'in') return wait(t('wait.splashed'));
      if (r.st !== 'in') return wait(t('wait.out.' + (r.st === 'top' ? 'top' : r.st === 'flop' ? 'flop' : 'dove'), { n: r.score }));
      return wait(nextClimber(v) === v.me ? t('wait.next') : t('wait.turn'));
    }
    if (st === 'result') {
      if (!me.ready) return row('<button class="btn timed hb-go" data-act="hb-next"><span data-fit>' + t('btn.next') + '</span></button>', t('clock.next'), 'cols1');
      const left = v.players.filter(p => !p.gone && !p.ready);
      return wait(t('wait.ready', { n: left.length, who: left.length === 1 ? (left[0].name) : '' }), t('clock.next'));
    }
    if (st === 'done') return wait(t('wait.beat'));
    return '';
  }
  function nextClimber(v) {
    const o = v.order || [], i = o.indexOf(v.turn);
    for (let k = 1; k <= o.length; k++) { const n = o[(i + k) % o.length], p = v.players.find(q => q.name === n); if (p && p.row.st === 'in' && n !== v.turn) return n; }
    return null;
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    sprite(); hb.ctx = ctx;
    if (v.phase === 'over') return '<section class="pk-ph hb hb-over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn hb-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>';
    // the card lands: draw again then (the beat's own end is a new state from the server)
    const a = flipAgo(v); clearTimeout(hb.landT); if (a != null && a < LAND) hb.landT = setTimeout(() => hb.ctx && hb.ctx.render(), LAND - a + 30);
    const pkey = v.game + ':' + v.round + ':' + (v.pick ? v.pick.who + v.pick.card + (v.last && v.last.n) : '');
    if (hb.selKey !== pkey) { hb.selKey = pkey; hb.sel = null; }
    const rkey = v.game + ':' + v.round + ':' + v.stage;
    if (hb.tuckKey !== rkey) { hb.tuckKey = rkey; hb.tuck = false; }
    const P = pres(v), others = othersOf(v, P), s = status(v);
    const pickList = v.stage === 'target' && v.pick && v.pick.who === v.me ? v.pick.to : null;
    const res = (v.stage === 'result' || v.stage === 'done') && !hb.tuck ? resultHTML(v, false) : '';
    return '<section class="pk-ph hb st-' + v.stage + '">' +
      '<div class="hb-top"><span class="hb-round">' + t('top.round', { n: v.round }) + '</span><span class="hb-goalc">' + t('top.goal', { n: v.goal }) + '</span>' +
      '<button class="pk-guide-btn" data-act="hb-guide">' + t('land.rules') + '</button></div>' +
      '<div class="hb-st' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b>' + ((v.stage === 'result' || v.stage === 'done') && hb.tuck ? '<button class="hb-untuck" data-act="hb-tuck">' + t('res.show') + '</button>' : '') + '</div>' +
      '<div class="hb-play">' +
        '<div class="hb-towers n' + others.length + '">' + others.map(p => towerHTML(v, p, { pick: pickList })).join('') + '</div>' +
        midHTML(v, false) + meHTML(v, P, pickList) + res + '</div>' +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }

  /* ---------- the end ---------- */
  function highlights(v, tv) {
    const st = v.stats || {}, names = v.players.map(p => p.name), out = [];
    const best = (key, min) => { let b = null, l = []; names.forEach(n => { const x = (st[n] || {})[key] || 0; if (x < (min || 1)) return; if (b == null || x > b) { b = x; l = [n]; } else if (x === b) l.push(n); }); return b != null && l.length <= 2 ? { l, n: b } : null; };
    const nm = l => andList(l.map(n => '<b>' + whoH(v, n, tv) + '</b>'));
    const add = (k, key, min) => { const x = best(key, min); if (x) out.push(t(k, { name: nm(x.l), n: x.n })); };
    add('hl.best', 'bestDive', 1); add('hl.top', 'tops'); add('hl.gold', 'golds', 2); add('hl.flops', 'flops', 2); add('hl.bigFlop', 'bigFlop', 15); add('hl.saved', 'saved'); add('hl.whistles', 'whistles', 2);
    return out.length ? '<ul class="hb-hl">' + out.slice(0, tv || v.players.length < 4 ? 6 : 4).map(x => '<li>' + x + '</li>').join('') + '</ul>' : '';
  }
  function endHTML(v, tv) {
    const w = v.winners[0], won = w && w === v.me && !tv, k = 'end' + v.game + (tv ? 't' : ''), el = ago(k);
    const title = w ? (won ? t('end.youWon') : t('end.won', { name: (w) })) : v.why === 'empty' ? t('end.empty') : t('end.host');
    const art = ART() ? ART().endArt(tv ? !!w : won) : '';
    const head = '<div class="hb-endhead">' + art + '<div><h2 class="hb-endt" data-fit>' + title + '</h2><p class="hb-ends">' + t('end.final', { n: v.round }) + ' · ' + t('top.goal', { n: v.goal }) + '</p></div></div>';
    const body = '<div class="hb-endrows" style="' + dl(300 - el) + '">' + resultRows(v, tv, true) + '</div>';
    const hl = highlights(v, tv);
    return '<div class="hb-end' + (tv ? ' hb-tvm' : '') + (w ? ' hb-won' : '') + (v.players.length < 4 ? ' hb-endfew' : '') + '" data-key="' + k + '">' + head + (tv ? '<div class="hb-endcols">' + body + (hl ? '<div><h4>' + t('hl.title') + '</h4>' + hl + '</div>' : '') + '</div>' : body + (hl ? '<h4>' + t('hl.title') + '</h4>' + hl : '')) + '</div>';
  }

  /* ---------- rules and lobby ---------- */
  // the goal the rules promise: the game's own once it runs, else the lobby's choice (Auto: by the seats claimed)
  function goalOf(v) {
    const E = T();
    if (!v) return E && E.autoGoal ? E.autoGoal(5) : 150;
    if (v.phase === 'play' && v.goal) return v.goal;
    return (v.hbOpts && +v.hbOpts.goal) || (E && E.autoGoal ? E.autoGoal((v.claims || []).length) : 150);
  }
  function rules() {
    sprite();
    const E = T() || { TOP_BONUS: 12, GOLD: 8 };
    const ex = [3, 7, 11].map((n, i) => card({ k: 'n', v: n }, { i })).join('') + '<span class="hb-rarrow">→</span>' + card({ k: 'n', v: 7 }, { i: 4, cls: 'dup' });
    const sp = ['ring', 'whistle', 'splash', 'dbl'].map(k => '<span class="hb-rsp">' + card({ k }) + '<b>' + t('card.name.' + k) + '</b></span>').join('');
    return '<div class="pk-rules hb-rules"><img class="rules-cover" src="art/highboard/cover.webp?v=3" alt="" onerror="this.remove()">' +
      '<p>' + t('rules.1') + '</p><p>' + t('rules.2') + '</p><div class="hb-rex">' + ex + '</div>' +
      '<p>' + t('rules.3', { top: E.TOP_BONUS }) + '</p><p>' + t('rules.4', { gold: E.GOLD, goal: goalOf((hb.ctx && hb.ctx.view && hb.ctx.view.phase === 'play') ? hb.ctx.view : (hb.lobbyV || (hb.ctx && hb.ctx.view))) }) + '</p>' +
      '<div class="hb-rex sp">' + sp + '</div><p>' + t('rules.cards') + '</p><p class="hb-rdeck">' + t('rules.deck') + '</p></div>';
  }
  function phoneModal(v) {
    if (!hb.guide) return '';
    return '<div class="modal-bg" data-act="hb-guide"><div class="modal hb-modal"><div class="hb-mscroll"><h3>' + t('name') + '</h3>' + rules() +
      (v.canEnd && v.phase === 'play' ? '<button class="btn ghost hb-endbtn" data-act="hb-endgame">' + (hb.endAsk ? t('end.ask') : t('end.hostBtn')) + '</button>' : '') +
      '</div><button class="btn ghost" data-act="hb-guide">' + I18N.t('close') + '</button></div></div>';
  }
  function lobbyOptsHTML(v, attr) {
    hb.lobbyV = v;   // the rules (drawn next) read the goal from here
    const E = T(), o = Object.assign({}, E ? E.DEFAULTS : { goal: 150, turnSec: 15 }, v.hbOpts || {});
    const row = (key, label, list) => '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    return '<div class="pk-opts">' + row('goal', t('opt.goal'), (E ? E.OPTS_OK.goal : [0, 100, 150, 180]).map(n => [n, n ? t('opt.goal.n', { n }) : t('opt.goal.auto', { n: E ? E.autoGoal((v.claims || []).length) : 150 })])) +
      row('turnSec', t('opt.turnSec'), (E ? E.OPTS_OK.turnSec : [10, 15, 20, 0]).map(n => [n, n ? t('opt.turnSec.n', { n }) : t('opt.turnSec.0')])) + '</div>';
  }

  /* ---------- big screen ---------- */
  let water = '';
  const waterSVG = () => water || (water = '<svg class="hb-water" viewBox="0 0 1600 160" preserveAspectRatio="none" aria-hidden="true">' + ART().wave(1600, 160, { seed: 4 }) + '</svg>');
  function standings(v) {
    const rows = v.players.slice().sort((a, b) => b.total - a.total).slice(0, 8), max = Math.max(v.goal, ...v.players.map(p => p.total));
    return '<ol class="hb-stand">' + rows.map(p => '<li>' + av(p.name, 'sm') + '<b>' + esc(p.name) + '</b><span class="hb-bar"><i class="hb-seg old" style="width:' + (100 * p.total / max).toFixed(1) + '%"></i><i class="hb-goal" style="left:' + (100 * v.goal / max).toFixed(1) + '%"></i></span><em>' + p.total + '</em></li>').join('') + '</ol>';
  }
  function tvHTML(v) {
    sprite();
    if (v.phase === 'over') return '<main class="hb-tv hb-over">' + waterSVG() + endHTML(v, true) + '</main>';
    const st = v.stage, s = status(v, true), end = (v.receivedAt || Date.now()) + (v.ms || 0), P = pres(v);
    let clock = null;
    if (v.ms != null && !v.beat && v.msTotal) {
      if (st === 'turn') { const r = (P.find(p => p.name === v.turn) || {}).row || {}; clock = { end, total: v.msTotal, zero: t((r.nums || []).length || (r.bonus || []).length || r.dbl ? 'tv.clock.turn' : 'tv.clock.first', { name: v.turn }), scope: 'round' }; }
      else if (st === 'target' && v.pick) clock = { end, total: v.msTotal, zero: t('tv.clock.pick', { name: v.pick.who }), scope: 'round' };
      else if (st === 'result') { const L = v.players.filter(p => !p.gone); clock = { end, total: v.msTotal, zero: t('tv.clock.next', { done: L.filter(p => p.ready).length, of: L.length }), scope: 'round' }; }
    }
    const res = st === 'result' || st === 'done' ? resultHTML(v, true) : '';
    return '<main class="hb-tv st-' + st + '">' + waterSVG() +
      '<div class="hb-thead"><span class="hb-round">' + t('top.round', { n: v.round }) + '</span><span class="hb-goalc">' + t('top.goal', { n: v.goal }) + '</span><div class="hb-tst' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b></div></div>' +
      '<div class="hb-tbody"><div class="hb-towers hb-tvm n' + P.length + '">' + P.map(p => towerHTML(v, p, { tv: true })).join('') + '</div>' +
      '<aside class="hb-tside">' + midHTML(v, true) + '<h4>' + t('res.goal') + ' ' + v.goal + '</h4>' + standings(v) + '</aside></div>' + res + K().tvClock(clock) + '</main>';
  }

  /* ---------- moments: sound, the splash, the flop ---------- */
  function jolt(sel, px) {
    const el = document.querySelector(sel); if (!el || !el.animate) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.animate([0, 1, 2, 3, 4, 5].map(i => ({ transform: 'translate(' + ((i % 2 ? 1 : -1) * px * (1 - i / 6)).toFixed(1) + 'px,' + ((i % 3 - 1) * px * 0.4 * (1 - i / 6)).toFixed(1) + 'px)' })).concat([{ transform: 'none' }]), { duration: 420, easing: 'ease-out' });
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, base = tv ? '.hb-tv' : '.pk-ph.hb';
    const buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const later = (ms, f) => setTimeout(f, ms);
    evs.forEach(e => {
      const mine = !tv && e.who === v.me, hear = loud || mine;
      if (e.type === 'round') { if (loud) A.sfx('deal', 0.5); }
      else if (e.type === 'turn') { if (mine) { A.sfx('yourturn', 0.6); buzz([40, 30, 40]); } else if (loud) A.sfx('tick', 0.25); }
      else if (e.type === 'flip') {
        if (hear) A.sfx('flip', 0.5);
        later(LAND, () => {
          if (e.res === 'flop') {
            const big = ((v.players.find(p => p.name === e.who) || {}).row || {}).lost >= 25;
            if (hear) { A.sfx('splat', mine ? 0.9 : 0.6); later(160, () => A.sfx('thump', 0.5)); }
            if (mine && CT) { CT.shake(3, true); buzz([300, 100, 300]); } else if (tv || !quiet) jolt(base + (tv ? ' .hb-towers' : ' .hb-play'), big ? 10 : 5);
          } else if (e.res === 'saved') { if (hear) A.sfx('saved', 0.7); if (mine) buzz([60]); }
          else if (e.res === 'top') { if (hear) { A.sfx('win', 0.7); later(200, () => A.sfx('poppers', 0.5)); } if (CT && (loud || mine)) CT.confetti(mine || tv ? 90 : 40); if (mine) buzz([80, 40, 80, 40, 200]); }
          else if (e.k === 'whistle' || e.k === 'splash' || e.k === 'ring' || e.k === 'dbl') { if (hear) A.sfx(e.k === 'splash' ? 'boing' : e.k === 'ring' ? 'saved' : e.k === 'dbl' ? 'chips' : 'knock', 0.5); }
          else if (hear) A.sfx('snap', 0.55);
        });
      }
      else if (e.type === 'pick') { if (!tv && e.who === v.me) { A.sfx('yourturn', 0.5); buzz([30, 30, 30]); } }
      else if (e.type === 'whistle') { const hit = !tv && e.who === v.me; if (loud || hit || e.by === v.me) A.sfx('thump', 0.6); if (hit && CT) { CT.shake(1, true); buzz([120]); } }
      else if (e.type === 'splash') { const hit = !tv && e.who === v.me; if (loud || hit || e.by === v.me) A.sfx('boing', 0.7); if (hit && CT) { CT.shake(2, true); buzz([80, 40, 80]); } else if (loud) jolt(base + (tv ? ' .hb-towers' : ' .hb-play'), 6); }
      else if (e.type === 'ring') { if (loud || e.who === v.me) A.sfx('coin', 0.5); }
      else if (e.type === 'dive') { if (hear) { A.sfx('chip', 0.5); later(160, () => A.sfx('coin', 0.35)); } }
      else if (e.type === 'reshuffle') { if (loud) A.sfx('shuffle', 0.5); }
      else if (e.type === 'ready') { if (tv) A.sfx('tick', 0.3); }
      else if (e.type === 'roundEnd') { if (loud) { A.sfx('chips', 0.5); if ((e.gold || []).length) later(500, () => A.sfx('chipsWin', 0.5)); } if (!tv && (e.gold || []).indexOf(v.me) >= 0) { A.sfx('chipsWin', 0.6); buzz([60, 40, 60]); } }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        later(400, () => { if (loud || won) { A.sfx('win', 0.7); if (CT) CT.confetti(won || tv ? 120 : 50); } if (won) buzz([100, 50, 100, 50, 300]); });
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'hb-guide') { hb.guide = !hb.guide; ctx.render(); return; }
    if (a === 'hb-endgame') { if (!hb.endAsk) { hb.endAsk = 1; ctx.render(); setTimeout(() => { hb.endAsk = 0; ctx.render(); }, 4000); } else { hb.guide = false; ctx.send({ type: 'endgame' }); } return; }
    if (a === 'hb-tuck') { hb.tuck = !hb.tuck; ctx.render(); return; }
    if (!v || v.phase !== 'play' || v.beat) return;
    if (a === 'hb-climb') { if (v.stage !== 'turn' || v.turn !== v.me) return; K().sfx('knock', 0.4); if (ctx.buzz) ctx.buzz(15); ctx.send({ type: 'climb' }); return; }
    if (a === 'hb-dive') { if (v.stage !== 'turn' || v.turn !== v.me) return; ctx.send({ type: 'dive' }); return; }
    if (a === 'hb-tap') { if (v.stage !== 'target' || !v.pick || v.pick.who !== v.me) return; const n = el.dataset.n; if (v.pick.to.indexOf(n) < 0) return; hb.sel = hb.sel === n ? null : n; K().sfx('chip', 0.4); ctx.render(); return; }
    if (a === 'hb-pick') { if (!hb.sel || v.stage !== 'target') return; K().sfx('knock', 0.5); ctx.send({ type: 'target', to: hb.sel }); return; }
    if (a === 'hb-next') { if (v.stage !== 'result') return; K().sfx('blip', 0.4); ctx.send({ type: 'next' }); }
  }

  window.HighBoardUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first) => { const L0 = hb.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); hb.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording (REC=highboardphone): "you" play through the real buttons
    recGap: 1500,
    recGapFor: (S, m) => (m.type === 'target' ? 2400 : m.type === 'next' ? 3000 : 1500),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.hb ' + s), tap = s => { const e = q(s); if (e) e.click(); return !!e; };
      if (m.type === 'climb') return tap('[data-act=hb-climb]');
      if (m.type === 'dive') return tap('[data-act=hb-dive]');
      if (m.type === 'next') return tap('[data-act=hb-next]');
      if (m.type === 'target') { tap('[data-act=hb-tap][data-n="' + (window.CSS && CSS.escape ? CSS.escape(m.to) : m.to) + '"]'); setTimeout(() => tap('[data-act=hb-pick]'), 900); return true; }
      return false;
    }
  };
})();
