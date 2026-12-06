// node test/spin-sim.js — Spin Cycle engine: the deck, the deal, matching, drawing (and the drawn card), Out of Order, the Spin
// (everyone passes one card along the new direction), Heap and Overflow with Pile on (on and off), going out (a last Heap
// still lands), scoring, hands and the end, every clock, leavers, the host, privacy in view(), the string keys, and thousands
// of bot games at every table size that all end, with hand length, game length and seat fairness.
const E = require('../games/brew/engine.js');
const G = require('../games/spin/engine.js')(E);
const assert = require('assert');
const fs = require('fs'), path = require('path');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'spin'; s.scOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const T0 = Date.now();
const act = (s, n, m, t) => G.act(s, n, m, t || Date.now());
const okAct = (s, n, m, t) => assert.ifError(act(s, n, m, t));
const P = (s, n) => s.players.find(p => p.name === n);
const cur = s => s.sc.turn >= 0 ? s.players[s.sc.turn].name : null;
const total = s => s.sc.deck.length + s.sc.pile.length + s.players.reduce((a, p) => a + p.hand.length, 0);
const run = s => assert(G.tick(s, s.sc.deadline), 'tick at ' + s.sc.stage);
const L = G.loadOf, K = G.kindOf;
// put the table in a known spot: a top card, and hands for some players
function rig(s, topCard, hands) {
  const g = s.sc, all = G.newDeck();
  const used = new Set([topCard].concat(...Object.values(hands)));
  s.players.forEach(p => { if (!hands[p.name]) { p.hand = all.filter(c => !used.has(c)).slice(0, 6); p.hand.forEach(c => used.add(c)); } else p.hand = hands[p.name].slice(); });
  g.pile = [topCard]; g.color = L(topCard) || g.color || 'o'; g.deck = all.filter(c => !used.has(c)); g.pending = 0; g.pendBy = []; g.drew = null; g.dir = 1;
}
const setTurn = (s, n) => { s.sc.turn = s.players.findIndex(p => p.name === n); s.sc.stage = 'turn'; s.sc.drew = null; };

// ---------- the deck ----------
{
  const d = G.newDeck();
  assert.strictEqual(d.length, 85); assert.strictEqual(new Set(d).size, 85);
  const cnt = k => d.filter(c => K(c) === k).length;
  G.KINDS.forEach(k => assert.strictEqual(cnt(k), 10));
  assert.strictEqual(cnt('out'), 10); assert.strictEqual(cnt('spin'), 5); assert.strictEqual(cnt('heap'), 5); assert.strictEqual(cnt('bleach'), 3); assert.strictEqual(cnt('over'), 2);
  G.LOADS.forEach(l => assert.strictEqual(d.filter(c => L(c) === l).length, 16));
  assert(d.filter(c => G.isWild(c)).every(c => L(c) === null));
  ok('deck: 85 cards = 5 loads × (6 garments × 2 + 2 Out of Order + Spin + Heap) + 3 Bleach + 2 Overflow');
}

// ---------- seats and the deal ----------
{
  for (const n of [1, 9]) { const s = E.newRoom(); s.gameId = 'spin'; NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm)); if (Object.keys(s.claims).length === n) assert(G.start(s), 'refuses ' + n); }
  for (let n = 2; n <= 8; n++) for (let r = 0; r < 20; r++) {
    const s = room(n);
    assert.strictEqual(s.sc.stage, 'turn'); s.players.forEach(p => assert.strictEqual(p.hand.length, 6));
    assert(G.isGarment(s.sc.pile[0]), 'the first card is a plain garment'); assert.strictEqual(s.sc.color, L(s.sc.pile[0]));
    assert.strictEqual(total(s), 85); assert.strictEqual(s.sc.turn, (s.sc.dealer + 1) % n);
  }
  ok('2–8 players (1 and 9 refused); six cards each, the first card a plain garment, the player after the dealer starts');
}

// ---------- matching ----------
{
  const s = room(3); rig(s, 'o-sock-1', { A: ['o-tee-1', 't-sock-1', 'v-jeans-1', 'x-bleach-1', 'k-out-1', 'o-spin-1'] }); setTurn(s, 'A');
  const v = G.view(s, 'A');
  assert.deepStrictEqual(v.playable.slice().sort(), ['o-spin-1', 'o-tee-1', 't-sock-1', 'x-bleach-1'].sort());
  assert(act(s, 'A', { type: 'play', card: 'v-jeans-1' }), 'no match refused');
  assert(act(s, 'B', { type: 'play', card: P(s, 'B').hand[0] }), 'not your turn');
  assert(act(s, 'A', { type: 'play', card: 'o-dress-2' }), 'not in hand');
  assert(act(s, 'A', { type: 'play', card: 'x-bleach-1' }), 'a wild needs a load');
  assert(act(s, 'A', { type: 'play', card: 'x-bleach-1', color: 'z' }), 'a real load');
  okAct(s, 'A', { type: 'play', card: 't-sock-1' });
  assert.strictEqual(s.sc.color, 't'); assert.strictEqual(cur(s), 'B');
  // an action matches its own kind
  rig(s, 'o-out-1', { B: ['t-out-2', 'v-tee-1'] }); setTurn(s, 'B');
  assert.deepStrictEqual(G.view(s, 'B').playable, ['t-out-2']);
  // a wild sets the load
  rig(s, 'o-sock-1', { B: ['x-bleach-2', 'v-tee-1', 'v-tee-2'] }); setTurn(s, 'B');
  okAct(s, 'B', { type: 'play', card: 'x-bleach-2', color: 'v' }); assert.strictEqual(s.sc.color, 'v'); assert.strictEqual(cur(s), 'C');
  assert(G.canPlay(s, 'v-dress-1') && !G.canPlay(s, 'o-sock-2') && G.canPlay(s, 'k-bleach-9'.replace('k', 'x')));
  ok('matching: same load, same garment (or same action), or a wild; a wild must name one of the five loads');
}

// ---------- drawing ----------
{
  const s = room(3);
  rig(s, 'o-sock-1', { A: ['v-tee-1', 'v-tee-2'] }); setTurn(s, 'A');
  s.sc.deck.push('t-jeans-1');                          // no fit: the go ends
  okAct(s, 'A', { type: 'draw' }); assert.strictEqual(cur(s), 'B'); assert.strictEqual(P(s, 'A').hand.length, 3);
  rig(s, 'o-sock-1', { A: ['v-tee-1', 'v-tee-2'] }); setTurn(s, 'A');
  s.sc.deck.push('o-jeans-1');                          // it fits: play it or keep it
  okAct(s, 'A', { type: 'draw' }); assert.strictEqual(cur(s), 'A'); assert.strictEqual(s.sc.drew, 'o-jeans-1');
  assert.deepStrictEqual(G.view(s, 'A').playable, ['o-jeans-1']);
  assert(act(s, 'A', { type: 'draw' }), 'one draw a go');
  assert(act(s, 'A', { type: 'play', card: 'v-tee-1' }), 'only the drawn card');
  okAct(s, 'A', { type: 'keep' }); assert.strictEqual(cur(s), 'B');
  assert(act(s, 'B', { type: 'keep' }), 'keep needs a draw');
  rig(s, 'o-sock-1', { A: ['v-tee-1'] }); setTurn(s, 'A'); s.sc.deck.push('o-jeans-2');
  okAct(s, 'A', { type: 'draw' }); okAct(s, 'A', { type: 'play', card: 'o-jeans-2' }); assert.strictEqual(cur(s), 'B');
  // an empty deck reshuffles the pile under the top card
  rig(s, 'o-sock-1', { A: ['v-tee-1'] }); setTurn(s, 'A'); s.sc.pile = ['t-tee-1', 'k-dress-1', 'o-sock-1']; s.sc.deck = [];
  okAct(s, 'A', { type: 'draw' }); assert.deepStrictEqual(s.sc.pile, ['o-sock-1']);
  ok('drawing: one card; if it fits you may put it down (only that one) or Keep; an empty deck reshuffles the pile');
}

// ---------- Out of Order ----------
{
  const s = room(4); rig(s, 'o-sock-1', { A: ['o-out-1', 'v-tee-1'] }); setTurn(s, 'A');
  okAct(s, 'A', { type: 'play', card: 'o-out-1' }); assert.strictEqual(cur(s), 'C');
  const s2 = room(2); rig(s2, 'o-sock-1', { A: ['o-out-1', 'v-tee-1'] }); setTurn(s2, 'A');
  okAct(s2, 'A', { type: 'play', card: 'o-out-1' }); assert.strictEqual(cur(s2), 'A');
  ok('Out of Order: the next player misses a go (at 2 players you go again)');
}

// ---------- the Spin ----------
{
  const s = room(4);
  rig(s, 'o-sock-1', { A: ['o-spin-1', 'v-tee-1', 'v-tee-2'], B: ['t-tee-1', 'k-dress-1'], C: ['w-sock-1', 'w-sock-2', 'w-tee-1'], D: ['x-over-1', 'v-jeans-1'] }); setTurn(s, 'A');
  okAct(s, 'A', { type: 'play', card: 'o-spin-1' });
  assert.strictEqual(s.sc.dir, -1); assert.strictEqual(s.sc.stage, 'spin');
  assert.deepStrictEqual(G.needed(s).sort(), ['A', 'B', 'C', 'D']);
  // nobody sees another player's pick
  okAct(s, 'B', { type: 'pass', card: 'k-dress-1' });
  assert.strictEqual(G.view(s, 'A').myPass, null); assert.strictEqual(G.view(s, 'B').myPass, 'k-dress-1');
  assert(!JSON.stringify(G.view(s, 'C')).includes('k-dress-1'), 'a pass stays private');
  assert(G.view(s, 'C').players.find(p => p.name === 'B').passed);
  assert(act(s, 'B', { type: 'pass', card: 't-tee-1' }), 'one pass');
  assert(act(s, 'C', { type: 'pass', card: 'v-tee-1' }), 'only your own card');
  assert(act(s, 'A', { type: 'play', card: 'v-tee-1' }), 'no play in a Spin');
  okAct(s, 'A', { type: 'pass', card: 'v-tee-2' }); okAct(s, 'C', { type: 'pass', card: 'w-tee-1' }); okAct(s, 'D', { type: 'pass', card: 'x-over-1' });
  assert(s.sc.beat, 'the last pick shows first'); assert.deepStrictEqual(G.needed(s), []);
  run(s); assert.strictEqual(s.sc.stage, 'tumble');
  // the direction is now -1: A passes to D, B to A, C to B, D to C
  assert(P(s, 'D').hand.includes('v-tee-2') && P(s, 'A').hand.includes('k-dress-1') && P(s, 'B').hand.includes('w-tee-1') && P(s, 'C').hand.includes('x-over-1'));
  assert.deepStrictEqual(s.players.map(p => p.hand.length), [2, 2, 3, 2]);
  assert.deepStrictEqual(G.view(s, 'A').swap, { gave: 'v-tee-2', to: 'D', got: 'k-dress-1', from: 'B' });
  assert(!JSON.stringify(G.view(s, 'A')).includes('x-over-1'), 'the tumble stays private');
  run(s); assert.strictEqual(s.sc.stage, 'turn'); assert.strictEqual(cur(s), 'D');
  assert.strictEqual(total(s), 85);
  // the clock passes for you: the least useful card
  rig(s, 'o-sock-1', { A: ['o-spin-1', 'v-tee-1', 'x-bleach-1'], B: ['t-tee-1', 't-dress-1', 'k-sock-1'] }); setTurn(s, 'A'); s.sc.dir = 1;
  okAct(s, 'A', { type: 'play', card: 'o-spin-1' });
  assert.strictEqual(G.view(s, 'A').suggest, 'v-tee-1');   // never the Bleach
  assert.strictEqual(G.view(s, 'B').suggest, 'k-sock-1');  // the orphan, not the teal pair
  run(s); assert.strictEqual(s.sc.stage, 'tumble'); assert(s.events.some(e => e.type === 'passed' && e.auto));
  run(s); assert.strictEqual(cur(s), 'D');
  // two players: the other plays next, and the two of you swap a card
  const s2 = room(2); rig(s2, 'o-sock-1', { A: ['o-spin-1', 'v-tee-1', 'v-tee-2'], B: ['t-tee-1', 'k-dress-1'] }); setTurn(s2, 'A');
  okAct(s2, 'A', { type: 'play', card: 'o-spin-1' }); okAct(s2, 'A', { type: 'pass', card: 'v-tee-1' }); okAct(s2, 'B', { type: 'pass', card: 't-tee-1' }); run(s2); run(s2);
  assert(P(s2, 'A').hand.includes('t-tee-1') && P(s2, 'B').hand.includes('v-tee-1')); assert.strictEqual(cur(s2), 'B');
  // a Spin as the last card ends the hand: no tumble
  const s3 = room(3); rig(s3, 'o-sock-1', { A: ['o-spin-1'] }); setTurn(s3, 'A'); okAct(s3, 'A', { type: 'play', card: 'o-spin-1' }); assert.strictEqual(s3.sc.stage, 'out');
  ok('the Spin: the direction turns, everyone picks one card (private, shown as a tick), the last pick shows, all cards tumble one seat along the new direction at once; the clock passes the least useful card (never a wild); 2 players swap; a last-card Spin just wins');
}

// ---------- Heap and Overflow ----------
{
  const s = room(4); rig(s, 'o-sock-1', { A: ['o-heap-1', 'v-tee-1'], B: ['t-heap-1', 'k-dress-1'], C: ['x-over-1', 'w-tee-1'], D: ['v-tee-2'] }); setTurn(s, 'A');
  okAct(s, 'A', { type: 'play', card: 'o-heap-1' }); assert.strictEqual(s.sc.pending, 3); assert.strictEqual(cur(s), 'B');
  assert.deepStrictEqual(G.view(s, 'B').playable, ['t-heap-1']);
  assert(act(s, 'B', { type: 'play', card: 'k-dress-1' }), 'only a pile-on');
  okAct(s, 'B', { type: 'play', card: 't-heap-1' }); assert.strictEqual(s.sc.pending, 6); assert.strictEqual(cur(s), 'C');
  okAct(s, 'C', { type: 'play', card: 'x-over-1', color: 'k' }); assert.strictEqual(s.sc.pending, 11); assert.strictEqual(cur(s), 'D'); assert.strictEqual(s.sc.color, 'k');
  okAct(s, 'D', { type: 'draw' }); assert.strictEqual(P(s, 'D').hand.length, 12); assert.strictEqual(s.sc.pending, 0); assert.strictEqual(cur(s), 'A');
  const tk = s.events.filter(e => e.type === 'take').pop(); assert.strictEqual(tk.n, 11); assert.strictEqual(tk.stack, 3);
  assert.strictEqual(s.sc.stats.D.pileMax, 11); assert.strictEqual(s.sc.stats.A.stackMax, 3);
  // Pile on off: the next player takes it at once and misses the go
  const s2 = room(3, { pileOn: 0 }); rig(s2, 'o-sock-1', { A: ['o-heap-1', 'v-tee-1'], B: ['t-heap-1'] }); setTurn(s2, 'A');
  okAct(s2, 'A', { type: 'play', card: 'o-heap-1' }); assert.strictEqual(P(s2, 'B').hand.length, 4); assert.strictEqual(cur(s2), 'C'); assert.strictEqual(s2.sc.pending, 0);
  // going out on a Heap: it still lands
  const s3 = room(3); rig(s3, 'o-sock-1', { A: ['o-heap-1'], B: ['v-tee-1', 'v-tee-2'], C: ['k-tee-1'] }); setTurn(s3, 'A');
  okAct(s3, 'A', { type: 'play', card: 'o-heap-1' });
  assert.strictEqual(s3.sc.stage, 'out'); assert.strictEqual(P(s3, 'B').hand.length, 5); assert.strictEqual(P(s3, 'A').score, 6);
  ok('Heap +3 and Overflow +5: Pile on passes a growing pile (11 after Heap, Heap, Overflow), take it and your go ends; with it off the next player takes it at once and misses the go; a Heap played to go out still lands');
}

// ---------- going out, scoring, hands, the end ----------
{
  const s = room(3, { hands: 3 });
  rig(s, 'o-sock-1', { A: ['o-tee-1'], B: ['v-tee-1', 'v-tee-2', 'k-sock-1'], C: ['t-tee-1', 'x-bleach-1'] }); setTurn(s, 'A');
  okAct(s, 'A', { type: 'play', card: 'o-tee-1' });
  assert.strictEqual(s.sc.stage, 'out'); assert.strictEqual(P(s, 'A').score, 5); assert.strictEqual(s.sc.result.gain, 5);
  assert.deepStrictEqual(G.view(s, 'C').result.rows.find(r => r.name === 'B').left.length, 3, 'baskets turn over on the board');
  assert.deepStrictEqual(G.needed(s), []);
  run(s); assert.strictEqual(s.sc.stage, 'board');
  okAct(s, 'A', { type: 'ready' }); okAct(s, 'B', { type: 'ready' }); assert.strictEqual(s.sc.stage, 'board');
  const dealer = s.sc.dealer;
  okAct(s, 'C', { type: 'ready' }); assert.strictEqual(s.sc.stage, 'turn'); assert.strictEqual(s.sc.handNo, 2); assert.strictEqual(s.sc.dealer, (dealer + 1) % 3);
  // hand 2 by the clock; hand 3 ends the game
  rig(s, 'o-sock-1', { B: ['o-tee-1'], A: ['v-tee-1'], C: ['t-tee-1', 'x-bleach-1'] }); setTurn(s, 'B'); okAct(s, 'B', { type: 'play', card: 'o-tee-1' }); run(s); run(s);
  assert.strictEqual(s.sc.handNo, 3); assert.strictEqual(P(s, 'B').score, 3);
  rig(s, 'o-sock-1', { C: ['o-tee-1'], A: ['v-tee-1', 'v-tee-2'], B: ['t-tee-1'] }); setTurn(s, 'C'); okAct(s, 'C', { type: 'play', card: 'o-tee-1' }); run(s);
  assert.strictEqual(s.phase, 'over'); assert.deepStrictEqual(s.sc.winners, ['A']); assert.strictEqual(s.sc.hist.length, 3);
  assert.deepStrictEqual(s.players.map(p => p.place), [1, 2, 2]);
  // a tie shares the win
  const t = room(2, { hands: 1 }); rig(t, 'o-sock-1', { A: ['o-tee-1'], B: [] }); P(t, 'A').score = 0; P(t, 'B').score = 0; setTurn(t, 'A');
  okAct(t, 'A', { type: 'play', card: 'o-tee-1' }); run(t); assert.deepStrictEqual(t.sc.winners, []);
  ok('going out: a point for every card left in the other baskets; the baskets turn over on the board; Next hand when all are ready or by the clock; the dealer moves one seat; after the last hand most points wins, ties share');
}

// ---------- clocks ----------
{
  const s = room(3, { turnSec: 15 });
  rig(s, 'o-sock-1', { A: ['v-tee-1'] }); setTurn(s, 'A'); s.sc.deadline = Date.now(); s.sc.deck.push('t-jeans-1');
  run(s); assert.strictEqual(cur(s), 'B'); assert.strictEqual(P(s, 'A').hand.length, 2);
  rig(s, 'o-sock-1', { A: ['v-tee-1'] }); setTurn(s, 'A'); s.sc.deadline = Date.now(); s.sc.deck.push('o-jeans-1');
  run(s); assert.strictEqual(cur(s), 'B'); assert.strictEqual(P(s, 'A').hand.length, 2, 'at zero: draw, and keep even when it fits');
  rig(s, 'o-sock-1', { A: ['v-tee-1'] }); setTurn(s, 'A'); s.sc.deck.push('o-jeans-2'); okAct(s, 'A', { type: 'draw' });
  assert.strictEqual(G.view(s, 'A').msTotal, G.DREW_SEC * 1000); run(s); assert.strictEqual(cur(s), 'B');
  rig(s, 'o-sock-1', { A: ['o-heap-1', 'v-tee-1'], B: ['k-tee-1'] }); setTurn(s, 'A'); okAct(s, 'A', { type: 'play', card: 'o-heap-1' }); run(s);
  assert.strictEqual(P(s, 'B').hand.length, 4); assert.strictEqual(cur(s), 'C');
  const off = room(3, { turnSec: 0 }); assert.strictEqual(off.sc.deadline, null); assert.deepStrictEqual(G.due(off), []);
  rig(off, 'o-sock-1', { A: ['o-spin-1', 'v-tee-1'] }); setTurn(off, 'A'); okAct(off, 'A', { type: 'play', card: 'o-spin-1' }); assert.ok(off.sc.deadline > Date.now() + (G.PASS_OFF_SEC - 1) * 1000, 'Off: the Spin still has a clock');
  { const big = room(8, { hands: 3 }); assert.strictEqual(G.view(big, 'A').hands, G.CAP7, '6–8 players play at most 2 hands');
    const small = room(5, { hands: 3 }); assert.strictEqual(G.view(small, 'A').hands, 3); }
  ok('clocks: at zero the turn draws (and keeps), a drawn card is kept after ' + G.DREW_SEC + ' s, a pile is taken; Off: no clock in play, a ' + G.PASS_OFF_SEC + ' s clock in the Spin');
}

// ---------- leavers and the host ----------
{
  const s = room(4); rig(s, 'o-sock-1', {}); setTurn(s, 'B');
  const n0 = total(s); assert.ifError(G.kick(s, 'B')); assert.strictEqual(cur(s), 'C'); assert.strictEqual(total(s), n0); assert.strictEqual(P(s, 'B').hand.length, 0);
  // the turn skips the empty seat
  rig(s, 'o-sock-1', { A: ['o-tee-1', 'v-tee-1'] }); P(s, 'B').hand = []; setTurn(s, 'A'); okAct(s, 'A', { type: 'play', card: 'o-tee-1' }); assert.strictEqual(cur(s), 'C');
  assert(act(s, 'B', { type: 'draw' }), 'a leaver cannot move');
  // in a Spin, a leaver isn't waited for
  rig(s, 'o-sock-1', { A: ['o-spin-1', 'v-tee-1'] }); P(s, 'B').hand = []; setTurn(s, 'A'); okAct(s, 'A', { type: 'play', card: 'o-spin-1' });
  assert(G.needed(s).indexOf('B') < 0);
  ['A', 'C', 'D'].forEach(n => okAct(s, n, { type: 'pass', card: P(s, n).hand[0] })); assert(s.sc.beat);
  G.kick(s, 'C'); G.kick(s, 'D'); assert.strictEqual(s.phase, 'over');
  const h = room(3); assert(act(h, 'B', { type: 'endgame' })); okAct(h, h.host || 'A', { type: 'endgame' }); assert.strictEqual(h.phase, 'over');
  ok('leavers: their basket goes under the deck, the turn and the Spin skip them, under 2 players ends the game; only the host ends early');
}

// ---------- strings ----------
{
  const tables = {}; global.I18N = { add: (ns, t) => { tables[ns] = t; } };
  require('../games/spin/strings.js');
  const T = tables.spin, keys = Object.keys(T);
  const src = fs.readFileSync(path.join(__dirname, '../games/spin/engine.js'), 'utf8');
  const logKeys = Array.from(src.matchAll(/log\(s, '([\w.]+)'/g)).map(m => m[1]);
  logKeys.forEach(k => assert(T['log.' + k] != null, 'missing log.' + k));
  G.LOADS.forEach(l => assert(T['load.' + l], 'load.' + l)); G.KINDS.concat(G.ACTIONS, G.WILDS).forEach(k => assert(T['kind.' + k], 'kind.' + k));
  const flat = keys.map(k => T[k]).map(v => typeof v === 'object' ? Object.values(v).join(' ') : v).join(' ');
  assert(!/—/.test(flat), 'no em dashes');
  assert(!/[ĂăĐđÂâÊêÔôƠơƯưẠ-ỹ]/.test(flat), 'no Vietnamese');
  assert(!/\buno\b/i.test(flat), 'never the trade name');
  ok('strings: ' + keys.length + ' keys, every log key the engine writes, every load and card kind, no em dashes, no Vietnamese, no trade name');
  delete global.I18N;
}

// ---------- bot games ----------
const BOT = { turn: 3.2, draw: 2.2, pass: 6, tumble: G.TUMBLE_MS / 1000, out: G.OUT_MS / 1000, board: 10 };   // seconds a real table takes
function botGame(n, o, cap) {
  const s = room(n, o);
  let steps = 0, secs = 0, handTurns = [], turns = 0, spins = 0, piles = [], maxPile = 0, drew = 0, plays = 0, outs = 0;
  const leaver = o && o.leaver;
  while (s.phase === 'play' && steps < (cap || 20000)) {
    steps++;
    if (leaver && steps === 40) G.kick(s, 'B');
    assert.strictEqual(total(s), 85, 'cards are never lost');
    const need = G.needed(s);
    if (!need.length) { const st = s.sc.stage; if (st === 'tumble') secs += BOT.tumble; else if (st === 'out') { secs += BOT.out; handTurns.push(turns); turns = 0; } run(s); continue; }
    if (s.sc.stage === 'board') { need.forEach(nm => okAct(s, nm, G.botMove(s, nm))); secs += BOT.board; continue; }
    if (s.sc.stage === 'spin') { spins++; secs += BOT.pass; need.forEach(nm => okAct(s, nm, G.botMove(s, nm))); continue; }
    const nm = need[0], m = G.botMove(s, nm);
    assert(m, 'a bot always has a move');
    const before = s.events.length ? s.events[s.events.length - 1].seq : 0;
    okAct(s, nm, m);
    if (m.type === 'play') { plays++; secs += BOT.turn; turns++; } else { drew++; secs += BOT.draw; if (s.sc.drew == null) turns++; }
    s.events.filter(e => e.seq > before && e.type === 'take').forEach(e => { piles.push(e.n); maxPile = Math.max(maxPile, e.n); });
  }
  assert.strictEqual(s.phase, 'over', 'game ends (' + n + 'p, ' + JSON.stringify(o) + ')');
  return { s, secs, handTurns, spins, piles, maxPile, drew, plays };
}
{
  const rows = [], len = {};
  let games = 0;
  for (let n = 2; n <= 8; n++) {
    let secs = 0, ht = [], spins = 0, piles = [], maxPile = 0, firstWins = 0, seatWins = Array(n).fill(0), handsN = 0, drawn = 0, played = 0;
    const N = 220;
    for (let r = 0; r < N; r++) {
      const o = { hands: 3, turnSec: [15, 20, 30, 0][r % 4], pileOn: r % 5 === 4 ? 0 : 1, leaver: n > 2 && r % 23 === 7 };
      const g = botGame(n, o);
      games++;
      if (o.pileOn && !o.leaver && o.turnSec === 20) secs += g.secs;
      ht = ht.concat(g.handTurns); spins += g.spins; piles = piles.concat(g.piles); maxPile = Math.max(maxPile, g.maxPile); drawn += g.drew; played += g.plays;
      g.s.sc.hist.forEach(h => { handsN++; const i = g.s.players.findIndex(p => p.name === h.winner); seatWins[i]++; });
    }
    const avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
    const per = N / 4 * (1 - 1 / 5);   // games counted for the length
    len[n] = secs / per / 60;
    rows.push(n + 'p: ' + avg(ht).toFixed(0) + ' turns a hand (max ' + Math.max.apply(null, ht) + '), ' + (spins / handsN).toFixed(1) + ' Spins a hand, ' + (piles.length / handsN).toFixed(1) + ' piles taken a hand (avg ' + avg(piles).toFixed(1) + ', max ' + maxPile + '), ' +
      (drawn / (drawn + played) * 100).toFixed(0) + '% draws, ~' + len[n].toFixed(1) + ' min a 3-hand game; hand wins by seat ' + seatWins.map(w => (w / handsN * 100).toFixed(0) + '%').join(' '));
    // seat fairness: the dealer moves every hand, so no seat should run away
    seatWins.forEach(w => assert(Math.abs(w / handsN - 1 / n) < 0.07, 'seat fairness at ' + n));
  }
  rows.forEach(r => console.log('   ' + r));
  Object.keys(len).forEach(n => assert(len[n] > 4 && len[n] < 22, 'a 3-hand game lands near 15 minutes (' + n + 'p: ' + len[n].toFixed(1) + ')'));
  ok(games + ' bot games (2–8 players, every clock, Pile on and off, leavers) all end with every card accounted for at every step');
}

// ---------- privacy at every stage ----------
{
  for (let r = 0; r < 40; r++) {
    const s = room(4);
    for (let i = 0; i < 400 && s.phase === 'play'; i++) {
      const need = G.needed(s);
      s.players.forEach(p => {
        const v = G.view(s, p.name), others = s.players.filter(q => q.name !== p.name);
        assert.deepStrictEqual(v.hand.slice().sort(), p.hand.slice().sort());
        if (s.sc.stage !== 'out' && s.sc.stage !== 'board') {
          const txt = JSON.stringify(Object.assign({}, v, { hand: null, playable: null, drew: null, myPass: null, suggest: null, swap: null, events: null, log: null, top: null, under: null, last: null }));
          others.forEach(q => q.hand.forEach(c => { if (s.sc.pile.indexOf(c) < 0) assert(!txt.includes('"' + c + '"'), 'a private card leaked: ' + c); }));
          (v.events || []).forEach(e => { if (e.type !== 'play' && e.type !== 'deal' && e.type !== 'out') assert(!/"[otvwkx]-[a-z]+-\d"/.test(JSON.stringify(e)), 'an event carries a card: ' + JSON.stringify(e)); });
        }
      });
      const tv = G.view(s, null); assert.deepStrictEqual(tv.hand, []); assert.strictEqual(tv.suggest, null);
      if (!need.length) { run(s); continue; }
      need.forEach(nm => { if (s.phase === 'play' && G.needed(s).indexOf(nm) >= 0) okAct(s, nm, G.botMove(s, nm)); });
    }
  }
  ok('privacy: a player sees their own basket and nothing of anyone else\'s (no card in any event but the ones put down), the big screen sees no basket, at every stage of 40 games');
}
console.log('all green in ' + ((Date.now() - T0) / 1000).toFixed(1) + ' s');
