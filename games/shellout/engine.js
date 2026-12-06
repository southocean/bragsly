/* Shell Out: a snail derby you bet on (our lite take on the bet-on-a-race genre, mechanics of Camel Up). Pure state machine on the
   room (state in s.sh, lobby options in s.shOpts). Browser: window.ShellOut = make(window.Engine). Node / server: require(...)(E).
   2–8 players. Four snails (r Ruby, b Sky, y Sunny, g Moss) race up a 15-stone garden path to the lettuce. Nobody owns a snail:
   everyone bets. A snail carries every snail on its back and lands on top of whatever is on its stone (piggyback).
     turn   the player whose turn it is does one thing:
              roll    TWO dice come out of the pot (THE TWIST): the player picks which one runs (+1 coin); the other goes back
              ticket  take the top leg ticket of a snail (6, 4, 2)
              final   lay one of their four race cards face down, to win or to lose (each snail once per player)
            Clock turnSec (0 = none): at zero the clock rolls and picks the first die.
     pick   the two dice are on the table; the roller taps one (PICK_SEC; at zero the first runs).
     run    the snail (and its riders) hop up the path, or the slug slides down it: a beat to watch (RUN_MS + HOP_MS a stone).
     leg    when 4 of the 5 dice have run (3 of 4 without the slug), the leg is scored: the leader pays each of its tickets
            in full, the second pays half (3 / 2 / 1, each way), any other snail costs 1. A beat (LEG_MS), then the next leg.
   THE SLUG (lobby option, on by default) crawls the wrong way on its own die (2 2 3 3 4 4); from stone 1 it starts again at 15.
   The stack on the stone where it stops slips back one stone (on top of anything there). It never carries, never ranks.
   The race ends the moment a snail passes stone 15: the leg is scored, then the race cards: right cards pay 10, 6, 4, 2, then 1
   each in the order they were laid; wrong cards cost 1. Most coins wins; coins never go below 0.
   No player-visible text here (NAM-NGU D13): log lines are { k: 'shellout.log.<key>', p }; snails travel as ids. */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { turnSec: 30, slug: 1 };
    const OPTS_OK = { turnSec: [20, 30, 45, 0], slug: [1, 0] };
    const MIN = 2, MAX = 8;
    const SNAILS = ['r', 'b', 'y', 'g'];           // Ruby, Sky, Sunny, Moss
    const SLUG = 'x';
    const TRACK = 15;                               // stones; past 15 is the lettuce
    const DIE = [1, 2, 2, 3, 3, 4];                 // a snail's die
    const SLUG_DIE = [2, 2, 3, 3, 4, 4];            // the slug's die
    const START = [1, 2];                           // set-up: each snail starts on stone 1 or 2
    const TICKETS = [6, 4, 2];                      // the leg tickets of each snail, top first
    const PLACE = v => Math.floor(v / 2);           // the second snail pays half (each way)
    const MISS = 1;                                 // any other snail costs this
    const FINALS = [10, 6, 4, 2, 1];                // right race cards, in the order laid (1 after the fifth)
    const WRONG = 1;                                // a wrong race card costs this
    const PURSE = 2;                                // coins to start
    const ROLL_PAY = 1;
    const PICK_SEC = 12;
    const RUN_MS = 900, HOP_MS = 380, SLIME_MS = 900, LEG_MS = 5200;

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    function log(s, k, p) { s.log.push({ k: 'shellout.log.' + k, p: p || {} }); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => { const o = Object.assign({}, DEFAULTS, s.shOpts || {}); Object.keys(OPTS_OK).forEach(k => { if (OPTS_OK[k].indexOf(o[k]) < 0) o[k] = DEFAULTS[k]; }); return o; };
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const stat = (s, n, k, v) => { const st = s.sh.stats[n] || (s.sh.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const statMax = (s, n, k, v) => { const st = s.sh.stats[n] || (s.sh.stats[n] = {}); if (st[k] == null || v > st[k]) st[k] = v; };
    const dieOf = c => (c === SLUG ? SLUG_DIE : DIE);
    const legDice = g => (g.slugOn ? 4 : 3);      // dice that run before a leg ends
    const cur = s => s.players[s.sh.turn];

    /* ---------- the path (pure helpers, shared by the bots' sims) ---------- */
    // board: { t: { stone: [ids bottom → top] }, slug: stone | null }
    const cloneB = b => { const t = {}; Object.keys(b.t).forEach(k => { t[k] = b.t[k].slice(); }); return { t, slug: b.slug }; };
    function where(b, c) { for (const k of Object.keys(b.t)) { const i = b.t[k].indexOf(c); if (i >= 0) return { at: +k, i }; } return null; }
    // move snail c by n: it carries its riders and lands on top of the target stone. Returns what moved.
    function moveSnail(b, c, n) {
      const w = where(b, c), from = w.at, st = b.t[from], ride = st.slice(w.i);
      st.length = w.i; if (!st.length) delete b.t[from];
      const to = from + n; b.t[to] = (b.t[to] || []).concat(ride);
      return { from, to, ride, below: w.i, under: (b.t[to].length - ride.length) };
    }
    // the slug slides back n (wrapping from stone 1 to 15); the stack where it stops slips back one stone
    function moveSlug(b, n) {
      const from = b.slug; let to = from - n; while (to < 1) to += TRACK;
      b.slug = to;
      let slimed = null;
      if (b.t[to] && b.t[to].length && to > 1) { const ride = b.t[to]; delete b.t[to]; b.t[to - 1] = (b.t[to - 1] || []).concat(ride); slimed = { from: to, to: to - 1, ride: ride.slice() }; }
      return { from, to, slimed };
    }
    // the order of the snails, leader first: furthest stone, then higher in the stack
    function order(b) { const out = []; Object.keys(b.t).map(Number).sort((a, c) => c - a).forEach(k => { const st = b.t[k]; for (let i = st.length - 1; i >= 0; i--) out.push(st[i]); }); return out; }
    const finished = b => Object.keys(b.t).some(k => +k > TRACK && b.t[k].length);
    const roll1 = c => { const d = dieOf(c); return d[rnd(d.length)]; };
    function apply(b, c, n) { return c === SLUG ? moveSlug(b, n) : moveSnail(b, c, n); }

    /* ---------- odds (Monte Carlo; the bots use them, the sim tests them) ---------- */
    // the rest of this leg: P(first), P(second) per snail
    function legOdds(b, pot, left, runs) {
      const p1 = {}, p2 = {}; SNAILS.forEach(c => { p1[c] = 0; p2[c] = 0; });
      for (let r = 0; r < runs; r++) {
        const x = cloneB(b), q = pot.slice();
        for (let k = 0; k < left && !finished(x); k++) { const c = q.splice(rnd(q.length), 1)[0]; apply(x, c, roll1(c)); }
        const o = order(x); p1[o[0]]++; p2[o[1]]++;
      }
      SNAILS.forEach(c => { p1[c] /= runs; p2[c] /= runs; });
      return { p1, p2 };
    }
    // the whole race: P(wins), P(finishes last) per snail
    function raceOdds(b, pot, left, slugOn, runs) {
      const w = {}, l = {}; SNAILS.forEach(c => { w[c] = 0; l[c] = 0; });
      const full = SNAILS.concat(slugOn ? [SLUG] : []), per = slugOn ? 4 : 3;
      for (let r = 0; r < runs; r++) {
        const x = cloneB(b); let q = pot.slice(), k = left;
        for (let guard = 0; guard < 200 && !finished(x); guard++) {
          if (k <= 0) { q = full.slice(); k = per; }
          const c = q.splice(rnd(q.length), 1)[0]; apply(x, c, roll1(c)); k--;
        }
        const o = order(x); w[o[0]]++; l[o[o.length - 1]]++;
      }
      SNAILS.forEach(c => { w[c] /= runs; l[c] /= runs; });
      return { w, l };
    }

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < MIN) return 'Shell Out needs at least ' + MIN + ' players';
      if (ns.length > MAX) return 'Shell Out is for ' + MIN + '–' + MAX + ' players';
      const o = opts(s);
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = ns.map(nm => ({ name: nm, chips: PURSE, score: PURSE, alive: true, place: null, hand: [] }));
      const b = { t: {}, slug: o.slug ? TRACK : null };
      shuffle(SNAILS.slice()).forEach(c => { const at = START[rnd(START.length)]; b.t[at] = (b.t[at] || []).concat([c]); });
      const coins = {}, tickets = {}, cards = {};
      ns.forEach(n => { coins[n] = PURSE; tickets[n] = []; cards[n] = {}; SNAILS.forEach(c => { cards[n][c] = null; }); });
      s.sh = { b, slugOn: !!o.slug, startOrder: order(b), leg: 1, turn: rnd(ns.length), stage: 'turn', stageAt: 0, deadline: null,
        pot: SNAILS.concat(o.slug ? [SLUG] : []), out: [], drawn: null, stacks: {}, tickets, cards, coins, finals: { win: [], lose: [] },
        run: null, legRes: null, legHist: [], finRes: null, done: false, stats: {}, turns: 0 };
      SNAILS.forEach(c => { s.sh.stacks[c] = TICKETS.slice(); });
      log(s, 'start', { n: ns.length });
      ev(s, { type: 'start' });
      toTurn(s, Date.now(), true);
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.sh = null; return E.again(s); }
    const clockOn = s => !!opts(s).turnSec;
    function nextTurn(s) {
      const g = s.sh, k = s.players.length;
      for (let j = 1; j <= k; j++) { const i = (g.turn + j) % k; if (!s.players[i].gone) { g.turn = i; return; } }
    }
    function toTurn(s, now, first) {
      const g = s.sh;
      if (!first) nextTurn(s);
      g.stage = 'turn'; g.stageAt = now; g.drawn = null; g.turns++;
      g.deadline = clockOn(s) ? now + opts(s).turnSec * 1000 : null;
      ev(s, { type: 'turn', who: cur(s).name, leg: g.leg });
      if (cur(s).gone) { roll(s, now); if (g.stage === 'pick') pick(s, 0, now); }
    }
    const pay = (s, n, v) => { const g = s.sh, was = g.coins[n]; g.coins[n] = Math.max(0, was + v); const p = byName(s, n); if (p) { p.chips = g.coins[n]; p.score = g.coins[n]; } return g.coins[n] - was; };

    function roll(s, now) {
      const g = s.sh, who = cur(s).name;
      const a = g.pot.splice(rnd(g.pot.length), 1)[0], c = g.pot.splice(rnd(g.pot.length), 1)[0];
      g.drawn = [{ c: a, n: roll1(a) }, { c, n: roll1(c) }];
      g.stage = 'pick'; g.stageAt = now; g.deadline = clockOn(s) ? now + PICK_SEC * 1000 : null;
      stat(s, who, 'rolls');
      log(s, 'roll', { name: who, a: g.drawn[0].c, an: g.drawn[0].n, b: g.drawn[1].c, bn: g.drawn[1].n });
      ev(s, { type: 'roll', by: who, dice: g.drawn.map(d => Object.assign({}, d)) });
    }
    function pick(s, i, now) {
      const g = s.sh, who = cur(s).name, d = g.drawn[i], other = g.drawn[1 - i];
      g.pot.push(other.c); g.drawn = null;
      g.out.push({ c: d.c, n: d.n, by: who, other: other.c, on: other.n });
      pay(s, who, ROLL_PAY);
      const before = order(g.b), m = apply(g.b, d.c, d.n), after = order(g.b);
      if (d.c === SLUG) stat(s, who, 'slug');
      const run = { by: who, c: d.c, n: d.n, from: m.from, to: m.to, ride: m.ride ? m.ride.slice() : null, below: m.below || 0, under: m.under || 0, slimed: m.slimed || null,
        lead: after[0], was: before[0], other: { c: other.c, n: other.n }, key: g.leg + '-' + g.out.length };
      g.run = run;
      // a snail at the back that lands on the pack and leads: the moment of the genre
      if (run.ride && run.under && after[0] === d.c && before.indexOf(d.c) >= 2) { stat(s, who, 'leap'); run.leap = true; }
      if (run.ride && run.ride.length > 1 && (!g.rideMax || run.ride.length > g.rideMax.n)) g.rideMax = { c: d.c, n: run.ride.length, by: who, leg: g.leg };
      log(s, d.c === SLUG ? (m.slimed ? 'slime' : 'slug') : (m.under ? 'piggy' : 'run'), { name: who, c: d.c, n: d.n, k: m.ride ? m.ride.length - 1 : 0, s: m.slimed ? m.slimed.ride.length : 0 });
      const hops = d.c === SLUG ? Math.min(d.n, 5) : d.n;
      g.stage = 'run'; g.stageAt = now; g.deadline = now + RUN_MS + HOP_MS * hops + (m.slimed ? SLIME_MS : 0);
      if (finished(g.b)) { g.done = true; g.deadline += 900; }
      ev(s, { type: 'run', by: who, c: d.c, n: d.n, from: m.from, to: m.to, ride: run.ride, below: run.below, under: run.under, slimed: run.slimed, lead: run.lead, was: run.was, leap: !!run.leap, done: g.done });
    }
    function scoreLeg(s, now) {
      const g = s.sh, o = order(g.b), lines = [];
      s.players.forEach(p => {
        const items = (g.tickets[p.name] || []).map(t => ({ c: t.c, v: t.v, pay: t.c === o[0] ? t.v : t.c === o[1] ? PLACE(t.v) : -MISS }));
        let tot = 0; items.forEach(it => { tot += it.pay; });
        const got = items.length ? pay(s, p.name, tot) : 0;
        if (items.length) { lines.push({ name: p.name, items, total: got }); statMax(s, p.name, 'bestLeg', got); if (got > 0) stat(s, p.name, 'legWon', got); }
      });
      g.legRes = { leg: g.leg, order: o, lines, last: g.done };
      g.legHist.push({ leg: g.leg, first: o[0], second: o[1], lines: lines.map(l => ({ name: l.name, total: l.total })) });
      log(s, 'leg', { leg: g.leg, c: o[0], c2: o[1] });
      ev(s, { type: 'leg', leg: g.leg, order: o.slice(), lines: JSON.parse(JSON.stringify(lines)), last: g.done });
      g.stage = 'leg'; g.stageAt = now; g.deadline = now + LEG_MS + Math.min(4, lines.length) * 250;
    }
    function newLeg(s, now) {
      const g = s.sh;
      g.leg++; g.out = []; g.pot = SNAILS.concat(g.slugOn ? [SLUG] : []); g.legRes = null; g.run = null;
      SNAILS.forEach(c => { g.stacks[c] = TICKETS.slice(); });
      Object.keys(g.tickets).forEach(n => { g.tickets[n] = []; });
      log(s, 'newLeg', { leg: g.leg });
      toTurn(s, now, false);
    }
    function finish(s, why) {
      const g = s.sh, now = Date.now();
      g.stage = 'end'; g.deadline = null; g.stageAt = now; g.why = why;
      const o = order(g.b);
      if (why === 'race') {
        const win = o[0], lose = o[o.length - 1], res = { winner: win, loser: lose, win: [], lose: [] };
        ['win', 'lose'].forEach(to => {
          let k = 0;
          g.finals[to].forEach(f => {
            const right = f.c === (to === 'win' ? win : lose), v = right ? FINALS[Math.min(k, FINALS.length - 1)] : -WRONG;
            if (right) k++;
            const got = pay(s, f.by, v);
            res[to].push({ by: f.by, c: f.c, right, pay: got, v });
            if (right) { stat(s, f.by, 'finRight'); statMax(s, f.by, 'bestFinal', v); }
          });
        });
        g.finRes = res;
      }
      const ranked = s.players.slice().sort((a, b) => g.coins[b.name] - g.coins[a.name]);
      s.players.forEach(p => { p.score = g.coins[p.name]; p.chips = p.score; p.place = 1 + ranked.filter(q => g.coins[q.name] > g.coins[p.name]).length; });
      const top = ranked.filter(p => !p.gone), best = top.length ? g.coins[top[0].name] : 0;
      g.winners = top.filter(p => g.coins[p.name] === best).map(p => p.name);
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, why === 'race' ? 'win' : 'ended', { names: g.winners.slice(), c: o[0] });
      ev(s, { type: 'gameover', why, winners: g.winners.slice(), c: o[0] });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.sh, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, 'host'); return null; }
      if (['roll', 'pick', 'ticket', 'final'].indexOf(msg.type) < 0) return 'Not a move';
      if (cur(s).name !== name) return 'Not your turn';
      if (msg.type === 'pick') {
        if (g.stage !== 'pick') return 'Nothing to pick';
        const i = +msg.i; if (i !== 0 && i !== 1) return 'Pick one of the two';
        pick(s, i, now); return null;
      }
      if (g.stage !== 'turn') return 'One moment';
      if (msg.type === 'roll') { roll(s, now); return null; }
      if (msg.type === 'ticket') {
        const c = msg.c; if (SNAILS.indexOf(c) < 0) return 'No such snail';
        if (!g.stacks[c].length) return 'No tickets left';
        const v = g.stacks[c].shift(); g.tickets[name].push({ c, v }); stat(s, name, 'tickets');
        log(s, 'ticket', { name, c, v });
        ev(s, { type: 'ticket', by: name, c, v, left: g.stacks[c].length });
        toTurn(s, now, false); return null;
      }
      if (msg.type === 'final') {
        const c = msg.c, to = msg.to; if (SNAILS.indexOf(c) < 0) return 'No such snail';
        if (to !== 'win' && to !== 'lose') return 'To win or to lose';
        if (g.cards[name][c]) return 'Card already played';
        g.cards[name][c] = to; g.finals[to].push({ by: name, c });
        log(s, 'final', { name, to });
        ev(s, { type: 'final', by: name, to, k: g.finals[to].length });
        toTurn(s, now, false); return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.sh;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      const at = g.deadline;
      if (g.stage === 'turn') { const who = cur(s).name; log(s, 'timeup', { name: who }); roll(s, at); pick(s, 0, at); return true; }
      if (g.stage === 'pick') { pick(s, 0, at); return true; }
      if (g.stage === 'run') {
        if (g.done || g.out.length >= legDice(g)) { scoreLeg(s, at); return true; }
        toTurn(s, at, false); return true;
      }
      if (g.stage === 'leg') { if (g.done) finish(s, 'race'); else newLeg(s, at); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.sh && s.sh.deadline ? [s.sh.deadline] : []);
    function needed(s) {
      const g = s.sh; if (!g || s.phase !== 'play') return [];
      if (g.stage === 'turn' || g.stage === 'pick') { const p = cur(s); return p && !p.gone ? [p.name] : []; }
      return [];
    }

    /* ---------- bots ---------- */
    const BOT = { leg: 150, race: 110, noise: 0.08, rollExtra: 0.35, finalMin: 0.6 };
    function ticketEV(o, c, v) { return o.p1[c] * v + o.p2[c] * PLACE(v) - (1 - o.p1[c] - o.p2[c]) * MISS; }
    // what the bot's own open bets are worth on board b (tickets this leg, race cards at the end)
    function worth(s, name, b, pot, left) {
      const g = s.sh, mine = g.tickets[name] || [], cards = g.cards[name] || {};
      let v = 0;
      if (mine.length) { const o = legOdds(b, pot, left, 80); mine.forEach(t => { v += ticketEV(o, t.c, t.v); }); }
      const fin = SNAILS.filter(c => cards[c]);
      if (fin.length) { const r = raceOdds(b, pot, left, g.slugOn, 60); fin.forEach(c => { v += cards[c] === 'win' ? r.w[c] * 6 - (1 - r.w[c]) : r.l[c] * 6 - (1 - r.l[c]); }); }
      return v;
    }
    function botPick(s, name) {
      const g = s.sh, left = legDice(g) - g.out.length - 1;
      let best = 0, bv = -Infinity;
      g.drawn.forEach((d, i) => { const b = cloneB(g.b); apply(b, d.c, d.n); const pot = g.pot.concat([g.drawn[1 - i].c]); const v = worth(s, name, b, pot, left) + Math.random() * 0.2; if (v > bv) { bv = v; best = i; } });
      return best;
    }
    function botTurn(s, name) {
      const g = s.sh, left = legDice(g) - g.out.length;
      const o = legOdds(g.b, g.pot, left, BOT.leg);
      const opts2 = [{ m: { type: 'roll' }, v: ROLL_PAY + BOT.rollExtra }];
      SNAILS.forEach(c => { if (g.stacks[c].length) opts2.push({ m: { type: 'ticket', c }, v: ticketEV(o, c, g.stacks[c][0]) }); });
      const free = SNAILS.filter(c => !g.cards[name][c]);
      if (free.length && (g.leg >= 2 || Math.random() < 0.15)) {
        const r = raceOdds(g.b, g.pot, left, g.slugOn, BOT.race);
        free.forEach(c => {
          ['win', 'lose'].forEach(to => {
            const p = to === 'win' ? r.w[c] : r.l[c], k = g.finals[to].length;
            // the cards already in the pile may be right too: expect to be paid one place lower per card, half the time
            const payV = FINALS[Math.min(FINALS.length - 1, Math.round(k * 0.6))];
            const ev2 = p * payV - (1 - p) * WRONG;
            if (p >= BOT.finalMin * (g.leg >= 3 ? 0.8 : 1)) opts2.push({ m: { type: 'final', c, to }, v: ev2 * 0.9 });
          });
        });
      }
      opts2.forEach(x => { x.v += (Math.random() * 2 - 1) * BOT.noise * Math.max(1, Math.abs(x.v)); });
      opts2.sort((a, b) => b.v - a.v);
      return opts2[0].m;
    }
    function botMove(s, name) {
      const g = s.sh; if (!g || s.phase !== 'play') return null;
      const p = byName(s, name); if (!p || p.gone || cur(s).name !== name) return null;
      if (g.stage === 'pick') return { type: 'pick', i: botPick(s, name) };
      if (g.stage === 'turn') return botTurn(s, name);
      return null;
    }
    // a player who leaves keeps the seat: their turns are skipped (a roll is made for them if it was theirs); they can't win
    function kick(s, name) {
      const g = s.sh, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, 'left', { name });
      if (live(s).length < MIN) { finish(s, 'empty'); return null; }
      const now = Date.now();
      if (cur(s).name === name) {
        if (g.stage === 'turn') toTurn(s, now, false);
        else if (g.stage === 'pick') pick(s, 0, now);
      }
      return null;
    }

    /* ---------- view ---------- */
    // public: the path, the pot, the stacks, every ticket, who laid a race card where (never which snail until the end)
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.sh || { b: { t: {}, slug: null }, pot: [], out: [], stacks: {}, tickets: {}, cards: {}, coins: {}, finals: { win: [], lose: [] }, legHist: [], stats: {} };
      const me = name ? byName(s, name) : null, st = g.stage || null, over = s.phase === 'over', o = opts(s);
      const total = { turn: clockOn(s) ? o.turnSec * 1000 : 0, pick: clockOn(s) ? PICK_SEC * 1000 : 0, run: g.deadline && g.stageAt ? g.deadline - g.stageAt : 0, leg: g.deadline && g.stageAt ? g.deadline - g.stageAt : 0 }[st] || 0;
      const ord = s.sh ? order(g.b) : SNAILS.slice();
      const snails = {}; SNAILS.forEach(c => { const w = s.sh ? where(g.b, c) : null; snails[c] = w ? { at: w.at, h: w.i, rank: ord.indexOf(c) + 1 } : { at: 0, h: 0, rank: 0 }; });
      const turnOf = s.sh && s.players[g.turn] ? s.players[g.turn].name : null;
      return {
        gameId: 'shellout', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, seat: i, gone: !!p.gone, alive: !p.gone, place: p.place, score: p.score, chips: p.chips,
          coins: g.coins[p.name] != null ? g.coins[p.name] : PURSE, turn: turnOf === p.name && !over,
          tickets: (g.tickets[p.name] || []).map(t => ({ c: t.c, v: t.v })),
          cardsLeft: g.cards[p.name] ? SNAILS.filter(c => !g.cards[p.name][c]).length : SNAILS.length })),
        stage: st, leg: g.leg || 0, turn: turnOf, track: TRACK, snailIds: SNAILS.slice(), slugOn: !!g.slugOn,
        stones: JSON.parse(JSON.stringify(g.b.t)), slug: g.b.slug, snails, order: ord, startOrder: (g.startOrder || []).slice(),
        pot: (g.pot || []).slice().sort((a, b) => (a === SLUG) - (b === SLUG) || SNAILS.indexOf(a) - SNAILS.indexOf(b)),
        out: (g.out || []).map(d => ({ c: d.c, n: d.n, by: d.by })), legDice: s.sh ? legDice(g) : 4,
        drawn: st === 'pick' && g.drawn ? g.drawn.map(d => ({ c: d.c, n: d.n })) : null,
        stacks: JSON.parse(JSON.stringify(g.stacks || {})),
        piles: { win: g.finals.win.map(f => (over ? { by: f.by, c: f.c } : { by: f.by })), lose: g.finals.lose.map(f => (over ? { by: f.by, c: f.c } : { by: f.by })) },
        run: g.run && (st === 'run' || st === 'leg' || st === 'turn' || st === 'pick' || over) ? JSON.parse(JSON.stringify(g.run)) : null,
        legRes: st === 'leg' || over ? (g.legRes ? JSON.parse(JSON.stringify(g.legRes)) : null) : null,
        legHist: JSON.parse(JSON.stringify(g.legHist || [])), done: !!g.done,
        // mine only: where I laid each of my race cards
        myCards: me && g.cards[me.name] ? Object.assign({}, g.cards[me.name]) : null,
        myCoins: me && g.coins[me.name] != null ? g.coins[me.name] : null,
        finRes: over && g.finRes ? JSON.parse(JSON.stringify(g.finRes)) : null, why: g.why || null,
        stats: over ? JSON.parse(JSON.stringify(g.stats)) : {}, rideMax: over && g.rideMax ? Object.assign({}, g.rideMax) : null, winners: g.winners || [],
        rules: { tickets: TICKETS.slice(), finals: FINALS.slice(), wrong: WRONG, miss: MISS, purse: PURSE, die: DIE.slice(), slugDie: SLUG_DIE.slice() },
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, MIN, MAX, SNAILS, SLUG, TRACK, DIE, SLUG_DIE, START, TICKETS, PLACE, MISS, FINALS, WRONG, PURSE, ROLL_PAY, PICK_SEC,
      RUN_MS, HOP_MS, SLIME_MS, LEG_MS, BOT,
      order, where, moveSnail, moveSlug, cloneB, legOdds, raceOdds, botPick, botTurn,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.ShellOut = make(root.Engine);
})(this);
