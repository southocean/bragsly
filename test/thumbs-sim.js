// node test/thumbs-sim.js — Thumbs Down engine: seats 4–8, the deal (roles, heroes, life), role privacy in view() at every
// stage, reach, every card (Sword, Shield, Bread, Lions), every hero skill, the last-gasp Bread, the thumbs (spared, out,
// once a game, the Darling), the showdown, the three ways to win, clocks and timeouts, leavers, the host, string keys, and
// thousands of bot games at every count that all end, with the win rate of each side and the length by table size.
const E = require('../games/brew/engine.js');
const G = require('../games/thumbs/engine.js')(E);
const assert = require('assert');
const fs = require('fs'), path = require('path');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'thumbs'; s.tdOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m, t) => assert.ifError(G.act(s, n, m, t || Date.now()));
const names = s => s.players.map(p => p.name);
const run = s => assert(G.tick(s, s.td.deadline));
const F = (s, n) => s.td.f[n];
const allSeen = s => { names(s).forEach(n => { if (s.td.seen.indexOf(n) < 0 && !s.players.find(p => p.name === n).gone) act(s, n, { type: 'seen' }); }); run(s); };
// rig the table: roles in seat order, heroes in seat order, hands; the Emperor's turn begins
function rig(s, roles, heroes, hands) {
  names(s).forEach((n, i) => {
    s.td.roles[n] = roles[i]; const f = F(s, n); f.hero = heroes ? heroes[i] || 'brute' : 'medic';
    f.max = G.LIFE + (f.hero === 'brute' ? 1 : 0) + (roles[i] === 'emp' ? G.EMP_BONUS[names(s).length] : 0); f.life = f.max;
    if (hands) { s.td.discard.push(...f.hand); f.hand = (hands[i] || []).slice(); }
  });
  s.td.emp = names(s)[roles.indexOf('emp')];
}
const turnTo = (s, n) => { s.td.turn = n; s.td.stage = 'turn'; F(s, n).swords = 0; s.td.deadline = Date.now() + 30000; };
const still = v => { const c = JSON.parse(JSON.stringify(v)); delete c.ms; delete c.stageAgo; delete c.beatAgo; delete c.lastAgo; delete c.events; return JSON.stringify(c); };

// seats: 4–8
{ for (const n of [3, 9]) { const s = E.newRoom(); s.gameId = 'thumbs'; NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm)); if (Object.keys(s.claims).length === n) assert(G.start(s), 'refuses ' + n); } }
for (let n = 4; n <= 8; n++) assert.strictEqual(room(n).players.length, n);
ok('4–8 players; 3 and 9 refused');

// the deal: the role split, one hero each (all different), life, three cards, the Emperor first
for (let n = 4; n <= 8; n++) for (let r = 0; r < 40; r++) {
  const s = room(n), R = names(s).map(x => s.td.roles[x]).sort();
  assert.deepStrictEqual(R, G.ROLES[n].slice().sort());
  assert.strictEqual(R.filter(x => x === 'emp').length, 1); assert.strictEqual(R.filter(x => x === 'usurper').length, n >= 5 ? 1 : 0);
  const H = names(s).map(x => F(s, x).hero); assert.strictEqual(new Set(H).size, n); assert(H.every(h => G.HEROES.indexOf(h) >= 0));
  names(s).forEach(x => { const f = F(s, x); assert.strictEqual(f.hand.length, G.START_HAND);
    assert.strictEqual(f.max, G.LIFE + (f.hero === 'brute' ? 1 : 0) + (s.td.roles[x] === 'emp' ? G.EMP_BONUS[n] : 0)); assert.strictEqual(f.life, f.max); });
  assert.strictEqual(s.td.stage, 'deal');
  allSeen(s); assert.strictEqual(s.td.stage, 'turn'); assert.strictEqual(s.td.turn, s.td.emp); assert.strictEqual(F(s, s.td.emp).hand.length, G.START_HAND + G.DRAW + (F(s, s.td.emp).hero === 'veteran' ? 1 : 0) > G.HAND_MAX ? G.HAND_MAX : G.START_HAND + G.DRAW + (F(s, s.td.emp).hero === 'veteran' ? 1 : 0));
}
{ const deck = Object.keys(G.DECK).reduce((a, k) => a + G.DECK[k], 0); assert(deck >= 36 && deck <= 48); }
ok('the deal: roles ' + [4, 5, 6, 7, 8].map(n => G.ROLES[n].map(r => r[0]).join('')).join(' / ') + ', a different hero each, life ' + G.LIFE + ' (Brute +1, Emperor +' + [4, 5, 6, 7, 8].map(n => G.EMP_BONUS[n]).join('/') + '), 3 cards; the Emperor starts');

// privacy: nobody sees a hidden role or another hand; the Emperor and the fallen are public
function privacy(s) {
  const ns = names(s), emp = s.td.emp;
  ns.forEach(n => {
    const v = G.view(s, n);
    assert.strictEqual(v.role, s.td.roles[n]); assert.deepStrictEqual(v.hand, F(s, n).hand);
    v.players.forEach(p => { if (p.name === emp) assert.strictEqual(p.role, 'emp'); else if (!F(s, p.name).out) assert.strictEqual(p.role, null, n + ' sees ' + p.name); });
    assert(!JSON.stringify(v.players).match(/"hand"/)); assert.strictEqual(v.roles, null);
    // swap two hidden roles among the others (not me, not the Emperor, not out): my view must not change
    const hid = ns.filter(x => x !== n && x !== emp && !F(s, x).out);
    for (let i = 0; i < hid.length; i++) for (let j = i + 1; j < hid.length; j++) {
      const a = hid[i], b = hid[j]; if (s.td.roles[a] === s.td.roles[b]) continue;
      const before = still(v), R = s.td.roles, L = s.td.lean;
      s.td.roles = Object.assign({}, R, { [a]: R[b], [b]: R[a] });
      const after = still(G.view(s, n)); s.td.roles = R; s.td.lean = L;
      assert.strictEqual(after, before, n + ' learns ' + a + '/' + b + ' at ' + s.td.stage);
    }
    // another player's hand: swapping its cards for others of the same count changes nothing for me
    const o = ns.find(x => x !== n && F(s, x).hand.length);
    if (o) { const b4 = still(G.view(s, n)), H = F(s, o).hand; F(s, o).hand = H.map(() => 'z9'); assert.strictEqual(still(G.view(s, n)), b4); F(s, o).hand = H; }
  });
  const sp = G.view(s, null); assert.strictEqual(sp.role, null); assert.deepStrictEqual(sp.hand, []);
  sp.players.forEach(p => assert(p.role === null || p.name === emp || F(s, p.name).out));
}
{ for (let n = 4; n <= 8; n++) {
  const s = room(n); privacy(s); allSeen(s); privacy(s);
  // play on with bots until someone falls; check the thumbs, the verdict and the next turn
  let t = Date.now(), seen = new Set();
  while (s.phase === 'play') {
    seen.add(s.td.stage); privacy(s);
    const need = G.needed(s);
    if (need.length) { need.forEach(x => { const m = G.botMove(s, x); if (m) assert.ifError(G.act(s, x, m, t)); }); continue; }
    t = Math.max(t, G.due(s)[0]); G.tick(s, t);
  }
  assert(seen.has('thumbs') && seen.has('verdict'));
  // the end: every role turns over
  names(s).forEach(x => assert.strictEqual(G.view(s, 'A').players.find(p => p.name === x).role, s.td.roles[x]));
} }
{ // the thumbs are secret until the verdict: changing another's thumb changes nothing in my view
  const s = room(6); allSeen(s); rig(s, ['emp', 'guard', 'rebel', 'rebel', 'rebel', 'usurper'], ['brute', 'medic', 'twin', 'archer', 'veteran', 'thief'], [[], [], ['s1'], [], [], []]);
  turnTo(s, 'C'); F(s, 'B').life = 1; act(s, 'C', { type: 'play', card: 's1', target: 'B' });
  assert.strictEqual(s.td.stage, 'thumbs'); assert.strictEqual(s.td.fallen, 'B');
  act(s, 'A', { type: 'thumb', up: true }); const b4 = still(G.view(s, 'D')); s.td.votes.A = false; assert.strictEqual(still(G.view(s, 'D')), b4); s.td.votes.A = true;
  assert.strictEqual(G.view(s, 'A').myThumb, true); assert.strictEqual(G.view(s, 'D').myThumb, null); assert(G.view(s, 'D').players[0].done);
  assert.strictEqual(G.act(s, 'B', { type: 'thumb', up: true }), 'You cannot vote on yourself');
  privacy(s);
}
ok('privacy: no hidden role, hand or thumb leaks (role swaps and hand swaps leave every view unchanged, at every stage); the Emperor and the fallen are public');

// reach: seats round the living table, the short way; reach 2 (Archer 4); the Charioteer counts one further
{ const s = room(8); allSeen(s); rig(s, ['emp', 'guard', 'guard', 'rebel', 'rebel', 'rebel', 'rebel', 'usurper'], ['brute', 'archer', 'chariot', 'medic', 'twin', 'veteran', 'thief', 'hothead']);
  assert.strictEqual(G.dist(s, 'A', 'B'), 1); assert.strictEqual(G.dist(s, 'A', 'J'), 1); assert.strictEqual(G.dist(s, 'A', 'F'), 4); assert.strictEqual(G.dist(s, 'A', 'D'), 3);
  assert(G.inReach(s, 'A', 'B') && G.inReach(s, 'A', 'I') && !G.inReach(s, 'A', 'D'));
  assert(G.inReach(s, 'B', 'H'), 'archer reaches 4');
  assert(!G.inReach(s, 'A', 'C'), 'charioteer two seats away counts as 3'); assert(G.inReach(s, 'D', 'C'), 'charioteer next door counts as 2');
  F(s, 'B').out = true; assert.strictEqual(G.dist(s, 'A', 'C'), 1); assert(G.inReach(s, 'A', 'C'));
  assert(!G.inReach(s, 'A', 'A'));
  turnTo(s, 'A'); F(s, 'A').hand = ['s1']; assert.strictEqual(G.act(s, 'A', { type: 'play', card: 's1', target: 'F' }), 'Out of reach');
  const v = G.view(s, 'A'); assert.deepStrictEqual(v.players.filter(p => p.reach).map(p => p.name).sort(), ['C', 'D', 'I', 'J']); assert.strictEqual(v.reach, 2);
}
ok('reach: seats round the living table, the short way; everyone 2, the Archer 4, the Charioteer counts one further; the fallen close the gap');

// the cards
{ const s = room(5); allSeen(s); rig(s, ['emp', 'guard', 'rebel', 'rebel', 'usurper'], ['brute', 'medic', 'veteran', 'thief', 'hothead'], [['s1', 's2', 'b1', 'l1', 'h1'], ['h2'], ['h3', 'h4'], [], ['b2']]);
  turnTo(s, 'A');
  // Sword: blocked by a Shield in hand (by itself)
  act(s, 'A', { type: 'play', card: 's1', target: 'B' }); assert.deepStrictEqual(F(s, 'B').hand, []); assert.strictEqual(F(s, 'B').life, F(s, 'B').max);
  assert.strictEqual(s.td.last.blocked, 1);
  // one Sword a turn
  assert.strictEqual(G.act(s, 'A', { type: 'play', card: 's2', target: 'B' }), 'One Sword a turn');
  // a Shield can't be played
  assert.strictEqual(G.act(s, 'A', { type: 'play', card: 'h1' }), 'A Shield blocks by itself');
  // Bread at full life is refused; Lions: everyone else blocks or loses 1
  assert.strictEqual(G.act(s, 'A', { type: 'play', card: 'b1' }), 'Already at full life');
  act(s, 'A', { type: 'play', card: 'l1' });
  assert.strictEqual(F(s, 'B').life, F(s, 'B').max - 1); assert.deepStrictEqual(F(s, 'C').hand, ['h4']); assert.strictEqual(F(s, 'C').life, F(s, 'C').max);
  assert.strictEqual(F(s, 'D').life, F(s, 'D').max - 1);
  // the Hothead draws when hurt
  assert.strictEqual(F(s, 'F').life, F(s, 'F').max - 1); assert.strictEqual(F(s, 'F').hand.length, 2);
  // Bread heals 1 (the Medic 2), never above max
  F(s, 'A').life = 2; act(s, 'A', { type: 'play', card: 'b1' }); assert.strictEqual(F(s, 'A').life, 3);
  assert.strictEqual(G.act(s, 'B', { type: 'play', card: 's1', target: 'A' }), 'Not your turn');
  act(s, 'A', { type: 'end' }); assert.strictEqual(s.td.turn, 'B'); assert.strictEqual(F(s, 'B').hand.length, 2);
  F(s, 'B').life = 1; F(s, 'B').hand = ['b9']; act(s, 'B', { type: 'play', card: 'b9' }); assert.strictEqual(F(s, 'B').life, 3);
}
{ // the hand keeps 5: the oldest cards go at the draw
  const s = room(4); allSeen(s); const n = s.td.turn; act(s, n, { type: 'end' }); const x = s.td.turn; F(s, x).hand = ['h91', 'h92', 'h93', 'h94', 'h95'];
  act(s, x, { type: 'end' }); const y = s.td.turn; act(s, y, { type: 'end' }); const z = s.td.turn; act(s, z, { type: 'end' });
  while (s.td.turn !== x) act(s, s.td.turn, { type: 'end' });
  assert.strictEqual(F(s, x).hand.length, G.HAND_MAX); assert(F(s, x).hand.indexOf('h91') < 0 && F(s, x).hand.indexOf('h92') < 0 && F(s, x).hand.indexOf('h95') >= 0);
}
{ // the deck reshuffles the discard when it runs out; every card is somewhere
  const s = room(6); allSeen(s); s.td.discard = s.td.discard.concat(s.td.deck.splice(0, s.td.deck.length - 1));
  const before = s.td.discard.length; act(s, s.td.turn, { type: 'end' }); assert(s.td.deck.length >= before - 3);
  const all = s.td.deck.length + s.td.discard.length + names(s).reduce((a, x) => a + F(s, x).hand.length, 0);
  assert.strictEqual(all, Object.keys(G.DECK).reduce((a, k) => a + G.DECK[k], 0));
}
ok('cards: Sword (in reach, one a turn, a Shield in hand blocks it by itself), Bread (+1, never above max), Lions (everyone else blocks or loses 1); the hand keeps its 5 newest; the deck reshuffles');

// the heroes
{ const s = room(5); allSeen(s); rig(s, ['emp', 'guard', 'rebel', 'rebel', 'usurper'], ['twin', 'trident', 'tamer', 'medic', 'thief'], [['s1', 's2', 's3'], ['s4', 'h1'], ['h2', 'h3'], ['b1'], ['s5']]);
  turnTo(s, 'A'); act(s, 'A', { type: 'play', card: 's1', target: 'B' }); act(s, 'A', { type: 'play', card: 's2', target: 'B' });
  assert.strictEqual(G.act(s, 'A', { type: 'play', card: 's3', target: 'B' }), 'One Sword a turn');
  assert.strictEqual(F(s, 'B').life, F(s, 'B').max - 1, 'twin: two swords, one blocked, one hit');
  // trident: one Shield is not enough (and is kept)
  turnTo(s, 'B'); act(s, 'B', { type: 'play', card: 's4', target: 'C' }); assert.strictEqual(F(s, 'C').hand.length, 0, 'two shields used');
  F(s, 'B').hand = ['s6']; F(s, 'B').swords = 0; F(s, 'C').hand = ['h7']; act(s, 'B', { type: 'play', card: 's6', target: 'C' });
  assert.strictEqual(F(s, 'C').life, F(s, 'C').max - 1); assert.deepStrictEqual(F(s, 'C').hand, ['h7']);
  // tamer: lions skip; medic: bread heals 2
  turnTo(s, 'A'); F(s, 'A').hand = ['l2']; const cl = F(s, 'C').life; act(s, 'A', { type: 'play', card: 'l2' }); assert.strictEqual(F(s, 'C').life, cl); assert.deepStrictEqual(F(s, 'C').hand, ['h7']);
  F(s, 'D').life = 1; turnTo(s, 'D'); act(s, 'D', { type: 'play', card: 'b1' }); assert.strictEqual(F(s, 'D').life, 3);
  // thief: a sword that lands takes a card
  turnTo(s, 'F'); F(s, 'A').hand = ['b3']; act(s, 'F', { type: 'play', card: 's5', target: 'A' }); assert.deepStrictEqual(F(s, 'F').hand, ['b3']); assert.deepStrictEqual(F(s, 'A').hand, []);
}
{ const s = room(4); allSeen(s); rig(s, ['rebel', 'emp', 'guard', 'rebel'], ['veteran', 'brute', 'archer', 'chariot'], [[], [], [], []]);
  turnTo(s, 'D'); act(s, 'D', { type: 'end' }); assert.strictEqual(s.td.turn, 'A'); assert.strictEqual(F(s, 'A').hand.length, 3, 'veteran draws 3');
  assert.strictEqual(F(s, 'B').max, 4 + G.EMP_BONUS[4], 'brute +1'); }
ok('heroes: Twin Blades two Swords, Trident needs two Shields, Lion Tamer, Medic, Pickpocket, Veteran draws 3, Brute +1 life (Archer, Charioteer, Hothead above; the Darling below)');

// the fall: Bread saves by itself; then the thumbs
{ const s = room(5); allSeen(s); rig(s, ['emp', 'guard', 'rebel', 'rebel', 'usurper'], ['brute', 'medic', 'twin', 'archer', 'veteran'], [['s1'], ['b1', 'b2'], [], [], []]);
  turnTo(s, 'A'); F(s, 'B').life = 1; act(s, 'A', { type: 'play', card: 's1', target: 'B' });
  assert.strictEqual(s.td.stage, 'turn'); assert.strictEqual(F(s, 'B').life, 2, 'medic eats one bread for 2'); assert.deepStrictEqual(F(s, 'B').hand, ['b2']);
}
{ // spared: more ups than downs, back on 1, once a game; then out on the second fall
  const s = room(5); allSeen(s); rig(s, ['emp', 'guard', 'rebel', 'rebel', 'usurper'], ['brute', 'medic', 'twin', 'archer', 'veteran'], [[], [], ['s1', 's2', 's3'], [], []]);
  turnTo(s, 'C'); F(s, 'B').life = 1; act(s, 'C', { type: 'play', card: 's1', target: 'B' });
  assert.strictEqual(s.td.stage, 'thumbs'); assert.deepStrictEqual(G.needed(s).sort(), ['A', 'C', 'D', 'F']);
  ['A', 'F', 'D'].forEach(x => act(s, x, { type: 'thumb', up: true })); act(s, 'C', { type: 'thumb', up: false });
  assert(s.td.beat); assert.deepStrictEqual(G.needed(s), []); assert.strictEqual(G.act(s, 'C', { type: 'end' }), 'One moment');
  run(s); assert.strictEqual(s.td.stage, 'verdict'); assert(s.td.verdict.spared); assert.strictEqual(F(s, 'B').life, 1);
  const v = G.view(s, 'D'); assert.strictEqual(v.players.find(p => p.name === 'A').thumb, true); assert.strictEqual(v.verdict.ups, 3); assert.strictEqual(v.verdict.role, null);
  assert.strictEqual(v.players.find(p => p.name === 'B').role, null, 'spared: the role stays hidden');
  run(s); assert.strictEqual(s.td.stage, 'turn'); assert.strictEqual(s.td.turn, 'C');
  F(s, 'C').swords = 0; act(s, 'C', { type: 'play', card: 's2', target: 'B' });
  assert.strictEqual(s.td.stage, 'verdict', 'second fall: no vote'); assert(!s.td.verdict.voted); assert(F(s, 'B').out); assert.strictEqual(G.view(s, 'D').players.find(p => p.name === 'B').role, 'guard');
  run(s); assert.strictEqual(s.td.stage, 'turn');
  // the fallen don't play: B's turn is skipped
  act(s, 'C', { type: 'end' }); assert.strictEqual(s.td.turn, 'D'); act(s, 'D', { type: 'end' }); act(s, 'F', { type: 'end' }); assert.strictEqual(s.td.turn, 'A'); act(s, 'A', { type: 'end' }); assert.strictEqual(s.td.turn, 'C');
}
{ // a tie spares; the Darling: twice, back on 2; missing thumbs at zero count down; the stands vote too
  const s = room(5); allSeen(s); rig(s, ['emp', 'guard', 'rebel', 'rebel', 'usurper'], ['brute', 'fav', 'twin', 'archer', 'veteran'], [['s1', 's2', 's3'], [], [], [], ['s9']]);
  turnTo(s, 'A'); F(s, 'B').life = 1;
  F(s, 'A').hero = 'twin';
  act(s, 'A', { type: 'play', card: 's1', target: 'B' }); act(s, 'A', { type: 'thumb', up: true }); act(s, 'C', { type: 'thumb', up: false });
  run(s); assert.strictEqual(s.td.verdict.downs.length, 3, 'missing thumbs count down'); assert(!s.td.verdict.spared);
  run(s);
  const s2 = room(5); allSeen(s2); rig(s2, ['emp', 'guard', 'rebel', 'rebel', 'usurper'], ['twin', 'fav', 'brute', 'archer', 'veteran'], [['s1', 's2'], [], [], [], []]);
  turnTo(s2, 'A'); F(s2, 'B').life = 1; act(s2, 'A', { type: 'play', card: 's1', target: 'B' });
  ['A', 'C'].forEach(x => act(s2, x, { type: 'thumb', up: true })); ['D', 'F'].forEach(x => act(s2, x, { type: 'thumb', up: false })); run(s2);
  assert(s2.td.verdict.spared && s2.td.verdict.fav, 'a tie spares'); assert.strictEqual(F(s2, 'B').life, 2, 'darling: back on 2'); run(s2);
  F(s2, 'B').life = 1; act(s2, 'A', { type: 'play', card: 's2', target: 'B' }); assert.strictEqual(s2.td.stage, 'thumbs', 'darling: a second vote');
  ['A', 'C', 'D'].forEach(x => act(s2, x, { type: 'thumb', up: false })); act(s2, 'F', { type: 'thumb', up: true }); run(s2); assert(F(s2, 'B').out);
  run(s2);
  // the stands vote: B (out) is a voter on the next fall
  F(s2, 'C').life = 1; F(s2, 'A').hand = ['s7']; F(s2, 'A').swords = 0; act(s2, 'A', { type: 'play', card: 's7', target: 'C' });
  assert(G.needed(s2).indexOf('B') >= 0);
  const s3 = room(5, { thumbs: 0 }); allSeen(s3); rig(s3, ['emp', 'guard', 'rebel', 'rebel', 'usurper'], ['brute', 'medic', 'twin', 'archer', 'veteran'], [['s1'], [], [], [], []]);
  turnTo(s3, 'A'); F(s3, 'B').life = 1; act(s3, 'A', { type: 'play', card: 's1', target: 'B' }); assert.strictEqual(s3.td.stage, 'verdict'); assert(F(s3, 'B').out);
}
{ // Lions can fell two at once: one vote each, in seat order; the turn clock waits
  const s = room(6); allSeen(s); rig(s, ['emp', 'guard', 'rebel', 'rebel', 'rebel', 'usurper'], ['brute', 'medic', 'twin', 'archer', 'veteran', 'thief'], [[], [], ['l1'], [], [], []]);
  turnTo(s, 'C'); F(s, 'D').life = 1; F(s, 'F').life = 1; act(s, 'C', { type: 'play', card: 'l1' });
  assert.strictEqual(s.td.fallen, 'D'); assert.deepStrictEqual(s.td.falls, ['D', 'F']);
  run(s); run(s); assert.strictEqual(s.td.fallen, 'F'); assert.strictEqual(s.td.stage, 'thumbs'); run(s); run(s); assert.strictEqual(s.td.stage, 'turn'); assert.strictEqual(s.td.turn, 'C');
  assert(s.td.deadline - Date.now() >= 4000);
}
ok('the fall: Bread saves by itself; the thumbs (secret, the fallen can’t vote, the stands can, missing = down, a tie spares), spared on 1 once, the Darling twice and on 2; out turns the role over; two falls go one at a time; the crowd vote can be turned off');

// the showdown and the three ways to win
{ const s = room(5); allSeen(s); rig(s, ['emp', 'guard', 'rebel', 'rebel', 'usurper'], ['brute', 'medic', 'twin', 'archer', 'veteran'], [['s1'], [], [], [], ['h1', 'h2']]);
  ['B', 'C', 'D'].forEach(x => { F(s, x).out = true; s.td.order.push(x); });
  turnTo(s, 'A'); act(s, 'A', { type: 'play', card: 's1', target: 'F' }); assert.strictEqual(F(s, 'F').life, F(s, 'F').max - 1, 'showdown: shields stop working'); assert.deepStrictEqual(F(s, 'F').hand, ['h1', 'h2']);
}
function endWith(roles, kill, who, by0) {
  const s = room(roles.length, { thumbs: 0 }); allSeen(s); rig(s, roles, null, roles.map(() => []));
  kill.forEach(x => { F(s, x).out = true; s.td.order.push(x); });
  const by = by0 || names(s).find(x => !F(s, x).out && x !== who); turnTo(s, by); F(s, by).hand = ['s1']; F(s, who).life = 1;
  s.td.lean = {}; F(s, by).hero = 'archer';
  act(s, by, { type: 'play', card: 's1', target: who }); run(s); return s;
}
{ let s = endWith(['emp', 'guard', 'rebel', 'rebel', 'usurper'], ['C', 'D'], 'F'); assert.strictEqual(s.td.side, 'emp'); assert.deepStrictEqual(s.td.winners, ['A', 'B']);
  s = endWith(['emp', 'guard', 'rebel', 'rebel', 'usurper'], ['B'], 'A'); assert.strictEqual(s.td.side, 'rebel'); assert.deepStrictEqual(s.td.winners.sort(), ['C', 'D'], 'rebels win, dead or alive');
  s = endWith(['emp', 'guard', 'rebel', 'rebel', 'usurper'], ['B', 'C', 'D'], 'A'); assert.strictEqual(s.td.side, 'usurper'); assert.deepStrictEqual(s.td.winners, ['F']);
  s = endWith(['emp', 'guard', 'rebel', 'rebel'], ['C'], 'D'); assert.strictEqual(s.td.side, 'emp');
  // the coup: the Usurper's own blow on the Emperor wins once the arena is small enough (8 players: 4 left after him)
  const R8 = ['emp', 'guard', 'guard', 'rebel', 'rebel', 'rebel', 'rebel', 'usurper'];
  s = endWith(R8, ['B', 'C', 'D'], 'A', 'J'); assert.strictEqual(s.td.side, 'usurper', 'coup at 8'); assert.deepStrictEqual(s.td.winners, ['J']);
  s = endWith(R8, ['B', 'C'], 'A', 'J'); assert.strictEqual(s.td.side, 'rebel', 'too many left: no coup');
  s = endWith(R8, ['B', 'C', 'D'], 'A', 'F'); assert.strictEqual(s.td.side, 'rebel', 'a Rebel blow is no coup');
  s = endWith(['emp', 'guard', 'rebel', 'rebel', 'usurper'], ['B'], 'A', 'F'); assert.strictEqual(s.td.side, 'rebel', '5 players: the coup needs one left');
  assert.strictEqual(s.phase, 'over'); assert(G.view(s, 'C').roles);
}
ok('the showdown (two left: Shields stop working); the Emperor’s side, the Rebels (dead or alive) and the Usurper (last standing) each win');

// clocks: the deal, the turn, the thumbs; no clock; leavers; the host
{ const s = room(5); run(s); assert.strictEqual(s.td.stage, 'turn'); const n = s.td.turn; run(s); assert.notStrictEqual(s.td.turn, n); assert.strictEqual(s.log.filter(l => l.k === 'thumbs.log.timeup').length, 1);
  const s2 = room(5, { turnSec: 0 }); assert.strictEqual(s2.td.deadline, null); allSeen(s2); assert.strictEqual(s2.td.deadline, null); assert.deepStrictEqual(G.due(s2), []);
  const v = G.view(s2, 'A'); assert.strictEqual(v.ms, null); }
{ const s = room(5); allSeen(s); const n = s.td.turn, nx = names(s)[(names(s).indexOf(n) + 1) % 5];
  G.kick(s, nx); act(s, n, { type: 'end' }); assert.notStrictEqual(s.td.turn, nx, 'a leaver’s turn is played by a bot at once');
  assert(s.players.find(p => p.name === nx).gone); }
{ const s = room(5); G.kick(s, 'B'); G.kick(s, 'C'); G.kick(s, 'D'); assert.strictEqual(s.phase, 'play'); G.kick(s, 'F'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.td.why, 'empty'); }
{ const s = room(5); allSeen(s); const h = names(s).find(x => x !== 'A'); assert(G.act(s, h, { type: 'endgame' })); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.td.why, 'host'); assert.strictEqual(s.td.side, null); }
{ const s = room(5); for (const t of ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping', 'ready']) assert.strictEqual(G.act(s, 'A', { type: t }), 'Not a move');
  assert(G.again(s)); act(s, 'A', { type: 'endgame' }); assert.ifError(G.again(s)); assert.strictEqual(s.phase, 'lobby'); assert.strictEqual(s.td, null); }
ok('clocks (deal, turn ends at zero, thumbs), no-clock games, leavers (a bot plays their seat at once), the last one left ends it, the host ends it, reserved types, again');

// strings
const TABLE = {}; new Function('I18N', fs.readFileSync(path.join(__dirname, '../games/thumbs/strings.js'), 'utf8'))({ add: (id, t) => { assert.strictEqual(id, 'thumbs'); Object.assign(TABLE, t); } });
Object.keys(TABLE).forEach(k => { const v = TABLE[k]; assert(typeof v === 'string' || (v && typeof v.one === 'string' && typeof v.other === 'string'), 'string ' + k); assert(!/—/.test(JSON.stringify(v)), 'no em dash in ' + k); });
const hasKey = k => Object.prototype.hasOwnProperty.call(TABLE, k);
G.HEROES.forEach(h => assert(hasKey('hero.' + h) && hasKey('skill.' + h), 'hero ' + h));
['emp', 'guard', 'rebel', 'usurper'].forEach(r => assert(hasKey('role.' + r) && hasKey('goal.' + r)));
Object.keys(G.DECK).forEach(k => assert(hasKey('card.' + k) && hasKey('cardFx.' + k)));
const logKeys = new Set();

// bot games
function botGame(n, o, g) {
  const s = room(n, o); let t = Date.now(), steps = 0;
  const leaver = g % 7 === 3 ? names(s)[g % n] : null;
  while (s.phase === 'play' && steps < 20000) {
    steps++;
    if (leaver && steps === 40 && !s.players.find(p => p.name === leaver).gone) G.kick(s, leaver);
    const need = G.needed(s);
    const lazy = s.td.deadline ? need.filter(x => (x.charCodeAt(0) + g + steps) % 23 === 0) : [];
    const n0 = need.find(x => lazy.indexOf(x) < 0);
    if (n0) { const m = G.botMove(s, n0); assert(m, 'bot has a move at ' + s.td.stage); const e = G.act(s, n0, m, t); assert.ifError(e); continue; }
    const d = G.due(s)[0]; assert(d, 'a clock while nobody can move: ' + s.td.stage); t = Math.max(t, d); assert(G.tick(s, t));
  }
  assert.strictEqual(s.phase, 'over', 'game ended (' + n + ' players, ' + steps + ' steps)');
  s.log.forEach(l => { assert(l.k && l.p && typeof l.k === 'string'); logKeys.add(l.k); });
  // cards are conserved
  const all = s.td.deck.length + s.td.discard.length + names(s).reduce((a, x) => a + F(s, x).hand.length, 0);
  assert.strictEqual(all, Object.keys(G.DECK).reduce((a, k) => a + G.DECK[k], 0));
  return s;
}
{ const NG = 1000; let turns = 0, falls = 0, spared = 0;
  for (let g = 0; g < NG; g++) { const n = 4 + (g % 5), s = botGame(n, { turnSec: [20, 30, 45, 0][g % 4], thumbs: g % 9 === 4 ? 0 : 1 }, g);
    assert(s.td.side || s.td.why === 'empty'); turns += s.td.turns; falls += s.td.kills.length; spared += names(s).filter(x => F(s, x).spared).length; }
  ok(NG + ' bot games (4–8 players, every clock, the crowd on and off, a leaver in one game of seven, lazy players timing out) all ended, cards conserved; ' +
    (turns / NG).toFixed(1) + ' turns, ' + (falls / NG).toFixed(1) + ' falls, ' + (spared / NG).toFixed(2) + ' spared a game'); }
[...logKeys].forEach(k => { assert(k.indexOf('thumbs.log.') === 0, k); assert(hasKey(k.slice('thumbs.'.length)), 'strings.js has ' + k); });
const ENG = fs.readFileSync(path.join(__dirname, '../games/thumbs/engine.js'), 'utf8');
assert(!/log\(s, '[a-z.]+', '/.test(ENG), 'log params are objects');
ok('every log key (' + logKeys.size + ' seen) is in strings.js (' + Object.keys(TABLE).length + ' strings, plain or one/other, no em dashes); logs are { k, p }');

// fairness and length: seeded bot games per table size; each side must sit in its band
{
  const NG = +(process.env.NG || 1500), lines = [], heroW = {}, heroG = {};
  const R0 = Math.random; let sd = 0x5eed;
  Math.random = () => { sd = (sd + 0x6d2b79f5) | 0; let x = Math.imul(sd ^ (sd >>> 15), 1 | sd); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const BAND = { emp: [0.38, 0.58], rebel: [0.36, 0.58], usurper: [0.05, 0.28] };
  for (let n = 4; n <= 8; n++) {
    const w = { emp: 0, rebel: 0, usurper: 0 }, T = [], mins = [];
    for (let g = 0; g < NG; g++) {
      const s = room(n, { turnSec: 30 }); let t = Date.now(); const t0 = t;
      while (s.phase === 'play') {
        const need = G.needed(s);
        // a human-ish table: 20 s a turn, 6 s a thumb, 8 s at the deal
        if (need.length) { const st = s.td.stage; t += st === 'turn' ? 20000 : st === 'thumbs' ? 6000 : 8000; need.forEach(x => { const m = G.botMove(s, x); if (m) assert.ifError(G.act(s, x, m, t)); }); if (st === 'turn') { while (s.phase === 'play' && s.td.stage === 'turn' && G.needed(s)[0] === need[0]) { const m = G.botMove(s, need[0]); if (!m) break; assert.ifError(G.act(s, need[0], m, t)); if (m.type === 'end') break; } } continue; }
        t = Math.max(t, G.due(s)[0]); G.tick(s, t);
      }
      if (s.td.side) w[s.td.side]++; T.push(s.td.turns); mins.push((t - t0) / 60000);
      names(s).forEach(x => { const h = F(s, x).hero; heroG[h] = (heroG[h] || 0) + 1; if (s.td.winners.indexOf(x) >= 0) heroW[h] = (heroW[h] || 0) + 1; });
    }
    T.sort((a, b) => a - b); mins.sort((a, b) => a - b);
    const r = k => w[k] / NG;
    lines.push('   ' + n + ' players: Emperor’s side ' + Math.round(100 * r('emp')) + '% · Rebels ' + Math.round(100 * r('rebel')) + '% · Usurper ' + (n >= 5 ? Math.round(100 * r('usurper')) + '%' : 'none') +
      '   (turns: median ' + T[NG >> 1] + '; minutes at 20 s a turn: median ' + Math.round(mins[NG >> 1]) + ', 90% under ' + Math.round(mins[Math.floor(NG * 0.9)]) + ')');
    assert(r('emp') >= BAND.emp[0] && r('emp') <= BAND.emp[1], n + ' players: emperor ' + r('emp'));
    assert(r('rebel') >= BAND.rebel[0] && r('rebel') <= BAND.rebel[1], n + ' players: rebels ' + r('rebel'));
    if (n >= 5) assert(r('usurper') >= BAND.usurper[0] && r('usurper') <= BAND.usurper[1], n + ' players: usurper ' + r('usurper'));
    assert(mins[NG >> 1] <= 16, n + ' players: median ' + mins[NG >> 1] + ' minutes');
  }
  Math.random = R0;
  ok('fairness (' + NG + ' seeded bot games per table size; Emperor’s side and Rebels within 38–58%, the Usurper 5–28%) and length (median at most 16 minutes)');
  lines.forEach(l => console.log(l));
  console.log('   heroes: ' + G.HEROES.map(h => G.HEROES && (h + ' ' + Math.round(100 * (heroW[h] || 0) / heroG[h]) + '%')).join(', '));
  G.HEROES.forEach(h => assert(heroW[h] / heroG[h] > 0.3 && heroW[h] / heroG[h] < 0.6, 'hero ' + h + ' ' + heroW[h] / heroG[h]));
}
console.log('ALL OK');
