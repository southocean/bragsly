// node test/highboard-sim.js â€” High Board engine: seats 2â€“8, the deck (our numbers), climbing and diving, the belly flop, the
// Ring, Whistle and Splash (targets, the waiting cards), the top board, Gold, scoring, the goal and the tie round, clocks,
// leavers, the host, string keys, and thousands of bot games at every table size that all end, with the length and feel.
const E = require('../games/brew/engine.js');
const G = require('../games/highboard/engine.js')(E);
const assert = require('assert');
const fs = require('fs'), path = require('path');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K'];
let T0 = 1e12;
const now = () => T0;
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'highboard'; s.hbOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, now()));
const pass = s => { T0 = Math.max(T0, s.hb.deadline || T0); assert(G.tick(s, T0)); };   // let the beat (or clock) run out
const rowOf = (s, n) => s.hb.rows[n];
const C = (k, v) => ({ id: 9000 + Math.floor(Math.random() * 1e6), k, v });
// rig the top of the deck: the last listed card is flipped first
const rig = (s, cards) => { s.hb.deck = s.hb.deck.filter(c => c.k === 'n' && c.v > 99).concat(Array.from({ length: 30 }, () => C('n', 100 + Math.floor(Math.random() * 50)))).concat(cards.slice().reverse()); };

// seats and the deck
{ for (const n of [1, 9]) { const s = E.newRoom(); s.gameId = 'highboard'; NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm)); if (Object.keys(s.claims).length === n) assert(G.start(s), 'refuses ' + n); } }
for (let n = 2; n <= 8; n++) { const s = room(n); assert.strictEqual(s.players.length, n); assert.strictEqual(s.hb.stage, 'turn'); }
{ const d = G.buildDeck(), nums = d.filter(c => c.k === 'n');
  assert.strictEqual(nums.length, 42); for (let v = 1; v <= 12; v++) assert.strictEqual(nums.filter(c => c.v === v).length, Math.ceil(v / 2));
  assert.strictEqual(d.length, G.DECK_SIZE); assert.strictEqual(d.length - 42, Object.values(G.SPECIALS).reduce((a, b) => a + b, 0)); }
ok('2â€“8 players; the deck: rungs 1â€“12 (' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(G.COPIES).join(' ') + ' copies, 42) + ' + (G.DECK_SIZE - 42) + ' specials = ' + G.DECK_SIZE);

// turn order: from the seat after the dealer; you can't dive with nothing; climb, dive, the turn passes
{ const s = room(4); const g = s.hb;
  assert.strictEqual(s.players[g.dealer].name, 'A'); assert.strictEqual(g.turn, 'B'); assert.deepStrictEqual(g.order, ['B', 'C', 'D', 'A']);
  assert(G.act(s, 'C', { type: 'climb' }, now()), 'not your turn');
  assert(G.act(s, 'B', { type: 'dive' }, now()), 'climb first');
  rig(s, [C('n', 5), C('n', 7)]);
  act(s, 'B', { type: 'climb' }); assert.strictEqual(g.stage, 'flip'); assert(G.act(s, 'C', { type: 'climb' }, now()), 'beat refuses');
  assert.deepStrictEqual(G.needed(s), []); pass(s); assert.strictEqual(g.turn, 'C');
  act(s, 'C', { type: 'climb' }); pass(s); assert.deepStrictEqual(rowOf(s, 'C').nums, [7]);
  // D climbs, A climbs, B dives
  rig(s, [C('n', 2), C('n', 3)]); act(s, 'D', { type: 'climb' }); pass(s); act(s, 'A', { type: 'climb' }); pass(s);
  act(s, 'B', { type: 'dive' }); assert.strictEqual(rowOf(s, 'B').st, 'dove'); assert.strictEqual(rowOf(s, 'B').score, 5); assert.strictEqual(g.turn, 'C');
}
ok('turns go round from the seat after the dealer; climb first; a flip is a beat; dive banks');

// the belly flop, the ring save, the top board, scoring (Twist doubles rungs only), Gold
{ const s = room(3); const g = s.hb;   // order B C A
  rig(s, [C('n', 9), C('n', 4), C('n', 1), C('n', 9)]);
  act(s, 'B', { type: 'climb' }); pass(s); act(s, 'C', { type: 'climb' }); pass(s); act(s, 'A', { type: 'climb' }); pass(s);
  act(s, 'B', { type: 'climb' }); assert.strictEqual(rowOf(s, 'B').st, 'flop'); assert.strictEqual(g.last.res, 'flop'); pass(s); assert.strictEqual(g.turn, 'C');
  rig(s, [C('ring'), C('n', 6), C('n', 4)]);
  act(s, 'C', { type: 'climb' }); pass(s); assert(rowOf(s, 'C').ring);
  act(s, 'A', { type: 'climb' }); pass(s);
  act(s, 'C', { type: 'climb' }); assert.strictEqual(g.last.res, 'saved'); assert(!rowOf(s, 'C').ring); assert.strictEqual(rowOf(s, 'C').st, 'in'); assert.deepStrictEqual(rowOf(s, 'C').nums, [4]); pass(s);
  rig(s, [C('dbl'), C('plus5')]);
  act(s, 'A', { type: 'climb' }); pass(s); act(s, 'C', { type: 'climb' }); pass(s);
  assert.strictEqual(G.scoreOf(rowOf(s, 'A')), 2 * (1 + 6)); assert.strictEqual(G.scoreOf(rowOf(s, 'C')), 4 + 5);
  act(s, 'A', { type: 'dive' }); act(s, 'C', { type: 'dive' });
  assert.strictEqual(g.stage, 'result'); assert.deepStrictEqual(g.gold, ['A']);
  assert.strictEqual(g.totals.A, 14 + G.GOLD); assert.strictEqual(g.totals.C, 9); assert.strictEqual(g.totals.B, 0);
}
{ const s = room(2); const g = s.hb;   // order B A
  rig(s, [C('n', 1), C('n', 12), C('n', 2), C('n', 11), C('n', 3), C('n', 10), C('n', 4), C('n', 9), C('n', 5), C('n', 8), C('n', 6)]);
  for (let i = 0; i < 5; i++) { act(s, 'B', { type: 'climb' }); pass(s); act(s, 'A', { type: 'climb' }); pass(s); }
  act(s, 'B', { type: 'climb' }); assert.strictEqual(g.last.res, 'top'); assert.strictEqual(rowOf(s, 'B').st, 'top');
  // the view shows the top board's score during its own beat (not a stale 0)
  assert.strictEqual(G.view(s, 'A').players.find(p => p.name === 'B').row.score, 21 + G.TOP_BONUS); pass(s);
  assert.strictEqual(g.stage, 'result'); assert.strictEqual(rowOf(s, 'A').st, 'dove');
  assert.strictEqual(rowOf(s, 'B').score, 1 + 2 + 3 + 4 + 5 + 6 + G.TOP_BONUS); assert.strictEqual(rowOf(s, 'A').score, 12 + 11 + 10 + 9 + 8);
  assert.deepStrictEqual(g.gold, ['A']);
}
ok('belly flop scores 0; the Ring saves once; Twist doubles the rungs only; ' + G.TOP_N + ' different rungs: the top board (+' + G.TOP_BONUS + ') ends the round; Gold +' + G.GOLD + ' for the best dive');

// Whistle, Splash, the spare Ring, and what waits during a Splash
{ const s = room(3); const g = s.hb;   // B C A
  rig(s, [C('n', 3), C('n', 5), C('n', 7), C('whistle')]);
  act(s, 'B', { type: 'climb' }); pass(s); act(s, 'C', { type: 'climb' }); pass(s); act(s, 'A', { type: 'climb' }); pass(s);
  act(s, 'B', { type: 'climb' }); pass(s); assert.strictEqual(g.stage, 'target'); assert.deepStrictEqual(G.needed(s), ['B']);
  assert(G.act(s, 'C', { type: 'target', to: 'A' }, now()), 'only the flipper picks');
  act(s, 'B', { type: 'target', to: 'C' }); assert.strictEqual(rowOf(s, 'C').st, 'dove'); assert.strictEqual(rowOf(s, 'C').why, 'whistle'); pass(s); assert.strictEqual(g.turn, 'A');
  // A flips a Splash at B: B flips two; a Whistle turned up during it waits, then B plays it
  rig(s, [C('splash'), C('whistle'), C('n', 8)]);
  act(s, 'A', { type: 'climb' }); pass(s); act(s, 'A', { type: 'target', to: 'B' });
  // rig order: splash, whistle, 8 â†’ B's two cards are the whistle (it waits) then the 8
  assert.strictEqual(g.splash.who, 'B'); assert.deepStrictEqual(g.queue, ['whistle']); pass(s); assert.deepStrictEqual(rowOf(s, 'B').nums, [3, 8]); pass(s);
  assert.deepStrictEqual(g.queue, []);
  assert.strictEqual(g.stage, 'target'); assert.strictEqual(g.pick.who, 'B'); assert.strictEqual(g.pick.card, 'whistle');
  act(s, 'B', { type: 'target', to: 'A' }); assert.strictEqual(rowOf(s, 'A').st, 'dove'); pass(s);
  assert.strictEqual(g.turn, 'B');
}
{ const s = room(3); const g = s.hb;   // the spare Ring: to a climber without one; with nobody, it is lost
  rig(s, [C('ring'), C('n', 2), C('n', 3), C('ring')]);
  act(s, 'B', { type: 'climb' }); pass(s); act(s, 'C', { type: 'climb' }); pass(s); act(s, 'A', { type: 'climb' }); pass(s);
  act(s, 'B', { type: 'climb' }); pass(s); assert.strictEqual(g.stage, 'target'); assert.deepStrictEqual(G.view(s, 'B').pick.to.sort(), ['A', 'C']);
  act(s, 'B', { type: 'target', to: 'A' }); assert(rowOf(s, 'A').ring);
}
{ const s = room(2); const g = s.hb;   // the only climber left: a Whistle is theirs without asking
  rig(s, [C('n', 4), C('n', 6), C('whistle')]); act(s, 'B', { type: 'climb' }); pass(s); act(s, 'A', { type: 'climb' }); pass(s);
  act(s, 'B', { type: 'dive' }); act(s, 'A', { type: 'climb' }); pass(s); assert.strictEqual(rowOf(s, 'A').st, 'dove'); assert.strictEqual(g.stage, 'flip'); pass(s); assert.strictEqual(g.stage, 'result');
}
ok('Whistle makes the pick dive; Splash flips two, what turns up meanwhile waits; the spare Ring goes to a climber without one; one target: no asking');

// the clocks: at zero you dive (climb with nothing); the pick at zero; the result moves on; no clock with turnSec 0
{ const s = room(3, { turnSec: 10 }); const g = s.hb; rig(s, [1, 2, 3, 4, 6, 7, 8, 9, 10, 11].map(v => C('n', v)));
  assert(g.deadline); T0 = g.deadline; G.tick(s, T0); assert.strictEqual(g.stage, 'flip');   // nothing yet: the clock climbs
  pass(s); const w = g.turn; rig(s, [C('n', 5)]); act(s, w, { type: 'climb' }); pass(s);
  while (g.turn !== 'B') { act(s, g.turn, { type: 'climb' }); pass(s); }
  T0 = g.deadline; G.tick(s, T0); assert.strictEqual(rowOf(s, 'B').st, 'dove'); assert.strictEqual(rowOf(s, 'B').why, 'clock');
}
{ const s = room(3, { turnSec: 0 }); assert.strictEqual(s.hb.deadline, null); }
{ const s = room(2); const g = s.hb; act(s, 'B', { type: 'climb' }); pass(s); while (g.stage !== 'result') { const n = g.turn || (g.pick && g.pick.who); if (g.stage === 'turn') act(s, n, { type: G.scoreOf(rowOf(s, n)) ? 'dive' : 'climb' }); else if (g.stage === 'target') act(s, n, { type: 'target', to: g.pick ? G.view(s, n).pick.to[0] : n }); if (g.beat) pass(s); }
  const r1 = g.round; act(s, 'A', { type: 'next' }); assert.strictEqual(g.stage, 'result'); act(s, 'B', { type: 'next' }); assert.strictEqual(g.stage, 'done'); assert(g.beat);
  assert.deepStrictEqual(G.needed(s), []); pass(s); assert.strictEqual(g.round, r1 + 1); assert.strictEqual(s.players[g.dealer].name, 'B'); assert.strictEqual(g.turn, 'A'); }
ok('clocks: dive at zero (climb with no rungs), the pick at zero, Next round from all (the âœ“ beat) or the clock; no clock when off');

// the end: goal reached and a single leader; a tie at the top plays on; leavers; the host
{ const s = room(3); const g = s.hb; g.totals.A = g.goal - 2; g.totals.C = g.goal - 2;
  rig(s, [C('n', 1), C('n', 5), C('n', 5)]);
  act(s, 'B', { type: 'climb' }); pass(s); act(s, 'C', { type: 'climb' }); pass(s); act(s, 'A', { type: 'climb' }); pass(s);
  act(s, 'B', { type: 'dive' }); act(s, 'C', { type: 'dive' }); act(s, 'A', { type: 'dive' });
  // B 1+gold? no: C and A both 5 â†’ gold to both; A 98+13, C 98+13: tie at the top â†’ another round
  assert.strictEqual(g.stage, 'result'); assert(g.tie); assert.strictEqual(s.phase, 'play');
  g.totals.A = g.goal + 20; act(s, 'A', { type: 'next' }); act(s, 'B', { type: 'next' }); act(s, 'C', { type: 'next' }); pass(s);
  while (s.phase === 'play') { if (g.beat) { pass(s); continue; } const n = G.needed(s)[0], m = G.botMove(s, n); if (m) act(s, n, m); else pass(s); }
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(g.winners.length, 1); assert(g.totals[g.winners[0]] >= g.goal);
}
{ const s = room(3); const g = s.hb; rig(s, [C('n', 2), C('n', 3)]); act(s, 'B', { type: 'climb' }); pass(s); assert.ifError(G.kick(s, 'C'));
  assert.strictEqual(rowOf(s, 'C').st, 'dove'); assert.strictEqual(g.turn, 'A'); act(s, 'A', { type: 'climb' }); pass(s);
  assert(G.act(s, 'C', { type: 'climb' }, now()));
  g.totals.C = 999; act(s, 'B', { type: 'dive' }); while (g.stage !== 'result') { if (g.beat) pass(s); else act(s, g.turn, { type: 'dive' }); }
  assert.notStrictEqual(s.phase, 'over'); assert.ifError(G.kick(s, 'B')); assert.strictEqual(s.phase, 'over'); assert.deepStrictEqual(g.winners, []); }
{ const s = room(3); assert(G.act(s, 'B', { type: 'endgame' }, now())); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.hb.why, 'host'); }
ok('the goal ends it with one leader; a tie at the top climbs again; a leaver dives and sits out (can\'t win); one left ends it; host ends');

// the deck runs out: the discard is shuffled back in (cards on rows this round stay out)
{ const s = room(8, { goal: 150 }); const g = s.hb; let reshuffled = false;
  for (let k = 0; k < 4000 && s.phase === 'play' && !reshuffled; k++) { if (g.beat) pass(s); else { const n = G.needed(s)[0]; if (!n) pass(s); else act(s, n, G.botMove(s, n)); } reshuffled = s.events.some(e => e.type === 'reshuffle'); }
  assert(reshuffled, 'a reshuffle happened');
  const onRows = Object.values(g.rows).reduce((a, r) => a + r.cards.length, 0); assert.strictEqual(g.deck.length + g.disc.length + onRows, G.DECK_SIZE);
}
ok('the deck runs out: the discard comes back; no card is lost or doubled');

// string keys: every log key the engine writes exists in strings.js
global.I18N = { add(ns, t) { global.__S = t; } };
require(path.join(__dirname, '../games/highboard/strings.js'));
const STR = global.__S, used = new Set();
function playOut(n, o, lazy) {
  const s = room(n, o), g = s.hb; let k = 0;
  while (s.phase === 'play' && k++ < 20000) {
    if (g.beat) { pass(s); continue; }
    const need = G.needed(s);
    if (!need.length) { pass(s); continue; }
    const who = need[Math.floor(Math.random() * need.length)];
    if (lazy && Math.random() < 0.08 && g.deadline) { pass(s); continue; }
    if (Math.random() < 0.002 && s.players.filter(p => !p.gone).length > 2) { assert.ifError(G.kick(s, who)); continue; }
    const m = G.botMove(s, who); assert(m, 'a bot move for ' + who + ' at ' + g.stage);
    act(s, who, m);
    s.log.forEach(l => used.add(l.k));
  }
  assert.strictEqual(s.phase, 'over', 'game ends');
  s.log.forEach(l => used.add(l.k));
  return s;
}
for (let i = 0; i < 300; i++) playOut(2 + (i % 7), { turnSec: [10, 15, 20, 0][i % 4], goal: [0, 100, 150, 180][i % 4] }, i % 5 === 0);
// Auto (the default) scales the goal by the table
[2, 6, 7, 8].forEach(n => assert.strictEqual(room(n).hb.goal, n >= 7 ? 120 : 150));
assert.strictEqual(room(8, { goal: 180 }).hb.goal, 180);
used.forEach(k => { const key = k.replace(/^highboard\./, ''); assert(STR[key] != null, 'missing string ' + key); });
Object.keys(STR).forEach(k => { const v = STR[k]; assert(typeof v === 'string' || (v && typeof v.one === 'string' && typeof v.other === 'string'), 'string ' + k); });
ok('every log key written in 300 games exists (' + used.size + ' keys); every value is a string or a one/other pair');

// the feel: thousands of bot games per table size
// time model for length: a turn ~ 4 s of thinking + the flip beat, a pick 4 s, a round result 8 s
const feel = {};
for (let n = 2; n <= 8; n++) {
  const R = { games: 0, rounds: 0, flips: 0, rows: 0, flops: 0, tops: 0, dives: 0, banked: 0, secs: [], winSeat: Array(n).fill(0), golds: 0, specials: 0, comebacks: 0 };
  for (let i = 0; i < 600; i++) {
    const s = room(n), g = s.hb; let secs = 0, k = 0, lastRound = 0, leaderAt3 = null;
    while (s.phase === 'play' && k++ < 20000) {
      if (g.beat) { pass(s); continue; }
      const need = G.needed(s); if (!need.length) { pass(s); continue; }
      if (g.stage === 'result') { secs += 8; need.forEach(w => act(s, w, { type: 'next' })); if (g.beat) pass(s); continue; }
      const who = need[0], m = G.botMove(s, who);
      if (m.type === 'climb') { R.flips++; secs += 4 + G.FLIP_MS / 1000; } else secs += m.type === 'target' ? 4 : 3;
      act(s, who, m);
      while (g.beat && g.splash) { secs += G.FLIP_MS / 1000; pass(s); R.flips++; }
      if (g.round !== lastRound) { lastRound = g.round; if (g.round === 4) { const h = g.hist[g.hist.length - 1]; leaderAt3 = Object.keys(h.totals).sort((a, b) => h.totals[b] - h.totals[a])[0]; } }
    }
    assert.strictEqual(s.phase, 'over');
    R.games++; R.rounds += g.round; R.secs.push(secs);
    g.hist.forEach(h => { Object.keys(h.scores).forEach(nm => { R.rows++; if (h.flops.indexOf(nm) >= 0) R.flops++; else { R.dives++; R.banked += h.scores[nm]; } }); R.tops += h.top.length; R.golds += h.gold.length; });
    if (g.winners[0]) R.winSeat[s.players.findIndex(p => p.name === g.winners[0])]++;
    if (leaderAt3 && g.winners[0] && g.winners[0] !== leaderAt3) R.comebacks++;
  }
  R.secs.sort((a, b) => a - b);
  feel[n] = R;
  const med = R.secs[R.secs.length >> 1] / 60, lo = R.secs[Math.floor(R.secs.length * 0.1)] / 60, hi = R.secs[Math.floor(R.secs.length * 0.9)] / 60;
  console.log('  ' + n + ' players: ' + (R.rounds / R.games).toFixed(1) + ' rounds, flop ' + (100 * R.flops / R.rows).toFixed(0) + '% of rows, top board ' + (100 * R.tops / R.rows).toFixed(1) + '%, banked dive avg ' + (R.banked / Math.max(1, R.dives)).toFixed(1) +
    ', length median ' + med.toFixed(1) + ' min (' + lo.toFixed(1) + 'â€“' + hi.toFixed(1) + '), wins by seat ' + R.winSeat.map(x => Math.round(100 * x / R.games) + '%').join(' ') + ', leader after 3 rounds lost ' + Math.round(100 * R.comebacks / R.games) + '%');
  if (!process.env.NOLEN) assert(med >= (n < 4 ? 4 : 7) && med <= 15 && hi <= 16, 'length ' + n + ' players: ' + med.toFixed(1) + ' min, 90% ' + hi.toFixed(1));
}
ok('600 bot games at each size 2â€“8 end; with the Auto goal the median is 4–15 minutes and 90% of games end inside 16');
