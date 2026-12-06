/* Sure Thing: a retro TV quiz show (our take on the quiz-race genre). Pure state machine on the room (state in s.qz).
   A game is N questions (10–30, default 20) in rounds of 5; the last question is the Final (double points).
   Every question:
     read    the category and the question, no options yet (3–6 s by length; the Final 1.5 s more). Anyone with a Sure Thing
             token left may arm it (toggle) while they read. The bet is made on the question alone, before the options.
     ask     the four options; everyone taps one, once. Clock askSec (10 / 15 / 20 s) plus an unseen grace window for answers
             still in flight. Everyone answered → a short beat (the last lock-in shows), then the reveal.
     reveal  the right answer lights up, who picked what, the points land, the standings swing (one timed stage).
   After every 5th question (not the last): board, the standings between rounds. The game opens with intro (round 1).
   Points: a right answer scores 1000 at once down to 500 at the buzzer (by answer time), rounded to 10.
     Streak: the 2nd right answer in a row +100, the 3rd +200, the 4th and later +300 (never doubled).
     Sure Thing (the twist): an armed token doubles a right answer and costs 1000 on a wrong answer or none. N/5 tokens a game.
     The Final doubles everything: up to 2000 (4000 with a Sure Thing), a missed Sure Thing costs 2000. Scores can go negative.
   Fairness with phone latency: answers are timed by the server's receive time from the moment the options opened, with up to
   LAG_MS credited back when the phone reports its own (later-starting) clock in msg.ms. A client can only claim to be slower
   than the server saw, never more than LAG_MS faster. The answer window stays open GRACE_MS past the visible clock.
   Bots plan each question when it opens (do they know it, which option, how long) and send their planned time as msg.ms.
   Questions never repeat in a room (s.qzSeen keeps the ids across games until the bank runs dry).
   Browser: window.SureThing = make(window.Engine, window.SureThingQ.en). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E, Q) {
    if (!Q && typeof require === 'function') Q = require('./questions.en.js');
    const DEFAULTS = { questions: 20, askSec: 15 };
    const OPTS_OK = { questions: [10, 15, 20, 25, 30], askSec: [10, 15, 20] };
    const MIN_P = 2, MAX_P = 12, PER_ROUND = 5;
    const INTRO_MS = 3200;              // the round-1 card
    const DONE_MS = 900;                // the last lock-in shows before the reveal (NAM-NGU §5b)
    const BOARD_MS = 6500;              // the standings between rounds
    const GRACE_MS = 600;               // answers still in flight when the visible clock hits zero
    const LAG_MS = 600;                 // the most a phone's own clock can win back from the server's receive time
    const FINAL_READ_MS = 1500;         // the Final gets a longer read (its banner)
    const REVEAL = { rightAt: 900, pointsAt: 2300, boardAt: 3900, end: 7000 }; // inside the reveal stage, from its start
    const PTS = { max: 1000, min: 500, streak: 100, streakMax: 300, sureLoss: 1000, finalMul: 2 };
    const BOT = { know: [0, 0.86, 0.64, 0.42], skill: 0.12 };   // a bot knows a level-d question with know[d] ± its skill
    const readMs = (q, fin) => Math.max(3000, Math.min(6000, 2000 + 40 * q.text.length)) + (fin ? FINAL_READ_MS : 0);

    /* ---------- the bank ---------- */
    const BANK = Q.Q.map(r => ({ id: r[0], cat: r[1], d: r[2], text: r[3], opts: r.slice(4, 8) }));
    const BY_ID = {}; BANK.forEach(q => { BY_ID[q.id] = q; });
    const CATS = Q.CATS.map(c => c.id), CAT_OF = {}; Q.CATS.forEach(c => { CAT_OF[c.id] = c; }); // names: the UI's strings.js (cat.<id>)

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    const r10 = x => Math.round(x / 10) * 10;
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.qzOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const askMs = s => opts(s).askSec * 1000;
    const isFinal = g => g.idx === g.n - 1;
    const roundOf = i => Math.floor(i / PER_ROUND) + 1;
    const addScore = (s, n, x) => { const p = byName(s, n); if (!p) return; p.score += x; p.chips = p.score; s.qz.gain[n] = (s.qz.gain[n] || 0) + x; };
    const stat = (s, n, k, v) => { const st = s.qz.stats[n] || (s.qz.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    // the points for a right answer at ms (of T), before Sure Thing, the Final and the streak
    const speedPts = (ms, T) => r10(PTS.max - (PTS.max - PTS.min) * clamp(ms, 0, T) / T);
    const streakBonus = k => (k >= 2 ? Math.min(PTS.streakMax, PTS.streak * (k - 1)) : 0);

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < MIN_P) return 'Sure Thing needs at least ' + MIN_P + ' players';
      if (names.length > MAX_P) return 'Sure Thing is for ' + MIN_P + '–' + MAX_P + ' players';
      const o = opts(s), n = o.questions;
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      const tokens = {}, streak = {}, skill = {};
      names.forEach(nm => { tokens[nm] = Math.floor(n / PER_ROUND); streak[nm] = 0; skill[nm] = (Math.random() * 2 - 1) * BOT.skill; });
      s.qz = { n, idx: -1, round: 1, stage: 'intro', plan: planGame(n), used: [], cur: null, armed: {}, decided: {}, sure: {}, ans: {},
        bot: {}, skill, tokens, streak, res: null, beat: null, deadline: null, stageAt: 0, openAt: 0, closeAt: 0,
        hist: [], gain: {}, before: {}, rb: {}, stats: {}, winners: [], why: null };
      if (!Array.isArray(s.qzSeen)) s.qzSeen = [];
      log(s, '📺 Sure Thing · ' + names.length + ' players · ' + n + ' questions');
      const now = Date.now();
      s.qz.stageAt = now; s.qz.deadline = now + INTRO_MS;
      ev(s, { type: 'round', round: 1, rounds: Math.ceil(n / PER_ROUND) });
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.qz = null; return E.again(s); }

    /* ---------- the question plan: categories spread out, difficulty climbing, the Final in the middle ---------- */
    function planGame(n) {
      const cats = [];
      while (cats.length < n) {
        const deck = shuffle(CATS.slice());
        if (cats.length && deck[0] === cats[cats.length - 1]) { const j = 1 + rnd(deck.length - 1); [deck[0], deck[j]] = [deck[j], deck[0]]; }
        cats.push(...deck);
      }
      cats.length = n;
      const diff = cats.map((c, i) => {
        if (i === n - 1) return 2;                                     // the Final: fair, so it decides on nerve
        let d = 1 + Math.floor(3 * i / (n - 1));                       // easy → medium → hard across the game
        if (Math.random() < 0.25) d += Math.random() < 0.5 ? -1 : 1;   // a little mix
        return clamp(d, 1, 3);
      });
      return cats.map((c, i) => ({ cat: c, d: diff[i] }));
    }
    // a fresh question for this slot: never one this room has seen; fall back to a near difficulty, then any category
    function pickQ(s, slot) {
      const g = s.qz, seen = new Set(s.qzSeen.concat(g.used));
      const fresh = q => !seen.has(q.id);
      const tries = [q => q.cat === slot.cat && q.d === slot.d, q => q.cat === slot.cat && Math.abs(q.d - slot.d) === 1,
        q => q.cat === slot.cat, q => q.d === slot.d && q.cat !== (g.cur && g.cur.cat), q => q.cat !== (g.cur && g.cur.cat), () => true];
      for (const t of tries) { const l = BANK.filter(q => fresh(q) && t(q)); if (l.length) return l[rnd(l.length)]; }
      // the room has seen the whole bank: start the room's memory over (this game's questions stay out)
      s.qzSeen = [];
      const l = BANK.filter(q => g.used.indexOf(q.id) < 0 && q.cat === slot.cat);
      const all = l.length ? l : BANK.filter(q => g.used.indexOf(q.id) < 0);
      return all[rnd(all.length)];
    }
    // the display order: shuffled, or low to high when every option starts with a number (years, counts)
    const numOf = t => { const m = String(t).replace(/,/g, '').replace('−', '-').match(/^-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : null; };
    function orderOf(q) {
      const k = [0, 1, 2, 3], nums = q.opts.map(numOf);
      if (nums.every(x => x !== null)) return k.sort((a, b) => nums[a] - nums[b]);
      return shuffle(k);
    }

    /* ---------- the flow ---------- */
    function toRead(s, now, i) {
      const g = s.qz, newRound = i > 0 && i % PER_ROUND === 0;
      g.idx = i; g.round = roundOf(i);
      if (i % PER_ROUND === 0) { g.rb = {}; s.players.forEach(p => { g.rb[p.name] = p.score; }); } // the scores as the round began (the board's swing)
      const q = pickQ(s, g.plan[i]);
      g.used.push(q.id); s.qzSeen.push(q.id);
      const order = orderOf(q);
      g.cur = { id: q.id, cat: q.cat, d: q.d, order, right: order.indexOf(0) };
      g.stage = 'read'; g.beat = null; g.res = null; g.armed = {}; g.decided = {}; g.sure = {}; g.ans = {}; g.gain = {};
      g.stageAt = now; g.deadline = now + readMs(q, isFinal(g));
      planBots(s);
      if (newRound) ev(s, { type: 'round', round: g.round, rounds: Math.ceil(g.n / PER_ROUND) });
      ev(s, { type: 'read', i, n: g.n, cat: q.cat, d: q.d, final: isFinal(g) });
    }
    function toAsk(s, now) {
      const g = s.qz;
      live(s).forEach(p => { if (g.armed[p.name] && g.tokens[p.name] > 0) { g.tokens[p.name]--; g.sure[p.name] = true; stat(s, p.name, 'sure'); } });
      g.stage = 'ask'; g.beat = null; g.stageAt = now; g.openAt = now; g.closeAt = now + askMs(s); g.deadline = g.closeAt + GRACE_MS;
      const sure = Object.keys(g.sure);
      if (sure.length) log(s, '⭐ Sure Thing: ' + sure.join(', '));
      ev(s, { type: 'ask', i: g.idx, sure });
    }
    const allIn = s => live(s).every(p => p.name in s.qz.ans);
    function beat(s, now) { const g = s.qz; g.beat = { at: now, until: now + DONE_MS }; g.deadline = g.beat.until; }
    function toReveal(s, now) {
      const g = s.qz, q = BY_ID[g.cur.id], T = askMs(s), fin = isFinal(g), mul = fin ? PTS.finalMul : 1;
      g.before = {}; s.players.forEach(p => { g.before[p.name] = p.score; });
      const rankBefore = ranks(s);
      const picks = {}, counts = [0, 0, 0, 0];
      let fastest = null;
      s.players.forEach(p => {
        const a = g.ans[p.name], sure = !!g.sure[p.name];
        if (p.gone && !a) return;                                  // gone and silent: nothing happens to them
        const ok = !!a && a.pick === g.cur.right;
        if (a) counts[a.pick]++;
        g.streak[p.name] = ok ? (g.streak[p.name] || 0) + 1 : 0;
        const base = ok ? speedPts(a.ms, T) * mul : 0;
        const bonus = ok ? streakBonus(g.streak[p.name]) : 0;
        const pts = ok ? base * (sure ? 2 : 1) + bonus : (sure ? -PTS.sureLoss * mul : 0);
        picks[p.name] = { pick: a ? a.pick : null, ms: a ? a.ms : null, ok, sure, base, bonus, pts, streak: g.streak[p.name] };
        if (ok && (!fastest || a.ms < picks[fastest].ms)) fastest = p.name;
        addScore(s, p.name, pts);
        stat(s, p.name, ok ? 'right' : a ? 'wrong' : 'none');
        if (ok) stat(s, p.name, 'msRight', a.ms);
        if (sure) stat(s, p.name, ok ? 'sureWon' : 'sureLost');
        const st = s.qz.stats[p.name] || (s.qz.stats[p.name] = {}); st.bestStreak = Math.max(st.bestStreak || 0, g.streak[p.name]);
      });
      if (fastest) stat(s, fastest, 'fastest');
      const rankAfter = ranks(s);
      g.res = { right: g.cur.right, picks, counts, fastest, final: fin, t: REVEAL, rankBefore, rankAfter,
        nRight: Object.keys(picks).filter(n => picks[n].ok).length };
      g.hist.push({ i: g.idx, id: q.id, cat: q.cat, d: q.d, final: fin, text: q.text, opts: g.cur.order.map(k => q.opts[k]), right: g.cur.right,
        picks: JSON.parse(JSON.stringify(picks)) });
      g.stage = 'reveal'; g.beat = null; g.stageAt = now; g.deadline = now + REVEAL.end;
      log(s, '✅ ' + q.opts[0] + ' · ' + g.res.nRight + '/' + Object.keys(picks).length + (fastest ? ' · fastest ' + fastest : ''));
      ev(s, { type: 'reveal', i: g.idx, right: g.cur.right, fastest, nRight: g.res.nRight,
        sure: Object.keys(picks).filter(n => picks[n].sure).map(n => ({ who: n, ok: picks[n].ok })) });
    }
    // standing places by score (ties share), name → place
    function ranks(s) {
      const r = {}, l = s.players.slice().sort((a, b) => b.score - a.score);
      let place = 0, last = null; l.forEach((p, i) => { if (p.score !== last) { place = i + 1; last = p.score; } r[p.name] = place; });
      return r;
    }
    function afterReveal(s, now) {
      const g = s.qz;
      if (g.idx + 1 >= g.n) { finish(s, null); return; }
      if ((g.idx + 1) % PER_ROUND === 0) { toBoard(s, now); return; }
      toRead(s, now, g.idx + 1);
    }
    function toBoard(s, now) {
      const g = s.qz; g.stage = 'board'; g.beat = null; g.stageAt = now; g.deadline = now + BOARD_MS; g.res = null;
      ev(s, { type: 'board', round: g.round, next: g.round + 1 });
    }
    function finish(s, why) {
      const g = s.qz; g.stage = 'end'; g.beat = null; g.deadline = null; g.why = why || null; g.stageAt = Date.now();
      const r = ranks(s); s.players.forEach(p => { p.place = r[p.name]; });
      g.winners = s.players.filter(p => p.place === 1).map(p => p.name);
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, '🏆 ' + g.winners.join(', '));
      ev(s, { type: 'gameover', winners: g.winners.slice(), why: why || null });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.qz, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, 'host'); return null; }
      if (g.beat) return 'One moment';
      if (msg.type === 'sure') {                      // arm or disarm a Sure Thing while reading
        if (g.stage !== 'read') return 'Bet while you read the question';
        if (!(g.tokens[name] > 0)) return 'No Sure Thing left';
        const on = !!msg.on, was = !!g.armed[name];
        g.decided[name] = true;
        if (on) g.armed[name] = true; else delete g.armed[name];
        if (on !== was) ev(s, { type: 'sure', who: name, on });
        return null;
      }
      if (msg.type === 'answer') {
        if (g.stage !== 'ask') return 'Not time to answer';
        if (name in g.ans) return 'Already locked in';
        if (now > g.deadline) return 'Too late';
        const k = +msg.pick; if (!(k >= 0 && k <= 3) || k !== Math.floor(k)) return 'Pick an answer';
        const T = askMs(s), seen = now - g.openAt;
        const told = typeof msg.ms === 'number' && isFinite(msg.ms) ? msg.ms : seen;
        const ms = Math.round(clamp(Math.max(told, seen - LAG_MS), 0, T));   // never more than LAG_MS faster than the server saw
        g.ans[name] = { pick: k, ms, at: now };
        ev(s, { type: 'locked', who: name, n: Object.keys(g.ans).length, of: live(s).length });
        if (allIn(s)) beat(s, now);
        return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const g = s.qz;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) { g.beat = null; toReveal(s, now); return true; }
      if (g.stage === 'intro') { toRead(s, now, 0); return true; }
      if (g.stage === 'read') { toAsk(s, now); return true; }
      if (g.stage === 'ask') { const late = live(s).filter(p => !(p.name in g.ans)).map(p => p.name); if (late.length) log(s, '⏰ ' + late.join(', ')); toReveal(s, now); return true; }
      if (g.stage === 'reveal') { afterReveal(s, now); return true; }
      if (g.stage === 'board') { toRead(s, now, g.idx + 1); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.qz && s.qz.deadline ? [s.qz.deadline] : []);
    // read: only those holding a token, so a bot (or an away player) gets to decide; the read clock always runs out on its own
    function needed(s) {
      const g = s.qz; if (!g || s.phase !== 'play' || g.beat) return [];
      if (g.stage === 'read') return live(s).map(p => p.name).filter(n => g.tokens[n] > 0 && !g.decided[n]);
      if (g.stage === 'ask') return live(s).map(p => p.name).filter(n => !(n in g.ans));
      return [];
    }
    // each bot's plan for the question: does it know it (by difficulty and its own skill), its pick, its time, its bet
    function planBots(s) {
      const g = s.qz, T = askMs(s), left = g.n - g.idx;
      live(s).forEach(p => {
        const n = p.name, sk = g.skill[n] || 0, d = g.cur.d;
        const know = Math.random() < clamp(BOT.know[d] + sk, 0.05, 0.97);
        const pick = know ? g.cur.right : rnd(4);
        // reading the four options, then thinking: quick when it knows, slow when it guesses
        const think = know ? 1200 + 900 * d * Math.random() + Math.random() * Math.random() * 4000 - 2500 * sk
                           : 3500 + Math.random() * 0.6 * T;
        const ms = Math.round(clamp(1600 + think, 1600, T - 400));
        const tok = g.tokens[n] || 0;
        const sure = tok > 0 && ((know && Math.random() < 0.14 + 0.1 * d) || (tok >= left && Math.random() < 0.85) || (!know && Math.random() < 0.12));
        g.bot[n] = { know, pick, ms, sure };
      });
    }
    function botMove(s, name) {
      const g = s.qz; if (!g || s.phase !== 'play' || g.beat) return null;
      const b = g.bot[name]; if (!b) return null;
      if (g.stage === 'read') return g.tokens[name] > 0 && !g.decided[name] ? { type: 'sure', on: b.sure } : null;
      if (g.stage === 'ask') return name in g.ans ? null : { type: 'answer', pick: b.pick, ms: b.ms };
      return null;
    }
    // a player who leaves keeps their score on the board; they are not waited for
    function kick(s, name) {
      const g = s.qz, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; delete g.armed[name]; log(s, '🚪 ' + name + ' left');
      if (live(s).length < MIN_P) { finish(s, 'empty'); return null; }
      if (g.beat) return null;
      if (g.stage === 'ask' && allIn(s)) beat(s, Date.now());
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.qz || { hist: [], gain: {}, before: {}, stats: {}, winners: [], tokens: {}, streak: {}, armed: {}, sure: {}, ans: {} };
      const me = name ? byName(s, name) : null, o = opts(s), st = g.stage || null, over = s.phase === 'over';
      let q = null;
      if (s.qz && g.cur && (st === 'read' || st === 'ask' || st === 'reveal')) {
        const b = BY_ID[g.cur.id];
        q = { id: b.id, i: g.idx, n: g.n, cat: b.cat, icon: CAT_OF[b.cat].icon, d: b.d, final: isFinal(g), text: b.text,
          order: g.cur.order.slice(), opts: st === 'read' ? null : g.cur.order.map(k => b.opts[k]), right: st === 'reveal' ? g.cur.right : null };
      }
      const T = askMs(s);
      const total = { intro: INTRO_MS, read: s.qz && g.cur ? readMs(BY_ID[g.cur.id], isFinal(g)) : 0, ask: T + GRACE_MS, reveal: REVEAL.end, board: BOARD_MS }[st] || 0;
      const mine = me && s.qz ? { tokens: g.tokens[me.name] || 0, armed: !!g.armed[me.name], sure: !!g.sure[me.name], streak: g.streak[me.name] || 0,
        pick: g.ans[me.name] ? g.ans[me.name].pick : null, res: st === 'reveal' && g.res ? (g.res.picks[me.name] || null) : null } : null;
      return {
        gameId: 'surething', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, score: p.score, chips: p.score, gone: !!p.gone, alive: !p.gone, place: p.place, seat: i,
          done: st === 'ask' ? p.name in g.ans : false, armed: st === 'read' && !!g.armed[p.name], sure: !!g.sure[p.name] && (st === 'ask' || st === 'reveal'),
          tokens: g.tokens[p.name] || 0, streak: g.streak[p.name] || 0, gain: g.gain[p.name] || 0, before: g.before[p.name] != null ? g.before[p.name] : p.score, rb: g.rb && g.rb[p.name] != null ? g.rb[p.name] : 0 })),
        stage: st, i: s.qz ? g.idx : -1, n: s.qz ? g.n : o.questions, round: g.round || 0, rounds: s.qz ? Math.ceil(g.n / PER_ROUND) : 0, perRound: PER_ROUND,
        nextRound: st === 'board' ? g.round + 1 : null,
        beat: !!g.beat, beatAgo: g.beat ? now - g.beat.at : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.beat ? DONE_MS : total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        // the clock players see while answering: the visible window only (the grace is silent)
        msAnswer: st === 'ask' && !g.beat ? Math.max(0, g.closeAt - now) : null, askMs: T,
        q, mine, res: (st === 'reveal' && g.res) ? JSON.parse(JSON.stringify(g.res)) : null, nIn: st === 'ask' ? Object.keys(g.ans).length : 0,
        pts: PTS, hist: over ? JSON.parse(JSON.stringify(g.hist)) : [], stats: over ? JSON.parse(JSON.stringify(g.stats)) : {},
        winners: g.winners || [], why: g.why || null,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(x => x.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, MIN_P, MAX_P, PER_ROUND, INTRO_MS, DONE_MS, BOARD_MS, GRACE_MS, LAG_MS, FINAL_READ_MS, REVEAL, PTS, BOT,
      BANK, BY_ID, CATS, readMs, speedPts, streakBonus, numOf, orderOf, planGame,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make;
  else root.SureThing = make(root.Engine, root.SureThingQ && root.SureThingQ.en);
})(this);
