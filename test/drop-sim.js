// node test/drop-sim.js — Dead Drop engine: seats 4–10, the rings and handlers, the deal (20 cards: 7 + 7 drops, 5 blanks,
// 1 burn), key privacy in view() at every stage, the brief (switch, take the handler's seat, ready), the dispatch (both clues
// at once, hidden until both are in, the clue check), the guess (pins, open, number + 1, blank / gift / burn, stop), the order
// that alternates each round, every way to end, clocks and timeouts, leavers, the host, again (handlers move on), string
// keys, and thousands of bot games at every size that all end, with the win rate of the ring that guesses first.
const E = require('../games/brew/engine.js');
const G = require('../games/drop/engine.js')(E);
const W = require('../games/drop/words.js');
const assert = require('assert');
const fs = require('fs'), path = require('path');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K', 'L', 'M'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'drop'; s.ddOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
const no = (s, n, m) => assert(G.act(s, n, m, Date.now()), 'refused: ' + n + ' ' + JSON.stringify(m));
const names = s => s.players.map(p => p.name);
const run = s => assert(G.tick(s, s.dd.deadline));
const T = ['fox', 'owl'];
const other = t => (t === 'fox' ? 'owl' : 'fox');
const lead = (s, t) => s.dd.lead[t];
const agent = (s, t) => s.dd.teams[t].find(n => n !== s.dd.lead[t]);
const idx = (s, k) => s.dd.key.map((x, i) => (x === k && !s.dd.open[i] ? i : -1)).filter(i => i >= 0);
const readyAll = s => { names(s).forEach(n => { if (s.dd.ready.indexOf(n) < 0 && !s.players.find(p => p.name === n).gone) act(s, n, { type: 'ready' }); }); run(s); };
// a clue that is always legal on our boards (the board never holds a theme key... but may start like one: check)
const legal = s => W.KEYS.find(k => !G.clueError(s.dd.words, s.dd.open, k, 1));
const sendBoth = (s, n) => { T.forEach(t => act(s, lead(s, t), { type: 'clue', word: legal(s), n: n || 2 })); run(s); run(s); };   // beat, reveal
const still = v => { const c = JSON.parse(JSON.stringify(v)); delete c.ms; delete c.stageAgo; delete c.beatAgo; delete c.events; return JSON.stringify(c); };

// seats 4–10
{ for (const n of [3, 11]) { const s = E.newRoom(); s.gameId = 'drop'; NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm)); if (Object.keys(s.claims).length === n) assert(G.start(s), 'refuses ' + n); } }
for (let n = 4; n <= 10; n++) { const s = room(n); assert.strictEqual(s.players.length, n); }
ok('4–10 players; 3 and 11 refused');

// the deal and the rings
for (let n = 4; n <= 10; n++) for (let r = 0; r < 40; r++) {
  const s = room(n), g = s.dd;
  assert.strictEqual(g.words.length, 20); assert.strictEqual(new Set(g.words).size, 20);
  assert.strictEqual(g.key.filter(k => k === 'fox').length, 7); assert.strictEqual(g.key.filter(k => k === 'owl').length, 7);
  assert.strictEqual(g.key.filter(k => k === 'blank').length, 5); assert.strictEqual(g.key.filter(k => k === 'burn').length, 1);
  assert(Math.abs(g.teams.fox.length - g.teams.owl.length) <= 1 && g.teams.fox.length >= 2 && g.teams.owl.length >= 2);
  assert.strictEqual(g.teams.fox.length + g.teams.owl.length, n);
  T.forEach(t => assert(g.teams[t].indexOf(g.lead[t]) >= 0));
  g.words.forEach(w => { assert(W.KEYS.indexOf(w) < 0 && W.BAN.indexOf(w) < 0 && w.length <= 10); });
  assert.strictEqual(g.stage, 'brief');
}
assert(W.WORDS.length >= 300);
ok('the deal: 20 different words (' + W.WORDS.length + ' in the list, ' + W.KEYS.length + ' themes), key 7 + 7 + 5 + 1, two rings of 2+ with a handler each');

// the brief: switch (a ring keeps two), take the handler's seat, ready
{
  const s = room(5), g = s.dd, big = g.teams.fox.length === 3 ? 'fox' : 'owl', small = other(big);
  no(s, g.teams[small][0], { type: 'switch' });                            // 2 left: refused
  const mover = g.teams[big].find(n => n !== g.lead[big]); act(s, mover, { type: 'switch' });
  assert(g.teams[small].indexOf(mover) >= 0 && g.teams[small].length === 3);
  const ld = g.lead[small]; act(s, ld, { type: 'switch' });                 // the handler switches: the seat passes on
  assert(g.teams[big].indexOf(ld) >= 0 && g.lead[small] !== ld && g.teams[small].indexOf(g.lead[small]) >= 0);
  const want = g.teams[big].find(n => n !== g.lead[big]); act(s, want, { type: 'lead' }); assert.strictEqual(g.lead[big], want);
  no(s, want, { type: 'lead' });
  names(s).slice(0, -1).forEach(n => act(s, n, { type: 'ready' })); assert.strictEqual(g.stage, 'brief'); assert(!g.beat);
  act(s, names(s).slice(-1)[0], { type: 'ready' }); assert(g.beat); no(s, names(s)[0], { type: 'ready' });
  run(s); assert.strictEqual(g.stage, 'write'); assert.strictEqual(g.round, 1);
  assert.deepStrictEqual(g.order, [g.starter, other(g.starter)]);
}
ok('the brief: switch (a ring keeps 2), the handler seat passes on a switch, take the seat, ready → beat → the dispatch');

// the clue check
{
  const s = room(4), g = s.dd; g.words = ['SNOWMAN', 'BANK', 'ICE', 'PALM'].concat(g.words.slice(4));
  const e = w => G.clueError(g.words, g.open, w, 2);
  assert.strictEqual(e('snowman'), 'board'); assert.strictEqual(e('Snow'), 'board'); assert.strictEqual(e('SNOWMEN'), 'board'); assert.strictEqual(e('banks'), 'board');
  assert.strictEqual(e('ice'), 'board'); assert.strictEqual(e('nice'), null); assert.strictEqual(e('two words'), 'one'); assert.strictEqual(e('R2D2'), 'letters');
  assert.strictEqual(e(''), 'empty'); assert.strictEqual(e('   '), 'empty'); assert.strictEqual(e('Café'), null); assert.strictEqual(e('x'.repeat(17)), 'long');
  assert.strictEqual(G.clueError(g.words, g.open, 'nice', 0), 'n'); assert.strictEqual(G.clueError(g.words, g.open, 'nice', 5), 'n'); assert.strictEqual(G.clueError(g.words, g.open, 'nice', 4), null);
  g.open[0] = g.key[0]; assert.strictEqual(e('snow'), null);                 // an opened word may be clued
}
ok('the clue check: one word, letters, ≤16, not a face-down word or one that starts like it (both ways), number 1–4');

// the dispatch: both at once, hidden until both are in; then the reveal; privacy of the key
function toWrite(n, o) { const s = room(n, o); readyAll(s); assert.strictEqual(s.dd.stage, 'write'); return s; }
{
  const s = toWrite(6), g = s.dd, F = lead(s, 'fox'), O = lead(s, 'owl'), fa = agent(s, 'fox'), oa = agent(s, 'owl');
  no(s, fa, { type: 'clue', word: legal(s), n: 2 });                         // agents don't write
  no(s, F, { type: 'clue', word: g.words[3], n: 2 });                        // a board word
  no(s, F, { type: 'clue', word: legal(s), n: 9 });
  act(s, F, { type: 'clue', word: legal(s), n: 2 }); no(s, F, { type: 'clue', word: legal(s), n: 1 });
  assert(G.view(s, F).clues.fox && !G.view(s, fa).clues.fox && !G.view(s, O).clues.fox && !G.view(s, null).clues.fox);
  assert.deepStrictEqual(G.view(s, oa).sent, { fox: true });
  assert(!g.beat); act(s, O, { type: 'clue', word: legal(s), n: 3 }); assert(g.beat);
  run(s); assert.strictEqual(g.stage, 'reveal'); assert(G.view(s, oa).clues.fox && G.view(s, null).clues.owl);
  run(s); assert.strictEqual(g.stage, 'guess'); assert.strictEqual(g.turn, g.order[0]);
  // the key: handlers see it, agents and the TV never (only the opened cards)
  [fa, oa, null].forEach(n => assert.strictEqual(G.view(s, n).key, null));
  [F, O].forEach(n => assert.deepStrictEqual(G.view(s, n).key, g.key));
  // swapping two face-down cards' kinds changes no agent's view
  const a = idx(s, 'fox')[0], b = idx(s, 'blank')[0], before = still(G.view(s, fa));
  [g.key[a], g.key[b]] = [g.key[b], g.key[a]]; assert.strictEqual(still(G.view(s, fa)), before); [g.key[a], g.key[b]] = [g.key[b], g.key[a]];
}
ok('the dispatch: handlers only, checked, once; a clue shows to its own handler only until both are in; beat; both revealed together; key privacy');

// the guess: pins, own drops go on up to n + 1, a blank or a gift ends the turn, stop after one, the order alternates
{
  const s = toWrite(6), g = s.dd; sendBoth(s, 2);
  const t = g.turn, a = agent(s, t), F = lead(s, t);
  no(s, F, { type: 'open', i: idx(s, t)[0] });                               // the handler doesn't open
  no(s, agent(s, other(t)), { type: 'open', i: idx(s, t)[0] });
  no(s, a, { type: 'stop' });                                                // stop after one
  act(s, a, { type: 'pick', i: 4 }); assert.strictEqual(G.view(s, null).picks[a], 4);
  act(s, a, { type: 'pick', i: 4 }); assert.strictEqual(G.view(s, null).picks[a], undefined);
  act(s, a, { type: 'pick', i: idx(s, t)[0] });
  const own = idx(s, t);
  act(s, a, { type: 'open', i: own[0] }); assert.strictEqual(G.view(s, null).picks[a], undefined);
  act(s, a, { type: 'open', i: own[1] }); assert.strictEqual(g.turn, t); assert(!g.beat);
  no(s, a, { type: 'open', i: own[0] });                                     // already open
  act(s, a, { type: 'open', i: own[2] }); assert(g.beat);                    // 3 = 2 + 1: the turn is over
  assert.strictEqual(g.clues[t].end, 'max'); run(s);
  const u = other(t); assert.strictEqual(g.turn, u); const b = agent(s, u);
  act(s, b, { type: 'open', i: idx(s, 'blank')[0] }); assert(g.beat); assert.strictEqual(g.clues[u].end, 'blank'); run(s);
  assert.strictEqual(g.stage, 'write'); assert.strictEqual(g.round, 2); assert.deepStrictEqual(g.order, [u, t]);
  sendBoth(s, 2); assert.strictEqual(g.turn, u);
  act(s, b, { type: 'open', i: idx(s, u)[0] }); act(s, b, { type: 'stop' }); assert.strictEqual(g.clues[u].end, 'stop'); assert.strictEqual(g.turn, t);
  act(s, a, { type: 'open', i: idx(s, u)[0] }); assert.strictEqual(g.clues[t].end, 'gift'); run(s);
  assert.strictEqual(G.view(s, null).left[u], 5); assert.strictEqual(G.view(s, null).left[t], 4);
  assert.strictEqual(g.hist.length, 4); assert.deepStrictEqual(g.hist.map(h => h.team), [t, u, u, t]);
}
ok('the guess: pins (public, toggle), own drop goes on, number + 1 ends it, blank and gift end it, stop after one; the order alternates each round');

// the ends: all drops (also by a gift), the burn, the host, everyone leaving
{
  const s = toWrite(4), g = s.dd; sendBoth(s, 4);
  const t = g.turn, a = agent(s, t); g.open = g.key.map((k, i) => (k === t && idx(s, t).indexOf(i) > 0 ? k : false));
  act(s, a, { type: 'open', i: idx(s, t)[0] }); assert(g.beat); assert.strictEqual(g.stage, 'guess'); no(s, a, { type: 'stop' });
  run(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(g.side, t); assert.strictEqual(g.why, 'drops');
  assert.deepStrictEqual(g.winners.slice().sort(), g.teams[t].slice().sort());
  assert.deepStrictEqual(G.view(s, a).key, g.key);
}
{
  const s = toWrite(4), g = s.dd; sendBoth(s, 2);
  const t = g.turn, u = other(t), a = agent(s, t); idx(s, u).slice(1).forEach(i => { g.open[i] = u; });
  act(s, a, { type: 'open', i: idx(s, u)[0] }); run(s); assert.strictEqual(g.side, u); assert.strictEqual(g.why, 'gift');
}
{
  const s = toWrite(4), g = s.dd; sendBoth(s, 2);
  const t = g.turn, a = agent(s, t); act(s, a, { type: 'open', i: idx(s, 'burn')[0] }); assert.strictEqual(g.burnBy, a); run(s);
  assert.strictEqual(g.side, other(t)); assert.strictEqual(g.why, 'burn'); assert.strictEqual(G.view(s, a).burnBy, a);
}
{ const s = toWrite(5); no(s, names(s).find(n => n !== s.host), { type: 'endgame' }); act(s, s.host, { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.dd.side, null); }
ok('the ends: the last drop (own, or a gift to the other ring), the burn (the other ring wins), the host; the deciding card lands first (a beat)');

// clocks: brief, dispatch (a clue written for whoever didn't send), guess (zero ends the turn); no clock: no deadlines
{
  const s = room(6), g = s.dd; assert(g.deadline); run(s); assert.strictEqual(g.stage, 'write');
  act(s, lead(s, 'fox'), { type: 'clue', word: legal(s), n: 1 }); run(s);
  assert.strictEqual(g.stage, 'reveal'); assert(g.clues.owl.auto && !g.clues.fox.auto); assert(!G.clueError(g.words, g.open, g.clues.owl.word, g.clues.owl.n));
  run(s); const t = g.turn; run(s); assert.strictEqual(g.clues[t].end, 'time'); assert.strictEqual(g.turn, other(t));
}
{
  const s = room(6, { clueSec: 0 }), g = s.dd; assert.strictEqual(g.deadline, null); readyAll(s); assert.strictEqual(g.deadline, null);
  T.forEach(t => act(s, lead(s, t), { type: 'clue', word: legal(s), n: 1 })); run(s); run(s); assert.strictEqual(g.stage, 'guess'); assert.strictEqual(g.deadline, null);
  assert.deepStrictEqual(G.needed(s).slice().sort(), g.teams[g.turn].filter(n => n !== g.lead[g.turn]).sort());
}
ok('clocks: brief 30 s, the dispatch (zero writes the missing clue, flagged auto), guess 60 s (zero ends the turn); clock off: nothing timed but the shows');

// leavers: the handler's seat passes on; a ring with nobody to open is played by the bots; a whole ring gone, or one player left
{
  const s = toWrite(6), g = s.dd, F = lead(s, 'fox'); G.kick(s, F); assert(g.lead.fox !== F && g.teams.fox.indexOf(g.lead.fox) >= 0);
  assert(G.needed(s).indexOf(g.lead.fox) >= 0);
}
{
  const s = toWrite(4), g = s.dd; sendBoth(s, 1); const t = g.turn, a = agent(s, t);
  G.kick(s, a); assert.deepStrictEqual(G.needed(s), [g.lead[t]]);            // the handler is the one left: they open
  act(s, g.lead[t], { type: 'open', i: idx(s, t)[0] }); assert.strictEqual(g.clues[t].opened.length, 1);
}
{
  const s = toWrite(5), g = s.dd, t = g.teams.fox.length === 2 ? 'fox' : 'owl';
  g.teams[t].forEach(n => G.kick(s, n)); run(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(g.side, other(t)); assert.strictEqual(g.why, 'gone');
}
{ const s = toWrite(4); names(s).slice(1).forEach(n => G.kick(s, n)); assert.strictEqual(s.phase, 'over'); }
ok('leavers: the handler seat passes on, a lone member opens, a ring with nobody left loses, one player left ends it');

// again: the same people keep their rings, each handler moves on
{
  const s = room(6), g = s.dd, before = JSON.parse(JSON.stringify(g.teams)), L = Object.assign({}, g.lead);
  act(s, s.host, { type: 'endgame' }); assert.ifError(G.again(s)); assert.ifError(G.start(s));
  assert.deepStrictEqual(s.dd.teams, before); T.forEach(t => { const i = before[t].indexOf(L[t]); assert.strictEqual(s.dd.lead[t], before[t][(i + 1) % before[t].length]); });
  const w1 = g.words; assert(s.dd.words.every(w => w1.indexOf(w) < 0));
}
ok('again: same rings, the handler seat moves one on, no word of the last board comes back');

// bot games: everything ends; who wins
function botGame(n, o) {
  const s = room(n, o); let t0 = Date.now(), steps = 0, guess = 0, idle = 0;
  const lazy = o && o.lazy;
  while (s.phase === 'play' && steps < 4000) {
    steps++;
    const need = G.needed(s);
    let moved = false;
    for (const nm of need) {
      if (lazy && Math.random() < lazy) continue;
      const m = G.botMove(s, nm); if (!m) continue;
      const e = G.act(s, nm, m, t0); if (e) throw new Error(n + ' ' + nm + ' ' + JSON.stringify(m) + ' ' + e + ' ' + s.dd.stage);
      moved = true; if (m.type === 'open') guess++; break;
    }
    if (!moved) { const d = G.due(s)[0]; if (d == null) { idle++; if (idle > 5) throw new Error('stuck ' + s.dd.stage); continue; } t0 = Math.max(t0, d); G.tick(s, t0); }
    if (o && o.leave && steps === 30) { const p = s.players[1]; if (!p.gone) G.kick(s, p.name); }
  }
  assert.strictEqual(s.phase, 'over', 'game ended (' + n + ')');
  return { side: s.dd.side, why: s.dd.why, starter: s.dd.starter, rounds: s.dd.round, guess, clues: s.dd.hist.length };
}
{
  let games = 0; const why = {};
  for (let r = 0; r < 300; r++) for (let n = 4; n <= 10; n++) {
    const o = { clueSec: [60, 90, 120, 0][r % 4], lazy: r % 3 === 0 ? 0.3 : 0, leave: r % 7 === 0 };
    if (!o.clueSec) o.lazy = 0;
    const x = botGame(n, o); games++; why[x.why] = (why[x.why] || 0) + 1;
  }
  ok(games + ' mixed bot games (4–10 players, every clock, lazy players, leavers) all end; endings ' + JSON.stringify(why));
}
// fairness: the ring that guesses first (round 1) against the other; seeded so every run gives the same numbers
{
  let a = 12345; const real = Math.random; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rows = [];
  let all = 0, first = 0, burn = 0, rounds = 0, opens = 0;
  for (const n of [4, 6, 8, 10]) {
    let w = 0, k = 0; const N = 1500;
    for (let r = 0; r < N; r++) { const x = botGame(n); if (x.side === x.starter) w++; if (x.why === 'burn') k++; rounds += x.rounds; opens += x.guess; all++; }
    first += w; burn += k; rows.push(n + 'p: first ring ' + Math.round(100 * w / N) + '%'); console.log('  ' + rows[rows.length - 1]);
    assert(w / N > 0.42 && w / N < 0.58, 'first-ring win rate in 42–58% at ' + n + ': ' + (w / N));
  }
  Math.random = real;
  ok('fairness (seeded, 1500 bot games a size): ' + rows.join(', ') + '; overall ' + Math.round(100 * first / all) + '%; burn ends ' + Math.round(100 * burn / all) + '%; ' + (rounds / all).toFixed(1) + ' rounds, ' + (opens / all).toFixed(1) + ' cards opened a game');
}

// strings: every log key the engine writes exists; the engine writes no prose
const TABLE = {}; new Function('I18N', fs.readFileSync(path.join(__dirname, '../games/drop/strings.js'), 'utf8'))({ add: (id, t) => { assert.strictEqual(id, 'drop'); Object.assign(TABLE, t); } });
Object.keys(TABLE).forEach(k => { const v = TABLE[k]; assert(typeof v === 'string' || (v && typeof v.one === 'string' && typeof v.other === 'string'), k); });
const hasKey = k => Object.prototype.hasOwnProperty.call(TABLE, k);
const logKeys = new Set();
for (let r = 0; r < 300; r++) { const s = room(4 + (r % 7)); const L = s.log; while (s.phase === 'play') { const need = G.needed(s); const nm = need[0]; if (nm) { const m = G.botMove(s, nm); if (m) G.act(s, nm, m, Date.now()); else G.tick(s, s.dd.deadline || Date.now()); } else G.tick(s, s.dd.deadline); if (r % 5 === 0 && s.dd && s.dd.round === 2 && !s.players[0].gone) G.kick(s, s.players[0].name); }
  s.log.forEach(l => { assert(l && typeof l.k === 'string', 'log is { k, p }'); logKeys.add(l.k); }); }
[...logKeys].forEach(k => { assert(k.indexOf('drop.log.') === 0, k); assert(hasKey(k.slice('drop.'.length)), 'strings.js has ' + k); });
for (const k of ['name', 'desc', 'team.fox', 'team.owl', 'kind.blank', 'kind.burn', 'btn.ready', 'btn.switch', 'btn.send', 'btn.open', 'btn.stop', 'clock.brief', 'clock.write', 'clock.guess', 'rules.1', 'err.board', 'err.one', 'err.letters', 'err.long', 'err.empty', 'log.left', 'log.ended', 'log.timeup']) assert(hasKey(k), 'strings.js has ' + k);
ok('every log key (' + logKeys.size + ' seen) is in strings.js (' + Object.keys(TABLE).length + ' strings, plain or one/other); logs are { k, p }');
console.log('ALL GREEN');
