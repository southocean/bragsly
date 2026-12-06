/* Lids Up (id bigfib): raccoons in a back alley bluffing about what's under their bin lids (our lite take on the bluff-and-call dice genre).
   Pure state machine on the room (s.bf). Browser: window.BigFib = make(window.Engine). Node / server: require(...)(E).
   Everyone has a few dice hidden under a lid (the stash): 6 at 2 players … 3 at 7–8. A face of 1 is the MOON and counts as
   any face (it can't be bid). A game is a run of rounds; each round:
     roll    everyone shakes their stash (a beat). Round 1 starts with a random seat; later rounds with the last round's loser.
     bid     in seat order, raise the claim about ALL dice in the alley ("at least five 4s"): a higher count of any face, or the
             same count of a higher face. Or call "Liar!" on the claim before yours. Clock turnSec (0 = no clock): at zero your
             marked bid goes in, or the smallest raise on the face you hold most (flagged auto). The clock never calls Liar for you.
     side    PICK A SIDE (our twist): when Liar! is called, everyone else at the table secretly backs the claim or the caller,
             all at once (a short window; no pick = sit it out). Everyone in → a short beat (the last ✓ shows), then the reveal.
     reveal  every lid comes off; the matching dice (the face + moons) are counted. Claim true → the caller loses a die; claim
             false → the claimer loses a die. The showdown's winner and everyone on the right side grab a shiny (+1 point).
   No full elimination: the game ends the moment anyone loses their last die. Most dice left wins; shinies break ties.
   No player-visible text here: log lines are { k, p } (keys in games/bigfib/strings.js) and the UI draws them with t(). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { turnSec: 30, hints: 'on' };
    const OPTS_OK = { turnSec: [20, 30, 45, 0], hints: ['on', 'off'] };      // 0 = no clock
    const MIN = 2, MAX = 8, FACES = 6, MOON = 1;
    const DICE = { 2: 6, 3: 5, 4: 5, 5: 4, 6: 4, 7: 3, 8: 3 };              // dice per player: an alley of 12–24 dice
    const MAX_ROUNDS = 60;                                                   // a safety net; a real game ends far sooner
    const ROLL_MS = 1800;           // the lids rattle
    const CALL_MS = 1200;           // "Liar!" lands (when nobody is left to pick a side)
    const SIDE_MS = 7000;           // pick a side (always timed: a short moment; no pick = sit it out)
    const DONE_MS = 700;            // the last ✓ shows before the reveal (NAM-NGU §5b)
    const REVEAL_MS = 2400;         // the lids lift and the count starts
    const REVEAL_PER = 450;         // per stash counted
    const LOSE_MS = 1600;           // the die rolls away, the shinies fly

    const rnd = n => Math.floor(Math.random() * n);
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    const names = s => s.players.map(p => p.name);
    function log(s, k, p) { s.log.push({ k: 'bigfib.log.' + k, p: p || {} }); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.bfOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const stat = (s, n, k, v) => { const st = s.bf.stats[n] || (s.bf.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const statMax = (s, n, k, v) => { const st = s.bf.stats[n] || (s.bf.stats[n] = {}); if (!(st[k] >= v)) st[k] = v; };
    const total = s => names(s).reduce((a, n) => a + s.bf.dice[n].length, 0);
    const matches = (dice, f) => dice.filter(d => d === f || d === MOON).length;
    const countAll = (s, f) => names(s).reduce((a, n) => a + matches(s.bf.dice[n], f), 0);
    const cur = s => s.players[s.bf.turn].name;

    /* ---------- the odds (the lite cut for casual players: a hint, never a sum to do) ---------- */
    // P(at least `need` matches among `unknown` dice), each matching with chance 1/3 (its face or a moon)
    function atLeast(need, unknown) {
      if (need <= 0) return 1;
      if (need > unknown) return 0;
      const p = 1 / 3; let sum = 0, c = 1;                                 // c = C(unknown, x)
      for (let x = 0; x <= unknown; x++) {
        if (x > 0) c = c * (unknown - x + 1) / x;
        if (x >= need) sum += c * Math.pow(p, x) * Math.pow(1 - p, unknown - x);
      }
      return Math.min(1, sum);
    }
    // the chance a claim is true as player n sees it (n = null: nobody's dice known, the TV's public odds)
    function oddsFor(s, n, bid) {
      const mine = n && s.bf.dice[n] ? s.bf.dice[n] : [];
      return atLeast(bid.n - matches(mine, bid.f), total(s) - mine.length);
    }
    const legal = (s, bid, n, f) => Number.isInteger(n) && Number.isInteger(f) && f >= 2 && f <= FACES && n >= 1 && n <= total(s) &&
      (!bid || n > bid.n || (n === bid.n && f > bid.f));
    // the smallest legal claim on face f over the current one (null if none fits the alley)
    function minRaise(s, f) {
      const b = s.bf.bid, n = !b ? 1 : f > b.f ? b.n : b.n + 1;
      return legal(s, b, n, f) ? { n, f } : null;
    }

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < MIN) return 'Lids Up needs at least 2 players';
      if (ns.length > MAX) return 'Lids Up is for 2–8 players';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = ns.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      s.bf = { round: 0, stage: 'roll', per: DICE[ns.length], dice: {}, start: rnd(ns.length), turn: 0, bid: null, bids: [], marks: {},
        caller: null, sides: {}, side: [], beat: null, deadline: null, stageAt: 0, reveal: null, hist: [], stats: {}, auto: false,
        winners: [], why: null };
      ns.forEach(n => { s.bf.dice[n] = []; });
      log(s, 'start', { n: ns.length, d: s.bf.per });
      toRoll(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.bf = null; return E.again(s); }

    function roll(n) { const a = []; for (let i = 0; i < n; i++) a.push(1 + rnd(FACES)); return a.sort((x, y) => x - y); }
    function toRoll(s, now) {
      const g = s.bf;
      g.round++; g.stage = 'roll'; g.beat = null; g.stageAt = now; g.deadline = now + ROLL_MS;
      g.bid = null; g.bids = []; g.marks = {}; g.caller = null; g.sides = {}; g.side = []; g.reveal = null; g.auto = false;
      names(s).forEach(n => { g.dice[n] = roll(g.round === 1 ? g.per : g.dice[n].length); });
      g.turn = g.start;
      log(s, 'round', { r: g.round, name: cur(s) });
      ev(s, { type: 'roll', round: g.round, first: cur(s) });
    }
    function toBid(s, now) {
      const g = s.bf;
      g.stage = 'bid'; g.beat = null; g.stageAt = now; g.marks = {}; g.auto = false;
      const sec = opts(s).turnSec; g.deadline = sec ? now + sec * 1000 : null;
      ev(s, { type: 'turn', who: cur(s), bid: g.bid ? { n: g.bid.n, f: g.bid.f } : null });
      ghosts(s, now);
    }
    // a player who left keeps the seat: on their turn the bots play for them at once
    function ghosts(s, now) {
      const g = s.bf; let guard = 0;
      while (s.phase === 'play' && g.stage === 'bid' && !g.beat && byName(s, cur(s)).gone && guard++ < 200) {
        const m = think(s, cur(s));
        if (m.type === 'call') doCall(s, cur(s), now); else doBid(s, cur(s), m.n, m.f, now, false);
      }
    }
    function doBid(s, n, cnt, f, now, auto) {
      const g = s.bf;
      g.bid = { n: cnt, f, by: n, auto: !!auto };
      g.bids.push({ by: n, n: cnt, f, auto: !!auto });
      statMax(s, n, 'bigBid', cnt);
      if (auto && !byName(s, n).gone) stat(s, n, 'timeouts');
      log(s, auto ? 'autobid' : 'bid', { name: n, n: cnt, f });
      ev(s, { type: 'bid', who: n, n: cnt, f, auto: !!auto });
      g.turn = (g.turn + 1) % s.players.length;
      toBid(s, now);
    }
    function doCall(s, n, now) {
      const g = s.bf;
      g.caller = n; g.marks = {};
      log(s, 'call', { name: n, by: g.bid.by, n: g.bid.n, f: g.bid.f });
      ev(s, { type: 'call', who: n, by: g.bid.by, n: g.bid.n, f: g.bid.f });
      // everyone but the claimer and the caller picks a side; players who left sit it out
      g.side = names(s).filter(x => x !== n && x !== g.bid.by);
      g.sides = {};
      g.stageAt = now;
      if (g.side.some(x => !byName(s, x).gone)) { g.stage = 'side'; g.beat = null; g.deadline = now + SIDE_MS; ev(s, { type: 'side', who: g.side.slice() }); sideDone(s, now); }
      else { g.stage = 'side'; g.beat = { at: now, until: now + CALL_MS, then: 'reveal' }; g.deadline = g.beat.until; }
    }
    const sideOpen = s => s.bf.side.filter(x => !byName(s, x).gone && !s.bf.sides[x]);
    function sideDone(s, now) {
      const g = s.bf;
      if (g.stage === 'side' && !g.beat && !sideOpen(s).length) { g.beat = { at: now, until: now + DONE_MS, then: 'reveal' }; g.deadline = g.beat.until; }
    }
    function toReveal(s, now) {
      const g = s.bf, b = g.bid, ns = names(s);
      const dice = {}; ns.forEach(n => { dice[n] = g.dice[n].slice(); });
      const count = countAll(s, b.f), truth = count >= b.n;
      const loser = truth ? g.caller : b.by, winner = truth ? b.by : g.caller;
      // the lids lift from the caller's left round the table; the claimer's stash last (bad news last, NAM-NGU §5c)
      const k = ns.length, ci = ns.indexOf(g.caller), order = [];
      for (let i = 1; i <= k; i++) { const n = ns[(ci + i) % k]; if (n !== b.by) order.push(n); }
      order.push(b.by);
      const right = [], wrong = [], sides = Object.assign({}, g.sides);
      g.side.forEach(n => { const v = sides[n]; if (!v) return; if ((v === 'back') === truth) right.push(n); else wrong.push(n); });
      // a shiny for whoever won the showdown, and one for everyone on the right side
      [winner].concat(right).forEach(n => { const p = byName(s, n); p.score++; p.chips = p.score; });
      right.forEach(n => stat(s, n, 'sideRight'));
      wrong.forEach(n => stat(s, n, 'sideWrong'));
      // the bids that got past: a claim that was false when made but nobody called it
      g.bids.slice(0, -1).forEach(x => { if (countAll(s, x.f) < x.n) stat(s, x.by, 'liesPassed'); });
      if (truth) { stat(s, g.caller, 'callsWrong'); stat(s, b.by, 'held'); } else { stat(s, g.caller, 'callsRight'); stat(s, b.by, 'caught'); }
      g.dice[loser] = g.dice[loser].slice(0, -1);
      const per = order.filter(n => dice[n].length).length;
      const t = { count: REVEAL_MS + REVEAL_PER * per, end: REVEAL_MS + REVEAL_PER * per + LOSE_MS };
      g.reveal = { round: g.round, bid: { n: b.n, f: b.f, by: b.by }, caller: g.caller, dice, order, count, truth, loser, winner, sides, right, wrong,
        out: g.dice[loser].length === 0, t };
      g.hist.push({ round: g.round, bid: { n: b.n, f: b.f, by: b.by }, caller: g.caller, count, truth, loser, winner, bids: g.bids.length,
        right: right.slice(), wrong: wrong.slice(), left: Object.fromEntries(ns.map(n => [n, g.dice[n].length])) });
      g.stage = 'reveal'; g.beat = null; g.stageAt = now; g.deadline = now + t.end;
      log(s, truth ? 'held' : 'caught', { by: b.by, caller: g.caller, claim: b.n, f: b.f, n: count });
      log(s, 'lose', { name: loser, n: g.dice[loser].length });
      if (right.length) log(s, 'side', { names: right.slice(), n: right.length });
      ev(s, { type: 'reveal', truth, count, loser, winner, right: right.slice(), out: g.reveal.out });
      g.start = ns.indexOf(loser);
    }
    function afterReveal(s, now) {
      const g = s.bf;
      if (names(s).some(n => !g.dice[n].length)) { finish(s, 'out'); return; }
      if (g.round >= MAX_ROUNDS) { finish(s, 'cap'); return; }
      toRoll(s, now);
    }
    function finish(s, why) {
      const g = s.bf; g.stage = 'end'; g.beat = null; g.deadline = null; g.why = why || null; g.stageAt = Date.now();
      s.players.forEach(p => { p.dice = g.dice[p.name].length; });
      const key = p => p.dice * 1000 + p.score;
      const ranked = s.players.slice().sort((a, b) => key(b) - key(a) || (a.gone ? 1 : 0) - (b.gone ? 1 : 0));
      let place = 0, last = null;
      ranked.forEach((p, i) => { if (key(p) !== last) { place = i + 1; last = key(p); } p.place = place; });
      // a player who left can't win; the best of those still at the table do
      const pool = ranked.filter(p => !p.gone).length ? ranked.filter(p => !p.gone) : ranked;
      const best = pool.length ? key(pool[0]) : 0;
      g.winners = pool.filter(p => key(p) === best).map(p => p.name);
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, 'win', { names: g.winners.slice(), n: g.winners.length });
      ev(s, { type: 'gameover', winners: g.winners.slice(), why: why || null });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.bf, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, 'host'); return null; }
      if (['bid', 'mark', 'call', 'side'].indexOf(msg.type) < 0) return 'Not a move';
      if (g.beat) return 'One moment';
      if (msg.type === 'side') {
        if (g.stage !== 'side') return 'Not time to pick a side';
        if (g.side.indexOf(name) < 0) return 'You are in this one';
        if (msg.pick !== 'back' && msg.pick !== 'doubt') return 'Back it or doubt it';
        const first = !g.sides[name];
        g.sides[name] = msg.pick;                                          // may be changed until the window shuts
        if (first) ev(s, { type: 'sided', who: name });
        sideDone(s, now);
        return null;
      }
      if (g.stage !== 'bid') return 'Not time to bid';
      if (cur(s) !== name) return 'Not your turn';
      if (msg.type === 'mark') {
        if (msg.n == null) { delete g.marks[name]; return null; }
        if (!legal(s, g.bid, +msg.n, +msg.f)) return 'Raise the claim';
        g.marks[name] = { n: +msg.n, f: +msg.f }; return null;
      }
      if (msg.type === 'call') { if (!g.bid) return 'Nothing to call yet'; doCall(s, name, now); return null; }
      const n = +msg.n, f = +msg.f;
      if (!legal(s, g.bid, n, f)) return 'Raise the claim';
      doBid(s, name, n, f, now, false);
      return null;
    }

    /* ---------- clocks ---------- */
    // at zero: my marked claim, or the smallest raise on the face I hold most; Liar! only when no raise fits at all
    function autoMove(s, n) {
      const g = s.bf, m = g.marks[n];
      if (m && legal(s, g.bid, m.n, m.f)) return { type: 'bid', n: m.n, f: m.f };
      const mine = g.dice[n], faces = [2, 3, 4, 5, 6].sort((a, b) => matches(mine, b) - matches(mine, a) || b - a);
      for (const f of faces) { const r = minRaise(s, f); if (r) return { type: 'bid', n: r.n, f: r.f }; }
      return { type: 'call' };
    }
    function tick(s, now) {
      const g = s.bf;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) { g.beat = null; toReveal(s, now); return true; }
      if (g.stage === 'roll') { toBid(s, now); return true; }
      if (g.stage === 'bid') {
        const n = cur(s), m = autoMove(s, n);
        log(s, 'timeup', { name: n });
        if (m.type === 'call') { g.auto = true; doCall(s, n, now); } else doBid(s, n, m.n, m.f, now, true);
        return true;
      }
      if (g.stage === 'side') { toReveal(s, now); return true; }
      if (g.stage === 'reveal') { afterReveal(s, now); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.bf && s.bf.deadline ? [s.bf.deadline] : []);
    function needed(s) {
      const g = s.bf; if (!g || s.phase !== 'play' || g.beat) return [];
      if (g.stage === 'bid') return byName(s, cur(s)).gone ? [] : [cur(s)];
      if (g.stage === 'side') return sideOpen(s);
      return [];
    }

    /* ---------- bots: a sensible alley raccoon ---------- */
    // how likely the standing claim is, as n sees it; the claimer probably holds one or two of the face, so lean that way
    function believe(s, n) {
      const g = s.bf, b = g.bid; if (!b) return 1;
      const mine = g.dice[n], need = b.n - matches(mine, b.f), unknown = total(s) - mine.length;
      if (b.by === n) return atLeast(need, unknown);
      const other = g.dice[b.by].length;
      return other ? (atLeast(need, unknown) + atLeast(need - 1, unknown - 1)) / 2 : atLeast(need, unknown);
    }
    function think(s, n, noise) {
      const g = s.bf, mine = g.dice[n], unknown = total(s) - mine.length, z = noise == null ? 0.06 : noise;
      const jitter = () => (Math.random() * 2 - 1) * z;
      const raises = [2, 3, 4, 5, 6].map(f => minRaise(s, f)).filter(Boolean)
        .map(r => ({ n: r.n, f: r.f, p: atLeast(r.n - matches(mine, r.f), unknown) + jitter() }));
      if (!g.bid) {
        // open on the face I hold most, near the expected count; now and then on a face I don't hold (a fib)
        let f = [2, 3, 4, 5, 6].sort((a, b) => matches(mine, b) - matches(mine, a) || rnd(3) - 1)[0];
        if (Math.random() < 0.15) f = 2 + rnd(5);
        const exp = matches(mine, f) + unknown / 3;
        const n = Math.max(1, Math.min(total(s), Math.floor(exp - 0.5 - Math.random())));
        return { type: 'bid', n, f };
      }
      const pt = believe(s, n);
      if (!raises.length) return { type: 'call' };
      raises.sort((a, b) => b.p - a.p);
      let pick = raises[0];
      // a bluff now and then: a plausible raise on another face
      if (Math.random() < 0.12) { const ok = raises.filter(r => r.p > 0.3); if (ok.length) pick = ok[rnd(ok.length)]; }
      // call when the claim looks worse than my best raise looks good (a raise that is false may still slip past)
      if (1 - pt + jitter() > pick.p + 0.12) return { type: 'call' };
      return { type: 'bid', n: pick.n, f: pick.f };
    }
    function botMove(s, name) {
      const g = s.bf; if (!g || s.phase !== 'play' || g.beat) return null;
      const p = byName(s, name); if (!p || p.gone) return null;
      if (g.stage === 'side') {
        if (g.side.indexOf(name) < 0 || g.sides[name]) return null;
        return { type: 'side', pick: believe(s, name) + (Math.random() * 2 - 1) * 0.1 >= 0.5 ? 'back' : 'doubt' };
      }
      if (g.stage !== 'bid' || cur(s) !== name) return null;
      const m = think(s, name);
      return m.type === 'call' ? { type: 'call' } : { type: 'bid', n: m.n, f: m.f };
    }
    // a player who leaves keeps the seat and the dice: the bots play their turns; they sit out sides; they can't win
    function kick(s, name) {
      const g = s.bf, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, 'left', { name });
      const now = Date.now();
      if (live(s).length < 2) { finish(s, 'empty'); return null; }
      if (g.stage === 'bid' && !g.beat) ghosts(s, now);
      else if (g.stage === 'side') sideDone(s, now);
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.bf || { dice: {}, marks: {}, sides: {}, side: [], bids: [], hist: [], stats: {}, winners: [] };
      const me = name ? byName(s, name) : null, st = g.stage, over = s.phase === 'over', o = opts(s);
      const inPlay = !!s.bf && s.phase === 'play';
      // my own stash only; nobody (the TV included) sees another lid before the reveal
      const hand = me && g.dice[me.name] ? g.dice[me.name].slice() : [];
      const shown = (st === 'reveal' || over) && g.reveal ? JSON.parse(JSON.stringify(g.reveal)) : null;
      const T = s.bf ? total(s) : 0, hints = o.hints === 'on';
      const odds = hints && g.bid && inPlay ? oddsFor(s, me ? me.name : null, g.bid) : null;
      const stageTotal = { roll: ROLL_MS, bid: o.turnSec * 1000, side: SIDE_MS, reveal: g.reveal ? g.reveal.t.end : 0 }[st] || 0;
      return {
        gameId: 'bigfib', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, score: p.score, chips: p.score, gone: !!p.gone, alive: !p.gone, place: p.place, seat: i,
          dice: (g.dice[p.name] || []).length,
          turn: inPlay && st === 'bid' && cur(s) === p.name,
          // a side is secret until the lids lift: others see only that it's in
          inSide: st === 'side' && g.side.indexOf(p.name) >= 0, done: st === 'side' ? !!g.sides[p.name] : false })),
        stage: st || null, round: g.round || 0, per: g.per || 0, total: T, faces: FACES, moon: MOON,
        turn: inPlay && (st === 'bid' || st === 'roll') ? cur(s) : null,
        bid: g.bid ? { n: g.bid.n, f: g.bid.f, by: g.bid.by, auto: !!g.bid.auto } : null,
        bids: inPlay || over ? g.bids.map(b => ({ by: b.by, n: b.n, f: b.f, auto: !!b.auto })) : [],
        caller: g.caller || null,
        beat: !!g.beat, beatAgo: g.beat ? now - g.beat.at : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.beat ? (g.beat.until - g.beat.at) : stageTotal, stageAgo: g.stageAt ? now - g.stageAt : 0,
        hand, mark: me && g.marks[me.name] ? Object.assign({}, g.marks[me.name]) : null,
        mySide: me && g.sides[me.name] ? g.sides[me.name] : null, canSide: !!(me && st === 'side' && !g.beat && g.side.indexOf(me.name) >= 0),
        sideDone: st === 'side' ? Object.keys(g.sides).length : 0, sideOf: st === 'side' ? g.side.filter(x => !byName(s, x).gone).length : 0,
        // the hint (lobby option): the chance the standing claim is true, from my lid (the TV: from no lid at all)
        hints, odds, unknown: T - hand.length,
        reveal: shown,
        hist: over ? JSON.parse(JSON.stringify(g.hist)) : [], stats: over ? JSON.parse(JSON.stringify(g.stats)) : {},
        winners: g.winners || [], why: g.why || null,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, MIN, MAX, FACES, MOON, DICE, MAX_ROUNDS, ROLL_MS, CALL_MS, SIDE_MS, DONE_MS, REVEAL_MS, REVEAL_PER, LOSE_MS,
      atLeast, oddsFor, legal, minRaise, matches, countAll, total, believe, think, autoMove,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.BigFib = make(root.Engine);
})(this);
