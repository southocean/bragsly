// node test/bigfib-sim.js — Lids Up engine: seats and dice, privacy (nobody, the TV included, sees another lid before the
// reveal; sides stay secret), claims and raises, the moon, marks and the turn clock, Liar!, picking a side, the reveal and the
// shinies, the sudden end, leavers, the host, and 1400 bot games at 2–8 players that all end, with seat fairness and game length
const E = require('../games/brew/engine.js');
const G = require('../games/bigfib/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'bigfib'; s.bfOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
const names = s => s.players.map(p => p.name);
const run = s => assert(G.tick(s, s.bf.deadline));                    // let a timed moment run out
const cur = s => s.players[s.bf.turn].name;
const toBid = s => { while (s.bf.stage !== 'bid') run(s); };
// rig the lids and who opens (seat index)
const rig = (s, dice, first) => { Object.keys(dice).forEach(n => { s.bf.dice[n] = dice[n].slice(); }); if (first != null) s.bf.turn = first; };
const bid = (s, n, f) => act(s, cur(s), { type: 'bid', n, f });

// seats: 2–8, dice per table
{ const s = E.newRoom(); s.gameId = 'bigfib'; E.claim(s, 'c0', 'A'); assert(G.start(s)); }
{ const s = E.newRoom(); s.gameId = 'bigfib'; NAMES.forEach((n, i) => E.claim(s, 'c' + i, n)); if (Object.keys(s.claims).length > 8) assert(G.start(s)); }
for (let n = 2; n <= 8; n++) {
  const s = room(n); assert.strictEqual(s.players.length, n);
  names(s).forEach(x => { assert.strictEqual(s.bf.dice[x].length, G.DICE[n]); s.bf.dice[x].forEach(d => assert(d >= 1 && d <= 6)); });
  assert.strictEqual(G.total(s), n * G.DICE[n]); assert(G.total(s) >= 12 && G.total(s) <= 24);
}
ok('2–8 players (1 and 9 refused); 6 dice each at 2 … 3 at 7–8, an alley of 12–24 dice');

// the odds: P(at least k of n dice match), each 1/3
{ assert.strictEqual(G.atLeast(0, 5), 1); assert.strictEqual(G.atLeast(6, 5), 0);
  assert(Math.abs(G.atLeast(1, 1) - 1 / 3) < 1e-9); assert(Math.abs(G.atLeast(2, 2) - 1 / 9) < 1e-9);
  assert(Math.abs(G.atLeast(1, 3) - (1 - 8 / 27)) < 1e-9);
  let p = 0; for (let k = 0; k <= 12; k++) p += G.atLeast(k, 12) - G.atLeast(k + 1, 12); assert(Math.abs(p - 1) < 1e-9);
  // monte carlo check of oddsFor against the real count
  const s = room(4); let hits = 0, tries = 4000; const pB = G.oddsFor(s, null, { n: 7, f: 4 });
  for (let i = 0; i < tries; i++) { names(s).forEach(n => { s.bf.dice[n] = s.bf.dice[n].map(() => 1 + Math.floor(Math.random() * 6)); }); if (G.countAll(s, 4) >= 7) hits++; }
  assert(Math.abs(hits / tries - pB) < 0.03, hits / tries + ' vs ' + pB);
}
ok('the odds hint: an exact binomial tail (1 in 3 per unknown die), matches a dice-rolling check');

// privacy: my lid only; nobody (the TV included) sees another lid before the reveal; after it, everyone sees every lid
{ const s = room(4); rig(s, { A: [2, 2, 3, 5, 6], B: [1, 4, 4, 4, 6], C: [3, 3, 3, 3, 3], D: [1, 1, 6, 6, 6] }, 0);
  const lidLeak = (v, who) => names(s).filter(n => n !== who).some(n => JSON.stringify(v).includes(JSON.stringify(s.bf.dice[n])));
  for (const st of ['roll', 'bid']) {
    if (st === 'bid') run(s);
    assert.strictEqual(s.bf.stage, st);
    names(s).forEach(n => { const v = G.view(s, n); assert.deepStrictEqual(v.hand, s.bf.dice[n]); assert.strictEqual(v.reveal, null); assert(!lidLeak(v, n), st + ' leak to ' + n); v.players.forEach(p => assert.strictEqual(typeof p.dice, 'number')); });
    const tv = G.view(s, null); assert.deepStrictEqual(tv.hand, []); assert.strictEqual(tv.reveal, null); assert(!lidLeak(tv, null), 'tv leak');
  }
  bid(s, 4, 3); bid(s, 4, 6); act(s, 'C', { type: 'call' }); assert.strictEqual(s.bf.stage, 'side');
  act(s, 'D', { type: 'side', pick: 'doubt' });   // D is the only bystander: A claimed? no: A 4×3, B 4×6, C calls on B → A and D pick
  const v = G.view(s, 'A'); assert(!lidLeak(v, 'A')); assert.strictEqual(v.reveal, null); assert.strictEqual(v.mySide, null);
  assert(!JSON.stringify(v).includes('doubt'), 'D\'s side is secret'); assert(v.players.find(p => p.name === 'D').done);
  assert.strictEqual(G.view(s, 'D').mySide, 'doubt'); assert(!lidLeak(G.view(s, null), null));
  act(s, 'A', { type: 'side', pick: 'back' }); run(s); assert.strictEqual(s.bf.stage, 'reveal');
  const tv = G.view(s, null); names(s).forEach(n => assert(tv.reveal.dice[n].length >= 4));
  assert.deepStrictEqual(tv.reveal.sides, { D: 'doubt', A: 'back' });
}
ok('privacy: each phone sees only its own lid, the TV none, sides stay secret, until the lids lift for everyone');

// claims: raise the count (any face) or the same count of a higher face; no moons, nothing above the alley; your turn only
{ const s = room(3); rig(s, { A: [2, 3, 4, 5, 6], B: [2, 3, 4, 5, 6], C: [2, 3, 4, 5, 6] }, 0); toBid(s);
  assert.strictEqual(G.act(s, 'A', { type: 'call' }), 'Nothing to call yet');
  assert.strictEqual(G.act(s, 'B', { type: 'bid', n: 2, f: 3 }), 'Not your turn');
  assert.strictEqual(G.act(s, 'A', { type: 'bid', n: 2, f: 1 }), 'Raise the claim');
  assert.strictEqual(G.act(s, 'A', { type: 'bid', n: 16, f: 3 }), 'Raise the claim');
  assert.strictEqual(G.act(s, 'A', { type: 'bid', n: 0, f: 3 }), 'Raise the claim');
  act(s, 'A', { type: 'bid', n: 3, f: 4 }); assert.strictEqual(cur(s), 'B');
  assert.strictEqual(G.act(s, 'B', { type: 'bid', n: 3, f: 3 }), 'Raise the claim');
  assert.strictEqual(G.act(s, 'B', { type: 'bid', n: 2, f: 6 }), 'Raise the claim');
  act(s, 'B', { type: 'bid', n: 3, f: 5 }); act(s, 'C', { type: 'bid', n: 4, f: 2 }); assert.strictEqual(cur(s), 'A');
  assert.deepStrictEqual(G.view(s, 'B').bids.map(b => [b.by, b.n, b.f]), [['A', 3, 4], ['B', 3, 5], ['C', 4, 2]]);
  assert.deepStrictEqual(G.minRaise(s, 2), { n: 5, f: 2 }); assert.deepStrictEqual(G.minRaise(s, 3), { n: 4, f: 3 });
  assert(s.log.some(l => l.k === 'bigfib.log.bid' && l.p.name === 'C' && l.p.n === 4 && l.p.f === 2));
  // the top claim (every die, sixes) leaves only Liar!
  act(s, 'A', { type: 'bid', n: 15, f: 6 }); assert.strictEqual(G.minRaise(s, 6), null);
  assert.deepStrictEqual(G.autoMove(s, 'B'), { type: 'call' });
}
ok('claims: more dice of any face, or the same count of a higher face; no moon bids; never above the alley; in turn');

// the moon counts as any face: the reveal counts face + moons; claim true → the caller loses a die, else the claimer
{ const s = room(2); rig(s, { A: [1, 1, 4, 4, 5, 6], B: [1, 2, 3, 4, 6, 6] }, 0); toBid(s);
  bid(s, 5, 4); act(s, 'B', { type: 'call' });                           // 4s: A 2 + 2 moons, B 1 + 1 moon = 6 ≥ 5: true
  assert.strictEqual(s.bf.stage, 'side'); assert(s.bf.beat, '2 players: nobody to pick a side, a short beat');
  assert.deepStrictEqual(G.needed(s), []); assert.strictEqual(G.act(s, 'A', { type: 'side', pick: 'back' }), 'One moment');
  run(s); const r = s.bf.reveal;
  assert.strictEqual(r.count, 6); assert(r.truth); assert.strictEqual(r.loser, 'B'); assert.strictEqual(s.bf.dice.B.length, 5);
  assert.deepStrictEqual(r.order, ['B', 'A']); // every lid, from the caller's left round the table, the claimer's last
  assert.strictEqual(G.view(s, 'A').players.find(p => p.name === 'B').dice, 5);
  assert(s.log.some(l => l.k === 'bigfib.log.held' && l.p.n === 6 && l.p.claim === 5));
  run(s); assert.strictEqual(s.bf.stage, 'roll'); assert.strictEqual(cur(s), 'B', 'the loser opens the next round');
  assert.strictEqual(s.bf.dice.B.length, 5); assert.strictEqual(s.bf.dice.A.length, 6);
  toBid(s); rig(s, { A: [2, 2, 2, 2, 2, 2], B: [3, 3, 5, 5, 6] }); bid(s, 3, 4); act(s, 'A', { type: 'call' }); run(s);
  assert(!s.bf.reveal.truth); assert.strictEqual(s.bf.reveal.count, 0); assert.strictEqual(s.bf.reveal.loser, 'B'); assert.strictEqual(s.bf.dice.B.length, 4);
  assert.deepStrictEqual(s.bf.reveal.order, ['A', 'B']);
}
ok('the moon counts as any face; a true claim costs the caller a die, a false one the claimer; the loser opens next');

// PICK A SIDE: everyone but the claimer and the caller backs or doubts, secretly, may change until the window shuts;
// all in → a beat → the reveal; the right side grabs a shiny each; no pick = sit it out
{ const s = room(5); rig(s, { A: [4, 4, 1, 2], B: [3, 3, 3, 3], C: [5, 5, 5, 5], D: [6, 6, 6, 6], F: [2, 2, 2, 2] }, 0); toBid(s);
  bid(s, 3, 4); bid(s, 4, 4); act(s, 'C', { type: 'call' });            // B claims 4 × 4: there are 3 (A's 4, 4, moon): false
  assert.strictEqual(s.bf.stage, 'side'); assert(!s.bf.beat); assert.deepStrictEqual(G.needed(s).sort(), ['A', 'D', 'F']);
  assert.strictEqual(G.act(s, 'B', { type: 'side', pick: 'back' }), 'You are in this one');
  assert.strictEqual(G.act(s, 'C', { type: 'side', pick: 'back' }), 'You are in this one');
  assert.strictEqual(G.act(s, 'A', { type: 'side', pick: 'maybe' }), 'Back it or doubt it');
  assert.strictEqual(G.act(s, 'A', { type: 'bid', n: 5, f: 4 }), 'Not time to bid');
  assert(G.view(s, 'A').canSide && !G.view(s, 'B').canSide);
  act(s, 'A', { type: 'side', pick: 'back' }); act(s, 'A', { type: 'side', pick: 'doubt' }); act(s, 'D', { type: 'side', pick: 'back' });
  assert.strictEqual(s.events.filter(e => e.type === 'sided').length, 2);
  assert.deepStrictEqual(G.needed(s), ['F']); assert.strictEqual(G.view(s, null).sideDone, 2); assert.strictEqual(G.view(s, null).sideOf, 3);
  act(s, 'F', { type: 'side', pick: 'doubt' }); assert(s.bf.beat); assert.strictEqual(G.due(s)[0], s.bf.beat.until);
  run(s); const r = s.bf.reveal;
  assert(!r.truth); assert.strictEqual(r.loser, 'B'); assert.deepStrictEqual(r.right.sort(), ['A', 'F']); assert.deepStrictEqual(r.wrong, ['D']);
  assert.strictEqual(r.winner, 'C'); assert.deepStrictEqual(names(s).map(n => s.players.find(p => p.name === n).score), [1, 0, 1, 0, 1]);
  assert.deepStrictEqual(r.order, ['D', 'F', 'A', 'C', 'B']);
  assert(s.log.some(l => l.k === 'bigfib.log.side' && l.p.n === 2));
  assert.strictEqual(r.t.end, G.REVEAL_MS + G.REVEAL_PER * 5 + G.LOSE_MS);
}
{ // the window shuts at zero: whoever hasn't picked sits it out
  const s = room(4); rig(s, { A: [2, 2, 2, 2, 2], B: [2, 2, 2, 2, 2], C: [3, 3, 3, 3, 3], D: [4, 4, 4, 4, 4] }, 0); toBid(s);
  bid(s, 9, 2); act(s, 'B', { type: 'call' }); act(s, 'C', { type: 'side', pick: 'back' });
  assert.strictEqual(s.bf.deadline - s.bf.stageAt, G.SIDE_MS); run(s);
  assert.strictEqual(s.bf.stage, 'reveal'); assert(s.bf.reveal.truth); assert.deepStrictEqual(s.bf.reveal.right, ['C']); assert.deepStrictEqual(s.bf.reveal.sides, { C: 'back' });
  assert.strictEqual(s.bf.reveal.loser, 'B');
}
ok('pick a side: secret, changeable, the last ✓ shows, then the reveal; the showdown winner and the right side +1 shiny; no pick sits it out');

// the turn clock: a marked claim goes in at zero; no mark = the smallest raise on the face you hold most (flagged);
// it never calls Liar! for you; no clock at 0
{ const s = room(3, { turnSec: 20 }); rig(s, { A: [5, 5, 5, 2, 3], B: [6, 6, 1, 2, 3], C: [2, 3, 4, 4, 4] }, 0); toBid(s);
  assert.strictEqual(s.bf.deadline - s.bf.stageAt, 20000);
  assert.strictEqual(G.act(s, 'B', { type: 'mark', n: 3, f: 3 }), 'Not your turn');
  act(s, 'A', { type: 'mark', n: 4, f: 5 }); assert.deepStrictEqual(G.view(s, 'A').mark, { n: 4, f: 5 }); assert.strictEqual(G.view(s, 'B').mark, null);
  run(s); assert.deepStrictEqual([s.bf.bid.n, s.bf.bid.f, s.bf.bid.auto], [4, 5, true]); assert(s.log.some(l => l.k === 'bigfib.log.timeup' && l.p.name === 'A'));
  run(s); assert.deepStrictEqual([s.bf.bid.by, s.bf.bid.n, s.bf.bid.f], ['B', 4, 6], 'B holds sixes most (with the moon)');
  // a mark that the claim has since overtaken is ignored
  act(s, 'C', { type: 'mark', n: 5, f: 4 }); act(s, 'C', { type: 'mark' }); assert.strictEqual(G.view(s, 'C').mark, null);
  assert.strictEqual(G.act(s, 'C', { type: 'mark', n: 3, f: 6 }), 'Raise the claim');
  run(s); assert.strictEqual(s.bf.bid.by, 'C'); assert.strictEqual(s.bf.stage, 'bid'); assert.strictEqual(s.bf.bid.n, 5);
  assert(s.players.every(p => (s.bf.stats[p.name] || {}).timeouts === 1));
}
{ const s = room(3, { turnSec: 0 }); toBid(s); assert.strictEqual(s.bf.deadline, null); assert.deepStrictEqual(G.due(s), []); assert.strictEqual(G.tick(s, Date.now() + 1e9), false); assert.deepStrictEqual(G.needed(s), [cur(s)]); }
ok('the turn clock: marks go in at zero, else the smallest raise on your best face (flagged), never an auto-Liar; off at 0');

// the hint: the chance the standing claim is true, from my lid (the TV: no lid); off in the lobby = no hint
{ const s = room(3); rig(s, { A: [4, 4, 4, 4, 4], B: [2, 2, 2, 2, 2], C: [3, 3, 3, 3, 3] }, 0); toBid(s);
  assert.strictEqual(G.view(s, 'A').odds, null); bid(s, 5, 4);
  assert.strictEqual(G.view(s, 'A').odds, 1); assert(Math.abs(G.view(s, 'B').odds - G.atLeast(5, 10)) < 1e-9);
  assert(Math.abs(G.view(s, null).odds - G.atLeast(5, 15)) < 1e-9); assert.strictEqual(G.view(s, 'B').unknown, 10);
  const s2 = room(3, { hints: 'off' }); toBid(s2); bid(s2, 2, 3); assert.strictEqual(G.view(s2, 'B').odds, null); assert.strictEqual(G.view(s2, 'B').hints, false);
}
ok('the odds hint: from my own lid (the TV from none); hidden when the lobby turns hints off');

// the sudden end: the moment anyone loses their last die; most dice wins, shinies break ties; places shared
{ const s = room(3); toBid(s); rig(s, { A: [3], B: [2, 2, 2, 2, 2], C: [2, 2, 2, 2, 2] }, 0); s.players[2].score = 2; s.players[1].score = 1;
  bid(s, 10, 2); act(s, 'B', { type: 'call' }); act(s, 'C', { type: 'side', pick: 'back' }); run(s);
  assert.strictEqual(s.bf.reveal.loser, 'B'); assert.strictEqual(s.bf.reveal.out, false);
  run(s); toBid(s); rig(s, { A: [3], B: [2, 2, 2, 2], C: [2, 2, 2, 2, 2] }, 0);
  bid(s, 2, 3); act(s, 'B', { type: 'call' }); act(s, 'C', { type: 'side', pick: 'doubt' }); run(s);
  assert.strictEqual(s.bf.reveal.loser, 'A'); assert(s.bf.reveal.out); assert.strictEqual(s.phase, 'play', 'the reveal plays out first');
  run(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.bf.why, 'out');
  // C 5 dice, 4 shinies; B 4 dice; A 0
  assert.deepStrictEqual(s.bf.winners, ['C']); assert.deepStrictEqual(s.players.map(p => p.place), [3, 2, 1]);
  const v = G.view(s, 'B'); assert.strictEqual(v.hist.length, 2); assert(v.reveal && v.reveal.out); assert(v.stats.C.sideRight === 2);
  assert(s.log.some(l => l.k === 'bigfib.log.win'));
}
{ // a tie on dice goes to shinies; a full tie shares the win
  const s = room(3); toBid(s); rig(s, { A: [2, 2, 2, 2, 2], B: [3], C: [2, 2, 2, 2, 2] }, 1); s.players[0].score = 2; s.players[2].score = 1;
  act(s, 'B', { type: 'bid', n: 5, f: 3 }); act(s, 'C', { type: 'call' }); act(s, 'A', { type: 'side', pick: 'doubt' }); run(s); run(s);
  assert.strictEqual(s.phase, 'over'); assert.deepStrictEqual(s.players.map(p => p.score), [3, 0, 2]); assert.deepStrictEqual(s.bf.winners, ['A']);
  const s2 = room(2); toBid(s2); rig(s2, { A: [5, 5, 5, 5, 5, 5], B: [5, 5, 5, 5, 5, 5] }); G.act(s2, 'A', { type: 'endgame' });
  assert.deepStrictEqual(s2.bf.winners.sort(), ['A', 'B']); assert.deepStrictEqual(s2.players.map(p => p.place), [1, 1]);
}
ok('the sudden end: nobody waits out; most dice wins, shinies break ties, a full tie shares the alley');

// leavers: the seat and the dice stay, the bots play their turns at once, they sit out sides, can't win; one left ends it
{ const s = room(4); rig(s, { A: [2, 2, 2, 2, 2], B: [3, 3, 3, 3, 3], C: [4, 4, 4, 4, 4], D: [5, 5, 5, 5, 5] }, 0); toBid(s);
  G.kick(s, 'B'); assert(s.log.some(l => l.k === 'bigfib.log.left' && l.p.name === 'B'));
  bid(s, 2, 2); assert.notStrictEqual(cur(s), 'B', 'the bots played B\'s turn at once');
  assert(s.bf.bids.some(b => b.by === 'B') || s.bf.stage === 'side');
  assert.strictEqual(G.act(s, 'B', { type: 'bid', n: 9, f: 6 }), 'You are not in this game');
  if (s.bf.stage === 'bid') { assert(!G.needed(s).includes('B')); }
  // B never needs to pick a side
  while (s.bf.stage === 'bid') act(s, cur(s), G.botMove(s, cur(s)));
  if (s.bf.stage === 'side' && !s.bf.beat) assert(!G.needed(s).includes('B'));
  // B leads on dice but cannot win
  s.bf.dice.B = [6, 6, 6, 6, 6, 6]; G.act(s, 'A', { type: 'endgame' }); assert(!s.bf.winners.includes('B')); assert.strictEqual(s.players.find(p => p.name === 'B').place, 1);
}
{ // a leaver during the side window is not waited for
  const s = room(4); rig(s, { A: [2, 2, 2, 2, 2], B: [2, 2, 2, 2, 2], C: [3, 3, 3, 3, 3], D: [4, 4, 4, 4, 4] }, 0); toBid(s);
  bid(s, 3, 2); act(s, 'B', { type: 'call' }); act(s, 'C', { type: 'side', pick: 'back' }); G.kick(s, 'D'); assert(s.bf.beat); run(s); assert.strictEqual(s.bf.stage, 'reveal');
}
{ // the claimer of a called bid leaves: the reveal still counts their lid
  const s = room(3); rig(s, { A: [6, 6, 6, 6, 6], B: [2, 2, 2, 2, 2], C: [3, 3, 3, 3, 3] }, 0); toBid(s);
  bid(s, 5, 6); act(s, 'B', { type: 'call' }); G.kick(s, 'A'); assert(!s.bf.beat); act(s, 'C', { type: 'side', pick: 'back' }); assert(s.bf.beat); run(s); assert(s.bf.reveal.truth); assert.strictEqual(s.bf.reveal.loser, 'B');
}
{ const s = room(3); toBid(s); G.kick(s, 'B'); assert.strictEqual(s.phase, 'play'); G.kick(s, 'C'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.bf.why, 'empty'); assert.deepStrictEqual(s.bf.winners, ['A']); }
{ const s = room(3); G.kick(s, 'C'); assert.strictEqual(G.kick(s, 'C'), 'Cannot remove'); }
{ // everybody but two leave mid-claim: still plays to the end with bots on the empty seats
  const s = room(6); G.kick(s, 'C'); G.kick(s, 'D'); G.kick(s, 'F'); G.kick(s, 'H'); let t = Date.now(), k = 0;
  while (s.phase === 'play' && k++ < 3000) { const need = G.needed(s); if (need.length) { assert.ifError(G.act(s, need[0], G.botMove(s, need[0]), t)); continue; } t = Math.max(t, G.due(s)[0]); G.tick(s, t); }
  assert.strictEqual(s.phase, 'over'); s.bf.winners.forEach(w => assert(['A', 'B'].includes(w)));
}
ok('leavers: seats and dice stay, the bots play for them at once, they sit out sides and never win; one left ends it');

// the host ends it; only the host
{ const s = room(3); assert(G.act(s, 'B', { type: 'endgame' })); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.bf.why, 'host'); }
ok('the host ends early');

// reserved message types are never moves; nothing outside its moment
{ const s = room(3); toBid(s); for (const t of ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping', 'ready']) assert.strictEqual(G.act(s, 'A', { type: t }), 'Not a move');
  const s2 = room(3); assert.strictEqual(G.act(s2, cur(s2), { type: 'bid', n: 1, f: 2 }), 'Not time to bid');
  assert.strictEqual(G.act(s2, 'A', { type: 'side', pick: 'back' }), 'Not time to pick a side'); }
ok('reserved message types are not moves');

// again: back to the lobby
{ const s = room(3); assert(G.again(s)); act(s, 'A', { type: 'endgame' }); assert.ifError(G.again(s)); assert.strictEqual(s.phase, 'lobby'); assert.strictEqual(s.bf, null); }
ok('again returns to the lobby');

// bots play sensibly: call an impossible claim, never call a sure one, back a claim they can see is true, open near the odds
{ const s = room(3); toBid(s); rig(s, { A: [2, 3, 5, 6, 6], B: [2, 3, 5, 6, 6], C: [4, 4, 4, 4, 1] }, 0);
  bid(s, 11, 4);                                                         // 11 fours of 15 dice; B holds none
  let calls = 0; for (let i = 0; i < 50; i++) if (G.botMove(s, 'B').type === 'call') calls++; assert(calls >= 48, 'calls ' + calls);
  const s2 = room(3); toBid(s2); rig(s2, { A: [4, 4, 4, 4, 4], B: [4, 4, 1, 1, 4], C: [2, 3, 5, 6, 6] }, 0);
  act(s2, 'A', { type: 'bid', n: 5, f: 4 });                             // B holds five 4s (moons): the claim is sure
  calls = 0; for (let i = 0; i < 50; i++) if (G.botMove(s2, 'B').type === 'call') calls++; assert.strictEqual(calls, 0);
  // B calls a big claim of fours: C (four of them under its lid) backs it, D (none) doubts it
  const s4 = room(4); toBid(s4); rig(s4, { A: [2, 3, 5, 6], B: [2, 2, 3, 3], C: [4, 4, 4, 1], D: [6, 6, 5, 5] }, 0);
  act(s4, 'A', { type: 'bid', n: 7, f: 4 }); act(s4, 'B', { type: 'call' });
  let backs = 0; for (let i = 0; i < 50; i++) if (G.botMove(s4, 'C').pick === 'back') backs++; assert(backs >= 48, 'backs ' + backs);
  let doubts = 0; for (let i = 0; i < 50; i++) if (G.botMove(s4, 'D').pick === 'doubt') doubts++; assert(doubts >= 35, 'doubts ' + doubts);
  // openings stay near the expected count (my matches + a third of the rest)
  let sum = 0; const N = 400; for (let i = 0; i < N; i++) { const s5 = room(4); toBid(s5); const m = G.botMove(s5, cur(s5)); assert(G.legal(s5, null, m.n, m.f)); sum += m.n; }
  assert(sum / N > 3 && sum / N < 8, 'opening ' + sum / N);
}
ok('bots call the impossible, never the certain, back what their lid confirms, open near the odds');

// hundreds of bot games: all end, a few timeouts and leavers; seat fairness; game length; bots beat a naive raiser
{
  const wins = {}, games = {}, perN = {}; let ties = 0, total = 0, calls = 0, truths = 0, sides = 0, rights = 0;
  const NG = 1400;
  for (let g = 0; g < NG; g++) {
    const n = 2 + (g % 7), s = room(n, { turnSec: [20, 30, 45, 0][g % 4], hints: g % 2 ? 'on' : 'off' });
    let t = Date.now(), steps = 0;
    const leaver = g % 9 === 4 && n > 2 ? names(s)[1] : null;
    while (s.phase === 'play' && steps < 20000) {
      steps++;
      if (leaver && steps === 25 && !s.players.find(p => p.name === leaver).gone) G.kick(s, leaver);
      // privacy holds in every state: no phone sees another lid before the reveal
      if (steps % 7 === 0 && s.bf.stage !== 'reveal') { const v = G.view(s, names(s)[0]); assert.strictEqual(v.reveal, null); assert.deepStrictEqual(v.hand, s.bf.dice[names(s)[0]]); }
      const need = G.needed(s);
      const lazy = s.bf.deadline ? need.filter(x => (x.charCodeAt(0) + g + s.bf.round + s.bf.bids.length) % 11 === 0) : [];
      const n0 = need.find(x => lazy.indexOf(x) < 0);
      if (n0) { const m = G.botMove(s, n0); assert(m, 'bot has a move ' + s.bf.stage); assert.ifError(G.act(s, n0, m, t)); continue; }
      const d = G.due(s)[0]; assert(d, 'a clock while nobody can move: ' + s.bf.stage); t = Math.max(t, d); assert(G.tick(s, t));
      if (s.bf.stage === 'reveal' && s.bf.stageAt === t) { calls++; if (s.bf.reveal.truth) truths++; sides += Object.keys(s.bf.reveal.sides).length; rights += s.bf.reveal.right.length; }
    }
    assert.strictEqual(s.phase, 'over', 'game ' + g + ' ended');
    assert(s.bf.winners.length >= 1);
    if (s.bf.why === 'out') assert(names(s).some(x => s.bf.dice[x].length === 0));
    assert(s.bf.why === 'out' || s.bf.why === 'empty', 'why ' + s.bf.why);
    // dice only ever go down by one a round, and shinies match the right sides
    assert.strictEqual(s.bf.hist.length, s.bf.round);
    assert.strictEqual(s.players.reduce((a, p) => a + p.score, 0), s.bf.hist.reduce((a, h) => a + 1 + h.right.length, 0));
    if (s.bf.why === 'out') { const top = s.players.filter(p => s.bf.winners.includes(p.name)); if (top.length > 1) ties++; }
    assert.strictEqual(G.total(s), n * G.DICE[n] - s.bf.hist.length);
    names(s).forEach((nm, i) => { const k = n + ':' + i; games[k] = (games[k] || 0) + 1; if (s.bf.winners.indexOf(nm) >= 0) wins[k] = (wins[k] || 0) + 1; });
    const pn = perN[n] || (perN[n] = { g: 0, rounds: 0, bids: 0 }); pn.g++; pn.rounds += s.bf.round; pn.bids += s.bf.hist.reduce((a, h) => a + h.bids, 0);
    total++;
  }
  ok(total + ' bot games (2–8 players, timeouts, no-clock games, leavers, hints on and off) all ended; ' + calls + ' calls, ' +
    Math.round(100 * truths / calls) + '% of called claims were true; ' + sides + ' sides picked, ' + Math.round(100 * rights / Math.max(1, sides)) + '% right');
  console.log('   shared wins: ' + Math.round(100 * ties / total) + '% of games');
  console.log('   rounds per game: ' + Object.keys(perN).map(n => n + 'p ' + (perN[n].rounds / perN[n].g).toFixed(1)).join(', '));
  console.log('   claims per round: ' + Object.keys(perN).map(n => n + 'p ' + (perN[n].bids / perN[n].rounds).toFixed(1)).join(', '));
  for (let n = 2; n <= 8; n++) {
    const row = []; for (let i = 0; i < n; i++) { const k = n + ':' + i; row.push(Math.round(100 * (wins[k] || 0) / (games[k] || 1)) + '%'); }
    console.log('   seat wins at ' + n + ': ' + row.join(' ') + ' (fair share ' + Math.round(100 / n) + '%)');
    // seat fairness: no seat far off its share (200 games per table size; ties count for every winner)
    for (let i = 0; i < n; i++) { const w = (wins[n + ':' + i] || 0) / games[n + ':' + i]; assert(w < 1 / n + 0.2 && w > 1 / n - 0.2 || n === 2 && Math.abs(w - 0.5) < 0.15, 'seat ' + i + ' at ' + n + ': ' + w); }
  }
  assert(truths / calls > 0.2 && truths / calls < 0.8, 'calls should be close contests');
}
// bots vs a careless player (calls a third of the time at random, otherwise raises a random face): the bot wins far more
{ let botWins = 0; const NG = 300;
  for (let g = 0; g < NG; g++) {
    const s = room(4, { turnSec: 30 }); let t = Date.now();
    while (s.phase === 'play') {
      const need = G.needed(s);
      if (need.length) { const n0 = need[0]; let m = G.botMove(s, n0);
        if (n0 !== 'A' && s.bf.stage === 'bid') {
          const rs = [2, 3, 4, 5, 6].map(f => G.minRaise(s, f)).filter(Boolean);
          m = s.bf.bid && (Math.random() < 0.33 || !rs.length) ? { type: 'call' } : Object.assign({ type: 'bid' }, rs[Math.floor(Math.random() * rs.length)]);
        }
        assert.ifError(G.act(s, n0, m, t)); continue; }
      t = Math.max(t, G.due(s)[0]); G.tick(s, t);
    }
    if (s.bf.winners.includes('A')) botWins++;
  }
  assert(botWins / NG > 0.4, 'bot win rate ' + botWins / NG);
  ok('a bot among three careless players wins ' + Math.round(100 * botWins / NG) + '% of games (fair share 25%)');
}
// game length: engine clock with quick players (4 s a claim, 3 s a side) plus every beat, averaged over 60 games per size
{ const out = [];
  for (const n of [2, 4, 6, 8]) {
    let sum = 0; const NG = 60;
    for (let g = 0; g < NG; g++) {
      const s = room(n); let t = Date.now(); const t0 = t;
      while (s.phase === 'play') { const need = G.needed(s); if (need.length) { const st = s.bf.stage; need.forEach(x => { if (G.needed(s).includes(x)) assert.ifError(G.act(s, x, G.botMove(s, x), t)); }); t += st === 'side' ? 3000 : 4000; continue; } t = Math.max(t, G.due(s)[0]); G.tick(s, t); }
      sum += t - t0;
    }
    out.push(n + 'p ' + (sum / NG / 60000).toFixed(1) + ' min');
  }
  ok('game length with quick players (thinking time comes on top): ' + out.join(', '));
}
console.log('ALL OK');
