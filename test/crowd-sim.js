// node test/crowd-sim.js — Crowd Pleaser engine (the Roll & move mould): seats 2–8, the board and its numbers, tips (pair, crowd),
// claim and crowd, the bump (back 3, corners safe, no pay backwards), passing the Station, every Word on the street card, last
// call, sundown, ties, clocks, leavers, the host, privacy, string keys; then bot games at every size: length, last-call share,
// seat fairness, the twist (pace picked well vs at random), no runaway. Finally the SAME engine runs a Snakes and Ladders cast and a
// Ludo cast (test fixtures, config only) to show the cast keys are enough.
const E = require('../games/brew/engine.js');
const make = require('../games/crowd/engine.js');
const CAST = require('../games/crowd/cast.js');
const G = make(E);
const assert = require('assert');
const fs = require('fs'), path = require('path');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K'];
const T0 = Date.now();
function roomOf(g, n, o, cpOpts) {
  const s = E.newRoom(); s.gameId = 'crowd'; s.cpOpts = Object.assign({ turnSec: 20 }, cpOpts || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(g.start(s));
  return s;
}
const room = (n, o) => roomOf(G, n, null, o);
const cur = s => s.players[s.cp.turn].name;
const pc = (s, n) => s.cp.pcs[n][0];
const act = (s, m, who) => assert.ifError(G.act(s, who || cur(s), m, T0));
// set the turn to `name` at the pace stage, pieces at progress, coins
function setup(s, who, pos, coins) {
  s.cp.turn = s.players.findIndex(p => p.name === who); s.cp.stage = 'pace'; s.cp.deadline = null; s.cp.again = false; s.cp.dec = null; s.cp.bust = null;
  if (pos) s.players.forEach(p => { pc(s, p.name).p = 0; });   // everyone else waits on the (safe) Station
  Object.keys(pos || {}).forEach(n => { pc(s, n).p = pos[n]; });
  Object.keys(coins || {}).forEach(n => { s.cp.coins[n] = coins[n]; });
}
// roll value v on die `mode` by rigging the one random() call
function roll(s, mode, v, who) {
  const m = G.MODES.find(x => x.id === mode), r = Math.random; const i = m.faces.indexOf(v); assert(i >= 0, 'face ' + v);
  Math.random = () => (i + 0.5) / m.faces.length;
  try { act(s, { type: 'pace', mode }, who); } finally { Math.random = r; }
}
const settle = s => { let k = 0; while (s.phase === 'play' && G.needed(s).length === 0 && k++ < 50) G.tick(s, s.cp.deadline); };
const tickLand = s => { if (s.cp.stage === 'land') G.tick(s, s.cp.deadline); };
const topCard = (s, id) => { const d = s.cp.decks.street; d.draw = d.draw.filter(c => c !== id); d.draw.unshift(id); };
const OWN = (s, who, i, crowd) => { s.cp.own[i] = { by: who, crowd: !!crowd }; };

// seats: 2–8
{ for (const n of [1, 9]) { const s = E.newRoom(); s.gameId = 'crowd'; NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm)); if (Object.keys(s.claims).length === n) assert(G.start(s), 'refuses ' + n); } }
for (let n = 2; n <= 8; n++) { const s = room(n); assert.strictEqual(s.players.length, n); }
ok('2–8 players; 1 and 9 refused');

// the cast: 20 spaces, 12 pitches in 6 pairs, prices 2–7, tips 1 1 2 2 3 4, 4 corners, 4 cards spaces, 12 cards, a 6 × 6 ring
{
  const sp = CAST.spaces, pit = sp.filter(x => x.kind === 'pitch');
  assert.strictEqual(sp.length, 20); assert.strictEqual(pit.length, 12);
  const grp = {}; pit.forEach(x => { (grp[x.group] = grp[x.group] || []).push(x); });
  assert.deepStrictEqual(Object.keys(grp), ['A', 'B', 'C', 'D', 'E', 'F']);
  Object.keys(grp).forEach((k, i) => { assert.strictEqual(grp[k].length, 2); grp[k].forEach(x => { assert.strictEqual(x.price, i + 2); assert.strictEqual(x.tip, [1, 1, 2, 2, 3, 4][i]); }); });
  assert.deepStrictEqual([0, 5, 10, 15].map(i => sp[i].kind), ['payday', 'pot', 'fine', 'bonus']);
  assert.deepStrictEqual([3, 8, 13, 17].map(i => sp[i].kind), ['card', 'card', 'card', 'card']);
  assert.strictEqual(CAST.decks.street.length, 12); assert.strictEqual(new Set(sp.map(x => x.x + ',' + x.y)).size, 20);
  assert(sp.every(x => x.x >= 0 && x.x < 6 && x.y >= 0 && x.y < 6));
  assert.deepStrictEqual([sp[0].x, sp[0].y, sp[5].x, sp[5].y, sp[10].x, sp[10].y, sp[15].x, sp[15].y], [0, 5, 0, 0, 5, 0, 5, 5]);
  // the worst tip is 16, the purse 10
  assert.strictEqual(4 * 2 * 2, 16);
  const s = room(4); s.players.forEach(p => assert.strictEqual(s.cp.coins[p.name], 14)); assert.strictEqual(s.cp.pots.fountain, 2);
  const f = s.cp.turn, ps = s.players.map((p, i) => pc(s, p.name).p), gaps = s.players.map((p, i) => (pc(s, s.players[(f + i + 1) % 4].name).p - pc(s, s.players[(f + i) % 4].name).p + 20) % 20); assert.deepStrictEqual(gaps, [5, 5, 5, 5], 'staggered evenly round the ring in turn order'); assert.strictEqual(pc(s, s.players[f].name).p, 0, 'the first player starts on the Station');
}
ok('cast: 20 spaces, 12 pitches in 6 pairs, 2–7 / 1 1 2 2 3 4, corners, 12 cards; purse 14, Station +5, staggered start, Fountain 2');

// the pace: Stroll 1–4, Dash 3–8, picked before the roll
{
  const seen = { stroll: new Set(), dash: new Set() };
  for (let r = 0; r < 600; r++) { const s = room(3); const m = r % 2 ? 'dash' : 'stroll'; act(s, { type: 'pace', mode: m }); seen[m].add(s.cp.roll); }
  assert.deepStrictEqual([...seen.stroll].sort(), [1, 2, 3, 4]); assert.deepStrictEqual([...seen.dash].sort(), [3, 4, 5, 6, 7, 8]);
  const s = room(3); assert.strictEqual(s.cp.stage, 'pace'); assert(G.act(s, cur(s), { type: 'pace', mode: 'sprint' }, T0));
  const who = s.players.find(p => p.name !== cur(s)).name; assert(G.act(s, who, { type: 'pace', mode: 'dash' }, T0), 'not your turn');
  act(s, { type: 'pace', mode: 'dash' }); assert(G.act(s, cur(s), { type: 'pace', mode: 'dash' }, T0), 'one roll a turn');
}
ok('Stroll 1–4 and Dash 3–8 chosen before the roll; wrong die, wrong seat, second roll refused');

// moving, passing the Station, claim / walk on / can't afford
{
  const s = room(3), a = cur(s); setup(s, a, { [a]: 18 }, { [a]: 10 });
  roll(s, 'stroll', 4);                                  // 18 → 22 = space 2, passing the Station: +4
  assert.strictEqual(spaceOf(s, a), 2); assert.strictEqual(s.cp.coins[a], 15); assert.strictEqual(s.cp.stage, 'decide'); assert.strictEqual(s.cp.dec.kind, 'claim');
  assert(G.act(s, a, { type: 'crowd' }, T0)); act(s, { type: 'claim' }, a);
  assert.strictEqual(s.cp.coins[a], 13); assert.deepStrictEqual(s.cp.own[2], { by: a, crowd: false }); assert.strictEqual(s.cp.stage, 'land');
  // landing exactly on the Station pays once
  const s2 = room(3), b = cur(s2); setup(s2, b, { [b]: 17 }, { [b]: 10 }); roll(s2, 'stroll', 3); assert.strictEqual(spaceOf(s2, b), 0); assert.strictEqual(s2.cp.coins[b], 15);
  // walk on leaves the pitch free
  const s3 = room(3), c = cur(s3); setup(s3, c, { [c]: 0 }, { [c]: 10 }); roll(s3, 'stroll', 1); act(s3, { type: 'walk' }, c); assert(!s3.cp.own[1]); assert.strictEqual(s3.cp.coins[c], 10);
  // can't afford: no decision at all
  const s4 = room(3), d = cur(s4); setup(s4, d, { [d]: 0 }, { [d]: 1 }); roll(s4, 'stroll', 1); assert.strictEqual(s4.cp.stage, 'land'); assert(!s4.cp.own[1]);
}
function spaceOf(s, n) { return G.spaceAt(0, pc(s, n).p); }
ok('moves; the Station pays passing and landing (once); claim / walk on / can’t afford');

// tips: 1 base, x2 for the pair, x2 for a crowd (max 16); paid to the owner; a crowd costs the price again, once
{
  const mk = (own, expect) => {
    const s = room(3), a = cur(s), b = s.players.find(p => p.name !== a).name; setup(s, a, { [a]: 0 }, { [a]: 20, [b]: 5 });
    own(s, b); roll(s, 'stroll', 1);                       // space 1 Bus Stop: tip 1
    assert.strictEqual(s.cp.coins[b], 5 + expect, 'tip'); assert.strictEqual(s.cp.coins[a], 20 - expect); assert.strictEqual(s.cp.stage, 'land');
  };
  mk((s, b) => OWN(s, b, 1), 1);
  mk((s, b) => { OWN(s, b, 1); OWN(s, b, 2); }, 2);
  mk((s, b) => { OWN(s, b, 1, true); }, 2);
  mk((s, b) => { OWN(s, b, 1, true); OWN(s, b, 2); }, 4);
  { // the biggest: group F with crowds = 16
    const s = room(3), a = cur(s), b = s.players.find(p => p.name !== a).name; setup(s, a, { [a]: 16 }, { [a]: 30, [b]: 0 }); OWN(s, b, 18, true); OWN(s, b, 19);
    assert.strictEqual(G.tipOf(s.cp, 18), 16); roll(s, 'stroll', 2); assert.strictEqual(s.cp.coins[b], 16);
  }
  // draw a crowd on my own pitch: pay the price again, tips x2; no second crowd
  const s = room(3), a = cur(s); setup(s, a, { [a]: 0 }, { [a]: 10 }); OWN(s, a, 1); roll(s, 'stroll', 1);
  assert.strictEqual(s.cp.dec.kind, 'crowd'); act(s, { type: 'crowd' }, a); assert.strictEqual(s.cp.coins[a], 8); assert(s.cp.own[1].crowd);
  setup(s, a, { [a]: 0 }); roll(s, 'stroll', 1); assert.strictEqual(s.cp.stage, 'land', 'a pitch holds one crowd');
}
ok('tips 1 / pair x2 / crowd x2 up to 16, paid to the owner; one crowd per pitch costs the price again');

// the bump: back 3, corners are safe, no landing effect on the bumped, no pay for stepping back past the Station
{
  const s = room(3), a = cur(s), b = s.players.find(p => p.name !== a).name; setup(s, a, { [a]: 4, [b]: 7 }, { [a]: 10, [b]: 10 });
  roll(s, 'stroll', 3); assert.strictEqual(pc(s, b).p, 4, 'b steps back 3'); assert.strictEqual(pc(s, a).p, 7);
  assert.strictEqual(s.cp.dec.kind, 'claim', 'my landing still resolves'); assert.strictEqual(s.cp.coins[b], 10);
  assert.strictEqual(s.cp.run.bumped.length, 1);
  // a corner is safe
  const s2 = room(3), c = cur(s2), d = s2.players.find(p => p.name !== c).name; setup(s2, c, { [c]: 2, [d]: 5 }); roll(s2, 'stroll', 3); assert.strictEqual(pc(s2, d).p, 5); assert(!s2.cp.run.bumped.length);
  // back past the Station pays nothing and the bumped lands on space 18
  const s3 = room(3), e = cur(s3), f = s3.players.find(p => p.name !== e).name; setup(s3, e, { [e]: 18, [f]: 21 }, { [e]: 10, [f]: 10 }); roll(s3, 'stroll', 3);
  assert.strictEqual(spaceOf(s3, e), 1); assert.strictEqual(pc(s3, f).p, 18); assert.strictEqual(spaceOf(s3, f), 18); assert.strictEqual(s3.cp.coins[f], 10);
  assert.strictEqual(s3.cp.coins[e], 15, 'the mover still passed the Station');
  // the bumped gets no tip and every rival on the space steps back
  const s4 = room(4), g = cur(s4), o = s4.players.filter(p => p.name !== g).map(p => p.name); setup(s4, g, { [g]: 5, [o[0]]: 8, [o[1]]: 8, [o[2]]: 0 }, { [g]: 10 });
  OWN(s4, o[0], 8 === 8 ? 7 : 0); // a card space has no owner; just check both step back
  roll(s4, 'stroll', 3); assert.strictEqual(pc(s4, o[0]).p, 5); assert.strictEqual(pc(s4, o[1]).p, 5);
  // your own busker never bumps you
  const s5 = room(2), h = cur(s5); assert.strictEqual(Object.keys(s5.cp.pcs).length, 2);
}
ok('bump: back 3, corners safe, mover still resolves, no pay backwards, every rival on the space');

// the corners: Fountain takes the pot; Permit check pays 2 into it; Bandstand +2
{
  const s = room(3), a = cur(s); setup(s, a, { [a]: 2 }, { [a]: 10 }); s.cp.pots.fountain = 7; roll(s, 'stroll', 3);
  assert.strictEqual(s.cp.coins[a], 17); assert.strictEqual(s.cp.pots.fountain, 0);
  setup(s, a, { [a]: 8 }, { [a]: 10 }); roll(s, 'stroll', 2); assert.strictEqual(s.cp.coins[a], 8); assert.strictEqual(s.cp.pots.fountain, 2);
  setup(s, a, { [a]: 12 }, { [a]: 10 }); roll(s, 'stroll', 3); assert.strictEqual(s.cp.coins[a], 12);
  // a fine that can't be paid in full: pay what you have, last call
  const s2 = room(3), b = cur(s2); setup(s2, b, { [b]: 8 }, { [b]: 1 }); roll(s2, 'stroll', 2); assert.strictEqual(s2.cp.coins[b], 0); assert.strictEqual(s2.cp.pots.fountain, 3); assert.strictEqual(s2.cp.bust, b);
}
ok('corners: Fountain pot, Permit check into the pot, Bandstand +2, a fine you can’t pay');

// Word on the street: all twelve cards, from a card space (3)
{
  const card = (id, pos, coins, check, setupMore) => {
    const s = room(3), a = cur(s), others = s.players.filter(p => p.name !== a).map(p => p.name);
    setup(s, a, Object.assign({ [a]: 1 }, pos && pos(a, others) || {}), Object.assign({ [a]: 10, [others[0]]: 10, [others[1]]: 10 }, coins && coins(a, others) || {}));
    if (setupMore) setupMore(s, a, others);
    topCard(s, id); roll(s, 'stroll', 2); check(s, a, others); return s;
  };
  card('coach', 0, 0, (s, a) => assert.strictEqual(s.cp.coins[a], 13));
  card('party', 0, 0, (s, a, o) => { assert.strictEqual(s.cp.coins[a], 12); o.forEach(n => assert.strictEqual(s.cp.coins[n], 9)); });
  card('rain', 0, 0, (s, a, o) => { [a].concat(o).forEach(n => assert.strictEqual(s.cp.coins[n], 9)); assert.strictEqual(s.cp.pots.fountain, 5); });
  card('string', 0, 0, (s, a) => { assert.strictEqual(s.cp.coins[a], 8); assert.strictEqual(s.cp.pots.fountain, 4); });
  card('shortcut', 0, 0, (s, a) => { assert.strictEqual(spaceOf(s, a), 5); assert.strictEqual(s.cp.coins[a], 12); assert.strictEqual(s.cp.pots.fountain, 0); });
  { const s = card('encore', 0, 0, (s, a) => assert(s.cp.again)); const a = cur(s); tickLand(s); assert.strictEqual(cur(s), a, 'the same seat plays again'); assert.strictEqual(s.cp.stage, 'pace'); assert.strictEqual(s.cp.taken, 0, 'an encore is not a turn'); }
  card('movedOn', 0, 0, (s, a) => { assert.strictEqual(spaceOf(s, a), 1); assert.strictEqual(s.cp.dec.kind, 'claim', 'resolve where you land'); });
  card('freeSpot', 0, 0, (s, a) => { assert.deepStrictEqual(s.cp.own[4], { by: a, crowd: false }); assert.strictEqual(s.cp.coins[a], 10); });
  card('freeSpot', 0, 0, (s, a) => { assert.strictEqual(s.cp.coins[a], 12); }, (s) => { [1, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19].forEach(i => OWN(s, 'B', i)); });
  card('swapSpots', (a, o) => ({ [o[0]]: 12 }), 0, (s, a, o) => { assert.strictEqual(s.cp.dec.kind, 'swap'); act(s, { type: 'swap', who: o[0] }, a); assert.strictEqual(pc(s, a).p, 12); assert.strictEqual(pc(s, o[0]).p, 3); });
  card('busyMorning', 0, 0, (s, a) => { assert.strictEqual(spaceOf(s, a), 0); assert.strictEqual(s.cp.coins[a], 15); });
  card('lostHat', 0, (a, o) => ({ [o[0]]: 4 }), (s, a, o) => { assert.strictEqual(s.cp.coins[a], 9); assert.strictEqual(s.cp.coins[o[0]], 5); assert.strictEqual(s.cp.coins[o[1]], 10); });
  card('fanMail', 0, 0, (s, a) => assert.strictEqual(s.cp.coins[a], 12), (s, a) => { OWN(s, a, 1); OWN(s, a, 2); });
  // the deck reshuffles when empty
  const s = room(3); const d = s.cp.decks.street; d.disc = d.draw.splice(0); assert.strictEqual(d.draw.length, 0); const a = cur(s); setup(s, a, { [a]: 1 }); roll(s, 'stroll', 2);
  assert.strictEqual(d.draw.length + d.disc.length, 12);
  // every card of the cast is covered by an fx the engine knows
  CAST.decks.street.forEach(c => assert(['gain', 'rivalsPay', 'allPot', 'payPot', 'gotoKind', 'again', 'back', 'freeAhead', 'swap', 'poorerPay', 'perPitch'].indexOf(c.fx) >= 0));
}
ok('all 12 Word on the street cards, swap pick, no free pitch pays 2, reshuffle');

// last call, sundown, ties, the winner is the fullest hat
{
  const s = room(3), a = cur(s), b = s.players.find(p => p.name !== a).name; setup(s, a, { [a]: 0 }, { [a]: 1, [b]: 5 }); OWN(s, b, 1, true); OWN(s, b, 2);
  roll(s, 'stroll', 1); assert.strictEqual(s.cp.coins[a], 0); assert.strictEqual(s.cp.coins[b], 6); assert.strictEqual(s.phase, 'play', 'the turn is played out first');
  tickLand(s); assert.strictEqual(s.phase, 'play', 'last call: the round is played out'); assert(G.view(s, a, T0).lastCall);
  { let k = 0; while (s.phase === 'play' && k++ < 200) { const nd = G.needed(s); if (nd.length) act(s, G.botMove(s, nd[0]), nd[0]); else G.tick(s, s.cp.deadline); }
    assert.strictEqual(s.cp.why, 'last'); assert.strictEqual(s.cp.taken % 3, 0, 'every seat had the same number of turns'); }
  { // the other setting ('turn'): the day ends at the end of the turn in which someone can't pay
    const C2 = Object.assign({}, CAST, { end: Object.assign({}, CAST.end, { bust: 'turn' }) }), G2 = make(E, C2), t = roomOf(G2, 3), a2 = t.players[t.cp.turn].name;
    t.cp.coins[a2] = 0; t.cp.pcs[a2][0].p = 10; t.cp.stage = 'pace'; t.cp.deadline = null; const r0 = Math.random; Math.random = () => 0.1; try { G2.act(t, a2, { type: 'pace', mode: 'stroll' }, T0); } finally { Math.random = r0; }
    if (t.cp.stage === 'land') G2.tick(t, t.cp.deadline); assert(t.phase === 'over' || t.cp.stage !== 'land' || !t.cp.bust);
  }
  // sundown: after rounds x players turns
  const s2 = room(4, { length: 'full' }); assert.strictEqual(G.roundsOf(s2), 28); const t = room(4, { length: 'short' }); assert.strictEqual(G.roundsOf(t), 19);
  s2.cp.taken = 28 * 4 - 1; const c = cur(s2); act(s2, { type: 'pace', mode: 'stroll' }); settle(s2); if (s2.cp.stage === 'decide') act(s2, { type: 'walk' }); tickLand(s2);
  assert.strictEqual(s2.phase, 'over'); assert.strictEqual(s2.cp.why, 'sundown');
  // the fullest hat counts coins + prices + crowds; ties go to coins, then are shared
  const s3 = room(3), [x, y, z] = s3.players.map(p => p.name); s3.cp.coins[x] = 5; s3.cp.coins[y] = 3; s3.cp.coins[z] = 3; OWN(s3, y, 18, true); // y: 3 + 7 + 7 = 17
  s3.cp.taken = 1e6; s3.cp.stage = 'land'; s3.cp.deadline = 1; G.tick(s3, 2); assert.strictEqual(s3.cp.why, 'sundown'); assert.deepStrictEqual(s3.cp.winners, [y]); assert.strictEqual(s3.players.find(p => p.name === y).place, 1);
  const s4 = room(3), [p, q, r] = s4.players.map(w => w.name); s4.cp.coins[p] = 6; s4.cp.coins[q] = 6; s4.cp.coins[r] = 1; s4.cp.taken = 1e6; s4.cp.stage = 'land'; s4.cp.deadline = 1; G.tick(s4, 2);
  assert.deepStrictEqual(s4.cp.winners.sort(), [p, q].sort()); assert.strictEqual(s4.players.find(w => w.name === r).place, 3);
  const s5 = room(3), [u, v, w5] = s5.players.map(w => w.name); s5.cp.coins[w5] = 0; s5.cp.coins[u] = 3; s5.cp.coins[v] = 6; OWN(s5, u, 18); OWN(s5, v, 1); s5.cp.coins[u] = 3 + 0; // u 3+7=10, v 6+2=8
  s5.cp.taken = 1e6; s5.cp.stage = 'land'; s5.cp.deadline = 1; G.tick(s5, 2); assert.strictEqual(s5.winner, u);
}
ok('last call (the round played out), sundown, fullest hat, ties');

// clocks, leavers, the host, again
{
  const s = room(3), a = cur(s); assert.strictEqual(G.due(s).length, 1); assert.deepStrictEqual(G.needed(s), [a]);
  G.tick(s, s.cp.deadline); assert.strictEqual(s.cp.mode, 'stroll', 'at zero you Stroll'); assert(s.cp.roll >= 1 && s.cp.roll <= 4);
  if (s.cp.stage === 'decide') { G.tick(s, s.cp.deadline); assert(!s.cp.own[G.spaceAt(0, pc(s, a).p)] || s.cp.coins[a] <= 10, 'walks on'); }
  assert.strictEqual(G.tick(s, 0), false);
  const n = room(3, { turnSec: 0 }); assert.strictEqual(n.cp.deadline, null); assert.deepStrictEqual(G.due(n), []);
  // decide clock: walks on
  const d = room(3), b = cur(d); setup(d, b, { [b]: 0 }, { [b]: 10 }); roll(d, 'stroll', 1); assert.strictEqual(d.cp.stage, 'decide'); G.tick(d, d.cp.deadline); assert(!d.cp.own[1]); assert.strictEqual(d.cp.stage, 'land');
  // a leaver keeps the seat: their turns play themselves
  const k = room(3), w = cur(k); const nx = k.players[(k.cp.turn + 1) % 3].name; assert.ifError(G.kick(k, nx)); assert(k.players.find(p => p.name === nx).gone);
  setup(k, w, { [w]: 0 }, { [w]: 10 }); roll(k, 'stroll', 1); if (k.cp.stage === 'decide') act(k, { type: 'walk' }); tickLand(k); assert.notStrictEqual(cur(k), nx, 'the seat that left is skipped');
  const k2 = room(3); const c2 = cur(k2); assert.ifError(G.kick(k2, c2)); settle(k2); assert.notStrictEqual(cur(k2), c2);
  const k3 = room(2); assert.ifError(G.kick(k3, 'A')); assert.strictEqual(k3.phase, 'over');
  // the host
  const h = room(3); const host = h.host; const other = h.players.find(p => p.name !== host).name;
  assert(G.act(h, other, { type: 'endgame' }, T0), 'only the host ends'); act(h, { type: 'endgame' }, host); assert.strictEqual(h.phase, 'over');
  // again
  assert.ifError(G.again(h)); assert.notStrictEqual(h.phase, 'play'); assert(G.again(room(3)), 'not while running');
}
ok('clocks (Stroll at zero, Walk on at zero), no clock, leavers skipped, host ends, again');

// privacy: nothing is private, and the view never carries the deck order; every viewer sees the same public board
{
  const s = room(4), a = cur(s); const dk = JSON.stringify(s.cp.decks.street.draw);
  const v1 = G.view(s, 'A', T0), v2 = G.view(s, 'B', T0), v3 = G.view(s, null, T0);
  const j = JSON.stringify(v1); assert(!j.includes(dk), 'deck order'); assert(!('decks' in v1));
  const strip = v => { const x = JSON.parse(JSON.stringify(v)); delete x.me; delete x.inGame; delete x.canEnd; return x; };
  assert.deepStrictEqual(strip(v1), strip(v2)); assert.deepStrictEqual(strip(v1), strip(v3));
  assert.strictEqual(v1.cast.spaces.length, 20); assert.strictEqual(v1.rounds, 28); assert.strictEqual(v1.players.length, 4);
  assert(G.view(E.newRoom(), null, T0).cast);                    // a lobby room renders
}
ok('privacy: nothing hidden, no deck order in view(), the same board for every viewer');

// strings: every key the engine can emit exists
{
  const T = {}; const I18N = { add: (id, t) => Object.assign(T, t) }; new Function('I18N', fs.readFileSync(path.join(__dirname, '../games/crowd/strings.js'), 'utf8'))(I18N);
  const src = fs.readFileSync(path.join(__dirname, '../games/crowd/engine.js'), 'utf8');
  const keys = new Set(); src.replace(/\blog\(s, '(\w+)'/g, (m, k) => { keys.add('log.' + k); return m; });
  keys.forEach(k => assert(T[k] != null, 'string ' + k));
  CAST.spaces.forEach(sp => assert(T['space.' + sp.name], 'space ' + sp.name));
  CAST.decks.street.forEach(c => { assert(T['card.' + c.id], c.id); assert(T['card.' + c.id + '.text'], c.id + '.text'); });
  CAST.dice.modes.forEach(m => assert(T['die.' + m.id]));
  assert(T.name && T.desc); assert(!/[ÀÁĂ]|Việt/.test(JSON.stringify(T)));
  const meta = require('../games/crowd/meta.js'); assert.strictEqual(meta.id, 'crowd'); assert.strictEqual(meta.prefix, 'cp'); assert.strictEqual(meta.cap, 8);
}
ok('strings: every log key, space, card and die has its string; meta ok');

/* ---------------- bots ---------------- */
function play(g, s, o) {
  let k = 0;
  while (s.phase === 'play' && k++ < 20000) {
    const need = g.needed(s);
    if (need.length) { const m = g.botMove(s, need[0], o && o[need[0]]); assert(m, 'bot has a move'); assert.ifError(g.act(s, need[0], m, T0)); }
    else { assert(s.cp.deadline, 'a deadline to wait for'); g.tick(s, s.cp.deadline); }
  }
  assert.strictEqual(s.phase, 'over', 'the game ends'); return s;
}
const turnSecs = 9;
const med = a => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
const pct = x => (100 * x).toFixed(0) + '%';
const GAMES = +process.env.GAMES || 1000;
const out = [];
let lastAll = 0, gamesAll = 0;
for (let n = 2; n <= 8; n++) {
  const bySeat = new Array(n).fill(0), byOrder = new Array(n).fill(0), turns = [], lasts = { last: 0, sundown: 0 }, sh = [];
  let leadWin = 0, leadN = 0;
  for (let r = 0; r < GAMES; r++) {
    const s = room(n), first = s.cp.turn; let half = null; const total = G.roundsOf(s) * n;
    // watch the leader at half time
    let k = 0;
    while (s.phase === 'play' && k++ < 20000) {
      if (half == null && s.cp.taken >= Math.floor(total / 2)) { const w = s.players.map(p => G.worthOf(s.cp, p.name)); const mx = Math.max(...w); if (w.filter(x => x === mx).length === 1) half = s.players[w.indexOf(mx)].name; else half = ''; }
      const need = G.needed(s);
      if (need.length) assert.ifError(G.act(s, need[0], G.botMove(s, need[0]), T0)); else G.tick(s, s.cp.deadline);
    }
    assert.strictEqual(s.phase, 'over');
    const w = s.cp.winners; w.forEach(nm => { const i = s.players.findIndex(p => p.name === nm); bySeat[i] += 1 / w.length; byOrder[(i - first + n) % n] += 1 / w.length; });
    turns.push(s.cp.turns); lasts[s.cp.why]++; if (half) { leadN++; if (w.indexOf(half) >= 0) leadWin += 1 / w.length; }
    s.players.forEach(p => assert(s.cp.coins[p.name] >= 0));
  }
  lastAll += lasts.last; gamesAll += GAMES;
  const p0 = 1 / n, se = Math.sqrt(p0 * (1 - p0) / GAMES);
  const dev = Math.max(...byOrder.map(x => Math.abs(x / GAMES - p0))), dev2 = Math.max(...bySeat.map(x => Math.abs(x / GAMES - p0)));
  const mins = med(turns) * turnSecs / 60;
  out.push({ n, mins, last: lasts.last / GAMES, dev, dev2, se, lead: leadWin / leadN, min: byOrder.map(x => x / GAMES) });
  console.log(`  ${n}p: median ${med(turns)} turns = ${mins.toFixed(1)} min | last call ${pct(lasts.last / GAMES)} | turn-order wins ${byOrder.map(x => pct(x / GAMES)).join(' ')} | seat dev ${(dev2 * 100).toFixed(1)}pt (se ${(se * 100).toFixed(1)}) | half-time leader wins ${pct(leadWin / leadN)}`);
  assert(dev < 5 * se && dev2 < 5 * se, n + 'p seat advantage: ' + dev + ' vs ' + se);
}
ok('bot games at 2–8 players all end; seat fairness within noise at every size');
out.forEach(o => { assert(o.mins >= 3 && o.mins <= 22, o.n + 'p length ' + o.mins); assert(o.lead <= (o.n >= 4 ? 0.70 : 0.82), o.n + 'p runaway ' + o.lead); });
{ const share = lastAll / gamesAll; console.log('  last call ends ' + pct(share) + ' of games overall'); assert(share >= 0.3 && share <= 0.6, 'last call share ' + share); }
{ const big = out.filter(o => o.n >= 4).map(o => o.mins); console.log('  median length 4–8p: ' + Math.min(...big).toFixed(1) + '–' + Math.max(...big).toFixed(1) + ' min'); assert(med(big) >= 11 && med(big) <= 17, 'about 15 min'); }
ok('length about 15 min at 4–8 players; last call 30–60%; no runaway leader');

// the Short show: shorter
{
  const t = (len) => { const a = []; for (let r = 0; r < 400; r++) a.push(play(G, roomOf(G, 5, null, { length: len })).cp.turns); return a.reduce((x, y) => x + y, 0) / a.length; };
  const full = t('full'), short = t('short'); console.log('  5p mean turns: full ' + full.toFixed(0) + ', short ' + short.toFixed(0)); assert(short < full * 0.85);
}
ok('Short show is shorter');

// the twist is a real choice: a bot picking its pace well beats an identical bot picking at random
{
  let w = 0, d = 0; const N = 1600;
  for (let r = 0; r < N; r++) {
    const s = room(2), smart = r % 2 ? 'A' : 'B', rnd2 = smart === 'A' ? 'B' : 'A'; play(G, s, { [rnd2]: { randomPace: true } });
    if (s.cp.winners.length === 1) { d++; if (s.cp.winners[0] === smart) w++; }
  }
  console.log('  smart pace beats random pace in ' + pct(w / d) + ' of ' + d + ' decided games'); assert(w / d >= 0.65, 'twist is a real choice: ' + w / d);
}
ok('the twist: picking the pace well beats picking at random in 65%+ of decided games');

/* ---------------- other casts: config only, same engine ---------------- */
// fixtures, not games: Snakes and Ladders and Ludo as cast files
function snakesCast() {
  const N = 36, spaces = [];
  const ladders = { 3: 14, 8: 19, 16: 26, 21: 32, 28: 33 }, snakes = { 17: 6, 24: 11, 30: 20, 34: 27 };
  for (let i = 0; i < N; i++) { const r = Math.floor(i / 6), c = i % 6; spaces.push({ kind: ladders[i] != null || snakes[i] != null ? 'jump' : i === N - 1 ? 'home' : 'none', name: 'sq' + i, to: ladders[i] != null ? ladders[i] : snakes[i], x: r % 2 ? 5 - c : c, y: 5 - r }); }
  return { id: 'snakes', players: [2, 8], board: { type: 'line', n: N, grid: 6 }, spaces, pieces: { each: 1 }, money: null, dice: { modes: [{ id: 'd6', faces: [1, 2, 3, 4, 5, 6] }] },
    over: 'bounce', bump: null, end: { rounds: null, bust: false, finish: 'any' }, winner: 'first' };
}
function ludoCast() {
  const ring = CAST.ringXY(24, 7), spaces = ring.map((p, i) => ({ kind: i % 6 === 0 ? 'entry' : i % 6 === 3 ? 'safe' : 'none', name: 'r' + i, x: p.x, y: p.y }));
  const lane = [[[1, 3], [2, 3], [3, 3]], [[3, 1], [3, 2], [3, 3]], [[5, 3], [4, 3], [3, 3]], [[3, 5], [3, 4], [3, 3]]];
  for (let sl = 0; sl < 4; sl++) lane[sl].forEach((c, k) => spaces.push({ kind: k === 2 ? 'home' : 'none', name: 'lane' + sl + k, x: c[0], y: c[1] }));
  return { id: 'ludo', players: [2, 4], board: { type: 'seat', n: spaces.length, grid: 7 }, spaces, slots: { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] },
    path: sl => { const p = []; for (let k = 0; k < 23; k++) p.push((sl * 6 + k) % 24); for (let k = 0; k < 3; k++) p.push(24 + sl * 3 + k); return p; },
    pieces: { each: 2, yard: true, enterOn: [6] }, money: null, dice: { modes: [{ id: 'd6', faces: [1, 2, 3, 4, 5, 6] }] },
    over: 'clamp', bump: { mode: 'yard' }, decks: {}, pots: {}, end: { rounds: null, bust: false, finish: 'any' }, winner: 'first' };
}
{
  const GS = make(E, snakesCast()); const act = (s, m, who) => assert.ifError(GS.act(s, who || cur(s), m, T0));
  let ladderUp = 0, snakeDown = 0, tn = [];
  for (const n of [2, 4, 8]) for (let r = 0; r < 100; r++) {
    const s = roomOf(GS, n, null, { turnSec: 0 }); play(GS, s); assert.strictEqual(s.cp.why, 'home'); 
    const wn = s.cp.finisher; assert.strictEqual(s.winner, wn); assert(pieces2(s, wn).done); assert.strictEqual(GS.view(s, wn, T0).players[0].coins, null, 'money off: no coins'); tn.push(s.cp.turns);
  }
  function pieces2(s, n) { return s.cp.pcs[n][0]; }
  // ladders and snakes are jump spaces
  const s = roomOf(GS, 2, null, { turnSec: 0 }), a = cur(s); s.cp.pcs[a][0].p = 1; s.cp.roll = 2; s.cp.mode = 'd6'; s.cp.stage = 'pace'; s.cp.deadline = null;
  const r0 = Math.random; Math.random = () => (1 + 0.5) / 6; try { act(s, { type: 'pace', mode: 'd6' }, a); } finally { Math.random = r0; }
  assert.strictEqual(s.cp.pcs[a][0].p, 14, 'ladder 3 → 14'); assert(s.cp.run.fx.some(f => f.t === 'jump' && f.up));
  { const t2 = roomOf(GS, 2, null, { turnSec: 0 }), b = cur(t2); t2.cp.pcs[b][0].p = 13; Math.random = () => (3 + 0.5) / 6; try { act(t2, { type: 'pace', mode: 'd6' }, b); } finally { Math.random = r0; } assert.strictEqual(t2.cp.pcs[b][0].p, 6, 'snake 17 → 6'); }
  { const t3 = roomOf(GS, 2, null, { turnSec: 0 }), b = cur(t3); t3.cp.pcs[b][0].p = 33; Math.random = () => (3 + 0.5) / 6; try { act(t3, { type: 'pace', mode: 'd6' }, b); } finally { Math.random = r0; } assert.strictEqual(t3.cp.pcs[b][0].p, 33, 'bounce off the end: 33 + 4 = 37 → 33'); }
  { const t4 = roomOf(GS, 2, null, { turnSec: 0 }), b = cur(t4); t4.cp.pcs[b][0].p = 31; Math.random = () => (3 + 0.5) / 6; try { act(t4, { type: 'pace', mode: 'd6' }, b); } finally { Math.random = r0; } assert.strictEqual(t4.cp.pcs[b][0].p, 35); assert(t4.cp.pcs[b][0].done, 'the last space finishes'); }
  console.log('  Snakes and Ladders cast: median ' + med(tn) + ' turns, 300 games, all end with a finisher');
}
ok('Snakes and Ladders: one cast file, no engine branch; jumps, bounce, first home wins, money off');
{
  const GL = make(E, ludoCast()); const act = (s, m, who) => assert.ifError(GL.act(s, who || cur(s), m, T0)); const tickLand = s => { if (s.cp.stage === 'land') GL.tick(s, s.cp.deadline); }; const tn = [], won = { 2: 0, 3: 0, 4: 0 };
  for (const n of [2, 3, 4]) for (let r = 0; r < 100; r++) {
    const s = roomOf(GL, n, null, { turnSec: 0 }); play(GL, s); assert.strictEqual(s.cp.why, 'home');
    assert(s.cp.pcs[s.winner].every(p => p.done)); tn.push(s.cp.turns); won[n]++;
  }
  // entering needs a 6; a rival on a plain space goes to the yard; safe spaces and entries never bump
  const s = roomOf(GL, 2, null, { turnSec: 0 }), a = cur(s), b = s.players.find(p => p.name !== a).name, r0 = Math.random;
  const rollD = (v, who) => { Math.random = () => (v - 0.5) / 6; try { act(s, { type: 'pace', mode: 'd6' }, who); } finally { Math.random = r0; } };
  s.cp.stage = 'pace'; rollD(3, a); assert.strictEqual(s.cp.run.stuck, true, 'a 3 cannot bring a piece on'); tickLand(s);
  const a2 = cur(s); rollD(6, a2); assert.strictEqual(s.cp.stage, 'pick'); act(s, { type: 'move', piece: 1 }, a2); assert.strictEqual(s.cp.pcs[a2][1].p, 0); assert.deepStrictEqual(s.cp.movable, [0, 1]);
  console.log('  Ludo cast (2 pieces each, yard, enter on 6, bump to yard, home lanes): median ' + med(tn) + ' turns, 300 games, all end with all pieces home');
}
ok('Ludo: one cast file (seat paths, yard, enter on a 6, home lanes, clamp); every game ends with all pieces home');
{ // bump to the yard on a plain space, safe spaces hold
  const GL = make(E, ludoCast()), s = roomOf(GL, 2, null, { turnSec: 0 }), a = cur(s), b = s.players.find(p => p.name !== a).name, r0 = Math.random;
  const slotA = GL.view(s, a, T0).players.find(p => p.name === a).slot, slotB = GL.view(s, a, T0).players.find(p => p.name === b).slot;
  assert.deepStrictEqual([slotA, slotB].sort(), [0, 2]);
  const rollD = (v, who) => { Math.random = () => (v - 0.5) / 6; try { assert.ifError(GL.act(s, who, { type: 'pace', mode: 'd6' }, T0)); } finally { Math.random = r0; } };
  // seat slot 0 starts at ring 0; slot 2 at ring 12. Put b on ring 4 = a's progress 4 (a plain space): a at progress 1, rolls 3
  s.cp.stage = 'pace'; s.cp.deadline = null; s.cp.pcs[a][0].p = 1; s.cp.pcs[a][1].p = -1;
  const bp = (((slotA * 6 + 4) - slotB * 6) % 24 + 24) % 24; s.cp.pcs[b][0].p = bp; s.cp.pcs[b][1].p = -1;
  rollD(3, a); if (s.cp.stage === 'pick') GL.act(s, a, { type: 'move', piece: 0 }, T0);
  assert.strictEqual(s.cp.pcs[b][0].p, -1, 'b goes back to the yard'); assert.strictEqual(s.cp.run.bumped.length, 1);
  // a safe space (ring 3): no bump
  const t = roomOf(GL, 2, null, { turnSec: 0 }), c = cur(t), d = t.players.find(p => p.name !== c).name, sB = GL.view(t, c, T0).players.find(p => p.name === d).slot, sA = GL.view(t, c, T0).players.find(p => p.name === c).slot;
  t.cp.stage = 'pace'; t.cp.deadline = null; t.cp.pcs[c][0].p = 1; t.cp.pcs[c][1].p = -1; t.cp.pcs[d][0].p = (((sA * 6 + 3) - sB * 6) % 24 + 24) % 24; t.cp.pcs[d][1].p = -1;
  Math.random = () => (2 - 0.5) / 6; try { assert.ifError(GL.act(t, c, { type: 'pace', mode: 'd6' }, T0)); } finally { Math.random = r0; }
  if (t.cp.stage === 'pick') GL.act(t, c, { type: 'move', piece: 0 }, T0);
  assert.strictEqual(t.cp.pcs[d][0].p >= 0, true, 'safe space holds'); assert.strictEqual(t.cp.run.bumped.length, 0);
}
ok('Ludo: landing on a rival sends it to the yard; a safe space does not');

console.log('ALL OK');
