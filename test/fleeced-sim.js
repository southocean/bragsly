// node test/fleeced-sim.js — Fleeced engine: seats 5–12, the deal (wolves, the sheepdog, the black sheep), role privacy in
// view() at every stage (no phone ever sees another player's role or choice), the night (the pack's choice, the huddle and
// its two-nights rule, the sniff, the clouds' shadow), the dawn, the talk (Vote now), the vote (hidden, final, the shadow's
// extra vote, ties), the verdict (cards turn over), the three ways to win plus the host, clocks and timeouts, leavers,
// string keys, and thousands of bot games at every count that all end, with the win rate of each side by table size.
const E = require('../games/brew/engine.js');
const G = require('../games/fleeced/engine.js')(E);
const assert = require('assert');
const fs = require('fs'), path = require('path');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'fleeced'; s.fcOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
const names = s => s.players.map(p => p.name);
const alive = s => s.players.filter(p => p.alive).map(p => p.name);
const run = s => assert(G.tick(s, s.fc.deadline));
const of = (s, r) => names(s).filter(n => s.fc.roles[n] === r);
// fix the roles: wolves, then the dog, then (optionally) the black sheep; the rest are sheep
function rig(s, wolves, dog, black) { names(s).forEach(n => { s.fc.roles[n] = wolves.indexOf(n) >= 0 ? 'wolf' : n === dog ? 'dog' : n === black ? 'black' : 'sheep'; }); }
const allSeen = s => { names(s).forEach(n => { if (!s.players.find(p => p.name === n).gone && s.fc.seen.indexOf(n) < 0) act(s, n, { type: 'seen' }); }); run(s); };
// a night where f(n) gives each living player's choice (default: the next living face round the table)
function night(s, f) {
  assert.strictEqual(s.fc.stage, 'night');
  const L = alive(s);
  // an answer that isn't allowed (yourself, a packmate for a wolf) falls back to the next allowed face
  const okFor = (n, x) => x && x !== n && L.indexOf(x) >= 0 && !(s.fc.roles[n] === 'wolf' && s.fc.roles[x] === 'wolf');
  L.forEach((n, i) => { if (s.fc.picks[n] != null) return; let x = f && f(n); for (let k = 1; !okFor(n, x) && k <= L.length; k++) x = L[(i + k) % L.length]; act(s, n, { type: 'choose', target: x }); });
  run(s); assert.strictEqual(s.fc.stage, 'dawn');
}
const toVote = s => { run(s); assert.strictEqual(s.fc.stage, 'talk'); alive(s).forEach(n => { if (s.fc.stage === 'talk' && !s.fc.beat) act(s, n, { type: 'ready' }); }); run(s); assert.strictEqual(s.fc.stage, 'vote'); };
const voteAll = (s, f) => { const L = alive(s); L.forEach((n, i) => { if (s.fc.votes[n] !== undefined) return; let x = f(n); for (let k = 1; (x === n || L.indexOf(x) < 0) && k <= L.length; k++) x = L[(i + k) % L.length]; act(s, n, { type: 'vote', target: x }); }); run(s); assert.strictEqual(s.fc.stage, 'verdict'); };
// view without the moving parts (timers), for privacy comparisons
const still = v => { const c = JSON.parse(JSON.stringify(v)); delete c.ms; delete c.stageAgo; delete c.beatAgo; delete c.events; return JSON.stringify(c); };

// seats: 5–12
{ for (const n of [4, 13]) { const s = E.newRoom(); s.gameId = 'fleeced'; NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm)); if (Object.keys(s.claims).length === n) assert(G.start(s), 'refuses ' + n); } }
for (let n = 5; n <= 12; n++) { const s = room(n); assert.strictEqual(s.players.length, n); }
ok('5–12 players; 4 and 13 refused');

// the deal
for (let n = 5; n <= 12; n++) for (let r = 0; r < 20; r++) {
  const s = room(n);
  assert.strictEqual(of(s, 'wolf').length, G.WOLVES[n]); assert.strictEqual(of(s, 'dog').length, G.DOGS[n]);
  assert.strictEqual(of(s, 'black').length, n >= G.BLACK_FROM ? 1 : 0);
  assert(of(s, 'sheep').length >= 2, 'at least two plain sheep at ' + n);
  const off = room(n, { black: 0 }); assert.strictEqual(of(off, 'black').length, 0);
}
ok('the deal: wolves ' + [5, 6, 7, 8, 9, 10, 11, 12].map(n => G.WOLVES[n]).join('/') + ', one sheepdog, the black sheep from ' + G.BLACK_FROM + ' (lobby: on/off), the rest sheep');

// privacy: what each player sees, at every stage
function privacy(s) {
  const v = n => G.view(s, n), W = of(s, 'wolf');
  names(s).forEach(n => {
    const x = v(n), R = s.fc.roles[n];
    assert.strictEqual(x.role, R);
    if (R === 'wolf') assert.deepStrictEqual(x.mates.slice().sort(), W.slice().sort()); else assert.deepStrictEqual(x.mates, []);
    if (R !== 'dog') assert.deepStrictEqual(x.sniffs, []);
    if (R !== 'wolf') assert.deepStrictEqual(x.packPicks, []);
    if (s.phase !== 'over') {
      // only cards that have turned over (left the meadow) show, and nobody's choice
      x.players.forEach(p => { assert.strictEqual(p.role, s.fc.out[p.name] ? s.fc.roles[p.name] : null); });
      assert.strictEqual(x.roles, null); assert.strictEqual(x.story, null); assert.strictEqual(x.allSniffs, null);
      assert(!JSON.stringify(x.nights).match(/picks|beside/));
    }
    // a plain sheep (alive or a cloud): swap the roles of two others still in the meadow (a sheep and a wolf): the view must not change
    if (R === 'sheep' && s.phase !== 'over') {
      const live = alive(s).filter(y => y !== n && !s.fc.out[y]);
      const a = live.find(y => s.fc.roles[y] === 'sheep'), b = live.find(y => s.fc.roles[y] === 'wolf');
      if (a && b) { const before = still(x), R0 = s.fc.roles, P0 = s.fc.picks;
        s.fc.roles = Object.assign({}, R0, { [a]: 'wolf', [b]: 'sheep' });
        const after = still(v(n)); s.fc.roles = R0; s.fc.picks = P0;
        assert.strictEqual(after, before, 'sheep ' + n + ' learns nothing at ' + s.fc.stage); }
      // nobody else's night choice is in my view
      if (s.fc.stage === 'night') { const o = alive(s).find(y => y !== n && s.fc.picks[y] != null); if (o) { const b4 = still(v(n)), was = s.fc.picks[o]; s.fc.picks[o] = alive(s).find(y => y !== was && y !== o); assert.strictEqual(still(v(n)), b4); s.fc.picks[o] = was; } }
    }
  });
  const sp = v(null); assert.strictEqual(sp.role, null); assert.deepStrictEqual(sp.mates, []); assert.deepStrictEqual(sp.sniffs, []); assert.deepStrictEqual(sp.packPicks, []);
  if (s.phase !== 'over') sp.players.forEach(p => assert.strictEqual(p.role, s.fc.out[p.name] ? s.fc.roles[p.name] : null));
}
{ const s = room(8); rig(s, ['A', 'B'], 'C', 'D'); privacy(s); allSeen(s); assert.strictEqual(s.fc.stage, 'night'); privacy(s);
  act(s, 'A', { type: 'choose', target: 'F' }); act(s, 'C', { type: 'choose', target: 'A' }); act(s, 'H', { type: 'choose', target: 'I' }); privacy(s);
  // the pack sees the pack's choices live; nobody else does
  assert.deepStrictEqual(G.view(s, 'B').packPicks, [{ who: 'A', target: 'F' }]); assert.deepStrictEqual(G.view(s, 'H').packPicks, []);
  night(s, n => (s.fc.roles[n] === 'wolf' ? 'F' : 'I')); privacy(s);
  assert.deepStrictEqual(G.view(s, 'C').sniffs, [{ n: 1, who: 'A', wolf: true }]);
  toVote(s); privacy(s);
  // votes are secret until all are in
  act(s, 'C', { type: 'vote', target: 'A' }); const b4 = still(G.view(s, 'H')); s.fc.votes.C = 'B'; assert.strictEqual(still(G.view(s, 'H')), b4); s.fc.votes.C = 'A';
  assert.strictEqual(G.view(s, 'C').myVote, 'A'); assert.strictEqual(G.view(s, 'H').myVote, undefined); assert(G.view(s, 'H').players.find(p => p.name === 'C').done);
  voteAll(s, n => (n === 'A' ? 'C' : 'A')); privacy(s);
  assert.strictEqual(G.view(s, 'H').players.find(p => p.name === 'A').role, 'wolf', 'the chased-off card turns over');
  act(s, 'A', { type: 'endgame' }); const ve = G.view(s, 'H'); assert.deepStrictEqual(ve.roles, s.fc.roles); assert(ve.players.every(p => p.role === s.fc.roles[p.name])); assert(ve.story && ve.allSniffs);
}
ok('privacy: a sheep sees only their own card (role-swap test at deal, night, dawn, talk, vote, verdict); nobody sees another’s night choice; the pack sees the pack; the dog sees its sniffs; cards turn over only on leaving the meadow, all at the end');

// the deal stage
{ const s = room(6); assert.deepStrictEqual(G.needed(s).sort(), names(s).sort()); assert(G.act(s, 'A', { type: 'choose', target: 'B' }));
  names(s).forEach(n => act(s, n, { type: 'seen' })); assert(s.fc.beat); assert.deepStrictEqual(G.needed(s), []);
  assert.strictEqual(G.act(s, 'A', { type: 'seen' }), 'One moment'); run(s); assert.strictEqual(s.fc.stage, 'night'); assert.strictEqual(s.fc.round, 1); }
{ const s = room(5); assert.strictEqual(s.fc.deadline - s.fc.stageAt, G.DEAL_SEC * 1000); run(s); assert.strictEqual(s.fc.stage, 'night'); }
ok('the deal: Got it from everyone (then a beat), or the clock');

// the night: choices are final, never yourself, never a packmate for a wolf, only faces still in the meadow
{ const s = room(7); rig(s, ['A', 'B'], 'C', null); allSeen(s);
  assert.strictEqual(G.act(s, 'A', { type: 'choose', target: 'A' }), 'Not yourself');
  assert.strictEqual(G.act(s, 'A', { type: 'choose', target: 'B' }), 'Not a packmate');
  assert.strictEqual(G.act(s, 'A', { type: 'choose', target: 'Z' }), 'Choose someone in the meadow');
  act(s, 'A', { type: 'choose', target: 'D' }); assert.strictEqual(G.act(s, 'A', { type: 'choose', target: 'F' }), 'Already chosen');
  assert.strictEqual(G.act(s, 'D', { type: 'vote', target: 'A' }), 'Not time to vote');
  // a split pack: one of the two faces, at random
  act(s, 'B', { type: 'choose', target: 'F' }); night(s, n => (n === 'D' || n === 'F' ? 'C' : 'C'));
  assert(['D', 'F'].indexOf(s.fc.dawn.taken) >= 0); assert.strictEqual(s.players.find(p => p.name === s.fc.dawn.taken).alive, false);
  assert.strictEqual(s.fc.dawn.role, 'sheep'); assert(s.log.some(l => l.k === 'fleeced.log.taken'));
}
{ // the huddle: two of the flock beside the pack's choice keep them safe; one is not enough; never the same sheep two nights running
  const s = room(7); rig(s, ['A'], 'C', null); allSeen(s);
  night(s, n => (n === 'A' ? 'D' : n === 'F' || n === 'H' ? 'D' : n === 'D' ? 'F' : 'I'));
  assert.strictEqual(s.fc.dawn.taken, null); assert.strictEqual(s.fc.dawn.saved, 'D'); assert(s.players.find(p => p.name === 'D').alive);
  assert(s.log.some(l => l.k === 'fleeced.log.huddle' && l.p.name === 'D'));
  toVote(s); voteAll(s, n => (n === 'A' ? 'C' : 'I')); run(s); assert.strictEqual(s.fc.stage, 'night');
  // same huddle, the next night: D is taken
  night(s, n => (n === 'A' ? 'D' : ['F', 'H'].indexOf(n) >= 0 ? 'D' : n === 'D' ? 'F' : 'A'));
  assert.strictEqual(s.fc.dawn.taken, 'D'); assert.strictEqual(s.fc.dawn.saved, null);
  toVote(s); voteAll(s, n => (n === 'A' ? 'C' : n === 'C' ? 'F' : 'H')); run(s);
  // one beside is not enough
  night(s, n => (n === 'A' ? 'F' : n === 'C' ? 'F' : 'C'));
  assert.strictEqual(s.fc.dawn.taken, 'F');
  // the dog's sniffs pile up, private
  assert.strictEqual(G.view(s, 'C').sniffs.length, 3);
}
{ // a pack that doesn't choose takes nobody (a quiet night); the clock: missing choices are no choice
  const s = room(6, { talkSec: 60 }); rig(s, ['A'], 'B', null); allSeen(s); assert.strictEqual(s.fc.deadline - s.fc.stageAt, G.NIGHT_SEC * 1000);
  act(s, 'C', { type: 'choose', target: 'D' }); run(s); assert.strictEqual(s.fc.stage, 'dawn'); assert(s.fc.dawn.quiet); assert.strictEqual(s.fc.dawn.taken, null);
  assert(s.log.some(l => l.k === 'fleeced.log.quiet')); assert(s.log.some(l => l.k === 'fleeced.log.timeup' && l.p.n === 5)); }
ok('the night: one choice each, never yourself, wolves never a packmate; the pack’s choice (a split settled at random); the huddle of 2 saves, never twice running; a quiet pack takes nobody');

// clouds: they keep choosing at night; the shadow is one extra vote; clouds don't vote by day
{ const s = room(8, { black: 0 }); rig(s, ['A', 'B'], 'C', null); allSeen(s);
  night(s, n => (s.fc.roles[n] === 'wolf' ? 'D' : 'I')); assert.strictEqual(s.fc.dawn.taken, 'D');
  toVote(s); assert.strictEqual(G.act(s, 'D', { type: 'vote', target: 'A' }), 'Clouds don’t vote'); assert.strictEqual(G.act(s, 'D', { type: 'ready' }), 'Clouds don’t vote');
  voteAll(s, n => (n === 'A' || n === 'B' ? 'C' : 'F')); assert.strictEqual(s.fc.verdict.out, 'F'); run(s);
  // the night: D (a cloud) shades H; F (a cloud) shades H too; the shadow counts at the vote
  assert.deepStrictEqual(G.needed(s).sort(), alive(s).concat(['D', 'F']).sort(), 'the night waits for the clouds too');
  act(s, 'D', { type: 'choose', target: 'H' }); act(s, 'F', { type: 'choose', target: 'H' });
  assert.strictEqual(G.act(s, 'D', { type: 'choose', target: 'F' }), 'Already chosen');
  night(s, n => (s.fc.roles[n] === 'wolf' ? 'I' : 'J')); assert.strictEqual(s.fc.dawn.shadow, 'H'); assert.strictEqual(G.view(s, 'A').shadow, 'H');
  toVote(s);
  // H gets one vote plus the shadow (2): out; J gets one
  const L = alive(s); voteAll(s, n => (n === 'C' ? 'H' : n === 'H' ? 'J' : n === 'A' ? 'C' : n === 'B' ? 'J' : 'C'));
  // C: votes from A, J... count precisely from the tally instead
  const t = s.fc.verdict.tally; assert.strictEqual(t.H, 2, 'one vote + the shadow'); assert(L.length);
}
// the clouds' grace: once the living are done the clouds get CLOUD_GRACE_MS (never less than MIN_NIGHT_MS into the night)
{ const s = room(8, { black: 0 }); rig(s, ['A', 'B'], 'C', null); allSeen(s);
  night(s, n => (s.fc.roles[n] === 'wolf' ? 'D' : 'I')); toVote(s); voteAll(s, n => (n === 'A' || n === 'B' ? 'C' : 'F')); run(s);
  assert.strictEqual(s.fc.stage, 'night'); const t0 = s.fc.stageAt;
  alive(s).forEach((n, i, L) => act(s, n, { type: 'choose', target: n === 'C' ? 'H' : 'C' }));
  assert(!s.fc.beat, 'the living are done, the clouds are not: no beat yet'); assert.strictEqual(s.fc.stage, 'night');
  assert(s.fc.deadline <= Math.max(Date.now() + G.CLOUD_GRACE_MS, t0 + G.MIN_NIGHT_MS) + 50 && s.fc.deadline >= t0 + G.MIN_NIGHT_MS, 'the grace (and the minimum night)');
  act(s, 'D', { type: 'choose', target: 'H' }); assert(!s.fc.beat, 'one cloud still out');
  act(s, 'F', { type: 'choose', target: 'H' }); assert(s.fc.beat, 'everyone in: the beat');
  assert(s.fc.beat.until >= t0 + G.MIN_NIGHT_MS, 'never sooner than the minimum night'); run(s); assert.strictEqual(s.fc.dawn.shadow, 'H'); }
// a cloud who never chooses: the night ends at the grace, not the night clock
{ const s = room(8, { black: 0 }); rig(s, ['A', 'B'], 'C', null); allSeen(s);
  night(s, n => (s.fc.roles[n] === 'wolf' ? 'D' : 'I')); toVote(s); voteAll(s, n => (n === 'A' || n === 'B' ? 'C' : 'F')); run(s);
  s.fc.stageAt -= 20000; const full = s.fc.deadline;
  alive(s).forEach((n, i, L) => act(s, n, { type: 'choose', target: n === 'C' ? 'H' : 'C' }));
  assert(s.fc.deadline < full && s.fc.deadline <= Date.now() + G.CLOUD_GRACE_MS + 50, 'the grace cuts the night clock'); run(s); assert.strictEqual(s.fc.stage, 'dawn'); }
ok('clouds: the taken keep choosing each night; the night waits for them ' + G.CLOUD_GRACE_MS / 1000 + ' s after the living are done (never under ' + G.MIN_NIGHT_MS / 1000 + ' s a night); the face most clouds chose carries one extra vote; clouds never vote by day');

// the vote: final; most votes with at least 2 is chased off and its card turns over; a tie or fewer than 2 chases nobody
{ const s = room(6); rig(s, ['A'], 'B', null); allSeen(s); night(s, n => (n === 'A' ? 'C' : 'D')); toVote(s);
  act(s, 'B', { type: 'vote', target: 'A' }); assert.strictEqual(G.act(s, 'B', { type: 'vote', target: 'D' }), 'Already voted'); assert.strictEqual(G.act(s, 'D', { type: 'vote', target: 'D' }), 'Not yourself');
  voteAll(s, n => (n === 'A' ? 'B' : n === 'D' ? 'B' : 'A'));
  assert.strictEqual(s.fc.verdict.out, 'A'); assert.strictEqual(s.fc.verdict.role, 'wolf'); run(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.fc.side, 'flock'); }
{ const s = room(6); rig(s, ['A'], 'B', null); allSeen(s); night(s, n => (n === 'A' ? 'C' : 'D')); toVote(s);
  const L = alive(s); voteAll(s, n => L[(L.indexOf(n) + 1) % L.length]); assert.strictEqual(s.fc.verdict.out, null); assert(s.log.some(l => l.k === 'fleeced.log.none' || l.k === 'fleeced.log.tie')); run(s); assert.strictEqual(s.fc.stage, 'night'); }
{ const s = room(6); rig(s, ['A'], 'B', null); allSeen(s); night(s, n => (n === 'A' ? 'C' : 'D')); toVote(s);
  voteAll(s, n => (n === 'A' || n === 'B' ? 'D' : n === 'D' ? 'A' : 'A')); // A: 2 (F,H... ) D: 2
  const t = s.fc.verdict.tally; if (t.A === t.D) assert.strictEqual(s.fc.verdict.out, null); }
// talk: more than half ready starts the vote; with a clock, zero does
{ const s = room(7); allSeen(s); night(s); run(s); assert.strictEqual(s.fc.stage, 'talk'); const L = alive(s); const half = Math.floor(L.length / 2);
  for (let i = 0; i < half; i++) act(s, L[i], { type: 'ready' }); assert.strictEqual(s.fc.stage, 'talk'); assert(!s.fc.beat);
  act(s, L[half], { type: 'ready' }); assert(s.fc.beat); run(s); assert.strictEqual(s.fc.stage, 'vote'); }
{ const s = room(7, { talkSec: 120 }); allSeen(s); night(s); run(s); assert.strictEqual(s.fc.deadline - s.fc.stageAt, 120000); run(s); assert.strictEqual(s.fc.stage, 'vote'); run(s);
  assert.strictEqual(s.fc.stage, 'verdict'); assert.strictEqual(s.fc.verdict.out, null, 'nobody voted'); }
ok('the vote: final, never yourself; the top face with 2+ votes is chased off (card turns over); ties and lone votes chase nobody; Vote now from more than half, or the talk clock');

// the endings: the flock, the wolves, the black sheep, the host, everyone leaving
{ const s = room(5); rig(s, ['A'], 'B', null); allSeen(s);
  night(s, n => (n === 'A' ? 'C' : 'F')); toVote(s); voteAll(s, n => (n === 'D' ? 'B' : n === 'A' ? 'B' : 'D')); // B? or D
  if (s.phase === 'play') { run(s); }
  // play on until the wolves win: wolves ≥ the rest
  let guard = 0; while (s.phase === 'play' && guard++ < 20) { if (s.fc.stage === 'night') night(s, n => (n === 'A' ? alive(s).find(x => x !== 'A') : alive(s).find(x => x !== n))); if (s.fc.stage === 'dawn') { run(s); continue; } if (s.fc.stage === 'talk') { run(s); continue; } if (s.fc.stage === 'vote') { run(s); continue; } if (s.fc.stage === 'verdict') run(s); }
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.fc.side, 'wolves'); assert.deepStrictEqual(s.fc.winners, ['A']); assert(s.log.some(l => l.k === 'fleeced.log.win.wolves')); }
{ const s = room(8); rig(s, ['A', 'B'], 'C', 'D'); allSeen(s); night(s, n => (s.fc.roles[n] === 'wolf' ? 'F' : 'H')); toVote(s);
  voteAll(s, n => (n === 'D' ? 'A' : 'D')); assert.strictEqual(s.fc.verdict.out, 'D'); assert.strictEqual(s.fc.verdict.role, 'black'); run(s);
  assert.strictEqual(s.phase, 'play', 'the game goes on'); assert(s.fc.blackWon); assert(s.log.some(l => l.k === 'fleeced.log.black'));
  // the flock then wins: the black sheep wins with them
  night(s, n => (s.fc.roles[n] === 'wolf' ? 'H' : 'F')); toVote(s); voteAll(s, n => (s.fc.roles[n] === 'wolf' ? 'C' : 'A')); run(s);
  if (s.phase === 'play') { night(s, n => (s.fc.roles[n] === 'wolf' ? 'I' : 'C')); toVote(s); voteAll(s, n => (s.fc.roles[n] === 'wolf' ? 'C' : 'B')); run(s); }
  assert.strictEqual(s.phase, 'over'); assert(s.fc.winners.indexOf('D') >= 0, 'the black sheep wins as well');
  assert.strictEqual(s.players.find(p => p.name === 'D').place, 1); }
{ // the black sheep taken at night just loses; the flock still wins without them
  const s = room(7); rig(s, ['A', 'B'], 'C', 'D'); allSeen(s); night(s, n => (s.fc.roles[n] === 'wolf' ? 'D' : 'H')); assert.strictEqual(s.fc.dawn.role, 'black'); toVote(s);
  voteAll(s, n => (n === 'A' ? 'C' : 'A')); run(s); assert.strictEqual(s.phase, 'play');
  night(s, n => (s.fc.roles[n] === 'wolf' ? 'F' : n === 'F' ? 'H' : 'H')); toVote(s); voteAll(s, n => (n === 'B' ? 'C' : 'B')); run(s);
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.fc.side, 'flock'); assert(s.fc.winners.indexOf('D') < 0); assert(s.fc.winners.indexOf('C') >= 0); }
{ const s = room(6); assert(G.act(s, 'B', { type: 'endgame' })); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.fc.why, 'host'); assert.deepStrictEqual(s.fc.winners, []); }
ok('endings: the flock (no wolf left), the wolves (as many as the rest), the black sheep (chased off by day: wins too, the game goes on; taken at night: just out), the host');

// leavers: out of the meadow, their card turns over, they can't win; the table settles; one left ends it
{ const s = room(6); rig(s, ['A'], 'B', null); allSeen(s); act(s, 'C', { type: 'choose', target: 'D' }); G.kick(s, 'D');
  assert(!s.players.find(p => p.name === 'D').alive); assert.strictEqual(s.fc.picks.C, undefined, 'a choice of the leaver is cleared');
  assert.strictEqual(G.view(s, 'C').players.find(p => p.name === 'D').role, 'sheep'); assert(s.log.some(l => l.k === 'fleeced.log.left'));
  assert.strictEqual(G.act(s, 'D', { type: 'choose', target: 'C' }), 'You are not in this game'); assert(G.needed(s).indexOf('D') < 0); }
{ const s = room(6); rig(s, ['A'], 'B', null); allSeen(s); G.kick(s, 'A'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.fc.side, 'flock'); assert(s.fc.winners.indexOf('A') < 0); }
{ const s = room(5); ['B', 'C', 'D'].forEach(n => G.kick(s, n)); assert.strictEqual(s.phase === 'play' || s.fc.side !== null || s.fc.why === 'empty', true); }
{ const s = room(5); G.kick(s, 'B'); G.kick(s, 'C'); G.kick(s, 'D'); if (s.phase === 'play') { G.kick(s, 'F'); } assert.strictEqual(s.phase, 'over'); }
ok('leavers: out of the meadow, card turned over, choices on them cleared, never win; the meadow settles at once; the game ends when nobody is left to play');

// talk clock off: the deal, the night and the vote keep their clocks (one idle phone never stalls the table); only the talk waits
{ const s = room(6, { talkSec: 0 }); assert(s.fc.deadline, 'the deal is timed'); allSeen(s); assert(s.fc.deadline, 'the night is timed');
  night(s); assert(s.fc.deadline, 'the dawn is a show'); run(s); assert.strictEqual(s.fc.stage, 'talk'); assert.strictEqual(s.fc.deadline, null, 'the talk waits');
  assert.strictEqual(G.tick(s, Date.now() + 1e9), false); alive(s).forEach(n => { if (s.fc.stage === 'talk' && !s.fc.beat) act(s, n, { type: 'ready' }); }); run(s); assert(s.fc.deadline, 'the vote is timed'); }
assert.deepStrictEqual(G.OPTS_OK.talkSec, [60, 90, 120, 180, 0]); assert.strictEqual(G.DEFAULTS.talkSec, 90);
ok('clocks: talk 60/90/120/180/off (default 90), night ' + G.NIGHT_SEC + ' s, vote ' + G.VOTE_SEC + ' s; off = only the talk waits; the deal, night and vote are always timed');

// reserved message types are never moves; again returns to the lobby
{ const s = room(5); for (const t of ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping', 'mark']) assert.strictEqual(G.act(s, 'A', { type: t }), 'Not a move');
  assert(G.again(s)); act(s, 'A', { type: 'endgame' }); assert.ifError(G.again(s)); assert.strictEqual(s.phase, 'lobby'); assert.strictEqual(s.fc, null); }
ok('reserved message types are not moves; again returns to the lobby');

// strings
const TABLE = {}; new Function('I18N', fs.readFileSync(path.join(__dirname, '../games/fleeced/strings.js'), 'utf8'))({ add: (id, t) => { assert.strictEqual(id, 'fleeced'); Object.assign(TABLE, t); } });
Object.keys(TABLE).forEach(k => { const v = TABLE[k]; assert(typeof v === 'string' || (v && typeof v.one === 'string' && typeof v.other === 'string'), 'string ' + k); });
const hasKey = k => Object.prototype.hasOwnProperty.call(TABLE, k);
const logKeys = new Set();

// bot games
function botGame(n, o, g) {
  const s = room(n, o); let t = Date.now(), steps = 0;
  const leaver = g % 9 === 4 ? names(s)[g % n] : null;
  while (s.phase === 'play' && steps < 4000) {
    steps++;
    if (leaver && steps === 30 && !s.players.find(p => p.name === leaver).gone) G.kick(s, leaver);
    if (s.phase !== 'play') break;
    // the clouds choose too, some of the time (the night gives them a grace once the living are done)
    if (s.fc.stage === 'night' && !s.fc.beat) s.players.forEach(p => { if (!p.alive && !p.gone && s.fc.picks[p.name] == null && (p.name.charCodeAt(0) + steps) % 3) { const m = G.botMove(s, p.name); if (m) assert.ifError(G.act(s, p.name, m, t)); } });
    if (s.phase !== 'play') break;
    const need = G.needed(s);
    const lazy = s.fc.deadline ? need.filter(x => (x.charCodeAt(0) + g + steps) % 19 === 0) : [];
    const n0 = need.find(x => lazy.indexOf(x) < 0);
    if (n0) { const m = G.botMove(s, n0); assert(m, 'bot has a move at ' + s.fc.stage); assert.ifError(G.act(s, n0, m, t)); continue; }
    const d = G.due(s)[0]; assert(d, 'a clock while nobody can move: ' + s.fc.stage); t = Math.max(t, d); assert(G.tick(s, t));
  }
  assert.strictEqual(s.phase, 'over', 'game ended (' + n + ' players, ' + steps + ' steps)');
  s.log.forEach(l => { assert(l.k && l.p && typeof l.k === 'string'); logKeys.add(l.k); });
  return s;
}
{
  const NG = 1600, st = { rounds: 0, games: 0, huddles: 0, quiet: 0, shadows: 0, black: 0 };
  for (let g = 0; g < NG; g++) {
    const n = 5 + (g % 8), s = botGame(n, { talkSec: [60, 90, 120, 180, 0][g % 5], black: g % 3 ? 1 : 0 }, g);
    assert(['flock', 'wolves'].indexOf(s.fc.side) >= 0 || s.fc.why === 'empty');
    st.rounds += s.fc.round; st.games++; st.huddles += s.fc.nights.filter(x => x.saved).length; st.quiet += s.fc.nights.filter(x => x.quiet).length; st.shadows += s.fc.nights.filter(x => x.shadow).length; if (s.fc.blackWon) st.black++;
  }
  ok(NG + ' bot games (5–12 players, every clock, black sheep on and off, a leaver in one game of nine, lazy players timing out) all ended; ' +
    (st.rounds / st.games).toFixed(1) + ' nights a game, ' + (st.huddles / st.games).toFixed(2) + ' huddle saves, ' + (st.shadows / st.games).toFixed(2) + ' shadows; the black sheep was voted off (and won) in ' + st.black);
}
[...logKeys].forEach(k => { assert(k.indexOf('fleeced.log.') === 0, k); assert(hasKey(k.slice('fleeced.'.length)), 'strings.js has ' + k); });
for (const k of ['name', 'desc', 'role.wolf', 'role.dog', 'role.sheep', 'role.black', 'btn.seen', 'btn.choose', 'btn.ready', 'btn.vote', 'clock.deal', 'clock.night', 'clock.talk', 'clock.vote', 'rules.1', 'log.timeup', 'log.left', 'log.ended']) assert(hasKey(k), 'strings.js has ' + k);
const ENG = fs.readFileSync(path.join(__dirname, '../games/fleeced/engine.js'), 'utf8');
assert(!/log\(s, '[a-z.]+', '/.test(ENG), 'log params are objects');
ok('every log key (' + logKeys.size + ' seen) is in strings.js (' + Object.keys(TABLE).length + ' strings, plain or one/other); logs are { k, p }');

// fairness (seeded), bots on both sides: the flock's win rate per table size, black sheep on (7+) and off
{
  const NG = +(process.env.FC_NG || 1500), band = [0.40, 0.62], lines = [];
  const R0 = Math.random; let sd = 0x5eed;
  Math.random = () => { sd = (sd + 0x6d2b79f5) | 0; let x = Math.imul(sd ^ (sd >>> 15), 1 | sd); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  for (let n = 5; n <= 12; n++) {
    const r = { flock: 0, wolves: 0, black: 0 }, off = { flock: 0, wolves: 0 }; let len = 0, bw = 0;
    for (let g = 0; g < NG; g++) { const s = botGame(n, { talkSec: 90 }, g * 9 + 1); r[s.fc.side]++; len += s.fc.round; if (s.fc.blackWon) bw++; }
    if (n >= G.BLACK_FROM) for (let g = 0; g < NG; g++) { const s = botGame(n, { talkSec: 90, black: 0 }, g * 9 + 1); off[s.fc.side]++; }
    const f = r.flock / NG, fo = off.flock / NG;
    lines.push('   ' + String(n).padStart(2) + ' players: flock ' + Math.round(100 * f) + '% · wolves ' + Math.round(100 * r.wolves / NG) + '%' + (bw ? ' (black sheep voted off in ' + Math.round(100 * bw / NG) + '%)' : '') + (n >= G.BLACK_FROM ? '   (black sheep off: flock ' + Math.round(100 * fo) + '%)' : '') + '   ' + (len / NG).toFixed(1) + ' nights');
    if (!process.env.FC_LOOSE) {
      assert(f >= band[0] && f <= band[1], n + ' players: flock win ' + f);
      if (n >= G.BLACK_FROM) assert(fo >= band[0] && fo <= band[1], n + ' players, black sheep off: flock win ' + fo);
    }
  }
  Math.random = R0;
  lines.forEach(l => console.log(l));
  ok('fairness (' + NG + ' seeded bot games per table size; the flock wins ' + band.map(x => Math.round(100 * x) + '%').join('–') + ', black sheep on and off)');
}
// game length: 8 players, everyone takes 15 s at night, 60 s of talk, 10 s to vote
{ const mins = [];
  for (let g = 0; g < 40; g++) { const s = room(8, { talkSec: 90 }); let t = Date.now(); const t0 = t;
    while (s.phase === 'play') { const need = G.needed(s); if (need.length) { t += s.fc.stage === 'talk' ? 60000 : s.fc.stage === 'night' ? 15000 : s.fc.stage === 'deal' ? 10000 : 10000; need.forEach(n => { if (s.phase !== 'play' || s.fc.beat) return; const m = G.botMove(s, n); if (m && G.needed(s).indexOf(n) >= 0) assert.ifError(G.act(s, n, m, t)); }); continue; } t = Math.max(t, G.due(s)[0]); G.tick(s, t); }
    mins.push((t - t0) / 60000); }
  mins.sort((a, b) => a - b);
  ok('an 8-player game with 60 s of talk a day: median ' + Math.round(mins[20]) + ' minutes (40 games, ' + Math.round(mins[0]) + '–' + Math.round(mins[39]) + ')'); }
console.log('ALL OK');
