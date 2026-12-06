// node test/kits/hidden-kit-sim.js — the hidden-roles kit's helpers on their own (Mutiny's sim covers the ones it uses; this covers the rest)
const E = require('../../games/brew/engine.js');
const H = require('../../games/kits/hidden/hidden.js')(E);
const K = require('./hidden-sim.js');
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NS = ['A', 'B', 'C', 'D', 'F', 'H', 'I'];

// deal: exact counts, the fill, keys in seat order, and no bias by seat
K.seeded(7, () => {
  const seat = {}; NS.forEach(n => { seat[n] = 0; });
  for (let i = 0; i < 7000; i++) {
    const r = H.deal(NS, { wolf: 2, dog: 1 }, 'sheep');
    assert.deepStrictEqual(Object.keys(r), NS); assert.strictEqual(NS.filter(n => r[n] === 'wolf').length, 2); assert.strictEqual(NS.filter(n => r[n] === 'dog').length, 1);
    NS.forEach(n => { if (r[n] === 'wolf') seat[n]++; });
  }
  NS.forEach(n => assert(Math.abs(seat[n] / 7000 - 2 / 7) < 0.03, 'wolf rate of ' + n + ': ' + seat[n] / 7000));
  const l = H.dealList(NS, ['a', 'b', 'c', 'd', 'e', 'f', 'g']); assert.deepStrictEqual(Object.values(l).sort(), ['a', 'b', 'c', 'd', 'e', 'f', 'g']);
});
ok('deal / dealList: exact counts, the fill, seat order, no bias by seat');

// a late deal by tickets: heavier tickets are drawn more often; no repeats
K.seeded(9, () => {
  const hit = { A: 0, B: 0, C: 0 };
  for (let i = 0; i < 6000; i++) { const d = H.drawWeighted(['A', 'B', 'C'], n => ({ A: 1, B: 2, C: 5 })[n], 1); hit[d[0]]++; }
  assert(hit.C > hit.B && hit.B > hit.A); assert(Math.abs(hit.C / 6000 - 5 / 8) < 0.03);
  const two = H.drawWeighted(NS, () => 1, 3); assert.strictEqual(new Set(two).size, 3);
});
ok('drawWeighted: tickets weigh the draw, no repeats');

// votes
assert.deepStrictEqual(H.yesNo({ A: true, B: true, C: false, D: false }, ['A', 'B', 'C', 'D']).ok, false);
assert.deepStrictEqual(H.yesNo({ A: true, B: true, C: false, D: false }, ['A', 'B', 'C', 'D'], { tie: 'yes' }).ok, true);
assert.deepStrictEqual(H.yesNo({ A: true, B: true, C: false }, ['A', 'B', 'C']).ayes, ['A', 'B']);
const p1 = H.plurality({ A: 'C', B: 'C', D: 'F' }, ['A', 'B', 'D']); assert.strictEqual(p1.top, 'C'); assert.deepStrictEqual(p1.by.C, ['A', 'B']);
const p2 = H.plurality({ A: 'C', B: 'F' }, ['A', 'B']); assert.strictEqual(p2.top, null); assert(p2.tie);
const p3 = H.plurality({ A: 'C', B: 'F' }, ['A', 'B'], { extra: { F: 1 } }); assert.strictEqual(p3.top, 'F'); assert.strictEqual(p3.counts.F, 1); assert.strictEqual(p3.total.F, 2);
const p4 = H.plurality({ A: 'C' }, ['A', 'B'], { min: 2 }); assert.strictEqual(p4.top, null);
K.seeded(3, () => { const seen = {}; for (let i = 0; i < 200; i++) seen[H.plurality({ A: 'C', B: 'F' }, ['A', 'B'], { tie: 'random' }).top] = 1; assert(seen.C && seen.F); });
{ const g = { votes: { A: true } }; assert.strictEqual(H.collect(g, 'votes', 'A', false), 'Already'); assert.strictEqual(H.collect(g, 'votes', 'B', false), null); assert.deepStrictEqual(H.missing(NS.slice(0, 3), g, 'votes'), ['C']);
  assert.strictEqual(H.fill(g, 'votes', NS.slice(0, 3), true), 1); assert.strictEqual(g.votes.C, true); assert.strictEqual(g.votes.B, false); }
ok('yesNo (strict, tie), plurality (counts, by, bonus kept apart, min, ties), collect / missing / fill');

// the hat, the flip, the end
{ const s = { players: NS.map(n => ({ name: n })) }; s.players[1].gone = true;
  assert.strictEqual(H.rotate(s, 'A'), 'C'); assert.strictEqual(H.rotate(s, 'I'), 'A'); assert.strictEqual(H.rotate(s, 'A', p => p.name !== 'C' && !p.gone), 'D'); }
K.seeded(5, () => { let late = 0; for (let i = 0; i < 1000; i++) { const o = H.flipOrder(['h', 'h', 'h', 'c'], c => c === 'c', { trailing: 0.3 }); assert.strictEqual(o.filter(x => x === 'c').length, 1); assert.notStrictEqual(o[0], 'c'); if (o[3] === 'h') late++; }
  assert(late > 240 && late < 360, 'late ' + late); assert.deepStrictEqual(H.flipOrder(['c', 'h'], c => c === 'c'), ['h', 'c']); });
assert.deepStrictEqual(H.revealOrder(NS.map(n => ({ name: n })), p => (p.name === 'B' ? 'mut' : p.name === 'D' ? 'emp' : 'crew'), { last: ['mut'], first: ['emp'] }).map(p => p.name), ['D', 'A', 'C', 'F', 'H', 'I', 'B']);
{ const st = { A: { sharp: 3, blind: 1 }, B: { sharp: 3, blind: 2 }, C: { blind: 2 } };
  assert.deepStrictEqual(H.highlights(st, [{ key: 'sharp', stat: 'sharp', min: 2 }, { key: 'blind', stat: 'blind', min: 2 }], 3), [{ key: 'sharp', name: 'A', n: 3 }, { key: 'blind', name: 'B', n: 2 }]);
  assert.strictEqual(H.highlights(st, [{ key: 'sharp', stat: 'sharp', min: 2 }, { key: 'blind', stat: 'blind', min: 2 }], 1).length, 1); }
assert.deepStrictEqual(H.mates({ A: 'mut', B: 'mut', C: 'crew' }, 'A', { mut: ['mut'] }), ['A', 'B']); assert.deepStrictEqual(H.mates({ A: 'mut', C: 'crew' }, 'C', { mut: ['mut'] }), []);
assert.deepStrictEqual(H.countsPublic({ A: 'wolf', B: 'wolf', C: 'dog' }, r => r, ['A']), { all: { wolf: 2, dog: 1 }, left: { wolf: 1, dog: 1 } });
ok('rotate skips leavers and the fallen, flipOrder (bad last, one late good now and then), revealOrder, highlights, mates, countsPublic');

// stages, beats, secret stages (speed is no tell), interrupts (the turn clock pauses)
{ const g = {}; H.stage(g, 'pick', 1000, 5000); assert.strictEqual(g.deadline, 6000); H.stage(g, 'x', 1000, 0); assert.strictEqual(g.deadline, null);
  H.beat(g, 2000, 'votes'); assert.strictEqual(g.deadline, 2900); assert.strictEqual(H.tickBeat(g, 2899), null); assert.strictEqual(H.tickBeat(g, 2900), 'votes'); assert.strictEqual(g.beat, null);
  const s = { phase: 'play' }; assert.deepStrictEqual(H.due(s, { deadline: 5 }), [5]); assert.deepStrictEqual(H.due(s, null), []); }
{ const g = {}; H.secret(g, 0, { stage: 'night', ms: 30000, minMs: 8000, graceMs: 3000 });
  assert.strictEqual(H.secretDone(g, 1000, false, false), false);
  assert.strictEqual(H.secretDone(g, 2000, true, false), false, 'the living are in, but not before minMs'); assert.strictEqual(g.deadline, 8000);
  assert.strictEqual(H.secretDone(g, 8000, true, false), true, 'minMs passed and the grace (2000 + 3000) too'); }
{ const g = {}; H.secret(g, 0, { stage: 'night', ms: 30000, minMs: 2000, graceMs: 3000 });
  assert.strictEqual(H.secretDone(g, 1000, true, false), false); assert.strictEqual(g.deadline, 4000); assert.strictEqual(H.secretDone(g, 4000, true, false), true);
  const h = {}; H.secret(h, 0, { stage: 'night', ms: 30000, minMs: 2000, graceMs: 3000 }); assert.strictEqual(H.secretDone(h, 5000, true, true), true); }
{ const g = { deadline: 10000, stageAt: 0 }; H.interrupt(g, 4000, 'vote', { who: 'A' }); assert.strictEqual(g.hold.left, 6000); g.deadline = null; H.resume(g, 9000); assert.strictEqual(g.deadline, 15000); assert.strictEqual(g.hold, null); }
ok('stage, beat / tickBeat, due, secret stages (never before minMs, the dead get graceMs), interrupt / resume');
console.log('ALL OK');
