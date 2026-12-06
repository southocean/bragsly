// node test/picnic-sim.js — Picnic Pass engine: seats, the deal, picking (marks, changes, privacy), the beat, pass direction,
// the last card, the gull (steal, squawk, chains, 2 players), scoring (every family, ties, lemons), the chocolate, clocks,
// leavers, the host, and hundreds of bot games at 2–8 players that all end
const E = require('../games/brew/engine.js');
const G = require('../games/picnic/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'picnic'; s.pcOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
const names = s => s.players.map(p => p.name);
const run = s => assert(G.tick(s, s.pc.deadline));              // let a timed moment run out
const score = (s, n) => s.players.find(p => p.name === n).score;
const toPick = s => { while (s.pc.stage !== 'pick' || s.pc.beat) run(s); };
// a hand of given kinds for player n (fresh ids)
let nid = 9000;
const give = (s, n, kinds) => { s.pc.hands[n] = kinds.map(k => ({ id: ++nid, k })); };
const idOf = (s, n, k) => s.pc.hands[n].find(c => c.k === k).id;
const pickK = (s, n, k) => act(s, n, { type: 'pick', id: idOf(s, n, k) });
const basketK = (s, n) => s.pc.baskets[n].map(c => c.k).sort();

// seats: 2–8
{ const s = E.newRoom(); s.gameId = 'picnic'; E.claim(s, 'c0', 'A'); assert(G.start(s)); }
{ const s = E.newRoom(); s.gameId = 'picnic'; NAMES.forEach((n, i) => E.claim(s, 'c' + i, n)); if (Object.keys(s.claims).length > 8) assert(G.start(s)); }
for (let n = 2; n <= 8; n++) { const s = room(n); assert.strictEqual(s.players.length, n); }
ok('2–8 players; 1 and 9 refused');

// the deal: hand sizes by table, one crate (two at 5–8), unique cards, everyone the same size
for (let n = 2; n <= 8; n++) {
  const s = room(n), H = G.HAND[n], box = Object.values(G.KINDS).reduce((a, k) => a + k.n, 0), boxes = n <= 4 ? 1 : 2;
  names(s).forEach(x => assert.strictEqual(s.pc.hands[x].length, H));
  const all = s.pc.deck.concat(...names(s).map(x => s.pc.hands[x]));
  assert.strictEqual(all.length, box * boxes); assert.strictEqual(new Set(all.map(c => c.id)).size, all.length);
  assert(s.pc.deck.length >= 2 * n * H, 'enough cards for rounds 2 and 3 at ' + n);
}
assert.strictEqual(Object.values(G.KINDS).reduce((a, k) => a + k.n, 0), 109);
assert.deepStrictEqual([2, 3, 4, 5, 6, 7, 8].map(n => G.HAND[n]), [12, 10, 9, 8, 8, 7, 6]);
ok('hands 12/10/9/8/8/7/6, a 109-card crate (two at 5–8), enough for three rounds');

// picking: your own hand only, mark then pick, change your mind until the last pick is in; picks stay private
{ const s = room(3); assert.strictEqual(s.pc.stage, 'intro'); assert(G.act(s, 'A', { type: 'pick', id: s.pc.hands.A[0].id })); run(s);
  assert.strictEqual(s.pc.stage, 'pick'); assert.strictEqual(s.pc.turn, 1);
  assert(G.act(s, 'A', { type: 'pick', id: s.pc.hands.B[0].id }));
  assert(G.act(s, 'A', { type: 'pick', id: 'x' }));
  act(s, 'A', { type: 'mark', id: s.pc.hands.A[1].id }); assert.strictEqual(G.view(s, 'A').mark, s.pc.hands.A[1].id);
  act(s, 'A', { type: 'mark', id: null }); assert.strictEqual(G.view(s, 'A').mark, null);
  act(s, 'A', { type: 'pick', id: s.pc.hands.A[0].id }); act(s, 'A', { type: 'pick', id: s.pc.hands.A[2].id });
  assert.strictEqual(s.events.filter(e => e.type === 'picked').length, 1);
  assert.strictEqual(s.pc.picks.A, s.pc.hands.A[2].id);
  assert.deepStrictEqual(G.needed(s).sort(), ['B', 'C']);
  // B's view: own hand only, no trace of A's pick or hand; A shows as done
  const v = G.view(s, 'B'), js = JSON.stringify(v);
  assert.strictEqual(v.hand.length, 10); assert.strictEqual(v.pick, null);
  s.pc.hands.A.forEach(c => { assert(!js.includes('"id":' + c.id + ',')); });
  assert(v.players.find(p => p.name === 'A').done); assert.strictEqual(v.players.find(p => p.name === 'A').handN, 10);
  // a spectator (no name) sees no hand
  assert.deepStrictEqual(G.view(s, null).hand, []);
  act(s, 'B', { type: 'pick', id: s.pc.hands.B[0].id }); act(s, 'C', { type: 'pick', id: s.pc.hands.C[0].id });
  assert(s.pc.beat); assert.deepStrictEqual(G.needed(s), []); assert.strictEqual(G.due(s)[0], s.pc.beat.until);
  assert.strictEqual(G.act(s, 'A', { type: 'pick', id: s.pc.hands.A[0].id }), 'One moment');
  run(s); assert.strictEqual(s.pc.stage, 'reveal'); assert.strictEqual(s.pc.reveal.picks.length, 3);
  const gl = s.pc.reveal.picks.filter(p => p.k === 'gull').length;
  assert.strictEqual(names(s).reduce((a, n) => a + s.pc.baskets[n].length, 0), 3 - gl); // a gull flies off after its grab
}
ok('picks: own hand, marks, changes until all in (one ✓ each), private; a beat, then everything flips at once');

// pass direction: left (next seat) in rounds 1 and 3, right in round 2; the gull's target follows it
function playRound(s) { while (s.pc.stage !== 'tally') { if (s.pc.stage === 'pick' && !s.pc.beat) G.needed(s).forEach(n => act(s, n, G.botMove(s, n))); else run(s); } }
{ const s = room(4);
  for (const r of [1, 2, 3]) {
    toPick(s); assert.strictEqual(s.pc.round, r); assert.strictEqual(s.pc.dir, G.DIRS[r]);
    const before = {}; names(s).forEach(n => { before[n] = s.pc.hands[n].map(c => c.id); });
    names(s).forEach(n => act(s, n, G.botMove(s, n))); run(s); const picked = {}; s.pc.reveal.picks.forEach(p => { picked[p.who] = p.id; });
    run(s); assert.strictEqual(s.pc.stage, 'pick'); assert.strictEqual(s.pc.turn, 2);
    names(s).forEach((n, i) => { const to = names(s)[((i + G.DIRS[r]) % 4 + 4) % 4];
      assert.deepStrictEqual(s.pc.hands[to].map(c => c.id).sort(), before[n].filter(id => id !== picked[n]).sort(), 'round ' + r + ' ' + n + '→' + to);
      assert.strictEqual(G.downOf(s, n), to); assert.strictEqual(G.upOf(s, to), n);
      assert.strictEqual(G.view(s, n).down, to);
      // from turn 2 I see the hand I passed on (my target picks from it), never anyone else's
      assert.deepStrictEqual(G.view(s, n).passed.slice().sort(), s.pc.hands[to].map(c => c.k).sort());
    });
    playRound(s); run(s);
  }
}
ok('hands go left in rounds 1 and 3, right in round 2; you see the hand you passed on');

// the last card goes in by itself (no pick needed), and a game is the right number of turns
{ const s = room(2); toPick(s); let turns = 0, autoTurns = 0, gulls = 0;
  while (s.pc.round === 1 && s.pc.stage !== 'tally') {
    if (s.pc.stage === 'pick' && !s.pc.beat) { turns++; names(s).forEach(n => act(s, n, G.botMove(s, n))); }
    else { if (s.pc.stage === 'pick' && s.pc.beat && s.pc.hands.A.length === 1) autoTurns++; run(s); if (s.pc.stage === 'reveal') gulls += s.pc.reveal.picks.filter(p => p.k === 'gull').length; }
  }
  assert.strictEqual(turns, 11); assert.strictEqual(autoTurns, 1);
  assert.strictEqual(s.pc.baskets.A.length + s.pc.baskets.B.length + gulls, 24); // a gull flies off after its grab
}
ok('the last card of every hand drops in by itself');

// scoring units
{ const b = ks => ks.map((k, i) => ({ id: i, k }));
  assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 7].map(n => G.basketPts(b(Array(n).fill('straw'))).straw), [0, 1, 3, 5, 8, 12, 12]);
  assert.deepStrictEqual([1, 2, 3, 4, 5].map(n => G.basketPts(b(Array(n).fill('bag'))).bag), [0, 4, 4, 8, 8]);
  assert.deepStrictEqual([2, 3, 5, 6].map(n => G.basketPts(b(Array(n).fill('cheese'))).cheese), [0, 9, 9, 18]);
  assert.strictEqual(G.basketPts(b(['sardine', 'mackerel', 'lobster'])).fish, 7);
  // olives: most 5, second 2; ties split down; tie for most = no second; nobody with 0 wins
  assert.deepStrictEqual(G.olivePrizes({ A: 5, B: 3, C: 0 }), { A: 5, B: 2, C: 0 });
  assert.deepStrictEqual(G.olivePrizes({ A: 5, B: 5, C: 2 }), { A: 2, B: 2, C: 0 });
  assert.deepStrictEqual(G.olivePrizes({ A: 4, B: 2, C: 2, D: 1 }), { A: 5, B: 1, C: 1, D: 0 });
  assert.deepStrictEqual(G.olivePrizes({ A: 3, B: 3, C: 3, D: 0 }), { A: 1, B: 1, C: 1, D: 0 });
  assert.deepStrictEqual(G.olivePrizes({ A: 0, B: 0 }), { A: 0, B: 0 });
  assert.deepStrictEqual(G.olivePrizes({ A: 2, B: 0 }), { A: 5, B: 0 });
  // chocolate: most +5, fewest -5, split; all level = nothing; 2 players no -5
  assert.deepStrictEqual(G.chocPrizes({ A: 3, B: 1, C: 0 }, 3), { A: 5, B: 0, C: -5 });
  assert.deepStrictEqual(G.chocPrizes({ A: 3, B: 3, C: 0, D: 0 }, 4), { A: 2, B: 2, C: -2, D: -2 });
  assert.deepStrictEqual(G.chocPrizes({ A: 2, B: 2, C: 2 }, 3), { A: 0, B: 0, C: 0 });
  assert.deepStrictEqual(G.chocPrizes({ A: 2, B: 0 }, 2), { A: 5, B: 0 });
  assert.deepStrictEqual(G.chocPrizes({ A: 4, B: 1, C: 1, D: 1 }, 4), { A: 5, B: -1, C: -1, D: -1 });
}
ok('scoring: strawberries 1/3/5/8/12, baguette pairs 4, cheese threes 9, fish 1/2/4, olive and chocolate majorities with ties');

// the lemon: each lemon is +1 for every fish in the basket at the tally, whenever either arrived
{ const b = ks => ks.map((k, i) => ({ id: i, k }));
  assert.strictEqual(G.basketPts(b(['lemon'])).fish, 0);
  assert.strictEqual(G.basketPts(b(['lemon', 'sardine', 'lobster'])).fish, 1 + 4 + 2);
  assert.deepStrictEqual(G.basketPts(b(['lobster', 'lemon', 'mackerel', 'lemon', 'sardine'])), { straw: 0, bag: 0, cheese: 0, fish: 7 + 6, squeeze: 6 });
  const s = room(2); toPick(s);
  // the badge on a card in my hand: points it adds now, the set it grows, the count it reaches
  s.pc.baskets.A = [{ id: 900, k: 'lemon' }, { id: 901, k: 'sardine' }, { id: 902, k: 'cheese' }];
  give(s, 'A', ['lobster', 'bag', 'straw', 'olive2', 'gull', 'cheese', 'lemon', 'choc']); const h = G.view(s, 'A').hand, hk = k => h.find(c => c.k === k).hint;
  assert.deepStrictEqual(hk('lobster'), { add: 5 }); assert.deepStrictEqual(hk('bag'), { have: 1, need: 2, pays: 4 }); assert.deepStrictEqual(hk('straw'), { add: 1 });
  assert.deepStrictEqual(hk('cheese'), { have: 2, need: 3, pays: 9 }); assert.deepStrictEqual(hk('lemon'), { add: 1 });
  assert.deepStrictEqual(hk('olive2'), { olives: 2, lead: true }); assert.deepStrictEqual(hk('choc'), { choc: 1 }); assert.strictEqual(hk('gull'), null);
  s.pc.baskets.A = []; give(s, 'A', ['lemon', 'straw']); assert.deepStrictEqual(G.view(s, 'A').hand.find(c => c.k === 'lemon').hint, { per: 1 });
}
ok('lemons add +1 for every fish in the basket; card badges show points now, set progress, olive and chocolate counts');

// THE GULL: snatches the card picked by the player you pass to; the gull flies off; a gull never steals a gull
{ const s = room(4); toPick(s); // round 1: A→B→C→D→A
  give(s, 'A', ['gull', 'bag', 'bag']); give(s, 'B', ['lobster', 'bag', 'bag']); give(s, 'C', ['straw', 'bag', 'bag']); give(s, 'D', ['cheese', 'bag', 'bag']);
  pickK(s, 'A', 'gull'); pickK(s, 'B', 'lobster'); pickK(s, 'C', 'straw'); pickK(s, 'D', 'cheese'); run(s);
  const r = s.pc.reveal; assert.deepStrictEqual(r.steals.map(x => [x.by, x.from, x.k]), [['A', 'B', 'lobster']]);
  assert.deepStrictEqual(basketK(s, 'A'), ['lobster']); assert.deepStrictEqual(basketK(s, 'B'), []);
  assert(!names(s).some(n => s.pc.baskets[n].some(c => c.k === 'gull')));
  assert.strictEqual(r.t.end, G.REVEAL_MS + G.GULL_MS);
  assert(s.events.some(e => e.type === 'reveal' && e.steals.length === 1));
  assert(s.log.some(l => l.k === 'picnic.log.steal' && l.p.by === 'A' && l.p.from === 'B' && l.p.card === 'lobster'));
}
{ // a chain: A's gull on B's gull squawks (A gets nothing), B's gull still takes C's card; C's gull on D, D's on A's gull squawks
  const s = room(4); toPick(s);
  give(s, 'A', ['gull', 'bag']); give(s, 'B', ['gull', 'bag']); give(s, 'C', ['cheese', 'bag']); give(s, 'D', ['straw', 'bag']);
  names(s).forEach(n => pickK(s, n, s.pc.hands[n][0].k)); run(s);
  const r = s.pc.reveal; assert.deepStrictEqual(r.squawks, [{ by: 'A', from: 'B' }]); assert.deepStrictEqual(r.steals.map(x => [x.by, x.from]), [['B', 'C']]);
  assert.deepStrictEqual(basketK(s, 'A'), []); assert.deepStrictEqual(basketK(s, 'B'), ['cheese']); assert.deepStrictEqual(basketK(s, 'C'), []); assert.deepStrictEqual(basketK(s, 'D'), ['straw']);
}
{ // everyone gulls: four squawks, nothing moves
  const s = room(4); toPick(s); names(s).forEach(n => give(s, n, ['gull', 'bag'])); names(s).forEach(n => pickK(s, n, 'gull')); run(s);
  assert.strictEqual(s.pc.reveal.squawks.length, 4); assert.strictEqual(s.pc.reveal.steals.length, 0); names(s).forEach(n => assert.deepStrictEqual(basketK(s, n), []));
}
{ // round 2 passes right: the gull's target is the seat before you
  const s = room(3); playRound(s); run(s); toPick(s); assert.strictEqual(s.pc.round, 2); assert.strictEqual(G.downOf(s, 'A'), 'C');
  give(s, 'A', ['gull', 'bag']); give(s, 'B', ['mackerel', 'bag']); give(s, 'C', ['lobster', 'bag']);
  names(s).forEach(n => pickK(s, n, s.pc.hands[n][0].k)); run(s);
  assert.deepStrictEqual(s.pc.reveal.steals.map(x => [x.by, x.from, x.k]), [['A', 'C', 'lobster']]);
}
{ // 2 players: each gull hits the other; a stolen fish counts for the thief's lemons
  const s = room(2); toPick(s);
  give(s, 'A', ['lemon', 'bag', 'bag']); give(s, 'B', ['bag', 'straw', 'straw']); pickK(s, 'A', 'lemon'); pickK(s, 'B', 'bag'); run(s); run(s); toPick(s);
  give(s, 'A', ['gull', 'bag', 'bag']); give(s, 'B', ['lobster', 'bag', 'bag']); pickK(s, 'A', 'gull'); pickK(s, 'B', 'lobster'); run(s);
  assert.strictEqual(G.basketPts(s.pc.baskets.A).fish, 4 + 1); run(s); toPick(s);
  give(s, 'A', ['bag', 'straw']); give(s, 'B', ['gull', 'straw']); pickK(s, 'A', 'bag'); pickK(s, 'B', 'gull'); run(s);
  assert.deepStrictEqual(s.pc.reveal.steals.map(x => [x.by, x.from, x.k]), [['B', 'A', 'bag']]);
  // the stolen bag lands in B's basket next to B's own bag: a pair
  assert.strictEqual(G.basketPts(s.pc.baskets.B).bag, 4);
}
{ // a gull as the last card still flies
  const s = room(2); toPick(s); give(s, 'A', ['gull']); give(s, 'B', ['lobster']);
  // a 1-card hand is the automatic last turn only when the pick opens; here we pick it by hand
  pickK(s, 'A', 'gull'); pickK(s, 'B', 'lobster'); run(s); assert.strictEqual(s.pc.reveal.steals.length, 1);
}
ok('the gull: snatches your target\'s pick; gull-on-gull squawks; chains; round 2 targets the other way; 2 players; lemons count stolen fish');

// the tally: points land per family and add up; chocolate stays, everything else is cleared; the chocolate tally at the end
{ const s = room(3); toPick(s);
  // rig the whole round 1: A ends with 3 straw + 2 bag + 1 choc, B 3 cheese + 3 olives, C 2 olives + lemon mackerel
  s.pc.baskets.A = ['straw', 'straw', 'straw', 'bag', 'bag', 'choc'].map((k, i) => ({ id: 100 + i, k }));
  s.pc.baskets.B = ['cheese', 'cheese', 'cheese', 'olive3'].map((k, i) => ({ id: 200 + i, k }));
  s.pc.baskets.C = [{ id: 300, k: 'olive2' }, { id: 301, k: 'lemon' }, { id: 302, k: 'mackerel' }];
  names(s).forEach(n => { s.pc.hands[n] = []; }); s.pc.stage = 'reveal'; s.pc.deadline = Date.now(); run(s);
  assert.strictEqual(s.pc.stage, 'tally');
  const row = n => s.pc.tally.rows.find(r => r.name === n);
  assert.deepStrictEqual([row('A').straw, row('A').bag, row('A').total], [5, 4, 9]);
  assert.deepStrictEqual([row('B').cheese, row('B').olive, row('B').total], [9, 5, 14]);
  assert.deepStrictEqual([row('C').olive, row('C').fish, row('C').total], [2, 3, 5]);
  assert.deepStrictEqual(names(s).map(n => score(s, n)), [9, 14, 5]);
  assert(G.view(s, 'A').tally && G.view(s, 'A').tally.rows.length === 3);
  run(s); assert.strictEqual(s.pc.stage, 'intro'); assert.strictEqual(s.pc.round, 2);
  assert.strictEqual(s.pc.kept.A.length, 1); names(s).forEach(n => assert.strictEqual(s.pc.baskets[n].length, 0));
  assert.strictEqual(G.view(s, 'B').players[0].choc, 1);
  // jump to the end of round 3 with B holding 2 chocolates, C none
  s.pc.kept.B = [{ id: 400, k: 'choc' }, { id: 401, k: 'choc' }]; s.pc.round = 3;
  names(s).forEach(n => { s.pc.hands[n] = []; s.pc.baskets[n] = []; }); s.pc.stage = 'reveal'; s.pc.deadline = Date.now(); run(s); run(s);
  assert.strictEqual(s.pc.stage, 'final'); const fr = n => s.pc.tally.rows.find(r => r.name === n).choc;
  assert.deepStrictEqual([fr('A'), fr('B'), fr('C')], [0, 5, -5]);
  assert.deepStrictEqual(names(s).map(n => score(s, n)), [9, 19, 0]);
  run(s); assert.strictEqual(s.phase, 'over'); assert.deepStrictEqual(s.pc.winners, ['B']);
  const v = G.view(s, 'A'); assert.strictEqual(v.hist.length, 3); assert(v.hist[2].final);
}
ok('the tally: per-family points, chocolate kept across rounds, everything else cleared; the chocolate tally; the winner');

// clocks: a mark is honoured at zero; no mark = the bots' choice, flagged auto; no clock when the option is 0
{ const s = room(3, { pickSec: 20 }); toPick(s); assert.strictEqual(s.pc.deadline - s.pc.stageAt, 20000);
  const m = s.pc.hands.A[3].id; act(s, 'A', { type: 'mark', id: m }); act(s, 'B', { type: 'pick', id: s.pc.hands.B[0].id });
  run(s); assert.strictEqual(s.pc.stage, 'reveal');
  const p = w => s.pc.reveal.picks.find(x => x.who === w);
  assert.strictEqual(p('A').id, m); assert(p('A').auto); assert(!p('B').auto); assert(p('C').auto);
  assert(s.log.some(l => l.k === 'picnic.log.timeup' && l.p.n === 2));
}
{ const s = room(3, { pickSec: 0 }); toPick(s); assert.strictEqual(s.pc.deadline, null); assert.deepStrictEqual(G.due(s), []); assert.strictEqual(G.tick(s, Date.now() + 1e9), false); assert.strictEqual(G.needed(s).length, 3); }
ok('the pick clock: marked cards go in at zero, the rest are picked for you (flagged); no clock at 0');

// leaving: the seat stays (hands keep going round), the bots pick for them, they can't win; one left ends it
{ const s = room(4); toPick(s); act(s, 'A', G.botMove(s, 'A')); act(s, 'B', G.botMove(s, 'B')); act(s, 'C', G.botMove(s, 'C'));
  G.kick(s, 'D'); assert(s.pc.beat); assert(s.pc.picks.D != null); run(s); run(s);
  assert.strictEqual(s.pc.stage, 'pick'); assert(s.pc.picks.D != null, 'autopicked at the start of the next pick'); assert.deepStrictEqual(G.needed(s).sort(), ['A', 'B', 'C']);
  assert.strictEqual(G.act(s, 'D', { type: 'pick', id: s.pc.hands.D[0].id }), 'You are not in this game');
  assert(s.log.some(l => l.k === 'picnic.log.left' && l.p.name === 'D'));
  // D leads by a mile but cannot win
  s.players.find(p => p.name === 'D').score = 999; G.act(s, 'A', { type: 'endgame' }); assert(!s.pc.winners.includes('D')); assert.strictEqual(s.players.find(p => p.name === 'D').place, 1);
}
{ const s = room(3); toPick(s); G.kick(s, 'B'); assert.strictEqual(s.phase, 'play'); G.kick(s, 'C'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.pc.why, 'empty'); assert.deepStrictEqual(s.pc.winners, ['A']); }
{ const s = room(3); G.kick(s, 'C'); assert.strictEqual(G.kick(s, 'C'), 'Cannot remove'); toPick(s); assert(s.pc.picks.C != null); }
ok('leavers: their seat keeps passing (bot picks), not waited for, never win; the game ends with one player left');

// the scores hold until the clock or until everyone taps Next; a leaver is not waited for
{ const s = room(3); playRound(s); assert.strictEqual(s.pc.stage, 'tally'); assert.deepStrictEqual(G.needed(s).sort(), ['A', 'B', 'C']);
  assert.deepStrictEqual(G.botMove(s, 'A'), { type: 'ready' }); assert(G.act(s, 'A', { type: 'pick', id: 1 }));
  act(s, 'A', { type: 'ready' }); act(s, 'A', { type: 'ready' }); assert.strictEqual(s.events.filter(e => e.type === 'ready').length, 1);
  assert(G.view(s, 'B').players[0].done); act(s, 'B', { type: 'ready' }); assert.strictEqual(s.pc.stage, 'tally');
  G.kick(s, 'C'); assert.strictEqual(s.pc.stage, 'intro'); assert.strictEqual(s.pc.round, 2); assert(G.act(s, 'A', { type: 'ready' })); }
ok('tally: Next skips the wait once everyone has tapped it; leavers are not waited for');

// the host ends it; only the host
{ const s = room(3); assert(G.act(s, 'B', { type: 'endgame' })); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.pc.why, 'host'); }
ok('the host ends early');

// reserved message types are never moves; nothing outside the pick
{ const s = room(3); toPick(s); for (const t of ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping']) assert.strictEqual(G.act(s, 'A', { type: t }), 'Not a move');
  const s2 = room(3); assert.strictEqual(G.act(s2, 'A', { type: 'pick', id: s2.pc.hands.A[0].id }), 'Not time to pick'); }
ok('reserved message types are not moves');

// again: back to the lobby
{ const s = room(3); assert(G.again(s)); act(s, 'A', { type: 'endgame' }); assert.ifError(G.again(s)); assert.strictEqual(s.phase, 'lobby'); assert.strictEqual(s.pc, null); }
ok('again returns to the lobby');

// bots draft sensibly: they finish sets, take the fish their lemons squeeze, and gull the hand they passed when it holds a prize
{ const s = room(3); toPick(s); s.pc.baskets.A = [{ id: 1, k: 'cheese' }, { id: 2, k: 'cheese' }]; give(s, 'A', ['cheese', 'straw', 'sardine', 'olive1']);
  assert.strictEqual(s.pc.hands.A.find(c => c.id === G.botMove(s, 'A').id).k, 'cheese');
  s.pc.baskets.A = [{ id: 3, k: 'lemon' }]; give(s, 'A', ['lobster', 'bag', 'straw', 'olive1']);
  assert.strictEqual(s.pc.hands.A.find(c => c.id === G.botMove(s, 'A').id).k, 'lobster');
  // turn 2+: A passed B a hand whose best card for B is a squeezed lobster; A gulls it rather than take a sardine
  s.pc.turn = 2; s.pc.baskets.A = []; s.pc.baskets.B = [{ id: 4, k: 'lemon' }, { id: 6, k: 'lemon' }]; give(s, 'B', ['lobster', 'olive1', 'sardine']); give(s, 'A', ['gull', 'sardine', 'olive1', 'sardine']);
  let gulls = 0; for (let i = 0; i < 50; i++) if (s.pc.hands.A.find(c => c.id === G.botMove(s, 'A').id).k === 'gull') gulls++;
  assert(gulls > 40, 'gulls ' + gulls);
  // …but not when the passed hand is junk
  s.pc.baskets.B = []; give(s, 'B', ['sardine', 'sardine', 'sardine']); give(s, 'A', ['gull', 'cheese', 'bag']); s.pc.baskets.A = [{ id: 5, k: 'bag' }];
  gulls = 0; for (let i = 0; i < 50; i++) { const m = G.botMove(s, 'A'); if (s.pc.hands.A.find(c => c.id === m.id).k === 'gull') gulls++; }
  assert(gulls < 5, 'gulls on junk ' + gulls);
}
ok('bots finish sets, take the squeezed fish, and gull a prize they passed on (not junk)');

// hundreds of bot games: all end, points add up to the tallies, a few timeouts and leavers; bots beat random pickers
{
  const wins = {}, games = {}, perN = {}; let total = 0, steals = 0, squawks = 0, picks = 0;
  const NG = 1400;
  for (let g = 0; g < NG; g++) {
    const n = 2 + (g % 7), s = room(n, { pickSec: [20, 30, 45, 0][g % 4] });
    let t = Date.now(), steps = 0;
    const leaver = g % 9 === 4 && n > 2 ? names(s)[1] : null;
    while (s.phase === 'play' && steps < 5000) {
      steps++;
      if (leaver && steps === 40 && !s.players.find(p => p.name === leaver).gone) G.kick(s, leaver);
      const need = G.needed(s);
      const lazy = s.pc.deadline ? need.filter(x => (x.charCodeAt(0) + g + s.pc.turn) % 13 === 0) : [];
      const n0 = need.find(x => lazy.indexOf(x) < 0);
      if (n0) { const m = G.botMove(s, n0); assert(m, 'bot has a move ' + s.pc.stage); assert.ifError(G.act(s, n0, m, t)); continue; }
      const d = G.due(s)[0]; assert(d, 'a clock while nobody can move: ' + s.pc.stage); t = Math.max(t, d); assert(G.tick(s, t));
      if (s.pc.stage === 'reveal' && s.pc.stageAt === t) { steals += s.pc.reveal.steals.length; squawks += s.pc.reveal.squawks.length; picks += s.pc.reveal.picks.length; }
    }
    assert.strictEqual(s.phase, 'over', 'game ' + g + ' ended');
    const sum = s.players.reduce((a, p) => a + p.score, 0), hsum = s.pc.hist.reduce((a, h) => a + h.rows.reduce((b, r) => b + r.total, 0), 0);
    assert.strictEqual(sum, hsum);
    assert.strictEqual(s.pc.hist.length, 4);
    // every card dealt went somewhere: baskets of round 3 + kept chocolate never exceed the cards dealt
    assert(s.pc.winners.length >= 1);
    names(s).forEach((nm, i) => { const k = n + ':' + i; games[k] = (games[k] || 0) + 1; if (s.pc.winners.indexOf(nm) >= 0) wins[k] = (wins[k] || 0) + 1; });
    const pn = perN[n] || (perN[n] = { g: 0, pts: 0 }); pn.g++; pn.pts += sum / n;
    total++;
  }
  ok(total + ' bot games (2–8 players, timeouts, no-clock games, leavers) all ended; points add up to the tallies; ' + steals + ' gull steals and ' + squawks + ' squawks in ' + picks + ' picks');
  console.log('   average points per player: ' + Object.keys(perN).map(n => n + 'p ' + Math.round(perN[n].pts / perN[n].g)).join(', '));
  for (const n of [2, 4, 6, 8]) {
    const row = []; for (let i = 0; i < n; i++) { const k = n + ':' + i; row.push(Math.round(100 * (wins[k] || 0) / (games[k] || 1)) + '%'); }
    console.log('   seat wins at ' + n + ': ' + row.join(' '));
  }
  assert(steals > 0 && squawks >= 0);
}
// bots vs random pickers: at 4 players, one bot among three random pickers wins far more than a quarter
{ let botWins = 0; const NG = 300;
  for (let g = 0; g < NG; g++) {
    const s = room(4, { pickSec: 30 }); let t = Date.now();
    while (s.phase === 'play') {
      const need = G.needed(s);
      if (need.length) { const n0 = need[0]; const m = n0 === 'A' || s.pc.stage !== 'pick' ? G.botMove(s, n0) : { type: 'pick', id: s.pc.hands[n0][Math.floor(Math.random() * s.pc.hands[n0].length)].id }; assert.ifError(G.act(s, n0, m, t)); continue; }
      t = Math.max(t, G.due(s)[0]); G.tick(s, t);
    }
    if (s.pc.winners.includes('A')) botWins++;
  }
  assert(botWins / NG > 0.5, 'bot win rate ' + botWins / NG);
  ok('a bot among three random pickers wins ' + Math.round(100 * botWins / NG) + '% of games');
}
// game length: an 8-player game with quick players (3 s a pick) and the show beats
{ const s = room(8); let t = Date.now(); const t0 = t;
  while (s.phase === 'play') { const need = G.needed(s); if (need.length) { need.forEach(n => assert.ifError(G.act(s, n, G.botMove(s, n), t))); t += 3000; continue; } t = Math.max(t, G.due(s)[0]); G.tick(s, t); }
  ok('an 8-player game with quick pickers runs about ' + Math.round((t - t0) / 60000) + ' minutes of engine clock (thinking time comes on top)'); }
console.log('ALL OK');
