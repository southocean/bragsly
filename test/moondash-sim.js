// node test/moondash-sim.js: Moon Dash engine. Seats 2–8, the crate (our numbers), liftoff, the secret picks of a count and
// the reveal all at once, burning and coasting, the fizzle and the Parachute, the Slingshot and Boosters, the gremlins (one
// jinx a launch, the forced cell, Gotcha), clocks, the end and the tie launch, leavers, the host, privacy (the crates' order and
// the picks never leave the server), string keys, then thousands of bot games: every size ends, the length, wins by seat, and
// the fairness check (no fixed "always stop at N" or "stop at score S" strategy beats the adaptive field).
// FAST=1 runs fewer bot games.
const E = require('../games/brew/engine.js');
const G = require('../games/moondash/engine.js')(E);
const assert = require('assert');
const path = require('path');
const ok = m => console.log('OK ' + m);
const FAST = !!process.env.FAST;
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K'];
let T0 = 1e12;
const now = () => T0;
function room(n, o, names) {
  const s = E.newRoom(); s.gameId = 'moondash'; s.mdOpts = Object.assign({}, o || {});
  (names || NAMES.slice(0, n)).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, now()));
const pass = s => { T0 = Math.max(T0, s.md.deadline || T0); assert(G.tick(s, T0)); };   // let the beat (or clock) run out
const rowOf = (s, n) => s.md.rows[n];
const C = (k, v) => ({ id: 9000 + Math.floor(Math.random() * 1e6), k, v });
// rig a crate: the first listed card is flipped first; under them, cells nobody can hold twice
const rig = (s, n, cards) => { s.md.crates[n] = Array.from({ length: 12 }, (_, i) => C('n', 100 + i)).concat(cards.slice().reverse()); };
// a fresh launch whose liftoff cells are rigged: lift = { name: card }
function launch(n, lift, o) {
  const s = room(n, o), g = s.md;
  g.order.forEach(nm => rig(s, nm, []));   // every crate safe unless a test rigs it: no flaky fizzles
  // the liftoff already flipped: put the rigged cells in place of what came up
  Object.keys(lift || {}).forEach(nm => { const r = g.rows[nm]; r.nums = []; r.cards = []; r.boost = 0; r.sling = false; r.chute = false; r.n = 0; [].concat(lift[nm]).forEach(c => { r.cards.push(c); r.n++; if (c.k === 'n') r.nums.push(c.v); else if (c.k === 'boost') r.boost++; else if (c.k === 'sling') r.sling = true; else if (c.k === 'chute') r.chute = true; }); r.score = G.scoreOf(r); });
  pass(s);   // the liftoff beat ends: count 1
  return s;
}
const all = (s, picks) => Object.keys(picks).forEach(n => act(s, n, picks[n] === 'pass' ? { type: 'jinx', to: null } : picks[n].startsWith('@') ? { type: 'jinx', to: picks[n].slice(1) } : { type: picks[n] }));

// seats and the crate
{ for (const n of [1, 9]) { const s = E.newRoom(); s.gameId = 'moondash'; NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm)); if (Object.keys(s.claims).length === n) assert(G.start(s), 'refuses ' + n); } }
for (let n = 2; n <= 8; n++) { const s = room(n); assert.strictEqual(s.players.length, n); assert.strictEqual(s.md.stage, 'flip'); }
{ const d = G.buildCrate(), nums = d.filter(c => c.k === 'n');
  assert.strictEqual(nums.length, 28); assert.deepStrictEqual(G.COUNTS, [1, 1, 2, 2, 3, 3, 4, 3, 3, 2, 2, 1, 1]);
  G.VALUES.forEach(v => assert.strictEqual(nums.filter(c => c.v === v).length, G.COPIES(v)));
  assert.strictEqual(d.length, 32); assert.strictEqual(G.CRATE_SIZE, 32);
  assert.deepStrictEqual(G.SPECIALS, { boost: 2, sling: 1, chute: 1 }); }
ok('2–8 players; the crate: cells 1–13 in a bell (' + G.COUNTS.join(' ') + ', 28) + Booster ×2, Slingshot, Parachute = ' + G.CRATE_SIZE);

// liftoff: every rocket flips one cell from its own crate, together; then count 1 asks everyone at once
{ const s = room(4), g = s.md;
  assert.strictEqual(g.stage, 'flip'); assert(g.last.lift); assert.strictEqual(g.last.flips.length, 4);
  Object.keys(g.rows).forEach(n => { assert.strictEqual(g.rows[n].n, 1); assert.strictEqual(g.crates[n].length, 31); assert.strictEqual(g.rows[n].st, 'fly'); });
  assert.deepStrictEqual(G.needed(s), []); assert(G.act(s, 'A', { type: 'burn' }, now()), 'the beat refuses');
  pass(s); assert.strictEqual(g.stage, 'count'); assert.strictEqual(g.count, 1); assert.deepStrictEqual(G.needed(s).sort(), ['A', 'B', 'C', 'D']);
}
ok('liftoff: one cell each from their own crate, all at once (a beat); then count 1 needs everyone');

// a count: picks are secret until everyone is in; the lock beat; the reveal all at once
{ const s = launch(3, { A: C('n', 7), B: C('n', 2), C: C('n', 13) }), g = s.md;
  rig(s, 'A', [C('n', 9)]); rig(s, 'B', [C('n', 2)]);
  act(s, 'A', { type: 'burn' });
  assert(G.act(s, 'A', { type: 'coast' }, now()), 'one pick a count');
  const vB = G.view(s, 'B', now()), vA = G.view(s, 'A', now());
  assert.strictEqual(vA.myPick, 'burn'); assert.strictEqual(vB.myPick, null);
  assert.strictEqual(vB.players.find(p => p.name === 'A').locked, true); assert.strictEqual(vB.players.find(p => p.name === 'C').locked, false);
  assert(!/burn/.test(JSON.stringify(vB.players)), 'nobody sees what A picked');
  assert(!('crates' in vB) && !/"crates"/.test(JSON.stringify(vB)), 'the crates never leave the server');
  act(s, 'B', { type: 'burn' }); act(s, 'C', { type: 'coast' });
  assert.strictEqual(g.stage, 'lock'); assert.deepStrictEqual(G.needed(s), []);
  pass(s); assert.strictEqual(g.stage, 'flip');
  assert.deepStrictEqual(rowOf(s, 'A').nums, [7, 9]); assert.strictEqual(rowOf(s, 'A').st, 'fly');
  assert.strictEqual(rowOf(s, 'B').st, 'fizz'); assert.strictEqual(rowOf(s, 'B').fizzV, 2); assert.strictEqual(G.scoreOf(rowOf(s, 'B')), 0);
  assert.strictEqual(rowOf(s, 'C').st, 'coast'); assert.strictEqual(rowOf(s, 'C').score, 13);
  assert.strictEqual(g.last.flips.length, 2); assert.deepStrictEqual(g.last.coasts.map(c => c.who), ['C']);
  pass(s); assert.strictEqual(g.stage, 'count'); assert.strictEqual(g.count, 2);
  // now B is a gremlin with one jinx; C coasted and is done
  assert.deepStrictEqual(G.needed(s).sort(), ['A', 'B']);
  assert(G.act(s, 'C', { type: 'burn' }, now()), 'a coasted rocket is done');
  assert(G.act(s, 'B', { type: 'burn' }, now()), 'a gremlin cannot burn');
  assert(G.act(s, 'A', { type: 'jinx', to: 'B' }, now()), 'only a gremlin jinxes');
  assert(G.act(s, 'B', { type: 'jinx', to: 'C' }, now()), 'jinx a rocket still flying');
}
ok('a count: secret picks (only my own and who has locked in show), the lock beat, then every burn and coast lands at once');

// scoring: Boosters, the Slingshot (the biggest cell counts twice), the Parachute keeps half of a fizzle
{ const r = { nums: [3, 11, 6], boost: 1, sling: true, chute: false, st: 'coast' }; assert.strictEqual(G.scoreOf(r), 3 + 11 + 6 + 11 + G.BOOST);
  const s = launch(2, { A: [C('n', 8), C('chute'), C('n', 5)], B: C('n', 1) }), g = s.md;
  assert.strictEqual(G.scoreOf(rowOf(s, 'A')), 13);
  rig(s, 'A', [C('n', 8)]); all(s, { A: 'burn', B: 'coast' }); pass(s);
  assert.strictEqual(rowOf(s, 'A').st, 'fizz'); assert.strictEqual(rowOf(s, 'A').kept, 6); assert.strictEqual(rowOf(s, 'A').lost, 13);
  assert.strictEqual(g.last.flips[0].res, 'chute');
  pass(s);   // nobody flying: the launch is scored
  assert.strictEqual(g.stage, 'result'); assert.strictEqual(g.totals.A, 6); assert.strictEqual(g.totals.B, 1);
}
ok('Boosters +' + G.BOOST + ', the Slingshot doubles the biggest cell, the Parachute keeps half of a fizzle');

// the gremlins: one jinx a launch; a jinxed coast burns one cell first; a fizzle by jinx is a Gotcha (+GOTCHA); a whiff is spent
{ const s = launch(4, { A: C('n', 7), B: C('n', 4), C: C('n', 10), D: C('n', 6) }), g = s.md;
  rig(s, 'A', [C('n', 7)]);                       // A fizzles at once and turns gremlin
  all(s, { A: 'burn', B: 'burn', C: 'burn', D: 'burn' }); pass(s); pass(s);
  assert.strictEqual(rowOf(s, 'A').st, 'fizz'); assert.deepStrictEqual(G.needed(s).sort(), ['A', 'B', 'C', 'D']);
  // A jinxes C, who coasts: C burns one more first (a repeat 10): fizzle, Gotcha for A. B coasts unjinxed. D burns.
  rig(s, 'C', [C('n', 10)]);
  all(s, { A: '@C', B: 'coast', C: 'coast', D: 'burn' }); pass(s);
  const fc = g.last.flips.find(f => f.who === 'C');
  assert(fc && fc.forced && fc.res === 'fizz'); assert.deepStrictEqual(fc.by, ['A']); assert.deepStrictEqual(g.last.jinx, { A: 'C' });
  assert.strictEqual(rowOf(s, 'C').st, 'fizz'); assert.strictEqual(rowOf(s, 'A').gotcha, G.GOTCHA); assert(rowOf(s, 'A').spent);
  assert.strictEqual(rowOf(s, 'B').st, 'coast');
  pass(s);
  // A's jinx is spent: only C (a fresh gremlin) and D (flying) pick now
  assert.deepStrictEqual(G.needed(s).sort(), ['C', 'D']);
  assert(G.act(s, 'A', { type: 'jinx', to: 'D' }, now()), 'spent');
  // C jinxes D but D burns: a whiff, spent anyway
  rig(s, 'D', [C('n', 2)]); all(s, { C: '@D', D: 'burn' }); pass(s);
  assert(rowOf(s, 'C').spent); assert.strictEqual(rowOf(s, 'D').st, 'fly'); assert(!g.last.flips.some(f => f.forced));
  pass(s); assert.deepStrictEqual(G.needed(s), ['D']);
  // a jinxed coast that survives: the forced cell counts, then it coasts
  const s2 = launch(2, { A: C('n', 3), B: C('n', 5) }), g2 = s2.md;
  rig(s2, 'A', [C('n', 3)]); rig(s2, 'B', [C('n', 2)]); all(s2, { A: 'burn', B: 'burn' }); pass(s2); pass(s2);
  rig(s2, 'B', [C('n', 12)]); all(s2, { A: '@B', B: 'coast' }); pass(s2);
  assert.strictEqual(rowOf(s2, 'B').st, 'coast'); assert.strictEqual(rowOf(s2, 'B').score, 5 + 2 + 12);
  assert(g2.last.flips[0].forced); assert.strictEqual(rowOf(s2, 'A').gotcha, 0);
  pass(s2); assert.strictEqual(g2.stage, 'result'); assert.strictEqual(g2.hist[0].gain.A, 0);
}
{ // a launch's gain: the coast plus Gotchas
  const s = launch(3, { A: C('n', 7), B: C('n', 4), C: C('n', 9) }), g = s.md;
  rig(s, 'A', [C('n', 7)]); all(s, { A: 'burn', B: 'burn', C: 'burn' }); pass(s); pass(s);
  rig(s, 'B', [C('n', 4)]); all(s, { A: '@B', B: 'coast', C: 'coast' }); pass(s); pass(s);
  assert.strictEqual(g.stage, 'result'); assert.strictEqual(g.hist[0].gain.A, G.GOTCHA); assert.strictEqual(g.hist[0].gotcha.A, G.GOTCHA); assert.deepStrictEqual(g.hist[0].fizz.sort(), ['A', 'B']);
}
ok('gremlins: one jinx a launch; a jinxed coast burns one cell first; Gotcha +' + G.GOTCHA + ' when it fizzles; a whiff is spent; gremlins pick only while a rocket flies');

// the clocks: at zero a flyer coasts (why: clock) and a gremlin passes (its jinx kept); off: no clock; the result moves on
{ const s = launch(3, { A: C('n', 7), B: C('n', 4), C: C('n', 9) }, { countSec: 6 }), g = s.md;
  assert.strictEqual(g.deadline - g.stageAt, 6000);
  rig(s, 'A', [C('n', 7)]); all(s, { A: 'burn', B: 'burn', C: 'burn' }); pass(s); pass(s);
  act(s, 'B', { type: 'burn' }); T0 = g.deadline; G.tick(s, T0); assert.strictEqual(g.stage, 'lock'); pass(s);
  assert.strictEqual(rowOf(s, 'C').st, 'coast'); assert.strictEqual(rowOf(s, 'C').why, 'clock'); assert(!rowOf(s, 'A').spent);
  assert.strictEqual(rowOf(s, 'B').n, 3);
}
{ const s = room(3, { countSec: 0 }); pass(s); assert.strictEqual(s.md.deadline, null); assert.strictEqual(s.md.stage, 'count'); assert.strictEqual(G.tick(s, T0 + 1e9), false); }
{ const s = launch(2, { A: C('n', 7), B: C('n', 4) }), g = s.md; all(s, { A: 'coast', B: 'coast' }); pass(s); pass(s);
  assert.strictEqual(g.stage, 'result'); const r1 = g.round;
  act(s, 'A', { type: 'next' }); assert.strictEqual(g.stage, 'result'); act(s, 'B', { type: 'next' }); assert.strictEqual(g.stage, 'done'); assert(g.beat);
  assert.deepStrictEqual(G.needed(s), []); pass(s); assert.strictEqual(g.round, r1 + 1); assert.strictEqual(g.stage, 'flip'); assert(g.last.lift);
  Object.keys(g.rows).forEach(n => { assert.strictEqual(g.rows[n].n, 1); assert.strictEqual(g.crates[n].length, 31); });
  all(s, {}); pass(s); T0 = g.deadline; G.tick(s, T0); assert.strictEqual(g.stage, 'lock'); pass(s); pass(s); assert.strictEqual(g.stage, 'result');
  T0 = g.deadline; G.tick(s, T0); assert.strictEqual(g.stage, 'done'); }
ok('clocks: a flyer coasts at zero, a gremlin keeps its jinx; no clock when off; Next launch from all (the ✓ beat) or the clock; fresh crates each launch');

// the end: the Moon reached and a single leader; a tie at the top flies again; leavers; the host
{ const s = launch(3, { A: C('n', 5), B: C('n', 5), C: C('n', 1) }), g = s.md; g.totals.A = g.goal - 2; g.totals.B = g.goal - 2;
  all(s, { A: 'coast', B: 'coast', C: 'coast' }); pass(s); pass(s);
  assert.strictEqual(g.stage, 'result'); assert(g.tie); assert.strictEqual(s.phase, 'play');
  g.totals.A = g.goal + 20; ['A', 'B', 'C'].forEach(n => act(s, n, { type: 'next' })); pass(s);
  while (s.phase === 'play') { if (g.beat) { pass(s); continue; } const need = G.needed(s); if (!need.length) { pass(s); continue; } need.forEach(n => { if (g.stage === 'count' || g.stage === 'result') { const m = G.botMove(s, n); if (m) act(s, n, m); } }); }
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(g.winners.length, 1); assert(g.totals[g.winners[0]] >= g.goal);
}
{ const s = launch(3, { A: C('n', 5), B: C('n', 6), C: C('n', 1) }), g = s.md;
  act(s, 'A', { type: 'burn' }); act(s, 'B', { type: 'burn' });
  assert.ifError(G.kick(s, 'C'));   // the last picker leaves: their rocket coasts and the count locks
  assert.strictEqual(rowOf(s, 'C').st, 'coast'); assert.strictEqual(g.stage, 'lock'); pass(s); pass(s);
  assert(G.act(s, 'C', { type: 'burn' }, now()));
  g.totals.C = 999; all(s, { A: 'coast', B: 'coast' }); pass(s); pass(s);
  assert.notStrictEqual(s.phase, 'over'); assert.ifError(G.kick(s, 'B')); assert.strictEqual(s.phase, 'over'); assert.deepStrictEqual(g.winners, []); }
{ const s = room(3); assert(G.act(s, 'B', { type: 'endgame' }, now())); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.md.why, 'host'); }
ok('the Moon ends it with one leader; a tie at the top flies again; a leaver coasts and sits out (can\'t win); one left ends it; the host ends it');

// string keys: every log key the engine writes exists in strings.js
global.I18N = { add(ns, t) { global.__S = t; } };
require(path.join(__dirname, '../games/moondash/strings.js'));
const STR = global.__S, used = new Set();
function playOut(n, o, lazy) {
  const s = room(n, o), g = s.md; let k = 0;
  while (s.phase === 'play' && k++ < 20000) {
    if (g.beat) { pass(s); continue; }
    const need = G.needed(s);
    if (!need.length) { pass(s); continue; }
    const who = need[Math.floor(Math.random() * need.length)];
    if (lazy && Math.random() < 0.08 && g.deadline) { pass(s); continue; }
    if (Math.random() < 0.002 && s.players.filter(p => !p.gone).length > 2) { assert.ifError(G.kick(s, who)); continue; }
    const m = G.botMove(s, who); assert(m, 'a bot move for ' + who + ' at ' + g.stage);
    act(s, who, m);
    // privacy, every step: no view carries the crates, and nobody sees another player's pick
    if (g.stage === 'count' && Math.random() < 0.05) { const other = s.players.find(p => p.name !== who); const v = G.view(s, other.name, now()); assert(!/"crates"|"pick"/.test(JSON.stringify(v))); if (g.pick[other.name] === undefined) assert.strictEqual(v.myPick, null); }
    s.log.forEach(l => used.add(l.k));
  }
  assert.strictEqual(s.phase, 'over', 'game ends');
  s.log.forEach(l => used.add(l.k));
  return s;
}
for (let i = 0; i < 300; i++) playOut(2 + (i % 7), { countSec: [6, 10, 15, 0][i % 4], goal: G.OPTS_OK.goal[i % 3] }, i % 5 === 0);
used.forEach(k => { const key = k.replace(/^moondash\./, ''); assert(STR[key] != null, 'missing string ' + key); });
Object.keys(STR).forEach(k => { const v = STR[k]; assert(typeof v === 'string' || (v && typeof v.one === 'string' && typeof v.other === 'string'), 'string ' + k); });
ok('300 games end (lazy players, leavers, every option); privacy holds at every step; every log key exists (' + used.size + ' keys)');

/* ---------- the feel: bot games at every size ----------
   time model: a count lasts as long as its slowest picker (1.5–4.5 s each, capped by the 10 s clock), then the lock beat and
   the reveal; liftoff is its own beat; a launch result 8 s */
const POOL = ['Ava', 'Ben', 'Cleo', 'Dan', 'Eli', 'Fay', 'Gus', 'Hal'];
const mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
function bots(n, styles, o) {
  const names = mix(POOL).slice(0, n), s = room(n, Object.assign({ goal: G.DEFAULTS.goal, countSec: 10 }, o || {}), names), g = s.md; let secs = 0, k = 0;
  while (s.phase === 'play' && k++ < 20000) {
    if (g.beat) { secs += (g.beat.until - g.beat.at) / 1000; pass(s); continue; }
    const need = G.needed(s); if (!need.length) { pass(s); continue; }
    if (g.stage === 'count') { let mx = 0; need.forEach(() => { mx = Math.max(mx, 1.5 + Math.random() * 3); }); secs += Math.min(mx, 10); }
    else secs += 8;
    const st = g.stage;
    need.forEach(w => { if (g.stage !== st) return; const m = G.botMove(s, w, styles && styles(w, names)); if (m) act(s, w, m); });
  }
  assert.strictEqual(s.phase, 'over');
  return { s, secs, names };
}
const GAMES = FAST ? 150 : 600;
for (let n = 2; n <= 8; n++) {
  const R = { games: 0, rounds: 0, counts: 0, rows: 0, fizz: 0, coasts: 0, banked: 0, gotchas: 0, secs: [], seat: Array(n).fill(0), comebacks: 0 };
  for (let i = 0; i < GAMES; i++) {
    const { s, secs } = bots(n), g = s.md;
    R.games++; R.rounds += g.round; R.secs.push(secs);
    g.hist.forEach(h => { R.counts += h.counts; Object.keys(h.scores).forEach(nm => { R.rows++; if (h.fizz.indexOf(nm) >= 0) R.fizz++; else { R.coasts++; R.banked += h.scores[nm]; } }); R.gotchas += Object.values(h.gotcha).filter(x => x > 0).length; });
    if (g.winners[0]) R.seat[s.players.findIndex(p => p.name === g.winners[0])]++;
    const h3 = g.hist[2]; if (h3 && g.winners[0]) { const lead = Object.keys(h3.totals).sort((a, b) => h3.totals[b] - h3.totals[a])[0]; if (lead !== g.winners[0]) R.comebacks++; }
  }
  R.secs.sort((a, b) => a - b);
  const med = R.secs[R.secs.length >> 1] / 60, lo = R.secs[Math.floor(R.secs.length * 0.1)] / 60, hi = R.secs[Math.floor(R.secs.length * 0.9)] / 60;
  console.log('  ' + n + ' players: ' + (R.rounds / R.games).toFixed(1) + ' launches, ' + (R.counts / R.rounds).toFixed(1) + ' counts each, fizzle ' + (100 * R.fizz / R.rows).toFixed(0) + '% of rows, coast avg ' + (R.banked / Math.max(1, R.coasts)).toFixed(1) +
    ', Gotcha ' + (R.gotchas / R.rounds).toFixed(2) + ' a launch, length median ' + med.toFixed(1) + ' min (' + lo.toFixed(1) + '–' + hi.toFixed(1) + '), wins by seat ' + R.seat.map(x => Math.round(100 * x / R.games) + '%').join(' ') + ', leader after launch 3 lost ' + Math.round(100 * R.comebacks / R.games) + '%');
  assert(med >= 4 && med <= 15 && hi <= 16, 'length ' + n + ' players: ' + med.toFixed(1) + ' min, 90% ' + hi.toFixed(1));
  // seats: everyone flies at once, so no seat may be favoured (tolerance for the sample size)
  const fair = R.games / n, tol = 4 * Math.sqrt(fair);
  R.seat.forEach((x, i) => assert(Math.abs(x - fair) <= tol, n + ' players, seat ' + i + ' won ' + x + ' of ' + R.games));
}
ok(GAMES + ' bot games at each size 2–8 end; the median is 4–15 minutes and 90% end inside 16; no seat is favoured');

// fairness of strategies: one player follows a fixed rule, the rest the adaptive bots; no fixed rule may beat a fair share
const STRATS = { 'stop at 2 cells': { n: 2 }, 'stop at 3 cells': { n: 3 }, 'stop at 4 cells': { n: 4 }, 'stop at 5 cells': { n: 5 }, 'stop at 6 cells': { n: 6 },
  'stop at 15': { s: 15 }, 'stop at 20': { s: 20 }, 'stop at 25': { s: 25 }, 'stop at 30': { s: 30 }, 'stop at 35': { s: 35 }, 'never jinx': { noJinx: true } };
const FG = FAST ? 300 : 1200;
[2, 4, 6].forEach(n => {
  const fair = 1 / n, line = [];
  Object.keys(STRATS).forEach(k => {
    let w = 0; for (let i = 0; i < FG; i++) { const { s, names } = bots(n, (who, nm) => (who === nm[0] ? STRATS[k] : null)); if (s.md.winners[0] === names[0]) w++; }
    const rate = w / FG; line.push(k + ' ' + Math.round(100 * rate) + '%');
    assert(rate <= fair + 2.5 * Math.sqrt(fair * (1 - fair) / FG) + 0.01, n + ' players: "' + k + '" wins ' + Math.round(100 * rate) + '% (fair ' + Math.round(100 * fair) + '%)');
  });
  console.log('  ' + n + ' players (fair ' + Math.round(100 * fair) + '%): ' + line.join(', '));
});
ok('no fixed strategy (stop at N cells, stop at a score, never jinx) beats the adaptive field at 2, 4 or 6 players');
