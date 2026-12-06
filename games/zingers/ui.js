/* Zingers: the phone and the big screen. A late-night European cabaret: velvet curtain, spotlight, a moustachioed host.
   The room throws roses at the answer it loves and tomatoes at the other.
   Phone (one screen): the round tabs and your score on top; then the moment:
     write  the prompt card (cream speech bubble) and a big text box (60 characters, a counter, 🎲 for a line when you are
            stuck); Send in the bar wears the clock (at zero your draft is sent, or a canned line goes in for you).
     vote   the prompt, the two answers as clashing speech bubbles (tap the one you like; change your mind until the end),
            the voters with their ✓.
     show   roses fly onto the bubbles one by one and the laugh meter fills from both sides, the loser gets tomatoes, then
            the authors are unmasked: the loser first, the winner last with the crown (the big laugh).
     board  the scores after the round, rows sliding into the new order.
     final  everyone's answer to one prompt; tap to give your roses; the reveal from the fewest roses to the most.
   Big screen: the stage (curtains, marquee bulbs), the host reacting in the corner, the same moments big.
   The shell routes data-act="cg-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const tz = I18N.scope('zingers'); // every player-visible string (D13): games/zingers/strings.js, then the shell's
  const C = () => window.CardTable;
  const T = () => window.Zingers;
  const ART = 'art/zingers/', AV = '?v=6';
  // The art switch. The stage pictures are CSS/emoji placeholders until the cabaret art is drawn (art/zingers/WISHLIST.md):
  // drop the file in, flip its switch to true. bg = bg.webp (TV) + bg-ph.webp (phone), host = host-talk/laugh/shock/crown.webp,
  // cover = cover.webp in the rules sheet.
  const ARTON = { bg: true, host: true, cover: true };
  const FACE = { talk: '🥸', laugh: '😂', shock: '😱', crown: '🥸' };
  // the host: the painted figure, or a top hat over a moustached face (a crown on top at the end)
  const hostArt = (pose, cls) => ARTON.host ? img('host-' + pose, cls) :
    '<span class="cg-hph p-' + pose + (cls ? ' ' + cls : '') + '" aria-hidden="true"><i class="cg-hhat">' + (pose === 'crown' ? '👑' : '🎩') + '</i><b>' + FACE[pose] + '</b></span>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  // flat ink marks in the poster's four inks (no emoji gloss): the crown (also a small glyph in text, in currentColor) and the numbered rosette
  const crown = () => '<svg class="cg-cr" viewBox="-2 -2 44 36" aria-hidden="true"><path d="M4 26 2 8l10 8 8-13 8 13 10-8-2 18z"/><rect x="3" y="25" width="34" height="6" rx="1"/><circle cx="2" cy="7" r="2.6"/><circle cx="20" cy="2.6" r="2.6"/><circle cx="38" cy="7" r="2.6"/></svg>';
  const rosette = n => '<svg class="cg-ros" viewBox="0 0 40 48" aria-label="' + n + '"><path class="t" d="M13 24 7 46l6-4 5 5 3-19zM27 24l6 22-6-4-5 5-3-19z"/><path class="d" d="M20.0 0.5 L23.8 3.7 L28.8 2.8 L30.5 7.5 L35.2 9.2 L34.3 14.2 L37.5 18.0 L34.3 21.8 L35.2 26.7 L30.5 28.5 L28.8 33.2 L23.8 32.3 L20.0 35.5 L16.2 32.3 L11.3 33.2 L9.5 28.5 L4.8 26.8 L5.7 21.8 L2.5 18.0 L5.7 14.2 L4.8 9.2 L9.5 7.5 L11.2 2.8 L16.2 3.7Z"/><text x="20" y="18.5" text-anchor="middle" dominant-baseline="central">' + n + '</text></svg>';
  const img = (n, cls) => '<img class="' + (cls || '') + '" src="' + ART + n + '.webp' + AV + '" alt="" draggable="false">';
  const cg = { guide: false, draft: '', dkey: '', sent: {}, seen: 0, render: null, rerender: null, autoT: 0 };
  // ms since the current stage began on the server (re-renders give the same answer, so animations continue)
  const since = (v, ago) => Date.now() - ((v.receivedAt || Date.now()) - (ago || 0));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const meOf = v => v.players.find(p => p.name === v.me);
  const who = (v, n) => (n === v.me ? tz('you') : esc(n));
  const sk = (v, p) => v.game + ':' + v.round + ':' + p;
  const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const ST = () => T() || { VOTE_LEAD: 800, VOTE_STEP: 420, JINX_AT: 1900, showTimes: () => ({ votesEnd: 0, splatAt: 0, loserAt: 0, winnerAt: 0, end: 0 }), fshowTimes: () => ({ at: [], end: 0 }), FALLBACK: ['Ask my mum'] };

  /* ---------- small pieces ---------- */
  function top(v) {
    const me = meOf(v), board = v.stage === 'board';
    return '<div class="cg-top"><div class="cg-rounds">' + [1, 2, 3].map(r => '<span class="cg-rtab' + (r === v.round ? ' on' : r < v.round ? ' past' : '') + '">' + (r === v.round ? (r === 3 ? tz('round.finale') : tz('round', { n: r })) : r === 3 ? crown() : r) + '</span>').join('') + '</div>' +
      (me ? '<span class="cg-score" title="' + tz('score') + '"><i>⭐</i><b>' + fmt(board ? me.score : me.before) + '</b></span>' : '') +
      '<button class="pk-guide-btn" data-act="cg-guide">' + tz('land.rules') + '</button></div>';
  }
  const qcard = (text, chip, key, tv) => '<div class="cg-qcard' + (tv ? ' tv' : '') + '" data-key="' + key + '">' + (chip ? '<em class="cg-qchip">' + chip + '</em>' : '') + '<p>' + esc(text) + '</p></div>';
  // the bottom row of a phone screen: its content in the middle, a free corner on the right for the react button
  const foot = (inner, cls) => '<div class="cg-foot' + (cls ? ' ' + cls : '') + '"><i class="cg-fsp"></i><div class="cg-fc">' + (inner || '') + '</div><i class="fab-spot"></i></div>';
  // an avatar; when two players share an initial, both show two letters (the first one where their names differ)
  let AVK = '', AV2 = {};
  function av(n, cls) {
    const h = K().av(n, cls), two = AV2[n];
    return two ? h.replace(/>[^<>]*<\/span>$/, '><small class="cg-av2">' + esc(two) + '</small></span>') : h;
  }
  function avNames(v) {
    const names = (v.players || []).map(p => p.name), key = names.join('|');
    if (key === AVK) return; AVK = key; AV2 = {};
    const up = n => Array.from(String(n)).map(c => c.toUpperCase()), groups = {};
    names.forEach(n => { const f = up(n)[0]; (groups[f] = groups[f] || []).push(n); });
    Object.values(groups).filter(g => g.length > 1).forEach(g => {
      g.forEach(n => {
        const me = up(n); let i = 1;
        while (i < me.length && g.every(o => o === n || up(o)[i] === me[i])) i++;
        AV2[n] = me[0] + (Array.from(String(n))[i] || '').toLowerCase();
      });
    });
  }

  // who still has to act: everyone's face, ✓ when done
  function faces(v, tv, list, doneOf) {
    const l = list || v.players.filter(p => !p.gone).map(p => p.name);
    const isDone = doneOf || (n => v.beat || (v.players.find(p => p.name === n) || {}).done);
    return '<div class="cg-faces n' + l.length + (tv ? ' tv' : '') + '">' + l.map(n => '<span class="cg-face' + (isDone(n) ? ' ok' : '') + (n === v.me ? ' me' : '') + '"><span class="cg-fav">' + av(n, 'md') + (isDone(n) ? '<i class="cg-tick">✓</i>' : '') + '</span><b>' + esc(n) + '</b></span>').join('') + '</div>';
  }

  /* ---------- write ---------- */
  const todoOf = v => (v.mine || []).filter(x => !x.ans && !cg.sent[sk(v, x.p)]);
  function writeHTML(v) {
    const me = meOf(v), todo = todoOf(v);
    if (!me || !todo.length || v.beat) return waitWrite(v);
    const x = todo[0], k = v.mine.indexOf(x) + 1, n = v.mine.length, key = sk(v, x.p);
    if (cg.dkey !== key) { cg.dkey = key; cg.draft = ''; }
    const len = Array.from(cg.draft).length;
    return '<div class="cg-write">' + qcard(x.text, v.round === 3 ? crown() + ' ' + tz('write.finaleChip') : tz('write.prompt', { k, n }), 'q' + key) +
      '<div class="cg-in"><textarea id="cg-ans" data-key="cg-ans" maxlength="' + v.maxLen + '" rows="3" enterkeyhint="send" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="' + tz('write.ph') + '">' + esc(cg.draft) + '</textarea>' +
      '<div class="cg-inbar"><button class="cg-dice" data-act="cg-dice">🎲 ' + tz('write.stuck') + '</button><span class="cg-count' + (len > v.maxLen - 10 ? ' near' : '') + '" id="cg-count">' + len + '/' + v.maxLen + '</span></div></div>' +
      foot(faces(v), 'cg-wfaces') + '</div>';
  }
  function waitWrite(v) {
    const me = meOf(v), mine = (v.mine || []).map(x => ({ text: x.text, ans: x.ans || cg.sent[sk(v, x.p)] })).filter(x => x.ans);
    const left = v.players.filter(p => !p.gone && !p.done).length;
    return '<div class="cg-wwait">' + (me && mine.length ? '<div class="cg-mine"><h4>' + tz('write.mine') + '</h4>' + mine.map(x => '<p><small>' + esc(x.text) + '</small><b>' + esc(x.ans) + '</b></p>').join('') + '</div>' : '') +
      '<h4 class="cg-fh' + (v.beat || !left ? ' gone' : '') + '">' + tz('write.whoDone') + '</h4>' + foot(faces(v)) + '</div>';
  }

  /* ---------- the head-to-head ---------- */
  function bubble(v, m, d, tv, el) {
    const a = m.ans[d], picked = !tv && m.myVote === d, can = !tv && m.canVote, r = m.res;
    const tag = can ? 'button' : 'div';
    return '<' + tag + ' class="cg-bub b' + d + (picked ? ' picked' : '') + (a.mine && !tv ? ' mine' : '') + (can ? ' can' : '') + '" data-key="bub' + m.k + d + '"' + (can ? ' data-act="cg-vote" data-d="' + d + '"' : '') + '>' +
      '<span class="cg-btxt">' + esc(a.text) + '</span>' +
      '<span class="cg-btags">' + (a.auto ? '<em class="cg-auto">⏰ ' + tz('tag.timeUp') + '</em>' : a.dice ? '<em class="cg-auto">🎲</em>' : '') + (a.mine && !tv ? '<em class="cg-minetag">' + tz('tag.yours') + '</em>' : '') + '</span>' +
      (picked ? '<i class="cg-pick">' + img('vote-rose') + '</i>' : '') +
      (r ? fxLayer(v, m, d, tv, el) : '') + '</' + tag + '>';
  }
  // everything the show adds to a bubble, frozen once drawn (data-keep): delays are counted from the stage start
  function fxLayer(v, m, d, tv, el) {
    const r = m.res, t = r.t, k = 'cgfx' + v.game + '-' + v.round + '-' + m.k + d + (tv ? 't' : ''), lose = r.win >= 0 && r.win !== d, win = r.win === d;
    let h = '<span class="cg-fx" data-key="' + k + '" data-keep="' + k + '">';
    if (lose) h += '<i class="cg-veil" style="' + dl(t.splatAt - el) + '"></i>' + Array.from({ length: r.tomatoes }, (_, j) =>
      '<i class="cg-tom" style="--x:' + [93, 7, 94, 88, 6, 80][j] + '%;--y:' + [30, 80, 72, 8, 52, 92][j] + '%;--r:' + [-20, 25, -8, 40, 12, -35][j] + 'deg;' + dl(t.splatAt + j * 130 - el) + '">' + img('vote-tomato') + '</i>').join('');
    if (win) h += '<i class="cg-glow" style="' + dl(t.winnerAt - el) + '"></i><i class="cg-crown" style="' + dl(t.winnerAt + 150 - el) + '">' + crown() + '</i>';
    const mine = r.seq.map((x, i) => ({ who: x.who, d: x.d, at: ST().VOTE_LEAD + i * ST().VOTE_STEP })).filter(x => x.d === d);
    h += '<span class="cg-roses">' + mine.map(x => '<i class="cg-rose" style="' + dl(x.at - el) + '">' + img('vote-rose') + av(x.who, tv ? 'sm' : 'xs') + '</i>').join('') + '</span>';
    const at = r.jinx ? t.loserAt : win ? t.winnerAt : r.win < 0 ? t.winnerAt : t.loserAt;
    h += '<span class="cg-by' + (win ? ' win' : '') + '" style="' + dl(at - el) + '">' + av(r.authors[d], tv ? 'md' : 'sm') + '<b>' + who(v, r.authors[d]) + '</b><em>' + (r.pts[d] ? '+' + fmt(r.pts[d]) : '0') + '</em></span>';
    return h + '</span>';
  }
  // between the bubbles: the VS splash; in the show the laugh meter fills from both sides as the votes land, and the banner
  function duelMid(v, m, tv, el) {
    const r = m.res, vs = '<span class="cg-vs">' + img('fx-vs') + '</span>';
    if (!r) return '<div class="cg-mid" data-key="mid-v' + m.k + '">' + vs + '</div>';
    const k = 'cgmid' + v.game + '-' + v.round + '-' + m.k + (tv ? 't' : ''), t = r.t, n = r.seq.length || 1;
    const seg = d => r.seq.map((x, i) => x.d === d ? '<i class="cg-seg s' + d + '" style="--s:' + (100 / n).toFixed(3) + '%;' + dl(ST().VOTE_LEAD + i * ST().VOTE_STEP + 120 - el) + '"></i>' : '');
    const word = r.jinx ? tz('banner.jinx') : r.sweep ? tz('banner.bravo') : r.win < 0 && r.seq.length ? tz('banner.tie') : '';
    const wat = r.jinx ? 500 : t.splatAt + 150, sat = (r.jinx ? ST().JINX_AT : tv && r.sweep ? t.winnerAt : t.loserAt) - 350; // the big screen holds the Bravo splash through the loser's unmasking
    return '<div class="cg-mid show" data-key="' + k + '" data-keep="' + k + '">' + vs +
      (r.jinx ? '' : '<span class="cg-meter">' + seg(0).join('') + '<b class="cg-mgap"></b>' + seg(1).reverse().join('') + '</span>') +
      (word && tv && r.sweep ? '<i class="cg-burst" style="animation-delay:' + Math.round(wat - el) + 'ms,' + Math.round(sat - el) + 'ms"></i>' : '') +
      (word ? '<b class="cg-banner' + (r.jinx ? ' jinx' : r.sweep ? ' sweep' : ' tie') + '" style="animation-delay:' + Math.round(wat - el) + 'ms,' + Math.round(sat - el) + 'ms">' + word + (r.sweep ? '<small>+' + fmt(v.pts.sweep[v.round]) + '</small>' : r.jinx ? '<small>' + tz('banner.noPoints') + '</small>' : '') + '</b>' : '') + '</div>';
  }
  function matchHTML(v, tv) {
    const m = v.match, el = m.res ? since(v, v.stageAgo) : 0;
    const voted = n => v.beat || m.voted.indexOf(n) >= 0;
    const head = tz('duel', { k: m.k + 1, n: m.n }), show = v.stage === 'show';
    const row = show ? '' : m.voters.length ? faces(v, tv, m.voters, voted) : '<p class="cg-novote">' + tz('duel.noVoters') + '</p>';
    return '<div class="cg-match' + (tv ? ' tv' : '') + ' st-' + v.stage + '">' +
      (tv ? '<div class="cg-mhead"><em>' + head + '</em></div>' : '') + qcard(m.text, '', 'mq' + v.round + '-' + m.k, tv) +
      '<div class="cg-duel">' + bubble(v, m, 0, tv, el) + duelMid(v, m, tv, el) + bubble(v, m, 1, tv, el) + '</div>' +
      (tv ? row : foot(show ? '<em class="cg-flab">' + head + '</em>' : row)) + '</div>';
  }

  /* ---------- the board after a round ---------- */
  function boardHTML(v, tv) {
    const ps = v.players.slice(), el = since(v, v.stageAgo);
    const now = ps.slice().sort((a, b) => b.score - a.score || a.seat - b.seat), old = ps.slice().sort((a, b) => b.before - a.before || a.seat - b.seat);
    const k = 'cgbd' + v.game + '-' + v.round + (tv ? 't' : ''), SLIDE = 2300;
    const fresh = ps.every(p => p.before === ps[0].before); // everyone level before (round 1): a rank change would mean nothing, so no arrows
    return '<div class="cg-board' + (tv ? ' tv' : '') + '" data-key="' + k + '" data-keep="' + k + '" style="--n:' + ps.length + '">' +
      '<h3>' + (v.round === 2 ? tz('board.beforeFinale') : tz('board.after', { n: v.round })) + '</h3><ol>' + now.map((p, i) => {
        const o = old.indexOf(p), pos = now.findIndex(q => q.score === p.score) + 1, up = fresh ? 0 : old.findIndex(q => q.before === p.before) + 1 - pos;
        return '<li class="' + (p.name === v.me ? 'me' : '') + (pos === 1 && p.score > 0 ? ' lead' : '') + '" style="--i:' + i + ';--dy:' + (o - i) + ';' + dl(SLIDE - el) + '">' +
          '<span class="cg-bpos">' + pos + '</span>' + av(p.name, tv ? 'md' : 'sm') + '<b class="cg-bname">' + esc(p.name) + (tv && pos === 1 && p.score > 0 ? ' ' + crown() : '') + '</b>' +
          (up ? '<i class="cg-bmove ' + (up > 0 ? 'up' : 'dn') + '" style="' + dl(SLIDE + 800 - el) + '">' + (up > 0 ? '▲' : '▼') + Math.abs(up) + '</i>' : '') +
          (p.gain ? '<i class="cg-bgain" style="' + dl(600 + o * 120 - el) + '">+' + fmt(p.gain) + '</i>' : '') +
          '<em class="cg-btot"><span class="o" style="' + dl(1500 - el) + '">' + fmt(p.before) + '</span><span class="n" style="' + dl(1500 - el) + '">' + fmt(p.score) + '</span></em></li>';
      }).join('') + '</ol>' + (tv ? '' : foot('')) + '</div>';
  }

  /* ---------- the final ---------- */
  function finalGrid(v, tv) {
    const f = v.final, n = f.ans.length, res = f.res, el = res ? since(v, v.stageAgo) : 0, pick = f.myRoses || [];
    const can = !tv && v.stage === 'fvote' && !f.sent && !v.beat && v.inGame;
    return '<div class="cg-fgrid n' + n + (n > 5 ? ' two' : '') + (tv ? ' tv' : '') + '">' + f.ans.map(a => {
      const on = pick.indexOf(a.i) >= 0, tap = can && !a.mine, tag = tap ? 'button' : 'div';
      let fx = '', gold = '';
      if (res) {
        const j = res.seq.findIndex(x => x.i === a.i), x = res.seq[j], at = res.t.at[j], k = 'cgff' + v.game + '-' + a.i + (tv ? 't' : '');
        if (x.top) gold = '<i class="cg-fgold" style="' + dl(at + 900 - el) + '"></i>'; // gold only for the crowned card
        fx = '<span class="cg-fx" data-key="' + k + '" data-keep="' + k + '">' + '<i class="cg-fveil" style="' + dl(at - el) + '"></i>' +
          (x.top ? '<i class="cg-glow" style="' + dl(at + 900 - el) + '"></i><i class="cg-crown" style="' + dl(at + 1000 - el) + '">' + crown() + '</i>' : '') +
          '<b class="cg-fcnt' + (x.roses ? '' : ' zero') + '" style="' + dl(at + 250 - el) + '">' + img('vote-rose') + '×' + x.roses + '</b>' +
          '<span class="cg-by' + (x.top ? ' win' : '') + '" style="' + dl(at + 650 - el) + '">' + av(x.who, tv ? 'md' : 'xs') + '<b>' + who(v, x.who) + '</b><em>' + (x.pts ? '+' + fmt(x.pts) : '0') + '</em></span></span>';
      }
      return '<' + tag + ' class="cg-fans' + (on ? ' on' : '') + (a.mine && !tv ? ' mine' : '') + (tap ? ' can' : '') + '" data-key="fa' + a.i + '"' + (tap ? ' data-act="cg-rose" data-i="' + a.i + '"' : '') + '>' + gold +
        '<span class="cg-ftxt">' + esc(a.text) + '</span>' + (a.mine && !tv ? '<em class="cg-minetag">' + tz('tag.yours') + '</em>' : a.auto ? '<em class="cg-auto">⏰</em>' : a.dice ? '<em class="cg-auto">🎲</em>' : '') +
        (on ? '<i class="cg-pick">' + img('vote-rose') + '</i>' : '') + fx + '</' + tag + '>';
    }).join('') + '</div>';
  }
  function finalHTML(v, tv) {
    const f = v.final, left = Math.max(0, f.R - (f.myRoses || []).length);
    const pips = !tv && v.stage === 'fvote' && v.inGame && !f.sent ? '<span class="cg-pips">' + Array.from({ length: f.R }, (_, i) => '<i class="' + (i < left ? 'on' : '') + '">' + img('vote-rose') + '</i>').join('') + '<b>' + tz('roses.left', { n: left }) + '</b></span>' : '';
    // one status line in the reveal (the bar has it); once your roses are in, the room's ticks
    const lab = v.stage === 'fvote' && (f.sent || v.beat) ? faces(v, false, null, n => v.beat || (v.players.find(p => p.name === n) || {}).done) : '';
    return '<div class="cg-final' + (tv ? ' tv' : '') + ' st-' + v.stage + '">' + qcard(f.text, '', 'fq' + v.game, tv) + finalGrid(v, tv) +
      (tv ? (v.stage === 'fvote' ? faces(v, tv, null, n => v.beat || (v.players.find(p => p.name === n) || {}).done) : '') : foot(pips || lab)) + '</div>';
  }

  /* ---------- intro ---------- */
  const roundName = v => (v.round === 3 ? crown() + ' ' + tz('round.grand') : tz('round', { n: v.round }));
  function introHTML(v, tv) {
    return '<div class="cg-intro' + (tv ? ' tv' : '') + '" data-key="in' + v.game + '-' + v.round + '">' + hostArt('talk', 'cg-ihost') +
      '<h2>' + roundName(v) + '</h2><p>' + tz('intro.' + v.round) + '</p>' + (tv ? '' : foot('')) + '</div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    cg.render = ctx.render; avNames(v);
    if (v.phase === 'over') { setTimeout(() => (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => fitEnd(v)), 0); return '<section class="pk-ph cg over' + (ARTON.bg ? ' artbg' : '') + '">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn cg-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true, tz('end.back')) + '</div></div></section>'; }
    armAuto(v);
    if (v.stage === 'write') setTimeout(() => { const ta = document.getElementById('cg-ans'); if (ta && document.activeElement !== ta && ta.value !== cg.draft) ta.value = cg.draft; }, 0);
    const st = v.stage;
    let body = '';
    if (st === 'intro') body = introHTML(v, false);
    else if (st === 'write') body = writeHTML(v);
    else if (st === 'vote' || st === 'show') body = matchHTML(v, false);
    else if (st === 'board') body = boardHTML(v, false);
    else if (st === 'fvote' || st === 'fshow') body = finalHTML(v, false);
    return '<section class="pk-ph cg st-' + st + (ARTON.bg ? ' artbg' : '') + '">' + top(v) + '<div class="cg-body">' + body + '</div><div class="pk-act">' + actions(v) + '</div></section>';
  }
  // the clock presses Send for you: a draft in the box is sent just before zero
  function armAuto(v) {
    clearTimeout(cg.autoT);
    if (v.stage !== 'write' || v.beat || v.ms == null || !todoOf(v).length) return;
    cg.autoT = setTimeout(() => { const ta = document.getElementById('cg-ans'), t = ta ? ta.value : cg.draft; if (t && t.trim()) { const b = document.querySelector('[data-act=cg-send]'); if (b) b.click(); } }, Math.max(0, (v.receivedAt || Date.now()) + v.ms - Date.now() - 900));
  }
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    // D12: the clock is a chip on the wait slot, or the ring on the button zero presses; its label is what zero does
    const clk = (zero, more) => v.ms != null && v.msTotal && !v.beat ? Object.assign({ end, total: v.msTotal, zero }, more || {}) : null;
    const wait = (t, lab) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn('<div class="pk-wait-row cg-wait"><span>' + t + '</span></div>', lab && clk(lab)) + '</div></div>';
    const st = v.stage;
    if (st === 'intro') return wait(v.round === 3 ? tz('bar.finaleSoon') : tz('bar.getReady'));
    if (st === 'write') {
      if (todoOf(v).length && !v.beat) return '<div class="pk-turn"><div class="pk-btns cols1"><button class="btn timed cg-send" data-act="cg-send"' + (cg.draft.trim() ? '' : ' data-empty="1"') + '>' + A.clock(clk(tz('bar.autoSend'), { ring: true, pending: true })) + '✍️ ' + tz('bar.send') + '</button></div></div>';
      const left = v.players.filter(p => !p.gone && !p.done).map(p => p.name);
      if (v.beat || !left.length) return wait(tz('bar.doneDuels'));
      return wait(left.length === 1 ? tz('bar.waitOne', { name: left[0] }) : tz('bar.waitMany', { n: left.length }), tz('bar.weAnswer'));
    }
    if (st === 'vote') {
      const m = v.match;
      if (v.beat) return wait(tz('bar.allVotes'));
      if (m.ans.some(a => a.mine)) return wait(tz('bar.onStage'), tz('bar.votesLock'));
      if (!m.canVote) return wait(tz('bar.roomVoting'), tz('bar.votesLock'));
      return wait(m.myVote === null ? tz('bar.tapFav') : tz('bar.voted'), tz('bar.votesLock'));
    }
    if (st === 'show') { const m = v.match; return wait(m.k + 1 < m.n ? tz('bar.nextDuel', { k: m.k + 2, n: m.n }) : tz('bar.nextScores')); }
    if (st === 'board') return wait(v.round === 1 ? tz('bar.nextRound2') : tz('bar.nextFinale'));
    if (st === 'fvote') {
      const f = v.final;
      if (v.beat) return wait(tz('bar.allRoses'));
      if (!f.sent) return '<div class="pk-turn"><div class="pk-btns cols1"><button class="btn timed" data-act="cg-sendr"' + ((f.myRoses || []).length >= f.R ? '' : ' disabled') + '>' + A.clock(clk(tz('bar.rosesLock'), { ring: true, pending: true })) + '<span class="cg-blab">' + img('vote-rose', 'cg-bico') + tz('bar.throw') + '</span>' + '</button></div></div>';
      const left = v.players.filter(p => !p.gone && !p.done).length;
      return wait(tz('bar.thrown', { n: left }), tz('bar.rosesLock'));
    }
    if (st === 'fshow') return wait(tz('bar.nextResults'));
    return '';
  }

  // the end is one screen: the highlights show open; if they push past the bar, first tighten the rows, then fold them into the one-row button
  // (the level is remembered for this game: 0 open, 1 tight, 2 folded)
  const fitLvl = k => cg.endFit && cg.endFit.k === k ? cg.endFit.lvl : 0;
  function fitEnd(v) {
    const k = 'cgend' + v.game, end = document.querySelector('.pk-ph.cg .cg-end'), box = end && end.querySelector('.cg-hlbox'), act = document.querySelector('.pk-ph.cg .pk-act'), sc = end && end.parentElement;
    if (!box || getComputedStyle(end).display !== 'flex' || (cg.endFit && cg.endFit.k === k && cg.endFit.done)) return; // measure only once the game's CSS is in
    const over = () => box.offsetTop + box.offsetHeight > (act ? act.getBoundingClientRect().top : innerHeight) - end.getBoundingClientRect().top - 6 || end.scrollHeight > end.clientHeight + 1 || (sc && sc.scrollHeight > sc.clientHeight + 1);
    let lvl = fitLvl(k);
    const spare = () => (act ? act.getBoundingClientRect().top : innerHeight) - end.getBoundingClientRect().top - (box.offsetTop + box.offsetHeight);
    if (lvl === 0 && spare() > 60) { end.classList.add('roomy'); if (over()) end.classList.remove('roomy'); else lvl = -1; }
    if (lvl < 1 && over()) { lvl = 1; end.classList.remove('roomy'); end.classList.add('tight'); }
    if (lvl < 2 && over()) { lvl = 2; box.classList.add('fold'); }
    cg.endFit = { k, lvl, done: true };
  }

  /* ---------- rules ---------- */
  function phoneModal() {
    if (cg.guide) return '<div class="modal-bg" data-act="cg-guide"><div class="modal cg-modal"><div class="cg-mscroll"><h3>🎤 ' + tz('name') + '</h3>' + rules() + '</div><button class="btn ghost cg-close" data-act="cg-guide">' + tz('close') + '</button></div></div>';
    return '';
  }
  function rules() {
    return '<div class="pk-rules cg-rules">' + (ARTON.cover ? '<img class="rules-cover" src="' + ART + 'scene.webp' + AV + '" alt="" onerror="this.remove()">' : '') +
      '<p>' + tz('rules.intro') + '</p>' + '<p>' + tz('rules.write') + '</p>' + '<p>' + tz('rules.duel') + '</p>' +
      '<div class="cg-rex"><span>' + img('vote-rose') + '<b>' + tz('rules.vote') + '</b></span><span><i>' + crown() + '</i><b>' + tz('rules.win') + '</b></span><span><i>💐</i><b>' + tz('rules.bravo') + '</b><small>' + tz('rules.bravoSub') + '</small></span></div>' +
      '<p>' + tz('rules.r2') + '</p>' + '<p>' + tz('rules.finale') + '</p>' + '<p>' + tz('rules.late') + '</p></div>';
  }
  // one option row of the waiting room (the shell's CardTable.optsRow is gone, so it lives here, like Odd One Out's)
  function optsRow(v, attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  function lobbyOptsHTML(v, attr) {
    const o = Object.assign({ writeSec: 90, voteSec: 20 }, v.cgOpts || {}), R = (k, l, list) => optsRow(v, attr, k, l, list, o), n = (v.claims || []).length, sec = x => tz('opt.sec', { n: x });
    const line = n >= 3 && n <= 10 ? '<p class="cg-lobline">' + tz('opt.line', { n }) + '</p>' : '<p class="cg-lobline">' + tz('opt.needs') + '</p>';
    return '<div class="pk-opts">' + line + R('writeSec', tz('opt.write'), [[60, sec(60)], [90, sec(90)], [120, tz('opt.min', { n: 2 })]]) + R('voteSec', tz('opt.vote'), [[15, sec(15)], [20, sec(20)], [30, sec(30)]]) + '</div>';
  }

  /* ---------- big screen ---------- */
  // the host in the corner: talking, laughing at the winner, shocked at a jinx, crowned at the end
  function host(v) {
    const st = v.stage, m = v.match;
    let pose = 'talk', k = 'h' + st, at = 0;
    if (st === 'show' && m && m.res) { pose = m.res.jinx ? 'shock' : 'laugh'; at = m.res.jinx ? 500 : m.res.t.winnerAt; k = 'h' + v.round + '-' + m.k; }
    else if (st === 'board') pose = 'laugh';
    else if (st === 'fshow' && v.final && v.final.res) { pose = 'crown'; const t = v.final.res.t; at = t.at[t.at.length - 1] + 900; k = 'hf' + v.game; }
    const el = since(v, v.stageAgo);
    if (!at) return '<div class="cg-host" data-key="hs-' + pose + '">' + hostArt(pose) + '</div>';
    return '<div class="cg-host" data-key="' + k + '" data-keep="' + k + '">' + '<span class="cg-hbase" style="' + dl(at - el) + '">' + hostArt('talk') + '</span><span class="cg-hpose" style="' + dl(at - el) + '">' + hostArt(pose) + '</span></div>';
  }
  function tvHTML(v) {
    avNames(v);
    if (v.phase === 'over') return '<main class="cg-tv over">' + bg() + endHTML(v, true) + '</main>';
    const st = v.stage, A = K();
    // D12: the clock plate in the reserved bottom-centre slot; writing and roses show how many are in
    const lab = { write: tz('tv.weAnswer'), vote: tz('bar.votesLock'), fvote: tz('bar.rosesLock') }[st], live = v.players.filter(p => !p.gone);
    const clock = A.tvClock(lab && v.ms != null && v.msTotal && !v.beat ? { end: (v.receivedAt || Date.now()) + v.ms, total: v.msTotal, zero: lab,
      scope: st === 'vote' ? 'round' : 'all', done: live.filter(p => p.done).length, of: live.length } : null);
    let body = '';
    if (st === 'intro') body = introHTML(v, true);
    else if (st === 'write') body = '<div class="cg-twrite">' + (v.round === 3 && v.final ? qcard(v.final.text, crown() + ' ' + tz('write.finaleChip'), 'tfq', true) : '<h2>' + tz('tv.writing') + '</h2><p class="cg-tsub">' + tz('tv.check') + '</p>') +
      '<h4 class="cg-fh">' + (v.beat ? tz('tv.allDone') : tz('write.whoDone')) + '</h4>' + faces(v, true) + '</div>';
    else if (st === 'vote' || st === 'show') body = matchHTML(v, true);
    else if (st === 'board') body = boardHTML(v, true);
    else if (st === 'fvote' || st === 'fshow') body = finalHTML(v, true);
    return '<main class="cg-tv st-' + st + '">' + bg() + '<div class="cg-tround">' + roundName(v) + '</div>' + host(v) + '<div class="cg-tin">' + body + clock + '</div></main>';
  }
  // the stage behind everything: the painted backdrop, or a CSS velvet curtain with a spotlight, a fringe and the boards
  const bg = () => ARTON.bg ? '<div class="cg-bg">' + img('bg') + '</div>' : '<div class="cg-bg ph"><i class="cg-cur l"></i><i class="cg-cur r"></i><i class="cg-val"></i></div>';

  /* ---------- the end: the crown, the ranking rolling in, the best lines ---------- */
  function story(v) {
    const lines = [];
    const canned = ST().FALLBACK || [];
    v.hist.forEach(h => h.a.forEach((a, d) => { if (a.auto || a.dice || canned.indexOf(a.text) >= 0 || !a.votes) return; const tot = h.final ? 0 : h.voters || 1;
      lines.push({ text: a.text, q: h.text, name: a.name, votes: a.votes, final: !!h.final, sweep: !h.final && h.sweep && h.win === d, key: (h.final ? a.votes * 1.2 : a.votes) + (tot && a.votes === tot ? 2 : 0) + h.round * 0.1 }); }));
    lines.sort((a, b) => b.key - a.key);
    const st = v.stats || {}, names = v.players.map(p => p.name);
    const most = k => { let best = 0, l = []; names.forEach(n => { const x = (st[n] || {})[k] || 0; if (x > best) { best = x; l = [n]; } else if (x === best && x > 0) l.push(n); }); return best && l.length <= 3 ? { l, n: best } : null; };
    return { best: lines[0] || null, sweeps: most('sweeps'), tomato: most('against'), roses: most('roses') };
  }
  function endHTML(v, tv) {
    const ranked = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.score - a.score), W = v.winners || [], n = ranked.length;
    const el = since(v, v.stageAgo), k = 'cgend' + v.game + (tv ? 't' : ''), sto = story(v);
    const names = W.map(x => who(v, x)), title = !names.length ? tz('end.curtain') : names.length > 1 ? tz('end.share', { list: names.slice(0, -1).join(tz('end.sep')), last: names[names.length - 1] })
      : W[0] === v.me ? tz('end.youWin') : tz('end.steals', { name: W[0] });
    const R0 = 1300, RS = 320, rows = '<ol class="cg-rank' + (n > 6 ? ' two' : '') + '" style="--rows:' + Math.ceil(n / 2) + '">' + ranked.map((p, i) => '<li class="' + (p.place === 1 ? 'first' : '') + (p.name === v.me ? ' me' : '') + '" style="' + dl(R0 + (n - 1 - i) * RS - el) + '">' +
      '<span class="cg-rpos">' + (p.place && p.place <= 3 ? rosette(p.place) : p.place) + '</span>' + av(p.name, tv ? 'md' : 'sm') + '<b>' + esc(p.name) + '</b><em>' + fmt(p.score) + '</em></li>').join('') + '</ol>';
    const after = R0 + n * RS + 300;
    const best = sto.best ? '<div class="cg-best" style="' + dl(after - el) + '"><h4>' + tz('end.best') + '</h4><small>' + esc(sto.best.q) + '</small><p>“' + esc(sto.best.text) + '”</p><span>' + av(sto.best.name, 'xs') + '<b>' + esc(sto.best.name) + '</b> · ' + tz(sto.best.final ? 'end.roses' : 'end.votes', { n: sto.best.votes }) + (sto.best.sweep ? ' · 💐 ' + tz('end.bravo') : '') + '</span></div>' : '';
    const hl = [];
    if (sto.sweeps) hl.push('<li><span>💐 ' + tz('end.mostBravos') + '</span><b>' + sto.sweeps.l.map(esc).join(tz('end.sep')) + '</b><small>' + tz('end.bravos', { n: sto.sweeps.n }) + '</small></li>');
    if (sto.tomato) hl.push('<li class="tom"><span>' + img('vote-tomato') + ' ' + tz('end.mostTomatoes') + '</span><b>' + sto.tomato.l.map(esc).join(tz('end.sep')) + '</b><small>' + tz('end.tomatoes', { n: sto.tomato.n }) + '</small></li>');
    const dupe = sto.roses && sto.best && sto.best.final && sto.roses.l.length === 1 && sto.roses.l[0] === sto.best.name && sto.roses.n === sto.best.votes;
    if (sto.roses && !dupe) hl.push('<li><span>' + img('vote-rose') + ' ' + tz('end.finaleRoses') + '</span><b>' + sto.roses.l.map(esc).join(tz('end.sep')) + '</b><small>' + tz('end.roses', { n: sto.roses.n }) + '</small></li>');
    // the phone lists the highlights open and folds them into one row only when the end would not fit one screen (fitEnd); the big screen lists them
    const hlH = !hl.length ? '' : tv ? '<ul class="cg-hl" style="' + dl(after + 500 - el) + '">' + hl.join('') + '</ul>'
      : '<div class="cg-hlbox' + (fitLvl('cgend' + v.game) > 1 ? ' fold' : '') + '" style="' + dl(after + 500 - el) + '"><button class="cg-hlbtn" data-act="cg-hl">✨ ' + tz('end.hl') + ' <i>▾</i></button><ul class="cg-hl">' + hl.join('') + '</ul></div>';
    const sub = v.why === 'host' ? tz('end.early') : v.why === 'empty' ? tz('end.empty') : '';
    const head = '<div class="cg-endhead"><span class="cg-endart"><i class="cg-rays"></i>' + img('trophy', 'cg-trophy') + hostArt('crown', 'cg-ecrown') + '</span><div><h2>' + title + '</h2>' + (sub ? '<p class="cg-endsub">' + sub + '</p>' : '') + '</div>' + (tv ? '' : '<i class="fab-spot end-ok"></i>') + '</div>';
    const wrap = '<div class="cg-end' + (tv ? ' tv' : fitLvl(k) > 0 ? ' tight' : fitLvl(k) < 0 ? ' roomy' : '') + '" data-key="' + k + '" data-keep="' + k + '" style="--el:' + Math.round(el) + 'ms">';
    if (tv) return wrap + '<div class="cg-endl">' + head + rows + '</div><div class="cg-endr">' + best + hlH + '</div></div>';
    return wrap + head + rows + best + hlH + '</div>';
  }

  /* ---------- moments: sound, shakes, splashes ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const base = tv ? '.cg-tv' : '.pk-ph.cg';
    evs.forEach(e => {
      if (e.type === 'round') { if (loud) A.sfx('gong', 0.6); }
      else if (e.type === 'write') { if (!tv) { A.sfx('yourturn', 0.7); buzz([60, 40, 60]); } else A.sfx('turn', 0.5); }
      else if (e.type === 'answered') { if (tv) A.sfx('blip', 0.4); }
      else if (e.type === 'vote') { if (loud) A.sfx(e.jinx ? 'boing' : 'flick', 0.6); }
      else if (e.type === 'voted') { if (tv) A.sfx('tick', 0.4); }
      else if (e.type === 'show') {
        const t = ST().showTimes(e.n, e.jinx), mineD = e.authors.indexOf(v.me), mine = !tv && mineD >= 0;
        if (e.jinx) {
          at(500, () => { if (loud || mine) A.sfx('boing', 0.8); if (CT) CT.slam(base + ' .cg-banner', 2); });
          at(t.loserAt, () => { if (loud || mine) A.sfx('flip', 0.6); });
          return;
        }
        for (let i = 0; i < e.n; i++) at(ST().VOTE_LEAD + i * ST().VOTE_STEP + 260, () => { if (loud) A.sfx('chip', 0.45); });
        if (e.win >= 0 && e.nv[e.win] > e.nv[1 - e.win]) at(t.splatAt, () => { if (loud || (mine && mineD !== e.win)) A.sfx('splat', 0.8); if (mine && mineD !== e.win) buzz([120]); });
        if (e.sweep) at(t.splatAt + 160, () => { if (loud || mine) { A.sfx('crackers', 0.6); A.sfx('shout', 0.6); } if (CT) { CT.slam(base + ' .cg-banner', 2); if (tv || !quiet) CT.shake(2, false); } });
        else if (e.win < 0 && e.n) at(t.splatAt + 160, () => { if (loud) A.sfx('knock', 0.6); });
        if (e.win >= 0) at(t.loserAt, () => { if (loud) A.sfx('flip', 0.6); });
        at(t.winnerAt, () => {
          if (loud || mine) { A.sfx('flip', 0.6); A.sfx(e.win >= 0 ? 'pow' : 'knock', 0.8); if (e.win >= 0) A.sfx('laugh', e.sweep ? 0.9 : 0.6); }
          if (e.win >= 0) {
            if (CT) CT.slam(document.querySelectorAll(base + ' .cg-bub')[e.win], e.sweep ? 2 : 1);
            if (mine && mineD === e.win) { A.sfx('win', 0.8); buzz([80, 40, 160]); }
            if (tv && e.sweep && CT) CT.confetti(70);
          }
        });
      }
      else if (e.type === 'board') { if (loud) A.sfx('chips', 0.6); at(2400, () => { if (loud) A.sfx('turn', 0.4); }); }
      else if (e.type === 'fvote') { if (!tv) { A.sfx('yourturn', 0.6); buzz([50]); } else A.sfx('turn', 0.5); }
      else if (e.type === 'sent') { if (tv) A.sfx('chip', 0.4); }
      else if (e.type === 'fshow') {
        const t = ST().fshowTimes(e.n);
        t.at.forEach((ms, j) => { at(ms + 250, () => { if (loud) A.sfx(j >= e.n - 3 ? 'pow' : 'chip', 0.55); }); at(ms + 650, () => { if (loud) A.sfx('flip', 0.5); }); });
        at(t.at[e.n - 1] + 950, () => { if (loud || (e.top || []).indexOf(v.me) >= 0) { A.sfx('crackers', 0.7); A.sfx('win', 0.8); } if (CT && (tv || (e.top || []).indexOf(v.me) >= 0)) CT.confetti(90); });
      }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0, n = v.players.length;
        for (let i = 0; i < n; i++) at(1300 + i * 320, () => { if (loud) A.sfx(i === n - 1 ? 'pow' : 'tick', 0.5); });
        at(1300 + n * 320, () => { if (loud || won) { A.sfx('crackers', 0.8); A.sfx('win', 0.8); } if (CT && (tv || won)) CT.confetti(120); if (won) buzz([100, 50, 100, 50, 300]); });
      }
    });
  }

  /* ---------- taps ---------- */
  function shakeEl(el) { if (!el) return; el.classList.remove('cg-nope'); void el.offsetWidth; el.classList.add('cg-nope'); }
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'cg-guide') { cg.guide = !cg.guide; ctx.render(); return; }
    if (a === 'cg-hl') { const b = el.closest('.cg-hlbox'); if (b) b.classList.toggle('open'); return; }
    if (!v || v.phase !== 'play') return;
    if (a === 'cg-dice') {
      const L = ST().FALLBACK, ta = document.getElementById('cg-ans'), x = todoOf(v)[0];
      let t = x && x.dice && !(ta && ta.value === x.dice) ? x.dice : L[Math.floor(Math.random() * L.length)];
      if (ta && L.length > 1) while (t === ta.value) t = L[Math.floor(Math.random() * L.length)];
      cg.draft = t; cg.diceText = t; if (ta) { ta.value = t; ta.dispatchEvent(new Event('input', { bubbles: true })); }
      K().sfx('rattle', 0.5); if (ta) ta.focus(); return;
    }
    if (a === 'cg-send') {
      const ta = document.getElementById('cg-ans'), t = ((ta && ta.value.trim()) ? ta.value : cg.draft).trim(), x = todoOf(v)[0];
      if (!x) return;
      if (!t) { shakeEl(ta && ta.closest('.cg-in')); K().sfx('nope', 0.4); return; }
      cg.sent[sk(v, x.p)] = t; cg.draft = ''; if (ta) ta.value = '';
      K().sfx('snap', 0.6); flyUp(document.querySelector('.cg-in'));
      const dice = !!cg.diceText && t === cg.diceText.trim(); cg.diceText = '';
      ctx.send(x.p === 'f' ? { type: 'answer', text: t, dice } : { type: 'answer', p: x.p, text: t, dice }); ctx.render(); return;
    }
    if (a === 'cg-vote') {
      const d = +el.dataset.d; if (v.match && v.match.myVote === d) return;
      K().sfx('chip', 0.6); roseFly(el); ctx.send({ type: 'vote', pick: d }); return;
    }
    if (a === 'cg-rose') {
      const f = v.final, i = +el.dataset.i, on = (f.myRoses || []).indexOf(i) >= 0;
      if (!on && (f.myRoses || []).length >= f.R) { shakeEl(document.querySelector('.cg-pips')); K().sfx('nope', 0.4); return; }
      K().sfx(on ? 'tick' : 'chip', 0.6); if (!on) roseFly(el); ctx.send({ type: 'rose', i }); return;
    }
    if (a === 'cg-sendr') { K().sfx('snap', 0.6); ctx.send({ type: 'send' }); }
  }
  // a rose flies from the bottom of the screen (your hand) onto what you picked
  function roseFly(el) {
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const f = document.createElement('div'); f.className = 'cg-fly'; f.innerHTML = img('vote-rose');
    document.body.appendChild(f);
    const x0 = innerWidth / 2, y0 = innerHeight - 40, x1 = r.left + r.width - 26, y1 = r.top + 22;
    f.animate([{ transform: 'translate(' + (x0 - 22) + 'px,' + (y0 - 22) + 'px) scale(.6) rotate(-40deg)', opacity: 0.4 }, { transform: 'translate(' + ((x0 + x1) / 2 - 22) + 'px,' + (Math.min(y0, y1) - 60) + 'px) scale(1.15) rotate(10deg)', opacity: 1, offset: 0.55 },
      { transform: 'translate(' + (x1 - 22) + 'px,' + (y1 - 22) + 'px) scale(.8) rotate(0)', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.25,.9,.35,1)' }).onfinish = () => f.remove();
  }
  // a sent answer lifts off the box
  function flyUp(box) {
    if (!box) return; const r = box.getBoundingClientRect(); if (!r.width) return;
    const f = document.createElement('div'); f.className = 'cg-sentfly'; f.textContent = '✓ ' + tz('write.sent'); Object.assign(f.style, { left: (r.left + r.width / 2) + 'px', top: (r.top + r.height / 2) + 'px' });
    document.body.appendChild(f); setTimeout(() => f.remove(), 900);
  }
  // the text box: keep the draft, a live counter, Enter sends; the bar rides on the phone keyboard while typing
  (function wire() {
    if (typeof document === 'undefined') return;
    document.addEventListener('input', e => {
      if (!e.target || e.target.id !== 'cg-ans') return;
      const mx = e.target.maxLength > 0 ? e.target.maxLength : 60;
      if (Array.from(e.target.value).length > mx) e.target.value = Array.from(e.target.value).slice(0, mx).join('');
      cg.draft = e.target.value; const n = Array.from(cg.draft).length, c = document.getElementById('cg-count');
      if (c) { c.textContent = n + '/' + e.target.maxLength; c.classList.toggle('near', n > e.target.maxLength - 10); }
      const b = document.querySelector('[data-act=cg-send]'); if (b) { if (cg.draft.trim()) b.removeAttribute('data-empty'); else b.setAttribute('data-empty', '1'); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'cg-ans') { e.preventDefault(); const b = document.querySelector('[data-act=cg-send]'); if (b) b.click(); } });
    const kb = () => {
      const ta = document.getElementById('cg-ans'), on = !!ta && document.activeElement === ta, vv = window.visualViewport;
      const h = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
      document.body.classList.toggle('cg-typing', on); document.body.classList.toggle('cg-kb', on && h > 80);
      document.body.style.setProperty('--cg-kb', (on && h > 80 ? h : 0) + 'px');
    };
    if (window.visualViewport) { visualViewport.addEventListener('resize', kb); visualViewport.addEventListener('scroll', kb); }
    document.addEventListener('focusin', () => setTimeout(kb, 60)); document.addEventListener('focusout', () => setTimeout(kb, 60));
  })();

  const UI = window.ZingersUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { cg.rerender = rerender; const L0 = cg.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); cg.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording: the first phone types its answers letter by letter and taps what it votes for
    recGap: 1500,
    recGapFor: (S, m) => (m.type === 'answer' ? 2400 + String(m.text || '').length * 45 : m.type === 'rose' ? 900 : 1500),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.cg ' + s);
      if (m.type === 'answer') {
        const ta = document.getElementById('cg-ans'); if (!ta) return false;
        const t = m.text; let i = 0; ta.focus();
        const iv = setInterval(() => { i += 2; ta.value = t.slice(0, i); ta.dispatchEvent(new Event('input', { bubbles: true }));
          if (i >= t.length) { clearInterval(iv); setTimeout(() => { const b = q('[data-act=cg-send]'); if (b) b.click(); ta.blur(); }, 450); } }, 60);
        return true;
      }
      if (m.type === 'vote') { const b = q('[data-act=cg-vote][data-d="' + m.pick + '"]'); if (b) { b.click(); return true; } return false; }
      if (m.type === 'rose') { const b = q('[data-act=cg-rose][data-i="' + m.i + '"]'); if (b) { b.click(); return true; } return false; }
      if (m.type === 'send') { const b = q('[data-act=cg-sendr]'); if (b && !b.disabled) { b.click(); return true; } return false; }
      return false;
    }
  };
})();
