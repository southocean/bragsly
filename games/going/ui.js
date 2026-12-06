/* Sold!: the phone and the big screen (docs/games/going.md "Screens"). A 1925 auction salon in art deco marquetry:
   a macassar wall, maple-ivory lot cards with brass stringing, brass coins, a galuchat-sage plinth top, ebony numbers.
   Everything is flat: no gradients, glow or gloss (the pieces are CSS and the few inline SVGs below).
   Phone (D11, one screen at 390 × 650 with 7 players):
     status   what happens now (whose turn, who took what), Rules; the catalogue strip under it (every number, the shown
              ones in their owner's colour, the lot on the block in brass)
     table    the others in turn order from the player after me: name, their sets folded (the scoring lot in front, the
              rest tucked behind it), "= lot points", the compliments fan while they hold it; a set the lot would join wears
              a sage ring
     block    the lot on its plinth with the pot of coins beside it; on my turn the peek on the lot's foot ("Take it: +27")
     me       my sets (a ghost card shows where the lot would go when it fits), "= points", my purse (only I see it), my bill
     row      [💬] [No bid] [Take it] [Compliments] (the clock ring on the button zero presses; once Compliments is sent its
              slot stays, dimmed, so Take it never moves)  ·  picking a seat for Compliments: [💬] [Back] [Send to Erik], the
              clock on Back, labelled with what zero does  ·  otherwise the wait slot with the chip
   Big screen: the salon wall, the plinth in the middle with the lot and its pot big, seats along the top and bottom in
   table order, the catalogue strip along the bottom, the clock plate, the play-by-play at the side. Never a coin count
   until the end. The shell routes data-act="gg-…" clicks here. */
(function () {
  'use strict';
  const t = I18N.scope('going');
  const K = () => window.Arena;
  const CT = () => window.CardTable;
  const GG = () => window.GoingGone;
  /* The open UI questions (docs/games/going.md "UI choices"), settled the player-friendly way; each is one switch here.
     strip:      the catalogue strip on the phone (false: big screen only)
     peekAlways: the peek on the lot also when it isn't my turn (false: my turn only, when it is the decision)
     ghost:      a dashed ghost card in my sets where the lot on the block would go, when it fits a set
     rings:      a sage ring on every seat's set that the lot on the block would join (the "who wants it" read)
     giftNet:    the Compliments picker shows what the lot does to each seat with the coins on it counted (false: the lot alone)
     giftButton: Compliments is the third button in the row while I hold it (false: tap the lot card to open the picker) */
  const OPT = { strip: true, peekAlways: false, ghost: true, rings: true, giftNet: true, giftButton: true };
  const gg = { guide: false, pick: null, to: null, seen: 0 };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const since = v => Date.now() - ((v.receivedAt || Date.now()) - (v.stageAgo || 0));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const meOf = v => (v.players || []).find(p => p.name === v.me);
  const av = (n, cls) => K().av(n, cls);
  // a player's colour is the shell's (Arena.colorOf: distinct in a room, the same in the lobby, every game and the TV).
  // Here it only marks edges and small cells (the strip, the seat's left edge, the end rows), never a large field
  const seatCol = (v, n) => (K().colorOf ? K().colorOf(n) : '#888');
  const sav = (v, n, cls) => av(n, cls);
  const minus = n => (n < 0 ? '−' + (-n) : String(n));
  // how wide a row of folded sets is, in card widths (a tucked lot shows a little over half a card)
  const TUCK = 0.56;
  const unitsOf = (ss, k) => ss.reduce((a, x) => a + 1 + (x.length - 1) * (k || TUCK), 0);
  // on the end rows a tucked card shows more of itself, so its number is as big as the front one (going.css .gg-erank)
  const TUCK_END = 0.72;
  const names2 = l => l.length === 2 ? t('end.and', { a: l[0], b: l[1] }) : l.join(', ');
  const who = (v, n) => (n === v.me ? t('you') : n);
  const inPlay = v => v.phase === 'play';
  const pickKey = v => v.game + ':' + v.sold + ':' + v.passRun;

  /* ---------- the pieces: drawn in code ---------- */
  // the compliments fan: a half-sunburst of five brass rays on sage (the compliments card's motif)
  const FAN = '<svg class="gg-fan" viewBox="0 0 40 24" aria-hidden="true"><path d="M2 22 A18 18 0 0 1 38 22 Z" fill="var(--gg-sage)"/>' +
    [0, 1, 2, 3, 4].map(i => { const a = Math.PI * (0.1 + 0.2 * i), x = 20 - 17 * Math.cos(a), y = 22 - 17 * Math.sin(a); return '<path d="M20 22 L' + x.toFixed(1) + ' ' + y.toFixed(1) + '" stroke="var(--gg-brass)" stroke-width="2.2"/>'; }).join('') +
    '<path d="M2 22 A18 18 0 0 1 38 22" fill="none" stroke="var(--gg-ebony)" stroke-width="2"/><path d="M1 22.5 H39" stroke="var(--gg-ebony)" stroke-width="2.4"/></svg>';
  // the gavel, flat: ebony head with a brass band, a handle
  const GAVEL = '<svg class="gg-gavel" viewBox="0 0 48 40" aria-hidden="true"><g transform="rotate(-28 24 20)"><rect x="9" y="8" width="24" height="12" rx="2" fill="var(--gg-ebony)" stroke="var(--gg-ivory)" stroke-width="1.4"/>' +
    '<rect x="18" y="8" width="5" height="12" fill="var(--gg-brass)"/><rect x="19" y="20" width="3.2" height="18" rx="1.4" fill="var(--gg-ebony)" stroke="var(--gg-ivory)" stroke-width="1.2"/></g><rect x="6" y="34" width="22" height="4" rx="1" fill="var(--gg-brass)" stroke="var(--gg-ebony)" stroke-width="1"/></svg>';
  const coin = (cls, n) => '<i class="gg-coin' + (cls ? ' ' + cls : '') + '">' + (n != null ? '<b>' + n + '</b>' : '') + '</i>';
  // a lot card: ivory, a thin brass stringing frame, the number in ebony
  const card = (n, cls, attr) => '<i class="gg-c' + (cls ? ' ' + cls : '') + '"' + (attr || '') + '><b>' + n + '</b></i>';

  /* ---------- sets ---------- */
  const setsOf = lots => (GG() ? GG().sets(lots) : []);
  const touches = (set, lot) => lot != null && (set[set.length - 1] + 1 === lot || set[0] - 1 === lot);
  // one set folded: the scoring (lowest) lot in front, the rest tucked behind it; ghost = the lot on the block, drawn dashed
  function setHTML(set, o) {
    o = o || {};
    const cls = 'gg-set' + (o.ring ? ' ring' : '') + (o.fresh != null && set.indexOf(o.fresh) >= 0 ? ' fresh' : '');
    return '<span class="' + cls + '">' + set.map((x, i) => card(x, (i ? 't' : 'f') + (x === o.ghost ? ' ghost' : '') + (x === o.fresh ? ' new' : ''),
      x === o.fresh && o.freshAt != null ? ' style="' + dl(o.freshAt) + '"' : '')).join('') + '</span>';
  }
  // the newest lot of a seat lands after its flight (the took / fin beat); a re-render continues it, never replays it
  // (the delay is fixed at the first render of this landing: a later render must not shorten it, or the card shows early)
  const freshMemo = {};
  function freshOf(v, name) {
    const l = v.last, st = v.stage;
    if (!l || l.to !== name || (st !== 'took' && st !== 'fin')) return {};
    const k = v.game + ':' + l.i;
    if (freshMemo.k !== k) { freshMemo.k = k; freshMemo.d = (l.how === 'gift' ? 850 : 600) - since(v); }
    return { fresh: l.lot, freshAt: freshMemo.d };
  }
  function lotsHTML(v, p, o) {
    o = o || {};
    const lot = v.lot, st = v.stage;
    let lots = p.lots.slice(), ghost = null;
    const fits = lot != null && st === 'turn' && p.wants != null && p.wants <= 0;
    if (o.ghost && fits) { lots = lots.concat([lot]); ghost = lot; }
    const f = freshOf(v, p.name);
    const sets = setsOf(lots);
    if (!sets.length) return '<span class="gg-none"></span>';
    return sets.map(s => setHTML(s, { ring: o.rings && fits && !ghost && touches(s, lot), ghost, fresh: f.fresh, freshAt: f.freshAt })).join('');
  }

  /* ---------- phone: status and the catalogue strip ---------- */
  function statusText(v) {
    const st = v.stage, l = v.last;
    if (gg.pick === pickKey(v) && v.canGift) return t('gift.pick', { lot: v.lot });
    if (st === 'deal') return t('st.deal', { lot: v.lot });
    if (st === 'turn') {
      // the wait slot says whose turn it is; the status says what is at stake
      if (v.turn === v.me) return v.coins === 0 ? t('st.broke') : t('st.yourTurn', { lot: v.lot });
      return t('st.lot', { lot: v.lot, pot: t('lot.pot', { n: v.pot || 0 }) });
    }
    if ((st === 'took' || st === 'fin') && l) {
      if (l.how === 'gift') return l.to === v.me ? t('st.giftMe', { name: l.by, lot: l.lot }) : l.by === v.me ? t('st.giftBy', { lot: l.lot, to: l.to }) : t('st.gift', { name: l.by, lot: l.lot, to: l.to });
      return l.to === v.me ? t('st.tookMe', { lot: l.lot }) : t('st.took', { name: l.to, lot: l.lot });
    }
    return '';
  }
  function status(v) {
    const txt = statusText(v), len = txt.replace(/<[^>]*>/g, '').length;
    return '<div class="gg-status"><b class="gg-stxt' + (len > 44 ? ' xl' : len > 30 ? ' l' : '') + '">' + txt + '</b><button class="pk-guide-btn gg-rules-btn" data-act="gg-guide">' + t('rules.btn') + '</button></div>';
  }
  // every number in the catalogue: shown lots in their owner's colour, the one on the block in brass, the rest blank
  // (still to come, or withdrawn: nobody knows which until the end, when the withdrawn ones are struck through)
  function strip(v, tv, end) {
    const lo = v.low || 5, hi = v.high || 34, own = {};
    v.players.forEach(p => (p.lots || []).forEach(x => { own[x] = p.name; }));
    const out = v.out || [], up = v.lot != null ? v.lot : (v.stage === 'took' || v.stage === 'fin') && v.last ? v.last.lot : null;
    let h = '';
    for (let x = lo; x <= hi; x++) {
      const o = own[x], cls = x === up ? ' up' : o ? ' own' : out.indexOf(x) >= 0 ? ' out' : '';
      h += '<i class="gg-k' + cls + '"' + (o && x !== up ? ' style="--oc:' + seatCol(v, o) + '"' : '') + '>' + x + '</i>';
    }
    return '<div class="gg-strip' + (tv ? ' tv' : '') + (end ? ' end' : '') + '" style="--nk:' + (hi - lo + 1) + '" aria-label="' + t('unseen', { n: v.unseen || 0 }) + '">' + h + '</div>';
  }

  /* ---------- the table: the others in turn order from the player after me ---------- */
  function ring(v) {
    const ps = v.players.slice(), i = ps.findIndex(p => p.name === v.me);
    return i < 0 ? ps : ps.slice(i + 1).concat(ps.slice(0, i));
  }
  function picking(v) { return gg.pick === pickKey(v) && v.canGift; }
  function giftNet(v, p) { return OPT.giftNet ? (p.wants || 0) - (v.pot || 0) : p.wants || 0; }
  function seatHTML(v, p, tv) {
    const pk = !tv && picking(v), can = pk && !p.gone && p.name !== v.me, sel = pk && gg.to === p.name;
    const cls = (p.turn ? ' turn' : '') + (p.gone ? ' gone' : '') + (can ? ' pick' : '') + (sel ? ' sel' : '') + (pk && !can ? ' nopick' : '');
    // the picker's tag sits in the seat's header (where the fan was), never on the border
    const tag = can ? (() => { const n = giftNet(v, p); return '<i class="gg-adds' + (n <= 0 ? ' free' : '') + '"><span data-fit>' + (n <= 0 ? t('gift.free') : t('gift.adds', { n })) + '</span></i>'; })() : '';
    // a long row of sets shrinks its cards to fit the seat (phone: about 128px beside the points in two columns)
    let sz = '';
    if (!tv) {
      const ss = setsOf(p.lots || []), u = unitsOf(ss, 0.64), W = v.players.length - 1 <= 2 ? 270 : 104;
      const cap = ss.length >= 5 ? 17 : ss.length >= 4 ? 18 : 21;
      if (u) { const c = Math.min(cap, Math.floor((W - 4 * (ss.length - 1)) / u)); if (c < 21) sz = ' style="--cw:' + Math.max(14, c) + 'px"'; }
    }
    const lots = '<span class="gg-sets"' + sz + '>' + lotsHTML(v, p, { rings: OPT.rings }) + '</span>';
    const side = tag || (p.gone ? '<i class="gg-leftp"><span data-fit>' + t('seat.left') + '</span></i>' : p.gift ? '<span class="gg-hold" title="' + t('compliments.held') + '">' + FAN + '</span>' : '');
    return '<div class="gg-seat' + cls + '" style="--sc:' + seatCol(v, p.name) + '" data-gg-seat="' + esc(p.name) + '"' + (can ? ' data-act="gg-to" data-to="' + esc(p.name) + '" role="button"' : '') + '>' +
      '<div class="gg-sh">' + sav(v, p.name, tv ? 'md' : 'sm') + '<b class="' + (p.name.length > 8 ? 'long' : '') + '">' + esc(p.name) + '</b>' + side + '</div>' +
      '<div class="gg-sl">' + lots + '<em class="gg-pts" aria-label="' + t('pts', { n: p.points }) + '">' + p.points + '</em></div></div>';
  }
  function table(v) {
    const others = ring(v).filter(p => p.name !== v.me), n = others.length;
    const cols = n <= 2 ? 1 : 2;
    return '<div class="gg-table c' + cols + ' n' + n + (picking(v) ? ' picking' : '') + '">' + others.map(p => seatHTML(v, p, false)).join('') + '</div>';
  }

  /* ---------- the block: the lot on its plinth, the pot beside it ---------- */
  // the pot as a heap of brass coins (rows of 3, 3, 2…, at most 13 drawn), the newest dropping in; the count in brass on top.
  // It hangs beside the lot, so the lot stays centred on the plinth however big the pot grows
  function potHTML(n, tv) {
    const W = [3, 3, 2, 2, 1, 1, 1], coins = [];
    let i = 0;
    W.forEach((w, row) => { for (let c = 0; c < w && i < n; c++, i++) coins.push('<i class="gg-pc" style="--x:' + (c + (3 - w) / 2 + (row % 2 ? 0.12 : 0)) + ';--y:' + row + '"></i>'); });
    let rows = 0, k = 0; while (k < Math.min(n, 13)) k += W[rows++];
    return '<div class="gg-pot' + (n ? '' : ' empty') + '"><b class="gg-pn">' + n + '</b><span class="gg-heap" style="--hr:' + Math.max(1, rows) + '">' + coins.join('') + '</span></div>';
  }
  function peekHTML(v) {
    if (v.cost == null || v.lot == null) return '';
    if (!(OPT.peekAlways || (v.turn === v.me && v.stage === 'turn'))) return '';
    const c = v.cost, me = meOf(v), w = me ? me.wants : null;
    const txt = c > 0 ? t('cost.up', { n: c }) : c === 0 ? t('cost.free') : t('cost.down', { n: -c });
    const why = w != null && w <= 0 ? (w < -1 ? t('cost.bridge') : t('cost.fits')) : '';
    return '<span class="gg-peek ' + (c > 0 ? 'up' : 'down') + '"><b>' + txt + '</b>' + (why ? '<small>' + why + '</small>' : '') + '</span>';
  }
  function blockHTML(v, tv) {
    const st = v.stage, l = v.last, el = since(v);
    const sold = (st === 'took' || st === 'fin') && l;
    let lotH = '', stamp = '';
    if (sold) {
      lotH = card(l.lot, 'gg-lot sold' + (l.how === 'gift' ? ' gift' : ''), ' data-key="S' + v.game + '-' + l.i + '" data-gg-lot style="' + dl(-el) + '"');
      // a take: the "Sold!" stamp (the nudge, every few turns). Compliments: the room's big moment, a banner across the
      // block with the stamp big and who sent it to whom, while the lot flies across the table
      stamp = l.how === 'gift'
        ? '<div class="gg-gban" data-key="gb' + v.game + '-' + l.i + '"><i class="gg-stamp gift big">' + t('mo.gift') + '</i>' +
          '<span class="gg-gwho">' + sav(v, l.by, tv ? 'md' : 'sm') + '<b>' + esc(who(v, l.by)) + '</b><i class="gg-arr">→</i>' + card(l.lot, 'gg-gcard') + '<i class="gg-arr">→</i>' + sav(v, l.to, tv ? 'md' : 'sm') + '<b>' + esc(who(v, l.to)) + '</b></span></div>'
        : '<i class="gg-stamp" data-key="st' + v.game + '-' + l.i + '">' + t('mo.gone') + '</i>';
    } else if (v.lot != null) {
      lotH = card(v.lot, 'gg-lot' + (st === 'deal' ? ' rise' : ''), ' data-key="L' + v.game + '-' + v.sold + '" data-gg-lot' + (st === 'deal' ? ' style="' + dl(-el) + '"' : '')) + (tv ? '' : peekHTML(v));
    }
    const pot = sold ? 0 : v.pot || 0;
    const meta = '<span class="gg-meta">' + t('left', { n: v.left || 0 }) + ' · ' + t('hidden', { n: v.hidden || 0 }) + '</span>';
    const gift = sold && l.how === 'gift';
    return '<div class="gg-block' + (tv ? ' tv' : '') + ' st-' + st + (gift ? ' gifting' : '') + '">' +
      '<div class="gg-stage"><div class="gg-on">' + lotH + (gift ? '' : stamp) + potHTML(pot, tv) + '</div></div>' +
      '<div class="gg-plinth"><i></i><i></i><i></i></div>' + meta + (gift ? stamp : '') + '</div>';
  }

  /* ---------- my zone: my sets, my purse (private), my bill ---------- */
  function mine(v) {
    const me = meOf(v); if (!me || !v.inGame) return '';
    const sets = '<span class="gg-sets">' + lotsHTML(v, me, { ghost: OPT.ghost }) + '</span>';
    const nLots = me.lots.length + (v.lot != null && me.wants != null && me.wants <= 0 ? 1 : 0);
    return '<div class="gg-me' + (me.turn ? ' turn' : '') + (nLots > 9 ? ' many' : nLots > 6 ? ' more' : '') + '" style="--sc:' + seatCol(v, me.name) + '" data-gg-seat="' + esc(me.name) + '">' +
      '<div class="gg-mlots">' + sets + '<em class="gg-pts">' + me.points + '</em></div>' +
      '<div class="gg-purse" aria-label="' + t('purse', { n: v.coins || 0 }) + '">' + coin('', v.coins == null ? '' : v.coins) + '<small>' + t('purse.only') + '</small></div>' +
      '<div class="gg-bill"><small>' + t('bill.label') + '</small><b>' + (v.myScore != null ? minus(v.myScore) : '') + '</b>' + (v.myGift ? '<span class="gg-hold me" title="' + t('compliments.how') + '">' + FAN + '</span>' : '') + '</div></div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    if (gg.pick && gg.pick !== pickKey(v)) { gg.pick = null; gg.to = null; }
    if (v.phase === 'over') return '<section class="pk-ph ggp over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn gg-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>';
    const st = v.stage, myTurn = st === 'turn' && v.turn === v.me && v.inGame;
    return '<section class="pk-ph ggp st-' + st + (myTurn ? ' myturn' : '') + ' n' + v.players.length + '">' + status(v) +
      (OPT.strip ? strip(v, false) : '') +
      '<div class="gg-body">' + table(v) + blockHTML(v, false) + mine(v) + '</div>' +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone || !v.inGame) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clk = (zero, o) => (v.ms != null && v.msTotal && v.stage === 'turn' ? Object.assign({ end, total: v.msTotal, zero }, o || {}) : null);
    const row = (h, cols, cls) => '<div class="pk-turn"><div class="pk-btns cols' + (cols || 1) + (cls ? ' ' + cls : '') + '">' + h + '</div></div>';
    const wait = (txt, o) => row(A.clockIn('<div class="pk-wait-row gg-wait"><span>' + txt + '</span></div>', o));
    const st = v.stage, l = v.last;
    if (st === 'turn' && v.turn === v.me) {
      const zero = v.auto === 'take' ? t('clock.take') : t('clock.pass');
      if (picking(v)) {
        // the clock sits on Back (the way back to the No bid row) and says from the start what zero does
        const c = clk(zero, { ring: true, pending: true });
        const keep = '<button class="btn ghost gg-keep' + (c ? ' timed' : '') + '" data-act="gg-keep">' + (c ? A.clock(c) : '') + '<span class="gg-bl" data-fit>' + t('btn.cancel') + '</span></button>';
        const send = '<button class="btn gg-send" data-act="gg-send"' + (gg.to ? '' : ' disabled') + '>' + FAN + '<span class="gg-bl" data-fit>' + (gg.to ? t('btn.sendTo', { name: gg.to }) : t('btn.send')) + '</span></button>';
        return row(keep + send, 2, 'gg-pickrow');
      }
      const c = clk(zero, { ring: true, pending: true });
      const timed = k => (c && v.auto === k ? ' timed' : '');
      const pass = '<button class="btn gg-pass' + timed('pass') + '" data-act="gg-pass"' + (v.canPass ? '' : ' disabled') + '>' + (c && v.auto === 'pass' ? A.clock(c) : '') + '<span class="gg-bl" data-fit>' + t('btn.pass') + '</span></button>';
      const take = '<button class="btn gg-take' + timed('take') + '" data-act="gg-take">' + (c && v.auto === 'take' ? A.clock(c) : '') + '<span class="gg-bl" data-fit>' + t('btn.take') + '</span></button>';
      // Compliments keeps its slot once sent (dimmed), so No bid and Take it never move
      const gift = !OPT.giftButton ? '' : v.canGift ? '<button class="btn gg-gift" data-act="gg-gift">' + FAN + '<span class="gg-gl" data-fit>' + t('btn.gift') + '</span></button>'
        : '<div class="gg-spent" aria-hidden="true">' + FAN + '<span class="gg-gl" data-fit>' + t('compliments.used') + '</span></div>';
      return row(pass + take + gift, gift ? 3 : 2, gift ? 'gg-three' : '');
    }
    if (st === 'turn') return wait(t('wait.turn', { name: v.turn }), clk(t('clock.other')));
    if (st === 'deal') return wait(v.turn === v.me ? t('wait.youOpen') : t('wait.opens', { name: v.turn }));
    if (st === 'took' && l) return wait(l.to === v.me ? t('wait.youNext') : t('wait.nameNext', { name: l.to }));
    if (st === 'fin') return wait(t('wait.end'));
    return wait(t('wait.next'));
  }

  /* ---------- the end: the final bill, every purse opened, the withdrawn lots, the highlights ---------- */
  function endHTML(v, tv) {
    const ps = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || a.score - b.score), W = v.winners || [];
    const el = since(v), k = 'ggend' + v.game + (tv ? 't' : ''), n = ps.length;
    const title = !W.length ? t('end.title') : W.length === 1 && W[0] === v.me && !tv ? t('end.you') : t('end.win', { names: names2(W), n: W.length });
    const sub = v.why === 'host' ? t('end.host') : v.why === 'empty' ? t('end.empty') : t('end.lowest');
    // last place first, the winner last (the bill folds, then the purse opens, then the total)
    const R0 = 500, RS = tv ? 420 : 300;
    // the lot cards size to the measured sets column (container query): the widest row (in card widths, see unitsOf) fits;
    // under the floor size a row's sets wrap to a second line instead of clipping
    const U = Math.max(1, ...ps.map(p => unitsOf(setsOf(p.lots || []), TUCK_END))), NS = Math.max(1, ...ps.map(p => setsOf(p.lots || []).length));
    const fitSets = '--u:' + U.toFixed(2) + ';--gs:' + (NS - 1) * (tv ? 0.7 : 3) + (tv ? 'vh' : 'px');
    const rows = '<ol class="gg-erank n' + n + '">' + ps.map((p, i) => {
      const at = R0 + (n - 1 - i) * RS;
      const sets = setsOf(p.lots || []).map(s => setHTML(s)).join('');
      return '<li class="' + (W.indexOf(p.name) >= 0 ? 'win' : '') + (p.name === v.me ? ' me' : '') + (p.gone ? ' gone' : '') + '" style="--sc:' + seatCol(v, p.name) + ';' + dl(at - el) + '">' +
        '<span class="gg-rpos">' + (p.place <= 3 && !p.gone ? ['🥇', '🥈', '🥉'][p.place - 1] : p.place || '') + '</span>' + sav(v, p.name, tv ? 'md' : 'sm') +
        '<b class="gg-rname">' + esc(who(v, p.name)) + '</b><span class="gg-sets" style="' + fitSets + '">' + sets + '</span>' +
        '<em class="gg-rpts">' + (p.points || 0) + '</em>' +
        '<span class="gg-rcoin" style="' + dl(at + 160 - el) + '">' + coin('sm') + '−' + (p.coins || 0) + '</span>' +
        '<b class="gg-rbill" style="' + dl(at + 320 - el) + '">' + (p.score != null ? minus(p.score) : '') + '</b></li>';
    }).join('') + '</ol>';
    const after = R0 + n * RS + 200;
    // the whole catalogue: every lot in its owner's seat colour, the withdrawn ones struck through ("was my 24 ever coming?")
    const out = (v.out || []).length ? '<div class="gg-ebox gg-eout" style="' + dl(after - el) + '"><h4>' + t('end.out') + '</h4>' + strip(v, tv, true) + '</div>' : '';
    const st = v.stats || {}, nm = Object.keys(st);
    const best = key => { let b = 0, w = []; nm.forEach(x => { const y = (st[x] || {})[key] || 0; if (y > b) { b = y; w = [x]; } else if (y === b && y > 0) w.push(x); }); return b ? { w, n: b } : null; };
    const told = {}, story = storyHTML(v, ps, W, tv, R0 + n * RS - el, told);
    const hl = [], live = ps.filter(p => !p.gone).length, nmz = x => names2(x.w.slice(0, 2).map(q => who(v, q)));
    const say = (x, key, min) => { if (x && x.n >= (min || 1) && x.w.length < live) hl.push('<li>' + t(key, { name: nmz(x), n: x.n }) + '</li>'); };
    if (!told.gift) say(best('bestGift'), 'hl.gift', 1);
    say(best('bigPot'), 'hl.pot', 3); say(best('longSet'), 'hl.set', 3); if (!told.ouch) say(best('worst'), 'hl.ouch', 10); say(best('passes'), 'hl.tight', 1);
    const cap = tv ? 4 : n >= 7 ? 1 : n >= 5 ? 2 : 3;
    const hls = hl.length ? '<div class="gg-ebox gg-ehl" style="' + dl(after + 250 - el) + '"><h4>' + t('hl.title') + '</h4><ul>' + hl.slice(0, cap).join('') + '</ul></div>' : '';
    return '<div class="gg-end' + (tv ? ' tv' : '') + ' n' + n + '" data-key="' + k + '" data-keep="' + k + '">' +
      '<div class="gg-ehead">' + GAVEL + '<div><h2>' + title + '</h2><p>' + sub + '</p></div></div>' + story +
      '<div class="gg-ebox gg-erk"><h4>' + t('end.title') + '</h4>' + rows + '</div><div class="gg-eside">' + (tv ? '' : out) + hls + '</div>' + (tv ? out : '') + '</div>';
  }

  // the one line that decided the game: compliments to the winner that didn't stop them, a loser's worst buy, a winning
  // bridge, or how close it was
  function storyHTML(v, ps, W, tv, d, told) {
    const H = v.hist || [], live = ps.filter(p => !p.gone), win = W[0];
    let line = '';
    const gw = H.filter(h => h.how === 'gift' && W.indexOf(h.to) >= 0).sort((a, b) => (b.delta - b.pot) - (a.delta - a.pot))[0];
    const bad = H.filter(h => W.indexOf(h.to) < 0 && h.delta - h.pot >= 10).sort((a, b) => (b.delta - b.pot) - (a.delta - a.pot))[0];
    const br = H.filter(h => h.to === win && h.delta < -1).sort((a, b) => a.delta - b.delta)[0];
    const mine = n => !tv && n === v.me;
    const nm = (n, cap) => (mine(n) ? (cap ? t('you') : t('you.low')) : n);
    told.gift = !!(gw || (bad && bad.how === 'gift')); told.ouch = !gw && !!bad && bad.how !== 'gift';
    if (gw) line = t('story.giftWon', { by: nm(gw.by, true), to: nm(gw.to), lot: gw.lot });
    else if (bad) line = bad.how === 'gift' ? t('story.gift', { by: nm(bad.by, true), to: nm(bad.to), lot: bad.lot, d: bad.delta - bad.pot })
      : t(mine(bad.to) ? 'story.ouchYou' : 'story.ouch', { name: bad.to, lot: bad.lot, n: bad.pot, d: bad.delta - bad.pot });
    else if (br) line = t(mine(br.to) ? 'story.bridgeYou' : 'story.bridge', { name: br.to, lot: br.lot, d: -br.delta });
    else if (live.length > 1 && W.length === 1 && live[1].score != null && live[0].score != null && live[1].score > live[0].score) line = t('story.close', { n: live[1].score - live[0].score });
    return line ? '<p class="gg-story" style="' + dl(d) + '">' + line + '</p>' : '';
  }

  /* ---------- rules ---------- */
  function rules() {
    const G = GG() || { LOW: 5, HIGH: 34, OUT: 8 };
    return '<div class="pk-rules gg-rules"><p class="gg-rwho">' + t('rules.who') + '</p>' +
      '<p>' + t('rules.1', { lo: G.LOW, hi: G.HIGH, out: G.OUT }) + '</p><p>' + t('rules.2') + '</p><p>' + t('rules.3') + '</p>' +
      '<h4>' + t('rules.sets') + '</h4>' +
      '<div class="gg-rex">' + setHTML([20, 21, 22]) + '<b class="gg-req">= 20</b></div><p class="gg-rcap">' + t('rules.exSet') + '</p>' +
      '<div class="gg-rex">' + setHTML([20]) + setHTML([22]) + '<b class="gg-req">= 42</b><span class="gg-rarr">→</span>' + setHTML([20, 21, 22], { ghost: 21 }) + '<b class="gg-req">= 20</b></div>' +
      '<p class="gg-rcap">' + t('rules.exBridge') + '</p>' +
      '<p class="gg-rpeek"><span class="gg-peek down"><b>' + t('cost.down', { n: 22 }) + '</b></span><span>' + t('rules.peek') + '</span></p>' +
      '<h4>' + t('compliments') + '</h4><p class="gg-rgift">' + FAN + '<span>' + t('rules.4') + '</span></p></div>';
  }
  function phoneModal() {
    if (!gg.guide) return '';
    return '<div class="modal-bg" data-act="gg-guide"><div class="modal gg-modal"><div class="gg-mscroll"><h3>' + GAVEL + t('name') + '</h3>' + rules() + '</div><button class="btn ghost gg-close" data-act="gg-guide">' + t('rules.close') + '</button></div></div>';
  }
  function lobbyOptsHTML(v, attr) {
    const G = GG() || {}, o = Object.assign({ turnSec: 15, hints: 'on' }, v.ggOpts || {}), n = (v.claims || []).length;
    const line = n >= 3 && n <= 7 && G.COINS ? '<p class="gg-lobline">' + t('opt.line', { n, c: G.COINS(n), lo: G.LOW, hi: G.HIGH }) + '</p>' : '<p class="gg-lobline">' + t('opt.needs') + '</p>';
    const row = CT() && CT().optsRow ? CT().optsRow : (vv, a, key, label, list, oo) => '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(oo[key]) === String(x[0]) ? '' : ' ghost') + '" ' + a + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    return '<div class="pk-opts">' + line +
      row(v, attr, 'turnSec', t('opt.turn'), [10, 15, 25].map(s => [s, t('opt.sec', { n: s })]).concat([[0, t('opt.off')]]), o) +
      row(v, attr, 'hints', t('opt.hints'), [['on', t('opt.on')], ['off', t('opt.off')]], o) + '</div>';
  }

  /* ---------- big screen ---------- */
  function tvStatus(v) {
    const st = v.stage, l = v.last;
    if (st === 'deal') return t('st.deal', { lot: v.lot });
    if (st === 'turn') return v.around ? t('st.lap', { n: v.pot, lot: v.lot }) : t('st.turn', { name: v.turn });
    if ((st === 'took' || st === 'fin') && l) return l.how === 'gift' ? t('st.gift', { name: l.by, lot: l.lot, to: l.to }) : t('st.took', { name: l.to, lot: l.lot });
    return '';
  }
  function logText(l) {
    if (!l) return '';
    if (typeof l === 'string') return esc(l);
    return t(l.k.replace(/^going\./, ''), l.p || {});
  }
  // a half-sunburst inlay rising from the lower-left corner: even rays in two wood tones, ivory stringing between
  function sunburst() {
    const R = 100, rays = 10, p = [];
    for (let i = 0; i < rays; i++) {
      const a0 = (Math.PI / 2) * i / rays, a1 = (Math.PI / 2) * (i + 1) / rays;
      p.push('<path d="M0 100 L' + (R * Math.cos(a0)).toFixed(2) + ' ' + (100 - R * Math.sin(a0)).toFixed(2) + ' A100 100 0 0 0 ' + (R * Math.cos(a1)).toFixed(2) + ' ' + (100 - R * Math.sin(a1)).toFixed(2) + ' Z" fill="' + (i % 2 ? 'var(--gg-wood2)' : 'var(--gg-wood1)') + '" stroke="var(--gg-ivory)" stroke-width=".5"/>');
    }
    return '<svg class="gg-sun" viewBox="0 0 100 100" preserveAspectRatio="xMinYMax meet" aria-hidden="true">' + p.join('') + '<path d="M0 100 L0 64 A36 36 0 0 1 36 100 Z" fill="var(--gg-brass)" stroke="var(--gg-ivory)" stroke-width=".5"/></svg>';
  }
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="gg-tv over"><div class="gg-salon">' + sunburst() + endHTML(v, true) + '</div></main>';
    const A = K(), st = v.stage, ps = v.players, n = ps.length;
    let clock = null;
    if (v.ms != null && v.msTotal && st === 'turn') clock = { end: (v.receivedAt || Date.now()) + v.ms, total: v.msTotal, zero: t('clock.other'), scope: 'turn', who: v.turn };
    const top = Math.ceil(n / 2), rowA = ps.slice(0, top), rowB = ps.slice(top).reverse();
    const logs = (v.log || []).slice(-12).reverse().map((l, i) => '<li class="' + (i ? '' : 'new') + '">' + logText(l) + '</li>').join('');
    return '<main class="gg-tv st-' + st + ' n' + n + '"><div class="gg-salon">' + sunburst() +
      '<div class="gg-trow top c' + rowA.length + '">' + rowA.map(p => seatHTML(v, p, true)).join('') + '</div>' +
      '<div class="gg-tmid"><b class="gg-tstat" data-fit>' + tvStatus(v) + '</b>' + blockHTML(v, true) + '</div>' +
      '<div class="gg-trow bot c' + rowB.length + '">' + rowB.map(p => seatHTML(v, p, true)).join('') + '</div>' +
      strip(v, true) + '</div>' +
      '<aside class="gg-tlog"><h3>' + t('tv.log') + '</h3><ul>' + logs + '</ul></aside>' + A.tvClock(clock) + '</main>';
  }

  /* ---------- moments: coins drop, lots fly, compliments land ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  const q = (root, s) => document.querySelector(root + ' ' + s);
  const seatEl = (root, n) => q(root, '[data-gg-seat="' + (window.CSS && CSS.escape ? CSS.escape(n) : n) + '"]');
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sticker(el, text, cls) {
    if (!el) return;
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const s = document.createElement('div'); s.className = 'gg-sticker' + (cls ? ' ' + cls : ''); s.textContent = text;
    s.style.top = (r.top + r.height / 2) + 'px'; s.style.left = '-999px';
    document.body.appendChild(s);
    const box = (el.closest('.pk-ph') || document.body).getBoundingClientRect(), w = s.offsetWidth, L = Math.max(0, box.left) + 8, Rr = Math.min(innerWidth, box.right) - 8;
    s.style.left = Math.max(L + w / 2, Math.min(Rr - w / 2, r.left + r.width / 2)) + 'px';
    setTimeout(() => s.remove(), 1700);
  }
  function jolt(el, n) { if (el && el.animate && !calm()) el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-' + n + 'px)' }, { transform: 'translateX(' + n + 'px)' }, { transform: 'translateX(0)' }], { duration: 260, iterations: 2 }); }
  function redEdge() { const d = document.createElement('div'); d.className = 'ct-hit me'; document.body.appendChild(d); d.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => d.remove(); }
  // a piece flies from one element to another (a coin into the pot, a lot to its new owner)
  function fly(from, to, html, o) {
    if (!from || !to || calm()) return;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(); if (!a.width || !b.width) return;
    const f = document.createElement('div'); f.className = 'gg-fly' + (o.cls ? ' ' + o.cls : ''); f.innerHTML = html; document.body.appendChild(f);
    const w = o.w || a.width, h = o.h || a.height;
    f.style.width = w + 'px'; f.style.height = h + 'px';
    const x0 = a.left + a.width / 2 - w / 2, y0 = a.top + a.height / 2 - h / 2, x1 = b.left + b.width / 2 - w / 2, y1 = b.top + b.height / 2 - h / 2, s1 = o.s1 || 0.4;
    f.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(1)', opacity: 1 },
      { transform: 'translate(' + (x0 + x1) / 2 + 'px,' + (Math.min(y0, y1) - (o.arc || 40)) + 'px) scale(' + (o.mid || 1.05) + ')', opacity: 1, offset: 0.45 },
      { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(' + s1 + ')', opacity: 0.2 }], { duration: o.ms || 600, delay: o.delay || 0, easing: 'cubic-bezier(.25,.9,.35,1)', fill: 'both' }).onfinish = () => f.remove();
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), quiet = !tv && v.tvs, loud = tv || !quiet, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const root = tv ? '.gg-tv' : '.pk-ph.ggp';
    evs.forEach(e => {
      if (e.type === 'flip') {
        gg.pick = null; gg.to = null;
        if (loud) A.sfx('flip', 0.45);
      } else if (e.type === 'pass') {
        if (loud || e.who === v.me) A.sfx('chip', 0.5);
        // the coin drops from the passer (my purse on my phone) onto the lot
        at(30, () => {
          const from = !tv && e.who === v.me ? q(root, '.gg-purse .gg-coin') : seatEl(root, e.who), to = q(root, '.gg-pot .gg-heap');
          fly(from, to, coin(), { w: tv ? 44 : 22, h: tv ? 44 : 22, s1: 0.9, ms: 480, arc: 30, cls: 'coin' });
          if (e.auto) sticker(seatEl(root, e.who), t('auto'), 'auto');
        });
        if (e.around) at(520, () => { sticker(q(root, '.gg-on'), t('mo.lap'), 'lap'); if (loud) A.sfx('blip', 0.4); });
      } else if (e.type === 'take' || e.type === 'gift') {
        const gift = e.type === 'gift', mine = e.to === v.me || e.who === v.me;
        if (loud || mine) A.sfx(gift ? 'thump' : 'knock', gift ? 0.8 : 0.6);
        at(40, () => {
          const lotEl = q(root, '.gg-lot'), to = seatEl(root, e.to);
          const html = card(e.lot, 'gg-lot fl' + (gift ? ' gift' : ''));
          fly(gift ? q(root, '.gg-gcard') || lotEl : lotEl, to, html, { ms: gift ? 950 : 620, delay: gift ? 250 : 0, s1: 0.35, arc: gift ? 90 : 40, mid: gift ? 1.35 : 1.05, cls: gift ? 'gift' : '' });
          // the coins on it go with it
          if (e.pot) { const pot = q(root, '.gg-pot'); for (let i = 0; i < Math.min(e.pot, 6); i++) fly(pot, to, coin(), { w: tv ? 40 : 20, h: tv ? 40 : 20, ms: gift ? 900 : 620, delay: 60 + i * 40, s1: 0.7, cls: 'coin' }); }
          if (e.auto) sticker(seatEl(root, e.who), t('auto'), 'auto');
          if (gift) {
            // level 2: the room's big moment (the stamp on the block says it); the victim's phone gets the red edge and the buzz
            at(880, () => {
              if (loud || mine) A.sfx('gong', 0.5);
              if (tv && CT() && CT().shake) CT().shake(2); else jolt(q(root, '.gg-body'), e.to === v.me ? 9 : 5);
              if (!tv && e.to === v.me) { redEdge(); buzz([300, 100, 300]); }
            });
          } else {
            // the bill change on the taker's seat when it lands: green for a fit, brass for a fair buy, red for a big one
            at(620, () => {
              const d = e.delta - e.pot;
              const txt = e.delta <= 0 ? (e.delta < -1 ? t('mo.bridge') : t('mo.fits')) : (d > 0 ? '+' + d : '−' + (-d));
              sticker(seatEl(root, e.to), txt, e.delta <= 0 || d <= 0 ? 'fit' : d >= 15 ? 'ouch' : 'buy');
              if (e.delta < -1 && (loud || mine)) A.sfx('chipsWin', 0.5);
            });
          }
        });
      } else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        if (loud) A.sfx('chips', 0.5);
        at(1400, () => { if (loud || won) A.sfx('win', 0.8); if (CT() && (tv || won)) CT().confetti(tv ? 110 : 70); if (won) buzz([100, 50, 100, 50, 300]); });
      }
    });
    // my turn starts: a chime and a short buzz, once per decision
    if (!tv && v.inGame && v.stage === 'turn' && v.turn === v.me && gg.turnKey !== pickKey(v)) { gg.turnKey = pickKey(v); at(evs.some(e => e.type === 'take' || e.type === 'gift') ? 300 : 0, () => { A.sfx('yourturn', 0.45); buzz([60]); }); }
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'gg-guide') { gg.guide = !gg.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play' || !v.inGame) return;
    if (v.stage !== 'turn' || v.turn !== v.me) return;
    if (a === 'gg-pass' && v.canPass) { K().sfx('chip', 0.5); gg.pick = null; ctx.send({ type: 'pass' }); return; }
    if (a === 'gg-take') { K().sfx('knock', 0.6); gg.pick = null; ctx.send({ type: 'take' }); return; }
    if (a === 'gg-gift' && v.canGift) { gg.pick = pickKey(v); gg.to = null; K().sfx('tick', 0.35); ctx.render(); return; }
    if (a === 'gg-keep') { gg.pick = null; gg.to = null; ctx.render(); return; }
    if (a === 'gg-to' && picking(v)) { gg.to = el.dataset.to; K().sfx('tick', 0.35); ctx.render(); return; }
    if (a === 'gg-send' && picking(v) && gg.to) { const to = gg.to; gg.pick = null; gg.to = null; ctx.send({ type: 'gift', to }); }
  }

  window.GoingGoneUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules, OPT,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first) => { const L0 = gg.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); gg.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording: bots at a quick human pace; my phone taps No bid / Take it, or opens Compliments, picks the seat, sends
    recGap: 1100,
    recGapFor: (S, m) => (m.type === 'gift' ? 2600 : m.type === 'take' ? 1300 : 900),
    recTap(m) {
      const b = s => document.querySelector('.pk-ph.ggp ' + s);
      if (m.type === 'pass') { const x = b('[data-act=gg-pass]'); if (!x || x.disabled) return false; x.click(); return true; }
      if (m.type === 'take') { const x = b('[data-act=gg-take]'); if (!x) return false; x.click(); return true; }
      if (m.type === 'gift') {
        const x = b('[data-act=gg-gift]'); if (!x) return false; x.click();
        setTimeout(() => { const s = b('[data-act=gg-to][data-to="' + m.to + '"]'); if (s) s.click(); setTimeout(() => { const y = b('[data-act=gg-send]'); if (y) y.click(); }, 700); }, 700);
        return true;
      }
      return false;
    }
  };
})();
