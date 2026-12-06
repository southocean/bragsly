/* Who Goes Boo?: the phone and the big screen. A doll's-house cut-away at night, brush ink and wash (games/whoboo/art.js).
   Design: docs/games/whoboo.md.
   Phone (D11 zones): the clock strip (the hour, or the haunt and the rounds to dawn, its progress, Rules) · the status line ·
     the house (12 rooms, dark or lit; everyone's token; the rooms I can reach light up on my turn: tap one) · the pockets
     (everyone's things, my card after midnight: hold to see it) · the button row ([💬] [BOO!] [Go ◔]).
   The round plays out as beats (the engine sends each with the board after it): tokens slide, rooms light up, a caption
     says what happened. Every phone and the TV play the same beats on the same clock.
   Big screen: the house large, the pockets and the caption in a side column, the clock plate bottom centre (D12). It is a
     spectator: its view has no role and no secret goal until the ghost is out.
   Every string is in strings.js (D13). The shell routes data-act="wb-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const T = () => window.WhoBoo;
  const ART = () => window.WhoBooArt;
  const t = I18N.scope('whoboo');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  const CHOICE = {
    showBoo: true,       // after midnight every phone has a BOO! button while the ghost hides (a hero's shakes, no words)
    quietPhones: true    // with a big screen in the room, phones only sound for their own moments
  };
  const wb = { pick: null, pickKey: '', boo: 0, booT: 0, peek: false, peekT: 0, guide: false, endAsk: 0, seen: 0, ctx: null, v: null, beatT: 0, beatKey: '', tvT: 0, tvKey: '', rerender: null };
  const since = (v, ago) => (ago || 0) + (Date.now() - (v.receivedAt || Date.now()));
  const meOf = v => v.players.find(p => p.name === v.me);
  const who = (v, n, tv) => (n === v.me && !tv ? t('you') : esc(n));
  const andList = l => (l.length < 2 ? l.join('') : t('and', { a: l.slice(0, -1).join(', '), b: l[l.length - 1] }));
  // avatars: the shell's one-letter face, or two letters when two players share an initial (Mateo, Maximilian: Ma, Mx)
  let twoOf = {};
  function setFaces(v) {
    const by = {}; twoOf = {};
    v.players.forEach(p => { const k = Array.from(p.name)[0].toUpperCase(); (by[k] = by[k] || []).push(p.name); });
    Object.keys(by).forEach(k => { if (by[k].length < 2) return; by[k].forEach(n => { const ch = Array.from(n); const pick = ch.slice(1).find((c, i) => !by[k].some(m => m !== n && Array.from(m)[i + 1] === c)) || ch[1] || ''; twoOf[n] = ch[0].toUpperCase() + pick.toLowerCase(); }); });
  }
  const av = (n, s) => { const h = K().av(n, s); return twoOf[n] ? h.replace(/>[^<]*<\/span>$/, ' data-two="1">' + esc(twoOf[n]) + '</span>') : h; };
  const icon = (k, cls) => ART().icon(k, cls);
  const room = id => t('room.' + id);
  const ROOMS = () => (T() && T().ROOMS) || ['attic', 'boxroom', 'tower', 'nursery', 'landing', 'bathroom', 'library', 'hall', 'kitchen', 'wine', 'boiler', 'laundry'];
  const HALL = 7;
  const isOmen = k => ['portrait', 'musicbox', 'dummy', 'teeth'].indexOf(k) >= 0;
  function sprite() { if (typeof document === 'undefined' || document.getElementById('wb-sprite') || !ART()) return; const d = document.createElement('div'); d.innerHTML = ART().sprite(); document.body.appendChild(d.firstChild); }

  /* ---------- the round playing out: which beat is on now, and the board after it ---------- */
  function cur(v) {
    if (v.stage !== 'show' || !v.show || !v.show.beats.length) return null;
    const el = since(v, v.stageAgo), B = v.show.beats;
    let acc = 0;
    for (let i = 0; i < B.length; i++) { if (el < acc + B[i].ms) return { i, b: B[i], at: acc, el, next: acc + B[i].ms }; acc += B[i].ms; }
    return { i: B.length - 1, b: B[B.length - 1], at: acc - B[B.length - 1].ms, el, next: null };
  }
  // midnight lands on its own beat: until then nobody has a role on screen (the midnight round's moves play first)
  function preMidnight(v, c) { if (!v.show || !v.show.midnight) return false; c = c || cur(v); if (!c) return false; const mi = v.show.beats.findIndex(b => b.k === 'midnight'); return mi >= 0 && c.i < mi; }
  const haunted = v => v.haunted && !(v.stage === 'show' && preMidnight(v));
  function board(v) {
    const c = cur(v);
    if (c) return Object.assign({ beat: c.b, bi: c.i }, c.b.snap);
    return { pos: v.pos, lit: v.rooms.map(r => r.lit), hold: v.hold, floor: v.floor, placed: v.placed, scares: v.scares, ghost: v.revealed ? v.ghost : null, hour: v.hour, night: v.night, cleared: v.cleared };
  }
  // re-render at the next beat (the shell only renders on news)
  function schedule(v, rr, tv) {
    const c = cur(v), key = v.game + ':' + v.round + ':' + (c ? c.i : '-');
    const k = tv ? 'tvKey' : 'beatKey', tk = tv ? 'tvT' : 'beatT';
    if (!c || c.next == null || wb[k] === key) return;
    wb[k] = key; clearTimeout(wb[tk]);
    wb[tk] = setTimeout(() => { if (wb[k] === key && rr) rr(); }, c.next - c.el + 30);
  }

  /* ---------- the clock strip ---------- */
  function strip(v, b, tv) {
    const H = haunted(v), sc = v.scenario;
    let l, r = '';
    // the scares goal shows once the ghost is out: before, only the ghost's strip would carry it (a tell)
    if (!H) {
      const left = Math.max(0, 12 - b.hour);
      l = '<span class="wb-ckw" data-key="ck">' + icon('clock', 'wb-ck') + '<i class="wb-hand" style="transform:rotate(' + (Math.min(b.hour, 12) % 12) * 30 + 'deg)"></i></span>' + '<span class="wb-sx"><b>' + (b.hour >= 12 ? t('clock.midnight') : t('clock.hour', { h: b.hour })) + '</b><small>' + (left ? t('clock.toMidnight', { n: left }) : '') + '</small></span>';
    } else {
      const left = Math.max(0, v.dawn - b.night);
      l = icon(sc === 'hunt' ? 'ghostout' : 'candle', 'wb-ck') + '<span class="wb-sx"><b>' + t('haunt.' + sc) + '</b><small>' + t('clock.toDawn', { n: left }) + '</small></span>';
      if (sc === 'seance') r = '<span class="wb-prog" title="' + t('circle') + '">' + Array.from({ length: v.need }, (_, i) => b.placed[i] ? icon(b.placed[i], 'wb-pi') : '<i class="wb-pe"></i>').join('') + '</span>';
      else r = '<span class="wb-prog" title="' + t('scares') + '">' + icon('boo', 'wb-pi') + '<b>' + b.scares + (b.ghost && v.scareGoal ? '/' + v.scareGoal : '') + '</b></span>';
    }
    return '<div class="wb-top' + (tv ? ' tv' : '') + (H ? ' night' : '') + '">' + l + r + (tv ? '' : '<button class="pk-guide-btn" data-act="wb-guide">' + t('land.rules') + '</button>') + '</div>';
  }

  /* ---------- the status line ---------- */
  function status(v, tv) {
    const st = v.stage, me = !tv && meOf(v);
    if (v.beat) return { a: t('wait.all') };
    if (st === 'move') {
      if (me && !me.gone && v.myPick) return { a: t('st.locked') };
      if (me && !me.gone) {
        const p = wb.pick, mine = v.pos[v.me];
        if (p && p.act === 'move') return { a: t('st.to', { room: room(ROOMS()[p.to]) }), cls: 'me' };
        if (p && p.act === 'photo') return { a: t('pick.photo', { name: p.target }), cls: 'me' };
        if (v.revealed && v.ghost === v.me) return { a: t('st.outMe'), cls: 'me' };
        if (v.revealed) return { a: t('st.outHero', { name: v.ghost }), cls: 'out' };
        return { a: haunted(v) && !v.revealed ? t('st.hidden') : t('st.exploreMe', { room: room(ROOMS()[mine]) }) };
      }
      if (v.revealed) return { a: t('st.out', { name: v.ghost }) };
      return { a: haunted(v) ? t('st.hidden') : t('st.explore') };
    }
    if (st === 'haunt') return { a: tv ? t('tv.st.haunt') : t('st.haunt') };
    if (st === 'show') return { a: t('st.show') };
    return { a: '' };
  }

  /* ---------- the house ---------- */
  // where a token stands: its room's cell, then a slot among whoever else is there (up to four a row, bottom row first)
  function slotXY(i, k, n) {
    const r = Math.floor(i / 3), c = i % 3, cols = Math.min(n, 4), row = Math.floor(k / 4), col = k % 4;
    const inRow = row < Math.floor((n - 1) / 4) ? 4 : n - row * 4, cnt = row === 0 && n > 4 ? 4 : inRow, x = 0.5 + (col - (cnt - 1) / 2) * (cnt <= 3 ? 0.31 : 0.235);
    const y = n > 4 ? (row ? 0.4 : 0.73) : 0.62;
    return { x: (c + x) / 3 * 100, y: (r + y) / 4 * 100 };
  }
  function tokens(v, b, tv) {
    const R = ROOMS(), by = {};
    v.players.forEach(p => { const i = b.pos[p.name]; if (i == null) return; (by[i] = by[i] || []).push(p); });
    const hot = b.beat && b.beat.k, beat = b.beat ? b.beat.p : {};
    const can = !tv && v.stage === 'move' && !v.myPick && photoOk(v) ? v.players.filter(p => p.name !== v.me && v.pos[p.name] === v.pos[v.me]).map(p => p.name) : [];
    return '<div class="wb-toks">' + Object.keys(by).map(i => by[i].map((p, k) => {
      const q = slotXY(+i, k, by[i].length), g = b.ghost === p.name;
      const scared = (hot === 'scare' && beat.name === p.name) || (hot === 'boo' && (beat.scared || []).indexOf(p.name) >= 0);
      const shot = hot === 'photo' && beat.target === p.name, pick = wb.pick && wb.pick.act === 'photo' && wb.pick.target === p.name;
      const cls = (p.name === v.me && !tv ? ' me' : '') + (g ? ' ghost' : '') + (p.gone ? ' gone' : '') + (scared ? ' scared' : '') + (shot ? ' shot' : '') +
        ((b.cleared || []).indexOf(p.name) >= 0 ? ' clear' : '') + (can.indexOf(p.name) >= 0 ? ' snap' : '') + (pick ? ' pick' : '') + (v.stage === 'move' && p.done && !tv ? ' done' : '');
      return '<span class="wb-tok' + cls + '" data-key="t-' + esc(p.name) + '" style="left:' + q.x.toFixed(2) + '%;top:' + q.y.toFixed(2) + '%"' +
        (can.indexOf(p.name) >= 0 ? ' data-act="wb-photo" data-n="' + esc(p.name) + '" role="button"' : '') + '>' +
        (g ? icon('ghostout', 'wb-gt') + '<span class="wb-gav">' + av(p.name, 'xs') + '</span>' : av(p.name, tv ? 'md' : 'sm')) +
        (v.stage === 'move' && p.done ? '<i class="wb-ok">✓</i>' : '') + '</span>';
    }).join('')).join('') + '</div>';
  }
  function photoOk(v) { return haunted(v) && !v.revealed && (v.hold[v.me] || []).indexOf('camera') >= 0; }
  function house(v, b, tv) {
    const R = ROOMS(), mine = !tv && v.me ? v.pos[v.me] : null, pickable = !tv && v.stage === 'move' && !v.myPick && !v.beat && meOf(v) && !meOf(v).gone;
    const reach = pickable ? v.reach : [], beat = b.beat, hotRoom = beat && beat.p ? beat.p.room : null;
    const rooms = R.map((id, i) => {
      const lit = b.lit[i], fl = (b.floor[i] || []);
      const cls = (lit ? ' lit' : ' dark') + (reach.indexOf(i) >= 0 ? ' can' : '') + (pickable && i === mine ? ' here' : '') +
        (wb.pick && wb.pick.act === 'move' && wb.pick.to === i && pickable ? ' picked' : '') + (!tv && v.myPick && v.stage === 'move' && (v.myPick.act === 'move' ? v.myPick.to : mine) === i ? ' picked' : '') +
        (hotRoom === id ? ' hot' : '') + '';
      return '<div class="wb-room r' + i + cls + '" data-key="r' + i + '"' + (pickable && (reach.indexOf(i) >= 0 || i === mine) ? ' data-act="wb-room" data-i="' + i + '" role="button"' : '') + '>' +
        (i === 0 && v.scenario === 'seance' && haunted(v) ? '<i class="wb-ring" aria-hidden="true"></i>' : '') + icon(id, 'wb-furn') + '<span class="wb-rn">' + room(id) + '</span>' +
        (fl.length ? '<span class="wb-fl">' + fl.map(k => '<i>' + icon(k) + '</i>').join('') + '</span>' : '') +
        (i === 0 && v.scenario === 'seance' && haunted(v) && b.placed.length ? '<span class="wb-placed">' + b.placed.map(k => icon(k)).join('') + '</span>' : '') + '</div>';
    }).join('');
    return '<div class="wb-house' + (tv ? ' tv' : '') + (haunted(v) ? ' haunted' : '') + (v.stage === 'haunt' ? ' plated' : '') + '"><div class="wb-roof" aria-hidden="true"></div><div class="wb-grid">' + rooms + tokens(v, b, tv) + '</div>' + capHTML(v, b, tv) + platesHTML(v, tv) + '</div>';
  }

  /* ---------- the caption: what this beat did ---------- */
  const things = l => l.map(k => '<span class="wb-th">' + icon(k) + '<b>' + t((['portrait', 'musicbox', 'dummy', 'teeth'].indexOf(k) >= 0 ? 'thingIn.' : 'thing.') + k) + '</b></span>').join(' ');
  function caption(v, beat, tv) {
    const p = beat.p || {}, nm = n => n;   // names, not "You": the captions are about the house, and say "{name} opens"
    switch (beat.k) {
      case 'photo': return { i: 'camera', a: t('cap.photo', { name: p.by, target: p.target }), s: p.ghost ? t('cap.photoGhost', { target: p.target }) : t('cap.photoClear', { target: p.target }), cls: p.ghost ? 'boo' : '' };
      case 'boo': return { i: 'boo', a: t('cap.boo', { name: p.by }), s: (p.scared || []).length ? t('cap.booScared', { n: p.scared.length, names: andList(p.scared.map(esc)) }) : t('cap.booNone'), cls: 'boo' };
      case 'move': return { i: 'candle', a: t('cap.move') };
      case 'found': return { i: p.thing, a: t('cap.found', { name: nm(p.name), room: room(p.room) }), s: t('cap.foundSub', { thing: '<b>' + t('thing.' + p.thing) + '</b>', say: t('say.' + p.thing) }) + (p.clock ? ' ' + t('omen.clock') : ''), cls: p.kind };
      case 'event': {
        const late = p.thing === 'flicker' && haunted(v);
        return { i: p.thing, a: t('cap.found', { name: nm(p.name), room: room(p.room) }), s: t('cap.foundSub', { thing: '<b>' + t('thing.' + p.thing) + '</b>', say: t('say.' + (late ? 'flickerLate' : p.thing), { name: p.name, room: p.to ? room(p.to) : '', other: p.with || '' }) }), cls: 'event' };
      }
      case 'pickup': return { i: p.things[0], a: t('cap.pickup', { name: nm(p.name), things: things(p.things) }) };
      case 'place': if (p.called) return { i: p.things[0], a: t('cap.call', { name: nm(p.name), things: '<b>' + t('thingIn.' + p.things[0]) + '</b>', total: p.total, need: p.need }), cls: 'place' };
        return { i: 'candle', a: t('cap.place', { name: nm(p.name), things: things(p.things), total: p.total, need: p.need, n: p.things.length }), cls: 'place' };
      case 'fizzle': return { i: 'flicker', a: t('cap.fizzle'), cls: 'fizzle' };
      case 'scare': return { i: 'boo', a: t('cap.scare', { name: nm(p.name) }), cls: 'boo' };
      case 'salt': return { i: 'salt', a: t('cap.salt', { name: nm(p.name) }) };
      case 'shoo': return { i: 'ghostout', a: t('cap.shoo', { names: andList(p.by.map(esc)) }) };
      case 'chime': return { i: 'clock', a: t('cap.chime') };
      case 'midnight': return { i: p.thing || 'clock', a: t('cap.midnight'), s: '<b>' + t('thing.' + p.thing) + '</b> · ' + t('haunt.' + p.scenario), cls: 'midnight' };
      case 'dawn': return { i: 'candle', a: t('cap.dawn') };
      case 'won': return { i: p.side === 'ghost' ? 'boo' : 'candle', a: t('cap.won.' + p.side), cls: 'won ' + p.side };
    }
    return null;
  }
  // the middle of a room, as left/top inside the house (near enough for a burst)
  function roomXY(id) { const i = Math.max(0, ROOMS().indexOf(id)), r = Math.floor(i / 3), c = i % 3; return 'left:' + Math.min(72, Math.max(28, (c + 0.5) / 3 * 100)).toFixed(1) + '%;top:' + (6 + (r + 0.3) / 4 * 92).toFixed(1) + '%'; }
  // the caption box: on the TV it sits in the side column (the house stays clear); on the phone it floats over the house,
  // at the top when the room is in the bottom half; "Everyone moves" (no room) goes in the phone's status line instead
  function capBox(v, b, tv) {
    if (!b.beat || (!tv && b.beat.k === 'move')) return '';
    const c = caption(v, b.beat, tv); if (!c) return '';
    // a room: the caption goes to the other half; no room (midnight, dawn…): to the half with fewer people in it
    const ri = b.beat.p && b.beat.p.room ? ROOMS().indexOf(b.beat.p.room) : -1, ps = Object.values(b.pos || {});
    const low = !tv && (ri >= 0 ? ri >= 6 : ps.filter(i => i >= 6).length >= ps.filter(i => i < 6).length);   // a tie: up top
    return '<div class="wb-cap ' + (c.cls || '') + (low ? ' top' : '') + '" data-key="cap' + v.round + '-' + b.bi + '">' + (c.i ? icon(c.i, 'wb-ci') : '') + '<p><span>' + c.a + '</span>' + (c.s ? '<small>' + c.s + '</small>' : '') + '</p></div>';
  }
  function capHTML(v, b, tv) {
    if (!b.beat) return '';
    return (tv ? '' : capBox(v, b, tv)) +
      (b.beat.k === 'boo' ? '<b class="wb-boo" data-key="boo' + v.round + '" style="' + roomXY(b.beat.p.room) + '">' + t('btn.boo') + '</b>' : '') +
      (b.beat.k === 'midnight' ? '<b class="wb-stamp" data-key="mn' + v.round + '">' + t('stamp.midnight') + '</b>' : '') + (b.beat.k === 'photo' ? '<i class="wb-flash" data-key="fl' + v.round + '-' + b.bi + '"></i>' : '');
  }
  // the haunt card plate: public (the haunt, the heroes' goal); my own card is the held one
  function platesHTML(v, tv) {
    if (v.stage !== 'haunt') return '';
    const sc = v.scenario;
    return '<div class="wb-plate">' + icon(v.midnightBy || 'clock', 'wb-pli') + '<h3>' + t('haunt.' + sc) + '</h3><p class="wb-pll">' + t('card.heroLine') + '</p>' +
      '<p class="wb-plg"><small>' + t('end.role.hero') + '</small>' + t(v.heroGoal, { n: v.need }) + '</p></div>';
  }

  /* ---------- the pockets: everyone's things (public), me first; my card after midnight ---------- */
  function pockets(v, b, tv) {
    const order = tv ? v.players : [meOf(v)].concat(v.players.filter(p => p.name !== v.me)).filter(Boolean);
    const H = haunted(v);
    return '<ul class="wb-pk' + (tv ? ' tv' : '') + ' n' + v.players.length + '">' + order.map(p => {
      const h = b.hold[p.name] || [], g = b.ghost === p.name;
      return '<li class="' + (p.name === v.me && !tv ? 'me' : '') + (g ? ' ghost' : '') + (p.gone ? ' gone' : '') + '" data-key="pk-' + esc(p.name) + '">' + av(p.name, tv ? 'md' : 'xs') +
        (tv ? '<b class="wb-pn">' + esc(p.name) + '</b>' : '') +
        '<span class="wb-pki">' + (h.length ? h.map(k => icon(k, isOmen(k) ? 'om' : '')).join('') : '') + '</span>' +
        ((b.cleared || []).indexOf(p.name) >= 0 ? '<i class="wb-tag clear">' + t('cleared') + '</i>' : '') + (g ? '<i class="wb-tag ghost">' + icon('ghostout') + '</i>' : '') +
        (tv && v.stage === 'move' && p.done ? '<i class="wb-ok">✓</i>' : '') + (p.gone ? '<i class="wb-tag">' + t('seat.left') + '</i>' : '') + '</li>';
    }).join('') + '</ul>' + (H && !tv ? cardBtn(v) : '');
  }
  function cardBtn(v) {
    if (!v.role) return '';
    const big = v.stage === 'haunt' && !v.mySeen;
    return '<div class="wb-card' + (big ? ' call' : '') + (wb.peek ? ' open' : '') + '" data-act="wb-peek" role="button"><span class="wb-back">' + icon('clock') + '</span><b>' + (wb.peek ? t('my.close') : t('my.peek')) + '</b></div>';
  }
  function cardFace(v) {
    const g = v.role === 'ghost', n = v.scenario === 'seance' ? v.need : v.scareGoal;
    // one size, one ink for both sides: from across the table an open card says nothing by its colour
    // the same picture, the same lines and the same height for both: from across the table a held card says nothing
    return '<div class="wb-cf">' + icon('clock', 'wb-cfart') + '<h3>' + t(g ? 'card.ghost' : 'card.hero') + '</h3><p class="wb-cfl">' + t(g ? 'card.ghostLine' : 'card.heroLine') + '</p>' +
      '<p class="wb-cfg"><small>' + t('goal.title') + ' · ' + t('haunt.' + v.scenario) + '</small>' + t(v.myGoal, { n }) + '</p><p class="wb-cfb">' + t(g ? 'card.boo' : 'card.heroTip') + '</p>' +
      '<p class="wb-cfd">' + t('card.dawn', { n: Math.max(0, v.dawn - v.night) }) + '</p></div>';
  }
  const openCard = v => (wb.peek && v.role ? '<div class="wb-open" data-act="wb-peek">' + cardFace(v) + '</div>' : '');

  /* ---------- the buttons ---------- */
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const st = v.stage, end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clk = zero => (v.ms != null && !v.beat && v.msTotal && (st === 'move' || st === 'haunt') ? { end, total: v.msTotal, zero } : null);
    const wait = (txt, zero) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn('<div class="pk-wait-row wb-wait"><span data-fit>' + txt + '</span></div>', zero ? clk(zero) : null) + '</div></div>';
    const row = (html, two, zero) => '<div class="pk-turn"><div class="pk-btns' + (two ? ' wb-two' : ' cols1') + '">' + A.clockIn(html, clk(zero) && Object.assign(clk(zero), { pending: true })) + '</div></div>';
    const left = list => (list.length <= 2 ? t('wait.names', { who: list.join(', ') }) : t('wait.n', { n: list.length }));
    const waiting = () => v.players.filter(p => !p.done && !p.gone).map(p => p.name);
    if (v.beat) return wait(t('wait.all'));
    if (st === 'show') return wait(t('wait.show'));
    if (st === 'haunt') {
      if (!v.mySeen) return row('<button class="btn timed wb-go" data-act="wb-seen"><span data-fit>' + t('btn.seen') + '</span></button>', false, t('clock.haunt'));
      return wait(left(waiting()), t('clock.haunt'));
    }
    if (st === 'move') {
      if (v.myPick) return wait(left(waiting()), t('clock.move'));
      const p = wb.pick, lbl = p && p.act === 'photo' ? t('btn.snap') : p && p.act === 'move' ? t('btn.go') : t('btn.stay');
      const go = '<button class="btn timed wb-go" data-act="wb-go"><span data-fit>' + (p && p.act === 'photo' ? icon('camera', 'wb-bi') : '') + lbl + '</span></button>';
      const boo = CHOICE.showBoo && haunted(v) && !v.revealed ? '<button class="btn ghost wb-boobtn' + (wb.boo ? ' armed' : '') + '" data-act="wb-boo"><span data-fit>' + icon('boo', 'wb-bi') + (wb.boo ? t('btn.booSure') : t('btn.boo')) + '</span></button>' : '';
      return row(boo + go, !!boo, t('clock.move'));
    }
    return '';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    sprite(); wb.ctx = ctx; wb.v = v; setFaces(v);
    const key = v.game + ':' + v.round + ':' + v.stage;
    if (wb.pickKey !== key) { wb.pickKey = key; wb.pick = null; wb.boo = 0; if (!holding) wb.peek = false; }
    if (v.phase === 'over') { wb.peek = false; return '<section class="pk-ph wb over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn wb-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>'; }
    schedule(v, () => ctx.render(), false);
    const b = board(v), s = b.beat && b.beat.k === 'move' ? { a: t('cap.move'), cls: 'me' } : status(v);
    return '<section class="pk-ph wb st-' + v.stage + (haunted(v) ? ' night' : '') + '">' + strip(v, b) +
      '<div class="wb-st' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b></div>' +
      '<div class="wb-mid">' + house(v, b, false) + openCard(v) + '</div>' +
      '<div class="wb-low">' + pockets(v, b, false) + '</div>' +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }

  /* ---------- the end ---------- */
  function highlights(v, tv) {
    const st = v.stats || {}, names = v.players.map(p => p.name), out = [];
    const best = (key, min) => { let b = null, l = []; names.forEach(n => { const x = (st[n] || {})[key] || 0; if (x < (min || 1)) return; if (b == null || x > b) { b = x; l = [n]; } else if (x === b) l.push(n); }); return b != null && l.length <= 2 ? { l, n: b } : null; };
    const nm = l => andList(l);
    [['placed', 'hl.placed', 1], ['opened', 'hl.opened', 2], ['omens', 'hl.omens', 2], ['scared', 'hl.scared', 2], ['photos', 'hl.photos', 1]].forEach(([k, s, m]) => { const a = best(k, m); if (a) out.push(t(s, { name: nm(a.l), n: a.n })); });
    return out.length ? '<ul class="wb-hl">' + out.slice(0, tv ? 4 : 2).map(x => '<li>' + x + '</li>').join('') + '</ul>' : '';
  }
  // the night as a timeline: every cursed object found, midnight, the circle, BOO, the photo, scares and shoos, dawn
  function story(v, tv) {
    const S = v.story || [], th = k => '<b>' + t('thingIn.' + k) + '</b>', names = l => andList(l.map(esc));
    const row = (e, ic, txt, cls) => '<li class="' + (cls || '') + '"><em>' + t('story.at', { n: e.round }) + '</em>' + icon(ic) + '<span>' + txt + '</span></li>';
    const rows = S.map(e => {
      switch (e.k) {
        case 'omen': return row(e, e.thing, t('story.omen', { name: e.name, thing: th(e.thing), room: room(e.room) }));
        case 'midnight': return row(e, 'clock', t('story.midnight', { thing: th(e.thing), haunt: '<b>' + t('hauntIn.' + e.scenario) + '</b>' }), 'mid');
        case 'place': if (e.called) return row(e, e.things[0], t('story.call', { name: e.name, things: th(e.things[0]), total: e.total, need: e.need }));
          return row(e, 'candle', t('story.place', { name: e.name, things: e.things.map(th).join(', '), total: e.total, need: e.need, n: e.things.length }));
        case 'fizzle': return row(e, 'flicker', t('story.fizzle', { names: names(e.names) }), 'boo');
        case 'boo': return row(e, 'boo', e.scared.length ? t('story.booN', { name: e.name, room: room(e.room), n: e.scared.length, names: names(e.scared) }) : t('story.booNone', { name: e.name, room: room(e.room) }), 'boo');
        case 'exposed': return row(e, 'camera', t('story.exposed', { name: e.name, ghost: e.ghost }), 'boo');
        case 'clear': return row(e, 'camera', t('story.clear', { name: e.name, target: e.target }));
        case 'scare': return row(e, 'ghostout', t('story.scare', { name: e.name }), 'boo');
        case 'salt': return row(e, 'salt', t('story.salt', { name: e.name }));
        case 'shoo': return row(e, 'salt', t('story.shoo', { names: names(e.by) }));
        case 'dawn': return row(e, 'candle', t('story.dawn'), 'mid');
      }
      return '';
    }).filter(Boolean);
    if (!S.some(e => e.k === 'boo' || e.k === 'exposed') && v.ghost) rows.push('<li class="never"><em></em>' + icon('ghost') + '<span>' + t('story.never') + '</span></li>');
    const el = since(v, v.stageAgo);
    return rows.length ? '<ol class="wb-story">' + rows.slice(-(tv ? 12 : 8)).map((r, i) => r.replace('<li class="', '<li style="animation-delay:' + Math.round(1600 + i * 160 - el) + 'ms" class="')).join('') + '</ol>' : '';
  }
  function endHTML(v, tv) {
    const side = v.side, el = since(v, v.stageAgo), sc = v.scenario;
    const title = side ? t('end.' + side + '.' + (sc || 'hunt')) : v.why === 'empty' ? t('end.empty') : t('end.host');
    const won = v.winners.indexOf(v.me) >= 0;
    const ghostLine = v.ghost ? '<p class="wb-was">' + icon('ghost', 'wb-wasi') + '<span>' + (v.ghost === v.me && !tv ? t('end.ghostWasMe') : t('end.ghostWas', { name: v.ghost })) + '</span></p>' : '';
    const order = v.players.slice().sort((a, b) => (a.name === v.ghost) - (b.name === v.ghost) || a.seat - b.seat);
    // who was who, with tonight's points (kept across Play again) on the same chip
    const T = v.tally && v.tally.nights ? v.tally : null;
    const rows = '<ol class="wb-roles' + (order.length > 4 ? ' two' : '') + '">' + order.map((p, i) => { const g = p.name === v.ghost;
      return '<li class="' + (g ? 'ghost' : '') + (p.name === v.me && !tv ? ' me' : '') + '" style="animation-delay:' + Math.round(400 + i * 200 - el) + 'ms">' + av(p.name, tv ? 'md' : 'sm') +
        '<b>' + esc(p.name) + '</b>' + (g ? '<i class="wb-rstamp">' + t('end.role.ghost') + '</i>' : '') + (T ? '<i class="wb-pts">' + (T.pts[p.name] || 0) + '</i>' : '') + '</li>'; }).join('') + '</ol>';
    const whoT = '<h4>' + t('end.who') + (T ? ' · ' + t('tally.title', { n: T.nights }) : '') + '</h4>';
    const art = side && ART() ? ART().endArt(side) : '';
    const head = '<div class="wb-endhead">' + art + '<div><h2 class="wb-endt">' + title + '</h2>' +
      (!tv && v.inGame && side ? '<p class="wb-res ' + (won ? 'won' : '') + '">' + t(won ? 'end.won' : 'end.lost') + '</p>' : '') + '</div></div>';
    const note = T ? '<small class="wb-tnote">' + t('tally.note') + '</small>' : '';
    const tale = '<div class="wb-tale"><h4>' + t('end.night') + '</h4>' + story(v, tv) + (tv ? '' : highlights(v, tv)) + '</div>';
    return '<div class="wb-end side-' + (side || 'none') + (tv ? ' tv' : '') + '" data-key="end' + v.game + (tv ? 't' : '') + '">' + head + ghostLine +
      (tv ? '<div class="wb-endcols"><div class="wb-endl">' + whoT + rows + note + highlights(v, tv) + '</div>' + tale + '</div>' : whoT + rows + tale) + '</div>';
  }

  /* ---------- rules and lobby ---------- */
  function rules() {
    sprite();
    return '<div class="pk-rules wb-rules"><img class="rules-cover" src="art/whoboo/cover.webp?v=2" alt="" onerror="this.remove()">' +
      '<p>' + t('rules.1') + '</p><div class="wb-rex">' + ['portrait', 'musicbox', 'dummy', 'teeth'].map(k => '<span>' + icon(k) + '<small>' + t('thing.' + k) + '</small></span>').join('') + '</div>' +
      '<p>' + t('rules.2') + '</p><p class="wb-rrow">' + icon('boo') + '<span>' + t('rules.3') + '</span></p>' +
      '<p class="wb-rrow">' + icon('salt') + icon('camera') + '<span>' + t('rules.4') + '</span></p><p>' + t('rules.5') + '</p></div>';
  }
  function phoneModal(v) {
    if (!wb.guide) return '';
    return '<div class="modal-bg" data-act="wb-guide"><div class="modal wb-modal"><div class="wb-mscroll"><h3>' + t('name') + '</h3>' + rules() +
      (v.canEnd && v.phase === 'play' ? '<button class="btn ghost wb-endbtn" data-act="wb-endgame">' + (wb.endAsk ? t('end.ask') : t('end.hostBtn')) + '</button>' : '') +
      '</div><button class="btn ghost" data-act="wb-guide">' + I18N.t('close') + '</button></div></div>';
  }
  function optsRow(attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  function lobbyOptsHTML(v, attr) {
    const E = T(), o = Object.assign({}, E ? E.DEFAULTS : { moveSec: 30 }, v.wbOpts || {});
    return '<div class="pk-opts">' + optsRow(attr, 'moveSec', t('opt.moveSec'), [20, 30, 45].map(n => [n, t('opt.moveSec.n', { n })]).concat([[0, t('opt.moveSec.0')]]), o) + '</div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    sprite();
    setFaces(v);
    if (v.phase === 'over') return '<main class="wb-tv over">' + endHTML(v, true) + '</main>';
    if (wb.rerender) schedule(v, wb.rerender, true);
    const st = v.stage, s = status(v, true), b = board(v), end = (v.receivedAt || Date.now()) + (v.ms || 0), live = v.players.filter(p => !p.gone);
    let clock = null;
    if (v.ms != null && !v.beat && v.msTotal) {
      if (st === 'move') clock = { end, total: v.msTotal, zero: t('tv.clock.move', { done: live.filter(p => p.done).length, of: live.length }), scope: 'round' };
      else if (st === 'haunt') clock = { end, total: v.msTotal, zero: t('clock.haunt'), scope: 'round' };
    }
    return '<main class="wb-tv st-' + st + (haunted(v) ? ' night' : '') + '">' +
      '<div class="wb-tbody"><div class="wb-tleft">' + house(v, b, true) + '</div>' +
      '<aside class="wb-tside">' + strip(v, b, true) + '<div class="wb-tst' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b></div>' + pockets(v, b, true) + capBox(v, b, true) + '</aside></div>' + K().tvClock(clock) + '</main>';
  }

  /* ---------- moments: sound, shakes ---------- */
  function jolt(sel, px) {
    const el = document.querySelector(sel); if (!el || !el.animate) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.animate([0, 1, 2, 3, 4, 5].map(i => ({ transform: 'translate(' + ((i % 2 ? 1 : -1) * px * (1 - i / 6)).toFixed(1) + 'px,' + ((i % 3 - 1) * px * 0.4 * (1 - i / 6)).toFixed(1) + 'px)' })).concat([{ transform: 'none' }]), { duration: 420, easing: 'ease-out' });
  }
  // the red edge on the phone of whoever was scared (the shell's .ct-hit; the section itself never moves: the bar is pinned)
  function hitMe() {
    if (typeof document === 'undefined') return;
    const d = document.createElement('div'); d.className = 'ct-hit me'; document.body.appendChild(d);
    if (!d.animate) { setTimeout(() => d.remove(), 600); return; }
    d.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => d.remove();
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), quiet = CHOICE.quietPhones && !tv && v.tvs, loud = tv || !quiet, base = tv ? '.wb-tv .wb-tbody' : '.pk-ph.wb .wb-mid';   // never the section itself: a transform there unpins the fixed button bar
    const buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const later = (ms, f) => setTimeout(f, ms);
    evs.forEach(e => {
      if (e.type === 'round') { if (loud && e.round > 1) A.sfx(e.haunted ? 'turn' : 'blip', 0.3); }
      else if (e.type === 'locked') { if (tv) A.sfx('tick', 0.35); }
      else if (e.type === 'haunt') { if (loud) A.sfx('gong', 0.5); buzz([60, 40, 60]); }
      else if (e.type === 'show') {
        const B = (v.show && v.show.beats) || [];
        let at = 0;
        B.forEach(bt => {
          const p = bt.p || {}, mine = n => !tv && n === v.me;
          later(at + 120, () => {
            if (bt.k === 'move') { if (loud) A.sfx('knock', 0.25); }
            else if (bt.k === 'found') { if (loud || mine(p.name)) A.sfx(p.kind === 'omen' ? 'thump' : 'flip', 0.5); if (p.kind === 'omen' && loud) later(350, () => A.sfx('gong', 0.25)); if (mine(p.name)) buzz(30); }
            else if (bt.k === 'event') { if (loud || mine(p.name)) A.sfx(p.thing === 'bats' ? 'shout' : p.thing === 'biscuits' ? 'chip' : p.thing === 'flicker' ? 'fizz' : 'boing', 0.5); }
            else if (bt.k === 'pickup') { if (loud || mine(p.name)) A.sfx('chip', 0.4); }
            else if (bt.k === 'place') { if (loud) { A.sfx('chip', 0.5); later(300, () => A.sfx('gong', 0.35)); } }
            else if (bt.k === 'fizzle') { if (loud) A.sfx('fizz', 0.5); }
            else if (bt.k === 'photo') { if (loud || mine(p.by) || mine(p.target)) A.sfx('snap', 0.7); if (p.ghost) later(400, () => { if (loud) A.sfx('ghost', 0.6); jolt(base, tv ? 12 : 8); }); }
            else if (bt.k === 'boo') { if (loud || (p.scared || []).indexOf(v.me) >= 0) { A.sfx('ghost', 0.8); later(150, () => A.sfx('shout', 0.6)); } jolt(base, tv ? 16 : 12); if (!tv && (p.scared || []).indexOf(v.me) >= 0) { buzz([120, 40, 120, 40, 240]); hitMe(); } }
            else if (bt.k === 'scare') { if (loud || mine(p.name)) { A.sfx('ghost', 0.5); later(120, () => A.sfx('shout', 0.5)); } jolt(base, tv ? 10 : 8); if (mine(p.name)) { buzz([100, 40, 100, 40, 240]); hitMe(); } }
            else if (bt.k === 'salt') { if (loud) A.sfx('snap', 0.5); }
            else if (bt.k === 'shoo') { if (loud) A.sfx('boing', 0.5); }
            else if (bt.k === 'chime') { if (loud) A.sfx('gong', 0.4); }
            else if (bt.k === 'midnight') { jolt(base, tv ? 10 : 6); if (loud) { [0, 1, 2].forEach(i => later(i * 520, () => A.sfx('gong', 0.55))); later(1700, () => A.sfx('ghost', 0.5)); } buzz([60, 60, 60, 60, 200]); }
            else if (bt.k === 'dawn') { if (loud) A.sfx('win', 0.5); }
          });
          at += bt.ms;
        });
      }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        later(300, () => {
          if (e.side === 'ghost') { if (loud || won) { A.sfx('ghost', 0.7); later(400, () => A.sfx('laugh', 0.4)); } }
          else if (e.side === 'heroes') { if (loud || won) A.sfx('chipsWin', 0.6); }
          if (won) buzz([100, 50, 100, 50, 300]);
        });
      }
    });
  }

  /* ---------- taps ---------- */
  function shake(el) { if (!el) return; el.classList.remove('wb-no'); void el.offsetWidth; el.classList.add('wb-no'); }
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'wb-guide') { wb.guide = !wb.guide; ctx.render(); return; }
    if (a === 'wb-endgame') { if (!wb.endAsk) { wb.endAsk = 1; ctx.render(); setTimeout(() => { wb.endAsk = 0; ctx.render(); }, 4000); } else { wb.guide = false; ctx.send({ type: 'endgame' }); } return; }
    if (a === 'wb-peek') { if (!holding) { wb.peek = !wb.peek; clearTimeout(wb.peekT); if (wb.peek) wb.peekT = setTimeout(() => { wb.peek = false; wb.ctx && wb.ctx.render(); }, 4000); ctx.render(); } return; }
    if (!v || v.phase !== 'play' || v.beat) return;
    if (a === 'wb-seen') { wb.peek = false; K().sfx('flip', 0.4); ctx.send({ type: 'seen' }); return; }
    if (v.stage !== 'move' || v.myPick) return;
    if (a === 'wb-room') {
      const i = +el.dataset.i;
      if (i === v.pos[v.me]) wb.pick = null;
      else if (v.reach.indexOf(i) >= 0) wb.pick = wb.pick && wb.pick.act === 'move' && wb.pick.to === i ? null : { act: 'move', to: i };
      else { shake(el); K().sfx('nope', 0.3); return; }
      K().sfx('chip', 0.35); ctx.render(); return;
    }
    if (a === 'wb-photo') { const n = el.dataset.n; wb.pick = wb.pick && wb.pick.act === 'photo' && wb.pick.target === n ? null : { act: 'photo', target: n }; K().sfx('chip', 0.35); ctx.render(); return; }
    if (a === 'wb-go') {
      const p = wb.pick || { act: 'stay' };
      K().sfx(p.act === 'photo' ? 'snap' : 'knock', 0.45); if (ctx.buzz) ctx.buzz(20);
      ctx.send(Object.assign({ type: 'go' }, p)); return;
    }
    if (a === 'wb-boo') {
      if (!haunted(v) || v.revealed) return;
      if (!wb.boo) { wb.boo = 1; clearTimeout(wb.booT); wb.booT = setTimeout(() => { wb.boo = 0; wb.ctx && wb.ctx.render(); }, 3500); K().sfx('tick', 0.4); ctx.render(); return; }
      wb.boo = 0; clearTimeout(wb.booT);
      // a hero's BOO does nothing: a shake, no words (nothing to read over a shoulder)
      if (v.role !== 'ghost') { shake(el); if (ctx.buzz) ctx.buzz([30, 30, 30]); ctx.render(); return; }
      if (ctx.buzz) ctx.buzz(40); ctx.send({ type: 'go', act: 'boo' });
    }
  }
  // hold the card to see it (let go and it closes)
  let holding = false;
  if (typeof document !== 'undefined') {
    const down = e => { const el = e.target.closest && e.target.closest('.wb-card, .wb-open'); if (!el) return; holding = true; wb.peek = true; wb.ctx && wb.ctx.render(); };
    const up = () => { if (!holding) return; setTimeout(() => { holding = false; }, 50); wb.peek = false; wb.ctx && wb.ctx.render(); };
    document.addEventListener('touchstart', down, { passive: true }); document.addEventListener('touchend', up); document.addEventListener('touchcancel', up);
  }

  window.WhoBooUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules, CHOICE,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { if (rerender) wb.rerender = rerender; const L0 = wb.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); wb.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording: "you" play through the real buttons (a room, then Go; the card, then Got it)
    recGap: 1800,
    recGapFor: (S, m) => (m.type === 'seen' ? 3600 : 1800),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.wb ' + s), tap = s => { const e = q(s); if (e) e.click(); return !!e; };
      if (m.type === 'seen') { tap('[data-act=wb-peek]'); setTimeout(() => tap('[data-act=wb-peek]'), 1800); setTimeout(() => tap('[data-act=wb-seen]'), 2400); return true; }
      if (m.type === 'go') {
        if (m.act === 'move') { tap('[data-act=wb-room][data-i="' + m.to + '"]'); setTimeout(() => tap('[data-act=wb-go]'), 700); return true; }
        if (m.act === 'photo') { tap('[data-act=wb-photo][data-n="' + (window.CSS && CSS.escape ? CSS.escape(m.target) : m.target) + '"]'); setTimeout(() => tap('[data-act=wb-go]'), 700); return true; }
        if (m.act === 'boo') { tap('[data-act=wb-boo]'); setTimeout(() => tap('[data-act=wb-boo]'), 700); return true; }
        return tap('[data-act=wb-go]');
      }
      return false;
    }
  };
})();
