/* Sure Thing: the phone and the big screen. A Saturday-night TV quiz from 1968: the big screen is the studio monitor, the
   phones are the contestants' desks, the room is the studio audience. Cut-paper, four inks (teal, tangerine, cream,
   chocolate) and avocado for tile C; no glow. Every string comes from strings.js through t() (NAM-NGU D13).
   Phone (D11 skeleton, one screen at 390×650 with 12 players):
     status line  "Q 7/20 · 🎨 Art & Books" (+ "Final ×2"), the Rules pill
     the table    the contestants' faces (⭐ when they bet, ✓ when locked in), the question card, the four lettered tiles
                  (empty frames while you read, filled in place when the answers open; tap one, once)
     my zone      my Sure Thing stars, my streak, my score and place
     button row   [💬][⭐ Sure thing toggle while reading | the wait slot], the D12 clock chip on whatever zero acts on
   Reveal (one timed stage, REVEAL in the engine): the right tile lights at rightAt and each face drops onto the tile it
   picked; the points land at pointsAt; the standings swing at boardAt. Board: the standings slide into the new order.
   Big screen: the question card, the 2×2 answers, the contestants at their desks along the bottom (they slide when the
   standings swing), the host's line on a banner, the clock plate at the bottom centre.
   The shell routes data-act="qz-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const G = () => window.SureThing;
  const t = I18N.scope('surething');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const LET = ['A', 'B', 'C', 'D'];
  const qz = { guide: false, seen: 0, tPh: 0, tTv: 0, open: {}, pick: {}, arm: {}, rerender: null };
  const REV = () => (G() && G().REVEAL) || { rightAt: 900, pointsAt: 2300, boardAt: 3900, end: 7000 };
  const BOARD_AT = [900, 2000]; // the board: the round's gains pop, then the rows slide

  /* ---------- small helpers ---------- */
  let NF = null;
  const num = n => { let x; try { NF = NF || new Intl.NumberFormat(I18N.lang); x = NF.format(n); } catch (e) { x = String(n); } return x.replace(/^-/, '−'); }; // a real minus sign
  const ptsTxt = n => (n > 0 ? t('res.plus', { n: num(n) }) : n < 0 ? t('res.minus', { n: num(-n) }) : t('res.zero'));
  const secTxt = ms => { try { return new Intl.NumberFormat(I18N.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(ms / 1000); } catch (e) { return (ms / 1000).toFixed(1); } };
  let ORD = null;
  const ord = n => { let f = 'other'; try { ORD = ORD || new Intl.PluralRules(I18N.lang, { type: 'ordinal' }); f = ORD.select(n); } catch (e) { /* old browser */ } return I18N.t('ord.' + f, { n }); };
  const since = v => Date.now() - ((v.receivedAt || Date.now()) - (v.stageAgo || 0)); // ms since this stage began on the server
  const meOf = v => v.players.find(p => p.name === v.me);
  const qkey = v => v.game + ':' + v.i;
  const live = v => v.players.filter(p => !p.gone);
  const tokTotal = v => Math.floor((v.n || 20) / (v.perRound || 5));
  const quip = (key, seed) => { const l = String(t(key)).split('|'); return l[Math.abs(seed) % l.length]; };
  const seedOf = v => (v.game || 1) * 31 + (v.i + 2) * 7;
  // places by a score (ties share), name → place
  function places(ps, sc) {
    const l = ps.slice().sort((a, b) => sc(b) - sc(a) || a.seat - b.seat), r = {};
    let place = 0, last = null; l.forEach((p, i) => { if (sc(p) !== last) { place = i + 1; last = sc(p); } r[p.name] = place; });
    return r;
  }
  // slots (0…n-1) by a score, ties broken by seat: who sits where in a sliding list
  function slots(ps, sc) { const l = ps.slice().sort((a, b) => sc(b) - sc(a) || a.seat - b.seat), r = {}; l.forEach((p, i) => { r[p.name] = i; }); return r; }

  // the reveal and the board are timed: which part of it are we in (re-renders at each mark, so morph only patches)
  function subOf(v) {
    const e = since(v);
    if (v.stage === 'reveal') { const R = REV(); return e < R.rightAt ? 0 : e < R.pointsAt ? 1 : e < R.boardAt ? 2 : 3; }
    if (v.stage === 'board') return e < BOARD_AT[0] ? 0 : e < BOARD_AT[1] ? 1 : 2;
    return 0;
  }
  function armTimer(v, slot, fn) {
    clearTimeout(qz[slot]);
    if (!fn || v.phase !== 'play') return;
    const R = REV(), marks = v.stage === 'reveal' ? [R.rightAt, R.pointsAt, R.boardAt] : v.stage === 'board' ? BOARD_AT : [];
    const e = since(v), m = marks.find(x => x > e);
    if (m != null) qz[slot] = setTimeout(fn, m - e + 30);
  }

  // avatars; when two players share an initial, both show two letters (the first where their names differ)
  let AVK = '', AV2 = {};
  function avNames(v) {
    const names = (v.players || []).map(p => p.name), key = names.join('|');
    if (key === AVK) return; AVK = key; AV2 = {};
    const up = n => Array.from(String(n)).map(c => c.toUpperCase()), groups = {};
    names.forEach(n => { const f = up(n)[0]; (groups[f] = groups[f] || []).push(n); });
    Object.values(groups).filter(g => g.length > 1).forEach(g => g.forEach(n => {
      const me = up(n); let i = 1;
      while (i < me.length && g.every(o => o === n || up(o)[i] === me[i])) i++;
      AV2[n] = me[0] + (Array.from(String(n))[i] || '').toLowerCase();
    }));
  }
  function av(n, cls) {
    const h = K().av(n, 'qz-av ' + (cls || '')), two = AV2[n];
    return two ? h.replace(/>[^<>]*<\/span>$/, '><small>' + esc(two) + '</small></span>') : h;
  }

  /* ---------- the art, drawn in code ---------- */
  // the Sure Thing token: a cream star chip cut with scissors (slightly uneven points)
  const STAR = '<svg class="qz-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6l2.95 6.55 7.15.62-5.42 4.78 1.62 7.05L12.1 16.9l-6.2 3.73 1.6-7.07L2.05 8.8l7.1-.66z"/></svg>';
  // a small cut-paper crown for the leader
  const CROWN = '<svg class="qz-crown" viewBox="0 0 28 20" aria-hidden="true"><path d="M2 17.5 L3.2 5.2 L9 10.8 L14.2 2.2 L19.2 10.6 L25.2 4.8 L26 17.6 Z"/></svg>';
  // the 1960s cabinet set (the cover's subject), for the show card
  const TVSET = '<svg class="qz-set" viewBox="660 110 580 680" aria-hidden="true">' +
    '<g fill="none" stroke="#2A1C14" stroke-linecap="round"><path d="M748,612 L712,772 M1078,606 L1112,762 M1172,572 L1206,712" stroke-width="14"/><path d="M928,312 L846,150 M934,312 L1018,132" stroke-width="8"/></g>' +
    '<circle cx="846" cy="150" r="12" fill="#F3E9D2"/><circle cx="1018" cy="132" r="12" fill="#F3E9D2"/><path d="M890,318 Q931,282 972,320 Z" fill="#2A1C14"/>' +
    '<path d="M1108,322 L1186,349 Q1196,352 1196,362 L1196,566 Q1196,576 1186,579 L1108,604 Z" fill="#4A3325"/>' +
    '<path d="M718,300 L1094,316 Q1112,317 1112,334 L1112,590 Q1112,606 1095,607 L718,624 Q700,625 700,607 L700,318 Q700,300 718,300 Z" fill="#2A1C14"/>' +
    '<rect x="726" y="330" width="270" height="262" rx="54" fill="#F3E9D2"/><rect x="740" y="344" width="242" height="234" rx="44" fill="#EE8A2A"/>' +
    '<path d="M861,382 L881,438 L941,441 L894,477 L911,535 L861,501 L811,535 L828,477 L781,441 L841,438 Z" fill="#F3E9D2"/>' +
    '<g stroke="#F3E9D2" stroke-width="6" stroke-linecap="round"><path d="M1024,362 L1084,363 M1024,379 L1084,380 M1024,396 L1084,397 M1024,413 L1084,414 M1024,430 L1084,431"/></g>' +
    '<circle cx="1054" cy="498" r="23" fill="#EE8A2A"/><circle cx="1054" cy="556" r="16" fill="#F3E9D2"/></svg>';

  /* ---------- content: the question and its options (per language, English fallback) ---------- */
  const TR = {};
  function trOf(v) {
    const L = I18N.lang, B = window.SureThingQ && window.SureThingQ[L];
    if (L === 'en' || !B || !B.Q) return null;
    if (!TR[L]) { TR[L] = {}; B.Q.forEach(r => { TR[L][r[0]] = r; }); }
    return TR[L][v.q.id] || null;
  }
  const qText = v => { const r = trOf(v); return r ? r[1] : v.q.text; };
  const optText = (v, k) => { if (!v.q.opts) return ''; const r = trOf(v); return r ? r[2 + v.q.order[k]] : v.q.opts[k]; };
  const catTxt = v => v.q.icon + ' ' + esc(t('cat.' + v.q.cat));

  /* ---------- my state, with my own taps applied before the server echoes them ---------- */
  function settle(v) {
    const k = qkey(v), m = v.mine;
    if (!m) return;
    if (qz.arm[k] != null && (m.armed === qz.arm[k] || v.stage !== 'read')) delete qz.arm[k];
    if (qz.pick[k] != null && m.pick != null) delete qz.pick[k];
  }
  const armedOf = v => { const k = qkey(v); return qz.arm[k] != null ? qz.arm[k] : !!(v.mine && v.mine.armed); };
  const pickOf = v => { if (!v.mine) return null; if (v.mine.pick != null) return v.mine.pick; const p = qz.pick[qkey(v)]; return p == null ? null : p; };

  /* ---------- clocks (D12) ---------- */
  // the visible clock: while answering, the answer window only (the engine's grace is never shown)
  function clk(v, zero) {
    if (v.beat || v.ms == null) return null;
    const rcv = v.receivedAt || Date.now();
    if (v.stage === 'ask') return v.msAnswer != null && v.askMs ? { end: rcv + v.msAnswer, total: v.askMs, zero } : null;
    // read (3–6 s) and board (6.5 s) are short stages: red only in their last 1.5 s (NAM-NGU D12 urgentAt)
    return v.msTotal ? { end: rcv + v.ms, total: v.msTotal, zero, urgentAt: v.stage === 'read' || v.stage === 'board' ? 1500 : 5000 } : null;
  }
  const zeroOf = v => (v.stage === 'read' ? t('clock.open') : v.stage === 'ask' ? t('clock.lock') : v.stage === 'board' ? t('clock.round', { r: v.nextRound }) : '');

  /* ---------- the host's line (picked per question, so every screen and every re-render says the same) ---------- */
  // who: one or two names, or "Erik, Noor and 2 more" (t escapes the names)
  const whoOf = l => (l.length === 1 ? esc(l[0]) : l.length === 2 ? t('and', { a: l[0], b: l[1] }) : t('more', { a: l[0], b: l[1], n: l.length - 2 }));
  function outcome(R) {
    const names = Object.keys(R.picks), burnt = names.filter(n => R.picks[n].sure && !R.picks[n].ok), won = names.filter(n => R.picks[n].sure && R.picks[n].ok);
    if (burnt.length) return { key: 'host.burntN', who: burnt };
    if (!R.nRight) return { key: 'host.nobody' };
    if (won.length) return { key: 'host.sureN', who: won };
    if (R.nRight === names.length && names.length > 1) return { key: 'host.everyone' };
    return { key: 'host.plain' };
  }
  // the host's line as HTML (escaped here; callers put it in as is)
  function hostLine(v) {
    const st = v.stage, s = seedOf(v), Q = k => esc(quip(k, s));
    if (st === 'intro') return Q('host.intro');
    if (st === 'board') return Q('host.board');
    if (st === 'read') { if (v.q && v.q.i === 0) return Q('host.first'); if (v.players.some(p => p.armed)) return Q('host.armed'); if (v.q && v.q.final) return Q('host.final'); return ''; }
    if (st === 'ask') { if (v.q && v.q.final) return Q('host.final'); return v.players.some(p => p.sure) ? Q('host.armed') : ''; }
    if (st === 'reveal' && v.res && subOf(v) >= 1) { const o = outcome(v.res); if (!o.who) return Q(o.key); const l = String(t(o.key, { who: whoOf(o.who) })).split('|'); return l[Math.abs(s) % l.length]; }
    return '';
  }

  /* ---------- pieces shared by the phone and the big screen ---------- */
  function statusTxt(v, tv) {
    const st = v.stage;
    if (st === 'intro') return t('st.round', { r: 1, n: v.rounds });
    if (st === 'board') return t('st.board', { r: v.round });
    if (!v.q) return '';
    if (st === 'reveal') return t('st.answer', { i: v.q.i + 1, n: v.q.n });
    return tv ? t('st.qn', { i: v.q.i + 1, n: v.q.n }) : t('st.q', { i: v.q.i + 1, n: v.q.n, cat: catTxt(v) }); // the big screen's card carries the category
  }
  function qcard(v, tv) {
    const q = v.q, len = qText(v).length;
    return '<div class="qz-card' + (q.final ? ' fin' : '') + (tv ? ' tv' : '') + '" data-key="qc' + qkey(v) + (tv ? 't' : '') + '">' +
      (tv ? '<em class="qz-cat">' + catTxt(v) + '</em>' + (q.final ? '<em class="qz-finx">' + t('st.final') + '</em>' : '') : '') +
      '<p class="qz-qt' + (len > 92 ? ' l2' : len > 62 ? ' l1' : '') + '">' + esc(qText(v)) + '</p></div>';
  }
  // who picked tile k (fastest first), shown once the right answer is lit
  function dots(v, k, tv) {
    const R = v.res, l = Object.keys(R.picks).filter(n => R.picks[n].pick === k).sort((a, b) => R.picks[a].ms - R.picks[b].ms);
    if (!l.length) return '';
    return '<span class="qz-dots n' + Math.min(l.length, 12) + '">' + l.map((n, j) => '<span class="qz-dot' + (n === v.me ? ' me' : '') + (n === R.fastest ? ' fast' : '') + '" style="--j:' + j + '">' + av(n, tv ? 'md' : 'xs') +
      (n === R.fastest ? '<em class="qz-fast">⚡' + (tv ? ' ' + t('res.fast', { s: secTxt(R.picks[n].ms) }) : '') + '</em>' : '') + '</span>').join('') + '</span>';
  }
  const otCls = s => (s.length > 20 ? ' o2' : s.length > 13 ? ' o1' : '');
  function tiles(v, tv) {
    const st = v.stage, sub = subOf(v), R = v.res, mine = tv ? null : pickOf(v);
    const can = !tv && st === 'ask' && v.inGame && mine == null && !v.beat && meOf(v) && !meOf(v).gone;
    // question 1, while reading: the empty frames say what the bet does (said once, where the eye already is)
    const note = !tv && st === 'read' && v.q.i === 0 && v.mine && v.mine.tokens > 0 && !armedOf(v) ? '<p class="qz-betnote">' + esc(t('show.bet')) + '</p>' : '';
    return '<div class="qz-tiles' + (tv ? ' tv' : '') + (st === 'read' ? ' empty' : '') + '">' + [0, 1, 2, 3].map(k => {
      let cls = 'qz-tile t' + k, mark = '', extra = '';
      const lit = st === 'reveal' && sub >= 1;
      if (!lit && mine != null && st !== 'read') cls += mine === k ? ' mine' : ' dim';
      if (lit) {
        if (k === R.right) { cls += ' right'; mark = '<i class="qz-mark ok">✓</i>'; } else cls += ' off';
        if (mine === k && k !== R.right) { cls += ' wrong'; mark = '<i class="qz-mark no">✗</i>'; }
        if (mine === k && k === R.right) cls += ' mine';
        extra = dots(v, k, tv);
      }
      return '<button class="' + cls + '" data-key="tl' + qkey(v) + k + (tv ? 't' : '') + '"' + (can ? ' data-act="qz-pick" data-k="' + k + '"' : ' disabled') + '>' +
        '<b class="qz-let">' + LET[k] + '</b><span class="qz-ot' + otCls(optText(v, k)) + '">' + esc(optText(v, k)) + '</span>' + mark + extra + '</button>';
    }).join('') + note + '</div>';
  }

  /* ---------- phone ---------- */
  function top(v) {
    return '<div class="qz-top"><span class="qz-st">' + statusTxt(v) + '</span>' +
      (v.q && v.q.final && v.stage !== 'board' ? '<em class="qz-fin">' + t('st.final') + '</em>' : '') +
      '<button class="pk-guide-btn" data-act="qz-guide">' + t('rules') + '</button></div>';
  }
  // the other contestants, in seat order: ⭐ when they bet, ✓ when locked in; at the reveal only the star (won / burnt): the tiles show who was right
  function faces(v) {
    const st = v.stage, sub = subOf(v), R = v.res;
    return '<div class="qz-faces n' + v.players.length + '">' + v.players.map(p => {
      let b = '', cls = 'qz-f';
      const star = (st === 'read' && p.armed) || ((st === 'ask' || st === 'reveal') && p.sure);
      // the star first: a ✓ arriving later must not replace it (morph matches by index)
      if (star) b += '<i class="qz-b qzs' + (st === 'reveal' && sub >= 1 && R && R.picks[p.name] ? (R.picks[p.name].ok ? ' won' : ' burnt') : '') + '">' + STAR + '</i>';
      if (st === 'ask' && (p.done || v.beat)) { b += '<i class="qz-b ok">✓</i>'; cls += ' in'; }
      if (p.name === v.me) cls += ' me';
      if (p.gone) cls += ' gone';
      return '<span class="' + cls + '" title="' + esc(p.name) + '">' + av(p.name, 'sm') + b + '</span>';
    }).join('') + '</div>';
  }
  function meZone(v) {
    const me = meOf(v), m = v.mine;
    if (!me || !m) return '<div class="qz-me"></div>';
    const st = v.stage, sub = subOf(v), tot = tokTotal(v), armed = st === 'read' && armedOf(v);
    const shown = st === 'reveal' && sub < 2 ? me.before : me.score;
    const scOf = p => (st === 'reveal' && sub < 2 ? p.before : p.score), pl = places(v.players, scOf)[me.name];
    const level = v.players.every(p => scOf(p) === scOf(v.players[0])); // everyone level: a place would mean nothing
    // the stars: left = still to spend; the one in play is lifted (armed while reading, live while the answer is out)
    const live = (st === 'ask' || (st === 'reveal' && sub < 2)) && m.sure, done = st === 'reveal' && sub >= 2 && m.sure && m.res;
    let stars = '';
    for (let i = 0; i < tot; i++) {
      let c = i < m.tokens ? 'on' : 'off';
      if (armed && i === m.tokens - 1) c = 'arm';
      if ((live || done) && i === m.tokens) c = live ? 'arm' : m.res.ok ? 'won' : 'burnt';
      stars += '<i class="qz-tok ' + c + '">' + STAR + '</i>';
    }
    const streak = st === 'reveal' && sub < 2 ? 0 : m.streak;
    return '<div class="qz-me"><span class="qz-toks" title="' + esc(m.tokens ? t('me.tokens', { n: m.tokens }) : t('me.noTokens')) + '">' + stars + '</span>' +
      (streak >= 2 ? '<span class="qz-streak" title="' + esc(t('me.streak', { n: streak })) + '">🔥' + streak + '</span>' : '') +
      ((live || armed) ? '<em class="qz-x2">' + t(v.q && v.q.final ? 'me.armedF' : 'me.armed') + '</em>' : '') +
      '<span class="qz-score" data-key="sc' + v.game + '"><b>' + num(shown) + '</b>' + (level ? '' : '<small>' + ord(pl) + '</small>') + '</span></div>';
  }
  function showCard(v, tv) {
    return '<div class="qz-show' + (tv ? ' tv' : '') + '" data-key="show' + v.game + '">' + TVSET +
      '<div class="qz-showt"><h2>' + t('show.title') + '</h2><p>' + t('show.sub') + '</p><q>' + hostLine(v) + '</q><em class="qz-bet">' + esc(t('show.bet')) + '</em></div></div>';
  }
  function board(v, tv) {
    const ps = v.players, n = ps.length;
    const fresh = ps.every(p => p.rb === ps[0].rb); // everyone level before (round 1): open straight on the standings (no "1 · 0" rows, no slide)
    const sub = fresh ? 2 : subOf(v);
    const so = slots(ps, p => p.rb), sn = slots(ps, p => p.score), po = places(ps, p => p.rb), pn = places(ps, p => p.score);
    const cols = tv && n > 6 ? 2 : 1, per = Math.ceil(n / cols);
    return '<div class="qz-board' + (tv ? ' tv' : '') + (n <= 6 ? ' roomy' : '') + '" style="--n:' + per + ';--c:' + cols + '"><h3><q>' + hostLine(v) + '</q>' + '</h3><ol>' + ps.map(p => {
      const s = sub < 2 ? so[p.name] : sn[p.name], place = sub < 2 ? po[p.name] : pn[p.name], gain = p.score - p.rb, move = fresh ? 0 : po[p.name] - pn[p.name];
      return '<li class="' + (p.name === v.me ? 'me' : '') + (p.gone ? ' gone' : '') + (sub >= 2 && pn[p.name] === 1 && p.score > 0 ? ' lead' : '') + '" style="--y:' + (s % per) + ';--x:' + Math.floor(s / per) + '">' +
        '<span class="qz-bpos">' + place + '</span>' + av(p.name, tv ? 'md' : 'sm') + '<b class="qz-bname">' + esc(p.name) + '</b>' +
        (sub >= 2 && pn[p.name] === 1 && p.score > 0 ? CROWN : '') +
        (sub >= 2 && move ? '<i class="qz-bmove ' + (move > 0 ? 'up' : 'dn') + '">' + (move > 0 ? t('res.up', { n: move }) : t('res.down', { n: -move })) + '</i>' : '') +
        (sub >= 1 && gain && !fresh ? '<i class="qz-bgain' + (gain < 0 ? ' neg' : '') + '">' + ptsTxt(gain) + '</i>' : '') +
        '<em class="qz-btot">' + num(sub >= 1 ? p.score : p.rb) + '</em></li>';
    }).join('') + '</ol></div>';
  }

  function phone(v, ctx) {
    avNames(v); settle(v);
    if (v.phase === 'over') return '<section class="pk-ph qz over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn qz-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>';
    armTimer(v, 'tPh', ctx.render);
    const st = v.stage;
    if (st === 'ask' && !qz.open[qkey(v)]) qz.open[qkey(v)] = performance.now(); // the phone's own clock for msg.ms: from the moment it drew the options
    let body = '';
    if (st === 'intro') body = showCard(v, false);
    else if (st === 'board') body = board(v, false);
    else if (v.q) body = faces(v) + qcard(v, false) + tiles(v, false);
    return '<section class="pk-ph qz st-' + st + (v.q && v.q.final ? ' final' : '') + '">' + top(v) + '<div class="qz-body">' + body + '</div>' +
      (st === 'board' ? '' : meZone(v)) + '<div class="pk-act">' + actions(v) + '</div></section>';
  }
  function actions(v) {
    const A = K(), me = meOf(v), st = v.stage, m = v.mine;
    const wait = (txt, c, cls) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn('<div class="pk-wait-row qz-wait' + (cls ? ' ' + cls : '') + '"><span>' + txt + '</span></div>', c) + '</div></div>';
    if (!me || me.gone || !m) return wait(t('w.watch'), st === 'intro' || st === 'reveal' ? null : clk(v, zeroOf(v)));
    if (st === 'intro') return wait(t('w.intro'));
    if (st === 'read') {
      if (m.tokens > 0) {
        const on = armedOf(v), c = clk(v, t('clock.open'));
        return '<div class="pk-turn"><div class="pk-btns cols1"><button class="btn qz-sure timed' + (on ? ' on' : '') + '" data-act="qz-sure" aria-pressed="' + on + '">' +
          (c ? A.clock(c) : '') + STAR + '<span>' + t('btn.sure') + '</span>' + (on ? '<i class="qz-tick">✓</i>' : '') + '</button></div></div>';
      }
      return wait(t('w.read'), clk(v, t('clock.open')));
    }
    if (st === 'ask') {
      if (v.beat) return wait(t('w.allIn'), null, 'ok applause'); // the studio's applause sign
      const c = clk(v, t('clock.lock'));
      // my answer is still open: the chip widens in the last 5 s to say what zero does ("Answers lock · 3s"); clockIn keeps wait-slot chips narrow, so it goes in by hand
      if (pickOf(v) == null) return '<div class="pk-turn"><div class="pk-btns cols1"><div class="pk-wait-row qz-wait' + (c ? ' timed' : '') + '">' + (c ? A.clock(Object.assign({ wait: true, pending: true }, c)) : '') + '<span>' + t('w.pick') + '</span></div></div></div>';
      return wait(t('w.locked', { done: Math.max(v.nIn, 1), of: live(v).length }), c, 'ok');
    }
    if (st === 'reveal') {
      const sub = subOf(v);
      if (sub === 0) return wait(t('w.reveal'));
      if (sub === 1) return wait(hostLine(v), null, 'host');
      const x = m.res, pl = places(v.players, p => p.score)[me.name], rb = v.res && v.res.rankBefore, level = !rb || Object.keys(rb).every(n => rb[n] === 1);
      const mv = level ? 0 : rb[me.name] - v.res.rankAfter[me.name]; // from a level start (everyone 0) a place change means nothing
      const place = '<b>' + ord(pl) + '</b>' + (mv ? ' <i class="qz-mv ' + (mv > 0 ? 'up' : 'dn') + '">' + (mv > 0 ? t('res.up', { n: mv }) : t('res.down', { n: -mv })) + '</i>' : '');
      const still = v.players.every(p => p.score === v.players[0].score), L = still ? 'L' : ''; // everyone still level: the line without a place
      if (!x) return wait(still ? '' : place);
      if (x.ok) return wait(t('res.right' + L, { pts: num(x.pts), place }), null, 'good');
      if (x.sure) return wait(t('res.burnt' + L, { pts: ptsTxt(x.pts), place }), null, 'bad');
      return wait(t((x.pick == null ? 'res.none' : 'res.wrong') + L, { place }));
    }
    if (st === 'board') return wait(t('w.next'), clk(v, zeroOf(v)));
    return '';
  }

  /* ---------- the end ---------- */
  function story(v) {
    const st = v.stats || {}, ps = v.players, n = (v.hist || []).length || 1, H = [];
    const best = (score, ok) => { let b = null, l = []; ps.forEach(p => { const x = score(p.name, st[p.name] || {}); if (x == null || (ok && !ok(x))) return; if (b === null || x > b) { b = x; l = [p.name]; } else if (x === b) l.push(p.name); }); return b === null || l.length > 2 ? null : { l, b }; };
    const names = l => (l.length > 1 ? t('and', { a: l[0], b: l[1] }) : esc(l[0]));
    const right = best((nm, s) => s.right || 0, x => x > 0);
    if (right) H.push([t('hl.right'), names(right.l), t('hl.rightV', { n: right.b, of: n })]);
    const minRight = Math.max(2, Math.ceil(n / 4)), fast = best((nm, s) => ((s.right || 0) >= minRight ? -(s.msRight || 0) / s.right : null));
    if (fast) H.push([t('hl.fast'), names(fast.l), t('hl.fastV', { s: secTxt(-fast.b) })]);
    const streak = best((nm, s) => s.bestStreak || 0, x => x >= 3);
    if (streak) H.push([t('hl.streak'), names(streak.l), t('hl.streakV', { n: streak.b })]);
    let sure = null, burnt = {};
    (v.hist || []).forEach(h => Object.keys(h.picks).forEach(nm => { const x = h.picks[nm]; if (!x.sure) return; if (x.ok && (!sure || x.pts > sure.pts)) sure = { name: nm, pts: x.pts }; if (!x.ok) burnt[nm] = (burnt[nm] || 0) + x.pts; }));
    if (sure) H.push([t('hl.sure'), esc(sure.name), ptsTxt(sure.pts)]);
    const bn = Object.keys(burnt).sort((a, b) => burnt[a] - burnt[b])[0];
    if (bn) H.push([t('hl.burnt'), esc(bn), ptsTxt(burnt[bn]), 'bad']);
    return H;
  }
  // the moment that decided it (D4c): when the winner took first place for good, and how
  function decider(v) {
    const H = v.hist || [], W = v.winners || [];
    if (W.length !== 1 || H.length < 2) return '';
    const w = W[0], run = {}; v.players.forEach(p => { run[p.name] = 0; });
    let from = 0; // the first question after which the winner led alone, every time from then on
    H.forEach((h, i) => { Object.keys(h.picks).forEach(n => { run[n] = (run[n] || 0) + h.picks[n].pts; });
      const sole = Object.keys(run).every(n => n === w || run[n] < run[w]); if (!sole) from = i + 1; });
    if (from >= H.length) return '';
    const h = H[from], x = h.picks[w] || {};
    if (from === 0) return t('d.wire', { name: w });
    if (h.final) return t(x.sure && x.ok ? 'd.sureFinal' : 'd.final', { name: w });
    return t(x.sure && x.ok ? 'd.sure' : 'd.lead', { name: w, i: h.i + 1 });
  }
  // the score after every question, one line per player (the winners and you on top, the rest quiet)
  function chart(v, tv) {
    const H = v.hist || [], ps = v.players, W = 300, Ht = 100, P = 6;
    if (H.length < 2) return '';
    const run = {}; ps.forEach(p => { run[p.name] = [0]; });
    H.forEach(h => ps.forEach(p => { const x = h.picks[p.name]; run[p.name].push(run[p.name][run[p.name].length - 1] + (x ? x.pts : 0)); }));
    let lo = 0, hi = 1; ps.forEach(p => run[p.name].forEach(y => { lo = Math.min(lo, y); hi = Math.max(hi, y); }));
    const X = i => P + (W - 2 * P) * i / H.length, Y = y => Ht - P - (Ht - 2 * P) * (y - lo) / (hi - lo);
    const W1 = v.winners || [], order = ps.slice().sort((a, b) => (W1.indexOf(a.name) >= 0 || a.name === v.me ? 1 : 0) - (W1.indexOf(b.name) >= 0 || b.name === v.me ? 1 : 0));
    const lines = order.map(p => { const hot = W1.indexOf(p.name) >= 0 || p.name === v.me;
      return '<polyline class="' + (hot ? 'hot' : '') + '" stroke="' + K().colorOf(p.name) + '" points="' + run[p.name].map((y, i) => X(i).toFixed(1) + ',' + Y(y).toFixed(1)).join(' ') + '"/>'; }).join('');
    const rounds = []; for (let i = 5; i < H.length; i += 5) rounds.push('<line class="rd" x1="' + X(i) + '" x2="' + X(i) + '" y1="' + P + '" y2="' + (Ht - P) + '"/>');
    return '<div class="qz-chart' + (tv ? ' tv' : '') + '"><h4>' + t('end.chart') + '</h4><svg viewBox="0 0 ' + W + ' ' + Ht + '" preserveAspectRatio="none">' + rounds.join('') +
      '<line class="zero" x1="' + P + '" x2="' + (W - P) + '" y1="' + Y(0) + '" y2="' + Y(0) + '"/>' + lines + '</svg></div>';
  }
  function endHTML(v, tv) {
    const ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.score - a.score), W = v.winners || [], n = ranked.length;
    const title = !W.length ? t('end.none') : W.length > 1 ? t('end.tie', { names: W.length === 2 ? t('and', { a: W[0], b: W[1] }) : t('list', { a: W.slice(0, -1).map(esc).join(t('comma')), b: W[W.length - 1] }) }) : W[0] === v.me && !tv ? t('end.you') : t('end.win', { name: W[0] });
    const sub = v.why === 'host' ? t('end.host') : v.why === 'empty' ? t('end.empty') : decider(v);
    const rows = '<ol class="qz-rank' + (n > 6 ? ' two' : n <= 4 ? ' few' : '') + '" style="--rows:' + (n > 6 ? Math.ceil(n / 2) : n) + '">' + ranked.map((p, i) => '<li class="' + (p.place === 1 ? 'first' : '') + (p.name === v.me ? ' me' : '') + '" style="--i:' + (n - 1 - i) + '">' +
      '<span class="qz-rpos">' + (['🥇', '🥈', '🥉'][p.place - 1] || p.place) + '</span>' + av(p.name, tv ? 'md' : 'sm') + '<b>' + esc(p.name) + '</b><em>' + num(p.score) + '</em></li>').join('') + '</ol>';
    const hl = story(v), hlH = hl.length ? '<ul class="qz-hl">' + hl.map(h => '<li class="' + (h[3] || '') + '"><span>' + h[0] + '</span><p><b>' + h[1] + '</b><small>' + h[2] + '</small></p></li>').join('') + '</ul>' : '';
    const head = '<div class="qz-endhead"><span class="qz-trophy">' + STAR + '</span><div><h2>' + title + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div></div>';
    const k = 'qzend' + v.game + (tv ? 't' : '');
    if (tv) return '<div class="qz-end tv" data-key="' + k + '"><div class="qz-endl">' + head + rows + '</div><div class="qz-endr">' + chart(v, true) + hlH + '</div></div>';
    return '<div class="qz-end" data-key="' + k + '">' + head + rows + chart(v, false) + hlH + '</div>';
  }

  /* ---------- rules and the waiting room ---------- */
  function rules() {
    return '<div class="pk-rules qz-rules"><img class="rules-cover" src="art/surething/cover.webp?v=1" alt="" onerror="this.remove()">' +
      ['r.lead', 'r.read', 'r.speed', 'r.streak', 'r.sure', 'r.final', 'r.win'].map(k => '<p>' + t(k) + '</p>').join('') + '</div>';
  }
  function phoneModal() {
    if (!qz.guide) return '';
    return '<div class="modal-bg" data-act="qz-guide"><div class="modal qz-modal"><div class="qz-mscroll"><h3>📺 ' + t('name') + '</h3>' + rules() + '</div><button class="btn ghost qz-close" data-act="qz-guide">' + I18N.t('close') + '</button></div></div>';
  }
  function optsRow(attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  function lobbyOptsHTML(v, attr) {
    const D = (G() && G().DEFAULTS) || { questions: 20, askSec: 15 }, o = Object.assign({}, D, v.qzOpts || {}), n = (v.claims || []).length;
    const line = n >= 2 && n <= 12 ? t('lob.line', { n: o.questions, m: Math.round(o.questions * 0.4), k: Math.floor(o.questions / 5) }) : t('lob.needs');
    return '<div class="pk-opts"><p class="qz-lobline">' + line + '</p>' +
      optsRow(attr, 'questions', t('opt.q'), [10, 15, 20, 25, 30].map(x => [x, String(x)]), o) +
      optsRow(attr, 'askSec', t('opt.t'), [10, 15, 20].map(x => [x, t('opt.secs', { n: x })]), o) + '</div>';
  }

  /* ---------- big screen ---------- */
  function desks(v) {
    const ps = v.players, n = ps.length, st = v.stage, sub = subOf(v), R = v.res;
    const rows = n > 8 ? 2 : 1, cols = Math.ceil(n / rows);
    const sc = p => (st === 'reveal' && sub < 3 ? p.before : p.score), sl = slots(ps, sc), pl = places(ps, sc);
    return '<div class="qz-desks r' + rows + '" style="--cols:' + cols + '">' + ps.map(p => {
      const s = sl[p.name], x = R && R.picks[p.name], showPts = st === 'reveal' && sub >= 2 && x;
      const star = (st === 'read' && p.armed) || ((st === 'ask' || st === 'reveal') && p.sure);
      const lead = pl[p.name] === 1 && sc(p) > 0 && st !== 'intro';
      let cls = 'qz-desk' + (p.gone ? ' gone' : '') + (st === 'ask' && (p.done || v.beat) ? ' in' : '') + (st === 'reveal' && sub >= 1 && x ? (x.ok ? ' good' : ' bad') : '') +
        (showPts && x.sure ? (x.ok ? ' win' : ' burn') : '') + (rows > 1 && Math.floor(s / cols) === 1 ? ' r1y' : ''); // r1y: the second row (its slam stays on its own desk)
      return '<div class="' + cls + '" style="--x:' + (s % cols) + ';--y:' + Math.floor(s / cols) + '">' +
        '<span class="qz-dav">' + av(p.name, 'lg') + (lead ? CROWN : '') +
        (star ? '<i class="qz-b qzs' + (st === 'reveal' && sub >= 1 && x ? (x.ok ? ' won' : ' burnt') : '') + '">' + STAR + '</i>' : '') +
        (st === 'ask' && (p.done || v.beat) ? '<i class="qz-b ok">✓</i>' : '') + '</span>' +
        '<b class="qz-dname">' + esc(p.name) + '</b><em class="qz-dsc">' + num(sc(p)) + (p.streak >= 3 && !(st === 'reveal' && sub < 2) ? ' <i>🔥' + p.streak + '</i>' : '') + '</em>' +
        (showPts && x.pts ? '<i class="qz-dpts' + (x.pts < 0 ? ' neg' : '') + '">' + ptsTxt(x.pts) + '</i>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function tvHTML(v) {
    avNames(v);
    if (v.phase === 'over') return '<main class="qz-tv over"><div class="qz-tbg"></div>' + endHTML(v, true) + '</main>';
    armTimer(v, 'tTv', qz.rerender);
    const st = v.stage, A = K(), lv = live(v);
    const z = zeroOf(v), c = st === 'intro' || st === 'reveal' ? null : clk(v, z);
    const clock = st === 'ask' && v.beat ? '<div class="tv-clock"><div class="qz-applause">' + t('w.allIn') + '</div></div>' // the studio's applause sign, as on the phones
      : A.tvClock(c ? Object.assign(c, st === 'ask' ? { scope: 'all', done: v.nIn, of: lv.length } : { scope: 'round' }) : null);
    let mid = '';
    if (st === 'intro') mid = showCard(v, true);
    else if (st === 'board') mid = board(v, true);
    else if (v.q) { const h = hostLine(v); mid = qcard(v, true) + '<div class="qz-host' + (h ? '' : ' none') + '"><span>' + (h ? '🎙️ ' + h : '&nbsp;') + '</span></div>' + tiles(v, true); }
    return '<main class="qz-tv st-' + st + (v.q && v.q.final ? ' final' : '') + '"><div class="qz-tbg"></div>' +
      '<div class="qz-thead"><span class="qz-st">' + statusTxt(v, true) + '</span></div>' +
      '<div class="qz-tmid">' + mid + '</div>' + (st === 'board' ? '' : desks(v)) + clock + '</main>';
  }

  /* ---------- moments: sound, shakes, splashes, floats ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  function splash(kind, title, sub, tv) {
    const host = tv ? document.querySelector('.qz-tv') : document.body; if (!host) return;
    const el = document.createElement('div'); el.className = 'qz-splash ' + kind + (tv ? ' tv' : '');
    el.innerHTML = '<b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '');
    host.appendChild(el); setTimeout(() => el.remove(), 1700);
  }
  function floatFrom(fromEl, toEl, text, cls) {
    if (!fromEl || !toEl) return;
    const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect(); if (!a.width || !b.width) return;
    const f = document.createElement('div'); f.className = 'qz-float ' + (cls || ''); f.textContent = text; document.body.appendChild(f);
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
    const anim = f.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) translate(-50%,-50%) scale(.7)', opacity: 0 }, { transform: 'translate(' + x0 + 'px,' + (y0 - 30) + 'px) translate(-50%,-50%) scale(1.15)', opacity: 1, offset: 0.3 },
      { transform: 'translate(' + x1 + 'px,' + y1 + 'px) translate(-50%,-50%) scale(.8)', opacity: 0.9 }], { duration: 900, easing: 'cubic-bezier(.25,.9,.35,1)' });
    anim.onfinish = () => f.remove();
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const R = REV();
    evs.forEach(e => {
      if (e.type === 'round') { if (loud) A.sfx('gong', 0.5); }
      else if (e.type === 'read') {
        if (e.final) { if (loud) A.sfx('shout', 0.6); splash('final', t('splash.final'), t('splash.finalSub'), tv); }
        else if (loud) A.sfx('turn', 0.4);
      }
      else if (e.type === 'sure') { if (tv) A.sfx(e.on ? 'coin' : 'tick', 0.5); }
      else if (e.type === 'ask') { A.sfx('flip', tv ? 0.5 : 0.4); buzz([30]); }
      else if (e.type === 'locked') { if (tv) { A.sfx('tick', 0.35); if (e.n >= e.of) at(120, () => A.sfx('chips', 0.5)); } } // the last one in: the applause beat (a stand-in until the kit has applause)
      else if (e.type === 'reveal') {
        const mine = !tv && v.mine && v.mine.res, burnt = (e.sure || []).filter(x => !x.ok), won = (e.sure || []).filter(x => x.ok);
        at(R.rightAt, () => {
          if (tv) { A.sfx(e.nRight ? 'blip' : 'nope', 0.6); return; }
          if (!mine) return;
          if (mine.ok) A.sfx('blip', 0.7); else A.sfx('nope', 0.45);
        });
        at(R.pointsAt, () => {
          if (tv) {
            A.sfx('chips', 0.5);
            if (burnt.length) { A.sfx('thump', 0.7); if (CT) CT.shake(1, false); }
            if (won.length) A.sfx('chipsWin', 0.6);
            return;
          }
          if (!mine) return;
          const tile = document.querySelector('.pk-ph.qz .qz-tile.t' + (mine.pick == null ? e.right : mine.pick)), score = document.querySelector('.pk-ph.qz .qz-score');
          if (mine.pts) floatFrom(tile, score, ptsTxt(mine.pts), mine.pts < 0 ? 'neg' : '');
          if (mine.sure && mine.ok) { A.sfx('chipsWin', 0.8); splash('sure', t('splash.sure'), ptsTxt(mine.pts), false); buzz([60, 40, 120]); }
          else if (mine.sure) { A.sfx('thump', 0.9); A.sfx('nope', 0.6); splash('burnt', t('splash.burnt'), ptsTxt(mine.pts), false); if (CT) CT.shake(2, true); buzz([300, 100, 300]); }
          else if (mine.ok) A.sfx('coin', 0.6);
        });
        at(R.boardAt, () => {
          const rb = v.res && v.res.rankBefore, ra = v.res && v.res.rankAfter; if (!rb || !ra) return;
          const lead0 = Object.keys(rb).filter(n => rb[n] === 1), lead1 = Object.keys(ra).filter(n => ra[n] === 1);
          const changed = lead1.join() !== lead0.join() && lead1.length === 1;
          if (changed && tv) A.sfx('shout', 0.5);
          if (changed && !tv && lead1[0] === v.me) { A.sfx('win', 0.6); buzz([40, 30, 80]); }
        });
      }
      else if (e.type === 'board') { if (loud) A.sfx('chips', 0.5); at(BOARD_AT[1], () => { if (loud) A.sfx('turn', 0.4); }); }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        if (loud || won) { A.sfx('win', 0.8); A.sfx('chipsWin', 0.6); }
        if (CT && (tv || won)) CT.confetti(tv ? 110 : 80);
        if (won) buzz([100, 50, 100, 50, 300]);
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'qz-guide') { qz.guide = !qz.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play' || !v.mine) return;
    const k = qkey(v);
    if (a === 'qz-pick') {
      if (v.stage !== 'ask' || pickOf(v) != null || v.beat) return;
      const pick = +el.dataset.k, ms = Math.max(0, Math.round(performance.now() - (qz.open[k] || performance.now())));
      qz.pick[k] = pick; K().sfx('knock', 0.7);
      ctx.send({ type: 'answer', pick, ms }); ctx.render(); return;
    }
    if (a === 'qz-sure') {
      if (v.stage !== 'read' || !(v.mine.tokens > 0)) return;
      const on = !armedOf(v); qz.arm[k] = on; K().sfx(on ? 'coin' : 'tick', 0.6);
      if (on) { const s = el.querySelector('.qz-star'); if (s) { s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop'); } }
      ctx.send({ type: 'sure', on }); ctx.render();
    }
  }

  window.SureThingUI = {
    prefix: 'qz', phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { qz.rerender = rerender; armTimer(v, 'tTv', rerender); const L0 = qz.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); qz.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording: the first phone bets and taps its answers like a player (the bots answer at a human pace)
    recGap: 900,
    recGapFor: (S, m) => (m.type === 'answer' ? 500 + Math.round(Math.random() * 900) : 350),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.qz ' + s);
      if (m.type === 'sure') { const b = q('[data-act=qz-sure]'); if (!b) return false; if ((b.getAttribute('aria-pressed') === 'true') !== !!m.on) b.click(); else return false; return true; }
      if (m.type === 'answer') { const b = q('[data-act=qz-pick][data-k="' + m.pick + '"]'); if (b) { b.click(); return true; } return false; }
      return false;
    }
  };
})();
