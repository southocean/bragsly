// node test/going-sim.js — Going Gone engine: seats, coins and the catalogue, purse privacy (no phone or TV sees another
// purse or the withdrawn lots before the end), No bid / Take it / Compliments, the taker goes again, broke must take, sets
// scoring and ties, the turn clock, leavers, the host, the catch-up opener, and 1400+ bot games at 3–7 players that all
// end, with seat fairness, bots vs careless players, and game length
const E = require('../games/brew/engine.js');
const G = require('../games/going/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'going'; s.ggOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
const names = s => s.players.map(p => p.name);
const run = s => assert(G.tick(s, s.gg.deadline));                    // let a timed moment run out
const cur = s => s.players[s.gg.turn].name;
const toTurn = s => { while (s.gg.stage !== 'turn') run(s); };
// rig the block: the lot up now, the deck after it, who decides
const rig = (s, lot, deck, turn) => { s.gg.lot = lot; if (deck) s.gg.deck = deck.slice(); if (turn != null) s.gg.turn = turn; };
const coinsTotal = s => names(s).reduce((a, n) => a + s.gg.coins[n], 0) + s.gg.pot;

// seats: 3–7, coins per table, the catalogue
{ const s = E.newRoom(); s.gameId = 'going'; E.claim(s, 'c0', 'A'); E.claim(s, 'c1', 'B'); assert(G.start(s)); }
{ const s = E.newRoom(); s.gameId = 'going'; NAMES.forEach((n, i) => E.claim(s, 'c' + i, n)); assert.strictEqual(G.start(s), 'Going Gone is for 3–7 players'); }
for (let n = 3; n <= 7; n++) {
  const s = room(n); assert.strictEqual(s.players.length, n);
  names(s).forEach(x => { assert.strictEqual(s.gg.coins[x], G.COINS(n)); assert.deepStrictEqual(s.gg.lots[x], []); assert(s.gg.gift[x]); });
  assert.strictEqual(s.gg.out.length, G.OUT); assert.strictEqual(s.gg.deck.length, G.SOLD - 1); assert(s.gg.lot >= G.LOW && s.gg.lot <= G.HIGH);
  const all = s.gg.out.concat(s.gg.deck, [s.gg.lot]).sort((a, b) => a - b); assert.deepStrictEqual(all, Array.from({ length: G.HIGH - G.LOW + 1 }, (_, i) => i + G.LOW));
  assert.strictEqual(s.gg.stage, 'deal'); assert.strictEqual(G.act(s, cur(s), { type: 'pass' }), 'One moment'); run(s); assert.strictEqual(s.gg.stage, 'turn');
}
// our numbers (docs/games/going.md "Our numbers"), not No Thanks!'s 3–35 / 9 out / 11 chips
assert.deepStrictEqual([G.LOW, G.HIGH, G.OUT, G.SOLD], [5, 34, 8, 22]); assert.deepStrictEqual([3, 4, 5, 6, 7].map(G.COINS), [12, 10, 9, 8, 8]);
ok('3–7 players (2 and 8 refused); 12 coins at 3, 10 at 4, 9 at 5, 8 at 6–7; lots 5–34 with 8 withdrawn, 22 for sale; a deal beat first');

// sets scoring: a set of numbers in a row costs its lowest; delta sees extend, bridge and extend-down
{ assert.deepStrictEqual(G.sets([30, 3, 31, 5, 29, 4, 10]), [[3, 4, 5], [10], [29, 30, 31]]);
  assert.strictEqual(G.points([30, 3, 31, 5, 29, 4, 10]), 3 + 10 + 29);
  assert.strictEqual(G.points([]), 0); assert.strictEqual(G.points([35]), 35);
  assert.strictEqual(G.delta([20], 21), 0, 'extends up: free');
  assert.strictEqual(G.delta([20], 19), -1, 'extends down: the set now costs 19');
  assert.strictEqual(G.delta([20, 22], 21), -22, 'bridges two sets: 22 disappears');
  assert.strictEqual(G.delta([10], 30), 30);
}
ok('sets: numbers in a row cost only the lowest; a lot can be free, cheaper (extend down) or save a whole set (bridge)');

// privacy: my purse only; nobody (the TV included) sees another purse or the withdrawn lots before the end
{ const s = room(4); toTurn(s); s.gg.coins = { A: 11, B: 7, C: 3, D: 0 };
  const check = (v, who) => {
    v.players.forEach(p => { assert.strictEqual(p.coins, null, 'coins of ' + p.name + ' to ' + who); assert.strictEqual(p.chips, null); assert.strictEqual(p.score, null); });
    assert.strictEqual(v.out, null, 'withdrawn lots leak to ' + who);
    const j = JSON.stringify(v); s.gg.out.forEach(x => assert(!new RegExp('"out":\\[[^\\]]*\\b' + x + '\\b').test(j)));
    assert(!/"purse"|"deck"/.test(j), 'no deck or purse field');
    v.events.forEach(e => assert(!('coins' in e) && !('chips' in e) && !('forced' in e), 'event leaks a purse'));
  };
  names(s).forEach(n => { const v = G.view(s, n); check(v, n); assert.strictEqual(v.coins, s.gg.coins[n]); });
  const tv = G.view(s, null); check(tv, 'tv'); assert.strictEqual(tv.coins, null); assert.strictEqual(tv.cost, null); assert.strictEqual(tv.myScore, null);
  assert.strictEqual(tv.auto, null); assert.strictEqual(tv.canPass, false);
  // a pass event and its log carry the pot, never the purse
  rig(s, 20, null, 0); act(s, 'A', { type: 'pass' });
  const e = s.events[s.events.length - 1]; assert.strictEqual(e.type, 'pass'); assert.strictEqual(e.pot, 1); assert(!('coins' in e));
  assert(s.log.every(l => !('coins' in l.p) && !('c' in l.p) || l.k === 'going.log.start'));
  names(s).forEach(n => check(G.view(s, n), n)); check(G.view(s, null), 'tv');
  // the broke player's phone knows; nobody else's does
  rig(s, 20, null, 3); assert.strictEqual(G.view(s, 'D').canPass, false); assert.strictEqual(G.view(s, 'D').auto, 'take');
  assert.strictEqual(G.view(s, 'A').canPass, false); assert.strictEqual(G.view(s, 'A').auto, null);
  // lots are public: everyone sees everyone's lots, sets and points, and who still holds compliments
  s.gg.lots.B = [12, 13, 30]; const vb = G.view(s, 'C').players.find(p => p.name === 'B');
  assert.deepStrictEqual(vb.lots, [12, 13, 30]); assert.deepStrictEqual(vb.sets, [[12, 13], [30]]); assert.strictEqual(vb.points, 42); assert.strictEqual(vb.gift, true);
  // at the end every purse and the withdrawn lots come out
  act(s, 'A', { type: 'endgame' }); const ve = G.view(s, null);
  assert.deepStrictEqual(ve.out, s.gg.out); ve.players.forEach(p => assert.strictEqual(p.coins, s.gg.coins[p.name]));
}
ok('privacy: each phone sees only its own purse, the TV none, no event or log carries a purse, withdrawn lots hidden till the end');

// No bid: a coin onto the lot, the turn moves on; Take it: lot and pot to the taker, who faces the next lot
{ const s = room(3); toTurn(s); rig(s, 27, [10, 11, 12], 0); const before = coinsTotal(s);
  assert.strictEqual(G.act(s, 'B', { type: 'pass' }), 'Not your turn');
  act(s, 'A', { type: 'pass' }); assert.strictEqual(cur(s), 'B'); assert.strictEqual(s.gg.pot, 1); assert.strictEqual(s.gg.coins.A, G.COINS(3) - 1);
  act(s, 'B', { type: 'pass' }); act(s, 'C', { type: 'pass' }); assert.strictEqual(s.gg.pot, 3);
  assert(s.events.some(e => e.type === 'pass' && e.around), 'went round the room'); assert(G.view(s, 'A').around);
  assert(s.log.some(l => l.k === 'going.log.lap' && l.p.n === 3));
  act(s, 'A', { type: 'take' }); assert.strictEqual(s.gg.stage, 'took'); assert.strictEqual(s.gg.coins.A, G.COINS(3) + 2); assert.deepStrictEqual(s.gg.lots.A, [27]);
  assert.strictEqual(coinsTotal(s), before);
  assert.strictEqual(G.act(s, 'A', { type: 'pass' }), 'One moment'); assert.deepStrictEqual(G.needed(s), []);
  assert.strictEqual(s.gg.deadline - s.gg.stageAt, G.TAKE_MS);
  run(s); assert.strictEqual(s.gg.lot, 10); assert.strictEqual(s.gg.pot, 0); assert.strictEqual(cur(s), 'A', 'the taker faces the next lot');
  assert.deepStrictEqual(G.view(s, 'B').last, { i: 1, lot: 27, pot: 3, to: 'A', by: 'A', how: 'take', delta: 27, passes: 3 });
  assert(s.log.some(l => l.k === 'going.log.take' && l.p.lot === 27 && l.p.n === 3));
}
ok('No bid puts a coin on the lot and moves on; Take it collects lot and pot, a beat, then the taker faces the next lot');

// broke: no coins means you must take; the view says so
{ const s = room(3); toTurn(s); rig(s, 33, [5], 1); s.gg.coins.B = 0;
  assert.strictEqual(G.act(s, 'B', { type: 'pass' }), 'No coins left: take it');
  assert.strictEqual(G.view(s, 'B').canPass, false); assert.strictEqual(G.view(s, 'B').canTake, true);
  act(s, 'B', { type: 'take' }); assert.deepStrictEqual(s.gg.lots.B, [33]); }
ok('an empty purse must take');

// COMPLIMENTS: once a game, send the lot and its pot to someone at the table; they face the next lot
{ const s = room(4); toTurn(s); rig(s, 34, [8, 9], 0); s.gg.lots.C = [3, 4];
  act(s, 'A', { type: 'pass' }); act(s, 'B', { type: 'pass' }); assert.strictEqual(cur(s), 'C');
  assert.strictEqual(G.act(s, 'C', { type: 'gift', to: 'C' }), 'Pick someone at the table');
  assert.strictEqual(G.act(s, 'C', { type: 'gift', to: 'Z' }), 'Pick someone at the table');
  assert(G.view(s, 'C').canGift); assert(!G.view(s, 'A').canGift);
  act(s, 'C', { type: 'gift', to: 'A' });
  assert.deepStrictEqual(s.gg.lots.A, [34]); assert.strictEqual(s.gg.coins.A, G.COINS(4) + 1); assert.strictEqual(s.gg.coins.C, G.COINS(4));
  assert.strictEqual(s.gg.gift.C, false); assert.strictEqual(G.view(s, 'B').players.find(p => p.name === 'C').gift, false);
  assert.strictEqual(s.gg.stage, 'took'); assert.strictEqual(s.gg.deadline - s.gg.stageAt, G.GIFT_MS);
  const e = s.events[s.events.length - 1]; assert.deepStrictEqual([e.type, e.who, e.to, e.lot, e.pot, e.delta], ['gift', 'C', 'A', 34, 2, 34]);
  assert(s.log.some(l => l.k === 'going.log.gift' && l.p.to === 'A' && l.p.n === 2));
  run(s); assert.strictEqual(cur(s), 'A', 'the receiver faces the next lot'); assert.strictEqual(s.gg.lot, 8);
  act(s, 'A', { type: 'pass' }); act(s, 'B', { type: 'pass' });
  assert.strictEqual(G.act(s, 'C', { type: 'gift', to: 'B' }), 'Compliments already sent'); assert(!G.view(s, 'C').canGift);
  // even an empty purse can send it (a lifeline), and the clock never sends it for you
  s.gg.coins.C = 0; act(s, 'C', { type: 'take' }); run(s); s.gg.lots.D = [7]; s.gg.coins.D = 0; s.gg.turn = 3;
  assert.strictEqual(G.autoMove(s, 'D').type, 'take'); act(s, 'D', { type: 'gift', to: 'B' }); assert.deepStrictEqual(s.gg.lots.B, [9]);
  assert.strictEqual(s.gg.stage, 'fin', 'the last lot sent ends the sale');
  run(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.gg.why, 'sold');
  assert.strictEqual(s.gg.hist.filter(h => h.how === 'gift').length, 2);
}
ok('compliments: once a game, lot and pot to a rival (not yourself, not a stranger); a longer beat; the receiver goes next; usable when broke');

// the turn clock: at zero No bid, or Take it when broke or when the pot covers what the lot adds; off at 0
{ const s = room(3, { turnSec: 10 }); toTurn(s); rig(s, 30, [6, 7, 8], 0); s.gg.deadline = s.gg.stageAt + 10000;
  assert.strictEqual(G.view(s, 'A').auto, 'pass'); run(s); assert.strictEqual(s.gg.pot, 1); assert.strictEqual(cur(s), 'B');
  assert(s.log.some(l => l.k === 'going.log.autopass')); assert.strictEqual(s.gg.stats.A.timeouts, 1);
  assert.strictEqual(s.gg.deadline - s.gg.stageAt, 10000);
  s.gg.lots.B = [29]; assert.strictEqual(G.view(s, 'B').cost, -1); assert.strictEqual(G.view(s, 'B').auto, 'take');   // 30 next to 29, a coin on it
  run(s); assert.deepStrictEqual(s.gg.lots.B, [29, 30]); assert(s.log.some(l => l.k === 'going.log.autotake'));
  run(s); assert.strictEqual(cur(s), 'B'); s.gg.coins.B = 0; run(s); assert.deepStrictEqual(s.gg.lots.B, [6, 29, 30]);
  assert(s.events.every(e => e.type !== 'gift'));
}
{ const s = room(3, { turnSec: 0 }); toTurn(s); assert.strictEqual(s.gg.deadline, null); assert.deepStrictEqual(G.due(s), []); assert.strictEqual(G.tick(s, Date.now() + 1e9), false);
  assert.deepStrictEqual(G.needed(s), [cur(s)]); assert.strictEqual(G.view(s, cur(s)).auto, null); }
ok('the turn clock: No bid at zero, or Take it when broke or when the lot is free; never compliments; off at 0');

// the peek: what taking the lot does to my bill now, pot included; off in the lobby = no peek; wants is public
{ const s = room(3); toTurn(s); rig(s, 21, null, 0); s.gg.lots.A = [20]; s.gg.lots.B = [22]; s.gg.lots.C = [20, 22]; s.gg.pot = 4;
  assert.strictEqual(G.view(s, 'A').cost, -4); assert.strictEqual(G.view(s, 'B').cost, -5); assert.strictEqual(G.view(s, 'C').cost, -26);
  assert.deepStrictEqual(G.view(s, null).players.map(p => p.wants), [0, -1, -22]);
  const s2 = room(3, { hints: 'off' }); toTurn(s2); assert.strictEqual(G.view(s2, 'A').cost, null); assert.strictEqual(G.view(s2, 'A').hints, false);
  assert.strictEqual(G.view(s, 'B').myScore, 22 - G.COINS(3));
}
ok('the peek: my cost to take it now (sets and pot included), hidden when the lobby turns hints off; who-wants-it is public');

// the end: when the last lot goes; bill = sets − coins; lowest wins; tie → more coins; still tied → shared
{ const s = room(3); toTurn(s); rig(s, 35, [], 0);
  s.gg.lots = { A: [3, 4, 5, 20], B: [10, 11, 30], C: [6, 7] }; s.gg.coins = { A: 5, B: 2, C: 0 };
  // A 23 − 5 = 18; B 40 − 2 = 38; C takes 35: 6 + 35 − 0 = 41
  act(s, 'A', { type: 'pass' }); act(s, 'B', { type: 'pass' }); s.gg.coins.C = 0; act(s, 'C', { type: 'take' });
  assert.strictEqual(s.gg.stage, 'fin'); assert.strictEqual(s.phase, 'play', 'the last take lands first');
  run(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.gg.why, 'sold');
  // A 23 − 4 = 19; B 40 − 1 = 39; C 41 − 2 = 39 → B and C tie on bill; C has more coins (2 vs 1)
  assert.deepStrictEqual(s.players.map(p => p.score), [19, 39, 39]); assert.deepStrictEqual(s.players.map(p => p.place), [1, 3, 2]);
  assert.deepStrictEqual(s.gg.winners, ['A']); assert.strictEqual(s.ggLoser, 'B');
  assert(s.log.some(l => l.k === 'going.log.win'));
  const v = G.view(s, 'B'); assert.strictEqual(v.hist.length, 1); assert(v.stats.C.bigPot === 2);
}
{ // a full tie shares the win and the place
  const s = room(3); toTurn(s); s.gg.lots = { A: [10], B: [10], C: [30] }; s.gg.coins = { A: 3, B: 3, C: 3 }; G.act(s, 'A', { type: 'endgame' });
  assert.deepStrictEqual(s.gg.winners.sort(), ['A', 'B']); assert.deepStrictEqual(s.players.map(p => p.place), [1, 1, 3]);
  // a tie on bill goes to more coins
  const s2 = room(3); toTurn(s2); s2.gg.lots = { A: [12], B: [14], C: [30] }; s2.gg.coins = { A: 2, B: 4, C: 0 }; G.act(s2, 'A', { type: 'endgame' });
  assert.deepStrictEqual(s2.gg.winners, ['B']); assert.deepStrictEqual(s2.players.map(p => p.place), [2, 1, 3]);
  // a negative bill is fine (more coins than lots)
  const s3 = room(3); toTurn(s3); s3.gg.lots = { A: [], B: [5], C: [9] }; s3.gg.coins = { A: 11, B: 11, C: 11 }; G.act(s3, 'A', { type: 'endgame' });
  assert.strictEqual(s3.players[0].score, -11); assert.deepStrictEqual(s3.gg.winners, ['A']);
}
ok('the end: sets − coins, lowest wins, a tie goes to more coins, a full tie shares the win');

// catch-up: the last place opens the next game; a room's first game is random
{ const s = room(4); toTurn(s); s.gg.lots = { A: [3], B: [35], C: [4], D: [5] }; G.act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.ggLoser, 'B');
  assert.ifError(G.again(s)); assert.strictEqual(s.phase, 'lobby'); assert.strictEqual(s.gg, null);
  assert.ifError(G.start(s)); assert.strictEqual(cur(s), 'B'); assert.strictEqual(s.gg.opener, 1);
  const firsts = {}; for (let i = 0; i < 400; i++) { const r = room(4); firsts[cur(r)] = (firsts[cur(r)] || 0) + 1; }
  Object.values(firsts).forEach(k => assert(k > 60, 'random opener ' + JSON.stringify(firsts)));
}
ok('catch-up: last place opens the next game; the first game opens at random');

// leavers: seat, lots and coins stay; the bots play their turns at once (never compliments); can't be sent a lot; can't win
{ const s = room(4); toTurn(s); rig(s, 25, [3, 4, 5, 6], 0); G.kick(s, 'B');
  assert(s.log.some(l => l.k === 'going.log.left' && l.p.name === 'B'));
  act(s, 'A', { type: 'pass' }); assert.notStrictEqual(cur(s), 'B', 'the bots played B\'s turn at once');
  assert.strictEqual(G.act(s, 'B', { type: 'take' }), 'You are not in this game');
  assert(!G.needed(s).includes('B'));
  assert.strictEqual(G.act(s, cur(s), { type: 'gift', to: 'B' }), 'Pick someone at the table');
  assert.strictEqual(s.gg.gift.B, true, 'a leaver\'s compliments stay unsent');
  s.gg.lots.B = []; s.gg.coins.B = 40; G.act(s, 'A', { type: 'endgame' });
  assert(!s.gg.winners.includes('B')); assert.strictEqual(s.players.find(p => p.name === 'B').place, 1);
}
{ // the taker leaves during the beat: the bots face the next lot for them
  const s = room(3); toTurn(s); rig(s, 20, [21, 22], 0); act(s, 'A', { type: 'take' }); G.kick(s, 'A'); run(s);
  assert.notStrictEqual(cur(s), 'A'); assert(s.gg.lots.A.length >= 1);
}
{ const s = room(3); toTurn(s); G.kick(s, 'B'); assert.strictEqual(s.phase, 'play'); G.kick(s, 'C'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.gg.why, 'empty'); assert.deepStrictEqual(s.gg.winners, ['A']); }
{ const s = room(3); G.kick(s, 'C'); assert.strictEqual(G.kick(s, 'C'), 'Cannot remove'); }
{ // everybody but two leave: still plays to the end with bots on the empty seats
  const s = room(7); ['C', 'D', 'F', 'H', 'I'].forEach(n => G.kick(s, n)); let t = Date.now(), k = 0;
  while (s.phase === 'play' && k++ < 5000) { const need = G.needed(s); if (need.length) { assert.ifError(G.act(s, need[0], G.botMove(s, need[0]), t)); continue; } t = Math.max(t, G.due(s)[0]); G.tick(s, t); }
  assert.strictEqual(s.phase, 'over'); s.gg.winners.forEach(w => assert(['A', 'B'].includes(w)));
  ['C', 'D', 'F', 'H', 'I'].forEach(n => assert(s.gg.gift[n]));
}
ok('leavers: seats, lots and coins stay, the bots play for them at once without compliments; never a target, never a winner');

// the host ends it; only the host
{ const s = room(3); assert(G.act(s, 'B', { type: 'endgame' })); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.gg.why, 'host'); }
ok('the host ends early');

// reserved message types are never moves
{ const s = room(3); toTurn(s); for (const t of ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'bid', 'ping', 'ready', 'mark']) assert.strictEqual(G.act(s, 'A', { type: t }), 'Not a move'); }
ok('reserved message types are not moves');

// again: back to the lobby
{ const s = room(3); assert(G.again(s)); act(s, 'A', { type: 'endgame' }); assert.ifError(G.again(s)); assert.strictEqual(s.phase, 'lobby'); }
ok('again returns to the lobby');

// bots play sensibly
{ // takes a free lot (bridges its sets), passes a costly bare lot with coins in the purse
  const s = room(4); toTurn(s); rig(s, 21, null, 0); s.gg.lots.A = [20, 22];
  for (let i = 0; i < 30; i++) assert.strictEqual(G.botMove(s, 'A').type, 'take');
  rig(s, 33, null, 0); s.gg.lots.A = [5]; s.gg.pot = 0; s.gg.gift.A = false;
  for (let i = 0; i < 30; i++) assert.strictEqual(G.botMove(s, 'A').type, 'pass');
  // takes a costly lot once the pot pays for most of it
  s.gg.pot = 14; let takes = 0; for (let i = 0; i < 30; i++) if (G.botMove(s, 'A').type === 'take') takes++; assert.strictEqual(takes, 30);
  // milks a lot only it wants (lets it go round for coins) when the pot is small
  rig(s, 13, null, 0); s.gg.lots = { A: [12], B: [30], C: [31], D: [32] }; s.gg.pot = 0;
  let milks = 0; for (let i = 0; i < 50; i++) if (G.botMove(s, 'A').type === 'pass') milks++; assert(milks >= 45, 'milks ' + milks);
  // …but grabs it when a rival wants it too
  s.gg.lots.B = [14]; for (let i = 0; i < 30; i++) assert.strictEqual(G.botMove(s, 'A').type, 'take');
  // sends a bad lot with compliments to the leader it hurts, late in the sale
  const s2 = room(4); toTurn(s2); rig(s2, 34, s2.gg.deck.slice(0, 3), 0); s2.gg.sold = 12;
  s2.gg.lots = { A: [20, 21], B: [5, 6, 7], C: [33], D: [10, 25] }; s2.gg.coins.A = 2;
  let gifts = 0, toB = 0; for (let i = 0; i < 60; i++) { const m = G.botMove(s2, 'A'); if (m.type === 'gift') { gifts++; if (m.to === 'B') toB++; } }
  assert(gifts >= 20, 'gifts ' + gifts); assert.strictEqual(toB, gifts, 'aimed at the leader it hurts (C holds 33: it would help C)');
}
ok('bots take free lots and fat pots, pass costly bare lots, milk lots only they want, and aim compliments at the leader');

// a full bot run: 1400 games at 3–7 players, with timeouts, no-clock games, leavers, hints on and off
{
  const wins = {}, games = {}, perN = {}, order = {}; let ties = 0, total = 0, gifts = 0, gamesWithGift = 0;
  const NG = 1400;
  for (let g = 0; g < NG; g++) {
    const n = 3 + (g % 5), s = room(n, { turnSec: [10, 15, 25, 0][g % 4], hints: g % 2 ? 'on' : 'off' });
    const coins0 = coinsTotal(s), opener = s.gg.opener;
    let t = Date.now(), steps = 0;
    const leaver = g % 9 === 4 ? names(s)[1] : null;
    while (s.phase === 'play' && steps < 20000) {
      steps++;
      if (leaver && steps === 30 && !s.players.find(p => p.name === leaver).gone) G.kick(s, leaver);
      // conservation every step: coins never appear or vanish; every lot is in exactly one place
      assert.strictEqual(coinsTotal(s), coins0, 'coins conserved');
      const placed = [].concat(s.gg.out, s.gg.deck, s.gg.lot != null ? [s.gg.lot] : [], ...names(s).map(x => s.gg.lots[x]));
      assert.strictEqual(placed.length, G.HIGH - G.LOW + 1); assert.strictEqual(new Set(placed).size, G.HIGH - G.LOW + 1);
      names(s).forEach(x => assert(s.gg.coins[x] >= 0));
      // privacy holds in every state: no other purse in any view, the TV included
      if (steps % 5 === 0) { const v = G.view(s, steps % 10 ? names(s)[0] : null); v.players.forEach(p => assert.strictEqual(p.coins, null)); assert.strictEqual(v.out, null); }
      const need = G.needed(s);
      const lazy = s.gg.deadline ? need.filter(x => (x.charCodeAt(0) + g + s.gg.sold + s.gg.pot) % 13 === 0) : [];
      const n0 = need.find(x => lazy.indexOf(x) < 0);
      if (n0) { const m = G.botMove(s, n0); assert(m, 'bot has a move'); assert.ifError(G.act(s, n0, m, t)); continue; }
      const d = G.due(s)[0]; assert(d, 'a clock while nobody can move: ' + s.gg.stage); t = Math.max(t, d); assert(G.tick(s, t));
    }
    assert.strictEqual(s.phase, 'over', 'game ' + g + ' ended');
    assert(s.gg.why === 'sold', 'why ' + s.gg.why);
    assert.strictEqual(s.gg.hist.length, G.SOLD); assert.strictEqual(s.gg.sold, G.SOLD);
    assert(s.gg.winners.length >= 1);
    // the bill adds up
    s.players.forEach(p => assert.strictEqual(p.score, G.points(s.gg.lots[p.name]) - s.gg.coins[p.name]));
    const gg = s.gg.hist.filter(h => h.how === 'gift').length; gifts += gg; if (gg) gamesWithGift++;
    if (s.gg.winners.length > 1) ties++;
    // seat fairness only over games where nobody left (a leaver can't win, which would skew their seat)
    if (!leaver) names(s).forEach((nm, i) => {
      const k = n + ':' + i; games[k] = (games[k] || 0) + 1; if (s.gg.winners.indexOf(nm) >= 0) wins[k] = (wins[k] || 0) + 1;
      const r = n + ':' + ((i - opener + n) % n); order[r] = order[r] || [0, 0]; order[r][0]++; if (s.gg.winners.indexOf(nm) >= 0) order[r][1]++;
    });
    const pn = perN[n] || (perN[n] = { g: 0, passes: 0, score: 0, spread: 0 }); pn.g++;
    pn.passes += s.gg.hist.reduce((a, h) => a + h.passes, 0);
    const sc = s.players.map(p => p.score); pn.score += sc.reduce((a, b) => a + b, 0) / n; pn.spread += Math.max(...sc) - Math.min(...sc);
    total++;
  }
  ok(total + ' bot games (3–7 players, timeouts, no-clock games, leavers, hints on and off) all ended with ' + G.SOLD + ' lots sold; coins and lots conserved every step');
  console.log('   compliments: ' + (gifts / total).toFixed(1) + ' sent a game; ' + Math.round(100 * gamesWithGift / total) + '% of games have one; shared wins ' + Math.round(100 * ties / total) + '%');
  console.log('   No bids per lot: ' + Object.keys(perN).map(n => n + 'p ' + (perN[n].passes / perN[n].g / G.SOLD).toFixed(1)).join(', '));
  console.log('   average bill: ' + Object.keys(perN).map(n => n + 'p ' + (perN[n].score / perN[n].g).toFixed(0)).join(', ') +
    '; best-to-worst spread ' + Object.keys(perN).map(n => n + 'p ' + (perN[n].spread / perN[n].g).toFixed(0)).join(', '));
  for (let n = 3; n <= 7; n++) {
    const row = [], ord = []; for (let i = 0; i < n; i++) { const k = n + ':' + i; row.push(Math.round(100 * (wins[k] || 0) / (games[k] || 1)) + '%'); ord.push(Math.round(100 * order[k][1] / order[k][0]) + '%'); }
    console.log('   seat wins at ' + n + ': ' + row.join(' ') + ' (fair share ' + Math.round(100 / n) + '%); by order from the opener: ' + ord.join(' '));
    for (let i = 0; i < n; i++) { const w = (wins[n + ':' + i] || 0) / games[n + ':' + i]; assert(Math.abs(w - 1 / n) < 0.12, 'seat ' + i + ' at ' + n + ': ' + w); }
  }
  assert(gamesWithGift / total > 0.5, 'compliments get used');
}
// a bot among careless players (take or pass at random, a random gift now and then) wins far more than its share
function vs(n, careless, NG) {
  let botWins = 0;
  for (let g = 0; g < NG; g++) {
    const s = room(n, { turnSec: 15 }); let t = Date.now();
    while (s.phase === 'play') {
      const need = G.needed(s);
      if (need.length) { const n0 = need[0]; let m = G.botMove(s, n0); if (n0 !== 'A') m = careless(s, n0) || m; assert.ifError(G.act(s, n0, m, t)); continue; }
      t = Math.max(t, G.due(s)[0]); G.tick(s, t);
    }
    if (s.gg.winners.includes('A')) botWins++;
  }
  return botWins / NG;
}
{ const random = (s, n) => { const r = Math.random();
    if (s.gg.gift[n] && r < 0.03) { const o = names(s).filter(x => x !== n); return { type: 'gift', to: o[Math.floor(Math.random() * o.length)] }; }
    return s.gg.coins[n] > 0 && r < 0.6 ? { type: 'pass' } : { type: 'take' }; };
  const greedy = (s, n) => (s.gg.coins[n] > 0 && G.delta(s.gg.lots[n], s.gg.lot) - s.gg.pot > 0 ? { type: 'pass' } : { type: 'take' });   // the auto-clock player
  const r4 = vs(4, random, 400), g4 = vs(4, greedy, 400), r7 = vs(7, random, 300);
  assert(r4 > 0.6, 'bot vs random at 4: ' + r4); assert(r7 > 0.45, 'bot vs random at 7: ' + r7); assert(g4 > 0.25, 'bot vs clock-players at 4: ' + g4);
  ok('a bot among careless players wins ' + Math.round(100 * r4) + '% at 4 and ' + Math.round(100 * r7) + '% at 7 (fair 25% / 14%); among auto-clock players ' + Math.round(100 * g4) + '% at 4');
}
// compliments matter: a bot that uses them vs three that never do
{ let w = 0, NG = 600;
  for (let g = 0; g < NG; g++) {
    const s = room(4); let t = Date.now();
    while (s.phase === 'play') { const need = G.needed(s); if (need.length) { const n0 = need[0]; let m = G.botMove(s, n0); if (n0 !== 'A' && m.type === 'gift') m = G.think(s, n0, true); assert.ifError(G.act(s, n0, m, t)); continue; } t = Math.max(t, G.due(s)[0]); G.tick(s, t); }
    if (s.gg.winners.includes('A')) w++;
  }
  ok('a bot that sends compliments, among three that never do, wins ' + Math.round(100 * w / NG) + '% (fair share 25%)');
}
// game length: engine clock with quick players (3 s a decision) plus every beat, 60 games per size
{ const out = [];
  for (const n of [3, 5, 7]) {
    let sum = 0, dec = 0; const NG = 60;
    for (let g = 0; g < NG; g++) {
      const s = room(n); let t = Date.now(); const t0 = t;
      while (s.phase === 'play') { const need = G.needed(s); if (need.length) { assert.ifError(G.act(s, need[0], G.botMove(s, need[0]), t)); t += 3000; dec++; continue; } t = Math.max(t, G.due(s)[0]); G.tick(s, t); }
      sum += t - t0;
    }
    out.push(n + 'p ' + (sum / NG / 60000).toFixed(1) + ' min (' + Math.round(dec / NG) + ' decisions)');
  }
  ok('game length with quick players (3 s a decision; thinking and table talk come on top): ' + out.join(', '));
}
console.log('ALL OK');
