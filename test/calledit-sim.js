// node test/calledit-sim.js — Called It! engine: seats 3–7, the run of rounds, the deal and trump, follow-suit legality,
// trick winners, secret calls and the reveal, scoring with the hot streak, clocks (lean / bot defaults), leavers, bots,
// and hundreds of full games that all end with the points adding up
const E = require('../games/brew/engine.js');
const G = require('../games/calledit/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'calledit'; s.ciOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m, t) => assert.ifError(G.act(s, n, m, t || Date.now()));
const P = (s, n) => s.players.find(p => p.name === n);
const run = s => G.tick(s, s.ci.deadline);                 // let a timed moment run out
const C = (suit, r) => G.card(G.SUITS.indexOf(suit) * 13 + r - 1);
const toCall = s => { assert.strictEqual(s.ci.stage, 'deal'); run(s); assert.strictEqual(s.ci.stage, 'call'); };
function callAll(s, f) { s.players.filter(p => p.dealt && !p.gone).forEach(p => { if (p.bid == null) act(s, p.name, { type: 'call', n: f ? f(p) : 0 }); }); }
const toPlay = (s, f) => { toCall(s); callAll(s, f); run(s); assert.strictEqual(s.ci.stage, 'reveal'); run(s); assert.strictEqual(s.ci.stage, 'play'); };
const turnName = s => s.players[s.ci.turn].name;
function playTurn(s) { const n = turnName(s); act(s, n, G.botMove(s, n)); }

// seats: 3–7
{ const s = E.newRoom(); s.gameId = 'calledit'; ['A', 'B'].forEach((n, i) => E.claim(s, 'c' + i, n)); assert(G.start(s)); }
{ const s = E.newRoom(); s.gameId = 'calledit'; NAMES.forEach((n, i) => E.claim(s, 'c' + i, n)); assert.strictEqual(Object.keys(s.claims).length, 8); assert(G.start(s)); }
for (let n = 3; n <= 7; n++) assert.strictEqual(room(n).players.length, n);
ok('3–7 players (2 and 8 refused)');

// the run of rounds: up to the peak and back down; the peak never needs more cards than the deck has (one left to turn)
assert.deepStrictEqual(G.roundSizes('classic', 5), [1, 2, 3, 4, 5, 4, 3, 2, 1]);
assert.deepStrictEqual(G.roundSizes('short', 4), [1, 2, 3, 4, 3, 2, 1]);
assert.deepStrictEqual(G.roundSizes('long', 7), [1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1]);
for (const len of ['short', 'classic', 'long']) for (let n = 3; n <= 7; n++) assert(Math.max(...G.roundSizes(len, n)) * n <= G.DECK - 1);
{ const s = room(4, { length: 'short' }); assert.strictEqual(s.ci.sizes.length, 7); }
ok('hand sizes rise and fall (short 7 rounds, classic 9, long 13), always with a card left to turn');

// the deal: everyone n cards, all different, the trump card is none of them, hands sorted with trumps last
for (let t = 0; t < 50; t++) {
  const n = 3 + (t % 5), s = room(n, { length: 'long' });
  for (let r = 0; r < 4; r++) { s.ci.r = r - 1; s.ci.stage = 'score'; s.ci.deadline = 1; s.players.forEach(p => { p.ready = true; }); G.tick(s, 2); }
  const g = s.ci, seen = new Set();
  s.players.forEach(p => { assert.strictEqual(p.hand.length, g.n); p.hand.forEach(c => { assert(!seen.has(c.id)); seen.add(c.id); }); });
  assert(g.trumpCard && !seen.has(g.trumpCard.id)); assert.strictEqual(g.trump, g.trumpCard.s);
  s.players.forEach(p => { const k = c => (c.s === g.trump ? 10 : c.s) * 100 + c.r; for (let i = 1; i < p.hand.length; i++) assert(k(p.hand[i - 1]) < k(p.hand[i])); });
  assert.strictEqual(g.lead, (g.dealer + 1) % n);
}
ok('the deal: n cards each, no duplicates, a turned trump card, hands sorted (trumps last), the player after the dealer leads');

// trick winners: highest of the led suit; any trump beats the led suit; the highest trump wins; off-suit never wins
{ const T = 1; const W = cs => G.trickWinner(cs.map((c, i) => ({ who: 'p' + i, c })), T).who;
  assert.strictEqual(W([C('sun', 5), C('sun', 9), C('sun', 2)]), 'p1');
  assert.strictEqual(W([C('sun', 5), C('wave', 13), C('sun', 6)]), 'p2');
  assert.strictEqual(W([C('sun', 13), C('moon', 1), C('sun', 6)]), 'p1');
  assert.strictEqual(W([C('sun', 13), C('moon', 3), C('moon', 12), C('leaf', 13)]), 'p2');
  assert.strictEqual(W([C('moon', 2), C('moon', 1), C('sun', 13)]), 'p0'); }
ok('trick winners: led suit high, trumps beat it, highest trump wins, off-suit never wins');

// follow-suit legality: must follow when able, free when void; the view says which cards and why
{ const s = room(3); toPlay(s); const g = s.ci;
  const [a, b, c] = [0, 1, 2].map(k => s.players[(g.lead + k) % 3]);
  g.n = 3; g.trump = 3; g.trumpCard = C('leaf', 1);
  a.hand = [C('sun', 4), C('moon', 7), C('wave', 2)]; b.hand = [C('sun', 9), C('sun', 3), C('moon', 13)]; c.hand = [C('moon', 2), C('wave', 11), C('leaf', 5)];
  let v = G.view(s, a.name); assert(v.myTurn); assert.strictEqual(v.help.k, 'lead'); assert.strictEqual(v.can.length, 3);
  assert(G.act(s, b.name, { type: 'play', id: b.hand[0].id }));            // not b's turn
  act(s, a.name, { type: 'play', id: C('sun', 4).id });
  v = G.view(s, b.name); assert.strictEqual(v.help.k, 'follow'); assert.strictEqual(v.help.suit, 'sun'); assert.deepStrictEqual(v.can.sort(), [C('sun', 9).id, C('sun', 3).id].sort());
  assert.strictEqual(G.act(s, b.name, { type: 'play', id: C('moon', 13).id }), 'Follow suit: play a sun');
  assert(G.act(s, b.name, { type: 'play', id: C('wave', 11).id }));         // not in hand
  act(s, b.name, { type: 'play', id: C('sun', 3).id });
  v = G.view(s, c.name); assert.strictEqual(v.help.k, 'free'); assert.strictEqual(v.help.trump, 'leaf'); assert(v.help.hasTrump); assert.strictEqual(v.can.length, 3);
  assert.strictEqual(G.view(s, a.name).can.length, 0);
  act(s, c.name, { type: 'play', id: C('leaf', 5).id });                    // trumps it
  assert(g.beat); assert.strictEqual(g.last.winner, c.name); assert.strictEqual(c.won, 1); assert.deepStrictEqual(G.needed(s), []);
  assert(G.act(s, c.name, { type: 'play', id: C('moon', 2).id }));         // nothing moves during the beat
  run(s); assert.strictEqual(turnName(s), c.name); assert.strictEqual(g.trick.length, 0); assert.strictEqual(g.trickNo, 1);
}
ok('follow suit when you can, anything when void (help: lead / follow / free + trump); a trump takes it; the winner leads');

// calls: secret until all are in (a beat), then the reveal; once each; 0..n; not during the deal
{ const s = room(4); assert(G.act(s, 'A', { type: 'call', n: 0 })); toCall(s);
  assert.strictEqual(G.act(s, 'A', { type: 'call', n: 2 }), 'Call a number from 0 to 1');
  assert(G.act(s, 'A', { type: 'call', n: -1 })); assert(G.act(s, 'A', { type: 'call', n: 0.5 }));
  act(s, 'A', { type: 'call', n: 1 }); assert(G.act(s, 'A', { type: 'call', n: 0 }));
  let v = G.view(s, 'B'); assert.strictEqual(v.players.find(p => p.name === 'A').bid, null); assert(v.players.find(p => p.name === 'A').called);
  assert.strictEqual(G.view(s, 'A').myBid, 1); assert.strictEqual(G.view(s, null).players[0].bid, null); assert.strictEqual(G.view(s, null).meter, null);
  assert.deepStrictEqual(G.needed(s).sort(), ['B', 'C', 'D']);
  ['B', 'C', 'D'].forEach(n => act(s, n, { type: 'call', n: 0 }));
  assert(s.ci.beat); assert.deepStrictEqual(G.needed(s), []); assert.strictEqual(G.view(s, 'B').players[0].bid, null);
  run(s); assert.strictEqual(s.ci.stage, 'reveal'); v = G.view(s, 'B'); assert.strictEqual(v.players.find(p => p.name === 'A').bid, 1);
  assert.deepStrictEqual(v.meter, { sum: 1, n: 1, over: 0, want: 1, left: 1 });
  assert(G.act(s, 'A', { type: 'play', id: P(s, 'A').hand[0].id }));
  run(s); assert.strictEqual(s.ci.stage, 'play'); }
ok('calls: secret, once, 0..hand size, all in → a beat, then the reveal and the meter (calls vs tricks)');

// the call clock: a missing call is the number the player leaned on, else the bot's estimate; marked auto
{ const s = room(4, { length: 'long' }); for (let i = 0; i < 3; i++) { s.ci.stage = 'score'; s.ci.deadline = 1; G.tick(s, 2); }
  toCall(s); assert.strictEqual(s.ci.n, 4); assert.strictEqual(s.ci.deadline - s.ci.stageAt, 20000);
  act(s, 'A', { type: 'lean', n: 3 }); act(s, 'B', { type: 'call', n: 2 });
  const est = G.estimate(s, P(s, 'C'));
  run(s); assert(s.ci.beat); assert.strictEqual(P(s, 'A').bid, 3); assert(P(s, 'A').autoBid); assert.strictEqual(P(s, 'B').bid, 2); assert(!P(s, 'B').autoBid);
  assert.strictEqual(P(s, 'C').bid, est); }
{ const s = room(3, { callSec: 0, playSec: 0 }); toCall(s); assert.strictEqual(s.ci.deadline, null); assert.deepStrictEqual(G.due(s), []); }
ok('call clock: leaned number, else the bot estimate; clocks off → no deadline');

// the play clock: the leaned card if it is still legal, else the bot's choice
{ const s = room(3); toPlay(s); const g = s.ci, a = s.players[g.lead];
  g.n = 2; s.players.forEach(p => { p.hand = []; }); a.hand = [C('sun', 4), C('moon', 7)];
  s.players[(g.lead + 1) % 3].hand = [C('sun', 9), C('moon', 1)]; s.players[(g.lead + 2) % 3].hand = [C('wave', 1), C('wave', 2)];
  act(s, a.name, { type: 'lean', id: C('moon', 7).id }); run(s); assert.strictEqual(g.trick[0].c.id, C('moon', 7).id); assert(g.trick[0].auto);
  const b = s.players[(g.lead + 1) % 3]; act(s, b.name, { type: 'lean', id: C('sun', 9).id }); run(s);
  assert.strictEqual(g.trick[1].c.id, C('moon', 1).id);                       // the lean (a sun) is not legal on a moon lead
}
ok('play clock: the lifted card if legal, else a legal bot card');

// scoring: hit = 10 + call + hot streak (+5 per hit in a row before, max +15); miss = 0 and the streak snaps
function forceRound(s, plan) { // plan: name → [bid, won]
  const g = s.ci; g.stage = 'play'; g.beat = null;
  s.players.forEach(p => { if (plan[p.name]) { p.bid = plan[p.name][0]; p.won = plan[p.name][1]; p.dealt = true; } });
  g.trickNo = g.n - 1; g.last = { winner: s.players[0].name, cards: [] }; g.beat = { at: 0, until: 1, then: 'trick' }; g.deadline = 1; G.tick(s, 2);
}
{ const s = room(3, { length: 'long' }); toPlay(s);
  const pts = [];
  for (let r = 0; r < 6; r++) { const b4 = P(s, 'A').score; forceRound(s, { A: [1, 1], B: [0, r % 2], C: [2, 1] }); pts.push(P(s, 'A').score - b4);
    assert.strictEqual(s.ci.stage, 'score'); assert.strictEqual(P(s, 'C').score, 0);
    s.players.forEach(p => act(s, p.name, { type: 'ready' })); assert(s.ci.beat); run(s); assert.strictEqual(s.ci.stage, 'deal'); }
  assert.deepStrictEqual(pts, [11, 16, 21, 26, 26, 26]);
  assert.strictEqual(P(s, 'A').streak, 6); assert.strictEqual(P(s, 'B').streak, 0);
  // B: hit, miss, hit, miss…: never a bonus; a snapped streak of 2+ is reported
  forceRound(s, { A: [3, 2], B: [0, 0], C: [0, 0] }); const row = s.ci.res.rows.find(x => x.name === 'A');
  assert.strictEqual(row.pts, 0); assert.strictEqual(row.snapped, 6); assert.strictEqual(P(s, 'A').streak, 0);
  const hs = s.ci.hist; assert.strictEqual(hs.length, 7);
  s.players.forEach(p => assert.strictEqual(p.score, hs.reduce((a, h) => a + (h.rows.find(x => x.name === p.name) || { pts: 0 }).pts, 0)));
}
ok('scoring: exact = 10 + call + 5 × hits-in-a-row (max +15); a miss scores 0 and snaps the streak');

// the score screen: Next (ready) for everyone, bots ready at once, the clock taps it; the last round goes straight to the end
{ const s = room(3, { length: 'short' }); toPlay(s); forceRound(s, { A: [0, 0], B: [0, 1], C: [1, 0] });
  assert.deepStrictEqual(G.needed(s).sort(), ['A', 'B', 'C']); assert.deepStrictEqual(G.botMove(s, 'A'), { type: 'ready' });
  act(s, 'A', { type: 'ready' }); assert(G.view(s, 'B').canReady); assert(!G.view(s, 'A').canReady);
  run(s); assert.strictEqual(s.ci.stage, 'deal'); assert.strictEqual(s.ci.r, 1);
  s.ci.r = s.ci.sizes.length - 1; toPlay(s); forceRound(s, { A: [0, 0], B: [0, 1], C: [1, 0] });
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.ci.stage, 'end'); assert(s.ci.winners.length >= 1); }
ok('score screen: Next per player (the clock taps it); after the last round, the end');

// the dealer moves one seat each round; the player after the dealer leads the first trick
{ const s = room(5); const d0 = s.ci.dealer; toPlay(s); forceRound(s, { A: [0, 0] }); s.players.forEach(p => act(s, p.name, { type: 'ready' })); run(s);
  assert.strictEqual(s.ci.dealer, (d0 + 1) % 5); assert.strictEqual(s.ci.lead, (d0 + 2) % 5); }
ok('the deal passes on; the next seat leads');

// leavers: during the call (the engine calls for them), on their turn (the engine plays for them), at the score screen;
// not dealt in again; the game ends when fewer than two are left
{ const s = room(4); toCall(s); ['A', 'B', 'C'].forEach(n => act(s, n, { type: 'call', n: 0 })); G.kick(s, 'D'); assert(s.ci.beat); assert(P(s, 'D').bid != null);
  run(s); run(s); assert.strictEqual(s.ci.stage, 'play'); }
{ const s = room(4, { length: 'long' }); for (let i = 0; i < 3; i++) { s.ci.stage = 'score'; s.ci.deadline = 1; G.tick(s, 2); }
  toPlay(s); const who = turnName(s); G.kick(s, who); assert.notStrictEqual(turnName(s), who); assert.strictEqual(s.ci.trick.length, 1);
  assert.deepStrictEqual(G.needed(s).indexOf(who), -1); assert(G.act(s, who, { type: 'play', id: 0 }));
  let guard = 0; while (s.ci.stage === 'play' && guard++ < 200) { if (s.ci.beat) run(s); else playTurn(s); }
  assert.strictEqual(s.ci.stage, 'score'); assert.deepStrictEqual(G.needed(s).indexOf(who), -1);
  s.players.filter(p => !p.gone).forEach(p => act(s, p.name, { type: 'ready' })); run(s);
  assert(!P(s, who).dealt); assert.strictEqual(P(s, who).hand.length, 0); assert.strictEqual(s.players.filter(p => p.dealt).length, 3);
  assert.strictEqual(s.players[s.ci.dealer].gone, false); }
{ const s = room(3); toPlay(s); forceRound(s, { A: [0, 0] }); act(s, 'A', { type: 'ready' }); act(s, 'B', { type: 'ready' }); G.kick(s, 'C'); assert(s.ci.beat);
  G.kick(s, 'B'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.ci.why, 'empty'); }
ok('leavers: called and played for at once, not waited for at Next, not dealt in again; under two players ends the game');

// the host ends it; only the host. Reserved message types are never moves
{ const s = room(4); assert(G.act(s, 'B', { type: 'endgame' })); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.ci.why, 'host'); }
{ const s = room(4); for (const t of ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping']) assert.strictEqual(G.act(s, 'A', { type: t }), 'Not a move'); }
ok('the host ends early; reserved types are not moves');

// the view never leaks: no other hand, no unrevealed call; s.turn mirrors the player on turn (the shell's "hold")
{ const s = room(5); toPlay(s); const v = G.view(s, 'A'), raw = JSON.stringify(v);
  s.players.filter(p => p.name !== 'A').forEach(p => p.hand.forEach(c => assert(!v.hand.some(h => h.id === c.id))));
  assert(!/"hand":\[\{[^\]]*\}\][^]*"hand"/.test(raw.replace(/"hand":\[[^\]]*\]/, '"hand":[]')));
  assert.strictEqual(G.view(s, null).hand.length, 0); assert.strictEqual(s.players[s.turn].name, turnName(s)); }
ok('views show only my own hand; s.turn follows the turn');

// bots: sensible calls (better than chance) and legal play; full games with timeouts and leavers all end
function playGame(n, o, f) {
  const s = room(n, o); let t = Date.now(), steps = 0;
  const leaver = f && f.leaver ? NAMES[f.leaver] : null;
  while (s.phase === 'play' && steps < 20000) {
    steps++;
    if (leaver && steps === f.leaveAt && !P(s, leaver).gone) G.kick(s, leaver);
    // card conservation inside a round
    if (s.ci.stage === 'play') { const inN = s.players.filter(p => p.dealt).length, held = s.players.reduce((a, p) => a + p.hand.length, 0);
      assert.strictEqual(held + s.ci.played.length, inN * s.ci.n); }
    const need = G.needed(s);
    const lazy = f && f.lazy ? need.filter(x => (x.charCodeAt(0) + steps) % f.lazy === 0) : [];
    const who = need.find(x => lazy.indexOf(x) < 0);
    if (who) {
      const m = (f && f.policy && f.policy(s, who)) || G.botMove(s, who); assert(m, 'bot has a move at ' + s.ci.stage);
      if (m.type === 'play') { const v = G.view(s, who); assert(v.can.indexOf(m.id) >= 0, 'bot plays a legal card'); }
      assert.ifError(G.act(s, who, m, t)); t += 300; continue;
    }
    const d = G.due(s)[0]; assert(d, 'a clock while nobody can move: ' + s.ci.stage); t = Math.max(t, d); assert(G.tick(s, t));
  }
  assert.strictEqual(s.phase, 'over', 'game ended');
  return { s, ms: t };
}
{ let games = 0, hits = 0, rounds = 0, rHits = 0, rRounds = 0, over = 0, under = 0, exact = 0, best = 0;
  const wins = {}, seats = {};
  const randomCaller = (s, who) => (s.ci.stage === 'call' ? { type: 'call', n: Math.floor(Math.random() * (s.ci.n + 1)) } : null);
  for (let g = 0; g < 300; g++) {
    const n = 3 + (g % 5), len = ['short', 'classic', 'long'][g % 3];
    const f = { lazy: g % 4 === 0 ? 9 : 0, leaver: g % 7 === 3 ? 1 : 0, leaveAt: 40 + (g % 50) };
    const { s } = playGame(n, { length: len }, f);
    games++;
    const sum = s.players.reduce((a, p) => a + p.score, 0), hsum = s.ci.hist.reduce((a, h) => a + h.rows.reduce((b, x) => b + x.pts, 0), 0);
    assert.strictEqual(sum, hsum, 'points add up to the round results');
    if (!f.leaver) assert.strictEqual(s.ci.hist.length, s.ci.sizes.length);
    s.ci.hist.forEach(h => { h.rows.forEach(x => { rounds++; if (x.hit) hits++; best = Math.max(best, x.streak); });
      const d = h.sum - h.n; if (d > 0) over++; else if (d < 0) under++; else exact++; });
    if (!f.leaver) s.players.forEach((p, i) => { const k = n + ':' + i; seats[k] = (seats[k] || 0) + 1; if (s.ci.winners.indexOf(p.name) >= 0) wins[k] = (wins[k] || 0) + 1; });
    if (g < 120) { const r = playGame(n, { length: len }, { policy: randomCaller }); r.s.ci.hist.forEach(h => h.rows.forEach(x => { rRounds++; if (x.hit) rHits++; })); }
  }
  const rate = hits / rounds, rRate = rHits / rRounds;
  ok(games + ' bot games (3–7 players, all lengths, timeouts, leavers) ended; points add up; cards conserved; every bot card legal');
  console.log('   bot call hit rate ' + Math.round(100 * rate) + '% vs random calls ' + Math.round(100 * rRate) + '%; table calls over/exact/under the tricks: ' + over + '/' + exact + '/' + under + '; longest streak ' + best);
  assert(rate > rRate + 0.15, 'bots call far better than chance');
  assert(rate > 0.4, 'bots hit at least 40% of their calls');
  assert(over > (over + under) * 0.3 && under > (over + under) * 0.3, 'the table calls over and under the tricks (the meter has tension)');
  // about 50 games per seat count here, so a seat's share swings ±13 points by chance alone; 600 games a count (pass 1)
  // came out flat within ±3 with and without the lazy (timed-out) players: read this line as noise, not balance
  for (const n of [3, 5, 7]) { const row = []; let g = 0; for (let i = 0; i < n; i++) { const k = n + ':' + i; g = seats[k] || 0; row.push(Math.round(100 * (wins[k] || 0) / (seats[k] || 1)) + '%'); } console.log('   seat wins at ' + n + ' (' + g + ' games, noisy): ' + row.join(' ')); }
}

// game length with quick humans (2 s a move) and the default clocks
for (const [n, len] of [[4, 'classic'], [7, 'classic'], [5, 'short'], [5, 'long']]) {
  const s = room(n, { length: len }); let t = Date.now(); const t0 = t;
  while (s.phase === 'play') { const need = G.needed(s); if (need.length) { const m = G.botMove(s, need[0]); assert.ifError(G.act(s, need[0], m, t)); t += m.type === 'ready' ? 1500 : 2000; continue; } t = Math.max(t, G.due(s)[0]); G.tick(s, t); }
  console.log('   ' + n + ' players, ' + len + ': about ' + Math.round((t - t0) / 60000) + ' min');
}
ok('game lengths printed');
console.log('ALL OK');
