/* Dead Drop: two rival spy rings, one table of twenty typed index cards, one-word clues (our lite take on the team word-clue
   genre). Pure state machine on the room (s.dd). Browser: window.DeadDrop = make(window.Engine, window.DeadDropWords).
   Node / server: require(...)(E).
   4–10 players in two rings, FOX and OWL; each ring has one HANDLER, who sees the key. The table is 4 × 5 = 20 cards:
   7 drops for each ring, 5 blanks, 1 burn.
     brief   your ring and your handler ("Got it"); anyone may switch ring (2+ stay on each) or take the handler's seat.
     write   THE DISPATCH (our twist): both handlers write their clue AT THE SAME TIME: one word and a number (1–4). Nobody
             waits for the other handler. At zero a clue is written for a handler who has not sent (flagged auto).
     reveal  both clues turn over together (a show).
     guess   one ring at a time, with its own clue: its agents pin cards (public) and open one. Own drop: go on (up to the
             number + 1). A blank or the other ring's drop: the turn ends. The burn: that ring loses at once. Stop after one.
             Then the other ring guesses with its clue. Then both handlers write again, and the ring that guessed second
             guesses first (so the order alternates and both rings hold 7 drops).
   A ring whose 7 drops are all open wins, whoever opened the last one. The numbers were tuned with test/drop-sim.js.
   No player-visible text here: log lines are { k, p } (keys in games/drop/strings.js) and the UI draws them with t(). */
(function (root) {
  'use strict';

  function make(E, W) {
    if (!W && typeof require === 'function') W = require('./words.js');
    const DEFAULTS = { clueSec: 90 };
    const OPTS_OK = { clueSec: [60, 90, 120, 0] };   // 0 = no clock anywhere
    const MIN = 4, MAX = 10, COLS = 4, ROWS = 5, CARDS = COLS * ROWS;
    const DROPS = 7, BLANKS = 5, BURNS = 1;          // 7 + 7 + 5 + 1 = 20
    const NMAX = 4, BONUS = 1;                       // a clue says 1–4; a ring may open up to the number + 1
    const TEAMS = ['fox', 'owl'];
    const BRIEF_SEC = 30, GUESS_SEC = 60;            // only when the table plays with a clock
    const DONE_MS = 900;                             // the last ✓ / the second clue shows before the next show (NAM-NGU §5b)
    const REVEAL_MS = 3400;                          // both clues turn over
    const MISS_MS = 1700;                            // a wrong card lands before the turn passes
    const HIT_MS = 1100;                             // the last allowed right card lands before the turn passes
    const END_MS = 2200;                             // the deciding card lands before the end screen

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    const isLive = (s, n) => { const p = byName(s, n); return !!p && !p.gone; };
    const other = t => (t === 'fox' ? 'owl' : 'fox');
    function log(s, k, p) { s.log.push({ k: 'drop.log.' + k, p: p || {} }); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.ddOpts || {});
    const clockOn = s => !!opts(s).clueSec;
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const teamOf = (s, n) => (s.dd.teams.fox.indexOf(n) >= 0 ? 'fox' : s.dd.teams.owl.indexOf(n) >= 0 ? 'owl' : null);
    const leadOf = (s, t) => s.dd.lead[t];
    const isLead = (s, n) => { const t = teamOf(s, n); return !!t && s.dd.lead[t] === n; };
    // who may open for a ring: its live agents (a ring left with only its handler: the handler opens too)
    function agents(s, t) {
      const g = s.dd, mem = g.teams[t].filter(n => isLive(s, n)), a = mem.filter(n => n !== g.lead[t]);
      return a.length ? a : mem;
    }
    const left = (s, t) => s.dd.key.filter((k, i) => k === t && !s.dd.open[i]).length;

    /* ---------- the clue check (the UI asks the same function, so a handler sees why before sending) ---------- */
    const norm = w => String(w == null ? '' : w).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase();
    // null if the clue may be sent, else a reason key: 'empty', 'one' (one word only), 'letters', 'long', 'board' (a face-down
    // word, or a word that starts the same: SNOW for SNOWMAN, SNOWMEN for SNOWMAN), 'n' (the number)
    function clueError(words, open, word, n) {
      const c = norm(word);
      if (!c) return 'empty';
      if (/\s/.test(c)) return 'one';
      if (!/^[A-Z][A-Z'-]*$/.test(c)) return 'letters';
      if (c.length > 16) return 'long';
      for (let i = 0; i < words.length; i++) {
        if (open && open[i]) continue;
        const b = norm(words[i]);
        if (c === b || (c.length >= 3 && b.indexOf(c) === 0) || (b.length >= 3 && c.indexOf(b) === 0)) return 'board';
        // the same word with another ending (SNOWMEN / SNOWMAN): 5+ letters in common at the start, all but the last two
        let k = 0; while (k < c.length && k < b.length && c[k] === b[k]) k++;
        if (k >= 5 && k >= Math.min(c.length, b.length) - 2) return 'board';
      }
      if (n != null && !(n === (n | 0) && n >= 1 && n <= NMAX)) return 'n';
      return null;
    }

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < MIN) return 'Dead Drop needs at least 4 players';
      if (ns.length > MAX) return 'Dead Drop is for 4–10 players';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = ns.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      // the same people as last game keep their rings, and each ring's handler moves on one; new people: fresh rings
      const last = s.ddLast, same = last && last.names.length === ns.length && ns.every(n => last.names.indexOf(n) >= 0);
      const teams = { fox: [], owl: [] }, lead = {};
      if (same) {
        TEAMS.forEach(t => { teams[t] = last.teams[t].slice(); const i = teams[t].indexOf(last.lead[t]); lead[t] = teams[t][(i + 1) % teams[t].length]; });
      } else {
        const sh = shuffle(ns.slice()), first = rnd(2);
        sh.forEach((n, i) => teams[TEAMS[(i + first) % 2]].push(n));
        TEAMS.forEach(t => { lead[t] = teams[t][0]; });
      }
      s.dd = { stage: 'brief', teams, lead, ready: [], words: [], key: [], open: [], by: [], round: 0, starter: TEAMS[rnd(2)], order: [],
        turn: null, clues: {}, sent: {}, hist: [], picks: {}, opened: 0, beat: null, deadline: null, stageAt: 0,
        side: null, why: null, winners: [], stats: {}, burnBy: null };
      deal(s);
      log(s, 'start', { n: ns.length });
      const now = Date.now();
      s.dd.stageAt = now; s.dd.deadline = clockOn(s) ? now + BRIEF_SEC * 1000 : null;
      ev(s, { type: 'brief' });
      s.players.forEach(p => { if (p.gone) s.dd.ready.push(p.name); });
      return null;
    }
    // twenty words not used in this room's last few games, and the key: 7 + 7 drops, 5 blanks, 1 burn
    function deal(s) {
      const g = s.dd, used = s.ddUsed = s.ddUsed || [];
      let pool = W.WORDS.filter(w => used.indexOf(w) < 0);
      if (pool.length < CARDS) { s.ddUsed = []; pool = W.WORDS.slice(); }
      g.words = shuffle(pool.slice()).slice(0, CARDS);
      s.ddUsed = s.ddUsed.concat(g.words).slice(-200);
      g.key = shuffle([].concat(Array(DROPS).fill('fox'), Array(DROPS).fill('owl'), Array(BLANKS).fill('blank'), Array(BURNS).fill('burn')));
      g.open = g.key.map(() => false); g.by = g.key.map(() => null);
    }
    function again(s) {
      if (s.phase === 'play') return 'Game still running';
      if (s.dd) s.ddLast = { names: s.players.map(p => p.name), teams: JSON.parse(JSON.stringify(s.dd.teams)), lead: Object.assign({}, s.dd.lead) };
      s.dd = null; return E.again(s);
    }
    function beat(s, now, ms, then, extra) { const g = s.dd; g.beat = Object.assign({ at: now, until: now + ms, then }, extra || {}); g.deadline = g.beat.until; }

    function toWrite(s, now) {
      const g = s.dd;
      g.round++; g.stage = 'write'; g.beat = null; g.stageAt = now; g.clues = {}; g.sent = {}; g.turn = null; g.picks = {};
      g.order = g.round % 2 ? [g.starter, other(g.starter)] : [other(g.starter), g.starter];
      g.deadline = clockOn(s) ? now + opts(s).clueSec * 1000 : null;
      log(s, 'round', { n: g.round });
      ev(s, { type: 'write', round: g.round, order: g.order.slice() });
      // a handler who left: the bot writes for them at once
      TEAMS.forEach(t => { if (!isLive(s, g.lead[t])) setClue(s, t, botClue(s, t), true); });
      if (TEAMS.every(t => g.sent[t])) beat(s, now, DONE_MS, 'reveal');
    }
    function setClue(s, t, c, auto) {
      const g = s.dd;
      g.clues[t] = { word: norm(c.word), n: c.n, auto: !!auto, by: g.lead[t], team: t, round: g.round, opened: [], end: null };
      g.sent[t] = true;
      ev(s, { type: 'sent', team: t });
    }
    function toReveal(s, now) {
      const g = s.dd;
      g.stage = 'reveal'; g.beat = null; g.stageAt = now; g.deadline = now + REVEAL_MS;
      TEAMS.forEach(t => log(s, 'clue', { name: g.clues[t].by, word: g.clues[t].word, n: g.clues[t].n }));
      ev(s, { type: 'reveal', clues: TEAMS.map(t => ({ team: t, word: g.clues[t].word, n: g.clues[t].n })) });
    }
    function toGuess(s, now, t) {
      const g = s.dd;
      g.stage = 'guess'; g.beat = null; g.stageAt = now; g.turn = t; g.picks = {}; g.opened = 0;
      g.deadline = clockOn(s) ? now + GUESS_SEC * 1000 : null;
      g.hist.push(g.clues[t]);
      ev(s, { type: 'turn', team: t, word: g.clues[t].word, n: g.clues[t].n });
      autoGuess(s, now);
    }
    // a ring with nobody left to open: the bot opens for them
    function autoGuess(s, now) {
      const g = s.dd;
      for (let k = 0; k < 30 && s.phase === 'play' && g.stage === 'guess' && !g.beat && !agents(s, g.turn).length; k++) {
        const m = botGuess(s, g.turn);
        if (m.type === 'stop') endTurn(s, now, 'stop'); else openCard(s, null, m.i, now);
      }
    }
    function openCard(s, name, i, now) {
      const g = s.dd, t = g.turn, k = g.key[i], c = g.clues[t];
      g.open[i] = k; g.by[i] = { name, team: t, round: g.round };
      c.opened.push(i); g.opened++;
      if (name) { const st = stat(s, name); st.opens = (st.opens || 0) + 1; if (k === t) st.right = (st.right || 0) + 1; else if (k === 'blank') st.blank = (st.blank || 0) + 1; else if (k === other(t)) st.gift = (st.gift || 0) + 1; }
      Object.keys(g.picks).forEach(n => { if (g.picks[n] === i) delete g.picks[n]; });
      log(s, 'open.' + (k === t ? 'own' : k === 'burn' ? 'burn' : k === 'blank' ? 'blank' : 'gift'), { name: name || '', word: g.words[i] });
      ev(s, { type: 'open', i, kind: k, team: t, by: name, word: g.words[i] });
      if (k === 'burn') { g.burnBy = name || null; c.end = 'burn'; beat(s, now, END_MS, 'end', { side: other(t), why: 'burn' }); return; }
      const done = TEAMS.find(x => left(s, x) === 0);
      if (done) { c.end = 'win'; beat(s, now, END_MS, 'end', { side: done, why: done === t ? 'drops' : 'gift' }); return; }
      if (k !== t) { c.end = k === 'blank' ? 'blank' : 'gift'; beat(s, now, MISS_MS, 'next'); return; }
      if (g.opened >= c.n + BONUS) { c.end = 'max'; beat(s, now, HIT_MS, 'next'); }
    }
    function endTurn(s, now, why) {
      const g = s.dd, c = g.clues[g.turn];
      if (c && !c.end) c.end = why;
      next(s, now);
    }
    function next(s, now) {
      const g = s.dd;
      if (g.turn === g.order[0]) toGuess(s, now, g.order[1]); else toWrite(s, now);
    }
    const stat = (s, n) => s.dd.stats[n] || (s.dd.stats[n] = {});
    function finish(s, side, why) {
      const g = s.dd; g.stage = 'end'; g.beat = null; g.deadline = null; g.stageAt = Date.now();
      g.side = side || null; g.why = why || (side ? 'drops' : null);
      g.winners = side ? g.teams[side].filter(n => isLive(s, n)) : [];
      s.players.forEach(p => { const won = side && g.teams[side].indexOf(p.name) >= 0; p.place = side ? (won ? 1 : 2) : null; p.score = won ? 1 : 0; p.chips = p.score; });
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, side ? 'win.' + side : 'ended', { why: g.why });
      ev(s, { type: 'gameover', side: g.side, why: g.why, winners: g.winners.slice() });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.dd, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, null, 'host'); return null; }
      if (['ready', 'switch', 'lead', 'clue', 'pick', 'open', 'stop'].indexOf(msg.type) < 0) return 'Not a move';
      if (g.beat) return 'One moment';
      const t = teamOf(s, name);
      if (msg.type === 'ready' || msg.type === 'switch' || msg.type === 'lead') {
        if (g.stage !== 'brief') return 'The game has started';
        if (msg.type === 'ready') {
          if (g.ready.indexOf(name) < 0) { g.ready.push(name); ev(s, { type: 'ready', who: name }); }
          if (s.players.every(q => g.ready.indexOf(q.name) >= 0)) beat(s, now, DONE_MS, 'write');
          return null;
        }
        if (msg.type === 'switch') {
          if (g.teams[t].length <= 2) return 'A ring needs two';
          g.teams[t].splice(g.teams[t].indexOf(name), 1); g.teams[other(t)].push(name);
          if (g.lead[t] === name) g.lead[t] = g.teams[t].find(n => isLive(s, n)) || g.teams[t][0];
          ev(s, { type: 'switch', who: name, team: other(t) });
          return null;
        }
        if (g.lead[t] === name) return 'You are the handler';
        g.lead[t] = name; ev(s, { type: 'lead', who: name, team: t });
        return null;
      }
      if (msg.type === 'clue') {
        if (g.stage !== 'write') return 'Not time to write';
        if (!isLead(s, name)) return 'Only the handler writes';
        if (g.sent[t]) return 'Already sent';
        const n = +msg.n, err = clueError(g.words, g.open, msg.word, n);
        if (err) return 'Clue refused: ' + err;
        setClue(s, t, { word: msg.word, n }, false);
        if (TEAMS.every(x => g.sent[x])) beat(s, now, DONE_MS, 'reveal');
        return null;
      }
      // pick, open, stop: the ring on turn
      if (g.stage !== 'guess') return 'Not time to guess';
      if (t !== g.turn || agents(s, t).indexOf(name) < 0) return 'Not your turn';
      if (msg.type === 'stop') { if (!g.opened) return 'Open one first'; endTurn(s, now, 'stop'); return null; }
      const i = +msg.i;
      if (!(i >= 0 && i < CARDS) || g.open[i]) return 'Pick a card on the table';
      if (msg.type === 'pick') {
        if (g.picks[name] === i) delete g.picks[name]; else g.picks[name] = i;
        ev(s, { type: 'pick', who: name, i: g.picks[name] == null ? null : i });
        return null;
      }
      openCard(s, name, i, now);
      return null;
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.dd;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) {
        const b = g.beat; g.beat = null;
        if (b.then === 'write') toWrite(s, now);
        else if (b.then === 'reveal') toReveal(s, now);
        else if (b.then === 'end') finish(s, b.side, b.why);
        else next(s, now);
        return true;
      }
      if (g.stage === 'brief') { toWrite(s, now); return true; }
      if (g.stage === 'write') {
        let n = 0; TEAMS.forEach(t => { if (!g.sent[t]) { setClue(s, t, botClue(s, t), true); n++; } });
        if (n) log(s, 'timeup', { n });
        toReveal(s, now); return true;
      }
      if (g.stage === 'reveal') { toGuess(s, now, g.order[0]); return true; }
      if (g.stage === 'guess') { log(s, 'timeup', { n: 1 }); endTurn(s, now, 'time'); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.dd && s.dd.deadline ? [s.dd.deadline] : []);
    function needed(s) {
      const g = s.dd; if (!g || s.phase !== 'play' || g.beat) return [];
      const L = live(s).map(p => p.name);
      if (g.stage === 'brief') return L.filter(n => g.ready.indexOf(n) < 0);
      if (g.stage === 'write') return TEAMS.filter(t => !g.sent[t]).map(t => g.lead[t]).filter(n => L.indexOf(n) >= 0);
      if (g.stage === 'guess') return agents(s, g.turn);
      return [];
    }

    /* ---------- bots ---------- */
    // A bot handler gives a theme's key (SEA) as its clue: the theme that covers the most of its ring's face-down drops, never
    // one that holds the burn, as few of the rest as it can. Bot agents open the face-down cards that theme lists.
    const P_NOISE = 0.14;
    function botClue(s, t) {
      const g = s.dd, best = [];
      W.KEYS.forEach(k => {
        if (clueError(g.words, g.open, k, 1)) return;
        const set = W.THEMES[k].map(w => w.toUpperCase());
        let own = 0, bad = 0, burn = 0;
        g.words.forEach((w, i) => { if (g.open[i] || set.indexOf(w) < 0) return; if (g.key[i] === t) own++; else if (g.key[i] === 'burn') burn++; else bad++; });
        if (!own || burn) return;
        best.push({ k, own, sc: own - 1.6 * bad + Math.random() * 0.5 });
      });
      best.sort((a, b) => b.sc - a.sc);
      if (best.length) return { word: best[0].k, n: Math.min(NMAX, best[0].own) };
      // no theme fits: any legal theme word, for one
      const any = W.KEYS.filter(k => !clueError(g.words, g.open, k, 1));
      return { word: any.length ? any[rnd(any.length)] : 'SECRET', n: 1 };
    }
    // the next card a bot agent opens for ring t, or stop
    function botGuess(s, t) {
      const g = s.dd, c = g.clues[t], set = (W.THEMES[c.word] || []).map(w => w.toUpperCase());
      const down = g.words.map((w, i) => i).filter(i => !g.open[i]);
      const hits = c.opened.filter(i => g.key[i] === t).length;
      if (g.opened && hits >= c.n) return { type: 'stop' };
      const cand = shuffle(down.filter(i => set.indexOf(g.words[i]) >= 0));
      if (!cand.length || Math.random() < P_NOISE) {
        if (g.opened && Math.random() < 0.6) return { type: 'stop' };
        return { type: 'open', i: down[rnd(down.length)] };   // a hunch (or a misread clue)
      }
      return { type: 'open', i: cand[0] };
    }
    function botMove(s, name) {
      const g = s.dd; if (!g || s.phase !== 'play' || g.beat) return null;
      const p = byName(s, name); if (!p || p.gone) return null;
      if (g.stage === 'brief') return g.ready.indexOf(name) < 0 ? { type: 'ready' } : null;
      const t = teamOf(s, name);
      if (g.stage === 'write') { if (!isLead(s, name) || g.sent[t]) return null; const c = botClue(s, t); return { type: 'clue', word: c.word, n: c.n }; }
      if (g.stage === 'guess') {
        if (t !== g.turn || agents(s, t).indexOf(name) < 0) return null;
        const m = botGuess(s, t);
        if (m.type === 'stop' && !g.opened) return { type: 'open', i: g.words.map((w, i) => i).filter(i => !g.open[i])[0] };
        return m;
      }
      return null;
    }
    // a player who leaves keeps their place in the ring: the handler's seat passes to a teammate who is still here, and the
    // bots open for a ring with nobody left
    function kick(s, name) {
      const g = s.dd, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, 'left', { name }); ev(s, { type: 'left', who: name });
      if (live(s).length < 2) { finish(s, null, 'empty'); return null; }
      const t = teamOf(s, name);
      if (!g.teams[t].some(n => isLive(s, n))) { beat(s, Date.now(), 300, 'end', { side: other(t), why: 'gone' }); return null; }
      if (g.lead[t] === name && !(g.stage === 'write' && g.sent[t])) { g.lead[t] = g.teams[t].find(n => isLive(s, n)); ev(s, { type: 'lead', who: g.lead[t], team: t }); }
      if (g.beat) return null;
      const now = Date.now();
      delete g.picks[name];
      if (g.stage === 'brief') { if (g.ready.indexOf(name) < 0) g.ready.push(name); if (s.players.every(q => g.ready.indexOf(q.name) >= 0)) beat(s, now, DONE_MS, 'write'); }
      else if (g.stage === 'guess') autoGuess(s, now);
      return null;
    }

    /* ---------- view ---------- */
    // Never the key to an agent (only opened cards), never a clue before both are revealed (only the handler's own).
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.dd || { teams: { fox: [], owl: [] }, lead: {}, ready: [], words: [], key: [], open: [], by: [], hist: [], clues: {}, sent: {}, picks: {}, stats: {}, winners: [], order: [] };
      const me = name ? byName(s, name) : null, st = g.stage, over = s.phase === 'over', o = opts(s);
      const mine = me && s.dd ? me.name : null, myTeam = mine ? teamOf(s, mine) : null, iLead = !!(mine && isLead(s, mine));
      const seeKey = over || (iLead && st !== 'end');
      const total = { brief: clockOn(s) ? BRIEF_SEC * 1000 : 0, write: o.clueSec * 1000, reveal: REVEAL_MS, guess: clockOn(s) ? GUESS_SEC * 1000 : 0 }[st] || 0;
      const shown = st === 'reveal' || st === 'guess' || st === 'end';   // this round's clues are public
      const pub = c => (c ? { word: c.word, n: c.n, auto: c.auto, by: c.by, team: c.team, round: c.round, opened: c.opened.slice(), end: c.end } : null);
      const clues = {};
      TEAMS.forEach(t => { const c = g.clues[t]; clues[t] = c && (shown || (iLead && myTeam === t)) ? pub(c) : null; });
      return {
        gameId: 'drop', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, seat: i, gone: !!p.gone, alive: !p.gone, place: p.place, score: p.score, chips: p.score,
          team: s.dd ? teamOf(s, p.name) : null, lead: !!(s.dd && isLead(s, p.name)), ready: g.ready.indexOf(p.name) >= 0 })),
        // mine
        myTeam, iLead, canOpen: !!(mine && st === 'guess' && !g.beat && g.turn === myTeam && agents(s, myTeam).indexOf(mine) >= 0),
        // the table
        stage: st || null, round: g.round || 0, order: (g.order || []).slice(), turn: g.turn || null, starter: g.starter || null,
        teams: JSON.parse(JSON.stringify(g.teams)), lead: Object.assign({}, g.lead),
        words: g.words.slice(), open: g.open.slice(), by: JSON.parse(JSON.stringify(g.by)),
        key: seeKey ? g.key.slice() : null,
        left: s.dd ? { fox: left(s, 'fox'), owl: left(s, 'owl') } : { fox: 0, owl: 0 }, drops: DROPS, cols: COLS, rows: ROWS, nmax: NMAX, bonus: BONUS,
        sent: Object.assign({}, g.sent), clues, picks: st === 'guess' ? Object.assign({}, g.picks) : {}, opened: g.opened || 0,
        hist: (g.hist || []).map(pub),
        beat: !!g.beat, beatAgo: g.beat ? now - g.beat.at : null, beatThen: g.beat ? g.beat.then : null, beatSide: g.beat ? g.beat.side || null : null, beatWhy: g.beat ? g.beat.why || null : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.beat ? g.beat.until - g.beat.at : total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        side: g.side || null, why: g.why || null, winners: g.winners || [], burnBy: over ? g.burnBy || null : null,
        stats: over ? JSON.parse(JSON.stringify(g.stats)) : {},
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, MIN, MAX, COLS, ROWS, CARDS, DROPS, BLANKS, BURNS, NMAX, BONUS, TEAMS, BRIEF_SEC, GUESS_SEC, DONE_MS, REVEAL_MS, MISS_MS, HIT_MS, END_MS,
      norm, clueError, botClue, botGuess, W,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.DeadDrop = make(root.Engine, root.DeadDropWords);
})(this);
