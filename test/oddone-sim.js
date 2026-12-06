// node test/oddone-sim.js — Odd One Out engine: the deal, describing in turn, votes and revotes, the last guess, who wins
const E = require('../games/brew/engine.js');
const Y = require('../games/oddone/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'oddone'; s.spOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(Y.start(s));
  return s;
}
// the last Seen it / Done / vote holds for a beat (the phase finishes on screen); act() lets the beat pass at once
const flush = s => { if (s.sp && s.sp.hold) Y.tick(s, s.sp.deadline); };
const act = (s, n, m) => { assert.ifError(Y.act(s, n, m, Date.now())); flush(s); };
const role = (s, r) => Object.keys(s.sp.roles).filter(n => s.sp.roles[n] === r && s.players.find(p => p.name === n && p.alive));
const seeAll = s => s.players.forEach(p => act(s, p.name, { type: 'seen' }));
const speakAll = s => { let g = 0; while (s.sp.stage === 'desc' && g++ < 20) act(s, Y.view(s, null).speaker, { type: 'done' }); };
function voteOut(s, target) { const al = s.players.filter(p => p.alive).map(p => p.name); al.forEach(n => act(s, n, { type: 'vote', target: n === target ? al.find(x => x !== target) : target })); }
const next = s => { if (s.sp.stage === 'out') Y.tick(s, s.sp.deadline); };

// the deal
{ const s = room(5); assert.strictEqual(role(s, 'oddone').length, 1); assert.strictEqual(role(s, 'civ').length, 4); const sw = s.sp.words[role(s, 'oddone')[0]]; assert.notStrictEqual(sw, s.sp.words[role(s, 'civ')[0]]); }
{ const s = room(8, { blank: 1 }); assert.strictEqual(role(s, 'oddone').length, 2); assert.strictEqual(role(s, 'blank').length, 1); assert.strictEqual(s.sp.words[role(s, 'blank')[0]], null); }
{ const s = room(4, { blank: 1 }); assert.strictEqual(role(s, 'blank').length, 0); }
{ const s = E.newRoom(); s.gameId = 'oddone'; ['A', 'B', 'C'].forEach((n, i) => E.claim(s, 'c' + i, n)); assert(Y.start(s)); }
{ const s = room(5); const v = Y.view(s, role(s, 'oddone')[0]); assert.strictEqual(v.myRole, null); assert(v.myWord); assert.strictEqual(v.players.every(p => p.role == null), true); }
ok('1 Odd One Out for 4–6, 2 for 7+; Blank Mask only at 6+ and gets no word; nobody is told their role');

// describing: one at a time in order; the clock skips a slow speaker; then the vote opens
{ const s = room(5); assert.strictEqual(s.sp.deadline, null); seeAll(s); assert.strictEqual(s.sp.deadline, null); speakAll(s); assert.strictEqual(s.sp.stage, 'vote'); assert.strictEqual(s.sp.deadline, null); assert.strictEqual(Y.tick(s, Date.now() + 1e9), false); }
ok('no clock by default: looking, describing and voting wait for the players');
{ const s = room(5, { descSec: 20, voteSec: 45 }); seeAll(s); assert.strictEqual(s.sp.stage, 'desc'); const sp = Y.view(s, null).speaker; const other = s.players.find(p => p.name !== sp).name;
  assert(Y.act(s, other, { type: 'done' })); act(s, sp, { type: 'done' }); assert.notStrictEqual(Y.view(s, null).speaker, sp);
  Y.tick(s, s.sp.deadline); assert.strictEqual(s.events.filter(e => e.type === 'spoke').pop().skipped, true);
  speakAll(s); assert.strictEqual(s.sp.stage, 'vote'); }
ok('describe in turn; not your turn is refused; the clock moves on; then the vote');

// voting: no self-vote; majority out; tie → revote among the tied; second tie → nobody
{ const s = room(5); seeAll(s); speakAll(s); assert(Y.act(s, 'A', { type: 'vote', target: 'A' })); const civ = role(s, 'civ')[0];
  voteOut(s, civ); assert.strictEqual(s.sp.stage, 'out'); assert.strictEqual(s.sp.out.name, civ); assert.strictEqual(s.sp.out.role, 'civ'); next(s); assert.strictEqual(s.sp.stage, 'desc'); assert.strictEqual(s.sp.round, 2); }
{ const s = room(4); seeAll(s); speakAll(s); act(s, 'A', { type: 'vote', target: 'B' }); act(s, 'B', { type: 'vote', target: 'A' }); act(s, 'C', { type: 'vote', target: 'A' }); act(s, 'D', { type: 'vote', target: 'B' });
  assert.strictEqual(s.sp.stage, 'vote'); assert.deepStrictEqual(s.sp.revote.sort(), ['A', 'B']); assert(Y.act(s, 'C', { type: 'vote', target: 'D' }));
  act(s, 'A', { type: 'vote', target: 'B' }); act(s, 'B', { type: 'vote', target: 'A' }); act(s, 'C', { type: 'vote', target: 'A' }); act(s, 'D', { type: 'vote', target: 'B' });
  assert.strictEqual(s.sp.stage, 'out'); assert.strictEqual(s.sp.out.name, null); assert.strictEqual(s.sp.out.why, 'tie'); assert(s.players.every(p => p.alive)); }
ok('no voting for yourself; majority out; tie → revote between the tied; second tie → nobody out');

// the Odd One Out caught → the Guests win
{ const s = room(5, { spyGuess: 0 }); seeAll(s); speakAll(s); voteOut(s, role(s, 'oddone')[0]); assert.strictEqual(s.sp.out.word, undefined); next(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'civ'); }
ok('the reveal shows the role, never the word');
// the caught Odd One Out gets a last guess at the Guests' word (on by default): wrong → Guests win, right → Odd Ones Out win
{ const s = room(5); seeAll(s); speakAll(s); const sp = role(s, 'oddone')[0]; voteOut(s, sp); assert.strictEqual(s.sp.stage, 'guess'); assert.strictEqual(Y.view(s, 'A').out.word, undefined);
  act(s, sp, { type: 'guess', text: 'nope' }); assert.strictEqual(s.sp.stage, 'out'); next(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'civ'); }
{ const s = room(5); seeAll(s); speakAll(s); const sp = role(s, 'oddone')[0]; voteOut(s, sp); act(s, sp, { type: 'guess', text: s.sp.pair[0] }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'oddone'); assert.strictEqual(s.sp.why, 'guess'); assert.deepStrictEqual(s.sp.winners, [sp]); }
ok('a caught Odd One Out guesses: right wins for their side, wrong loses');
// word packs: only that pack's pairs; the topic is shown; mixed keeps it secret until the end
{ const W = require('../games/oddone/words.js'); for (let g = 0; g < 30; g++) { const s = room(5, { pack: 'animal' }); assert(W.byId.animal.pairs.some(p => p.indexOf(s.sp.pair[0]) >= 0)); assert.strictEqual(Y.view(s, 'A').theme, 'Animals'); }
  const s = room(5); assert.strictEqual(Y.view(s, 'A').theme, null); }
ok('a pack limits the words and everyone sees its name; Mixed hides it');
{ const s = room(5); seeAll(s); speakAll(s); const sp = role(s, 'oddone')[0]; voteOut(s, sp); act(s, sp, { type: 'guess', text: 'nope' }); next(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'civ');
  const v = Y.view(s, 'A'); assert(v.pair); assert(v.players.every(p => p.role && (p.word || p.role === 'blank'))); assert(s.players.filter(p => p.place === 1).every(p => s.sp.roles[p.name] === 'civ')); }
ok('the Odd One Out unmasked → Guests win; all roles and words shown at the end');

// the Odd One Out wins once a single Guest is left
{ const s = room(4); seeAll(s); speakAll(s); voteOut(s, role(s, 'civ')[0]); next(s); assert.strictEqual(s.phase, 'play'); speakAll(s); voteOut(s, role(s, 'civ')[0]); next(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'oddone'); }
ok('the Odd One Out survives to 1 vs 1 → Odd One Out wins');

// the Blank Mask unmasked guesses: right → wins alone; wrong → game goes on
{ const s = room(6, { blank: 1 }); seeAll(s); speakAll(s); const b = role(s, 'blank')[0]; voteOut(s, b); assert.strictEqual(s.sp.stage, 'guess');
  assert(Y.act(s, 'X', { type: 'guess', text: 'x' })); act(s, b, { type: 'guess', text: ' ' + s.sp.pair[0].toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') + ' ' });
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.winner, 'blank'); assert.deepStrictEqual(s.sp.winners, [b]); }
{ const s = room(6, { blank: 1 }); seeAll(s); speakAll(s); const b = role(s, 'blank')[0]; voteOut(s, b); act(s, b, { type: 'guess', text: 'zzz' }); assert.strictEqual(s.sp.stage, 'out'); next(s); assert.strictEqual(s.phase, 'play'); }
{ const s = room(6, { blank: 1, descSec: 20 }); seeAll(s); speakAll(s); const b = role(s, 'blank')[0]; voteOut(s, b); Y.tick(s, s.sp.deadline); assert.strictEqual(s.sp.stage, 'out'); }
ok('Blank Mask guess: accents and case ignored; right wins alone, wrong or late goes on');

// the dead can't vote or speak; kick moves on
{ const s = room(5); seeAll(s); speakAll(s); const c = role(s, 'civ')[0]; voteOut(s, c); next(s); assert(Y.act(s, c, { type: 'vote', target: 'A' })); assert(Y.view(s, null).order.indexOf(c) < 0);
  const sp = Y.view(s, null).speaker; assert.ifError(Y.kick(s, sp)); assert.notStrictEqual(Y.view(s, null).speaker, sp); }
ok('the voted-out are skipped; a kicked speaker hands the turn on');

// bots play whole games to the end, many times; pairs don't repeat in a session
{ let wins = { civ: 0, oddone: 0, blank: 0 };
  const s = E.newRoom(); s.gameId = 'oddone'; NAMES.slice(0, 8).forEach((nm, i) => E.claim(s, 'c' + i, nm)); s.spOpts = { blank: 1 };
  const seenPairs = new Set();
  for (let g = 0; g < 40; g++) {
    assert.ifError(Y.start(s)); const key = s.sp.pair.slice().sort().join('|'); assert(!seenPairs.has(key)); seenPairs.add(key);
    let now = Date.now(), steps = 0;
    while (s.phase === 'play' && steps++ < 3000) {
      let moved = false;
      for (const n of Y.needed(s)) { const m = Y.botMove(s, n); if (m) { assert.ifError(Y.act(s, n, m, now)); moved = true; break; } }
      if (!moved) { now = Math.max(now, Y.due(s)[0]); Y.tick(s, now); }
    }
    assert.strictEqual(s.phase, 'over'); wins[s.winner]++; assert.ifError(Y.again(s));
  }
  console.log('   bot games won by', JSON.stringify(wins)); }
ok('40 bot games finish; no word pair twice in a session');

// Next round: everyone ready → the next round after the card has turned (2.5 s), dead players too
{ const s = room(5); seeAll(s); speakAll(s); voteOut(s, role(s, 'civ')[0]); const t0 = s.sp.outAt, r = s.sp.round;
  s.players.forEach(p => act(s, p.name, { type: 'next' })); assert(s.sp.deadline <= t0 + 2500 || s.sp.deadline <= Date.now() + 5);
  Y.tick(s, Math.max(t0 + 2500, Date.now())); assert.strictEqual(s.sp.round, r + 1); assert.strictEqual(s.sp.stage, 'desc'); }
ok('Next round: all ready (the unmasked too) → next round early');

// English guesses: accents, case, punctuation and a leading article don't matter; every pack word is a clean string
{ assert.strictEqual(Y.norm('The Crème Brûlée'), Y.norm('creme brulee')); assert.strictEqual(Y.norm('a  pain-au-chocolat!'), Y.norm('Pain au chocolat')); assert.notStrictEqual(Y.norm('Cat'), Y.norm('Lynx'));
  const W = require('../games/oddone/words.js'); assert(W.ALL.length >= 150); W.ALL.forEach(p => { assert(p.a && p.b && p.a !== p.b && Y.norm(p.a) && Y.norm(p.a) !== Y.norm(p.b)); });
  assert.deepStrictEqual(Y.OPTS_OK.pack, W.IDS); }
ok('guesses forgive accents, case and articles; ' + require('../games/oddone/words.js').ALL.length + ' pairs, all distinct');
// the beat: the last move holds the phase on screen ~0.9 s; no moves or bot moves meanwhile; then it moves on
{ const s = room(5); s.players.forEach(p => assert.ifError(Y.act(s, p.name, { type: 'seen' }, 1000))); assert.strictEqual(s.sp.stage, 'see'); assert.strictEqual(s.sp.hold, 'round'); assert.deepStrictEqual(Y.needed(s), []);
  assert.strictEqual(Y.tick(s, 1000 + Y.BEAT_MS - 1), false); Y.tick(s, 1000 + Y.BEAT_MS); assert.strictEqual(s.sp.stage, 'desc');
  let g = 0; while (s.sp.stage === 'desc' && !s.sp.hold && g++ < 9) assert.ifError(Y.act(s, Y.view(s, null).speaker, { type: 'done' }, 2000)); assert.strictEqual(s.sp.hold, 'vote'); assert(Y.act(s, 'A', { type: 'done' }, 2000)); flush(s); assert.strictEqual(s.sp.stage, 'vote');
  const al = s.players.map(p => p.name); al.forEach(n => assert.ifError(Y.act(s, n, { type: 'vote', target: n === 'B' ? 'C' : 'B' }, 3000))); assert.strictEqual(s.sp.hold, 'tally'); assert.strictEqual(Y.view(s, 'A').ms, null);
  Y.act(s, 'A', { type: 'vote', target: 'C' }, 3100); assert.strictEqual(s.sp.votes.A, 'B'); flush(s); assert.strictEqual(s.sp.out.name, 'B'); }
ok('each phase finishes on screen: a beat after the last Seen it, Done and vote');
// the end keeps the story: every unmasking in order, with votes and the last guess
{ const s = room(5); seeAll(s); speakAll(s); voteOut(s, role(s, 'civ')[0]); next(s); speakAll(s); const sp = role(s, 'oddone')[0]; voteOut(s, sp); act(s, sp, { type: 'guess', text: 'nope' }); next(s);
  const h = Y.view(s, 'A').history; assert.strictEqual(h.length, 2); assert.strictEqual(h[0].role, 'civ'); assert.strictEqual(h[0].votes, 4); assert.strictEqual(h[1].name, sp); assert.deepStrictEqual(h[1].guess, { text: 'nope', ok: false }); }
ok('the history records each round: who, role, votes, the last guess');
// the last guess always has a clock (30 s), even with no describe clock
{ const s = room(6, { blank: 1 }); seeAll(s); speakAll(s); voteOut(s, role(s, 'blank')[0]); assert.strictEqual(s.sp.stage, 'guess'); assert(s.sp.deadline); Y.tick(s, s.sp.deadline); assert.strictEqual(s.sp.stage, 'out'); }
ok('the last guess runs on a 30 s clock by default');
// D13: the engine writes no text: its errors and log lines are string-table keys ({ k, p }) that all exist and fill in
{ global.I18N = require('../i18n.js'); require('../games/oddone/strings.js');
  const said = m => { assert(m && typeof m === 'object' && /^oddone\.(err|log)\./.test(m.k), JSON.stringify(m)); assert(I18N.has(m.k), 'missing ' + m.k); const txt = I18N.msg(m); assert(txt && !/\{=?\w+\}/.test(txt), m.k + ': ' + txt); return txt; };
  const s = room(5); seeAll(s); speakAll(s);
  assert.strictEqual(said(Y.act(s, 'A', { type: 'vote', target: 'A' })), 'You cannot vote for yourself');
  assert.strictEqual(Y.act(s, 'A', { type: 'vote', target: 'A' }).k, 'oddone.err.self');
  said(Y.act(s, 'A', { type: 'done' })); said(Y.act(s, 'A', { type: 'nope' })); said(Y.act(s, 'Z', { type: 'seen' })); said(Y.act(s, 'A', { type: 'guess', text: 'x' })); said(Y.start(s)); said(Y.again(s));
  const s3 = E.newRoom(); s3.gameId = 'oddone'; ['A', 'B', 'C'].forEach((n, i) => E.claim(s3, 'c' + i, n)); assert.strictEqual(said(Y.start(s3)), 'Odd One Out needs at least 4 players');
  const lines = []; for (let g = 0; g < 15; g++) { const r = room(8, { blank: 1 }); let now = Date.now(), steps = 0;
    while (r.phase === 'play' && steps++ < 3000) { let moved = false; for (const n of Y.needed(r)) { const m = Y.botMove(r, n); if (m) { assert.ifError(Y.act(r, n, m, now)); moved = true; break; } } if (!moved) { now = Math.max(now, Y.due(r)[0]); Y.tick(r, now); } }
    lines.push.apply(lines, r.log); }
  const r = room(5); Y.kick(r, 'A'); lines.push.apply(lines, r.log);
  lines.forEach(said); assert(lines.some(l => l.k === 'oddone.log.left') && lines.some(l => /^oddone\.log\.win\./.test(l.k)));
  assert.strictEqual(I18N.msg({ k: 'oddone.log.out.civ', p: { name: '<b>' } }), '🎭 &lt;b&gt; unmasked: Guest'); }
ok('errors and log lines are string-table keys; every one exists and renders (names escaped)');
console.log('all Odd One Out checks passed');
