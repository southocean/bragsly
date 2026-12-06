// node test/mutiny-sim.js — Mutiny engine: seats 5–10, the deal (roles, whispers, covers), role privacy in view() at every
// stage, the captain's hat, picking and marks, the vote (hidden, final, strict majority), the third call, the watch (crew can
// only hold, hidden cards, cuts last), legs that need two cuts, the three ways to end, clocks and timeouts, leavers, the host,
// string keys, and thousands of bot games at every count that all end, with the win rate of each side by table size.
const E = require('../games/brew/engine.js');
const G = require('../games/mutiny/engine.js')(E);
const assert = require('assert');
const fs = require('fs'), path = require('path');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K', 'L', 'M'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'mutiny'; s.muOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
const names = s => s.players.map(p => p.name);
const run = s => assert(G.tick(s, s.mu.deadline));
const muts = s => names(s).filter(n => s.mu.roles[n] === 'mut');
const crew = s => names(s).filter(n => s.mu.roles[n] === 'crew');
// fix the roles: the listed players are the mutineers (whispers are dealt again to match)
function rig(s, bad) { names(s).forEach(n => { s.mu.roles[n] = bad.indexOf(n) >= 0 ? 'mut' : 'crew'; }); s.mu.whisper = {}; s.mu.cover = {}; }
const allSeen = s => { names(s).forEach(n => { if (!s.players.find(p => p.name === n).gone && s.mu.seen.indexOf(n) < 0) act(s, n, { type: 'seen' }); }); run(s); };
const propose = (s, team) => act(s, s.mu.captain, { type: 'propose', team });
const voteAll = (s, aye) => { names(s).forEach(n => { if (s.mu.votes[n] == null && !s.players.find(p => p.name === n).gone) act(s, n, { type: 'vote', aye: typeof aye === 'function' ? aye(n) : aye }); }); };
const sailAll = (s, cut) => { s.mu.team.forEach(n => { if (s.mu.cards[n] == null) act(s, n, { type: 'card', cut: !!(cut && cut(n)) }); }); };
// view without the moving parts (timers), for privacy comparisons
const still = v => { const c = JSON.parse(JSON.stringify(v)); delete c.ms; delete c.stageAgo; delete c.beatAgo; delete c.events; return JSON.stringify(c); };

// seats: 5–10
{ for (const n of [4, 11]) { const s = E.newRoom(); s.gameId = 'mutiny'; NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm)); if (Object.keys(s.claims).length === n) assert(G.start(s), 'refuses ' + n); } }
for (let n = 5; n <= 10; n++) { const s = room(n); assert.strictEqual(s.players.length, n); }
ok('5–10 players; 4 and 11 refused');

// the deal: mutineer counts, whispers (the public count; one mutineer and one crew, never yourself), covers (two crew, never yourself)
for (let n = 5; n <= 10; n++) for (let r = 0; r < 30; r++) {
  const s = room(n), m = muts(s), c = crew(s);
  assert.strictEqual(m.length, G.MUT[n]); assert.strictEqual(s.mu.stage, 'deal');
  const wh = Object.keys(s.mu.whisper); assert.strictEqual(wh.length, G.WHISPERS[n]); assert(G.WHISPERS[n] >= 1 && G.WHISPERS[n] <= c.length);
  wh.forEach(x => { const w = s.mu.whisper[x]; assert(c.indexOf(x) >= 0); assert.strictEqual(w.length, 2); assert(w.indexOf(x) < 0);
    assert.strictEqual(w.filter(y => m.indexOf(y) >= 0).length, 1); assert.strictEqual(w.filter(y => c.indexOf(y) >= 0).length, 1); });
  m.forEach(x => { const cv = s.mu.cover[x]; assert.strictEqual(cv.length, 2); assert(cv.every(y => c.indexOf(y) >= 0)); });
  assert.strictEqual(G.view(s, 'A').whisperCount, G.WHISPERS[n]);
}
{ const s = room(7, { whispers: false }); assert.deepStrictEqual(s.mu.whisper, {}); assert.deepStrictEqual(s.mu.cover, {}); assert.strictEqual(G.view(s, 'A').whisperCount, 0); }
assert(G.SIZES[5].length === 5 && [5, 6, 7, 8, 9, 10].every(n => G.SIZES[n].every(k => k >= 2 && k <= n - 1)));
ok('the deal: mutineers ' + [5, 6, 7, 8, 9, 10].map(n => G.MUT[n]).join('/') + ', whispers ' + [5, 6, 7, 8, 9, 10].map(n => G.WHISPERS[n]).join('/') + ' (one mutineer + one crew each), covers of two crew; whispers can be turned off');

// privacy: what each player sees of roles, at every stage
function privacy(s) {
  const v = n => G.view(s, n);
  muts(s).forEach(n => { const x = v(n); assert.strictEqual(x.role, 'mut'); assert.deepStrictEqual(x.mates.slice().sort(), muts(s).slice().sort()); assert.strictEqual(x.whisper, null); });
  crew(s).forEach(n => { const x = v(n); assert.strictEqual(x.role, 'crew'); assert.deepStrictEqual(x.mates, []); assert.strictEqual(x.cover, null);
    assert.deepStrictEqual(x.whisper, s.mu.whisper[n] || null); assert(x.players.every(p => p.role === null)); assert.strictEqual(x.roles, null); assert.strictEqual(x.whispers, null);
    // swap the roles of two other players (one crew, one mutineer): this crew member's view must not change
    const a = crew(s).find(y => y !== n), b = muts(s)[0];
    if (a && b) { const before = still(x), R = s.mu.roles, C = s.mu.cover, W = s.mu.whisper, Ca = s.mu.cards;
      s.mu.roles = Object.assign({}, R, { [a]: 'mut', [b]: 'crew' }); s.mu.cover = {}; s.mu.whisper = W[n] ? { [n]: W[n] } : {};
      // the cards in play follow the roles (a crew card can't be a cut): hide that too
      s.mu.cards = Object.assign({}, Ca);
      const after = still(v(n)); s.mu.roles = R; s.mu.cover = C; s.mu.whisper = W; s.mu.cards = Ca;
      assert.strictEqual(after, before, 'crew ' + n + ' learns nothing at ' + s.mu.stage); }
  });
  const sp = v(null); assert.strictEqual(sp.role, null); assert.deepStrictEqual(sp.mates, []); assert.strictEqual(sp.whisper, null); assert.strictEqual(sp.cover, null);
  assert(sp.players.every(p => p.role === null));
}
{ const s = room(7); privacy(s); allSeen(s); assert.strictEqual(s.mu.stage, 'pick'); privacy(s);
  propose(s, G.botTeam(s, s.mu.captain)); assert.strictEqual(s.mu.stage, 'vote'); privacy(s);
  // votes are secret until all are in: changing someone else's vote does not change my view
  const [x, y] = names(s); act(s, x, { type: 'vote', aye: true }); const b4 = still(G.view(s, y)); s.mu.votes[x] = false; assert.strictEqual(still(G.view(s, y)), b4); s.mu.votes[x] = true;
  assert.strictEqual(G.view(s, x).myVote, true); assert.strictEqual(G.view(s, y).myVote, null); assert(G.view(s, y).players[0].done);
  voteAll(s, true); run(s); assert.strictEqual(s.mu.stage, 'votes'); privacy(s); run(s); assert.strictEqual(s.mu.stage, 'sail'); privacy(s);
  // cards are secret: another's card is not in my view
  const t = s.mu.team, m0 = t.find(n => s.mu.roles[n] === 'mut'), c0 = names(s).find(n => s.mu.roles[n] === 'crew' && n !== m0);
  if (m0) { act(s, m0, { type: 'card', cut: true }); const b5 = still(G.view(s, c0)); s.mu.cards[m0] = 'hold'; assert.strictEqual(still(G.view(s, c0)), b5); s.mu.cards[m0] = 'cut'; assert.strictEqual(G.view(s, m0).myCard, 'cut'); }
  sailAll(s, n => s.mu.roles[n] === 'mut'); run(s); assert.strictEqual(s.mu.stage, 'flip'); privacy(s);
  // the flip shows the cards, never whose they were
  const f = G.view(s, c0).flip; assert(f && f.order.length === t.length); assert(!JSON.stringify(f).match(/"[A-M]"/));
  // at the end every role turns over
  act(s, names(s)[0], { type: 'endgame' }); const ve = G.view(s, c0); assert.deepStrictEqual(ve.roles, s.mu.roles); assert(ve.players.every(p => p.role === s.mu.roles[p.name])); assert(ve.whispers);
}
ok('privacy: crew see only their own card and whisper (role-swap test at deal, pick, vote, votes, sail, flip); mutineers see each other; votes and cards stay secret; roles turn over at the end');

// the deal stage: everyone taps Got it (a beat), then the first captain; with a clock, it moves on by itself
{ const s = room(5); assert.deepStrictEqual(G.needed(s).sort(), names(s).sort()); assert(G.act(s, 'A', { type: 'propose', team: [] }));
  names(s).forEach(n => act(s, n, { type: 'seen' })); assert(s.mu.beat); assert.deepStrictEqual(G.needed(s), []);
  assert.strictEqual(G.act(s, 'A', { type: 'seen' }), 'One moment'); run(s); assert.strictEqual(s.mu.stage, 'pick'); assert.strictEqual(s.mu.tries, 1); assert(s.mu.captain);
  assert.strictEqual(s.events.filter(e => e.type === 'seen').length, 5); }
{ const s = room(5); assert.strictEqual(s.mu.deadline - s.mu.stageAt, G.DEAL_SEC * 1000); run(s); assert.strictEqual(s.mu.stage, 'pick'); }
ok('the deal: Got it from everyone (one tick each, then a beat), or the clock');

// picking: only the captain; exact size; marks are public and honoured; the hat moves one seat after every proposal
{ const s = room(6); allSeen(s); const cap = s.mu.captain, other = names(s).find(n => n !== cap), k = G.SIZES[6][0];
  assert.strictEqual(G.needed(s)[0], cap);
  assert.strictEqual(G.act(s, other, { type: 'propose', team: names(s).slice(0, k) }), 'Only the captain picks');
  assert(G.act(s, cap, { type: 'propose', team: names(s).slice(0, k + 1) })); assert(G.act(s, cap, { type: 'propose', team: ['A', 'A'] })); assert(G.act(s, cap, { type: 'propose', team: ['A', 'Z'] }));
  act(s, cap, { type: 'mark', team: ['B'] }); assert.deepStrictEqual(G.view(s, other).marks, ['B']); assert(G.view(s, other).players.find(p => p.name === 'B').onTeam);
  assert(G.act(s, cap, { type: 'mark', team: names(s).slice(0, k + 1) }));
  const seq = [cap]; for (let i = 0; i < 2; i++) { propose(s, names(s).slice(0, k)); voteAll(s, false); run(s); run(s); seq.push(s.mu.captain); }
  const idx = seq.map(n => names(s).indexOf(n)); assert.strictEqual((idx[0] + 1) % 6, idx[1]); assert.strictEqual((idx[1] + 1) % 6, idx[2]);
  assert.strictEqual(s.mu.tries, 3); assert(s.mu.forced); assert(G.view(s, 'A').forced);
}
ok('picking: captain only, exact size, no repeats or strangers; marks are public; the hat moves one seat each proposal');

// the vote: final; strict majority sails, a tie is turned down; the reveal shows every vote; history keeps the Nays
{ const s = room(6); allSeen(s); const k = G.SIZES[6][0]; propose(s, names(s).slice(0, k));
  act(s, 'A', { type: 'vote', aye: true }); assert.strictEqual(G.act(s, 'A', { type: 'vote', aye: false }), 'Already voted');
  voteAll(s, n => ['A', 'B', 'C'].indexOf(n) >= 0); run(s); // 3–3 tie
  assert.strictEqual(s.mu.stage, 'votes'); assert.strictEqual(s.mu.reveal.ok, false); assert.deepStrictEqual(G.view(s, 'D').reveal.nays.sort(), ['D', 'F', 'H']);
  assert.strictEqual(G.view(s, 'D').players.find(p => p.name === 'A').vote, true);
  assert.deepStrictEqual(s.mu.hist[0].nays.sort(), ['D', 'F', 'H']); assert(s.log.some(l => l.k === 'mutiny.log.rejected' && l.p.n === 3));
  run(s); assert.strictEqual(s.mu.stage, 'pick'); assert.strictEqual(s.mu.tries, 2);
  propose(s, names(s).slice(0, k)); voteAll(s, n => n !== 'A'); run(s); assert(s.mu.reveal.ok); run(s); assert.strictEqual(s.mu.stage, 'sail');
  assert.strictEqual(G.act(s, 'A', { type: 'vote', aye: true }), 'Not time to vote');
}
ok('the vote: final once cast; a tie is turned down; votes turn over on every face; the Nays go into the history');

// the third call sails with no vote
{ const s = room(5); allSeen(s); const k = G.SIZES[5][0];
  for (let i = 0; i < 2; i++) { propose(s, names(s).slice(0, k)); voteAll(s, false); run(s); run(s); }
  assert.strictEqual(s.mu.tries, 3); const cap = s.mu.captain; propose(s, names(s).slice(1, 1 + k));
  assert.strictEqual(s.mu.stage, 'sail'); assert.deepStrictEqual(G.needed(s).sort(), names(s).slice(1, 1 + k).sort());
  const h = s.mu.hist[s.mu.hist.length - 1]; assert(h.forced && h.ok && h.captain === cap);
  assert(s.events.some(e => e.type === 'forced')); assert(s.log.some(l => l.k === 'mutiny.log.forced'));
  sailAll(s); run(s); run(s); assert.strictEqual(s.mu.leg, 2); assert.strictEqual(s.mu.tries, 1); assert(!s.mu.forced);
}
ok('the third call of a leg sails without a vote; the next leg starts at call 1');

// the watch: only its members play; crew can only hold; one cut loses; cuts turn last; leg 4 at 7+ needs two cuts
function toSail(s, team) { if (s.mu.stage === 'deal') allSeen(s); propose(s, team); if (s.mu.stage === 'vote') { voteAll(s, true); run(s); run(s); } assert.strictEqual(s.mu.stage, 'sail'); }
{ const s = room(5); rig(s, ['A', 'B']); toSail(s, ['A', 'C']);
  assert.strictEqual(G.act(s, 'F', { type: 'card', cut: false }), 'You are not on the watch');
  assert.strictEqual(G.act(s, 'C', { type: 'card', cut: true }), 'Crew can only hold');
  act(s, 'C', { type: 'card', cut: false }); assert.strictEqual(G.act(s, 'C', { type: 'card', cut: false }), 'Already played');
  act(s, 'A', { type: 'card', cut: true }); assert(s.mu.beat); run(s);
  const f = s.mu.flip; assert.strictEqual(f.cuts, 1); assert(!f.ok); assert.strictEqual(f.order.length, 2); assert.strictEqual(f.order[1], 'cut');
  assert.strictEqual(s.mu.results[0].ok, false); assert.strictEqual(G.view(s, 'C').lost, 1);
  assert(s.log.some(l => l.k === 'mutiny.log.lost' && l.p.n === 1 && l.p.leg === 1));
}
{ // cuts go last, except now and then one hold after the first cut; never a cut first when there are holds before it
  let late = 0; for (let i = 0; i < 200; i++) { const s = room(8); rig(s, ['A', 'B']); toSail(s, ['A', 'D', 'F', 'H'].slice(0, G.SIZES[8][0])); sailAll(s, n => n === 'A'); run(s);
    const o = s.mu.flip.order; assert.strictEqual(o.filter(x => x === 'cut').length, 1); assert.notStrictEqual(o[0], 'cut'); if (o[o.length - 1] === 'hold') late++; }
  assert(late > 30 && late < 110, 'a hold after the cut now and then: ' + late);
}
{ // 7 players, leg 4: one cut is not enough
  const s = room(7); rig(s, ['A', 'B', 'C']); allSeen(s);
  for (let leg = 1; leg <= 3; leg++) { const k = G.SIZES[7][leg - 1], team = ['D', 'F', 'H', 'I'].slice(0, k); toSail(s, team); sailAll(s); run(s); assert(s.mu.flip.ok); if (leg < 3) run(s); }
  // two made, one more wins: make leg 3 a loss instead by rigging the result
  s.mu.results[2].ok = false; run(s); assert.strictEqual(s.mu.leg, 4); assert.strictEqual(G.view(s, 'A').needs[3], 2);
  const k = G.SIZES[7][3]; toSail(s, ['A', 'D', 'F', 'H'].slice(0, k)); sailAll(s, n => n === 'A'); run(s);
  assert.strictEqual(s.mu.flip.cuts, 1); assert.strictEqual(s.mu.flip.need, 2); assert(s.mu.flip.ok);
  run(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.mu.side, 'crew');
}
assert.strictEqual(G.needOf(6, 4), 1); assert.strictEqual(G.needOf(7, 4), 2); assert.strictEqual(G.needOf(10, 5), 1);
ok('the watch: members only, crew can only hold, one cut loses, cuts turn last; leg 4 at 7+ needs two cuts');

// the three endings: three legs made, three legs lost, the host; winners are the live players of the side
{ const s = room(5); rig(s, ['A', 'B']); allSeen(s);
  for (let i = 0; i < 3; i++) { toSail(s, ['C', 'D', 'F'].slice(0, G.SIZES[5][s.mu.leg - 1])); sailAll(s); run(s); run(s); }
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.mu.side, 'crew'); assert.deepStrictEqual(s.mu.winners.sort(), ['C', 'D', 'F']);
  assert.strictEqual(s.players.find(p => p.name === 'C').place, 1); assert.strictEqual(s.players.find(p => p.name === 'A').place, 2);
  assert(s.log.some(l => l.k === 'mutiny.log.win.crew')); assert(s.events.some(e => e.type === 'gameover' && e.side === 'crew')); }
{ const s = room(5); rig(s, ['A', 'B']); allSeen(s);
  for (let i = 0; i < 3; i++) { toSail(s, ['A', 'C', 'D'].slice(0, G.SIZES[5][s.mu.leg - 1])); sailAll(s, n => n === 'A'); run(s); run(s); }
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.mu.side, 'mut'); assert.deepStrictEqual(s.mu.winners.sort(), ['A', 'B']);
  const st = G.view(s, 'C').stats; assert.strictEqual(st.A.cuts, 3); }
{ const s = room(6); assert(G.act(s, 'B', { type: 'endgame' })); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.mu.why, 'host'); assert.strictEqual(s.mu.side, null); assert.deepStrictEqual(s.mu.winners, []); }
ok('endings: three legs made (crew), three lost (mutineers), or the host calls it off (no winner)');

// clocks: pick at zero keeps the captain's marks and fills the rest (flagged); missing votes are Aye; missing cards are Hold
{ const s = room(8, { talkSec: 60 }); rig(s, ['A', 'B', 'C']); allSeen(s); assert.strictEqual(s.mu.deadline - s.mu.stageAt, 60000);
  const cap = s.mu.captain, k = G.SIZES[8][0]; act(s, cap, { type: 'mark', team: ['H'] }); run(s);
  assert.strictEqual(s.mu.stage, 'vote'); assert.strictEqual(s.mu.team.length, k); assert(s.mu.team.indexOf('H') >= 0); assert(s.mu.auto); assert(G.view(s, 'A').auto);
  assert.strictEqual(new Set(s.mu.team).size, k); assert.strictEqual(s.mu.deadline - s.mu.stageAt, G.VOTE_SEC * 1000);
  act(s, 'A', { type: 'vote', aye: false }); act(s, 'B', { type: 'vote', aye: false }); run(s);
  assert.strictEqual(s.mu.reveal.ayes.length, 6); assert(s.mu.reveal.ok); assert(s.log.some(l => l.k === 'mutiny.log.timeup' && l.p.n === 6));
  run(s); assert.strictEqual(s.mu.stage, 'sail'); assert.strictEqual(s.mu.deadline - s.mu.stageAt, G.SAIL_SEC * 1000);
  const m = s.mu.team.find(n => s.mu.roles[n] === 'mut'); if (m) act(s, m, { type: 'card', cut: true });
  run(s); assert.strictEqual(s.mu.flip.cuts, m ? 1 : 0); assert.strictEqual(s.mu.results[0].ok, !m);
}
{ const s = room(6, { talkSec: 0 }); assert.strictEqual(s.mu.deadline, null); assert.deepStrictEqual(G.due(s), []);
  allSeen(s); assert.strictEqual(s.mu.deadline, null); assert.strictEqual(G.tick(s, Date.now() + 1e9), false); assert.strictEqual(G.needed(s).length, 1);
  propose(s, G.botTeam(s, s.mu.captain)); assert.strictEqual(s.mu.deadline, null); voteAll(s, true); assert(s.mu.beat && s.mu.deadline); run(s);
  assert(s.mu.deadline, 'the vote reveal is a show: it always runs'); run(s); assert.strictEqual(s.mu.stage, 'sail'); assert.strictEqual(s.mu.deadline, null); }
assert.deepStrictEqual(G.OPTS_OK.talkSec, [60, 90, 120, 0]); assert.strictEqual(G.DEFAULTS.talkSec, 90);
ok('clocks: talk 60/90/120/off (default 90); at zero marks are kept and filled, votes are Aye, cards Hold; off = the table waits');

// leavers: the seat stays, the hat skips them, the bots vote and sail for them, they can't win; one left ends it
{ const s = room(6); rig(s, ['A', 'B']); allSeen(s);
  // make the next captain leave: the hat skips them
  const ci = names(s).indexOf(s.mu.captain), nx = names(s)[(ci + 1) % 6]; G.kick(s, nx);
  assert(s.log.some(l => l.k === 'mutiny.log.left' && l.p.name === nx));
  propose(s, G.botTeam(s, s.mu.captain)); assert(s.mu.votes[nx] != null, 'the bot voted for the leaver'); voteAll(s, false); run(s); run(s);
  assert.notStrictEqual(s.mu.captain, nx); assert.strictEqual(names(s).indexOf(s.mu.captain), (ci + 2) % 6);
  assert(G.needed(s).indexOf(nx) < 0); assert.strictEqual(G.act(s, nx, { type: 'vote', aye: true }), 'You are not in this game');
  // a leaver on the watch plays by bot (a crew leaver holds)
  const team = [nx].concat(names(s).filter(n => n !== nx).slice(0, G.SIZES[6][0] - 1)); act(s, s.mu.captain, { type: 'propose', team }); voteAll(s, true); run(s); run(s);
  assert.strictEqual(s.mu.stage, 'sail'); assert(s.mu.cards[nx] != null); assert(G.needed(s).indexOf(nx) < 0);
}
{ // the captain leaves mid-pick: the bots send a watch for them (keeping their marks)
  const s = room(6); allSeen(s); const cap = s.mu.captain; act(s, cap, { type: 'mark', team: ['D'] }); G.kick(s, cap);
  assert.strictEqual(s.mu.stage, 'vote'); assert(s.mu.team.indexOf('D') >= 0); assert(s.mu.auto); }
{ // a crew leaver doesn't win with the crew
  const s = room(5); rig(s, ['A', 'B']); G.kick(s, 'F'); allSeen(s);
  for (let i = 0; i < 3; i++) { toSail(s, ['C', 'D', 'F'].slice(0, G.SIZES[5][s.mu.leg - 1])); sailAll(s); run(s); run(s); }
  assert.strictEqual(s.mu.side, 'crew'); assert.deepStrictEqual(s.mu.winners.sort(), ['C', 'D']); }
{ const s = room(5); G.kick(s, 'B'); G.kick(s, 'C'); G.kick(s, 'D'); assert.strictEqual(s.phase, 'play'); G.kick(s, 'F'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.mu.why, 'empty'); assert.strictEqual(G.kick(s, 'F'), 'Cannot remove'); }
{ const s = room(5); G.kick(s, 'C'); assert(s.mu.seen.indexOf('C') >= 0); }
ok('leavers: the seat stays, the hat skips them, bots vote and play their card, they never win; the game ends with one player left');

// reserved message types are never moves; again returns to the lobby
{ const s = room(5); for (const t of ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping', 'ready']) assert.strictEqual(G.act(s, 'A', { type: t }), 'Not a move');
  assert(G.again(s)); act(s, 'A', { type: 'endgame' }); assert.ifError(G.again(s)); assert.strictEqual(s.phase, 'lobby'); assert.strictEqual(s.mu, null); }
ok('reserved message types are not moves; again returns to the lobby');

// strings: every log key the engine writes exists in strings.js; the engine writes no prose
// load the table with a stand-in I18N; every value is a string or a { one, other } pair
const TABLE = {}; new Function('I18N', fs.readFileSync(path.join(__dirname, '../games/mutiny/strings.js'), 'utf8'))({ add: (id, t) => { assert.strictEqual(id, 'mutiny'); Object.assign(TABLE, t); } });
Object.keys(TABLE).forEach(k => { const v = TABLE[k]; assert(typeof v === 'string' || (v && typeof v.one === 'string' && typeof v.other === 'string'), 'string ' + k); });
const hasKey = k => Object.prototype.hasOwnProperty.call(TABLE, k);
const logKeys = new Set();

// bot games: thousands at every count (timeouts, no-clock games, leavers) all end; the win rate of each side by table size
function botGame(n, o, g) {
  const s = room(n, o); let t = Date.now(), steps = 0;
  const leaver = g % 7 === 3 ? names(s)[g % n] : null;
  while (s.phase === 'play' && steps < 3000) {
    steps++;
    if (leaver && steps === 25 && !s.players.find(p => p.name === leaver).gone) G.kick(s, leaver);
    const need = G.needed(s);
    const lazy = s.mu.deadline ? need.filter(x => (x.charCodeAt(0) + g + steps) % 17 === 0) : [];
    const n0 = need.find(x => lazy.indexOf(x) < 0);
    if (n0) { const m = G.botMove(s, n0); assert(m, 'bot has a move at ' + s.mu.stage); assert.ifError(G.act(s, n0, m, t)); continue; }
    const d = G.due(s)[0]; assert(d, 'a clock while nobody can move: ' + s.mu.stage); t = Math.max(t, d); assert(G.tick(s, t));
  }
  assert.strictEqual(s.phase, 'over', 'game ended (' + n + ' players, ' + steps + ' steps)');
  s.log.forEach(l => { assert(l.k && l.p && typeof l.k === 'string'); logKeys.add(l.k); });
  return s;
}
{
  const NG = 1200, rate = {}, stats = { legs: 0, props: 0, forced: 0, rej: 0, games: 0 };
  for (let g = 0; g < NG; g++) {
    const n = 5 + (g % 6), s = botGame(n, { talkSec: [60, 90, 120, 0][g % 4] }, g);
    const r = rate[n] || (rate[n] = { crew: 0, g: 0 }); r.g++; if (s.mu.side === 'crew') r.crew++;
    assert(s.mu.side === 'crew' || s.mu.side === 'mut' || s.mu.why === 'empty');
    assert(s.mu.results.length >= 3 && s.mu.results.length <= 5);
    assert(s.mu.hist.every(h => h.team.length === G.SIZES[n][h.leg - 1]));
    stats.legs += s.mu.results.length; stats.props += s.mu.hist.length; stats.forced += s.mu.hist.filter(h => h.forced).length; stats.rej += s.mu.hist.filter(h => !h.ok).length; stats.games++;
  }
  ok(NG + ' bot games (5–10 players, every clock, a leaver in one game of seven, lazy players timing out) all ended; ' +
    (stats.legs / stats.games).toFixed(1) + ' legs, ' + (stats.props / stats.games).toFixed(1) + ' proposals (' + (stats.rej / stats.games).toFixed(1) + ' turned down, ' + (stats.forced / stats.games).toFixed(1) + ' third calls) a game');
}
[...logKeys].forEach(k => { assert(k.indexOf('mutiny.log.') === 0, k); assert(hasKey(k.slice('mutiny.'.length)), 'strings.js has ' + k); });
for (const k of ['name', 'desc', 'role.crew', 'role.mut', 'whisper.line', 'btn.aye', 'btn.nay', 'btn.hold', 'btn.cut', 'btn.propose', 'btn.seen', 'clock.pick', 'clock.vote', 'clock.sail', 'clock.deal', 'rules.1', 'rules.4', 'log.timeup', 'log.left', 'log.ended']) assert(hasKey(k), 'strings.js has ' + k);
const ENG = fs.readFileSync(path.join(__dirname, '../games/mutiny/engine.js'), 'utf8');
assert(!/log\(s, '[a-z.]+', '/.test(ENG), 'log params are objects');
ok('every log key (' + logKeys.size + ' seen) is in strings.js (' + Object.keys(TABLE).length + ' strings, plain or one/other); logs are { k, p }');

// fairness: the win rate of each side by table size (bots on both sides, whispers on); must sit in a sensible band
{
  const NG = 2000, NO = 1000, lines = [], band = [0.40, 0.62];
  // seeded (mulberry32) so the rates are the same on every run: a band check on unseeded games fails now and then by chance
  const R0 = Math.random; let sd = 0x5eed;
  Math.random = () => { sd = (sd + 0x6d2b79f5) | 0; let x = Math.imul(sd ^ (sd >>> 15), 1 | sd); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  for (let n = 5; n <= 10; n++) {
    let crew = 0, crewOff = 0;
    for (let g = 0; g < NG; g++) { const s = botGame(n, { talkSec: 90 }, g * 7 + 1); if (s.mu.side === 'crew') crew++; }
    for (let g = 0; g < NO; g++) { const s = botGame(n, { talkSec: 90, whispers: false }, g * 7 + 1); if (s.mu.side === 'crew') crewOff++; }
    const r = crew / NG; lines.push('   ' + n + ' players: crew ' + Math.round(100 * r) + '% · mutineers ' + Math.round(100 * (1 - r)) + '%   (whispers off: crew ' + Math.round(100 * crewOff / NO) + '%)');
    assert(r >= band[0] && r <= band[1], n + ' players: crew win ' + r);
    assert(crewOff / NO >= band[0] && crewOff / NO <= band[1], n + ' players, whispers off: crew win ' + crewOff / NO);
  }
  Math.random = R0;
  ok('fairness (' + NG + ' seeded bot games per table size, ' + NO + ' with whispers off; crew win rate within ' + band.map(x => Math.round(100 * x) + '%').join('–') + ')');
  lines.forEach(l => console.log(l));
}
// game length: a 7-player game where every choice takes its full clock would be the slowest; a quick table
{ const mins = [];
  for (let g = 0; g < 40; g++) { const s = room(7, { talkSec: 90 }); let t = Date.now(); const t0 = t;
    while (s.phase === 'play') { const need = G.needed(s); if (need.length) { const think = s.mu.stage === 'pick' ? 45000 : s.mu.stage === 'deal' ? 10000 : 6000; t += think; need.forEach(n => { const m = G.botMove(s, n); if (m) assert.ifError(G.act(s, n, m, t)); }); continue; } t = Math.max(t, G.due(s)[0]); G.tick(s, t); }
    mins.push((t - t0) / 60000); }
  mins.sort((a, b) => a - b);
  ok('a 7-player game with 45 s of talk per watch: median ' + Math.round(mins[20]) + ' minutes (40 games, ' + Math.round(mins[0]) + '–' + Math.round(mins[39]) + ')'); }
console.log('ALL OK');
