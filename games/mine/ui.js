/* Mine!: the phone and the big screen. The Lost & Found office of a grand old railway station: round chalk claim discs on a
   saffron counter, the 57 lost things as Isotype pictograms (games/mine/symbols.js). Design: docs/games/mine.md.
   Phone (D11 zones): top strip (round dots, the moment, Rules) · the table: the counter disc top left and MY disc bottom
     right, diagonal so both are as big as the screen allows; the others sit in the two free corners (me first, by my disc) ·
     the button row ([💬] [wait slot "Tap the match on either disc" + the disc clock chip], Next round on the board).
   Big screen: the counter disc huge on the saffron field, every player's own disc as a mini on the sides; a Showdown slides the
     crown holder's disc in beside it. The clock plate bottom centre (D12).
   Taps: a pointerdown on a symbol goes straight to the server (no render first); the phone sends its own ms since the disc
   became visible to it (docs/games/mine.md, Fairness) and answers locally at once (the match is computable here).
   Every string comes from strings.js through t() (D13). The shell routes data-act="mn-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const T = () => window.Mine;
  const ART = () => window.MineArt;
  const t = I18N.scope('mine');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  /* The UI choices for the doc's open questions (docs/games/mine.md, "UI choices"), kept here so Nam can flip them. */
  const CHOICE = {
    veil: true,      // the head start shows as a chalk veil over my counter disc, lifting after my.head ms
    headTag: true,   // and "+0.4 s" on the seat of everyone who carries one
    tickGot: true,   // seats tick ✓ the moment someone taps right (the settle window: tension), not only at the beat
    photoMs: 150     // the "Photo finish!" sticker when the runner-up was this close (ms)
  };
  const FLY_AT = 420;   // the win beat: the match glows, then the counter disc flies to the winner
  const SEAT_W = 100;    // the phone's seat column beside a disc (a compact pill is 92 px)
  const SKIP_OFF = 1450; // a skip: everyone's match shows on the counter disc this long before it slides off (the beat is 2 s)
  const mn = { guide: false, seen: 0, ctx: null, v: null, cache: {}, cacheGame: null, vis: { key: '', at: 0 }, local: { c: null, ok: false, frz: 0 }, prevMine: null, frzT: 0 };

  /* ---------- small helpers ---------- */
  const meOf = v => v.players.find(p => p.name === v.me);
  const since = (v, ago) => (ago || 0) + (Date.now() - (v.receivedAt || Date.now()));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const who = (v, n, tv) => (n === v.me && !tv ? t('you') : esc(n));
  const whoObj = (v, n, tv) => (n === v.me && !tv ? t('you.obj') : esc(n));   // "took one from you"
  const crownSVG = cls => '<svg class="mn-crown' + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 92" aria-hidden="true">' + ART().CROWN + '</svg>';
  function remember(v) {
    if (mn.cacheGame !== v.game) { mn.cache = {}; mn.cacheGame = v.game; }
    Object.keys(v.cards || {}).forEach(id => { mn.cache[id] = v.cards[id]; });
  }
  const symsOf = (v, id) => (id == null ? null : (v.cards && v.cards[id]) || mn.cache[id] || null);
  // the one thing two discs share (the client can work it out: both discs are on screen)
  function shared(v, a, b) { const A = symsOf(v, a), B = symsOf(v, b); if (!A || !B) return null; return A.find(x => B.indexOf(x) >= 0) || null; }
  // the sprite of the 57 symbols goes into the page once (outside #app, so a re-render never touches it)
  function sprite() { if (typeof document === 'undefined' || document.getElementById('mn-sprite') || !ART()) return; const d = document.createElement('div'); d.innerHTML = ART().sprite(); document.body.appendChild(d.firstChild); }

  /* ---------- a disc ---------- */
  // the disc as SVG in the unit circle; each symbol in its packing slot (Mine.layout), its 84-unit box at 1.5 × the slot radius.
  // tap: the counter disc id a tap on it is for (both of my discs carry it). Kept by morph (data-keep) while the same.
  function discSVG(v, id, o) {
    o = o || {};
    const syms = symsOf(v, id); if (!syms || !T()) return '';
    const lay = T().layout(id, v.seed, o.style || v.style || 'calm', syms.length), INK = ART().INKOF;
    const k = 'd' + v.game + '-' + id + '-' + v.seed + '-' + (o.style || v.style) + (o.tap != null ? '-t' + o.tap : '') + (o.mini ? 'm' : '');
    return '<svg class="mn-svg" viewBox="-1.05 -1.05 2.1 2.1" data-key="' + k + '" data-keep="' + k + '"><circle class="mn-face" r="1"/>' +
      syms.map((s, i) => { const L = lay[i];
        return '<g class="mn-sym" transform="translate(' + L.x + ' ' + L.y + ') rotate(' + L.rot + ')"><g class="mn-in"' + (o.tap != null ? ' data-mn="' + s + '" data-c="' + o.tap + '"' : '') + '>' +
          (o.tap != null ? '<circle r="' + L.r + '" fill="transparent"/>' : '') + '<use href="#mn-' + s + '" class="i-' + INK[s] + '" transform="scale(' + (L.r * 1.5 / 84).toFixed(4) + ') translate(-50 -50)"/></g></g>'; }).join('') + '</svg>';
  }
  // rings over a disc (not kept: they come and go): marks = [[sym, 'win' | 'mine']]
  function rings(v, id, marks, style) {
    const syms = symsOf(v, id); if (!syms || !marks.length) return '';
    const lay = T().layout(id, v.seed, style || v.style || 'calm', syms.length);
    return '<svg class="mn-rings" viewBox="-1.05 -1.05 2.1 2.1" aria-hidden="true">' + marks.map(([s, cls]) => { const i = syms.indexOf(s); if (i < 0) return ''; const L = lay[i];
      const at = ' cx="' + L.x + '" cy="' + L.y + '" r="' + (L.r * 1.1).toFixed(3) + '"';
      return (cls === 'win' ? '<circle class="win-o"' + at + '/>' : '') + '<circle class="' + cls + '"' + at + '/>'; }).join('') + '</svg>';
  }
  // the Lost & Found cue: a luggage claim tag ("No. 12") tied to the counter disc's rim, in the slot's free corner
  const claimTag = v => (v.i ? '<span class="mn-tag" aria-hidden="true">' + t('tag.no', { n: v.i }) + '</span>' : '');
  // the face-down disc: a Lost & Found luggage label (no text), not a target
  const BACK_ART = '<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(-18 50 50)"><path d="M8 50 C4 40 10 34 20 36" fill="none" stroke="#1B1B1B" stroke-width="3.5" stroke-linecap="round"/>' +
    '<path d="M18 38 L32 24 H90 V76 H32 L18 62 Z" fill="#F0A830"/><circle cx="30" cy="50" r="6.5" fill="#F8F4EA"/><circle cx="30" cy="50" r="6.5" fill="none" stroke="#1B1B1B" stroke-width="3"/>' +
    '<rect x="44" y="36" width="36" height="7" rx="3.5" fill="#1B1B1B"/><rect x="44" y="50" width="28" height="7" rx="3.5" fill="#1B1B1B"/><rect x="44" y="64" width="20" height="5" rx="2.5" fill="#1B1B1B" opacity=".45"/></g></svg>';
  const back = (k, cls) => '<div class="mn-back' + (cls ? ' ' + cls : '') + '"' + (k ? ' data-key="' + k + '"' : '') + '><i>' + BACK_ART + '</i></div>';

  /* ---------- seats ---------- */
  function seatHTML(v, p, o) {
    o = o || {};
    const racing = v.stage === 'race', res = v.res, me = p.name === v.me && !o.tv;
    const got = racing && CHOICE.tickGot && p.got, frz = racing && p.frozen > 0, head = racing && CHOICE.headTag && p.head > 0;
    const won = res && !res.skip && res.who === p.name;
    const cls = (me ? ' me' : '') + (p.crown ? ' crown' : '') + (got ? ' got' : '') + (frz ? ' frz' : '') + (p.gone ? ' gone' : '') + (won ? ' won' : '');
    return '<div class="mn-seat' + cls + '" data-seat="' + esc(p.name) + '" data-pname="' + esc(p.name) + '">' +
      '<span class="mn-sav">' + K().av(p.name, o.tv ? 'md' : 'sm') + (p.crown ? crownSVG() : '') + (got ? '<i class="mn-tick">✓</i>' : frz ? '<i class="mn-x">✗</i>' : '') + '</span>' +
      '<b class="mn-sn">' + who(v, p.name, o.tv) + '</b><em class="mn-sc">' + p.score +
      (head ? '<small class="mn-head">' + t('seat.head', { s: (Math.round(p.head / 100) / 10).toFixed(1) }) + '</small>' : '') + '</em></div>';
  }

  /* ---------- the phone table ---------- */
  function tableHTML(v) {
    const st = v.stage, me = meOf(v), my = v.my || {}, el = since(v, v.stageAgo), res = v.res;
    const show = v.show, iAmCrown = show && show.crown === v.me;
    const live = st === 'race', beat = st === 'won' || st === 'skip';
    // what sits in the two slots
    let cHTML = '', mHTML = '';
    // my match against the counter disc (on my own win my target is already the won disc: the match is the winning symbol)
    const matchMine = st === 'won' && res && res.who === v.me ? res.sym : (st === 'race' || beat) && v.centre != null && my.target != null ? shared(v, v.centre, my.target) : null;
    if (st === 'intro') {
      const n = Math.max(1, Math.ceil((v.ms || 0) / 1000));
      cHTML = back('cbk' + v.game + '-' + v.round, 'count') + '<b class="mn-count" data-key="cnt' + n + '">' + n + '</b>';
      mHTML = back('mbk' + v.game + '-' + v.round);
    } else if (live || beat) {
      const flipAgo = live ? since(v, v.flipAgo) : 99999, fresh = flipAgo < 380;
      const tap = live ? v.centre : null;
      const frz = live && (my.frozen > 0 || (mn.local.c === v.centre && performance.now() < mn.local.frz));
      // the counter disc: on a win it flies to the winner (FLY_AT into the beat); on a skip it slides off; the next disc lies face down under it
      const leave = st === 'won' ? ' fly' : st === 'skip' ? ' off' : fresh ? ' flipin' : '';
      const ck = 'cw' + v.game + '-' + v.centre + (st === 'won' ? 'f' : st === 'skip' ? 'o' : fresh ? 'i' : '');
      const marks = [];
      if (st === 'won' && res.sym) marks.push([res.sym, 'win']);
      if (beat && matchMine && (!res.sym || res.sym !== matchMine || res.who !== v.me)) marks.push([matchMine, 'mine']);
      const gotSym = live && (my.got || (mn.local.c === v.centre && mn.local.ok)) ? matchMine : null;
      cHTML = (beat && v.next != null ? back('nx' + v.next) : '') +
        '<div class="mn-dw' + leave + '" data-key="cwk' + v.centre + '" data-keep="' + ck + '" style="' + (st === 'won' ? dl(FLY_AT - el) : st === 'skip' ? dl(SKIP_OFF - el) : fresh ? dl(-flipAgo) : '') + '">' +
        discSVG(v, v.centre, { tap }) + rings(v, v.centre, marks.concat(gotSym ? [[gotSym, 'got']] : [])) + claimTag(v) + '</div>' +
        (live && CHOICE.veil && my.head > 0 && flipAgo < my.head ? '<div class="mn-veil" data-key="veil' + v.centre + '" data-keep="veil' + v.centre + '" style="animation-duration:' + Math.max(0, my.head - flipAgo) + 'ms"><span>' + t('me.head') + '</span></div>' : '');
      // my slot: my disc, or the crown holder's in a Showdown; on my own win the old disc stays until the counter disc lands on it
      let mid = show && !iAmCrown ? show.card : my.card;
      if (st === 'won' && res.who === v.me && !(show && !iAmCrown)) { const was = res.from != null ? res.from : mn.prevMine; if (was != null && symsOf(v, was)) mid = was; }
      const mMarks = [];
      if (st === 'won' && res.who === v.me && res.sym) mMarks.push([res.sym, 'win']);
      else if (beat && matchMine) mMarks.push([matchMine, 'mine']);
      if (gotSym) mMarks.push([gotSym, 'got']);
      mHTML = '<div class="mn-dw mine' + (frz ? ' frz' : '') + '" data-key="mw' + mid + '">' + discSVG(v, mid, { tap }) + rings(v, mid, mMarks) + '</div>' +
        (show && !iAmCrown ? '<span class="mn-rim">' + K().av(show.crown, 'sm') + '<b>' + esc(show.crown) + '</b>' + crownSVG() + '</span>' : '') +
        (frz ? '<div class="mn-frzbar" data-keep="frz' + v.centre + (my.frozen > 0 ? 's' : 'l') + '" style="animation-duration:' + Math.max(300, my.frozen || (mn.local.frz - performance.now())) + 'ms"><b>' + t('me.frozen') + '</b><i></i></div>' : '');
      if (live && frz) cHTML = cHTML.replace('class="mn-dw', 'class="mn-dw frz');
    }
    // the seats: me first by my disc (bottom left), the others split over the two free corners
    const others = v.players.filter(p => p.name !== v.me), half = Math.ceil(others.length / 2);
    const tr = others.slice(0, half), bl = (me ? [me] : []).concat(others.slice(half));
    const big = '';
    return '<div class="mn-table st-' + st + (show ? ' show' : '') + '">' +
      '<div class="mn-slot c' + (show ? ' showring' : '') + '">' + cHTML + '</div>' +
      '<div class="mn-slot m' + (show && !iAmCrown ? ' showring' : '') + '">' + mHTML + '</div>' +
      '<div class="mn-seats mn-tr' + big + '">' + tr.map(p => seatHTML(v, p)).join('') + '</div>' +
      '<div class="mn-seats mn-bl' + big + '">' + bl.map(p => seatHTML(v, p)).join('') + '</div></div>';
  }

  /* ---------- the top strip ---------- */
  function dots(v, tv) { return '<span class="mn-dots' + (tv ? ' tv' : '') + '" aria-hidden="true">' + Array.from({ length: v.rounds || 3 }, (_, i) => '<i class="' + (i + 1 === v.round ? 'on' : i + 1 < v.round ? 'past' : '') + '"></i>').join('') + '</span>'; }
  function statusText(v, tv) {
    const st = v.stage, res = v.res, my = v.my || {};
    if (st === 'intro') return { a: t('st.intro', { r: v.round, n: v.rounds }) };
    if (st === 'race') {
      const left = t('st.left', { n: v.left });
      if (v.show) return { a: v.show.crown === v.me && !tv ? t('st.showMe') : t('st.show', { name: v.show.crown }), b: left, cls: 'show' };
      return { a: t('st.race'), b: left };
    }
    if (st === 'won') return res.who === v.me && !tv ? { a: t('st.wonMe'), cls: 'ok' } : { a: t('st.won', { name: res.who }) };
    if (st === 'skip') return { a: t('st.skip') };
    if (st === 'board') return { a: t('st.board', { r: v.round }) };
    return { a: '' };
  }
  function topHTML(v) {
    const s = statusText(v);
    return '<div class="mn-top' + (s.cls ? ' ' + s.cls : '') + '">' + dots(v) + '<b class="mn-st" data-fit>' + s.a + '</b>' + (s.b ? '<small class="mn-left">' + s.b + '</small>' : '') +
      '<button class="pk-guide-btn" data-act="mn-guide">' + t('land.rules') + '</button></div>';
  }

  /* ---------- the board between rounds ---------- */
  function boardStory(v) {
    const r = v.rstat; if (!r || !r.sd) return '';
    return '<p class="mn-bstory">' + t('bd.story', { r: v.round, sd: t('bd.sd', { n: r.sd }), st: t('bd.steals', { n: r.steals }) }) + '</p>';
  }
  function boardHTML(v, tv) {
    const ps = v.players.slice(), el = since(v, v.stageAgo), k = 'bd' + v.game + '-' + v.round + (tv ? 't' : '');
    const now = ps.slice().sort((a, b) => b.score - a.score || a.seat - b.seat), old = ps.slice().sort((a, b) => b.before - a.before || a.seat - b.seat);
    const SLIDE = 1500;
    return '<div class="mn-board' + (tv ? ' tv' : '') + (ps.length > 6 ? ' many' : '') + '" data-key="' + k + '" data-keep="' + k + '" style="--n:' + ps.length + '">' +
      '<ol>' + now.map((p, i) => {
        const o = old.indexOf(p), pos = now.findIndex(q => q.score === p.score) + 1;
        return '<li class="' + (p.name === v.me && !tv ? 'me' : '') + (p.crown ? ' crown' : '') + '" style="--dy:' + (o - i) + ';' + dl(SLIDE - el) + '">' +
          '<span class="mn-bpos">' + pos + '</span>' + K().av(p.name, tv ? 'md' : 'sm') + '<b>' + who(v, p.name, tv) + (p.crown ? crownSVG('in') : '') + '</b>' +
          (p.done ? '<i class="mn-bok">✓</i>' : '<i class="mn-bok no"></i>') +
          (p.gain && p.gain !== p.score ? '<i class="mn-bgain" style="' + dl(400 + o * 90 - el) + '">' + t('pop.plus', { n: p.gain }) + '</i>' : '<i class="mn-bgain zero"></i>') +
          '<em>' + p.score + '</em></li>';
      }).join('') + '</ol>' + boardStory(v) + '</div>';
  }

  /* ---------- the end ---------- */
  // the strip and the swatches beside the ranking colour players by seat from a palette of ten distinct inks
  // (avatar colours repeat across a table, so they cannot tell ten players apart)
  const SEATC = ['#E0442A', '#1F8A65', '#2A4BA0', '#1A1A1A', '#8E5BB5', '#4FA3C7', '#B23A6B', '#7A8B2E', '#8A5A2E', '#9AA0A6'];
  // a pale seat colour (the shell's yellow, sky) takes ink initials instead of chalk
  const light = c => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c || '').trim()); if (!m) return false; const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62; };
  // "You, Lukas & Maximilian": the separators are strings, so a locale can say "and"
  const list = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(t('end.listSep')) + t('end.listLast') + a[a.length - 1];
  const seatC = (v, n) => { if (K() && K().colorOf) return K().colorOf(n); const p = v.players.find(q => q.name === n); return SEATC[(p ? p.seat : 0) % SEATC.length]; };
  // every disc in order, a cell each in the claimer's seat colour with their initial; a small crown on Showdown discs, a red
  // corner where a Showdown was a steal; grey for discs nobody found. post() sizes the cells to fill the free space.
  // the claimer's initial; where two players share one, the first letter that tells them apart joins it (Maximilian Mx, Mateo Mt)
  function initials(v) {
    const names = v.players.map(p => p.name), out = {};
    names.forEach(n => {
      const a = Array.from(String(n)), f = (a[0] || '?').toUpperCase(), twins = names.filter(m => m !== n && Array.from(String(m))[0].toUpperCase() === f);
      if (!twins.length) { out[n] = f; return; }
      let k = 1; while (k < a.length && twins.some(m => (Array.from(String(m))[k] || '').toLowerCase() === a[k].toLowerCase())) k++;
      out[n] = f + (a[k] || a[1] || '').toLowerCase();
    });
    return out;
  }
  function strip(v, tv) {
    const H = v.hist || []; if (!H.length) return '';
    let last = null, cells = ''; const ini = initials(v);
    H.forEach(h => {
      if (h.r !== last) { cells += '<b class="rl">' + h.r + '</b>'; last = h.r; }
      cells += '<i class="' + (h.skip ? 'skip' : '') + (h.show ? ' sd' : '') + (h.stole ? ' stole' : '') + '"' + (h.skip ? '' : ' style="background:' + seatC(v, h.who) + (light(seatC(v, h.who)) ? ';color:#1B1B1B' : '') + '"') + ' title="' + esc(h.who || '') + '">' +
        (h.skip ? '' : '<span' + ((ini[h.who] || '').length > 1 ? ' class="two"' : '') + '>' + esc(ini[h.who] || Array.from(String(h.who || '?'))[0].toUpperCase()) + '</span>') + (h.show ? crownSVG('sc') : '') + '</i>';
    });
    return '<div class="mn-strip' + (tv ? ' tv' : '') + '"><h4>' + t('end.strip') + '</h4><div class="mn-cells" data-n="' + (H.length + new Set(H.map(h => h.r)).size) + '">' + cells + '</div></div>';
  }
  // the one line the table will retell: the decisive Showdown, else the best run, else the margin
  function storyLine(v, tv) {
    const H = v.hist || [], W = v.winners || []; if (!H.length || !W.length) return '';
    const sds = H.filter(h => h.show && !h.skip), lastSd = sds[sds.length - 1];
    if (lastSd && W.indexOf(lastSd.who) >= 0 && lastSd.stole) return t('end.story.steal', { by: who(v, lastSd.who, tv), from: whoObj(v, lastSd.stole, tv) });
    if (W.length > 1) { const top = (v.players.find(p => p.name === W[0]) || {}).score; return t(W.length === 2 ? 'end.story.tie2' : 'end.story.tie', { n: W.length, s: top }); }
    if (lastSd && W.indexOf(lastSd.who) >= 0 && lastSd.who === lastSd.show) return t('end.story.defend', { name: who(v, lastSd.who, tv) });
    let best = null, cur = null, n = 0, r = 0;
    H.forEach(h => { if (h.skip || h.r !== r) { cur = null; n = 0; r = h.r; } if (h.skip) return; if (h.who === cur) n++; else { cur = h.who; n = 1; } if (n >= 4 && (!best || n > best.n)) best = { name: cur, n, r: h.r }; });
    if (best) return t('end.story.streak', { name: who(v, best.name, tv), n: best.n, r: best.r });
    const sc = v.players.map(p => p.score).sort((a, b) => b - a);
    return sc.length > 1 && sc[0] > sc[1] ? t('end.story.close', { n: sc[0] - sc[1] }) : '';
  }
  function highlights(v, tv) {
    const st = v.stats || {}, names = v.players.map(p => p.name), out = [];
    const best = (key, low, min) => { let b = null, l = []; names.forEach(n => { const x = (st[n] || {})[key]; if (x == null || x < (min || 1)) return; if (b == null || (low ? x < b : x > b)) { b = x; l = [n]; } else if (x === b) l.push(n); }); return b != null && l.length <= 2 && l.length < names.length ? { l, n: b } : null; };   // a tie naming the whole table says nothing
    const nm = l => l.map(n => who(v, n, tv)).join(', ');
    const f = best('fastest', true, 1); if (f) out.push(t('hl.fastest', { name: nm(f.l), s: (f.n / 1000).toFixed(1) }));
    const s = best('bestStreak', false, 3); if (s) out.push(t('hl.streak', { name: nm(s.l), n: s.n }));
    const r = best('steals', false, 1); if (r) out.push(t('hl.steals', { name: nm(r.l), n: r.n }));
    const d = best('defends', false, 1); if (d) out.push(t('hl.defends', { name: nm(d.l), n: d.n }));
    const m = best('misses', false, 3); if (m) out.push(t('hl.misses', { name: nm(m.l), n: m.n }));
    return out.length ? '<ul class="mn-hl">' + out.slice(0, 4).map(x => '<li>' + x + '</li>').join('') + '</ul>' : '';
  }
  function endHTML(v, tv) {
    const ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.score - a.score), W = v.winners || [], n = ranked.length;
    const el = since(v, v.stageAgo), k = 'end' + v.game + (tv ? 't' : '');
    const title = !W.length ? '' : W.length === 1 && W[0] === v.me && !tv ? t('end.winMe') : t('end.win', { n: W.length, names: list(W.map(x => who(v, x, tv))) });
    const sub = v.why === 'host' ? t('end.early') : v.why === 'empty' ? t('end.empty') : '';
    const R0 = 400, RS = 160;
    const rows = '<ol class="mn-rank' + (n > 5 ? ' two' : '') + '" style="--rows:' + (n > 5 ? Math.ceil(n / 2) : n) + '">' + ranked.map((p, i) => '<li class="' + (p.place === 1 ? 'first' : '') + (p.name === v.me && !tv ? ' me' : '') + '" style="' + dl(R0 + (n - 1 - i) * RS - el) + '">' +
      '<span class="mn-rpos">' + (p.place === 1 ? crownSVG('in') : p.place) + '</span>' + K().av(p.name, tv ? 'md' : 'sm') + '<b>' + who(v, p.name, tv) + '</b><i class="mn-sw" style="background:' + seatC(v, p.name) + '"></i><em>' + p.score + '</em></li>').join('') + '</ol>';
    const after = R0 + n * RS + 200;
    const face = W.length ? '<span class="mn-wface">' + W.slice(0, 3).map(n => K().av(n, 'lg')).join('') + crownSVG('big') + '</span>' : crownSVG('big');
    const line = storyLine(v, tv);
    const head = '<div class="mn-endhead">' + face + '<div><h2' + (W.length > 1 ? ' class="many"' : ' data-fit') + '>' + title + '</h2>' + (sub ? '<p>' + sub + '</p>' : line ? '<p class="mn-line">' + line + '</p>' : '') + '</div></div>';
    const story = '<div class="mn-story" style="' + dl(after - el) + '">' + highlights(v, tv) + strip(v, tv) + '</div>';
    const wrap = '<div class="mn-end' + (tv ? ' tv' : '') + '" data-key="' + k + '" data-keep="' + k + '">';
    if (tv) return wrap + '<div class="mn-endl">' + head + rows + '</div><div class="mn-endr">' + story + '</div></div>';
    return wrap + head + rows + story + '</div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    sprite(); remember(v); mn.ctx = ctx; mn.v = v;
    if (v.phase === 'over') { Promise.resolve().then(() => post(v)); setTimeout(() => post(v), 450); }   // again once the fitted title has settled
    if (v.phase === 'over') return '<section class="pk-ph mn over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn mn-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>';
    // the moment this phone first shows a counter disc (plus my head start): taps are timed from it
    if (v.stage === 'race' && v.centre != null) {
      const key = v.game + ':' + v.round + ':' + v.centre;
      if (mn.vis.key !== key) { mn.vis = { key, at: performance.now() + Math.max(0, ((v.my && v.my.head) || 0) - since(v, v.flipAgo)) }; mn.local = { c: v.centre, ok: false, frz: 0 }; }
      if (v.my && v.my.card != null) mn.prevMine = v.my.card;
    }
    const body = v.stage === 'board' ? boardHTML(v, false) : tableHTML(v);
    Promise.resolve().then(() => post(v));
    return '<section class="pk-ph mn st-' + v.stage + (v.show ? ' show' : '') + '">' + topHTML(v) + body + '<div class="pk-act">' + actions(v) + '</div></section>';
  }
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clk = (zero, more) => v.ms != null && v.msTotal ? Object.assign({ end, total: v.msTotal, zero }, more || {}) : null;
    const wait = (txt, o, cls) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn('<div class="pk-wait-row mn-wait' + (cls ? ' ' + cls : '') + '"><span data-fit>' + txt + '</span></div>', o) + '</div></div>';
    const st = v.stage;
    if (st === 'intro') return wait(t('wait.intro'));
    if (st === 'race') { const ina = (v.my && v.my.got) || (mn.local.c === v.centre && mn.local.ok); return wait(ina ? t('me.got') : t('wait.race'), clk(t('clock.card')), ina ? 'ok' : ''); }
    if (st === 'won' || st === 'skip') return wait(v.res && v.res.last ? t('pop.last') : t('wait.next'));
    if (st === 'board') {
      if (!me.done) return '<div class="pk-turn"><div class="pk-btns cols1"><button class="btn timed mn-next" data-act="mn-next">' + A.clock(clk(t('clock.round', { r: v.round + 1 }), { ring: true, pending: true, urgentAt: 3000 })) + '<span data-fit>' + t('btn.next') + '</span></button></div></div>';
      const left = v.players.filter(p => !p.gone && !p.done).map(p => p.name);
      return wait(t('wait.board', { n: left.length, who: left.map(esc).join(', ') }), clk(t('clock.round', { r: v.round + 1 }), { urgentAt: 3000 }));
    }
    return '';
  }
  // after each render: size the discs to the table, and aim a flying disc at its winner
  function post(v) {
    const tb = document.querySelector('.pk-ph.mn .mn-table') || document.querySelector('.mn-tv .mn-stage');
    if (tb && tb.classList.contains('mn-table')) {
      const W = tb.clientWidth, H = tb.clientHeight; if (!W || !H) return;
      // two equal circles in opposite corners of a W × H box, at least `gap` apart: the largest d with (W−d)² + (H−d)² ≥ (d + gap)².
      // A Showdown rings both discs (8 px of chalk and ink outside the rim): they move in by `inset` and keep the rings apart too.
      const show = tb.classList.contains('show'), inset = show ? 10 : 0, gap = show ? 26 : 10, W2 = W - 2 * inset, H2 = H - 2 * inset;
      // The seats sit in the two free corners. Usually they take a column beside each disc (d ≤ W − SEAT_W); with few seats a
      // corner (a short block) the disc may grow past that column as long as its curve clears the block by 6 px.
      const cn = Math.max(...['.mn-tr', '.mn-bl'].map(q => { const e = tb.querySelector(q); return e ? e.children.length : 0; }));
      const s1 = tb.querySelector('.mn-seat'), sh = 8 + cn * ((s1 ? s1.offsetHeight : 46) + 4), col = W - SEAT_W;
      const clear = m => { if (m <= col - 2 * inset) return true; const cx = inset + m / 2, dx = Math.max(0, col - cx), dy = Math.max(0, cx - sh); return dx > 0 && Math.hypot(dx, dy) >= m / 2 + 6; };
      let lo = 60, hi = Math.min(W2, H2);
      for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if ((W2 - m) * (W2 - m) + (H2 - m) * (H2 - m) >= (m + gap) * (m + gap) && clear(m)) lo = m; else hi = m; }
      const d = Math.max(120, Math.min(lo, H - 62, 420));
      tb.classList.toggle('few', d > col - 2 * inset);
      const b = document.body.style; b.setProperty('--mn-d', Math.floor(d) + 'px'); b.setProperty('--mn-in', inset + 'px');
    }
    document.querySelectorAll('.mn-cells').forEach(box => {   // re-measured on every render: the head and highlights settle late
      const N = +box.getAttribute('data-n') || 1, W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
      let cs = box.closest('.mn-end.tv') ? Math.round(innerHeight * .07) : 40; const g = parseFloat(getComputedStyle(box).rowGap) || 2; while (cs > 6 && Math.ceil(N / Math.max(1, Math.floor((W + g) / (cs + g)))) * (cs + g) - g > H) cs--;
      box.style.setProperty('--cs', cs + 'px'); box.classList.toggle('lit', cs >= 15);
    });
    document.querySelectorAll('.mn-dw.fly:not([data-aim])').forEach(el => {
      const res = v && v.res; if (!res || !res.who) return;
      const scope = el.closest('.pk-ph.mn, .mn-tv'); if (!scope) return;
      const tv = scope.classList.contains('mn-tv');
      let tg = !tv && res.who === v.me ? scope.querySelector('.mn-slot.m .mn-dw') : scope.querySelector('[data-seat="' + (window.CSS && CSS.escape ? CSS.escape(res.who) : res.who) + '"] ' + (tv ? '.mn-dw' : '.mn-sav'));
      if (!tg) return;
      const a = el.getBoundingClientRect(), z = tg.getBoundingClientRect(); if (!a.width) return;
      el.style.setProperty('--fx', Math.round(z.left + z.width / 2 - (a.left + a.width / 2)) + 'px');
      el.style.setProperty('--fy', Math.round(z.top + z.height / 2 - (a.top + a.height / 2)) + 'px');
      el.style.setProperty('--fs', Math.max(0.12, Math.min(1, z.width / a.width)).toFixed(3));
      el.setAttribute('data-aim', '1');
    });
  }
  if (typeof window !== 'undefined') addEventListener('resize', () => { if (document.querySelector('.mn-table')) post(mn.v); });

  /* ---------- taps: the lightest path to the server ---------- */
  function tapAt(el) {
    const v = mn.v, ctx = mn.ctx;
    if (!v || !ctx || v.phase !== 'play' || v.stage !== 'race' || !v.my || v.my.got || v.my.frozen > 0) return;
    const c = +el.getAttribute('data-c'), sym = el.getAttribute('data-mn'), now = performance.now();
    if (c !== v.centre || now < mn.vis.at) return;                        // an old disc, or still under my head start veil
    if (mn.local.c === c && (mn.local.ok || now < mn.local.frz)) return;   // already in, or frozen
    ctx.send({ type: 'tap', sym, c, ms: Math.max(0, Math.round(now - mn.vis.at)) });
    const match = shared(v, v.centre, v.my.target), A = K();
    if (sym === match) {
      mn.local = { c, ok: true, frz: 0 };
      document.querySelectorAll('.pk-ph.mn [data-mn="' + sym + '"]').forEach(g => g.classList.add('pop'));
      A.sfx('snap', 0.6); if (ctx.buzz) ctx.buzz(15);
    } else {
      mn.local = { c, ok: false, frz: now + ((T() && T().FREEZE_MS) || 1200) };
      el.classList.add('bad'); A.sfx('nope', 0.5); if (ctx.buzz) ctx.buzz([40, 30, 40]);
      const box = document.querySelector('.pk-ph.mn .mn-table'); if (box) { box.classList.remove('mn-jolt'); void box.offsetWidth; box.classList.add('mn-jolt'); }
      clearTimeout(mn.frzT); mn.frzT = setTimeout(() => ctx.render(), (T() && T().FREEZE_MS) || 1200);
    }
    ctx.render();
  }
  if (typeof document !== 'undefined') document.addEventListener('pointerdown', e => {
    const el = e.target && e.target.closest && e.target.closest('.pk-ph.mn [data-mn]'); if (!el) return;
    e.preventDefault(); tapAt(el);
  }, { capture: true, passive: false });

  /* ---------- rules and lobby ---------- */
  function phoneModal() {
    if (!mn.guide) return '';
    return '<div class="modal-bg" data-act="mn-guide"><div class="modal mn-modal"><div class="mn-mscroll"><h3>' + t('name') + '</h3>' + rules() + '</div><button class="btn ghost" data-act="mn-guide">' + I18N.t('close') + '</button></div></div>';
  }
  // the examples are real discs: two lines of the plane, the match ringed; then a Showdown pair with the crown
  function exPair(a, b, crown) {
    if (!T() || !ART()) return '';
    const P = T().PLANES[8], S = T().SYMS, fake = { game: 0, seed: 7, style: 'calm', cards: { [a]: P[a].map(i => S[i]), [b]: P[b].map(i => S[i]) } };
    const m = shared(fake, a, b);
    const one = id => '<div class="mn-rdisc"><div class="mn-dw">' + discSVG(fake, id) + rings(fake, id, [[m, 'win']]) + '</div></div>';
    return '<div class="mn-rex' + (crown ? ' sd' : '') + '">' + one(a) + (crown ? '<span class="mn-rcr">' + crownSVG() + '</span>' : '<span class="mn-req">=</span>') + one(b) + '</div>';
  }
  function rules() {
    sprite();
    return '<div class="pk-rules mn-rules"><p>' + t('rules.1') + '</p>' + exPair(3, 12) + '<p>' + t('rules.2') + '</p><p>' + t('rules.3') + '</p>' + exPair(20, 41, true) +
      '<p>' + t('rules.4') + '</p><p>' + t('rules.5') + '</p></div>';
  }
  function optsRow(attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  function lobbyOptsHTML(v, attr) {
    const E = T(), o = Object.assign({}, E ? E.DEFAULTS : { rounds: 3, deck: 8, cardSec: 30, head: 1 }, v.mnOpts || {}), n = (v.claims || []).length;
    // rounds x the pile x seconds a disc (the sim: about 4.2 s with 8 a disc, 3.7 with 6, 3.5 with 5). A long round deals at most
    // 45 discs, fewer from the easy deck's 31; the quick deck (21 discs) always plays QUICK_PILE, reshuffling set-aside discs back.
    const discs = o.deck * o.deck - o.deck + 1, per = { 8: 4.2, 6: 3.7, 5: 3.5 }[o.deck] || 4;
    const pile = o.deck === 5 ? ((E && E.QUICK_PILE) || 20) : Math.min((E && E.PILE_MAX) || 45, discs - Math.max(2, n));
    const mins = Math.max(2, Math.round(o.rounds * pile * per / 60));
    const line = '<p class="mn-lobline">' + (n >= 2 && n <= 10 ? t('opt.line', { n, m: mins }) : t('opt.needs')) + '</p>';
    return '<div class="pk-opts">' + line +
      optsRow(attr, 'rounds', t('opt.rounds'), [[2, '2'], [3, '3'], [4, '4']], o) +
      optsRow(attr, 'deck', t('opt.deck'), [[8, t('opt.deck.8')], [6, t('opt.deck.6')], [5, t('opt.deck.5')]], o) +
      optsRow(attr, 'cardSec', t('opt.cardSec'), [[20, t('opt.sec', { n: 20 })], [30, t('opt.sec', { n: 30 })], [0, t('opt.off')]], o) +
      optsRow(attr, 'head', t('opt.head'), [[1, t('opt.on')], [0, t('opt.off')]], o) + '</div>';
  }

  /* ---------- big screen ---------- */
  function tileHTML(v, p) {
    const res = v.res, beat = v.stage === 'won' || v.stage === 'skip';
    const marks = beat && res && res.who === p.name && res.sym ? [[res.sym, 'win']] : v.stage === 'skip' && res && res.matches && res.matches[p.name] && !v.show ? [[res.matches[p.name], 'mine']] : [];
    // through the win beat the winner's tile keeps the old disc (the ringed match on it) until the counter disc lands
    const card = v.stage === 'won' && res && res.who === p.name && res.from != null && symsOf(v, res.from) ? res.from : p.card;
    const disc = card != null && v.stage !== 'board' ? '<div class="mn-dw' + (v.stage === 'intro' ? ' down' : '') + '">' + (v.stage === 'intro' ? back() : discSVG(v, card, { mini: true }) + rings(v, card, marks)) + '</div>' : '';
    return '<div class="mn-tile' + (p.crown ? ' crown' : '') + (v.show && v.show.crown === p.name ? ' sdh' : '') + '" data-seat="' + esc(p.name) + '" data-pname="' + esc(p.name) + '">' + disc + seatHTML(v, p, { tv: true }) + '</div>';
  }
  function stageHTML(v) {
    const st = v.stage, res = v.res, el = since(v, v.stageAgo), show = v.show;
    if (st === 'intro') { const n = Math.max(1, Math.ceil((v.ms || 0) / 1000)); return '<div class="mn-big">' + back('tcb' + v.round, 'count') + '<b class="mn-count" data-key="tcnt' + n + '">' + n + '</b></div>'; }
    if (st !== 'race' && st !== 'won' && st !== 'skip') return '';
    const flipAgo = st === 'race' ? since(v, v.flipAgo) : 99999, fresh = flipAgo < 380;
    const leave = st === 'won' ? ' fly' : st === 'skip' ? ' off' : fresh ? ' flipin' : '';
    const ck = 'tcw' + v.game + '-' + v.centre + (st === 'won' ? 'f' : st === 'skip' ? 'o' : fresh ? 'i' : '');
    const marks = st === 'won' && res.sym ? [[res.sym, 'win']] : st === 'skip' && show && res.matches ? [[res.matches[show.crown], 'mine']] : [];
    const counter = '<div class="mn-big c">' + (st !== 'race' && v.next != null ? back('tnx' + v.next) : '') + '<div class="mn-dw' + leave + '" data-key="tcwk' + v.centre + '" data-keep="' + ck + '" style="' + (st === 'won' ? dl(FLY_AT - el) : st === 'skip' ? dl(SKIP_OFF - el) : fresh ? dl(-flipAgo) : '') + '">' + discSVG(v, v.centre) + rings(v, v.centre, marks) + claimTag(v) + '</div>' +
      (show ? '<span class="mn-plate">' + t('tv.counter') + '</span>' : '') + '</div>';
    if (!show) return counter;
    const sm = st === 'won' && res.sym ? [[res.sym, 'win']] : st === 'skip' && res.matches ? [[res.matches[show.crown], 'mine']] : [];
    return counter + '<div class="mn-big sd" data-key="tsd' + show.card + '"><div class="mn-dw">' + discSVG(v, show.card) + rings(v, show.card, sm) + '</div><span class="mn-plate sd">' + K().av(show.crown, 'md') + '<b>' + esc(show.crown) + '</b>' + crownSVG() + '</span></div>';
  }
  function tvHTML(v) {
    sprite(); remember(v);
    if (v.phase === 'over') { Promise.resolve().then(() => post(v)); setTimeout(() => post(v), 450); }   // again once the fitted title has settled
    if (v.phase === 'over') return '<main class="mn-tv over">' + endHTML(v, true) + '</main>';
    const A = K(), st = v.stage, ps = v.players, half = Math.ceil(ps.length / 2), s = statusText(v, true);
    let clock = null;
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    if (st === 'race' && v.ms != null && v.msTotal) clock = { end, total: v.msTotal, zero: t('tv.clock.card'), scope: 'round' };
    else if (st === 'board' && v.ms != null) { const live = ps.filter(p => !p.gone); clock = { end, total: v.msTotal, zero: t('tv.clock.round', { r: v.round + 1 }), scope: 'all', done: live.filter(p => p.done).length, of: live.length, urgentAt: 3000 }; }
    const head = '<div class="mn-thead' + (s.cls ? ' ' + s.cls : '') + '">' + dots(v, true) + '<b>' + s.a + '</b>' + (s.b ? '<small>' + s.b + '</small>' : '') + '</div>';
    const body = st === 'board' ? '<div class="mn-tvboard">' + boardHTML(v, true) + '</div>' :
      '<div class="mn-tvplay n' + ps.length + (v.show ? ' show' : '') + '"><div class="mn-side l">' + ps.slice(0, half).map(p => tileHTML(v, p)).join('') + '</div>' +
      '<div class="mn-stage' + (v.show ? ' show' : '') + '">' + stageHTML(v) + '</div><div class="mn-side r">' + ps.slice(half).map(p => tileHTML(v, p)).join('') + '</div></div>';
    Promise.resolve().then(() => post(v));
    return '<main class="mn-tv st-' + st + '">' + head + body + A.tvClock(clock) + '</main>';
  }

  /* ---------- moments: sound, stickers, the flight ---------- */
  // above: the pop settles just over the element (a seat), so it never hides the name or score it is about
  function popAt(el, text, cls, above, ms) {
    if (!el) return; const r = el.getBoundingClientRect(); if (!r.width) return;
    // a seat high on the phone would push the pop into the status line and Rules: it settles beside the seat, towards the table
    // on the TV a seat pop settles on the tile's inner side, towards the stage, so it never covers the tile above
    const bar = document.querySelector('.pk-ph.mn .mn-top'), tile = above && el.closest && el.closest('.mn-tv .mn-side');
    const right = tile && !tile.classList.contains('r'), side = above && (tile || (bar && r.top - 44 < bar.getBoundingClientRect().bottom));
    const d = document.createElement('div'); d.className = 'mn-pop' + (cls ? ' ' + cls : '') + (right ? ' sideR' : side ? ' side' : above ? ' above' : ''); d.innerHTML = text;
    Object.assign(d.style, right ? { left: Math.round(r.right + 8) + 'px', top: Math.round(r.top + r.height / 2) + 'px' } : side ? { left: Math.round(r.left - 6) + 'px', top: Math.round(r.top + r.height / 2) + 'px' } :
      { left: Math.round(Math.max(60, Math.min(innerWidth - 60, r.left + r.width / 2))) + 'px', top: Math.round(above ? Math.max(30, r.top - 4) : Math.max(40, r.top + r.height / 2)) + 'px' });
    if (ms) d.style.animationDuration = ms + 'ms';
    document.body.appendChild(d);
    if (!side && !right) {   // centred pops (the photo sticker, the splashes) stay 8 px inside the panel
      const box = el.closest && el.closest('.pk-ph, .mn-tv'), w = d.offsetWidth;
      if (box && w) { const b = box.getBoundingClientRect(), x = parseFloat(d.style.left); d.style.left = Math.round(Math.max(b.left + 8 + w / 2, Math.min(b.right - 8 - w / 2, x))) + 'px'; }
    } setTimeout(() => d.remove(), (ms || 1400) + 100);
  }
  // the crown slides from its old holder's seat to the new one
  function flyCrown(from, to) {
    if (!from || !to) return; const a = from.getBoundingClientRect(), z = to.getBoundingClientRect(); if (!a.width || !z.width) return;
    const d = document.createElement('div'); d.className = 'mn-crownfly'; d.innerHTML = crownSVG();
    Object.assign(d.style, { left: Math.round(a.left + a.width / 2) + 'px', top: Math.round(a.top) + 'px' });
    document.body.appendChild(d);
    d.animate([{ transform: 'translate(-50%, -50%) scale(1)' }, { transform: 'translate(calc(-50% + ' + Math.round(z.left + z.width / 2 - a.left - a.width / 2) + 'px), calc(-50% + ' + Math.round(z.top - a.top) + 'px)) scale(1.5)', offset: .6 }, { transform: 'translate(calc(-50% + ' + Math.round(z.left + z.width / 2 - a.left - a.width / 2) + 'px), calc(-50% + ' + Math.round(z.top - a.top) + 'px)) scale(1)' }], { duration: 700, easing: 'cubic-bezier(.25, .9, .35, 1)' }).onfinish = () => d.remove();
  }
  function redEdge() { const d = document.createElement('div'); d.className = 'ct-hit me'; document.body.appendChild(d); d.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => d.remove(); }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, base = tv ? '.mn-tv' : '.pk-ph.mn';
    const buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const seat = n => document.querySelector(base + ' [data-seat="' + (window.CSS && CSS.escape ? CSS.escape(n) : n) + '"]');
    const later = (ms, f) => setTimeout(f, ms);
    evs.forEach(e => {
      if (e.type === 'round') { if (loud) A.sfx('gong', 0.5); }
      else if (e.type === 'flip') {
        const centre = () => document.querySelector(base + (tv ? ' .mn-big.c' : ' .mn-slot.c'));
        if (e.show) { later(30, () => { popAt(centre(), t('pop.showdown'), 'big show'); if (CT) CT.slam(centre(), 2); }); if (loud) { A.sfx('rattle', 0.6); A.sfx('thump', 0.5); } }
        else if (e.i === e.n) { later(30, () => popAt(centre(), t('pop.last'), 'big')); if (loud) A.sfx('thump', 0.6); }
        else if (loud) A.sfx('flip', 0.3);
      }
      else if (e.type === 'miss') { if (tv) A.sfx('nope', 0.3); }
      else if (e.type === 'got') { if (tv) A.sfx('tick', 0.3); }
      else if (e.type === 'won') {
        const mine = !tv && e.who === v.me;
        if (loud || mine) A.sfx(mine ? 'chipsWin' : 'snap', mine ? 0.7 : 0.5);
        if (mine) buzz([30, 30, 60]);
        later(FLY_AT + 480, () => {
          const at = mine ? document.querySelector(base + ' .mn-slot.m') : seat(e.who);
          popAt(at, t('pop.mine') + ' <small>' + t('pop.plus', { n: e.stole ? 2 : 1 }) + '</small>', 'mine', !mine);
          if (loud || mine) A.sfx('thump', 0.5);
        });
        if (mine && e.t != null) later(160, () => popAt(document.querySelector(base + ' .mn-slot.c'), t('pop.time', { s: (e.t / 1000).toFixed(1) }), 'time', false, e.show ? 700 : 0));   // short in a Showdown: the steal or defence line follows on the same spot
        if (e.runner && e.runner.gap <= CHOICE.photoMs) later(220, () => popAt(document.querySelector(base + (tv ? ' .mn-stage' : ' .mn-slot.c')), (e.runner.gap < 10 ? t('pop.photoTie', { name: whoObj(v, e.runner.who, tv) }) : t('pop.photo', { gap: Math.round(e.runner.gap), name: whoObj(v, e.runner.who, tv) })), 'photo', false, e.show ? 750 : 0));
        const stage = () => document.querySelector(base + (tv ? ' .mn-stage' : ' .mn-slot.c'));
        if (e.stole) later(FLY_AT + 520, () => {
          popAt(seat(e.stole), t('pop.minus'), 'minus', true);
          popAt(stage(), t('pop.stole', { by: who(v, e.who, tv), from: whoObj(v, e.stole, tv) }), 'big steal', false, 1500);
          if (CT && tv) CT.shake(2);
          if (!tv && e.stole === v.me) { redEdge(); buzz([300, 100, 300]); A.sfx('miss', 0.7); }
          else if (loud) A.sfx('steal', 0.6);
        });
        else if (e.show && e.who === e.show) later(FLY_AT + 520, () => {
          popAt(stage(), t('pop.defend', { name: who(v, e.who, tv) }), 'big defend', false, 1400);
          if (loud) A.sfx('coin', 0.5);
        });
        if (e.last && loud) later(FLY_AT + 600, () => A.sfx('chips', 0.5));
      }
      else if (e.type === 'skip') { if (loud) A.sfx('fizz', 0.4); }
      else if (e.type === 'crown') {
        // the crown slides seat to seat; a change without a steal gets its own line (a steal already said it)
        const stole = evs.some(x => x.type === 'won' && x.stole);
        if (e.who) later(FLY_AT + 1050, () => {
          const to = seat(e.who), from = e.from ? seat(e.from) : null;
          if (from && to) flyCrown(from.querySelector('.mn-sav') || from, to.querySelector('.mn-sav') || to);
          if (to) to.classList.add('crownin');
          if (!stole) popAt(to, t('pop.crown', { name: who(v, e.who, tv) }), 'crown', true, 1300);
          if (loud) A.sfx('coin', 0.6);
        });
      }
      else if (e.type === 'board') { if (loud) A.sfx('chips', 0.5); }
      else if (e.type === 'ready') { if (tv) A.sfx('tick', 0.3); }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        later(900, () => { if (loud || won) A.sfx('win', 0.8); if (CT && (tv || won)) CT.confetti(110); if (won) buzz([100, 50, 100, 50, 300]); });
      }
    });
  }

  /* ---------- clicks (the shell routes data-act="mn-…" here) ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'mn-guide') { mn.guide = !mn.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'mn-next') { K().sfx('tick', 0.5); ctx.send({ type: 'ready' }); }
  }

  window.MineUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules, CHOICE, discSVG,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first) => { const L0 = mn.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); mn.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording (REC=minephone): "you" tap your planned symbol at the planned moment, through the real tap path
    recGap: 300,
    recGapFor: (S, m) => { if (m.type !== 'tap' || !S || !S.mn) return m.type === 'ready' ? 1800 : 300; const me = Object.keys(S.claims).find(n => S.claims[n] === 'c0'), pl = S.mn.plan[me]; return Math.max(200, (pl ? pl.at - Date.now() : 0) + 400); },
    recTap(m, S) {
      if (m.type === 'ready') { const b = document.querySelector('.pk-ph.mn [data-act=mn-next]'); if (b) { b.click(); return true; } return false; }
      if (m.type !== 'tap' || !S || !S.mn) return false;
      const me = Object.keys(S.claims).find(n => S.claims[n] === 'c0'), pl = S.mn.plan[me], c = m.c;
      setTimeout(() => { const el = document.querySelector('.pk-ph.mn [data-mn="' + m.sym + '"][data-c="' + c + '"]'); if (el) tapAt(el); }, Math.max(0, pl ? pl.at - Date.now() : 0));
      return true;
    }
  };
})();
