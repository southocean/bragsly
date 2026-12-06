/* Odd One Out: the phone and the big screen. A Venetian masquerade ball: candlelight, gold and crimson masks.
   Phone: your secret word (hold the sealed invitation to read it, any time), then the round: who is describing (you: Done),
   the vote (tap a face), the one unmasked turned over (role only, never the word), the last guess, the end with every word.
   The table (everyone, in speaking order: the mic on the speaker, a tick on who has spoken, a red X on who is out) is the
   phone's main view. Big screen: the ballroom; everyone as a ring of seats, the speaker lit, the votes flying in, the reveal.
   The shell routes data-act="sp-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const W = () => window.OddOneWords;
  const ART = 'art/oddone/', AV = '?v=5';
  // The art switch. Until the masquerade art is drawn (art/oddone/WISHLIST.md) every picture is a CSS/SVG placeholder.
  // Drop the .webp into art/oddone/ and flip its name to true here.
  const REAL = { back: true, civ: true, oddone: true, blank: true, caught: true, escape: true, bg: true, cover: true };
  const img = (n, cls, extra) => '<img class="' + (cls || '') + '" src="' + ART + n + '.webp' + AV + '" alt=""' + (extra || '') + ' draggable="false">';
  // a Venetian eye mask (evenodd: the eye holes are cut out); the Odd One Out's has a plume, the Blank Mask is bare
  const mask = kind => '<svg class="oo-mask ' + kind + '" viewBox="0 0 120 72" aria-hidden="true">' +
    (kind === 'oddone' ? '<path class="pl" d="M96 22 C 104 4, 116 -2, 119 2 C 114 8, 108 16, 100 26 Z"/><path class="pl2" d="M99 24 C 102 12, 108 6, 112 4"/>' : '') +
    '<path class="m" fill-rule="evenodd" d="M8 30 C 16 14, 44 12, 60 24 C 76 12, 104 14, 112 30 C 115 46, 100 60, 82 58 C 72 57, 66 49, 60 49 C 54 49, 48 57, 38 58 C 20 60, 5 46, 8 30 Z M27 34 a11 7 0 1 0 22 0 a11 7 0 1 0 -22 0 Z M71 34 a11 7 0 1 0 22 0 a11 7 0 1 0 -22 0 Z"/>' +
    (kind !== 'blank' ? '<path class="tr" d="M14 28 C 24 18, 46 18, 60 28 C 74 18, 96 18, 106 28"/><circle class="gem" cx="60" cy="20" r="3.2"/>' : '') + '</svg>';
  const SEAL = '<i class="oo-seal">' + mask('seal') + '</i>';
  const PH = {
    back: () => '<span class="oo-inv">' + SEAL + '</span>',
    civ: () => mask('civ'), oddone: () => mask('oddone'), blank: () => mask('blank'),
    caught: () => mask('oddone') + '<i class="oo-crack"></i>',
    escape: () => '<i class="oo-moon"></i>' + mask('oddone')
  };
  const art = (n, cls) => REAL[n] ? img(n, cls) : '<span class="oo-ph oo-' + n + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + (PH[n] ? PH[n]() : '') + '</span>';
  const sp = { peek: false, guide: false, endAsk: 0, born: {}, seen: 0, guess: '' };
  const born = key => { const t = sp.born[key] || (sp.born[key] = Date.now()); return Date.now() - t; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const you = (v, n) => (n === v.me ? 'You' : esc(n));
  // "Erik is an Odd One Out" / "You are a Guest"
  const A_ROLE = { civ: 'a Guest', oddone: 'an Odd One Out', blank: 'the Blank Mask' };
  const isRole = (v, n, role) => (n === v.me ? 'You are' : esc(n) + ' is') + ' <b>' + A_ROLE[role] + '</b>';
  const oddName = n => n > 1 ? n + ' Odd Ones Out' : '1 Odd One Out';
  const STEPS = [['desc', 'Describe'], ['vote', 'Vote'], ['out', 'Unmask']];
  const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="#2a1d05"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7" fill="none" stroke="#2a1d05" stroke-width="2.2" stroke-linecap="round"/></svg>'; // the speaker's badge
  const packIcon = id => { const k = W() && W().byId[id]; return k ? k.icon : '🎲'; };
  // the red X over someone unmasked: two hand-drawn strokes (drawn once, when they go out)
  const xMark = cls => '<svg class="sp-x' + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" aria-hidden="true"><path d="M18 20 L82 84"/><path d="M83 18 L17 82"/></svg>';
  // "Voted", stamped once on a seat (the stamp remembers when it first landed, so a re-render never replays it)
  function votedStamp(v, name, tv) { const ago = born('vs' + v.round + (v.revote ? 'r' : '') + name + (tv ? 't' : '')); return '<i class="sp-stampv' + (tv ? ' tv' : '') + '" style="animation-delay:-' + ago + 'ms">Voted</i>'; }

  /* ---------- pieces ---------- */
  function strip(v) {
    const st = v.stage === 'guess' ? 'out' : v.stage;
    // the topic: in full while reading the words; for someone out (no invitation on screen) just its icon, never a cut label
    const theme = !v.theme ? '' : v.stage === 'see' ? '<span class="sp-theme">' + packIcon(v.pack) + ' ' + esc(v.theme) + '</span>' : !v.meAlive ? '<span class="sp-theme ic" title="' + esc(v.theme) + '">' + packIcon(v.pack) + '</span>' : '';
    return '<div class="sp-strip"><span class="sp-round">' + (v.stage === 'see' ? 'Your word' : 'Round <b>' + v.round + '</b>') + '</span>' +
      (v.stage !== 'see' ? '<span class="sp-steps">' + STEPS.map(x => '<i class="' + (x[0] === st ? 'on' : '') + '">' + x[1] + '</i>').join('') + '</span>' : '') +
      theme + '<button class="pk-guide-btn" data-act="sp-guide">Rules</button></div>'; // mid-game the topic sits on your invitation (the strip is full)
  }
  // your word: the sealed invitation; hold it (or tap on desktop) to read. Big while reading the words, a slim one-line row after.
  function secret(v, big) {
    const topic = v.theme ? packIcon(v.pack) + ' ' + esc(v.theme) : '';
    if (!big) {
      const word = v.iAmBlank ? '<b class="sp-w blank">Blank Mask</b> · no word, bluff along' : 'Your word: <b class="sp-w">' + esc(v.myWord || '') + '</b>';
      return '<div class="sp-secret slim' + (sp.peek ? ' open' : '') + '" data-act="sp-peek"><div class="sp-env">' + art('back') + '</div>' +
        '<span class="sp-hold">🔒 Hold to read' + (topic ? ' · ' + topic : '') + '</span><span class="sp-word">' + word + '</span></div>';
    }
    const word = v.iAmBlank ? '<b class="sp-w blank">Blank Mask</b><small>You have no word. Listen, then bluff along!</small>' : '<small>Your word</small><b class="sp-w">' + esc(v.myWord || '') + '</b>';
    return '<div class="sp-secret big' + (sp.peek ? ' open' : '') + '" data-act="sp-peek">' +
      '<div class="sp-env">' + art('back') + '<span class="sp-hold">Hold to read your word</span></div>' +
      '<div class="sp-word">' + (v.iAmBlank ? art('blank', 'sp-wart') : '') + word + '</div></div>';
  }
  function roleCard(v, role, name, cls) {
    return '<div class="sp-rc ' + role + (cls ? ' ' + cls : '') + '">' + art(role) + '<span>' + v.roleNames[role] + '</span>' + (name ? '<b>' + esc(name) + '</b>' : '') + '</div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    sp.render = ctx.render;
    if (v.phase === 'over') return '<section class="pk-ph sp over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn sp-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true, 'Back to room') + '</div></div></section>';
    const me = v.players.find(p => p.name === v.me);
    // just unmasked (the reveal says who you were) or guessing: no "you are out" banner on top of it
    const justMe = (v.stage === 'out' || v.stage === 'guess') && v.out && v.out.name === v.me;
    let h = '<section class="pk-ph sp st-' + v.stage + '">' + strip(v);
    if (!me) h += '<p class="pk-watch">👀 You are watching this game</p>';
    else if (!v.meAlive && !justMe) h += '<p class="sp-dead">You are out (' + A_ROLE[v.myRole] + ') · watching the rest</p>';
    h += '<div class="sp-body">' + body(v) + '</div>';
    h += '<div class="pk-act">' + actions(v) + '</div>';
    return h + '</section>';
  }
  function body(v) {
    const me = v.players.find(p => p.name === v.me), st = v.stage;
    if (st === 'see') return (me ? secret(v, true) : '') + '<p class="sp-hint">Keep it secret! ' + (v.nSpy > 1 ? 'Two guests have' : 'One guest has') + ' a slightly different word: the <b>Odd One' + (v.nSpy > 1 ? 's' : '') + ' Out</b>' + (v.blank ? ', and one has no word at all: the <b>Blank Mask</b>' : '') + '. It could be you.</p>' + seenRow(v);
    let h = me && v.meAlive ? secret(v, false) : '';
    if (st === 'desc') {
      // one line, only when it is you (someone else speaking: their tile is lit and the bottom line says it)
      if (v.speaker && v.speaker === v.me) h += '<p class="sp-head me">🎙️ <b>Your turn!</b> One short sentence</p>';
      h += table(v);
    } else if (st === 'vote') h += voteGrid(v);
    else if (st === 'out' || st === 'guess') h += outHTML(v, false);
    return h;
  }
  // who has read their word: a tick on everyone ready, the rest dimmed
  function seenRow(v) {
    const n = v.players.filter(p => p.seen).length;
    return '<div class="sp-seen"><small>Ready <b>' + n + '/' + v.players.length + '</b></small><div>' + v.players.map(p => '<span data-key="sn-' + esc(p.name) + '" class="sp-avw' + (p.seen ? ' ok' : '') + '">' + K().av(p.name, 'sm') + (p.seen ? '<i class="sp-ok">✓</i>' : '') + '</span>').join('') + '</div></div>';
  }
  // the table: everyone alive in this round's speaking order, then who is out (with the X and their role)
  function table(v) {
    const outs = v.players.filter(p => !p.alive), list = v.order.map(n => v.players.find(p => p.name === n)).filter(Boolean).concat(outs);
    return '<ol class="sp-table n' + Math.min(list.length, 12) + '">' + list.map(p => {
      const i = v.order.indexOf(p.name), now = p.name === v.speaker, done = p.alive && p.spoken;
      const st = !p.alive ? '<span class="sp-tag ' + p.role + '">' + v.roleNames[p.role] + '</span>' : now ? '<span class="sp-st now">Speaking</span>' : done ? '<span class="sp-st done">Done</span>' : '<span class="sp-st">#' + (i + 1) + '</span>';
      return '<li data-key="t-' + esc(p.name) + '" class="sp-seatp' + (now ? ' now' : '') + (done ? ' done' : '') + (!p.alive ? ' out' : '') + (p.name === v.me ? ' me' : '') + '">' +
        '<span class="sp-avw">' + K().av(p.name, 'sm') + (!p.alive ? xMark() : '') + '</span><span class="sp-nm"><b>' + you(v, p.name) + '</b>' + st + '</span>' +
        (now ? '<i class="sp-mic">' + MIC + '</i>' : done ? '<i class="sp-ok">✓</i>' : '') + '</li>'; // the badge sits in the tile's corner, clear of the face
    }).join('') + '</ol>';
  }
  // who voted for whom: each pick with its voters' faces, most votes first ("Erik ← Sofia Marco Amara")
  function story(board, v) {
    const keys = Object.keys(board || {}).filter(t => board[t].length).sort((a, b) => board[b].length - board[a].length);
    if (!keys.length) return '';
    // names, not initials: Marco and Mateo would both be an orange M
    return '<div class="sp-story">' + keys.map(t => '<div class="sp-sv">' + K().av(t, 'xs') + '<b>' + you(v, t) + '</b><em>' + board[t].length + '</em><i>←</i><span class="sp-voters">' + board[t].map(a => you(v, a)).join(', ') + '</span></div>').join('') + '</div>';
  }
  function voteGrid(v) {
    const can = v.meAlive && !v.hold, list = v.players.filter(p => p.alive && p.name !== v.me);
    return '<p class="sp-vq">' + (v.revote ? 'Tie! Revote between <b>' + v.revote.map(esc).join('</b> and <b>') + '</b>' : 'Who is the Odd One Out? Tap a face') + '</p>' +
      (v.revote && v.tieBoard ? story(v.tieBoard, v) : '') +
      '<div class="sp-vgrid n' + Math.min(list.length, 12) + '">' + list.map(p => { const off = v.revote && v.revote.indexOf(p.name) < 0, on = v.myVote === p.name;
        return '<button data-key="v-' + esc(p.name) + '" class="sp-vote' + (on ? ' on' : '') + (off ? ' off' : '') + '"' + (can && !off ? ' data-act="sp-vote" data-n="' + esc(p.name) + '"' : ' disabled') + '>' + K().av(p.name, 'md') + '<b>' + esc(p.name) + '</b>' + (p.voted ? votedStamp(v, p.name) : '<i class="sp-stampv ph"></i>') + (on ? '<em class="sp-pin">🎯</em>' : '') + '</button>'; }).join('') +
        v.players.filter(p => !p.alive).map(p => '<div data-key="vo-' + esc(p.name) + '" class="sp-vote gone"><span class="sp-avw">' + K().av(p.name, 'md') + xMark() + '</span><b>' + esc(p.name) + '</b><span class="sp-tag ' + p.role + '">' + v.roleNames[p.role] + '</span></div>').join('') + '</div>';
  }
  function outHTML(v, tv) {
    const o = v.out; if (!o) return '';
    if (!o.name) return '<div class="sp-out none' + (tv ? ' tv' : '') + '"><p class="sp-big">' + (o.why === 'tie' ? 'Another tie' : 'No votes') + '</p><p>Nobody is unmasked. Next round!</p>' + (tv ? '' : story(o.board, v)) + '</div>';
    const g = v.guess, gIcon = o.role === 'oddone' ? '🎭' : '⚪', who = you(v, o.name);
    return '<div class="sp-out ' + o.role + (tv ? ' tv' : '') + '" style="--ago:-' + born('out' + v.round + o.name + (tv ? 't' : '')) + 'ms">' +
      '<div class="sp-flip"><div class="sp-fb">' + art('back') + '</div><div class="sp-ff">' + roleCard(v, o.role, null) + '</div><i class="sp-stamp-out">' + (o.role === 'civ' ? 'Wrong mask!' : 'Unmasked!') + '</i></div>' +
      '<p class="sp-big">' + isRole(v, o.name, o.role) + '</p>' +
      (g && g.who === o.name ? (g.text == null ? (v.stage === 'guess' ? '<p class="sp-gq">' + gIcon + ' ' + (o.name === v.me ? 'One guess left: the Guests’ word?' : tv ? who + ' gets one guess at the Guests’ word…' : 'One guess left…') + '</p>' : '<p class="sp-gq">' + gIcon + ' Time’s up, no guess</p>') : '<p class="sp-gq">' + gIcon + ' ' + who + ' guessed <q>' + esc(g.text) + '</q>: ' + (g.ok ? '<b>Right!</b>' : '<b class="no">Wrong!</b>') + '</p>') : '') +
      (tv ? '' : story(o.board, v)) + '</div>'; // the big screen draws the votes as arrows
  }
  function actions(v) {
    const A = K(), me = v.players.find(p => p.name === v.me);
    if (!me) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    // D12: the chip on the wait slot, or the ring on the button zero presses; the label says what zero does (no clock by default)
    const row = one => '<div class="pk-btns">' + one + '</div>'; // the table is on screen already: one wide button
    // every status line sits in the same 64 px dashed slot as the buttons, so the bottom never jumps
    const say = t => '<div class="pk-btns"><div class="pk-wait-row"><span>' + t + '</span></div></div>';
    const turn = (label, inner) => '<div class="pk-turn">' + A.clockIn(inner, label && v.ms != null && { end, total: v.total, zero: label, pending: true }) + '</div>';
    if (v.stage === 'see') {
      if (v.hold) return turn('', say('✓ Everyone has read their word'));
      const done = me.seen, late = v.players.filter(p => !p.seen).length;
      return turn('Describing starts', done ? say('Waiting for ' + late + ' guest' + (late === 1 ? '' : 's') + ' to read their word') : row('<button class="btn timed" data-act="sp-seen">👀 Seen it</button>'));
    }
    if (v.stage === 'desc') {
      if (!v.speaker) return turn('', say('✓ Everyone has spoken · the vote opens'));
      if (v.speaker === v.me) return turn('Next speaker', row('<button class="btn timed" data-act="sp-done">✓ Done</button>'));
      return turn('Next speaker', say(A.av(v.speaker, 'sm') + '<b>' + esc(v.speaker) + '</b> is describing'));
    }
    if (v.stage === 'vote') {
      if (v.hold) return turn('', say('🗳️ The votes are in…'));
      const lab = 'Votes counted', cnt = ' <small>' + v.nVoted + '/' + v.nVoters + '</small>';
      if (!v.meAlive) return turn(lab, say('Everyone is voting' + cnt));
      if (v.myVote !== undefined) return turn(lab, say(v.myVote ? '✓ Voted · tap another face to change' : '✓ You voted for nobody'));
      return turn(lab, say('Tap a face to vote' + cnt));
    }
    if (v.stage === 'guess') {
      if (v.guess && v.guess.who === v.me) return turn('Guess lost', '<div class="sp-guess"><input id="sp-guess" maxlength="40" placeholder="The Guests’ word is…" autocomplete="off" value="' + esc(sp.guess) + '"><button class="btn" data-act="sp-guessgo">Guess</button></div>');
      return turn('Guess lost', say(A.av(v.guess ? v.guess.who : '', 'sm') + '<b>' + esc(v.guess ? v.guess.who : '') + '</b> is guessing the word'));
    }
    if (v.stage === 'out') {
      const done = v.ready.indexOf(v.me) >= 0, late = v.players.filter(p => v.ready.indexOf(p.name) < 0).map(p => esc(p.name));
      return turn('Next round starts', done ? say('Waiting for ' + (late.length <= 2 ? late.join(' and ') : late.length + ' guests')) : row('<button class="btn timed" data-act="sp-next">▶ Next round</button>'));
    }
    return '';
  }

  // the word pack: the most important setting, so it comes first, as tiles
  function packs(cur, attr) {
    if (!W()) return '';
    const tile = (id, icon, name) => '<button class="sp-pack' + (cur === id ? ' on' : '') + '" ' + attr + '="gopts" data-arg="pack|' + id + '"><i>' + icon + '</i><b>' + name + '</b></button>';
    return '<div class="sp-packs"><span>Topic</span><div class="sp-pgrid">' + tile('all', '🎲', 'Mixed (secret)') + W().PACKS.map(k => tile(k.id, k.icon, k.name)).join('') + '</div></div>';
  }

  // one option row of the waiting room (the shell's CardTable helper is gone, so it lives here)
  function optsRow(v, attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }

  /* ---------- modals ---------- */
  function phoneModal(v) {
    if (sp.guide) return '<div class="modal-bg" data-act="sp-guide"><div class="modal sp-modal"><div class="sp-mscroll"><h3>🎭 Odd One Out</h3>' + rules() +
      (v.canEnd && v.phase === 'play' ? '<button class="btn ghost sp-endbtn" data-act="sp-endgame">' + (sp.endAsk ? 'Tap again to end the game' : 'End the game (host)') + '</button>' : '') + '</div><button class="btn ghost sp-close" data-act="sp-guide">Close</button></div></div>';
    return '';
  }
  // the cover: three masks in a row, one of them not like the others
  const cover = () => REAL.cover ? '<img class="rules-cover" src="' + ART + 'scene.webp' + AV + '" alt="" onerror="this.remove()">' : '<div class="rules-cover oo-cover" aria-hidden="true">' + mask('civ') + mask('oddone') + mask('civ') + '</div>';
  function rules() {
    return '<div class="pk-rules sp-rules">' + cover() +
      '<p><b>Odd One Out</b>. 4–12 players. Welcome to the masked ball: every guest gets a secret word on their phone. Most are <b>Guests</b> and share the same word (say, <q>Croissant</q>). The <b>Odd One Out</b> (one player, or two with 7+) gets a close but different word (<q>Pain au chocolat</q>). Nobody is told which they are!</p>' +
      '<p><b>Blank Mask</b> (optional, 6+ players): gets no word at all. Listen, then bluff.</p>' +
      '<p><b>Describe:</b> in turn, everyone says one short sentence about their word, out loud. Too clear and the Odd One Out catches on; too vague and you look suspicious.</p>' +
      '<p><b>Topic:</b> the host picks a topic (Animals, Food…). Everyone knows it, so the Odd One Out only has to bluff inside it. <q>Mixed</q> keeps the topic secret too.</p>' +
      '<p><b>Vote:</b> once everyone has spoken, vote for the guest you suspect. Whoever gets the most votes is unmasked: their <b>role</b> is shown, never their word (the same pair stays all game). A tie: revote between the tied; another tie: nobody is unmasked.</p>' +
      '<p><b>Last chance:</b> an unmasked Odd One Out may guess the Guests’ word: right, and their side wins at once. An unmasked Blank Mask may guess too: right, and they win alone.</p>' +
      '<p><b>Winning:</b> the Guests win once every Odd One Out and the Blank Mask are unmasked. The Odd One Out (with the Blank Mask) wins when only one Guest is left.</p></div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="sp-tv over">' + bg() + endHTML(v, true) + '</main>';
    const st = v.stage, A = K();
    // D12: one clock plate in the reserved bottom-centre slot (filled in at the end of the page); clock(label) records its label
    let tvc = null;
    const clock = (label, more) => { if (v.ms != null) tvc = Object.assign({ end: (v.receivedAt || Date.now()) + v.ms, total: v.total, zero: label }, more || {}); return ''; };
    let mid = '';
    if (st === 'see') mid = '<div class="sp-tmid"><div class="sp-tenv">' + art('back') + '</div><h2>' + (v.hold ? 'Everyone has read their word' : 'Everyone reads their secret word') + '</h2><p>' + oddName(v.nSpy) + (v.blank ? ' and 1 Blank Mask' : '') + ' hiding among the guests…</p>' + clock('Describing starts', { scope: 'all', done: v.players.filter(p => p.seen).length, of: v.players.length }) + '</div>';
    else if (st === 'desc' && !v.speaker) mid = '<div class="sp-tmid"><h2>Everyone has spoken</h2><p>The vote opens…</p></div>';
    else if (st === 'desc') mid = '<div class="sp-tmid"><div class="sp-tnow"><span class="sp-avw">' + K().av(v.speaker, 'xl') + '<i class="sp-mic big">' + MIC + '</i></span></div><h2>' + esc(v.speaker) + ' is describing</h2><p>One short sentence about their word</p>' + clock('Next speaker', { scope: 'turn', who: v.speaker }) + '</div>';
    else if (st === 'vote') mid = '<div class="sp-tmid"><h2>' + (v.hold ? 'The votes are in!' : v.revote ? 'Tie! Revote' : 'Vote!') + '</h2>' + (v.hold ? '' : '<p>' + (v.revote ? 'Only between ' + v.revote.map(esc).join(' and ') : 'Who is the Odd One Out?') + '</p>') + '<p class="sp-tvc">' + v.nVoted + ' / ' + v.nVoters + ' voted</p>' + clock('Votes counted', { scope: 'all', done: v.nVoted, of: v.nVoters }) + '</div>';
    else mid = '<div class="sp-tmid">' + outHTML(v, true) + clock(st === 'guess' ? 'Guess lost' : 'Next round starts', st === 'guess' && v.guess ? { scope: 'turn', who: v.guess.who } : { scope: 'round' }) + '</div>';
    return '<main class="sp-tv st-' + st + '">' + bg() + '<div class="sp-thead"><span>' + (st === 'see' ? 'Reading' : 'Round <b>' + v.round + '</b>') + '</span>' + (v.theme ? '<span class="sp-ttheme">' + packIcon(v.pack) + ' ' + esc(v.theme) + '</span>' : '') + '</div>' + ring(v) + mid + A.tvClock(tvc) + '</main>';
  }
  // the table: everyone on a rounded rectangle; the mic on the speaker, a tick on who has spoken, "Voted" stamps in the vote;
  // after the vote an arrow flies from every voter to their pick, and the one unmasked gets the red X
  const seatXY = (i, n) => { const a = Math.PI / 2 + (i / n) * Math.PI * 2, se = (c, k) => Math.sign(c) * Math.pow(Math.abs(c), k); return { x: 50 + se(Math.cos(a), .55) * 45, y: 50 + se(Math.sin(a), .55) * 43 }; };
  function ring(v) {
    const n = v.players.length, o = (v.stage === 'out' || v.stage === 'guess') && v.out ? v.out : null, cnt = {};
    if (o && o.board) Object.keys(o.board).forEach(t => { cnt[t] = o.board[t].length; });
    const ago = o ? born('arr' + v.round + (o.name || '-')) : 0;
    return '<div class="sp-ring">' + (o ? arrows(v, o, ago) : '') + v.players.map((p, i) => {
      const q = seatXY(i, n), isOut = o && o.name === p.name;
      const cls = (p.name === v.speaker ? ' now' : '') + (!p.alive ? ' out' : '') + (isOut ? ' justout' : '') + (v.stage === 'see' && p.seen ? ' voted' : '') + (v.stage === 'desc' && p.spoken ? ' spoke' : '');
      const badge = p.name === v.speaker ? '<i class="sp-mic">' + MIC + '</i>' : v.stage === 'desc' && p.spoken && p.alive ? '<i class="sp-ok">✓</i>' : '';
      const face = p.alive ? K().av(p.name, 'lg') : art(p.role || 'back', 'sp-dead-art');
      return '<div data-key="s-' + esc(p.name) + '" class="sp-seat' + cls + '" style="left:' + q.x.toFixed(1) + '%;top:' + q.y.toFixed(1) + '%">' +
        (cnt[p.name] ? '<em class="sp-vcnt" style="animation-delay:' + (1300 - ago) + 'ms">' + cnt[p.name] + '</em>' : '') +
        '<span class="sp-avw">' + face + badge + (!p.alive ? xMark(isOut ? 'late' : '') : '') + '</span>' +
        (v.stage === 'vote' && p.alive && p.voted ? votedStamp(v, p.name, true) : '') + '<b>' + esc(p.name) + '</b>' +
        (!p.alive ? '<small class="sp-tag ' + p.role + '">' + v.roleNames[p.role] + '</small>' : '') + '</div>';
    }).join('') + '</div>';
  }
  // the control point of a vote arrow: bowed out (away from the centre plate) far enough that the curve's middle clears the plate
  // (the plate is ~84x56 units of the 184x100 box, centred on 92,50); a quadratic's middle sits halfway to its control point
  function bow(x1, y1, x2, y2, nx, ny) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, HW = 45, HH = 31;
    const exit = (dx, dy) => { const tx = dx > 0 ? (92 + HW - mx) / dx : dx < 0 ? (92 - HW - mx) / dx : 1e9, ty = dy > 0 ? (50 + HH - my) / dy : dy < 0 ? (50 - HH - my) / dy : 1e9; return Math.max(0, Math.min(tx, ty)); };
    const inside = Math.abs(mx - 92) < HW && Math.abs(my - 50) < HH, dl = Math.hypot(mx - 92, my - 50);
    const cands = [[nx, ny], [-nx, -ny]].concat(dl > 1 ? [[(mx - 92) / dl, (my - 50) / dl]] : []);
    let best = null; cands.forEach(d => { const s = inside ? exit(d[0], d[1]) : 0; if (!best || s < best.s) best = { s, d }; });
    const out = dl > 1 ? [(mx - 92) / dl, (my - 50) / dl] : best.d, k = inside ? Math.min(90, best.s * 2 + 6) : 6;
    const d = inside ? best.d : out;
    return { cx: mx + d[0] * k, cy: my + d[1] * k };
  }
  // one tapered gold arrow per vote, drawn in a 184x100 box = the ring's shape on a 16:9 screen
  function arrows(v, o, ago) {
    const idx = nm => v.players.findIndex(p => p.name === nm), n = v.players.length, X = x => x * 1.84, list = [];
    Object.keys(o.board || {}).forEach(t => o.board[t].forEach(a => { if (idx(a) >= 0 && idx(t) >= 0) list.push([a, t]); }));
    return '<svg class="sp-vlines" viewBox="0 0 184 100" preserveAspectRatio="none">' + list.map(([a, t], k) => {
      const p = seatXY(idx(a), n), q = seatXY(idx(t), n), x1 = X(p.x), y1 = p.y, x2 = X(q.x), y2 = q.y;
      const L0 = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / L0, ny = (x2 - x1) / L0;
      const { cx, cy } = bow(x1, y1, x2, y2, nx, ny);
      const ux = (x2 - x1) / L0, uy = (y2 - y1) / L0, sx = x1 + ux * 6, sy = y1 + uy * 6;
      const tl = Math.hypot(x2 - cx, y2 - cy) || 1, ex = x2 - (x2 - cx) / tl * 10, ey = y2 - (y2 - cy) / tl * 10;
      const pt = u => ({ x: (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cx + u * u * ex, y: (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cy + u * u * ey });
      const tan = u => { const dx = 2 * (1 - u) * (cx - sx) + 2 * u * (ex - cx), dy = 2 * (1 - u) * (cy - sy) + 2 * u * (ey - cy), l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l }; };
      const N = 18, side = [[], []];
      for (let j = 0; j <= N; j++) { const u = j / N, c = pt(u), tt = tan(u), hw = 0.28 + 0.42 * u; side[0].push([c.x - tt.y * hw, c.y + tt.x * hw]); side[1].push([c.x + tt.y * hw, c.y - tt.x * hw]); }
      const te = tan(1), HW = 2.1, HL = 3.6, nk = { x: ex - te.x * 0.4, y: ey - te.y * 0.4 }, f = z => z[0].toFixed(2) + ' ' + z[1].toFixed(2);
      const outline = 'M' + side[0].map(f).join('L') + 'L' + f([nk.x - te.y * HW, nk.y + te.x * HW]) + 'L' + f([ex + te.x * HL, ey + te.y * HL]) + 'L' + f([nk.x + te.y * HW, nk.y - te.x * HW]) + 'L' + side[1].slice().reverse().map(f).join('L') + 'Z';
      const reveal = 'M' + f([sx, sy]) + 'Q' + f([cx, cy]) + ' ' + f([ex + te.x * HL, ey + te.y * HL]), mid = 'spv' + k;
      return '<g class="sp-varr" style="--d:' + (k * 160 - ago) + 'ms"><mask id="' + mid + '" maskUnits="userSpaceOnUse" x="0" y="0" width="184" height="100"><path class="grow" pathLength="100" d="' + reveal + '"/></mask><path class="arrow" d="' + outline + '" mask="url(#' + mid + ')"/></g>';
    }).join('') + '</svg>';
  }
  // the ballroom: the real picture when it exists, else candlelight in CSS (warm glows, gold bokeh, a row of arches)
  const bg = () => '<div class="sp-bg">' + (REAL.bg ? img('bg') : '<div class="oo-ballroom"><i></i></div>') + '</div>';

  /* ---------- the end ---------- */
  // the game as a story: one line per round (who was unmasked, as what, by how many votes, and their last guess)
  function timeline(v, tv) {
    const h = v.history || [];
    if (!h.length) return '';
    const line = e => {
      if (!e.name) return '<li class="none"><i>R' + e.round + '</i><span>' + (e.why === 'tie' ? 'Two ties: nobody unmasked' : 'No votes: nobody unmasked') + '</span></li>';
      const g = e.guess, guess = !g ? '' : g.text == null ? ' · no guess' : ' · ' + (g.ok ? '<b class="ok">✓</b>' : '<b class="no">✗</b>') + ' <q>' + esc(g.text) + '</q>';
      return '<li class="' + e.role + '"><i>R' + e.round + '</i>' + K().av(e.name, 'xs') + '<span><b>' + you(v, e.name) + '</b> <span class="sp-tag ' + e.role + '">' + v.roleNames[e.role] + '</span> ' + (tv ? e.votes + '/' + e.total : e.votes) + ' vote' + (e.votes === 1 && !tv ? '' : 's') + guess + '</span></li>';
    };
    // a long game: a run of 2+ rounds where Guests were unmasked folds into one line ("R2–R6 · 5 Guests unmasked: …")
    const rows = []; h.forEach(e => { const r = rows[rows.length - 1], civ = e.name && e.role === 'civ';
      if (civ && r && r.run) r.run.push(e); else rows.push(civ ? { run: [e] } : { e }); });
    const runLine = run => run.length === 1 ? line(run[0]) : '<li class="civ run"><i>R' + run[0].round + '–' + run[run.length - 1].round + '</i><span>' + run.length + ' Guests unmasked: ' + run.map(e => '<b>' + you(v, e.name) + '</b>').join(', ') + '</span></li>';
    return '<ol class="sp-tl' + (tv ? ' tv' : '') + '">' + rows.map(r => r.run ? runLine(r.run) : line(r.e)).join('') + '</ol>';
  }
  function endHTML(v, tv) {
    const w = v.winner, art0 = w === 'civ' ? 'caught' : w === 'oddone' ? 'escape' : 'blank', many = v.nSpy > 1;
    const title = w === 'civ' ? 'The Guests win!' : w === 'oddone' ? (many ? 'The Odd Ones Out win!' : 'The Odd One Out wins!') : w === 'blank' ? 'The Blank Mask wins!' : 'Game over';
    // the decisive moment, by name
    const h = v.history || [], last = h.length ? h[h.length - 1] : null;
    const sub = v.why === 'host' ? 'The host ended the game early'
      : v.why === 'guess' && last && last.guess ? you(v, last.name) + ' guessed <q>' + esc(last.guess.text) + '</q>!'
      : w === 'civ' ? (last && last.name ? you(v, last.name) + ', the last mask, fell in round ' + last.round : many ? 'Every Odd One Out was unmasked' : 'The Odd One Out was unmasked')
      : w === 'oddone' ? 'Fooled everyone: only one Guest was left'
      : w === 'blank' ? (v.players.filter(p => p.role === 'blank').map(p => you(v, p.name))[0] || 'The Blank Mask') + ' bluffed to the end: only one Guest was left' : '';
    const mine = v.winners.indexOf(v.me) >= 0;
    const order = v.players.slice().sort((a, b) => (b.place === 1) - (a.place === 1) || ({ oddone: 0, blank: 1, civ: 2 }[a.role] - { oddone: 0, blank: 1, civ: 2 }[b.role]));
    const list = '<ul class="sp-final' + (v.players.length >= 9 ? ' big' : '') + '">' + order.map((p, i) => { const win = v.winners.indexOf(p.name) >= 0;
      return '<li class="' + p.role + (p.name === v.me ? ' me' : '') + (win ? ' win' : '') + (!p.alive ? ' out' : '') + '" style="--i:' + i + '">' + '<span class="sp-avw">' + K().av(p.name, 'sm') + (win ? '<i class="sp-crown">👑</i>' : '') + '</span><b>' + you(v, p.name) + '</b><span class="sp-fr"><span class="sp-tag ' + p.role + '">' + v.roleNames[p.role] + '</span><em>' + (p.word ? esc(p.word) : 'no word') + '</em></span></li>'; }).join('') + '</ul>';
    return '<div class="sp-end' + (tv ? ' tv' : '') + ' w-' + w + '" style="--ago:-' + born('end' + v.game + (tv ? 't' : '')) + 'ms">' +
      '<div class="sp-endl"><div class="sp-endhead"><div class="sp-endart">' + art(art0) + '</div><div class="sp-endr"><h2 class="sp-stamp">' + title + '</h2><p class="sp-endsub">' + sub + '</p>' +
      (!tv && v.me && v.inGame ? '<p class="sp-mine ' + (mine ? 'won' : '') + '">' + (mine ? '🎉 You win!' : 'You lost this time') + '</p>' : '') + '</div></div>' +
      (v.pair ? '<div class="sp-pair"><span class="civ"><small>Guests</small><b>' + esc(v.pair[0]) + '</b></span><span class="oddone"><small>Odd One Out</small><b>' + esc(v.pair[1]) + '</b></span></div>' : '') +
      (tv ? timeline(v, tv) : '') + '</div>' +
      '<div class="sp-endr2">' + (tv || !(v.history || []).length ? '' : '<h4>The story</h4>' + timeline(v, tv) + '<h4>Who was who</h4>') + list + '</div></div>';
  }

  /* ---------- moments ---------- */
  // effects that play once, on their own trigger: an overlay that removes itself, and a Web Animations shake (no class
  // on a rendered element, so a re-render can never replay or cut it)
  function flash(kind, delay) {
    setTimeout(() => {
      const f = document.createElement('div'); f.className = 'sp-flash ' + kind; document.body.appendChild(f); setTimeout(() => f.remove(), 1400);
      const el = document.querySelector('.sp-tv, .pk-ph.sp .sp-body'); if (el && el.animate) el.animate([{ transform: 'none' }, { transform: 'translate(-10px, 4px) rotate(-.6deg)' }, { transform: 'translate(9px, -5px) rotate(.5deg)' }, { transform: 'translate(-6px, 3px)' }, { transform: 'translate(4px, -2px)' }, { transform: 'none' }], { duration: kind === 'civ' ? 380 : 560, easing: 'ease-out' });
    }, delay || 0);
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), me = v.me, quiet = !tv && v.tvs;
    evs.forEach(e => {
      if (e.type === 'deal') { if (!quiet) A.sfx('deal', 0.6); }
      else if (e.type === 'round') { if (!quiet) A.sfx('turn', 0.5); if (!tv && e.speaker === me) { A.sfx('yourturn', 0.8); ctx && ctx.buzz && ctx.buzz([60, 40, 60]); } }
      else if (e.type === 'speaker') { if (!tv && e.who === me) { A.sfx('yourturn', 0.8); ctx && ctx.buzz && ctx.buzz([60, 40, 60]); } else if (!quiet) A.sfx('blip', 0.5); }
      else if (e.type === 'spoke') { if (e.skipped && (tv || !quiet)) A.toast('⏰ ' + esc(e.who) + ' ran out of time'); }
      else if (e.type === 'vote') { if (!quiet) A.sfx('gong', 0.5); if (!tv && ctx && ctx.buzz) ctx.buzz([40]); }
      else if (e.type === 'voted') { if (tv) A.sfx('tick', 0.6); }
      else if (e.type === 'tie') { if (!quiet) A.sfx('shout', 0.5); }
      else if (e.type === 'out') {
        if (!e.name) { if (!quiet) A.sfx('skip', 0.5); return; }
        if (!quiet) { A.sfx('thump', 0.6); setTimeout(() => A.sfx('flip', 0.7), 700); }
        flash(e.role, 1150);
        setTimeout(() => {
          if (e.role === 'oddone') { if (!quiet || e.name === me) A.sfx(e.name === me ? 'skip' : 'win', 0.7); if (tv) CT && CT.confetti(40); }
          else if (e.role === 'blank') { if (!quiet) A.sfx('ghost', 0.5); }
          else { if (!quiet) A.sfx('blocked', 0.5); }
          if (!tv && e.name === me && ctx && ctx.buzz) ctx.buzz([80, 40, 80]);
        }, 1300);
      } else if (e.type === 'guess') { if (!quiet) A.sfx(e.ok ? 'wild' : 'nope', 0.6); if (e.ok) flash('oddone', 0); }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(me) >= 0;
        if (tv || !quiet || won) { A.sfx(e.winner === 'oddone' ? 'honk' : 'win', 0.8); }
        flash('win', 250);
        if (tv || won) { setTimeout(() => CT && CT.confetti(won || tv ? 120 : 30), 400); setTimeout(() => CT && CT.confetti(tv ? 90 : 50), 1300); }
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'sp-guide') { sp.guide = !sp.guide; ctx.render(); return; }
    if (a === 'sp-endgame') { if (!sp.endAsk) { sp.endAsk = 1; ctx.render(); setTimeout(() => { sp.endAsk = 0; ctx.render(); }, 4000); } else { sp.guide = false; ctx.send({ type: 'endgame' }); } return; }
    if (a === 'sp-peek') { if (!holding) { sp.peek = !sp.peek; ctx.render(); } return; } // desktop: a click toggles; phones hold (below)
    if (!v || v.phase !== 'play') return;
    if (a === 'sp-seen') { sp.peek = false; K().sfx('flip', 0.4); ctx.send({ type: 'seen' }); return; }
    if (a === 'sp-next') { K().sfx('knock', 0.4); ctx.send({ type: 'next' }); return; }
    if (a === 'sp-done') { K().sfx('knock', 0.5); ctx.send({ type: 'done' }); return; }
    if (a === 'sp-vote') { if (el.dataset.n === v.myVote) return; K().sfx('chip', 0.6); ctx.send({ type: 'vote', target: el.dataset.n }); return; } // one tap votes; another face changes it
    if (a === 'sp-unvote') { return; }
    if (a === 'sp-guessgo') { const inp = document.getElementById('sp-guess'), t = inp ? inp.value : sp.guess; if (!t.trim()) { K().toast('Type your guess'); return; } ctx.send({ type: 'guess', text: t }); }
  }
  // hold the invitation to read your word (let go and it closes)
  let holding = false;
  const down = e => { const t = e.target.closest && e.target.closest('.sp-secret'); if (!t) return; holding = true; sp.peek = true; sp.render && sp.render(); };
  const up = () => { if (!holding) return; setTimeout(() => { holding = false; }, 50); sp.peek = false; sp.render && sp.render(); };
  document.addEventListener('touchstart', down, { passive: true }); document.addEventListener('touchend', up); document.addEventListener('touchcancel', up);
  document.addEventListener('input', e => { if (e.target && e.target.id === 'sp-guess') sp.guess = e.target.value; });

  const UI = {
    phone, tvHTML, onAct, phoneModal,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first) => { const L0 = sp.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); sp.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    lobbyOptsHTML: (v, attr) => { const o = Object.assign({ pack: 'all', spyGuess: 1 }, v.spOpts || {}), R = (k, l, list) => optsRow(v, attr, k, l, list, o); return '<div class="pk-opts">' + packs(o.pack, attr) + R('spyGuess', 'If caught', [[1, 'Last guess'], [0, 'Out at once']]) + R('spies', 'Odd Ones Out', [[0, 'Auto'], [1, '1'], [2, '2']]) + R('blank', 'Blank Mask', [[0, 'No'], [1, 'Yes (6+)']]) + R('descSec', 'Describe time', [[0, 'Off'], [30, '30s'], [60, '60s']]) + R('voteSec', 'Vote time', [[0, 'Off'], [45, '45s'], [90, '90s']]) + '</div>'; },
    rulesHTML: rules,
    mask // the placeholder mask, for the shell's game card until art/oddone/cover.webp is real
  };
  window.OddOneUI = UI;
})();
