/* Fleeced: the phone and the big screen. A moonlit meadow in cut paper (games/fleeced/art.js). Design: docs/games/fleeced.md.
   Phone (D11 zones): the top strip (night/day, wolves left, the flock, Rules) · the status line · the narrator's line · the
     meadow (a grid of faces: tap one at night and at the vote) · the record (every night and day so far) · my card (hold to
     see it) · the button row ([💬] [Choose ◔] and so on).
   The night is the same screen for everyone in the room: wolf, Sheepdog, sheep, Black Sheep or cloud. What a choice means,
     the pack's live choices and the sniffs live only on the held card, which is one size and one ink for every role.
   Big screen: the narrator's stage. The sky (moon or sun) over a hill, the narrator's line large, the flock on the meadow,
     the record in a side column, the clock plate bottom centre (D12). It never shows anything private.
   Every string is in strings.js (D13). The shell routes data-act="fc-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const T = () => window.Fleeced;
  const ART = () => window.FleecedArt;
  const t = I18N.scope('fleeced');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  const CHOICE = {
    quietPhones: true    // with a big screen in the room, phones only sound for your own moves and a hit on you
  };
  // the dawn and verdict shows (ms into the stage): the narrator's beats come first, the bad news last (§5c)
  const AT = { name: 2200, stampT: 3200, roleT: 3400, votes: 1200, out: 2400, roleV: 2600 };
  const fc = { peek: false, peekKey: '', peekT: 0, recOpen: false, guide: false, endAsk: 0, seen: 0, ctx: null, v: null, sel: null, selKey: '', autoT: 0, sent: '' };
  const since = (v, ago) => (ago || 0) + (Date.now() - (v.receivedAt || Date.now()));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  // how far into the stage this screen was when it was first drawn: every delay is computed from this one number, so a
  // later re-render writes the same animation-delay and nothing jumps forward (pass 2). Logic uses the live time.
  const born = {};
  function el0(v) {
    const k = v.game + ':' + v.phase + ':' + v.stage + ':' + v.round, b = born[k];
    if (b != null) return b + 0;
    for (const x in born) delete born[x];
    return (born[k] = since(v, v.stageAgo));
  }
  const meOf = v => v.players.find(p => p.name === v.me);
  const who = (v, n, tv) => (n === v.me && !tv ? t('you') : esc(n));
  const andList = l => (l.length < 2 ? l.join('') : t('and', { a: l.slice(0, -1).join(', '), b: l[l.length - 1] }));
  const av = (n, s) => K().av(n, s);
  const icon = (k, cls) => ART().icon(k, cls);
  const roleName = r => t('role.' + r);
  function sprite() { if (typeof document === 'undefined' || document.getElementById('fc-sprite') || !ART()) return; const d = document.createElement('div'); d.innerHTML = ART().sprite(); document.body.appendChild(d.firstChild); }
  const isNight = v => v.phase === 'play' && (v.stage === 'night' || v.stage === 'deal');
  const tod = v => (v.phase === 'over' ? (v.side === 'wolves' ? 'night' : 'day') : isNight(v) ? 'night' : 'day');
  const living = v => v.players.filter(p => p.alive);
  // how many wolves are still on the meadow, as far as the table knows (the total minus the cards turned over as wolves)
  const wolvesLeft = v => v.wolfCount - v.players.filter(p => p.role === 'wolf' && !p.alive).length;
  const face = n => '<span class="fc-face">' + av(n, 'xs') + '<b>' + esc(n) + '</b></span>';

  /* ---------- the selection (night and vote): local until sent ---------- */
  function selOf(v) {
    const key = v.game + ':' + v.stage + ':' + v.round;
    if (fc.selKey !== key) { fc.selKey = key; fc.sel = null; fc.sent = ''; }
    if (fc.sel && !v.players.some(p => p.name === fc.sel && p.alive)) fc.sel = null;
    return fc.sel;
  }
  // can I tap faces right now?
  function picking(v) {
    const me = meOf(v); if (!me || me.gone || v.phase !== 'play' || v.beat) return false;
    if (v.stage === 'night') return v.myPick == null;
    if (v.stage === 'vote') return me.alive && v.myVote === undefined;
    return false;
  }

  /* ---------- the top strip, the status and the narrator ---------- */
  function top(v, tv) {
    const sky = isNight(v) ? icon('moon', 'fc-sky') : icon('sun', 'fc-sky');
    const round = tv ? '' : '<b class="fc-round">' + sky + '</b>';
    const d = v.dawn, r = v.verdict, e0 = el0(v);
    const gone = v.stage === 'dawn' && d && d.taken ? [d.taken, d.role, AT.name] : v.stage === 'verdict' && r && r.out ? [r.out, r.role, AT.out] : null;
    // before the name: the old count; then the new one (both drawn, swapped by the same frozen delays as the narrator)
    const swap = (now, before, at) => (before === now ? now : '<span class="fc-cs"><span style="animation:fcLOut .25s ease ' + Math.round(at - e0) + 'ms forwards">' + before + '</span><span style="animation:fcLIn .35s ease ' + Math.round(at - e0) + 'ms both">' + now + '</span></span>');
    const W = wolvesLeft(v), N = living(v).length;
    const w = gone ? swap(t('top.wolves', { n: W }), t('top.wolves', { n: W + (gone[1] === 'wolf' ? 1 : 0) }), gone[2]) : t('top.wolves', { n: W });
    const f = gone ? swap(t('top.flock', { n: N }), t('top.flock', { n: N + 1 }), gone[2]) : t('top.flock', { n: N });
    const counts = '<span class="fc-counts"><span class="w">' + w + '</span><span>' + f + '</span></span>';
    return round + counts + (tv ? '' : '<button class="pk-guide-btn fc-guide" data-act="fc-guide">' + t('land.rules') + '</button>');
  }
  function status(v) {
    const st = v.stage;
    if (st === 'deal') return t('st.deal');
    if (st === 'night') return t('st.night', { n: v.round });
    if (st === 'dawn') return t('st.dawn', { n: v.round });
    if (st === 'talk') return t('st.talk', { n: v.round });
    if (st === 'vote') return t('st.vote', { n: v.round });
    if (st === 'verdict') return t('st.verdict');
    return '';
  }
  const nm = n => '<b>' + esc(n) + '</b>';
  // the narrator's lines for this moment: [[html, ms into the stage], ...] shown one after another in the same box, plus a
  // second line (sub) that only the TV has room for. The same on every phone.
  function lines(v) {
    const st = v.stage, d = v.dawn, r = v.verdict;
    const one = h => ({ l: [[h, 0]], sub: null });
    if (st === 'deal') return one(t('say.deal'));
    if (st === 'night') { const me = meOf(v); return one(me && !me.alive && v.me ? t('say.nightCloud') : t('say.night')); }
    if (st === 'dawn' && d) {
      const open = [[t('say.dawn0'), 0], [t('say.dawn1'), 1200]];
      const shade = d.shadow ? t('say.shadowDawn', { name: nm(d.shadow) }) : '';
      if (d.taken) return { l: open.concat([[t('say.taken', { name: nm(d.taken) }), AT.name]]), sub: [t('say.takenRole', { name: esc(d.taken), role: t('role.a.' + d.role) }) + (shade ? ' ' + shade : ''), AT.roleT] };
      if (d.saved) return { l: open.concat([[t('say.saved', { name: nm(d.saved) }), AT.name]]), sub: shade ? [shade, AT.roleT] : null };
      return { l: open.concat([[t('say.quiet') + (shade ? ' ' + shade : ''), AT.name]]), sub: null };
    }
    if (st === 'talk') return one(v.shadow ? t('say.shadow', { name: nm(v.shadow) }) : t('say.talk'));
    if (st === 'vote') return one(v.shadow ? t('say.shadow', { name: nm(v.shadow) }) : t('say.vote'));
    if (st === 'verdict' && r) {
      const open = [[t('say.votes0'), 0]];
      if (r.out && r.role === 'black') return { l: open.concat([[t('say.black', { name: nm(r.out) }), AT.out]]), sub: null };
      if (r.out) return { l: open.concat([[t('say.out', { name: nm(r.out) }), AT.out]]), sub: [t('say.outRole', { name: esc(r.out), role: t('role.a.' + r.role) }), AT.roleV] };
      return { l: open.concat([[r.tie ? t('say.tie') : t('say.none'), AT.out]]), sub: null };
    }
    return one('');
  }
  // each line fades in at its moment and out when the next comes (negative delays: a re-render never restarts them)
  function sayHTML(v, tv) {
    const L = lines(v), el = el0(v);
    const ls = L.l.map((x, i) => { const nx = L.l[i + 1];
      const anim = 'animation:fcLIn .35s ease ' + Math.round(x[1] - el) + 'ms both' + (nx ? ',fcLOut .25s ease ' + Math.round(nx[1] - 250 - el) + 'ms forwards' : '');
      return '<span class="fc-l" style="' + anim + '">' + x[0] + '</span>'; }).join('');
    const sub = tv && L.sub ? '<span class="fc-say2" style="animation:fcLIn .4s ease ' + Math.round(L.sub[1] - el) + 'ms both">' + L.sub[0] + '</span>' : '';
    return '<span class="fc-ls">' + ls + '</span>' + sub;
  }

  /* ---------- the meadow: a grid of faces ---------- */
  const cols = n => (n <= 6 ? 3 : n <= 9 ? 3 : 4);
  function tileHTML(v, p, o) {
    const st = v.stage, el = since(v, v.stageAgo), e0 = el0(v), d = v.dawn, r = v.verdict;
    const me = meOf(v), mate = st === 'night' && v.role === 'wolf' && me && me.alive && (v.mates || []).indexOf(p.name) >= 0;
    const can = o.pick && p.alive && p.name !== v.me && !mate;   // a packmate is like your own face: not a choice, no reaction
    const sel = o.pick && o.sel === p.name;
    const done = (st === 'vote' || st === 'talk') && p.done && p.alive || (st === 'deal' && p.done);   // never at night
    const taken = st === 'dawn' && d && d.taken === p.name, saved = st === 'dawn' && d && d.saved === p.name;
    const outNow = st === 'verdict' && r && r.out === p.name;
    const votes = st === 'verdict' && r && r.tally[p.name] ? r.tally[p.name] : 0;
    const shade = (st === 'talk' || st === 'vote' || (st === 'dawn' && el > AT.roleT)) && v.shadow === p.name;
    // a card that turned over this very moment shows after its show (§5c), the others at once
    const fresh = (taken || outNow), showRole = p.role && (!fresh || el > (taken ? AT.roleT : AT.roleV));
    const greyAt = taken ? AT.name : outNow ? AT.out : 0;
    const cls = 'fc-tile' + (p.name === v.me && !o.tv ? ' me' : '') + (p.alive ? '' : ' out') + (p.gone ? ' gone' : '') + (can ? ' can' : '') + (sel ? ' sel' : '') +
      (fresh ? ' fresh' : '') + (p.role === 'wolf' && !p.alive ? ' wolf' : '') + (shade ? ' shaded' : '');
    const token = p.alive || fresh ? '<span class="fc-wool">' + icon('sheep', 'fc-woolart') + '</span>' : '<span class="fc-wool">' + icon('cloud', 'fc-woolart') + '</span>';
    const fx = (taken ? '<span class="fc-claw" style="' + dl(AT.name - e0) + '">' + icon('claw') + '</span>' : '') +
      (saved ? '<span class="fc-puff" style="' + dl(AT.name - e0) + '">' + icon('huddle') + '</span>' : '') +
      (outNow ? '<i class="fc-stamp ' + (r.role === 'wolf' ? 'wolf' : '') + '" style="' + dl(AT.out - e0) + '">' + t('stamp.' + r.role) + '</i>' : '') +
      (taken ? '<i class="fc-stamp taken" style="' + dl(AT.stampT - e0) + '">' + t('stamp.' + d.role) + '</i>' : '') +
      (saved ? '<i class="fc-stamp huddle" style="' + dl(AT.name + 600 - e0) + '">' + t('stamp.huddle') + '</i>' : '');
    const by = votes ? Object.keys(r.votes).filter(x => r.votes[x] === p.name) : [];
    const vby = by.length || (votes && r.shadow === p.name) ? '<span class="fc-vby" style="' + dl(AT.votes + 200 - e0) + '">' + by.slice(0, 5).map(x => av(x, 'xs')).join('') + (by.length > 5 ? '<i>+' + (by.length - 5) + '</i>' : '') + (r.shadow === p.name ? icon('shadow', 'fc-vbysh') : '') + '</span>' : '';
    const tag = p.gone ? '<small class="fc-tag">' + t('seat.left') + '</small>' : p.role && fresh ? '<small class="fc-tag fc-late r-' + p.role + '" style="' + dl((taken ? AT.roleT : AT.roleV) - e0) + '">' + roleName(p.role) + '</small>' : showRole ? '<small class="fc-tag r-' + p.role + '">' + roleName(p.role) + '</small>' : '';
    return '<div class="' + cls + '" data-key="t-' + esc(p.name) + '"' + (fresh ? ' style="--fd:' + Math.round(greyAt - e0) + 'ms"' : '') + (can ? ' data-act="fc-pick" data-n="' + esc(p.name) + '" role="button"' : '') + '>' +
      '<span class="fc-av">' + token + av(p.name, o.tv ? 'lg' : 'md') + (done && !p.gone ? '<i class="fc-ok">✓</i>' : '') +
      (shade ? '<span class="fc-shade" title="' + t('seat.shadow') + '">' + icon('shadow') + '<b>+1</b></span>' : '') +
      (votes ? '<b class="fc-votes" style="' + dl(AT.votes - e0) + '">' + votes + '</b>' : '') + fx + '</span>' +
      '<b class="fc-nm">' + who(v, p.name, o.tv) + '</b>' + (vby || tag) + '</div>';
  }
  function meadowHTML(v, tv) {
    const n = v.players.length, pick = !tv && picking(v), sel = pick ? selOf(v) : null;
    return '<div class="fc-meadow n' + n + ' c' + cols(n) + (tv ? ' tv' : '') + (pick ? ' picking' : '') + '">' +
      v.players.map(p => tileHTML(v, p, { tv, pick, sel })).join('') + '</div>';
  }

  /* ---------- the record: every night and day so far ---------- */
  function recChips(v) {
    const out = [];
    const N = v.nights || [], D = v.days || [];
    const shownN = N, shownD = D, e0 = el0(v);
    const late = (k, i) => ((k === 'n' && v.stage === 'dawn' && i === v.round) ? ' fc-late" style="' + dl(AT.roleT - e0) : (k === 'd' && v.stage === 'verdict' && i === v.round) ? ' fc-late" style="' + dl(AT.roleV - e0) : '');
    for (let i = 1; i <= v.round; i++) {
      const x = shownN.find(y => y.n === i), d = shownD.find(y => y.n === i);
      if (x) out.push('<li class="n' + late('n', i) + '" data-key="rn' + i + '"><em>' + icon('moon') + i + '</em>' + (x.taken ? av(x.taken, 'xs') + icon(x.role, 'fc-rr r-' + x.role) : x.saved ? av(x.saved, 'xs') + icon('huddle', 'fc-rr') : '<small>' + t('rec.quiet') + '</small>') + '</li>');
      if (d) out.push('<li class="d' + late('d', i) + '" data-key="rd' + i + '"><em>' + icon('sun') + i + '</em>' + (d.out ? av(d.out, 'xs') + icon(d.role, 'fc-rr r-' + d.role) : '<small>' + t('rec.none') + '</small>') + '</li>');
    }
    return out;
  }
  function recordHTML(v, tv) {
    const chips = recChips(v);
    if (!chips.length) return '<ol class="fc-rec empty' + (tv ? ' tv' : '') + '"><li class="none">' + t('rec.empty') + '</li></ol>';
    const show = tv ? chips : chips.slice(-4);
    return '<ol class="fc-rec' + (tv ? ' tv' : '') + '"' + (tv ? '' : ' data-act="fc-rec" role="button"') + '>' + (chips.length > show.length ? '<li class="more">+' + (chips.length - show.length) + '</li>' : '') + show.join('') + '</ol>';
  }
  // the whole record with every vote, over the meadow while open (phone), in the side column (TV)
  function dayRows(v, d) {
    const by = {}; Object.keys(d.votes).forEach(x => { const y = d.votes[x]; if (y) (by[y] = by[y] || []).push(x); });
    const rows = Object.keys(d.tally).sort((a, b) => d.tally[b] - d.tally[a]).map(x => '<div class="fc-vrow' + (x === d.out ? ' out' : '') + '">' + av(x, 'xs') + '<b>' + who(v, x) + '</b>' + (x === d.out && d.role ? '<small class="r-' + d.role + '">' + roleName(d.role) + '</small>' : '') + '<span class="fc-vn">' + d.tally[x] + '</span><span class="fc-vfs">' + (by[x] || []).map(y => av(y, 'xs')).join('') + (d.shadow === x ? icon('shadow', 'fc-vsh') : '') + '</span></div>');
    return rows.join('') || '<div class="fc-vrow none">' + t('rec.none') + '</div>';
  }
  function fullRecord(v) {
    if (!fc.recOpen) return '';
    const N = v.nights || [], D = v.days || [];
    let h = '';
    for (let i = v.round; i >= 1; i--) {
      const x = N.find(y => y.n === i), d = D.find(y => y.n === i);
      if (d) h += '<li><h5>' + icon('sun') + t('end.day', { n: i }) + '</h5>' + dayRows(v, d) + '</li>';
      if (x) h += '<li><h5>' + icon('moon') + t('end.night', { n: i }) + '</h5><div class="fc-vrow">' + (x.taken ? av(x.taken, 'xs') + '<b>' + who(v, x.taken) + '</b><small class="r-' + x.role + '">' + roleName(x.role) + '</small>' : x.saved ? av(x.saved, 'xs') + '<b>' + who(v, x.saved) + '</b><small>' + t('rec.huddle') + '</small>' : '<small>' + t('end.quiet') + '</small>') + '</div></li>';
    }
    return '<div class="fc-open fc-hall" data-act="fc-rec"><div class="fc-hbox"><h4>' + t('rec.title') + '</h4><ol class="fc-hlist">' + (h || '<li>' + t('rec.empty') + '</li>') + '</ol></div></div>';
  }

  /* ---------- my card: the held card (private), one size and one ink for every role ---------- */
  function cardFace(v) {
    const r = v.role, me = meOf(v), cloud = me && !me.alive;
    // every role gets exactly three one-line ruled rows, so the card's shape is no tell across the room
    const row = x => '<p class="fc-cx">' + x + '</p>';
    let A, B;
    if (r === 'wolf') {
      const mates = (v.mates || []).filter(n => n !== v.me), P = v.packPicks || [];
      const tg = P.map(x => x.target).filter((x, i, a) => a.indexOf(x) === i);
      A = mates.length ? t('card.pack', { n: mates.length, faces: mates.map(face).join('') }) : t('card.lone');
      B = v.stage === 'night' ? (tg.length ? t('card.packWants', { faces: tg.map(face).join('') }) : t('card.packNone')) : t('card.wolfB');
    } else if (r === 'dog') {
      const S = v.sniffs || [], sn = x => t('card.sniff', { n: x.wolf ? 1 : 2, a: face(x.who) });
      A = S.length ? sn(S[S.length - 1]) : t('card.noSniff');
      B = S.length > 1 ? sn(S[S.length - 2]) : t('card.dogB');
    } else {
      A = t('card.' + r + 'A'); B = t('card.' + r + 'B');
    }
    // everyone: the night's choice (so every card has something new at dawn)
    const ch = v.stage === 'night' ? v.myPick : v.lastPick;
    const C = ch ? t(v.stage === 'night' ? 'card.chose' : 'card.last', { a: face(ch) }) : t(v.stage === 'night' ? 'card.notYet' : v.stage === 'deal' || !v.round ? 'card.soon' : 'card.noLast');
    const extra = row(A) + row(B) + row(C);
    return '<div class="fc-cf">' + icon('sheep', 'fc-cfart') + '<h3>' + roleName(r) + '</h3><p class="fc-cfl">' + t('goal.' + r) + '</p>' +
      '<p class="fc-cfn">' + (cloud ? t('night.cloud') : r === 'sheep' || r === 'black' ? t('night.' + r, { n: v.huddleNeed }) : t('night.' + r)) + '</p>' +
      '<div class="fc-cxs">' + extra + '</div>' +
      '<p class="fc-cfc">' + t('count.wolf', { n: v.wolfCount }) + (v.black ? ' ' + t('count.black') : '') + '</p></div>';
  }
  function mineHTML(v) {
    const me = meOf(v); if (!me || !v.role || me.gone) return '';
    const big = v.stage === 'deal' && !v.seen, fresh = v.stage === 'dawn';
    return '<div class="fc-mine' + (big ? ' call' : '') + (fresh ? ' fresh' : '') + (fc.peek ? ' open' : '') + '" data-act="fc-peek">' + icon('back', 'fc-back') + '<b>' + (fc.peek ? t('my.close') : big ? t('my.peekBig') : t('my.peek')) + '</b></div>';
  }
  const openCard = v => (fc.peek && v.role ? '<div class="fc-open" data-act="fc-peek">' + cardFace(v) + '</div>' : '');

  /* ---------- the buttons ---------- */
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const st = v.stage, end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clk = zero => (v.ms != null && (!v.beat || st === 'night') && v.msTotal && st !== 'dawn' && st !== 'verdict' ? { end, total: v.msTotal, zero } : null);
    const wait = (txt, zero) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn('<div class="pk-wait-row fc-wait"><span data-fit>' + txt + '</span></div>', zero ? clk(zero) : null) + '</div></div>';
    const one = (b, zero) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn(b, clk(zero) && Object.assign(clk(zero), { pending: true })) + '</div></div>';
    const left = list => (list.length <= 2 ? t('wait.names', { who: list.map(esc).join(', ') }) : t('wait.n', { n: list.length }));
    if (v.beat) return wait(t('wait.all'), st === 'night' ? t('clock.night') : null);
    if (st === 'deal') {
      if (!v.seen) return one('<button class="btn timed fc-go" data-act="fc-seen"><span data-fit>' + t('btn.seen') + '</span></button>', t('clock.deal'));
      return wait(left(v.players.filter(p => !p.done && !p.gone).map(p => p.name)), t('clock.deal'));
    }
    if (st === 'night') {
      if (v.myPick == null) { const s = selOf(v);
        return one('<button class="btn timed fc-go" data-act="fc-choose"' + (s ? '' : ' disabled') + '><span data-fit>' + (s ? t('btn.choose') : t('hint.choose')) + '</span></button>', t('clock.night')); }
      return wait(t('wait.night'), t('clock.night'));
    }
    if (st === 'dawn') return wait(t('wait.dawn'));
    if (st === 'talk') {
      if (!me.alive) return wait(t('wait.cloud'), t('clock.talk'));
      if (!v.myReady) return one('<button class="btn timed fc-go" data-act="fc-ready"><span data-fit>' + icon('ballot', 'fc-bi') + t('btn.ready') + '</span></button>', t('clock.talk'));
      const need = Math.floor(v.livingCount / 2) + 1 - v.readyCount;
      return wait(t('wait.ready', { n: Math.max(0, need) }), t('clock.talk'));
    }
    if (st === 'vote') {
      if (!me.alive) return wait(t('wait.cloudVote'), t('clock.vote'));
      if (v.myVote === undefined) { const s = selOf(v);
        return one('<button class="btn timed fc-go" data-act="fc-vote"' + (s ? '' : ' disabled') + '><span data-fit>' + (s ? icon('ballot', 'fc-bi') + t('btn.vote') : t('hint.vote')) + '</span></button>', t('clock.vote')); }
      return wait(v.myVote ? t('wait.voted', { name: v.myVote }) : left(v.players.filter(p => p.alive && !p.done).map(p => p.name)), t('clock.vote'));
    }
    if (st === 'verdict') return wait(t('wait.next', { n: v.round + 1 }));
    return '';
  }
  // at zero the clock presses Choose / Vote for you, if a face is picked (D12: the clock does what the button does)
  function armAuto(v) {
    clearTimeout(fc.autoT);
    if (!fc.ctx || v.ms == null || !v.msTotal || v.beat) return;
    const st = v.stage, s = fc.sel, key = fc.selKey;
    if (!s || fc.sent === key) return;
    if (!((st === 'night' && v.myPick == null) || (st === 'vote' && v.myVote === undefined && (meOf(v) || {}).alive))) return;
    const wait = Math.max(0, (v.receivedAt || Date.now()) + v.ms - Date.now() - 700);
    fc.autoT = setTimeout(() => { if (fc.selKey !== key || fc.sent === key || !fc.sel) return; send(st, fc.ctx); }, wait);
  }
  function send(st, ctx) {
    const s = fc.sel; if (!s) return;
    fc.sent = fc.selKey;
    K().sfx('knock', 0.5); if (ctx.buzz) ctx.buzz(20);
    ctx.send(st === 'night' ? { type: 'choose', target: s } : { type: 'vote', target: s });
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    sprite(); fc.ctx = ctx; fc.v = v;
    const key = v.phase + ':' + v.stage + ':' + v.round;
    if (fc.peekKey !== key) { fc.peekKey = key; if (!holding) fc.peek = false; fc.recOpen = false; }
    if (v.phase === 'over') { fc.peek = false; return '<section class="pk-ph fc over ' + tod(v) + '">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn fc-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>'; }
    if (picking(v)) selOf(v);
    armAuto(v);
    return '<section class="pk-ph fc ' + tod(v) + ' st-' + v.stage + '">' +
      '<div class="fc-top">' + top(v, false) + '</div>' +
      '<div class="fc-st"><b data-fit>' + status(v) + '</b></div>' +
      '<p class="fc-say" data-key="say-' + key + '">' + sayHTML(v, false) + '</p>' +
      '<div class="fc-mid">' + meadowHTML(v, false) + fullRecord(v) + openCard(v) + '</div>' +
      recordHTML(v, false) + mineHTML(v) +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }

  /* ---------- the end ---------- */
  function highlights(v, tv) {
    const st = v.stats || {}, names = v.players.map(p => p.name), out = [], R = v.roles || {};
    const best = (key, filter, min) => { let b = null, l = []; names.forEach(n => { if (filter && !filter(n)) return; const x = (st[n] || {})[key] || 0; if (x < (min || 1)) return; if (b == null || x > b) { b = x; l = [n]; } else if (x === b) l.push(n); }); return b != null && l.length <= 2 ? { l, n: b } : null; };
    const nmL = l => andList(l.map(n => who(v, n, tv)));
    const a = best('found', n => R[n] === 'dog', 1); if (a) out.push(t('hl.nose', { name: nmL(a.l), n: a.n }));
    const h = best('huddles', n => R[n] !== 'wolf', 1); if (h) out.push(t('hl.huddle', { name: nmL(h.l), n: h.n }));
    const s = best('sharp', n => R[n] !== 'wolf', 2); if (s) out.push(t('hl.sharp', { name: nmL(s.l), n: s.n }));
    const f = best('fooled', n => R[n] !== 'wolf', 2); if (f) out.push(t('hl.fooled', { name: nmL(f.l), n: f.n }));
    const k = best('takes', n => R[n] === 'wolf', 2); if (k) out.push(t('hl.takes', { name: nmL(k.l), n: k.n }));
    return out.length ? '<ul class="fc-hl">' + out.slice(0, tv ? 5 : 3).map(x => '<li>' + x + '</li>').join('') + '</ul>' : '';
  }
  // the story: one row per round: the night (taken / huddled / quiet, and what the Sheepdog sniffed), then the day
  function storyRows(v, tv, el, t0) {
    const N = v.nights || [], D = v.days || [], R = v.roles || {}, S = v.allSniffs || {};
    const fc2 = n => '<span class="fc-f r-' + (R[n] || '') + '">' + av(n, 'xs') + '</span>';
    const fcn = n => '<span class="fc-fn r-' + (R[n] || '') + '">' + av(n, 'xs') + '<b>' + who(v, n, tv) + '</b></span>';   // a face with its name
    const rows = [];
    for (let i = 1; i <= v.round; i++) {
      const x = N.find(y => y.n === i), d = D.find(y => y.n === i);
      if (!x && !d) continue;
      const sn = Object.keys(S).map(k => (S[k] || []).find(y => y.n === i)).filter(Boolean);
      const night = x ? (x.taken ? fcn(x.taken) + icon('claw', 'fc-sxi') : x.saved ? fcn(x.saved) + icon('huddle', 'fc-sxi') : '<small>' + t('end.quiet') + '</small>') +
        (sn.length ? '<span class="fc-sn">' + icon('dog') + sn.map(y => fc2(y.who)).join('') + '</span>' : '') : '';
      const day = d ? (d.out ? fcn(d.out) + '<small>×' + (d.tally[d.out] || 0) + '</small>' : '<small>' + t('end.noOut') + '</small>') : '';
      // the night's choices, turned over: the pack and who it went for, and who stood beside them
      const st = (v.story || []).find(y => y.n === i);
      let how = '';
      if (st) {
        const pack = Object.keys(st.picks).filter(k => R[k] === 'wolf' && st.picks[k] != null);
        const tgt = x && (x.taken || x.saved);
        if (pack.length && tgt) how = '<span class="fc-sx">' + icon('claw', 'fc-sxi') + pack.map(fc2).join('') + '<b>→</b>' + fc2(tgt) +
          (st.beside.length ? icon('huddle', 'fc-sxi') + st.beside.map(fc2).join('') : '') + '</span>';
      }
      rows.push('<li style="' + dl(t0 + rows.length * 220 - el) + '"><em>' + i + '</em><div class="fc-sr"><div class="fc-s1"><span class="fc-sn1">' + icon('moon') + night + '</span>' + (d ? '<span class="fc-sd">' + icon('sun') + day + '</span>' : '') + '</div>' + how + '</div></li>');
    }
    return '<ol class="fc-story' + (tv ? ' tv' : '') + '">' + rows.join('') + '</ol>';
  }
  function endHTML(v, tv) {
    const side = v.side, el = el0(v), R = v.roles || {};
    const title = side === 'flock' ? t('end.flock') : side === 'wolves' ? t('end.wolves') : v.why === 'empty' ? t('end.empty') : t('end.host');
    const won = v.winners.indexOf(v.me) >= 0;
    const black = v.blackWon ? v.players.find(p => R[p.name] === 'black') : null;
    // cards turn over one by one: sheep first, the Black Sheep, the Sheepdog, then the wolves with a stamp
    const rank = { sheep: 0, black: 1, dog: 2, wolf: 3 };
    const order = v.players.slice().sort((a, b) => (rank[R[a.name]] || 0) - (rank[R[b.name]] || 0) || a.seat - b.seat);
    const R0 = 500, RS = 200, n = order.length;
    const rows = '<ol class="fc-roles' + (n > 6 ? ' two' : '') + '" style="--rows:' + (n > 6 ? Math.ceil(n / 2) : n) + '">' + order.map((p, i) => { const r = R[p.name];
      return '<li class="r-' + r + (p.name === v.me && !tv ? ' me' : '') + (v.winners.indexOf(p.name) >= 0 ? ' won' : '') + '" style="' + dl(R0 + i * RS - el) + '">' + icon(r, 'fc-ri') + av(p.name, tv ? 'md' : 'sm') +
        '<b>' + who(v, p.name, tv) + '</b>' + (r === 'wolf' ? '<i class="fc-rstamp" style="' + dl(R0 + i * RS + 160 - el) + '">' + t('stamp.wolf') + '</i>' : '<i class="fc-rname">' + roleName(r) + '</i>') + '</li>'; }).join('') + '</ol>';
    const after = R0 + n * RS + 300;
    const art = side && ART() ? ART().endArt(side) : '';
    const head = '<div class="fc-endhead">' + art + '<div><h2 class="fc-endt" data-fit>' + title + '</h2>' +
      (black ? '<p class="fc-endb">' + t('end.black', { name: who(v, black.name, tv) }) + '</p>' : '') +
      (!tv && v.inGame && side ? '<p class="fc-mine-res ' + (won ? 'won' : '') + '">' + t(won ? 'end.won' : 'end.lost') + '</p>' : '') + '</div></div>';
    const story = '<div class="fc-storyw" style="' + dl(after - el) + '"><h4>' + t('end.story') + '</h4>' + storyRows(v, tv, el, after) + highlights(v, tv) + '</div>';
    const k = 'end' + v.game + (tv ? 't' : '');
    return '<div class="fc-end side-' + (side || 'none') + (tv ? ' tv' : '') + (n > 8 ? ' many' : '') + '" data-key="' + k + '">' + head +
      (tv ? '<div class="fc-endcols"><div><h4>' + t('end.roles') + '</h4>' + rows + '</div>' + story + '</div>' : '<h4>' + t('end.roles') + '</h4>' + rows + story) + '</div>';
  }

  /* ---------- rules and lobby ---------- */
  function rules() {
    sprite();
    const card = r => '<span class="fc-rcard">' + icon(r) + '<b>' + roleName(r) + '</b></span>';
    return '<div class="pk-rules fc-rules"><img class="rules-cover" src="art/fleeced/cover.webp?v=1" alt="" onerror="this.remove()">' +
      '<p>' + t('rules.1') + '</p><div class="fc-rex">' + ['wolf', 'dog', 'sheep', 'black'].map(card).join('') + '</div>' +
      '<p>' + t('rules.2') + '</p><ul class="fc-rlist">' + ['wolf', 'dog', 'sheep'].map(r => '<li>' + icon(r) + '<span>' + t('rules.2.' + r) + '</span></li>').join('') + '</ul><p>' + t('rules.2b') + '</p><p>' + t('rules.3') + '</p><p class="fc-rcl">' + icon('cloud') + t('rules.4') + '</p><p>' + t('rules.5') + '</p></div>';
  }
  function phoneModal(v) {
    if (!fc.guide) return '';
    return '<div class="modal-bg" data-act="fc-guide"><div class="modal fc-modal"><div class="fc-mscroll"><h3>' + t('name') + '</h3>' + rules() +
      (v.canEnd && v.phase === 'play' ? '<button class="btn ghost fc-endbtn" data-act="fc-endgame">' + (fc.endAsk ? t('end.ask') : t('end.hostBtn')) + '</button>' : '') +
      '</div><button class="btn ghost fc-close" data-act="fc-guide">' + I18N.t('close') + '</button></div></div>';
  }
  function optsRow(attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  function lobbyOptsHTML(v, attr) {
    const E = T(), o = Object.assign({}, E ? E.DEFAULTS : { talkSec: 90, black: 1 }, v.fcOpts || {});
    o.black = o.black ? 1 : 0;
    return '<div class="pk-opts">' +
      optsRow(attr, 'talkSec', t('opt.talkSec'), [[60, t('opt.talkSec.n', { n: 60 })], [90, t('opt.talkSec.n', { n: 90 })], [120, t('opt.talkSec.m', { n: 2 })], [180, t('opt.talkSec.m', { n: 3 })], [0, t('opt.talkSec.0')]], o) +
      optsRow(attr, 'black', t('opt.black'), [[1, t('opt.on')], [0, t('opt.off')]], o) + '</div>';
  }

  /* ---------- big screen ---------- */
  let hills = {};
  const hillSVG = k => hills[k] || (hills[k] = '<svg class="fc-hill" viewBox="0 0 1600 300" preserveAspectRatio="none" aria-hidden="true">' + ART().hill(1600, 300, { seed: 8, top: 0.3, fill: k === 'night' ? '#2A3448' : '#6F8A55' }) + '</svg>');
  function tvHTML(v) {
    sprite();
    if (v.phase === 'over') return '<main class="fc-tv over ' + tod(v) + '">' + hillSVG(tod(v)) + endHTML(v, true) + '</main>';
    const st = v.stage, end = (v.receivedAt || Date.now()) + (v.ms || 0), L = living(v);
    let clock = null;
    if (v.ms != null && (!v.beat || st === 'night') && v.msTotal && st !== 'dawn' && st !== 'verdict') {
      if (st === 'deal') clock = { end, total: v.msTotal, zero: t('clock.deal'), scope: 'round' };
      else if (st === 'night') clock = { end, total: v.msTotal, zero: t('clock.night'), scope: 'round' };   // no count: a slow phone is a tell
      else if (st === 'talk') clock = { end, total: v.msTotal, zero: t('tv.clock.talk', { done: v.readyCount, of: L.length }), scope: 'round' };
      else if (st === 'vote') clock = { end, total: v.msTotal, zero: t('tv.clock.vote', { done: L.filter(p => p.done).length, of: L.length }), scope: 'round' };
    }
    return '<main class="fc-tv ' + tod(v) + ' st-' + st + '">' + hillSVG(tod(v)) + '<div class="fc-tsky">' + icon(isNight(v) ? 'moon' : 'sun') + '</div>' +
      '<div class="fc-thead">' + top(v, true) + '</div>' +
      '<div class="fc-tbody' + ((v.nights || []).some(x => !(st === 'dawn' && x.n === v.round)) ? '' : ' norec') + '"><div class="fc-tleft"><div class="fc-tst"><b data-fit>' + status(v) + '</b></div><p class="fc-tsay" data-key="tsay-' + v.stage + v.round + '">' + sayHTML(v, true) + '</p>' + meadowHTML(v, true) + '</div>' +
      ((v.nights || []).some(x => !(st === 'dawn' && x.n === v.round)) ? '<aside class="fc-tlog"><h4>' + t('rec.title') + '</h4>' + tvRecord(v) + '</aside>' : '') + '</div>' + K().tvClock(clock) + '</main>';
  }
  // the TV's record: every day with its votes, every night (newest first, what fits)
  function tvRecord(v) {
    const N = v.nights || [], D = v.days || [];
    let h = '';
    for (let i = v.round; i >= 1 && i > v.round - 3; i--) {
      const x = N.find(y => y.n === i), d = D.find(y => y.n === i), e0 = el0(v);
      const lateN = v.stage === 'dawn' && i === v.round ? ' class="fc-late" style="' + dl(AT.roleT - e0) + '"' : '';
      const lateD = v.stage === 'verdict' && i === v.round ? ' class="fc-late" style="' + dl(AT.roleV - e0) + '"' : '';
      if (d) h += '<li' + lateD + '><h5>' + icon('sun') + t('end.day', { n: i }) + '</h5>' + dayRows(v, d) + '</li>';
      if (x) h += '<li' + lateN + '><h5>' + icon('moon') + t('end.night', { n: i }) + '</h5><div class="fc-vrow">' + (x.taken ? av(x.taken, 'xs') + '<b>' + esc(x.taken) + '</b><small class="r-' + x.role + '">' + roleName(x.role) + '</small>' : x.saved ? av(x.saved, 'xs') + '<b>' + esc(x.saved) + '</b><small>' + t('rec.huddle') + '</small>' : '<small>' + t('end.quiet') + '</small>') + '</div></li>';
    }
    return h ? '<ol class="fc-hlist tv">' + h + '</ol>' : '<p class="fc-tnone">' + t('rec.empty') + '</p>';
  }

  /* ---------- moments: sound and juice ---------- */
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = CHOICE.quietPhones && !tv && v.tvs, loud = tv || !quiet;
    const buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const later = (ms, f) => setTimeout(f, ms);
    evs.forEach(e => {
      if (e.type === 'deal') { if (loud) A.sfx('deal', 0.6); }
      else if (e.type === 'night') { if (loud) A.sfx('gong', 0.4); if (!tv) buzz([40]); }
      else if (e.type === 'dawn') {
        const onMe = !tv && e.taken === v.me;
        if (e.taken) later(AT.name, () => { if (loud || onMe) A.sfx('attack', onMe ? 0.8 : 0.6); if (CT) CT.shake(2, onMe); if (onMe) buzz([300, 100, 300]); });
        else if (e.saved) later(AT.name, () => { if (loud || e.saved === v.me) A.sfx('saved', 0.6); });
        else if (loud) later(AT.name, () => A.sfx('turn', 0.4));
      }
      else if (e.type === 'talk') { if (loud) A.sfx('turn', 0.3); }
      else if (e.type === 'vote') { if (loud) A.sfx('blip', 0.4); }
      else if (e.type === 'voted' || e.type === 'ready') { if (tv) A.sfx('tick', 0.4); }
      else if (e.type === 'verdict') {
        const onMe = !tv && e.out === v.me;
        later(AT.votes, () => { if (loud) A.sfx('flip', 0.5); });
        later(AT.out, () => {
          if (!e.out) { if (loud) A.sfx('blocked', 0.5); return; }
          if (e.role === 'wolf') { if (loud || onMe) { A.sfx('thump', 0.7); later(150, () => A.sfx('poppers', 0.6)); } if (CT) CT.shake(2, onMe); }
          else if (e.role === 'black') { if (loud || onMe) { A.sfx('boing', 0.6); later(200, () => A.sfx('laugh', 0.5)); } }
          else { if (loud || onMe) { A.sfx('thump', 0.6); later(200, () => A.sfx('miss', 0.5)); } if (CT) CT.shake(1, onMe); }
          if (onMe) buzz([200, 80, 200]);
        });
      }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        later(400, () => {
          if (e.side === 'wolves') { if (loud || won) { A.sfx('attack', 0.6); later(500, () => A.sfx('croak', 0.4)); } }
          else if (e.side === 'flock') { if (loud || won) A.sfx('win', 0.7); if (won && CT && CT.confetti) CT.confetti(60); }
          if (won) buzz([100, 50, 100, 50, 300]);
        });
      }
    });
  }

  /* ---------- taps ---------- */
  function shake(el) { if (!el) return; el.classList.remove('fc-no'); void el.offsetWidth; el.classList.add('fc-no'); }
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'fc-guide') { fc.guide = !fc.guide; ctx.render(); return; }
    if (a === 'fc-endgame') { if (!fc.endAsk) { fc.endAsk = 1; ctx.render(); setTimeout(() => { fc.endAsk = 0; ctx.render(); }, 4000); } else { fc.guide = false; ctx.send({ type: 'endgame' }); } return; }
    if (a === 'fc-rec') { fc.recOpen = !fc.recOpen; ctx.render(); return; }
    if (a === 'fc-peek') { if (!holding) { fc.peek = !fc.peek; clearTimeout(fc.peekT); if (fc.peek) fc.peekT = setTimeout(() => { fc.peek = false; fc.ctx && fc.ctx.render(); }, 4000); ctx.render(); } return; }
    if (!v || v.phase !== 'play' || v.beat) return;
    if (a === 'fc-seen') { fc.peek = false; K().sfx('flip', 0.4); ctx.send({ type: 'seen' }); return; }
    if (a === 'fc-pick') {
      if (!picking(v)) return;
      const n = el.dataset.n;
      // a wolf can't choose a packmate: a shake, no words (every refused tap looks the same)
      if (v.stage === 'night' && v.role === 'wolf' && (meOf(v) || {}).alive && (v.mates || []).indexOf(n) >= 0) return;   // silent, exactly like tapping your own face
      selOf(v); fc.sel = fc.sel === n ? null : n; K().sfx('chip', 0.35); ctx.render(); return;
    }
    if (a === 'fc-choose' && v.stage === 'night' && v.myPick == null) { send('night', ctx); return; }
    if (a === 'fc-vote' && v.stage === 'vote' && v.myVote === undefined) { send('vote', ctx); return; }
    if (a === 'fc-ready' && v.stage === 'talk' && !v.myReady) { K().sfx('knock', 0.5); if (ctx.buzz) ctx.buzz(20); ctx.send({ type: 'ready' }); }
  }
  // hold the card to see it (let go and it closes)
  let holding = false;
  if (typeof document !== 'undefined') {
    const down = e => { const el = e.target.closest && e.target.closest('.fc-mine, .fc-open:not(.fc-hall)'); if (!el) return; holding = true; fc.peek = true; fc.ctx && fc.ctx.render(); };
    const up = () => { if (!holding) return; setTimeout(() => { holding = false; }, 50); fc.peek = false; fc.ctx && fc.ctx.render(); };
    document.addEventListener('touchstart', down, { passive: true }); document.addEventListener('touchend', up); document.addEventListener('touchcancel', up);
  }

  window.FleecedUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules, CHOICE,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first) => { const L0 = fc.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); fc.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording (REC=fleecedphone): "you" play through the real buttons
    recGap: 1700,
    recGapFor: (S, m) => (m.type === 'seen' ? 3600 : m.type === 'choose' || m.type === 'vote' ? 2200 : 1700),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.fc ' + s), tap = s => { const e = q(s); if (e) e.click(); return !!e; };
      const face = n => '[data-act=fc-pick][data-n="' + (window.CSS && CSS.escape ? CSS.escape(n) : n) + '"]';
      if (m.type === 'seen') { tap('[data-act=fc-peek]'); setTimeout(() => tap('[data-act=fc-peek]'), 1800); setTimeout(() => tap('[data-act=fc-seen]'), 2400); return true; }
      if (m.type === 'choose') { tap(face(m.target)); setTimeout(() => tap('[data-act=fc-choose]'), 900); return true; }
      if (m.type === 'vote') { tap(face(m.target)); setTimeout(() => tap('[data-act=fc-vote]'), 900); return true; }
      if (m.type === 'ready') return tap('[data-act=fc-ready]');
      return false;
    }
  };
})();
