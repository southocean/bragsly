// node test/mine-sim.js — Mine! engine: the deck (every pair of discs shares exactly one symbol), the disc layouts, seats 2–10,
// the race (server time, the phone's clock credit, the settle window, near-simultaneous taps, ties), wrong taps, the card clock,
// the Showdown and the crown, the head start, leavers, the host, the view, the string table, and hundreds of bot games
const E = require('../games/brew/engine.js');
const G = require('../games/mine/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K', 'L', 'M'];
// the lobby's claim() caps seats from the registry's meta (not registered yet), so seat the table directly.
// bots: true → every seat is a bot seat (claims "bot:…"), played by tick() at its planned moment
function room(n, o, bots, keep) {
  const s = keep || E.newRoom(); s.gameId = 'mine'; s.mnOpts = Object.assign({}, o || {});
  if (!keep) NAMES.slice(0, n).forEach((nm, i) => { s.claims[nm] = bots ? 'bot:' + nm : 'c' + i; });
  assert.ifError(G.start(s));
  return s;
}
const score = (s, n) => s.players.find(p => p.name === n).score;
const run = s => G.tick(s, s.mn.deadline);                                  // let a timed stage run out
const toRace = s => { while (s.mn.stage !== 'race') run(s); return s.mn.flipAt; };
const matchSym = (s, n) => G.SYMS[G.matchOf(s.mn, s.mn.show ? s.mn.show.card : s.mn.hand[n], s.mn.centre)];
const wrongSym = (s, n) => { const g = s.mn, t = g.show ? g.show.card : g.hand[n], m = G.matchOf(g, t, g.centre); return G.SYMS[g.cards[t].find(x => x !== m)]; };
const tap = (s, n, after, ms, sym) => G.act(s, n, ms == null ? { type: 'tap', sym: sym || matchSym(s, n), c: s.mn.centre } : { type: 'tap', sym: sym || matchSym(s, n), c: s.mn.centre, ms }, s.mn.flipAt + after);
const settle = s => { assert(s.mn.settleAt, 'a settle time'); G.tick(s, s.mn.settleAt); };
// drive a game to the end: bots by tick() at their planned moments, people (if any) by botMove() at their planned time
function play(s, f) {
  let t = s.mn.stageAt, steps = 0;
  while (s.phase === 'play' && steps++ < 200000) {
    if (f) f(s, t);
    if (s.phase !== 'play') break;
    const need = G.needed(s);
    if (s.mn.stage === 'board' && need.length) { need.forEach(n => G.act(s, n, G.botMove(s, n, t), t)); continue; }
    const d = G.due(s); assert(d.length, 'a clock while nobody can move: ' + s.mn.stage);
    t = Math.max(t, Math.min(...d)); G.tick(s, t);
  }
  assert.strictEqual(s.phase, 'over', 'the game ended');
  return t;
}

/* ---------- the deck: projective planes of order 7, 5 and 4 (GF(4)) ---------- */
for (const [k, q] of [[8, 7], [6, 5], [5, 4]]) {
  const L = G.PLANES[k], N = q * q + q + 1;
  assert.strictEqual(L.length, N); let pairs = 0;
  const on = new Array(N).fill(0);
  L.forEach(l => { assert.strictEqual(l.length, q + 1); assert.strictEqual(new Set(l).size, q + 1); l.forEach(p => { assert(p >= 0 && p < N); on[p]++; }); });
  on.forEach(c => assert.strictEqual(c, q + 1, 'every symbol on q + 1 discs'));
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { assert.strictEqual(L[i].filter(x => L[j].indexOf(x) >= 0).length, 1, 'discs ' + i + ' and ' + j); pairs++; }
  // a game's deck (shuffled symbols) keeps the property; the easy deck only uses the first 31 symbols, the quick deck the first 21
  for (let t = 0; t < 20; t++) {
    const D = G.deckFor(k), g = { cards: D };
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const m = G.matchOf(g, i, j); assert(m >= 0 && D[i].indexOf(m) >= 0 && D[j].indexOf(m) >= 0); assert.strictEqual(D[i].filter(x => D[j].indexOf(x) >= 0).length, 1); }
    assert.strictEqual(new Set([].concat(...D)).size, N); assert(Math.max(...[].concat(...D)) < N);
  }
  ok('deck ' + k + ': ' + N + ' discs of ' + (q + 1) + ' symbols, every symbol on ' + (q + 1) + ' discs, all ' + pairs + ' pairs share exactly one symbol (also after 20 shuffles)');
}
assert.strictEqual(G.SYMS.length, 57); assert.strictEqual(new Set(G.SYMS).size, 57);

/* ---------- disc layouts: inside the disc, no overlaps, the same everywhere ---------- */
{ let n = 0, ratio = { calm: 0, mixed: 0, wild: 0 };
  for (const k of [8, 6, 5]) for (const style of ['calm', 'mixed', 'wild']) for (let seed = 1; seed < 40; seed++) for (let id = 0; id < ({ 8: 57, 6: 31, 5: 21 })[k]; id++) {
    const L = G.layout(id, seed * 7919, style, k); assert.strictEqual(L.length, k);
    L.forEach((a, i) => {
      assert(Math.hypot(a.x, a.y) + a.r <= 0.965, 'inside the rim'); assert(a.r > 0.12);
      if (style === 'calm') assert(a.rot >= -20 && a.rot <= 20); else assert(a.rot >= 0 && a.rot <= 360);
      for (let j = i + 1; j < L.length; j++) assert(Math.hypot(a.x - L[j].x, a.y - L[j].y) >= a.r + L[j].r + 0.03, 'no overlap');
    });
    ratio[style] = Math.max(ratio[style], Math.max(...L.map(a => a.r)) / Math.min(...L.map(a => a.r)));
    assert.deepStrictEqual(G.layout(id, seed * 7919, style, k), L); n++;
  }
  ok(n + ' disc layouts: inside the rim, gaps ≥ 0.03, deterministic; biggest/smallest ' + Object.keys(ratio).map(s => s + ' ' + ratio[s].toFixed(1)).join(', '));
}

/* ---------- seats and options ---------- */
{ const s = E.newRoom(); s.gameId = 'mine'; s.claims.A = 'c0'; assert(G.start(s)); }
{ const s = E.newRoom(); s.gameId = 'mine'; NAMES.forEach((n, i) => { s.claims[n] = 'c' + i; }); assert(G.start(s), '11 is too many'); }
for (let n = 2; n <= 10; n++) for (const k of [8, 6, 5]) {
  const s = room(n, { deck: k }), g = s.mn, N = ({ 8: 57, 6: 31, 5: 21 })[k];
  assert.strictEqual(s.players.length, n); assert.strictEqual(g.stage, 'intro');
  assert.strictEqual(g.dealt, k === 5 ? G.QUICK_PILE : Math.min(G.PILE_MAX, N - n)); assert.strictEqual(g.cards.length, N);
  const ids = s.players.map(p => g.hand[p.name]).concat(g.pile); assert.strictEqual(new Set(ids).size, ids.length, 'every disc once');
}
{ const s = room(3); assert.deepStrictEqual(G.view(s, 'A').opts, G.DEFAULTS);
  const t = room(3, { rounds: 7, deck: 9, cardSec: 5, head: 'x' }); assert.deepStrictEqual(G.view(t, 'A').opts, G.DEFAULTS, 'bad options fall back');
  const u = room(3, { rounds: 2, deck: 6, cardSec: 0, head: 0 }); toRace(u); assert.strictEqual(u.mn.cardEnd, null); assert.strictEqual(u.mn.rounds, 2); }
// the quick deck (21 discs): every round is QUICK_PILE discs at any table size; set-aside discs come back, never as the next disc,
// and every counter disc is in nobody's hand (so it shares exactly one thing with each)
for (const n of [2, 4, 6, 8, 10]) for (let gi = 0; gi < 30; gi++) {
  const s = room(n, { deck: 5, cardSec: gi % 2 ? 20 : 0 }, true); if (gi % 3 === 0) s.players.forEach(p => { s.mn.skill[p.name] = 12; });
  let prev = null, r = 0;
  play(s, (s) => { const g = s.mn; if (g.stage === 'race' && g._at !== g.idx + '/' + g.round) { g._at = g.idx + '/' + g.round;
    if (g.round !== r) { r = g.round; prev = null; }
    const hands = s.players.map(p => g.hand[p.name]); assert(hands.indexOf(g.centre) < 0, 'the counter disc is in no hand');
    hands.forEach(h => assert.strictEqual(g.cards[h].filter(x => g.cards[g.centre].indexOf(x) >= 0).length, 1));
    assert.notStrictEqual(g.centre, prev, 'never the same disc twice in a row'); prev = g.centre; } });
  assert.strictEqual(s.mn.hist.length, G.QUICK_PILE * s.mn.rounds, 'every quick round is ' + G.QUICK_PILE + ' discs');
  [1, 2, 3].forEach(rr => { const sd = s.mn.hist.filter(h => h.r === rr && h.show).map(h => h.i); sd.forEach(i => assert(i % G.QUICK_SHOW === 0 || i === G.QUICK_PILE)); });
}
ok('2–10 players, 1 and 11 refused; the long decks deal every disc once (pile = min(' + G.PILE_MAX + ', deck − players)); the quick deck plays ' + G.QUICK_PILE + ' discs a round at 2–10 players (set-aside discs reshuffled back, never twice in a row, always in no hand; Showdowns every ' + G.QUICK_SHOW + ' and the last); options checked');

/* ---------- the race: server time, the phone's credit, the settle window ---------- */
{ const s = room(3); toRace(s); const g = s.mn;
  assert.strictEqual(G.view(s, 'A').my.target, g.hand.A);
  assert.ifError(tap(s, 'A', 2000)); assert.strictEqual(g.taps.A.t, 2000); assert.strictEqual(g.settleAt, g.flipAt + 2000 + G.LAG_MS);
  assert.strictEqual(g.stage, 'race', 'not settled yet: a later packet may carry an earlier time');
  assert.ifError(tap(s, 'B', 2300)); assert.strictEqual(g.best.who, 'A');
  G.tick(s, g.settleAt - 1); assert.strictEqual(g.stage, 'race'); settle(s);
  assert.strictEqual(g.stage, 'won'); assert.strictEqual(g.res.who, 'A'); assert.strictEqual(score(s, 'A'), 1); assert.strictEqual(g.hand.A, g.res.card);
  assert.deepStrictEqual(g.res.runner, { who: 'B', gap: 300 }); assert.strictEqual(g.res.sym, G.view(s, 'C').res.sym);
  assert.ifError(tap(s, 'C', 2900)); assert.strictEqual(score(s, 'C'), 0, 'a tap on a disc that is gone is dropped quietly'); }
// near-simultaneous: B's packet arrives 15 ms after A's but its phone saw the disc 90 ms sooner: B wins
{ const s = room(3); toRace(s); const g = s.mn;
  tap(s, 'A', 2000, 1990); tap(s, 'B', 2015, 1900); assert.strictEqual(g.taps.A.t, 1990); assert.strictEqual(g.taps.B.t, 1900);
  assert.strictEqual(g.best.who, 'B'); settle(s); assert.strictEqual(g.res.who, 'B'); assert.strictEqual(g.res.runner.gap, 90); }
// an exact tie goes to the earlier packet
{ const s = room(3); toRace(s); tap(s, 'B', 2100, 2000); tap(s, 'A', 2150, 2000); settle(s); assert.strictEqual(s.mn.res.who, 'B'); }
// the credit is capped at LAG_MS; a claim slower than the server saw counts as what the server saw
{ const s = room(3); toRace(s); const g = s.mn;
  tap(s, 'A', 3000, 100); assert.strictEqual(g.taps.A.t, 3000 - G.LAG_MS, 'a phone wins back at most LAG_MS');
  tap(s, 'B', 2500, 99999); assert.strictEqual(g.taps.B.t, 2500, 'never slower than the server saw');
  tap(s, 'C', 2600, 'fast'); assert.strictEqual(g.taps.C.t, 2600, 'junk ms: server time');
  assert(g.stage === 'won', 'everyone in: settled at once'); assert.strictEqual(g.res.who, 'A'); }
// the settle never comes before a packet that could still win: random arrivals and lags, the winner is always the best time
{ for (let t = 0; t < 400; t++) {
    const n = 2 + (t % 9), s = room(n); toRace(s); const g = s.mn, sent = [];
    s.players.forEach(p => { const lag = Math.floor(Math.random() * 500), saw = 800 + Math.floor(Math.random() * 1500); sent.push({ n: p.name, at: saw + lag, ms: saw }); });
    sent.sort((a, b) => a.at - b.at);
    const settled = [];
    for (const x of sent) { if (g.stage === 'race' && g.settleAt && g.settleAt <= g.flipAt + x.at) { settle(s); } if (g.stage !== 'race') { settled.push(x); continue; } tap(s, x.n, x.at, x.ms); }
    if (g.stage === 'race') settle(s);
    const best = sent.reduce((a, b) => (b.ms < a.ms || (b.ms === a.ms && b.at < a.at) ? b : a));
    // a packet that arrives after the settle was more than LAG_MS behind the winner's time: it could never have won
    settled.forEach(x => assert(x.ms > g.res.t, 'a late packet that could have won'));
    if (!settled.length) assert.strictEqual(g.res.who, best.n);
  } }
ok('race: server receive time; a phone wins back ≤ ' + G.LAG_MS + ' ms; settles at best + ' + G.LAG_MS + ' ms or when all are in; near-simultaneous taps go to the earlier time, exact ties to the earlier packet; 400 random photo finishes all fair');

/* ---------- wrong taps ---------- */
{ const s = room(3); toRace(s); const g = s.mn;
  assert.ifError(tap(s, 'A', 1000, null, wrongSym(s, 'A'))); assert.strictEqual(g.frozen.A, g.flipAt + 1000 + G.FREEZE_MS); assert.strictEqual(g.misses.A, 1);
  assert(s.events.some(e => e.type === 'miss' && e.who === 'A'));
  assert.ifError(tap(s, 'A', 1500)); assert(!g.taps.A, 'taps during the freeze are dropped');
  assert(G.view(s, 'A', g.flipAt + 1500).my.frozen > 0);
  assert.strictEqual(tap(s, 'B', 1500, null, G.SYMS.find(k => g.cards[g.centre].indexOf(G.SYMS.indexOf(k)) < 0 && g.cards[g.hand.B].indexOf(G.SYMS.indexOf(k)) < 0)), 'Not on your discs');
  assert.strictEqual(tap(s, 'B', 1500, null, 'banana-split'), 'Not on your discs');
  assert.ifError(tap(s, 'A', 1000 + G.FREEZE_MS + 1)); assert(g.taps.A, 'after the freeze you can still win'); settle(s); assert.strictEqual(g.res.who, 'A');
  assert.strictEqual(score(s, 'A'), 1, 'a wrong tap costs time, never points'); }
// either disc: the match is on both, and tapping it on the counter disc counts the same
{ const s = room(2); toRace(s); const g = s.mn, m = G.matchOf(g, g.hand.A, g.centre); assert(g.cards[g.centre].indexOf(m) >= 0 && g.cards[g.hand.A].indexOf(m) >= 0); }
ok('wrong tap: frozen ' + G.FREEZE_MS + ' ms (taps dropped), no points lost; symbols not on your discs are refused; after the freeze you can still win');

/* ---------- the card clock and timeouts ---------- */
{ const s = room(3, { cardSec: 20 }); toRace(s); const g = s.mn;
  assert.strictEqual(g.cardEnd - g.flipAt, 20000); assert.deepStrictEqual(G.due(s), [g.cardEnd + G.GRACE_MS]);
  assert.strictEqual(G.view(s, 'A', g.flipAt + 5000).ms, 15000); assert.strictEqual(G.view(s, 'A').msTotal, 20000);
  G.tick(s, g.cardEnd + G.GRACE_MS - 1); assert.strictEqual(g.stage, 'race');
  G.tick(s, g.cardEnd + G.GRACE_MS); assert.strictEqual(g.stage, 'skip'); assert(g.res.skip && !g.res.who);
  const v = G.view(s, 'B'); assert.strictEqual(Object.keys(v.res.matches).length, 3); assert.strictEqual(v.res.matches.B, G.SYMS[G.matchOf(g, g.hand.B, g.res.card)]);
  assert(s.players.every(p => p.score === 0)); run(s); assert.strictEqual(g.stage, 'race'); assert.strictEqual(g.idx, 2); }
// a tap in the grace window still counts; after it, too late
{ const s = room(3, { cardSec: 20 }); toRace(s); tap(s, 'A', 20000 + G.GRACE_MS - 10); assert(s.mn.taps.A); tap(s, 'B', 20000 + G.GRACE_MS + 10); assert(!s.mn.taps.B);
  G.tick(s, s.mn.flipAt + 20000 + G.GRACE_MS); assert.strictEqual(s.mn.stage, 'race', 'with a tap in, the settle decides'); settle(s); assert.strictEqual(s.mn.res.who, 'A'); }
// no clock: the table waits for people (nothing due), but bots still play on
{ const s = room(3, { cardSec: 0 }); toRace(s); assert.deepStrictEqual(G.due(s), []); assert.strictEqual(G.view(s, 'A').ms, null); assert.deepStrictEqual(G.needed(s), ['A', 'B', 'C']); }
ok('card clock: at zero + ' + G.GRACE_MS + ' ms grace the disc is set aside and everyone sees their match; no clock waits for people');

/* ---------- the Showdown and the crown ---------- */
{ const s = room(3); toRace(s); const g = s.mn;
  // A takes the first discs and the crown
  for (let i = 0; i < 3; i++) { tap(s, 'A', 1500); settle(s); run(s); }
  assert.strictEqual(g.crown, 'A'); assert(s.events.some(e => e.type === 'crown' && e.who === 'A'));
  while (g.idx < 10) { tap(s, 'B', 1500); settle(s); run(s); }
  // B has 6, A 3: B took the crown on the way (a tie keeps the holder, then B passed)
  assert.strictEqual(g.crown, 'B'); assert.strictEqual(g.idx, 10); assert(g.show && g.show.crown === 'B' && g.show.card === g.hand.B);
  assert.strictEqual(G.view(s, 'C').my.target, g.hand.B, 'everyone matches the crown\'s disc'); assert.strictEqual(G.view(s, 'C').show.crown, 'B');
  assert(s.log.some(l => l.k === 'mine.log.show'));
  const bB = score(s, 'B'), bC = score(s, 'C');
  tap(s, 'C', 1200); settle(s); assert.strictEqual(g.res.stole, 'B'); assert.strictEqual(score(s, 'C') - bC, 2); assert.strictEqual(score(s, 'B') - bB, -1);
  assert.strictEqual(g.hand.C, g.res.card); run(s);
  assert(!g.show, 'never two Showdowns in a row'); }
{ const s = room(3); toRace(s); const g = s.mn; while (g.idx < 10) { tap(s, 'A', 1500); settle(s); run(s); }
  assert(g.show); const b = score(s, 'A'); tap(s, 'A', 1500); settle(s); assert.strictEqual(g.res.stole, null); assert.strictEqual(score(s, 'A') - b, 1);
  assert(s.log.some(l => l.k === 'mine.log.defend')); assert.strictEqual(s.mn.stats.A.defends, 1); }
// no crown (a tie at the top, or nobody scored): a Showdown slot plays as a normal disc; the last disc of a round is a Showdown
{ const s = room(2); toRace(s); const g = s.mn;
  tap(s, 'A', 1500); settle(s); run(s); assert.strictEqual(g.crown, 'A');
  tap(s, 'B', 1500); settle(s); run(s); assert.strictEqual(score(s, 'A'), score(s, 'B')); assert.strictEqual(g.crown, 'A', 'a tie at the top keeps the holder');
  while (g.pile.length) { tap(s, 'A', 1500); settle(s); run(s); }
  assert(g.show, 'the round\'s last disc'); assert.strictEqual(g.idx, g.dealt); }
{ const s = room(3, { cardSec: 20 }); toRace(s); const g = s.mn;
  while (g.idx < 10) { G.tick(s, g.flipAt + 20000 + G.GRACE_MS); run(s); }
  assert.strictEqual(g.crown, null); assert.strictEqual(g.show, null, 'nobody leads: the Showdown slot is a normal disc');
  tap(s, 'A', 1000); tap(s, 'B', 1100); settle(s); assert.strictEqual(g.crown, 'A'); }
ok('Showdown: every ' + G.SHOW_EVERY + 'th disc and the last of a round, everyone on the crown\'s disc; a challenger takes the disc and a point from the crown, a defence scores 1; never two in a row; ties keep the crown');

/* ---------- the head start ---------- */
{ const s = room(3); toRace(s); const g = s.mn;
  s.players[0].score = 7; s.players[1].score = 3; s.players[2].score = 2; run(s);
  // next disc: A is 5 ahead of the last → (5 − 2) × 150 = 450 ms; B is 1 ahead → 0
  tap(s, 'B', 1000); settle(s); run(s);
  assert.strictEqual(g.head.A, (7 - 2 - G.HEAD.free) * G.HEAD.per); assert.strictEqual(g.head.B, 0); assert.strictEqual(g.head.C, 0);
  const v = G.view(s, 'A'); assert.strictEqual(v.my.head, g.head.A);
  // A's phone shows the disc head ms late and reports its own time from then: A's time = head + ms
  tap(s, 'A', g.head.A + 900, 850); assert.strictEqual(g.taps.A.t, g.head.A + 850);
  // a tap that arrives before A's phone could even show the disc is dropped
  const t = room(3); toRace(t); t.players[0].score = 20; run(t); tap(t, 'B', 900); settle(t); run(t);
  assert.strictEqual(t.mn.head.A, G.HEAD.max, 'capped'); tap(t, 'A', 100); assert(!t.mn.taps.A); tap(t, 'A', G.HEAD.max + 300, 0); assert.strictEqual(t.mn.taps.A.t, G.HEAD.max);
  const u = room(3, { head: 0 }); toRace(u); u.players[0].score = 20; run(u); tap(u, 'B', 900); settle(u); run(u); assert.strictEqual(u.mn.head.A, 0, 'option off'); }
ok('head start: ' + G.HEAD.per + ' ms per point ahead of the last beyond ' + G.HEAD.free + ', at most ' + G.HEAD.max + ' ms; a tap is timed head + phone ms; the option turns it off');

/* ---------- rounds and the board ---------- */
{ const s = room(3, { rounds: 2, deck: 6 }); toRace(s); const g = s.mn;
  while (g.stage !== 'board') { if (g.stage === 'race') { tap(s, 'A', 1500); settle(s); } else run(s); }
  assert.strictEqual(g.round, 1); assert.strictEqual(score(s, 'A'), g.dealt); assert.strictEqual(g.hist[g.hist.length - 1].show, 'A', 'the last disc was a Showdown on the crown (A defended)');
  assert.deepStrictEqual(G.needed(s), ['A', 'B', 'C']); G.act(s, 'A', { type: 'ready' }); G.act(s, 'B', { type: 'ready' }); assert.strictEqual(g.stage, 'board');
  G.act(s, 'C', { type: 'ready' }, g.stageAt + 100); assert.strictEqual(g.stage, 'intro'); assert.strictEqual(g.round, 2);
  toRace(s); assert.strictEqual(G.view(s, 'A').style, 'wild');
  while (s.phase === 'play') { if (g.stage === 'race') { tap(s, 'B', 1500); settle(s); } else run(s); }
  assert.strictEqual(g.stage, 'end'); }
ok('rounds: a board between rounds (everyone taps Next, or the clock); styles calm → wild; the last round ends the game');

/* ---------- leavers, the host ---------- */
{ const s = room(4); toRace(s); const g = s.mn;
  for (let i = 0; i < 4; i++) { tap(s, 'D', 1000); settle(s); run(s); }
  assert.strictEqual(g.crown, 'D');
  assert.ifError(G.kick(s, 'D')); const d = s.players.find(p => p.name === 'D');
  assert(d.gone); assert.strictEqual(d.score, 4, 'keeps the score'); assert.strictEqual(s.players.length, 4, 'keeps the seat');
  assert.strictEqual(g.crown, null, 'a leaver cannot hold the crown'); assert.strictEqual(G.act(s, 'D', { type: 'tap', sym: 'key', c: g.centre }), 'You are not in this game');
  assert(G.due(s).length >= 1, 'a bot plays the leaver\'s seat'); assert(G.needed(s).indexOf('D') < 0);
  const pl = g.plan.D; assert(pl);
  // let the stand-in play: it may win discs, but it can never win the game
  play(s); assert(s.mn.winners.indexOf('D') < 0); }
{ const s = room(3); toRace(s); G.kick(s, 'A'); assert.strictEqual(s.phase, 'play'); G.kick(s, 'B'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.mn.why, 'empty'); assert.deepStrictEqual(s.mn.winners, ['C']); }
{ const s = room(3); toRace(s); tap(s, 'A', 1000); tap(s, 'B', 1100); G.kick(s, 'C'); assert.strictEqual(s.mn.stage, 'won', 'the leaver is not waited for'); }
{ const s = room(4); assert(G.act(s, 'B', { type: 'endgame' })); assert.ifError(G.act(s, 'A', { type: 'endgame' })); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.mn.why, 'host');
  assert(G.act(s, 'A', { type: 'tap' })); }
{ const s = room(3); toRace(s); for (const t of ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'vote', 'pick']) assert.strictEqual(G.act(s, 'A', { type: t }), 'Not a move'); }
ok('leavers keep seat and score, a slow bot plays them, they cannot win or hold the crown, nobody waits for them; under 2 players ends it; the host ends early; reserved types are not moves');

/* ---------- the view never leaks ---------- */
{ const s = room(4, {}, false); toRace(s); const g = s.mn;
  const v = G.view(s, 'A'), j = JSON.stringify(v);
  assert.strictEqual(v.res, null); assert(!j.includes('"plan"') && !j.includes('"best"') && !j.includes('settle') && !j.includes('"skill"'));
  assert.deepStrictEqual(Object.keys(v.cards).map(Number).sort((a, b) => a - b), [g.centre].concat(s.players.map(p => g.hand[p.name])).sort((a, b) => a - b));
  assert.strictEqual(v.next, null, 'the next disc only shows during a beat');
  tap(s, 'B', 1500); const v2 = G.view(s, 'A', g.flipAt + 1600); assert(v2.players[1].got); assert.strictEqual(v2.res, null);
  settle(s); const v3 = G.view(s, 'A'); assert(v3.res.who === 'B' && v3.next === g.pile[0] && v3.cards[v3.next]);
  const tv = G.view(s, null); assert.strictEqual(tv.my, null); assert(tv.cards[g.centre]); }
{ const s = room(3); const v = G.view(s, 'A'); assert.strictEqual(v.stage, 'intro'); assert.strictEqual(v.centre, null); assert(v.my.card != null); }
ok('the view: no bot plans, leader or settle time during a race; the next disc only in the beat; the TV view works');

/* ---------- the string table ---------- */
{ const T = {}; global.I18N = { add: (id, o) => { T[id] = o; } }; require('../games/mine/strings.js'); const S = T.mine; assert(S && S.name && S.desc);
  G.SYMS.forEach(k => { assert(S['sym.' + k], 'name for ' + k); assert(S['sym.' + k].length <= 12, 'short name ' + k); });
  const src = require('fs').readFileSync(require('path').join(__dirname, '../games/mine/engine.js'), 'utf8');
  const keys = new Set([...src.matchAll(/log\(s, '([a-zA-Z]+)'/g)].map(m => m[1])); assert(keys.size >= 8);
  keys.forEach(k => assert(S['log.' + k], 'log key ' + k));
  Object.values(S).forEach(v => (typeof v === 'string' ? [v] : Object.values(v)).forEach(x => assert(!/—/.test(x), 'no em dash: ' + x)));
  // every log line a game writes resolves to a string
  const s = room(5, {}, true); play(s); s.log.forEach(l => { assert(/^mine\.log\./.test(l.k)); assert(S[l.k.slice(5)], l.k); });
  ok('strings: ' + Object.keys(S).length + ' keys; every symbol named (≤ 12 letters), every engine log key present (' + [...keys].join(', ') + '), no em dashes'); }

/* ---------- bots: realistic speed and misses ---------- */
{ const by = { 8: [], 6: [], 5: [] }; let miss = 0, taps = 0;
  for (const k of [8, 6, 5]) for (let t = 0; t < 40; t++) {
    const s = room(4, { deck: k }, true);
    play(s, (s) => { const g = s.mn; if (g.stage === 'race' && g.idx && !g._seen) { g._seen = true; } if (g.stage === 'won' && g.res && g.res.t != null && g._last !== g.res.card) { g._last = g.res.card; by[k].push(g.res.t); } });
    Object.values(s.mn.stats).forEach(x => { miss += x.misses || 0; });
    taps += s.mn.hist.length;
  }
  const med = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] / 1000;
  assert(med(by[8]) > 1.3 && med(by[8]) < 3.2, 'winning time, full deck ' + med(by[8])); assert(med(by[6]) < med(by[8]), 'the easy deck is quicker'); assert(med(by[5]) < med(by[6]), 'the quick deck is quicker still');
  ok('bots: the winning tap at 4 players takes a median ' + med(by[8]).toFixed(2) + ' s (8 a disc) / ' + med(by[6]).toFixed(2) + ' s (6) / ' + med(by[5]).toFixed(2) + ' s (5); ' + (miss / taps).toFixed(2) + ' wrong taps per disc'); }

/* ---------- hundreds of bot games: every size and option, leavers; they all end and every point is accounted for ---------- */
{ const NG = 600; let shows = 0, steals = 0, skips = 0, flips = 0, crowns = 0; const wins = {}, games = {};
  for (let gi = 0; gi < NG; gi++) {
    const n = 2 + (gi % 9), o = { rounds: [2, 3, 4][gi % 3], deck: [8, 8, 6, 5][gi % 4], cardSec: [20, 30, 0][gi % 3], head: gi % 5 === 4 ? 0 : 1 };
    const s = room(n, o, true);
    s.players.forEach(p => { s.mn.skill[p.name] = 1; });                   // equal bots, for seat fairness
    if (gi % 6 === 1) s.mn.skill[s.players[0].name] = 40;                  // a dozer: never finds it in time
    if (gi % 12 === 7) s.players.forEach(p => { s.mn.skill[p.name] = 12; }); // a sleepy table: the card clock runs out now and then
    const leaver = gi % 7 === 3 && n > 2 ? s.players[n - 1].name : null, leaveAt = 5 + (gi % 30);
    let lastCrown = null;
    play(s, (s) => { if (leaver && s.mn.hist.length === leaveAt && !s.players[n - 1].gone) G.kick(s, leaver); if (s.mn.crown !== lastCrown) { if (s.mn.crown) crowns++; lastCrown = s.mn.crown; } });
    const g = s.mn, won = g.hist.filter(h => h.who).length;
    assert.strictEqual(s.players.reduce((a, p) => a + p.score, 0), won, 'every point is a won disc (steals move points, never make them)');
    s.players.forEach(p => assert(p.score >= 0));
    if (g.why !== 'empty') assert.strictEqual(g.hist.length, g.dealt * g.rounds, 'every disc of every round played');
    g.hist.forEach(h => { if (h.who) assert(h.t >= 0); if (h.stole) assert(h.show && h.show !== h.who); });
    if (o.cardSec === 0) assert(!g.hist.some(h => h.skip), 'no clock, no skips');
    const best = Math.max(...s.players.filter(p => !p.gone).map(p => p.score)); g.winners.forEach(w => assert.strictEqual(score(s, w), best));
    if (leaver) assert(g.winners.indexOf(leaver) < 0);
    shows += g.hist.filter(h => h.show).length; steals += g.hist.filter(h => h.stole).length; skips += g.hist.filter(h => h.skip).length; flips += g.hist.length;
  }
  ok(NG + ' bot games (2–10 players, 2–4 rounds, all three decks, every clock, head start on/off, dozers, leavers) all ended; points add up; ' +
    Math.round(100 * shows / flips) + '% of discs were Showdowns (' + Math.round(100 * steals / Math.max(1, shows)) + '% won by a challenger); ' + (crowns / NG).toFixed(1) + ' crown changes a game; ' + skips + ' discs set aside');
  assert(skips > 0, 'the card clock ran out somewhere');
}
// seat fairness with many games at a fixed size: no seat is favoured (equal bots; ties to the earlier packet are the only order rule)
for (const [n, NG, k] of [[2, 600, 8], [4, 800, 8], [10, 400, 8], [2, 600, 5], [4, 800, 5], [10, 400, 5]]) { const w = new Array(n).fill(0), discs = new Array(n).fill(0);
  for (let gi = 0; gi < NG; gi++) { const s = room(n, { rounds: 2, deck: k }, true); s.players.forEach(p => { s.mn.skill[p.name] = 1; }); play(s);
    s.players.forEach((p, i) => { discs[i] += p.score; if (s.mn.winners.indexOf(p.name) >= 0) w[i] += 1 / s.mn.winners.length; }); }
  const tot = discs.reduce((a, b) => a + b, 0), even = 1 / n;
  discs.forEach(d => assert(Math.abs(d / tot - even) < 0.02, 'discs by seat ' + discs));
  w.forEach(x => assert(Math.abs(x / NG - even) < 4 * Math.sqrt(even * (1 - even) / NG), 'wins by seat ' + w));
  ok('seat fairness at ' + n + ' players, ' + k + ' a disc, over ' + NG + ' games (equal bots): discs ' + discs.map(d => Math.round(100 * d / tot) + '%').join(' ') + ', wins ' + w.map(x => Math.round(100 * x / NG) + '%').join(' ')); }

/* ---------- the catch-up: one sharp player (30% faster) against three average ones ---------- */
for (const fast of [0.85, 0.7, 0.5]) { const res = {};
  for (const head of [0, 1]) { let win = 0, share = 0, gap = 0; const NG = 200;
    for (let gi = 0; gi < NG; gi++) { const s = room(4, { head }, true); s.players.forEach(p => { s.mn.skill[p.name] = 1; }); s.mn.skill.A = fast; play(s);
      if (s.mn.winners.indexOf('A') >= 0) win++; const tot = s.players.reduce((a, p) => a + p.score, 0); share += score(s, 'A') / tot;
      const others = s.players.filter(p => p.name !== 'A').map(p => p.score); gap += score(s, 'A') - Math.max(...others); }
    res[head] = { win: win / NG, share: share / NG, gap: gap / NG }; }
  assert(res[1].share < res[0].share, 'the head start narrows the sharp player\'s share'); assert(res[1].win > 0.4, 'the sharper player still usually wins');
  ok('catch-up: a ' + Math.round(100 * (1 - fast)) + '% faster player vs 3 average: wins ' + Math.round(100 * res[0].win) + '% / takes ' + Math.round(100 * res[0].share) + '% of discs / leads by ' + res[0].gap.toFixed(1) + ' without the head start; ' +
    Math.round(100 * res[1].win) + '% / ' + Math.round(100 * res[1].share) + '% / ' + res[1].gap.toFixed(1) + ' with it'); }

/* ---------- game length: the default game with bot reaction times (people are a bit slower, and talk) ---------- */
{ const out = [];
  for (const [n, k] of [[2, 8], [4, 8], [6, 8], [10, 8], [4, 6], [2, 5], [4, 5], [10, 5]]) { let tot = 0; const NG = 20;
    for (let i = 0; i < NG; i++) { const s = room(n, { deck: k }, true); const t0 = s.mn.stageAt; const t1 = play(s, (s, t) => { if (s.mn.stage === 'board') s.mn._b = 1; }); tot += t1 - t0 + 2 * 4000; }
    out.push(n + 'p' + (k === 6 ? ' easy' : k === 5 ? ' quick' : '') + ' ' + (tot / NG / 60000).toFixed(1) + ' min'); }
  ok('a default game (3 rounds, up to ' + G.PILE_MAX + ' discs each) lasts about ' + out.join(', ') + ' (boards read for 4 s)'); }
console.log('ALL OK');
