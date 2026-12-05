/* Odd One Out: the word-impostor game at a Venetian masquerade ball. Pure state machine on the shared room object (state in s.sp).
   Every Guest gets the same secret word except the Odd One(s) Out (a close word) and, if on, one Blank Mask (no word). Nobody is
   told which they are. A round: everyone describes their word out loud, one at a time (the phones point at the speaker, an
   optional clock each) -> everyone votes who to unmask (tie: a revote between the tied; a second tie: nobody) -> the one unmasked
   is turned over: their ROLE only, never their word (the words stay the same all game, and whoever is caught still gets a last
   guess at the Guests' word: an Odd One Out who guesses it wins for their side, a Blank Mask wins alone) -> next round, until a
   side wins. The host picks a word pack (topic) everyone knows; 'all' keeps the topic secret.
   Guests win when every Odd One Out and Blank Mask is unmasked; the Odd Ones Out (with the Blank Mask) win once only one Guest
   is left. Role keys: civ (Guest) | oddone (Odd One Out) | blank (Blank Mask).
   Browser: window.OddOne = make(window.Engine, window.OddOneWords). Node: require(...)(E). */
(function (root) {
  'use strict';

  function make(E, W) {
    if (!W && typeof require === 'function') W = require('./words.js');
    const DEFAULTS = { pack: 'all', spies: 0, blank: 0, spyGuess: 1, descSec: 0, voteSec: 0 }; // 0 = no clock: a talking game, people take their time (the host may set one)
    const clk = (now, sec) => sec ? now + sec * 1000 : null;
    const SEE_MS = 30000;            // everyone looks at their word (or taps Seen it)
    const OUT_MS = 7000;             // the reveal of who was put out
    const MIN_OUT_MS = 2500;         // everyone tapped Next round: still let the card turn over
    const GUESS_MS = 30000;          // whoever is caught guesses the Guests' word (always on a clock: the room waits on one typist)
    const BEAT_MS = 900;             // a phase finishes on screen (the last Seen it, Done or Voted shows) before the next one starts
    const ROLE = { civ: 'Guest', oddone: 'Odd One Out', blank: 'Blank Mask' };
    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.spOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const alive = s => s.players.filter(p => p.alive);
    const spiesFor = (n, o) => o.spies || (n >= 7 ? 2 : 1);
    // the last guess: case, accents, spaces, punctuation and a leading article don't matter ("the creme brulee" = "Crème brûlée")
    const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(the|a|an) /, '');

    function pickPair(s) {
      const used = s.spUsed = s.spUsed || [];
      const key = p => p.a + '|' + p.b;
      const pk = opts(s).pack, all = W.ALL.filter(p => !pk || pk === 'all' || p.k === pk), src = all.length ? all : W.ALL;
      let pool = src.filter(p => used.indexOf(key(p)) < 0);
      if (!pool.length) { s.spUsed = used.filter(k => !src.some(p => key(p) === k)); pool = src.slice(); }
      const p = pool[rnd(pool.length)]; s.spUsed.push(key(p));
      const pair = Math.random() < 0.5 ? [p.a, p.b] : [p.b, p.a]; pair.theme = p.t; // either word of the pair can be the Odd One Out's
      return pair;
    }

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s), o = opts(s);
      if (names.length < 4) return 'Odd One Out needs at least 4 players';
      if (names.length > 12) return 'Odd One Out is for 4 to 12 players';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(n => ({ name: n, chips: 0, alive: true, place: null, hand: [] }));
      const pair = pickPair(s), nSpy = Math.min(spiesFor(names.length, o), Math.floor((names.length - 1) / 2)), blank = o.blank && names.length >= 6 ? 1 : 0;
      const deal = shuffle(names.slice()), roles = {}, words = {};
      deal.forEach((n, i) => { roles[n] = i < nSpy ? 'oddone' : i < nSpy + blank ? 'blank' : 'civ'; words[n] = roles[n] === 'oddone' ? pair[1] : roles[n] === 'blank' ? null : pair[0]; });
      s.sp = { hold: null, tieBoard: null, round: 0, stage: 'see', pair: pair.slice(), theme: pair.theme, roles, words, nSpy, blank, seen: [], order: shuffle(names.slice()), first: 0, turn: 0, spoken: [], deadline: null,
        votes: {}, revote: null, out: null, outs: [], guess: null, why: null };
      log(s, '🎭 Odd One Out · ' + names.length + ' guests · ' + nSpy + ' odd one' + (nSpy > 1 ? 's' : '') + ' out' + (blank ? ' · 1 Blank Mask' : ''));
      ev(s, { type: 'deal' });
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.sp = null; return E.again(s); }

    // the speaking order of a round: everyone alive, starting one further along each round
    const speakers = s => { const t = s.sp, al = t.order.filter(n => byName(s, n) && byName(s, n).alive), k = t.first % Math.max(1, al.length); return al.slice(k).concat(al.slice(0, k)); };
    const speaker = s => speakers(s)[s.sp.turn] || null;

    // the last move of a phase: hold for a beat, then run the next phase (tick); no moves while it holds
    function hold(s, now, what) { const t = s.sp; t.hold = what; t.deadline = now + BEAT_MS; }
    function newRound(s, now) {
      const t = s.sp;
      t.hold = null; t.round++; t.stage = 'desc'; t.turn = 0; t.spoken = []; t.votes = {}; t.revote = null; t.out = null; t.guess = null;
      if (t.round > 1) t.first++;
      t.deadline = clk(now, opts(s).descSec);
      ev(s, { type: 'round', round: t.round, speaker: speaker(s) });
    }
    function nextSpeaker(s, now, skipped) {
      const t = s.sp, who = speaker(s);
      if (who) { t.spoken.push(who); ev(s, { type: 'spoke', who, skipped: !!skipped }); }
      t.turn++;
      if (t.turn >= speakers(s).length) { hold(s, now, 'vote'); return; }
      t.deadline = clk(now, opts(s).descSec);
      ev(s, { type: 'speaker', who: speaker(s) });
    }
    function openVote(s, now, tied) {
      const t = s.sp; t.hold = null; t.stage = 'vote'; t.votes = {}; t.revote = tied; t.deadline = clk(now, tied && opts(s).voteSec ? Math.min(30, opts(s).voteSec) : opts(s).voteSec);
      ev(s, { type: 'vote', revote: tied ? tied.slice() : null });
    }
    const voters = s => alive(s).map(p => p.name);
    const canVote = (s, n, target) => { const t = s.sp, tp = byName(s, target); return !!(tp && tp.alive && target !== n && (!t.revote || t.revote.indexOf(target) >= 0)); };

    function tally(s, now) {
      const t = s.sp, count = {}; t.hold = null;
      Object.keys(t.votes).forEach(v => { const x = t.votes[v]; if (x) count[x] = (count[x] || 0) + 1; });
      const max = Math.max(0, ...Object.values(count)), top = Object.keys(count).filter(n => count[n] === max);
      const board = {}; Object.keys(t.votes).forEach(v => { const x = t.votes[v]; if (x) (board[x] = board[x] || []).push(v); });
      if (!max) { reveal(s, now, null, board, 'none'); return; }
      if (top.length > 1) {
        if (!t.revote) { t.tieBoard = board; ev(s, { type: 'tie', tied: top.slice(), board }); log(s, '⚖️ Tie: ' + top.join(', ') + ' (revote)'); openVote(s, now, top); return; }
        reveal(s, now, null, board, 'tie'); return;
      }
      reveal(s, now, top[0], board, null);
    }
    function reveal(s, now, name, board, none) {
      const t = s.sp; t.stage = 'out'; t.deadline = now + OUT_MS; t.ready = []; t.outAt = now;
      const nv = n => (board[n] || []).length, total = Object.keys(board).reduce((a, k) => a + board[k].length, 0);
      if (!name) { t.out = { name: null, why: none, board }; t.outs.push({ round: t.round, name: null, why: none, total }); log(s, '🤷 Nobody unmasked'); ev(s, { type: 'out', name: null, why: none }); return; }
      const p = byName(s, name); p.alive = false;
      const role = t.roles[name];
      t.out = { name, role, board, round: t.round }; // the role only: the word stays secret (the same words go on, and whoever is caught guesses it)
      t.outs.push({ round: t.round, name, role, votes: nv(name), total, guess: null });
      log(s, '🎭 ' + name + ' unmasked: ' + ROLE[role]);
      ev(s, { type: 'out', name, role });
      if (role === 'blank' || (role === 'oddone' && opts(s).spyGuess)) { t.stage = 'guess'; t.deadline = now + GUESS_MS; t.guess = { who: name, text: null, ok: null }; }
    }
    const lastOut = t => t.outs[t.outs.length - 1] || {};
    function winnerOf(s) {
      const t = s.sp, al = alive(s), n = r => al.filter(p => t.roles[p.name] === r).length;
      const civ = n('civ'), spy = n('oddone'), blank = n('blank');
      if (!spy && !blank) return 'civ';
      if (civ <= 1) return spy ? 'oddone' : 'blank'; // the hidden ones win once a single Guest is left
      return null;
    }
    function afterOut(s, now) {
      const w = winnerOf(s);
      if (w) finish(s, w); else newRound(s, now);
    }
    function finish(s, w, why) {
      const t = s.sp; t.stage = 'end'; t.deadline = null; t.hold = null; t.why = why || null;
      s.phase = 'over'; s.winner = w; // a side: civ | oddone | blank
      const side = n => t.roles[n] === 'blank' ? (w === 'oddone' && why !== 'guess' ? 'oddone' : 'blank') : t.roles[n];
      s.players.forEach(p => { p.place = side(p.name) === w ? 1 : 2; });
      t.winners = s.players.filter(p => p.place === 1).map(p => p.name);
      log(s, w === 'civ' ? '🥂 The Guests win' : w === 'oddone' ? '🎭 The Odd One Out wins' : w === 'blank' ? '⚪ The Blank Mask wins' : '🏁 Game ended');
      ev(s, { type: 'gameover', winner: w, winners: t.winners.slice() });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const t = s.sp, p = byName(s, name);
      if (!t || s.phase !== 'play') return 'No game running';
      if (!p) return 'You are not in this game';
      if (msg.type === 'endgame') {
        if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game';
        finish(s, winnerOf(s) || 'none', 'host'); return null;
      }
      if (msg.type === 'seen') {
        if (t.stage !== 'see') return null;
        if (t.seen.indexOf(name) < 0) t.seen.push(name);
        ev(s, { type: 'seen', who: name });
        if (t.seen.length >= s.players.length && !t.hold) hold(s, now, 'round');
        return null;
      }
      if (msg.type === 'next') { // the reveal: Next round (everyone ready → on at once, after the card has turned)
        if (t.stage !== 'out') return null;
        if (t.ready.indexOf(name) < 0) t.ready.push(name);
        if (s.players.every(q => t.ready.indexOf(q.name) >= 0)) t.deadline = Math.min(t.deadline, Math.max(now, (t.outAt || now) + MIN_OUT_MS));
        return null;
      }
      if (!p.alive) return 'You have been unmasked';
      if (msg.type === 'done') {
        if (t.stage !== 'desc' || t.hold) return 'Not time to describe yet';
        if (speaker(s) !== name) return 'Not your turn yet';
        nextSpeaker(s, now); return null;
      }
      if (msg.type === 'vote') {
        if (t.stage !== 'vote') return 'Not time to vote yet';
        if (t.hold) return null; // the votes are in
        if (msg.target === name) return 'You cannot vote for yourself';
        if (msg.target && !canVote(s, name, msg.target)) return t.revote ? 'Revote only between ' + t.revote.join(', ') : 'You cannot vote for them';
        t.votes[name] = msg.target || null;
        ev(s, { type: 'voted', who: name });
        if (voters(s).every(n => n in t.votes)) hold(s, now, 'tally');
        return null;
      }
      if (msg.type === 'unvote') { if (t.stage === 'vote' && !t.hold) delete t.votes[name]; return null; }
      return 'Not a move';
    }
    function guessAct(s, name, msg, now) { // whoever was caught guesses (they are not alive any more, so this sits apart)
      const t = s.sp;
      if (!t || t.stage !== 'guess' || !t.guess || t.guess.who !== name) return 'Not your guess';
      const txt = String(msg.text || '').slice(0, 40).trim(); if (!txt) return 'Type your guess';
      t.guess.text = txt; t.guess.ok = norm(txt) === norm(t.pair[0]); lastOut(t).guess = { text: txt, ok: t.guess.ok };
      log(s, '🔍 ' + name + ' guesses "' + txt + '": ' + (t.guess.ok ? 'right!' : 'wrong'));
      ev(s, { type: 'guess', who: name, text: txt, ok: t.guess.ok });
      if (t.guess.ok) { finish(s, t.roles[name] === 'oddone' ? 'oddone' : 'blank', 'guess'); return null; }
      t.stage = 'out'; t.deadline = now + 3500; t.ready = []; t.outAt = now - OUT_MS + 3500;
      return null;
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      if (s.phase !== 'play' || !s.sp || !s.sp.deadline || now < s.sp.deadline) return false;
      const t = s.sp;
      if (t.hold) { const h = t.hold; if (h === 'round') newRound(s, now); else if (h === 'vote') openVote(s, now, null); else tally(s, now); return true; }
      if (t.stage === 'see') { newRound(s, now); return true; }
      if (t.stage === 'desc') { nextSpeaker(s, now, true); return true; }
      if (t.stage === 'vote') { tally(s, now); return true; }
      if (t.stage === 'guess') { t.guess.ok = false; lastOut(t).guess = { text: null, ok: false }; ev(s, { type: 'guess', who: t.guess.who, text: null, ok: false }); t.stage = 'out'; t.deadline = now + 2500; t.ready = []; t.outAt = now - OUT_MS + 2500; return true; }
      if (t.stage === 'out') { afterOut(s, now); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.sp && s.sp.deadline ? [s.sp.deadline] : []);
    function needed(s) {
      const t = s.sp; if (!t || s.phase !== 'play' || t.hold) return [];
      if (t.stage === 'see') return s.players.filter(p => t.seen.indexOf(p.name) < 0).map(p => p.name);
      if (t.stage === 'desc') return [speaker(s)].filter(Boolean);
      if (t.stage === 'vote') return voters(s).filter(n => !(n in t.votes));
      if (t.stage === 'guess') return [t.guess.who];
      if (t.stage === 'out') return s.players.filter(p => (t.ready || []).indexOf(p.name) < 0).map(p => p.name);
      return [];
    }
    function botMove(s, name) {
      const t = s.sp; if (!t || s.phase !== 'play' || t.hold) return null;
      if (t.stage === 'see') return t.seen.indexOf(name) < 0 ? { type: 'seen' } : null;
      if (t.stage === 'out') return (t.ready || []).indexOf(name) < 0 ? { type: 'next' } : null;
      if (t.stage === 'desc') return speaker(s) === name ? { type: 'done' } : null;
      if (t.stage === 'guess') { if (t.guess.who !== name) return null; const near = W.ALL.filter(p => p.k === (W.ALL.find(q => q.a === t.pair[0] || q.b === t.pair[0]) || {}).k).map(p => p.a); return { type: 'guess', text: Math.random() < 0.25 ? t.pair[0] : near[rnd(near.length)] || t.pair[1] }; }
      if (t.stage === 'vote' && !(name in t.votes)) {
        const opts2 = alive(s).map(p => p.name).filter(n => canVote(s, name, n));
        const mine = t.roles[name], pref = opts2.filter(n => mine === 'oddone' ? t.roles[n] === 'civ' : true);
        const list = pref.length ? pref : opts2;
        return { type: 'vote', target: list.length ? list[rnd(list.length)] : null };
      }
      return null;
    }
    function kick(s, name) {
      const p = byName(s, name), t = s.sp;
      if (s.phase !== 'play' || !p) return 'Cannot remove';
      const wasSpeaker = t.stage === 'desc' && speaker(s) === name;
      if (wasSpeaker) t.turn = Math.max(0, t.turn); // the next speaker slides into this slot
      s.players = s.players.filter(q => q !== p); t.order = t.order.filter(n => n !== name);
      t.seen = t.seen.filter(n => n !== name); delete t.votes[name];
      Object.keys(t.votes).forEach(v => { if (t.votes[v] === name) delete t.votes[v]; });
      log(s, '🚪 ' + name + ' left the ball');
      const w = winnerOf(s); if (w) { finish(s, w); return null; }
      if (t.stage === 'desc' && t.turn >= speakers(s).length) openVote(s, Date.now(), null);
      else if (t.stage === 'vote' && voters(s).every(n => n in t.votes)) tally(s, Date.now());
      else if (t.stage === 'see' && t.seen.length >= s.players.length) newRound(s, Date.now());
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const t = s.sp || {}, me = name ? byName(s, name) : null, o = opts(s), over = s.phase === 'over';
      const order = t.order ? speakers(s) : [];
      return {
        gameId: 'oddone', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map(p => ({ name: p.name, alive: p.alive, place: p.place, chips: 0,
          seen: (t.seen || []).indexOf(p.name) >= 0, spoken: (t.spoken || []).indexOf(p.name) >= 0, voted: t.votes ? p.name in t.votes : false,
          role: over || !p.alive ? t.roles && t.roles[p.name] : null, word: over ? (t.words ? t.words[p.name] : null) : null })),
        round: t.round || 0, stage: t.stage || null, nSpy: t.nSpy || 0, blank: t.blank || 0,
        myWord: me && t.words ? t.words[me.name] : null, iAmBlank: !!(me && t.roles && t.roles[me.name] === 'blank'), myRole: me && (over || !me.alive) && t.roles ? t.roles[me.name] : null,
        meAlive: !!(me && me.alive), order, speaker: t.stage === 'desc' ? speaker(s) : null, turn: t.turn || 0,
        myVote: me && t.votes ? (t.votes[me.name] !== undefined ? t.votes[me.name] : undefined) : undefined, revote: t.revote || null,
        nVoted: t.votes ? Object.keys(t.votes).length : 0, nVoters: t.stage === 'vote' ? voters(s).length : 0,
        hold: t.hold || null, tieBoard: t.revote ? t.tieBoard || null : null, history: (t.outs || []).slice(),
        out: t.out || null, ready: t.stage === 'out' ? (t.ready || []).slice() : [], outs: (t.outs || []).slice(), guess: t.guess || null,
        pair: over ? t.pair : null, theme: o.pack !== 'all' || over ? t.theme || null : null, pack: o.pack, roleNames: ROLE,
        ms: t.deadline && !t.hold ? Math.max(0, t.deadline - now) : null,
        total: t.stage === 'see' ? SEE_MS : t.stage === 'desc' ? o.descSec * 1000 : t.stage === 'vote' ? (t.revote ? Math.min(30, o.voteSec) : o.voteSec) * 1000 : t.stage === 'guess' ? GUESS_MS : OUT_MS,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        why: t.why || null, winners: t.winners || [],
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    const OPTS_OK = { pack: (W && W.IDS) || ['all'], spies: [0, 1, 2], blank: [0, 1], spyGuess: [0, 1], descSec: [0, 30, 60], voteSec: [0, 45, 90] };
    return { DEFAULTS, OPTS_OK, ROLE, SEE_MS, OUT_MS, GUESS_MS, BEAT_MS, norm, start, again, act: (s, n, m, t) => (m && m.type === 'guess' ? guessAct(s, n, m, t || Date.now()) : act(s, n, m, t)), tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.OddOne = make(root.Engine, root.OddOneWords);
})(this);
