// node test/surething-sim.js — Sure Thing engine: the bank, question picking (no repeats in a room), the read / ask / reveal
// flow, answer timing (server receive time, the phone's clock credit, the grace window), scoring (speed, streaks, Sure Thing,
// the Final, negatives), leavers, timeouts, bots with realistic accuracy and speed, and hundreds of bot games at 2–12 players
const E = require('../games/brew/engine.js');
const G = require('../games/surething/engine.js')(E);
const Q = require('../games/surething/questions.en.js');
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K', 'L', 'M', 'N'];
// the lobby's claim() still caps unknown games at 8 seats (games/brew/engine.js), so seat the table directly.
// room(n) plays 25 questions (5 Sure Things: the rule tests below count on it); room(n, {}) takes the real defaults
function room(n, o, keep) {
  const s = keep || E.newRoom(); s.gameId = 'surething'; s.cgOpts = null; s.qzOpts = Object.assign({}, o === undefined ? { questions: 25 } : o);
  if (!keep) NAMES.slice(0, n).forEach((nm, i) => { s.claims[nm] = 'c' + i; });
  assert.ifError(G.start(s));
  return s;
}
const names = s => s.players.map(p => p.name);
const score = (s, n) => s.players.find(p => p.name === n).score;
const run = s => G.tick(s, s.qz.deadline);              // let a timed moment run out
const toAsk = s => { while (s.qz.stage !== 'ask') run(s); return s.qz.openAt; };
const answer = (s, n, pick, after, ms) => G.act(s, n, ms == null ? { type: 'answer', pick } : { type: 'answer', pick, ms }, s.qz.openAt + after);
const right = s => s.qz.cur.right, wrong = s => (s.qz.cur.right + 1) % 4;

/* ---------- the bank ---------- */
{
  const ids = new Set(), cats = new Set(Q.CATS.map(c => c.id)), per = {};
  Q.Q.forEach(r => {
    assert.strictEqual(r.length, 8, r[0]);
    const [id, cat, d, text, ...op] = r;
    assert(/^[a-z]+\d\d$/.test(id), 'id ' + id); assert(!ids.has(id), 'duplicate id ' + id); ids.add(id);
    assert(cats.has(cat), 'category ' + cat); assert([1, 2, 3].indexOf(d) >= 0, 'difficulty ' + id);
    assert(text.length >= 12 && text.length <= 115, 'question length ' + id + ' ' + text.length); assert(/\?$/.test(text), 'ends with ? ' + id);
    assert.strictEqual(new Set(op.map(x => x.toLowerCase())).size, 4, 'four different options ' + id);
    op.forEach(x => { assert(x.length >= 1 && x.length <= 26, 'option length ' + id + ' "' + x + '"'); assert(x === x.trim()); });
    assert(!/[—]/.test(text + op.join('')), 'no em dash ' + id);
    assert(!/\b(currently|latest|newest|this year|nowadays|recently)\b/i.test(text), 'no time-bound wording ' + id);
    assert(!/'/.test(text + op.join('')), 'typographic apostrophes ' + id);
    per[cat] = per[cat] || { n: 0, d: [0, 0, 0, 0] }; per[cat].n++; per[cat].d[d]++;
  });
  assert(Q.Q.length >= 400, 'at least 400 questions');
  Object.keys(per).forEach(c => { assert(per[c].n >= 40, c); [1, 2, 3].forEach(d => assert(per[c].d[d] >= 5, c + ' d' + d)); });
  assert.strictEqual(Object.keys(per).length, 10);
  ok(Q.Q.length + ' questions in ' + Object.keys(per).length + ' categories: ' + Object.keys(per).map(c => c + ' ' + per[c].n + ' (' + per[c].d.slice(1).join('/') + ')').join(', '));
  // same question text twice is a copy-paste slip
  assert.strictEqual(new Set(Q.Q.map(r => r[3])).size, Q.Q.length);
  ok('ids unique, four distinct options, lengths fit a phone, no time-bound wording, no duplicate questions');
}

/* ---------- seats, options ---------- */
{ const s = E.newRoom(); s.gameId = 'surething'; s.claims.A = 'c0'; assert(G.start(s)); }
{ const s = E.newRoom(); s.gameId = 'surething'; NAMES.concat(['O']).forEach((n, i) => { s.claims[n] = 'c' + i; }); assert(G.start(s)); }
{ const s = room(2); assert.strictEqual(s.players.length, 2); const t = room(12); assert.strictEqual(t.players.length, 12); }
{ const s = room(4, {}); assert.strictEqual(s.qz.n, 20); assert.strictEqual(s.qz.tokens.A, 4); assert.strictEqual(s.qz.stage, 'intro');
  const t = room(4, { questions: 10, askSec: 10 }); assert.strictEqual(t.qz.n, 10); assert.strictEqual(t.qz.tokens.A, 2); toAsk(t); assert.strictEqual(t.qz.closeAt - t.qz.openAt, 10000); }
ok('2–12 players; 20 questions and 4 Sure Things by default (N/5); options change both');

/* ---------- the plan: categories spread, difficulty climbs, the Final is medium ---------- */
for (let t = 0; t < 200; t++) {
  const n = [10, 15, 20, 25][t % 4], p = G.planGame(n);
  assert.strictEqual(p.length, n);
  for (let i = 1; i < n; i++) assert.notStrictEqual(p[i].cat, p[i - 1].cat, 'no category twice in a row');
  const c = {}; p.forEach(x => { c[x.cat] = (c[x.cat] || 0) + 1; }); assert(Math.max(...Object.values(c)) <= Math.ceil(n / 10), 'categories even');
  assert.strictEqual(p[n - 1].d, 2);
  const avg = (a, b) => p.slice(a, b).reduce((x, y) => x + y.d, 0) / (b - a);
  if (n >= 15) assert(avg(0, Math.floor(n / 3)) < avg(Math.floor(2 * n / 3), n - 1) + 0.01);
}
ok('the plan: no category twice in a row, every category once before any twice, difficulty climbs, the Final is level 2');

/* ---------- a whole game's questions: no repeats; across games in the same room: no repeats until the bank runs dry ---------- */
function playOut(s, f) { let t = Date.now(); while (s.phase === 'play') { const need = G.needed(s); if (need.length) { const n0 = need[0]; const m = f ? f(s, n0) : G.botMove(s, n0); assert.ifError(G.act(s, n0, m, Math.max(t, s.qz.openAt + 1))); continue; } t = Math.max(t, G.due(s)[0]); G.tick(s, t); } return s; }
{
  const s = E.newRoom(); s.gameId = 'surething'; ['A', 'B', 'C'].forEach((n, i) => { s.claims[n] = 'c' + i; });
  const seen = new Set(); let games = 0, dup = 0;
  while (seen.size + 25 <= Q.Q.length) {
    room(3, { questions: 25 }, s); playOut(s); games++;
    s.qz.hist.forEach(h => { if (seen.has(h.id)) dup++; seen.add(h.id); });
    assert.strictEqual(new Set(s.qz.hist.map(h => h.id)).size, 25);
    G.again(s);
  }
  assert.strictEqual(dup, 0, 'no question twice in a room before the bank runs dry');
  // keep going past the end of the bank: the room's memory starts over, a game never repeats within itself
  for (let k = 0; k < 4; k++) { room(3, { questions: 25 }, s); playOut(s); assert.strictEqual(new Set(s.qz.hist.map(h => h.id)).size, 25); G.again(s); }
  ok(games + ' games of 25 in one room with no repeated question (' + seen.size + ' of ' + Q.Q.length + ' used); then the memory resets cleanly');
}

/* ---------- read: the question without its options; arming a Sure Thing ---------- */
{ const s = room(3); run(s); const g = s.qz; assert.strictEqual(g.stage, 'read');
  const v = G.view(s, 'A'); assert(v.q.text && v.q.opts === null && v.q.right === null); assert.strictEqual(v.mine.tokens, 5);
  assert(G.act(s, 'A', { type: 'answer', pick: 0 }));
  assert.ifError(G.act(s, 'A', { type: 'sure', on: true })); assert(G.view(s, 'B').players[0].armed);
  assert.ifError(G.act(s, 'A', { type: 'sure', on: false })); assert.ifError(G.act(s, 'A', { type: 'sure', on: true }));
  assert.strictEqual(s.events.filter(e => e.type === 'sure').length, 3);
  assert.deepStrictEqual(G.needed(s).sort(), ['B', 'C']);        // the read clock runs out by itself; these only let bots decide
  const r = g.deadline - g.stageAt; assert(r >= 3000 && r <= 6000);
  run(s); assert.strictEqual(g.stage, 'ask'); assert(g.sure.A); assert.strictEqual(g.tokens.A, 4);
  assert(G.act(s, 'B', { type: 'sure', on: true }), 'no betting once the options are up');
  const va = G.view(s, 'A'); assert.strictEqual(va.q.opts.length, 4); assert.strictEqual(va.q.right, null); assert(va.mine.sure);
  assert(!JSON.stringify(G.view(s, 'B')).includes('"right":' + g.cur.right + ',"picks"'));
}
// no tokens left: no betting; the token is spent only if it is still armed when the options open
{ const s = room(3, { questions: 10 }); run(s); s.qz.tokens.A = 0; assert(G.act(s, 'A', { type: 'sure', on: true })); assert(G.needed(s).indexOf('A') < 0); }
ok('read: options hidden, a Sure Thing arms and disarms (public), spent when the options open, then locked');

/* ---------- answer timing ---------- */
{ const s = room(3); toAsk(s); const T = s.qz.closeAt - s.qz.openAt; assert.strictEqual(T, 15000); assert.strictEqual(s.qz.deadline - s.qz.closeAt, G.GRACE_MS);
  // server time only
  assert.ifError(answer(s, 'A', 0, 3000)); assert.strictEqual(s.qz.ans.A.ms, 3000);
  assert(answer(s, 'A', 1, 3500), 'one answer only');
  // a phone that saw the options late tells its own clock: up to LAG_MS is credited back
  assert.ifError(answer(s, 'B', 0, 3000, 2700)); assert.strictEqual(s.qz.ans.B.ms, 2700);
  assert.ifError(answer(s, 'C', 0, 3000, 100)); assert.strictEqual(s.qz.ans.C.ms, 3000 - G.LAG_MS, 'a claim can never win more than LAG_MS');
}
{ const s = room(3); toAsk(s);
  assert.ifError(answer(s, 'A', 2, 9000, 12000)); assert.strictEqual(s.qz.ans.A.ms, 12000, 'claiming slower only hurts you');
  assert.ifError(answer(s, 'B', 0, 15000 + G.GRACE_MS - 50)); assert.strictEqual(s.qz.ans.B.ms, 15000, 'the grace window counts as the buzzer');
  assert(answer(s, 'C', 0, 15000 + G.GRACE_MS + 1), 'after the grace: too late');
  assert(G.act(s, 'C', { type: 'answer', pick: 4 }, s.qz.openAt + 100)); assert(G.act(s, 'C', { type: 'answer', pick: 1.5 }, s.qz.openAt + 100)); assert(G.act(s, 'C', { type: 'answer' }, s.qz.openAt + 100));
  assert.ifError(G.act(s, 'C', { type: 'answer', pick: 1, ms: 'fast' }, s.qz.openAt + 4000)); assert.strictEqual(s.qz.ans.C.ms, 4000);
}
ok('timing: server receive time; a phone can win back at most ' + G.LAG_MS + ' ms; slower claims stand; grace ' + G.GRACE_MS + ' ms = the buzzer');

/* ---------- scoring ---------- */
assert.strictEqual(G.speedPts(0, 15000), 1000); assert.strictEqual(G.speedPts(15000, 15000), 500); assert.strictEqual(G.speedPts(7500, 15000), 750);
assert.strictEqual(G.speedPts(1234, 15000) % 10, 0); assert.strictEqual(G.speedPts(-5, 15000), 1000); assert.strictEqual(G.speedPts(99999, 15000), 500);
assert.deepStrictEqual([1, 2, 3, 4, 5, 9].map(G.streakBonus), [0, 100, 200, 300, 300, 300]);
{ const s = room(4); run(s); assert.ifError(G.act(s, 'B', { type: 'sure', on: true })); assert.ifError(G.act(s, 'D', { type: 'sure', on: true })); toAsk(s);
  answer(s, 'A', right(s), 0); answer(s, 'B', right(s), 7500); answer(s, 'C', wrong(s), 1000); answer(s, 'D', wrong(s), 2000);
  assert(s.qz.beat); assert.deepStrictEqual(G.needed(s), []); run(s); assert.strictEqual(s.qz.stage, 'reveal');
  const r = s.qz.res;
  assert.strictEqual(score(s, 'A'), 1000); assert.strictEqual(score(s, 'B'), 1500); assert.strictEqual(score(s, 'C'), 0); assert.strictEqual(score(s, 'D'), -1000);
  assert.strictEqual(r.fastest, 'A'); assert.strictEqual(r.nRight, 2); assert.strictEqual(r.counts.reduce((a, b) => a + b, 0), 4);
  assert.deepStrictEqual(r.rankAfter, { B: 1, A: 2, C: 3, D: 4 });
  const v = G.view(s, 'D'); assert.strictEqual(v.q.right, right(s)); assert.strictEqual(v.mine.res.pts, -1000); assert(v.res.picks.A.ok);
}
ok('points: 1000 → 500 by answer time; Sure Thing doubles a right answer, costs 1000 on a wrong one; scores go negative');
// a timeout: no answer scores 0, an armed Sure Thing with no answer still costs; the clock moves on by itself
{ const s = room(3); run(s); G.act(s, 'C', { type: 'sure', on: true }); toAsk(s); answer(s, 'A', right(s), 2000);
  assert(!s.qz.beat); run(s); assert.strictEqual(s.qz.stage, 'reveal');
  assert.strictEqual(score(s, 'B'), 0); assert.strictEqual(score(s, 'C'), -1000); assert.strictEqual(s.qz.res.picks.B.pick, null); }
ok('timeouts: no answer scores 0 and breaks the streak; a Sure Thing on no answer still costs 1000');
// streaks: right, right, right, wrong, right
{ const s = room(2); const seq = [1, 1, 1, 0, 1], got = [];
  seq.forEach(k => { toAsk(s); answer(s, 'A', k ? right(s) : wrong(s), 0); answer(s, 'B', wrong(s), 0); const b = score(s, 'A'); run(s); got.push(score(s, 'A') - b); run(s); });
  assert.deepStrictEqual(got, [1000, 1100, 1200, 0, 1000]); assert.strictEqual(s.qz.stats.A.bestStreak, 3); }
// a streak bonus is never doubled by a Sure Thing
{ const s = room(2); toAsk(s); answer(s, 'A', right(s), 0); answer(s, 'B', right(s), 0); run(s); run(s);
  G.act(s, 'A', { type: 'sure', on: true }); toAsk(s); answer(s, 'A', right(s), 0); answer(s, 'B', right(s), 0); run(s);
  assert.strictEqual(s.qz.res.picks.A.pts, 2000 + 100); assert.strictEqual(s.qz.res.picks.B.pts, 1000 + 100); }
ok('streaks: +100 / +200 / +300 from the 2nd right answer in a row, reset on a miss, never doubled');
// the Final doubles everything, a missed Sure Thing there costs 2000
{ const s = room(3, { questions: 10 }); while (s.qz.idx < 9) { run(s); }
  assert.strictEqual(s.qz.stage, 'read'); assert(G.view(s, 'A').q.final);
  assert.strictEqual(s.qz.deadline - s.qz.stageAt, G.readMs(G.BY_ID[s.qz.cur.id], true));
  ['A', 'B', 'C'].forEach(n => { s.qz.streak[n] = 0; s.qz.tokens[n] = 1; });
  G.act(s, 'A', { type: 'sure', on: true }); G.act(s, 'C', { type: 'sure', on: true });
  toAsk(s); const b = {}; names(s).forEach(n => { b[n] = score(s, n); });
  answer(s, 'A', right(s), 0); answer(s, 'B', right(s), 0); answer(s, 'C', wrong(s), 0); run(s);
  assert.strictEqual(score(s, 'A') - b.A, 4000); assert.strictEqual(score(s, 'B') - b.B, 2000); assert.strictEqual(score(s, 'C') - b.C, -2000);
  run(s); assert.strictEqual(s.phase, 'over'); }
ok('the Final: double points (2000, 4000 with a Sure Thing), a missed Sure Thing costs 2000, then the end');

/* ---------- the flow: rounds of 5, a board between rounds, numbers sorted ---------- */
{ const s = room(3, { questions: 15 }); const stages = [s.qz.stage], boards = [];
  while (s.phase === 'play') { run(s); if (s.qz.stage === 'board') boards.push(s.qz.idx + 1); stages.push(s.qz.stage); }
  assert.deepStrictEqual(boards, [5, 10]); assert.strictEqual(stages[0], 'intro'); assert.strictEqual(s.qz.why, null);
  assert.strictEqual(stages.filter(x => x === 'read').length, 15);
  assert.strictEqual(s.events.filter(e => e.type === 'round').length >= 1, true); }
{ const q = { opts: ['1989', '1991', '1,985', '−273 °C'] }; assert.deepStrictEqual(G.orderOf(q), [3, 2, 0, 1]);
  const w = { opts: ['Rome', 'Milan', 'Naples', 'Turin'] }; const seen = new Set(); for (let i = 0; i < 60; i++) seen.add(G.orderOf(w)[0]); assert.strictEqual(seen.size, 4); }
ok('rounds of 5 with a board between them (not after the last); numeric options low to high, others shuffled');

/* ---------- leavers ---------- */
{ const s = room(4); toAsk(s); answer(s, 'A', right(s), 1000); answer(s, 'B', right(s), 1000); answer(s, 'C', right(s), 1000);
  assert(!s.qz.beat); G.kick(s, 'D'); assert(s.qz.beat, 'the leaver is not waited for'); run(s);
  assert(!('D' in s.qz.res.picks)); assert(G.act(s, 'D', { type: 'answer', pick: 0 })); }
{ const s = room(3); run(s); G.act(s, 'C', { type: 'sure', on: true }); G.kick(s, 'C'); toAsk(s); assert(!s.qz.sure.C); assert.strictEqual(s.qz.tokens.C, 5); }
{ const s = room(3); toAsk(s); answer(s, 'C', right(s), 500); G.kick(s, 'C'); answer(s, 'A', wrong(s), 1000); answer(s, 'B', wrong(s), 1000); run(s);
  assert(s.qz.res.picks.C.ok, 'an answer given before leaving still counts'); }
{ const s = room(3); G.kick(s, 'A'); assert.strictEqual(s.phase, 'play'); G.kick(s, 'B'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.qz.why, 'empty'); }
{ const s = room(2); toAsk(s); G.kick(s, 'B'); assert.strictEqual(s.phase, 'over'); assert.deepStrictEqual(s.qz.winners.length >= 1, true); }
ok('leavers: not waited for, an armed token is not spent, an answer already in still counts, under 2 players ends it');

/* ---------- host, reserved types ---------- */
{ const s = room(4); assert(G.act(s, 'B', { type: 'endgame' })); assert.ifError(G.act(s, 'A', { type: 'endgame' })); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.qz.why, 'host'); }
{ const s = room(3); toAsk(s); for (const t of ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping', 'vote']) assert.strictEqual(G.act(s, 'A', { type: t }), 'Not a move'); }
{ const s = room(3); toAsk(s); ['A', 'B', 'C'].forEach(n => answer(s, n, 0, 1000)); assert.strictEqual(G.act(s, 'A', { type: 'sure', on: true }), 'One moment'); }
ok('the host ends early; reserved message types are not moves; nothing moves during the beat');

/* ---------- the view never leaks ---------- */
{ const s = room(4); run(s); const vr = JSON.stringify(G.view(s, 'A')); toAsk(s); answer(s, 'B', 2, 1000);
  const va = G.view(s, 'A', s.qz.openAt + 1000); assert.strictEqual(va.q.right, null); assert.strictEqual(va.res, null); assert.strictEqual(va.mine.pick, null);
  assert.strictEqual(va.players.find(p => p.name === 'B').done, true); assert(!JSON.stringify(va).includes('"pick":2'));
  assert(!JSON.stringify(va).includes('"bot"') && !JSON.stringify(va).includes('"know"'));
  assert.strictEqual(va.msAnswer, 14000); assert.strictEqual(va.msTotal, 15000 + G.GRACE_MS); assert(!vr.includes('"opts":["'));
  const tv = G.view(s, null); assert.strictEqual(tv.mine, null); assert.strictEqual(tv.q.right, null); }
ok('the view: no options while reading, no right answer or other picks before the reveal, no bot plans; the TV view works');

/* ---------- bots ---------- */
{ const by = [0, { n: 0, r: 0, ms: 0 }, { n: 0, r: 0, ms: 0 }, { n: 0, r: 0, ms: 0 }]; let sure = 0, sureOk = 0, bets = 0, qs = 0;
  for (let t = 0; t < 120; t++) {
    const s = room(6); let now = Date.now();
    while (s.phase === 'play') {
      const need = G.needed(s);
      if (need.length) { const n0 = need[0], m = G.botMove(s, n0); assert(m, 'bot move in ' + s.qz.stage);
        if (m.type === 'answer') { assert(m.ms >= 1600 && m.ms <= 15000 - 400); const d = s.qz.cur.d; by[d].n++; by[d].ms += m.ms; if (m.pick === s.qz.cur.right) by[d].r++; }
        assert.ifError(G.act(s, n0, m, s.qz.stage === 'ask' ? s.qz.openAt + 1500 : now)); continue; }
      if (s.qz.stage === 'reveal') { qs++; Object.values(s.qz.res.picks).forEach(p => { if (p.sure) { sure++; if (p.ok) sureOk++; } }); }
      now = G.due(s)[0]; G.tick(s, now);
    }
    names(s).forEach(n => { bets += (s.qz.stats[n] || {}).sure || 0; assert.strictEqual(s.qz.tokens[n], 5 - ((s.qz.stats[n] || {}).sure || 0)); });
  }
  const acc = [1, 2, 3].map(d => by[d].r / by[d].n), spd = [1, 2, 3].map(d => by[d].ms / by[d].n / 1000);
  assert(acc[0] > acc[1] && acc[1] > acc[2], 'harder questions, fewer right'); assert(acc[0] > 0.8 && acc[0] < 0.97); assert(acc[2] > 0.45 && acc[2] < 0.7);
  assert(spd[0] < spd[2], 'harder questions take longer'); assert(spd[0] > 2.5 && spd[2] < 9);
  assert(sureOk / sure > 0.65 && sureOk / sure < 0.9, 'bots bet mostly when they know, and sometimes get burnt'); assert(bets / (120 * 6) > 3, 'bots spend most of their tokens');
  ok('bots: right ' + acc.map(x => Math.round(100 * x) + '%').join(' / ') + ' and ' + spd.map(x => x.toFixed(1) + ' s').join(' / ') + ' on levels 1 / 2 / 3; ' +
    Math.round(100 * sureOk / sure) + '% of their Sure Things land; ' + (bets / 720).toFixed(1) + ' of 5 tokens spent a game');
}
// a bot's claimed time stands although the server saw it sooner (the server's bot loop acts after 1.5 s)
{ const s = room(3); toAsk(s); const m = G.botMove(s, 'A'); assert.ifError(G.act(s, 'A', m, s.qz.openAt + 1500)); assert.strictEqual(s.qz.ans.A.ms, m.ms); }
ok('a bot answers at its planned time (sent as msg.ms), not at the server bot loop\'s tick');

/* ---------- hundreds of games: 2–12 players, bots, timeouts, leavers; they all end and every point is accounted for ---------- */
{
  const NG = 440; let total = 0, neg = 0, swings = 0, finalFlips = 0;
  const wins = {}, games = {};
  for (let gi = 0; gi < NG; gi++) {
    const n = 2 + (gi % 11), o = { questions: [10, 15, 20, 25, 30][gi % 5], askSec: [10, 15, 20][gi % 3] }, s = room(n, o);
    let t = Date.now(), steps = 0;
    const leaver = gi % 7 === 3 && n > 2 ? names(s)[n - 1] : null, leaveAt = 40 + (gi % 50);
    while (s.phase === 'play' && steps < 20000) {
      steps++;
      if (leaver && steps === leaveAt && !s.players.find(p => p.name === leaver).gone) G.kick(s, leaver);
      const need = G.needed(s);
      // a few players doze off now and then (no bet, no answer): the clocks move the game on
      const lazy = need.filter(x => (x.charCodeAt(0) * 7 + s.qz.idx + gi) % 9 === 0);
      const n0 = need.find(x => lazy.indexOf(x) < 0);
      if (n0) { const m = G.botMove(s, n0); assert(m, 'bot has a move ' + s.qz.stage); const at = s.qz.stage === 'ask' ? Math.max(t, s.qz.openAt + m.ms) : t;
        assert.ifError(G.act(s, n0, m, at)); continue; }
      if (s.qz.stage === 'reveal' && s.qz.res) {
        const a = s.qz.res.rankBefore, b = s.qz.res.rankAfter; if (Object.keys(a).some(k => a[k] === 1 && b[k] !== 1)) { swings++; if (s.qz.res.final) finalFlips++; }
      }
      const d = G.due(s)[0]; assert(d, 'a clock while nobody can move: ' + s.qz.stage); t = Math.max(t, d); assert(G.tick(s, t));
    }
    assert.strictEqual(s.phase, 'over', 'game ' + gi + ' ended');
    const sum = s.players.reduce((a, p) => a + p.score, 0), hsum = s.qz.hist.reduce((a, h) => a + Object.values(h.picks).reduce((b, x) => b + x.pts, 0), 0);
    assert.strictEqual(sum, hsum, 'every point comes from a question');
    s.qz.hist.forEach(h => Object.values(h.picks).forEach(x => { assert(x.pts % 10 === 0); if (x.ok) assert(x.pts > 0); else assert(x.pts === 0 || (x.sure && x.pts < 0)); }));
    if (s.qz.why !== 'empty') assert.strictEqual(s.qz.hist.length, o.questions);
    assert.strictEqual(new Set(s.qz.hist.map(h => h.id)).size, s.qz.hist.length);
    const best = Math.max(...s.players.map(p => p.score)); s.qz.winners.forEach(w => assert.strictEqual(score(s, w), best));
    if (s.qz.hist.some(h => Object.values(h.picks).some(x => x.sure && !x.ok))) neg++;
    names(s).forEach((nm, i) => { const k = n + ':' + i; games[k] = (games[k] || 0) + 1; if (s.qz.winners.indexOf(nm) >= 0) wins[k] = (wins[k] || 0) + 1; });
    total++;
  }
  ok(total + ' bot games (2–12 players, 10–30 questions, every clock, dozers and leavers) all ended; points add up; ' +
    swings + ' lead changes (' + finalFlips + ' on the Final); a Sure Thing burns someone in ' + Math.round(100 * neg / total) + '% of games');
  for (const n of [2, 6, 12]) { const row = []; for (let i = 0; i < n; i++) { const k = n + ':' + i; row.push(Math.round(100 * (wins[k] || 0) / (games[k] || 1)) + '%'); } console.log('   seat wins at ' + n + ': ' + row.join(' ')); }
}

/* ---------- game length: the default game with people-like answer times (the slowest phone closes each question) ---------- */
{ const mins = [];
  for (const n of [4, 8, 12]) {
    const s = room(n, {}); let t = Date.now(); const t0 = t;
    while (s.phase === 'play') {
      const need = G.needed(s);
      if (s.qz.stage === 'ask' && need.length) { // everyone answers at their planned time, plus a little table chatter
        const n0 = need[0], m = G.botMove(s, n0); assert.ifError(G.act(s, n0, m, s.qz.openAt + Math.min(m.ms + 1500, 15000))); t = Math.max(t, s.qz.openAt + Math.min(m.ms + 1500, 15000)); continue; }
      if (s.qz.stage === 'read' && need.length) { const n0 = need[0]; assert.ifError(G.act(s, n0, G.botMove(s, n0), t)); continue; }
      t = Math.max(t, G.due(s)[0]); G.tick(s, t);
    }
    mins.push(n + ' players ' + ((t - t0) / 60000).toFixed(1) + ' min');
  }
  ok('a default game (20 questions, 15 s) lasts about ' + mins.join(', '));
}
console.log('ALL OK');
