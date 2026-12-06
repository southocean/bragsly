/* Mutiny: the phone and the big screen. A merchant brig on a five-night crossing, drawn as Bewick wood engravings on bone
   paper (games/mutiny/art.js). Design: docs/games/mutiny.md ("UI choices" lists what was settled here; CHOICE below flips them).
   Phone (D11 zones): the track (five legs, the calls, mutineers and whispers aboard, Rules) · the status line · the table
     (everyone round an oval, me at the bottom, the hat on the captain; the watch in the middle plate; votes turn over on the
     faces; the cards flip in the plate) · the log (the last calls: captain, watch, who said Nay) · my card (hold to see it:
     nothing private shows unless the card is held) · the button row ([💬] [Aye ◔] [Nay] and so on).
   Big screen: the same table, larger, on a sheet of bone paper with a faint engraved horizon; the log in a side column; the
     clock plate bottom centre (D12). It is a spectator: the view it gets has no roles, votes or cards until they are public.
   Every string is in strings.js (D13). The shell routes data-act="mu-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const T = () => window.Mutiny;
  const ART = () => window.MutinyArt;
  const t = I18N.scope('mutiny');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  /* The UI choices for the doc's open questions (docs/games/mutiny.md, "UI choices"), kept here so Nam can flip them. */
  const CHOICE = {
    cover: true,         // Q2: a mutineer's card shows a ready-made cover (two crew names to claim as a whisper)
    countsInTrack: true, // Q3: mutineers and whispers aboard sit in the track strip, all game (and on the deal plate)
    holdToSee: true,     // Q4: my card is the held card: hold to see it, any time; closed it shows nothing (no side colour)
    legDots: true,       // Q6: each seat carries five leg dots (on a made / lost watch): the record of who sailed when
    logSailed: true,     // Q6: the log keeps one row per sailed leg (watch + Nays) all game, plus the current leg's latest
                         //     turned-down call; tap the log for every call in place of the table
    showCut: true,       // Q8: crew see a Cut button too (phones look the same from across the table); it shakes, no words
    quietPhones: true    // Q9: with a big screen in the room, phones only sound for your own moves
  };
  const mu = { peek: false, peekKey: '', peekT: 0, logOpen: false, guide: false, endAsk: 0, seen: 0, ctx: null, v: null, marks: null, markKey: '' };
  const since = (v, ago) => (ago || 0) + (Date.now() - (v.receivedAt || Date.now()));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const meOf = v => v.players.find(p => p.name === v.me);
  const who = (v, n, tv) => (n === v.me && !tv ? t('you') : esc(n));
  const whoLc = (v, n, tv) => (n === v.me && !tv ? t('you.lc') : esc(n));
  const andList = l => (l.length < 2 ? l.join('') : t('and', { a: l.slice(0, -1).join(', '), b: l[l.length - 1] }));
  // a row of faces that can't outgrow its slot: past max, the first max-1 and a "+n" chip
  const faceRow = (list, f, max) => (list.length > max ? list.slice(0, max - 1).map(f).join('') + '<i class="mu-more">+' + (list.length - max + 1) + '</i>' : list.map(f).join(''));
  const av = (n, s) => K().av(n, s);
  const icon = (k, cls) => ART().icon(k, cls);
  function sprite() { if (typeof document === 'undefined' || document.getElementById('mu-sprite') || !ART()) return; const d = document.createElement('div'); d.innerHTML = ART().sprite(); document.body.appendChild(d.firstChild); }
  const nextCap = v => { const n = v.players.length, i = v.players.findIndex(p => p.name === v.captain); for (let k = 1; k <= n; k++) { const p = v.players[(i + k) % n]; if (!p.gone) return p.name; } return null; };
  const flipT = () => { const E = T() || {}; return { base: E.FLIP_BASE || 1300, card: E.FLIP_CARD || 1000 }; };
  // the leg being flipped is already in v.results: keep it off the track and the seats until its last card has turned (§5c)
  function shown(v) {
    const res = v.results || [];
    if (v.stage !== 'flip' || !v.flip || !res.length) return res;
    const F = flipT(); return since(v, v.stageAgo) >= F.base + F.card * v.flip.order.length ? res : res.slice(0, -1);
  }

  /* ---------- the marks while I am captain: my taps show at once, the server hears each one ---------- */
  function marksOf(v) {
    const key = v.game + ':' + v.leg + ':' + v.tries;
    if (v.stage !== 'pick' || v.captain !== v.me) { mu.marks = null; mu.markKey = ''; return v.marks || []; }
    if (mu.markKey !== key) { mu.markKey = key; mu.marks = (v.marks || []).slice(); }
    return mu.marks;
  }
  const watchOf = v => (v.stage === 'pick' ? marksOf(v) : v.team && v.team.length ? v.team : v.marks || []);

  /* ---------- the track: five legs, the calls, who is aboard ---------- */
  function track(v, tv) {
    const res = shown(v);
    const legs = (v.sizes || []).map((size, i) => {
      const r = res[i], now = !r && i + 1 === v.leg && v.phase === 'play', two = (v.needs || [])[i] === 2;
      const cls = r ? (r.ok ? 'made' : 'lost') : now ? 'now' : 'next';
      return '<li class="' + cls + (two ? ' two' : '') + '" title="' + (two ? t('leg.two') : '') + '"><span class="mu-med">' + (r ? icon(r.ok ? 'gknot' : 'gcut') : '<b>' + size + '</b>') + '</span></li>';
    });
    const port = '<li class="port' + (v.side === 'crew' ? ' lit' : '') + '">' + icon('port') + '</li>';
    return '<ol class="mu-track' + (tv ? ' tv' : '') + '">' + legs.join('<li class="dash" aria-hidden="true"></li>') + '<li class="dash" aria-hidden="true"></li>' + port + '</ol>';
  }
  function counts(v, tv) {
    if (!CHOICE.countsInTrack && !tv) return '';
    return '<span class="mu-counts"><span title="' + t('deal.count', { n: v.mutCount }) + '">' + icon('knife') + '<b>' + v.mutCount + '</b></span>' +
      (v.whisperCount ? '<span title="' + t('whisper.count', { n: v.whisperCount }) + '">' + icon('lantern') + '<b>' + v.whisperCount + '</b></span>' : '') + '</span>';
  }

  /* ---------- the status line ---------- */
  function status(v, tv) {
    const st = v.stage, me = !tv && v.me;
    if (st === 'deal') return { a: t('st.deal') };
    if (st === 'pick') {
      if (v.forced && !(me && v.captain === v.me)) return { a: t('st.pickForced'), cls: 'third' };
      if (me && v.captain === v.me) return { a: t('st.pickMe', { n: v.size }), cls: v.forced ? 'third' : 'me' };
      return { a: t('st.marking', { name: v.captain, n: v.size }) };
    }
    if (st === 'vote') return { a: t('st.vote') };
    if (st === 'votes') return { a: t('st.votes') };   // the stamp on the plate says the result
    if (st === 'sail') return { a: me && v.team.indexOf(v.me) >= 0 && !v.myCard ? t('st.sailMe') : t('st.sail'), cls: me && v.team.indexOf(v.me) >= 0 && !v.myCard ? 'me' : '' };
    if (st === 'flip') {
      const f = v.flip, el = since(v, v.stageAgo), F = flipT(), doneAt = f ? F.base + F.card * f.order.length : 0;
      if (f && el >= doneAt) return { a: f.ok ? t('st.flipMade', { leg: v.leg }) : t('st.flipLost', { leg: v.leg }), cls: f.ok ? 'ok' : 'lost' };
      return { a: t('st.flipping', { leg: v.leg }) };
    }
    return { a: '' };
  }

  /* ---------- the table: seats round an oval, me at the bottom ---------- */
  const se = (c, k) => Math.sign(c) * Math.pow(Math.abs(c), k);
  function seatXY(k, n, tv) {
    if (!tv && n >= 8) return rectXY(k, n);
    const a = Math.PI / 2 + (k / n) * Math.PI * 2, ex = tv ? 0.62 : 0.6;
    return { x: 50 + se(Math.cos(a), ex) * (tv ? 44 : 41), y: 50 + se(Math.sin(a), ex) * (tv ? 41 : 42) };
  }
  // 8-10 on a phone: seats spaced evenly along a rectangle's edge (units of a 272 x 214 px table), me at bottom centre,
  // walking clockwise (left along the bottom, up the left, along the top, down the right): no two neighbours squeeze (§4b)
  function rectXY(k, n) {
    const W = 272, H = 214, P = 2 * (W + H);
    const legs = [[W / 2, t => [W / 2 - t, H]], [H, t => [0, H - t]], [W, t => [t, 0]], [H, t => [W, t]], [W / 2, t => [W - t, H]]];
    let r = (k / n) * P, xy = [W / 2, H];
    for (const [len, f] of legs) { if (r <= len) { xy = f(r); break; } r -= len; }
    return { x: 10 + (xy[0] / W) * 80, y: 8 + (xy[1] / H) * 84 };
  }
  function legDots(v, name) {
    if (!CHOICE.legDots) return '';
    const res = shown(v);
    if (!res.length) return '<span class="mu-legs"></span>';
    return '<span class="mu-legs">' + res.map(r => '<i class="' + (r.team.indexOf(name) >= 0 ? (r.ok ? 'k' : 'x') : '') + '"></i>').join('') + '</span>';
  }
  function seatHTML(v, p, k, n, o) {
    const q = seatXY(k, n, o.tv), watch = watchOf(v), on = watch.indexOf(p.name) >= 0 && v.stage !== 'flip' && v.stage !== 'deal';
    const markable = o.mark && !p.gone;
    const done = (v.stage === 'deal' || v.stage === 'vote') && p.done;   // never in the sail: the slow card is the real choice
    const tok = v.stage === 'votes' && p.vote != null ? '<i class="mu-tok ' + (p.vote ? 'aye' : 'nay') + '" style="' + dl(120 + k * 70 - since(v, v.stageAgo)) + '">' + t(p.vote ? 'btn.aye' : 'btn.nay') + '</i>' : '';
    const cls = (p.name === v.me && !o.tv ? ' me' : '') + (p.captain && v.phase === 'play' ? ' cap' : '') + (on ? ' on' : '') + (p.gone ? ' gone' : '') + (markable ? ' markable' : '');
    return '<div class="mu-seat' + cls + '" data-key="s-' + esc(p.name) + '" data-pname="' + esc(p.name) + '" style="left:' + q.x.toFixed(1) + '%;top:' + q.y.toFixed(1) + '%"' +
      (markable ? ' data-act="mu-mark" data-n="' + esc(p.name) + '" role="button"' : '') + '>' +
      '<span class="mu-av">' + av(p.name, o.tv ? 'lg' : 'md') + (p.captain && v.phase === 'play' ? icon('hat', 'mu-hat') : '') + (done ? '<i class="mu-ok">✓</i>' : '') + tok + '</span>' +
      '<b class="mu-nm">' + (p.gone ? '<s>' + who(v, p.name, o.tv) + '</s>' : who(v, p.name, o.tv)) + '</b>' + (p.gone ? '<small class="mu-left">' + t('seat.left') + '</small>' : legDots(v, p.name)) + '</div>';
  }
  function tableHTML(v, tv) {
    const n = v.players.length, mi = tv ? -1 : v.players.findIndex(p => p.name === v.me), base = mi < 0 ? 0 : mi;
    const mark = !tv && v.stage === 'pick' && v.captain === v.me && v.phase === 'play';
    return '<div class="mu-table n' + n + (tv ? ' tv' : '') + (mark ? ' marking' : '') + '">' +
      '<div class="mu-oval" aria-hidden="true"></div>' + plateHTML(v, tv) +
      v.players.map((p, i) => seatHTML(v, p, (i - base + n) % n, n, { tv, mark })).join('') + '</div>';
  }

  /* ---------- the plate in the middle: the moment ---------- */
  function slots(v, list, size, cards) {
    const out = [];
    for (let i = 0; i < size; i++) {
      const n = list[i];
      if (!n) { out.push('<span class="mu-slot empty"></span>'); continue; }
      out.push('<span class="mu-slot" data-key="sl-' + esc(n) + '">' + av(n, 'sm') + (cards ? '<i class="mu-cback"></i>' : '') + '</span>');
    }
    return '<div class="mu-slots n' + size + '">' + out.join('') + '</div>';
  }
  function plateHTML(v, tv) {
    const st = v.stage, el = since(v, v.stageAgo);
    let h = '';
    if (st === 'deal') {
      h = '<p class="mu-pl">' + icon('knife') + t('deal.count', { n: v.mutCount }) + '</p>' + (v.whisperCount ? '<p class="mu-pl">' + icon('lantern') + t('whisper.count', { n: v.whisperCount }) + '</p>' : '');
    } else if (st === 'pick' || st === 'vote') {
      // the third call: the status line says it to everyone but the captain (whose line says what to pick): the plate says it to them
      const head = v.forced ? (!tv && v.captain === v.me && st === 'pick' ? '<b class="mu-third">' + t('plate.third') + '</b>' : '') : '<small class="mu-call">' + t('tries', { n: v.tries }) + '</small>';
      const two = (v.needs || [])[v.leg - 1] === 2 ? '<small class="mu-two">' + t('leg.two') + '</small>' : '';
      h = head + slots(v, watchOf(v), v.size) + (st === 'vote' && v.auto ? '<small class="mu-auto">' + t('auto.pick') + '</small>' : two);
    } else if (st === 'votes' && v.reveal) {
      h = '<b class="mu-tally" style="' + dl(900 - el) + '">' + t('plate.tally', { ayes: v.reveal.ayes.length, nays: v.reveal.nays.length }) + '</b>' + slots(v, v.team, v.size) +
        '<b class="mu-stamp ' + (v.reveal.ok ? 'ok' : 'no') + '" style="' + dl(1100 - el) + '">' + t(v.reveal.ok ? 'st.votesOk' : 'st.votesNo') + '</b>';
    } else if (st === 'sail') {
      h = slots(v, v.team, v.size, true) + ((v.needs || [])[v.leg - 1] === 2 ? '<small class="mu-two">' + t('leg.two') + '</small>' : '');
    } else if (st === 'flip' && v.flip) {
      const F = flipT(), f = v.flip, end = F.base + F.card * f.order.length;
      h = '<div class="mu-flips n' + f.order.length + '" data-key="fl' + v.game + '-' + v.leg + '">' + f.order.map((c, i) => '<span class="mu-fc ' + c + '" style="' + dl(F.base + i * F.card - el) + '"><i class="b"></i><i class="f">' + icon(c) + '<em>' + t('card.' + c) + '</em></i></span>').join('') + '</div>' +
        '<b class="mu-stamp ' + (f.ok ? 'ok' : 'no') + '" style="' + dl(end - el) + '">' + (f.ok ? t('flip.made') : f.cuts < f.need ? t('flip.short') : t('flip.lost', { n: f.cuts })) + '</b>';
    }
    return '<div class="mu-plate st-' + st + '">' + h + '</div>';
  }

  /* ---------- the log: one row per sailed leg, plus the current leg's latest call ---------- */
  // a row: the leg medallion (made / lost once public) with the call as pips, the captain, the watch, a tick or cross, the Nays
  function logRow(v, h, tv) {
    const res = shown(v)[h.leg - 1], med = res && h.ok ? (res.ok ? ' made' : ' lost') : '';
    const pips = '<span class="mu-lpips">' + [1, 2, 3].map(k => '<i class="' + (k <= h.try ? 'on' : '') + '"></i>').join('') + '</span>';
    const mark = h.forced ? '<i class="mu-lres third" title="' + t('hist.noVote') + '">3</i>' : h.ok ? '' : '<i class="mu-lres no" title="' + t('hist.down') + '">✗</i>';
    const nays = !h.forced && h.nays.length ? '<span class="mu-nays"><em>' + t('btn.nay') + '</em><span class="mu-fs">' + faceRow(h.nays, n => av(n, 'xs'), 5) + '</span></span>' : '';
    return '<li class="' + (h.forced ? 'third' : h.ok ? 'ok' : 'no') + '" data-key="h' + h.leg + '-' + h.try + '"><span class="mu-ltag"><span class="mu-lmed' + med + '">' + h.leg + '</span>' + pips + '</span>' +
      '<span class="mu-lcap">' + icon('hat', 'mu-lhat') + av(h.captain, 'xs') + '</span><span class="mu-lteam mu-fs">' + h.team.map(n => av(n, 'xs')).join('') + '</span>' + mark + nays + '</li>';
  }
  // the newest call joins the log once its tally has landed (§5c: the log must not spoil the vote reveal)
  function histOf(v) {
    const H = (v.hist || []).slice();
    return v.stage === 'votes' && H.length && since(v, v.stageAgo) < 900 ? H.slice(0, -1) : H;
  }
  function logHTML(v, tv) {
    const H = histOf(v), cls = 'mu-log' + (tv ? ' tv' : '');
    if (!H.length) return '<ol class="' + cls + ' empty"><li class="none">' + t('tv.logEmpty') + '</li></ol>';
    let rows;
    if (tv || !CHOICE.logSailed) rows = H.slice().reverse().slice(0, tv ? 8 : 3);
    else {
      // every sailed call (one per leg), and the latest call of the leg in hand if it was turned down
      const sailed = H.filter(h => h.ok), last = H[H.length - 1];
      rows = sailed.slice(); if (!last.ok) rows.push(last);
      rows.reverse();
    }
    return '<ol class="' + cls + (!tv && rows.length > 3 ? ' dense' : '') + '"' + (tv ? '' : ' data-act="mu-log" role="button"') + '>' + rows.map(h => logRow(v, h, tv)).join('') + '</ol>';
  }
  // the whole record (every call), over the table while open
  const fullLog = v => (mu.logOpen ? '<div class="mu-open mu-hall" data-act="mu-log"><div class="mu-hbox"><h4>' + t('tv.log') + '</h4><ol class="mu-log all">' + histOf(v).slice().reverse().map(h => logRow(v, h, false)).join('') + '</ol></div></div>' : '');

  /* ---------- my card: the held card (private) ---------- */
  const face = n => '<span class="mu-mate">' + av(n, 'sm') + esc(n) + '</span>';
  const faces2 = a => ({ a: face(a[0]), b: face(a[1]) });
  function cardFace(v) {
    const mut = v.role === 'mut';
    // one size, one ink for both sides: from across the table an open card says nothing (no colour, no height)
    let h = '<div class="mu-cf">' + icon(mut ? 'knife' : 'cap', 'mu-cfart') + '<h3>' + t('role.' + v.role) + '</h3><p class="mu-cfl">' + t(mut ? 'deal.mut' : 'deal.crew') + '</p>';
    if (mut) {
      const mates = (v.mates || []).filter(n => n !== v.me);
      h += '<p class="mu-mates">' + t('deal.mates', { n: mates.length, faces: mates.map(face).join('') }) + '</p>';
      if (CHOICE.cover && v.cover) h += '<div class="mu-wh cover">' + icon('whisper') + '<p><small>' + t('cover.title') + '</small>' + t('cover.line', faces2(v.cover)) + '</p></div>';
    } else if (v.whisper) h += '<div class="mu-wh">' + icon('lantern') + '<p><small>' + t('whisper.title') + '</small>' + t('whisper.line', faces2(v.whisper)) + '</p></div>';
    else if (v.whisperCount) h += '<div class="mu-wh none"><p>' + t('whisper.none') + '</p></div>';
    h += '<p class="mu-cfc">' + t('deal.count', { n: v.mutCount }) + (v.whisperCount ? ' · ' + t('whisper.count', { n: v.whisperCount }) : '') + '</p></div>';
    return h;
  }
  function mineHTML(v) {
    const me = meOf(v); if (!me || !v.role) return '';
    const big = v.stage === 'deal' && !v.seen;
    return '<div class="mu-mine' + (big ? ' call' : '') + (mu.peek ? ' open' : '') + '" data-act="mu-peek"><span class="mu-back"></span><b>' + (mu.peek ? t('my.close') : big ? t('my.peekBig') : t('my.peek')) + '</b></div>';
  }
  // the open card lies over the table while it is held (the table is the biggest zone: the card is big)
  const openCard = v => (mu.peek && v.role ? '<div class="mu-open" data-act="mu-peek">' + cardFace(v) + '</div>' : '');

  /* ---------- the buttons ---------- */
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const st = v.stage, end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clk = zero => (v.ms != null && !v.beat && v.msTotal && st !== 'votes' && st !== 'flip' ? { end, total: v.msTotal, zero } : null);
    const wait = (txt, zero) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn('<div class="pk-wait-row mu-wait"><span data-fit>' + txt + '</span></div>', zero ? clk(zero) : null) + '</div></div>';
    const two = (a, b, zero) => '<div class="pk-turn"><div class="pk-btns mu-two-btn">' + A.clockIn(a + b, clk(zero) && Object.assign(clk(zero), { pending: true })) + '</div></div>';
    const one = (b, zero) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn(b, clk(zero) && Object.assign(clk(zero), { pending: true })) + '</div></div>';
    const left = list => (list.length <= 2 ? t('wait.names', { who: list.map(esc).join(', ') }) : t('wait.n', { n: list.length }));
    if (v.beat) return wait(t('wait.all'));
    if (st === 'deal') {
      if (!v.seen) return one('<button class="btn timed mu-go" data-act="mu-seen"><span data-fit>' + t('btn.seen') + '</span></button>', t('clock.deal'));
      return wait(left(v.players.filter(p => !p.done && !p.gone).map(p => p.name)), t('clock.deal'));
    }
    if (st === 'pick') {
      if (v.captain === v.me) { const ok = marksOf(v).length === v.size;
        return one('<button class="btn timed mu-go" data-act="mu-send"' + (ok ? '' : ' disabled') + '><span data-fit>' + icon('hat', 'mu-bi') + t('btn.propose') + '</span></button>', t('clock.pick')); }
      return wait(t('wait.talk'), t('clock.pick'));
    }
    if (st === 'vote') {
      if (v.myVote == null) return two('<button class="btn timed mu-aye" data-act="mu-vote" data-aye="1"><span data-fit>' + t('btn.aye') + '</span></button>', '<button class="btn ghost mu-nay" data-act="mu-vote" data-aye="0"><span data-fit>' + t('btn.nay') + '</span></button>', t('clock.vote'));
      return wait(t('wait.voted', { v: t(v.myVote ? 'btn.aye' : 'btn.nay'), n: v.players.filter(p => !p.done && !p.gone).length }), t('clock.vote'));
    }
    if (st === 'votes') {
      const r = v.reveal || {};
      return wait(r.ok ? t('wait.deck') : v.tries >= 2 ? t('wait.third') : t('wait.hat', { name: nextCap(v) || '' }));
    }
    if (st === 'sail') {
      if (v.team.indexOf(v.me) >= 0 && !v.myCard) return two('<button class="btn timed mu-hold" data-act="mu-card" data-cut="0">' + icon('hold', 'mu-bi') + '<span data-fit>' + t('btn.hold') + '</span></button>',
        CHOICE.showCut || v.role === 'mut' ? '<button class="btn ghost mu-cut" data-act="mu-card" data-cut="1">' + icon('cut', 'mu-bi') + '<span data-fit>' + t('btn.cut') + '</span></button>' : '', t('clock.sail'));
      // no names and no count: whoever is still deciding is the one with a real choice
      return wait(v.team.indexOf(v.me) >= 0 ? t('wait.played') : t('wait.sail'), t('clock.sail'));
    }
    if (st === 'flip') {
      const f = v.flip || {}, F = flipT(), done = since(v, v.stageAgo) >= F.base + F.card * (f.order || []).length;
      if (!done) return wait(t('wait.need', { n: f.need || 1 }));
      return wait(v.made >= 3 || v.lost >= 3 ? t('wait.end') : t('wait.next', { leg: v.leg + 1 }));
    }
    return '';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    sprite(); mu.ctx = ctx; mu.v = v;
    const key = v.phase + ':' + v.stage + ':' + v.leg + ':' + v.tries;
    if (mu.peekKey !== key) { mu.peekKey = key; if (!holding) mu.peek = false; mu.logOpen = false; }
    if (v.phase === 'over') { mu.peek = false; return '<section class="pk-ph mu over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn mu-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>'; }
    const s = status(v);
    return '<section class="pk-ph mu st-' + v.stage + '">' +
      '<div class="mu-top">' + track(v) + counts(v) + '<button class="pk-guide-btn" data-act="mu-guide">' + t('land.rules') + '</button></div>' +
      '<div class="mu-st' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b></div>' +
      '<div class="mu-mid">' + tableHTML(v, false) + fullLog(v) + openCard(v) + '</div>' +
      logHTML(v, false) + mineHTML(v) +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }

  /* ---------- the end ---------- */
  function highlights(v, tv) {
    const st = v.stats || {}, names = v.players.map(p => p.name), out = [], R = v.roles || {};
    const best = (key, filter, min) => { let b = null, l = []; names.forEach(n => { if (filter && !filter(n)) return; const x = (st[n] || {})[key] || 0; if (x < (min || 1)) return; if (b == null || x > b) { b = x; l = [n]; } else if (x === b) l.push(n); }); return b != null && l.length <= 2 ? { l, n: b } : null; };
    const nm = l => andList(l.map(n => who(v, n, tv)));
    const a = best('picked', null, 2); if (a) out.push(t('hl.trusted', { name: nm(a.l), n: a.n }));
    const c = best('cuts', n => R[n] === 'mut', 1); if (c) out.push(t('hl.cuts', { name: nm(c.l), n: c.n }));
    const s = best('sharp', n => R[n] === 'crew', 2); if (s) out.push(t('hl.sharp', { name: nm(s.l), n: s.n }));
    const f = best('fooled', n => R[n] === 'crew', 2); if (f) out.push(t('hl.fooled', { name: nm(f.l), n: f.n }));
    const h = names.filter(n => R[n] === 'mut' && (st[n] || {}).legs >= 2 && !(st[n] || {}).cuts);
    if (h.length === 1) out.push(t('hl.hidden', { name: who(v, h[0], tv), n: st[h[0]].legs }));
    return out.length ? '<ul class="mu-hl">' + out.slice(0, tv ? 5 : 3).map(x => '<li>' + x + '</li>').join('') + '</ul>' : '';
  }
  // the crossing: a row per leg with the call that sailed (captain, watch) and who said Aye; mutineers ringed in oxblood
  function crossing(v, tv, el, t0) {
    const res = v.results || [], R = v.roles || {}, H = v.hist || [];
    if (!res.length) return '';
    const fc = n => '<span class="mu-f' + (R[n] === 'mut' ? ' m' : '') + '">' + av(n, 'xs') + '</span>';
    return '<ol class="mu-cross' + (tv ? ' tv' : '') + '">' + res.map((r, i) => {
      const h = H.filter(x => x.leg === r.leg && x.ok).pop() || { captain: r.captain, ayes: [], forced: r.forced };
      const nay = (h.nays || []).length < h.ayes.length, side = nay ? h.nays : h.ayes;
      const ayes = h.forced ? '<span class="mu-cay"><em class="third">' + t('hist.noVote') + '</em></span>' :
        (side.length ? '<span class="mu-cay"><em class="' + (nay ? 'nay' : 'aye') + '">' + t(nay ? 'btn.nay' : 'btn.aye') + '</em><span class="mu-fs">' + faceRow(side, fc, tv ? 6 : 5) + '</span></span>' : '<span class="mu-cay"><i class="mu-none">' + t('cross.all') + '</i></span>');
      return '<li class="' + (r.ok ? 'made' : 'lost') + '" style="' + dl(t0 + i * 220 - el) + '"><span class="mu-med">' + icon(r.ok ? 'gknot' : 'gcut') + '</span>' +
        '<span class="mu-ccap">' + icon('hat', 'mu-lhat') + fc(h.captain) + '</span><span class="mu-cw mu-fs">' + r.team.map(fc).join('') + '</span>' + ayes + '</li>';
    }).join('') + '</ol>';
  }
  // the decisive moment: the last leg, and who voted it through
  function decided(v, tv) {
    const res = v.results || [], r = res[res.length - 1], R = v.roles || {};
    if (!r || !v.side) return '';
    const h = (v.hist || []).filter(x => x.leg === r.leg && x.ok).pop() || { ayes: [], forced: r.forced };
    const muts = andList(r.team.filter(n => R[n] === 'mut').map(n => '<b>' + whoLc(v, n, tv) + '</b>'));
    const k = v.side === 'mut' ? (h.forced ? 'end.dec.mutThird' : 'end.dec.mut') : (h.forced ? 'end.dec.crewThird' : 'end.dec.crew');
    return '<p class="mu-dec">' + t(k, { leg: r.leg, n: h.ayes.length, names: muts }) + '</p>';
  }
  function endHTML(v, tv) {
    const side = v.side, el = since(v, v.stageAgo), R = v.roles || {}, W = v.whispers || {};
    const title = side === 'crew' ? t('end.crew') : side === 'mut' ? t('end.mut') : v.why === 'empty' ? t('end.empty') : t('end.host');
    const won = v.winners.indexOf(v.me) >= 0;
    // roles turn over one by one, crew first, mutineers last (a stamp each)
    const order = v.players.slice().sort((a, b) => (R[a.name] === 'mut') - (R[b.name] === 'mut') || a.seat - b.seat);
    const R0 = 500, RS = 260, n = order.length;
    const rows = '<ol class="mu-roles' + (n > 5 ? ' two' : '') + '" style="--rows:' + (n > 5 ? Math.ceil(n / 2) : n) + '">' + order.map((p, i) => { const r = R[p.name], w = W[p.name];
      return '<li class="' + r + (p.name === v.me && !tv ? ' me' : '') + '" style="' + dl(R0 + i * RS - el) + '">' + av(p.name, tv ? 'md' : 'sm') +
        '<span class="mu-rn"><b>' + who(v, p.name, tv) + '</b>' + (w ? '<small>' + icon('lantern') + '<span>' + t('end.heard', { a: whoLc(v, w[0], tv), b: whoLc(v, w[1], tv) }) + '</span></small>' : '') + '</span>' +
        (r === 'mut' ? '<i class="mu-rstamp" style="' + dl(R0 + i * RS + 160 - el) + '">' + t('end.stamp.mut') + '</i>' : '<i class="mu-rcrew">' + t('role.crew') + '</i>') + '</li>'; }).join('') + '</ol>';
    const after = R0 + n * RS + 300;
    const art = side && ART() && ART().endArt ? ART().endArt(side, el) : side ? icon(side === 'crew' ? 'port' : 'flag', 'mu-endart') : '';
    const head = '<div class="mu-endhead">' + art + '<div><h2 class="mu-endt" data-fit>' + title + '</h2>' +
      (!tv && v.inGame && side ? '<p class="mu-mine-res ' + (won ? 'won' : '') + '">' + t(won ? 'end.won' : 'end.lost') + '</p>' : '') + '</div></div>';
    const story = '<div class="mu-story" style="' + dl(after - el) + '"><h4>' + t('end.crossing') + '</h4>' + crossing(v, tv, el, after) + decided(v, tv) + highlights(v, tv) + '</div>';
    const k = 'end' + v.game + (tv ? 't' : '');
    return '<div class="mu-end side-' + (side || 'none') + (tv ? ' tv' : '') + '" data-key="' + k + '">' + head +
      (tv ? '<div class="mu-endcols"><div><h4>' + t('end.roles') + '</h4>' + rows + '</div>' + story + '</div>' : '<h4>' + t('end.roles') + '</h4>' + rows + story) + '</div>';
  }

  /* ---------- rules and lobby ---------- */
  function rules() {
    sprite();
    return '<div class="pk-rules mu-rules"><img class="rules-cover" src="art/mutiny/cover.webp?v=2" alt="" onerror="this.remove()">' +
      '<p>' + t('rules.1') + '</p><p>' + t('rules.2') + '</p>' +
      '<div class="mu-rex"><span class="mu-rcard hold">' + icon('hold') + '<b>' + t('card.hold') + '</b></span><span class="mu-rcard cut">' + icon('cut') + '<b>' + t('card.cut') + '</b></span></div>' +
      '<p>' + t('rules.3') + '</p><p class="mu-rwh">' + icon('lantern') + t('rules.4') + '</p></div>';
  }
  function phoneModal(v) {
    if (!mu.guide) return '';
    return '<div class="modal-bg" data-act="mu-guide"><div class="modal mu-modal"><div class="mu-mscroll"><h3>' + t('name') + '</h3>' + rules() +
      (v.canEnd && v.phase === 'play' ? '<button class="btn ghost mu-endbtn" data-act="mu-endgame">' + (mu.endAsk ? t('end.ask') : t('end.hostBtn')) + '</button>' : '') +
      '</div><button class="btn ghost" data-act="mu-guide">' + I18N.t('close') + '</button></div></div>';
  }
  function optsRow(attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  function lobbyOptsHTML(v, attr) {
    const E = T(), o = Object.assign({}, E ? E.DEFAULTS : { talkSec: 90, whispers: 1 }, v.muOpts || {});
    o.whispers = o.whispers ? 1 : 0;
    return '<div class="pk-opts">' +
      optsRow(attr, 'talkSec', t('opt.talkSec'), [[60, t('opt.talkSec.n', { n: 60 })], [90, t('opt.talkSec.n', { n: 90 })], [120, t('opt.talkSec.n', { n: 120 })], [0, t('opt.talkSec.0')]], o) +
      optsRow(attr, 'whispers', t('opt.whispers'), [[1, t('opt.on')], [0, t('opt.off')]], o) + '</div>';
  }

  /* ---------- big screen ---------- */
  let horizon = '';
  const horizonSVG = () => horizon || (horizon = '<svg class="mu-horizon" viewBox="0 0 1600 220" preserveAspectRatio="none" aria-hidden="true">' + ART().sea(1600, 220, { seed: 14, lines: 16, amp: 3, edge: 0.3, fadeTop: 0.6 }) + '</svg>');
  function tvHTML(v) {
    sprite();
    if (v.phase === 'over') return '<main class="mu-tv over">' + horizonSVG() + endHTML(v, true) + '</main>';
    const st = v.stage, s = status(v, true), end = (v.receivedAt || Date.now()) + (v.ms || 0), live = v.players.filter(p => !p.gone);
    let clock = null;
    if (v.ms != null && !v.beat && v.msTotal && st !== 'votes' && st !== 'flip') {
      if (st === 'deal') clock = { end, total: v.msTotal, zero: t('clock.deal'), scope: 'round' };
      else if (st === 'pick') clock = { end, total: v.msTotal, zero: t('tv.clock.pick', { name: v.captain }), scope: 'round' };
      else if (st === 'vote') clock = { end, total: v.msTotal, zero: t('tv.clock.vote', { done: live.filter(p => p.done).length, of: live.length }), scope: 'round' };
      else if (st === 'sail') clock = { end, total: v.msTotal, zero: t('clock.sail'), scope: 'round' };   // no x/y: a slow card is a tell
    }
    return '<main class="mu-tv st-' + st + '">' + horizonSVG() +
      '<div class="mu-thead">' + track(v, true) + counts(v, true) + '</div>' +
      '<div class="mu-tbody"><div class="mu-tleft"><div class="mu-tst' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b></div>' + tableHTML(v, true) + '</div>' +
      '<aside class="mu-tlog"><h4>' + t('tv.log') + '</h4>' + logHTML(v, true) + '</aside></div>' + K().tvClock(clock) + '</main>';
  }

  /* ---------- moments: sound and the cut ---------- */
  function jolt(sel, px) {
    const el = document.querySelector(sel); if (!el || !el.animate) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.animate([0, 1, 2, 3, 4, 5].map(i => ({ transform: 'translate(' + ((i % 2 ? 1 : -1) * px * (1 - i / 6)).toFixed(1) + 'px,' + ((i % 3 - 1) * px * 0.4 * (1 - i / 6)).toFixed(1) + 'px)' })).concat([{ transform: 'none' }]), { duration: 420, easing: 'ease-out' });
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = CHOICE.quietPhones && !tv && v.tvs, loud = tv || !quiet, base = tv ? '.mu-tv' : '.pk-ph.mu';
    const buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const later = (ms, f) => setTimeout(f, ms);
    evs.forEach(e => {
      if (e.type === 'deal') { if (loud) A.sfx('deal', 0.6); }
      else if (e.type === 'pick') {
        if (e.tries === 1 && e.leg > 1 && loud) A.sfx('gong', 0.45);   // the ship's bell: a new night
        if (!tv && e.captain === v.me) { A.sfx('yourturn', 0.7); buzz([60, 40, 60]); } else if (loud) A.sfx('turn', 0.3);
      }
      else if (e.type === 'mark') { if (tv) A.sfx('tick', 0.4); }
      else if (e.type === 'proposed') { if (loud) A.sfx('knock', 0.5); }
      else if (e.type === 'forced') { if (loud) A.sfx('thump', 0.6); later(60, () => CT && CT.slam(document.querySelector(base + ' .mu-plate'), 1)); }
      else if (e.type === 'voted') { if (tv) A.sfx('tick', 0.4); }
      else if (e.type === 'votes') { if (loud) { A.sfx('flip', 0.6); later(900, () => A.sfx(e.ok ? 'knock' : 'miss', 0.5)); } }
      else if (e.type === 'sail') { if (!tv && (e.team || []).indexOf(v.me) >= 0) { A.sfx('yourturn', 0.6); buzz([40, 30, 40]); } else if (loud) A.sfx('blip', 0.4); }
      else if (e.type === 'flip') {
        const F = flipT(), order = (v.flip && v.flip.order) || [];
        order.forEach((c, i) => later(F.base + i * F.card + 260, () => {
          if (c === 'cut') { if (loud) { A.sfx('snap', 0.8); A.sfx('thump', 0.6); } jolt(base + (tv ? ' .mu-table' : ' .mu-mid'), tv ? 10 : 8); buzz([80]); }
          else if (loud) A.sfx('flip', 0.5);
        }));
        later(F.base + order.length * F.card + 200, () => { if (loud) A.sfx(e.ok ? 'chip' : 'blocked', 0.5); });
      }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        later(400, () => {
          if (e.side === 'mut') { if (loud || won) { A.sfx('attack', 0.6); later(500, () => A.sfx('shout', 0.5)); } jolt(base, tv ? 14 : 10); }
          else if (e.side === 'crew') { if (loud || won) { A.sfx('win', 0.7); [0, 1, 2, 3, 4].forEach(i => later(200 + i * 350, () => A.sfx('chip', 0.25))); } }
          if (won) buzz([100, 50, 100, 50, 300]);
        });
      }
    });
  }

  /* ---------- taps ---------- */
  function shake(el) { if (!el) return; el.classList.remove('mu-no'); void el.offsetWidth; el.classList.add('mu-no'); }
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'mu-guide') { mu.guide = !mu.guide; ctx.render(); return; }
    if (a === 'mu-endgame') { if (!mu.endAsk) { mu.endAsk = 1; ctx.render(); setTimeout(() => { mu.endAsk = 0; ctx.render(); }, 4000); } else { mu.guide = false; ctx.send({ type: 'endgame' }); } return; }
    if (a === 'mu-log') { mu.logOpen = !mu.logOpen; ctx.render(); return; }
    // desktop: a click opens the card for 4 s (or until clicked again, or the stage moves on); phones hold (below)
    if (a === 'mu-peek') { if (!holding) { mu.peek = !mu.peek; clearTimeout(mu.peekT); if (mu.peek) mu.peekT = setTimeout(() => { mu.peek = false; mu.ctx && mu.ctx.render(); }, 4000); ctx.render(); } return; }
    if (!v || v.phase !== 'play' || v.beat) return;
    if (a === 'mu-seen') { mu.peek = false; K().sfx('flip', 0.4); ctx.send({ type: 'seen' }); return; }
    if (a === 'mu-mark') {
      if (v.stage !== 'pick' || v.captain !== v.me) return;
      const n = el.dataset.n, m = marksOf(v).slice(), i = m.indexOf(n);
      if (i >= 0) m.splice(i, 1); else if (m.length < v.size) m.push(n); else { shake(document.querySelector('.pk-ph.mu .mu-plate')); K().sfx('nope', 0.3); return; }
      mu.marks = m; K().sfx('chip', 0.4); ctx.send({ type: 'mark', team: m }); ctx.render(); return;
    }
    if (a === 'mu-send') { const m = marksOf(v); if (m.length !== v.size) return; K().sfx('knock', 0.5); ctx.send({ type: 'propose', team: m }); return; }
    if (a === 'mu-vote') { if (v.myVote != null) return; K().sfx('knock', 0.5); if (ctx.buzz) ctx.buzz(20); ctx.send({ type: 'vote', aye: el.dataset.aye === '1' }); return; }
    if (a === 'mu-card') {
      if (v.myCard) return;
      const cut = el.dataset.cut === '1';
      if (cut && v.role !== 'mut') { shake(el); if (ctx.buzz) ctx.buzz([30, 30, 30]); return; } // crew can only hold: a shake, no words (nothing to read over a shoulder)
      K().sfx('snap', 0.4); if (ctx.buzz) ctx.buzz(20); ctx.send({ type: 'card', cut });
    }
  }
  // hold the card to see it (let go and it closes)
  let holding = false;
  if (typeof document !== 'undefined') {
    const down = e => { const el = e.target.closest && e.target.closest('.mu-mine, .mu-open'); if (!el) return; holding = true; mu.peek = true; mu.ctx && mu.ctx.render(); };
    const up = () => { if (!holding) return; setTimeout(() => { holding = false; }, 50); mu.peek = false; mu.ctx && mu.ctx.render(); };
    document.addEventListener('touchstart', down, { passive: true }); document.addEventListener('touchend', up); document.addEventListener('touchcancel', up);
  }

  window.MutinyUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules, CHOICE,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first) => { const L0 = mu.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); mu.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording (REC=mutinyphone): "you" play through the real buttons; as captain the faces are tapped one by one
    recGap: 1700,
    recGapFor: (S, m) => (m.type === 'propose' ? 900 * m.team.length + 2200 : m.type === 'seen' ? 3600 : 1700),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.mu ' + s), tap = s => { const e = q(s); if (e) e.click(); return !!e; };
      if (m.type === 'seen') { tap('[data-act=mu-peek]'); setTimeout(() => tap('[data-act=mu-peek]'), 1800); setTimeout(() => tap('[data-act=mu-seen]'), 2400); return true; }
      if (m.type === 'propose') {
        m.team.forEach((n, i) => setTimeout(() => tap('[data-act=mu-mark][data-n="' + (window.CSS && CSS.escape ? CSS.escape(n) : n) + '"]'), 700 + i * 800));
        setTimeout(() => tap('[data-act=mu-send]'), 900 + m.team.length * 800); return true;
      }
      if (m.type === 'vote') return tap('[data-act=mu-vote][data-aye="' + (m.aye ? 1 : 0) + '"]');
      if (m.type === 'card') return tap('[data-act=mu-card][data-cut="' + (m.cut ? 1 : 0) + '"]');
      return false;
    }
  };
})();
