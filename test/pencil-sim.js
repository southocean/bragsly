// node test/pencil-sim.js — Pass the Pencil engine: seats and chain length, who works on which book, writing, the ink codec
// and its caps, dares (dealing, coercion, hidden from the guesser), beats, clocks (drafts, the pencil fairy), leavers,
// the reveal (order, pages, Next, stars), bots, sizes on the wire, and hundreds of bot games that all end
const E = require('../games/brew/engine.js');
const G = require('../games/pencil/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K', 'L', 'M'];
const I = G.ink;
if (E.setCaps) E.setCaps(g => (g === 'pencil' ? 10 : 8));   // what the router does with meta.cap: 10
function room(n, o, bots) {
  // the lobby's seat cap: newer brew takes it from the router (E.setCaps, from meta.cap); older brew hard-codes a table, where
  // pencil isn't listed yet, so seat as a 10-seat game there
  const s = E.newRoom(); s.gameId = E.setCaps ? 'pencil' : 'zingers'; s.pcOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, (bots && bots.indexOf(nm) >= 0 ? 'bot:' : 'c') + i, nm)));
  s.gameId = 'pencil';
  assert.ifError(G.start(s));
  return s;
}
const act = (s, n, m, t) => assert.ifError(G.act(s, n, m, t || Date.now()));
const names = s => s.players.map(p => p.name);
const run = s => G.tick(s, s.pc.deadline);                     // let a timed moment run out
const book = (s, n) => { const g = s.pc; return (g.order.indexOf(n) - g.k + g.n) % g.n; };
const sq = (x, y, r, c) => ({ c: c == null ? 1 : c, w: 1, pts: [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r], [x - r, y - r]] });
const pic = (k) => I.encode([sq(256, 256, 40 + (k % 100)), sq(100, 100, 20)]);
// everyone does their task with something recognisable of their own
function doAll(s, f) { for (const n of names(s)) { if (s.players.find(p => p.name === n).gone) continue; const t = G.view(s, n).task; if (!t || t.done) continue;
  const m = t.kind === 'draw' ? { type: 'draw', d: pic(s.pc.k * 7 + names(s).indexOf(n)) } : { type: t.kind, text: f ? f(n, t) : n + ' page ' + s.pc.k };
  act(s, n, m); } }
function playToReveal(s, f) { while (s.pc.stage !== 'reveal') { doAll(s, f); assert(s.pc.beat); run(s); } }

// seats: 3–10
{ const s = E.newRoom(); s.gameId = 'pencil'; ['A', 'B'].forEach((n, i) => E.claim(s, 'c' + i, n)); assert(G.start(s)); }
{ const s = room(10); assert.strictEqual(s.players.length, 10); }
ok('3–10 players');

// chain length: odd (ends on a guess), never longer than the table, short caps at 5
const LEN = { 3: 3, 4: 3, 5: 5, 6: 5, 7: 7, 8: 7, 9: 9, 10: 9 };
for (let n = 3; n <= 10; n++) {
  assert.strictEqual(G.chainLen(n, 'full'), LEN[n]); assert.strictEqual(G.chainLen(n, 'short'), Math.min(5, LEN[n]));
  assert(G.chainLen(n, 'full') <= n); assert.strictEqual(G.kindOf(G.chainLen(n, 'full') - 1), n === 3 || n === 4 ? 'guess' : 'guess');
  const s = room(n, { length: n % 2 ? 'full' : 'short' }); assert.strictEqual(s.pc.L, G.chainLen(n, s.pcOpts.length));
}
['write', 'draw', 'guess', 'draw', 'guess'].forEach((k, i) => assert.strictEqual(G.kindOf(i), k));
ok('chains: write, draw, guess, … always ending on a guess; L = n or n − 1 (min 3), short ≤ 5');

// the pass: every step each player works on exactly one book; nobody touches a book twice; you always receive from the seat before
for (const n of [3, 4, 6, 9, 10]) {
  const s = room(n), g = s.pc;
  playToReveal(s);
  g.sheets.forEach((sh, j) => {
    assert.strictEqual(sh.steps.length, g.L); assert.strictEqual(sh.steps[0].by, sh.owner);
    const by = sh.steps.map(x => x.by); assert.strictEqual(new Set(by).size, by.length, 'a player twice in one book');
    for (let k = 1; k < g.L; k++) { const a = g.order.indexOf(by[k - 1]), b = g.order.indexOf(by[k]); assert.strictEqual(b, (a + 1) % n); }
    sh.steps.forEach((x, k) => assert.strictEqual(x.kind, k % 2 ? 'draw' : 'text'));
  });
  for (let k = 0; k < g.L; k++) { const who = g.sheets.map(sh => sh.steps[k].by); assert.strictEqual(new Set(who).size, n); }
}
ok('the pass: one book each per step, nobody twice in a book, always from the seat before');

// writing: 3 ideas each, all different across the table; the dice flag only for an idea; text cleaned and capped
{ const s = room(5), all = [];
  names(s).forEach(n => { const t = G.view(s, n).task; assert.strictEqual(t.kind, 'write'); assert.strictEqual(t.ideas.length, 3); all.push(...t.ideas); assert.strictEqual(t.prev, null); });
  assert.strictEqual(new Set(all).size, 15);
  const idea = G.view(s, 'A').task.ideas[1]; act(s, 'A', { type: 'write', text: idea, dice: true }); assert(s.pc.sheets[0].steps[0].dice);
  act(s, 'B', { type: 'write', text: 'my own', dice: true }); assert(!s.pc.sheets[1].steps[0].dice);
  assert(G.act(s, 'A', { type: 'write', text: 'again' }), 'twice');
  assert(G.act(s, 'C', { type: 'write', text: '   ' }));
  assert(G.act(s, 'C', { type: 'draw', d: pic(1) }), 'not time to draw');
  assert(G.act(s, 'C', { type: 'guess', text: 'x' }), 'not time to guess');
  act(s, 'C', { type: 'write', text: '  two   wörds\n' + 'x'.repeat(100) }); const t = s.pc.sheets[2].steps[0].text;
  assert(t.length <= G.MAXLEN && t.startsWith('two wörds x'));
  assert(G.act(s, 'C', { type: 'star', k: 0 }));
}
G.P.prompts.forEach(p => assert(p.length <= G.MAXLEN, p));
assert(G.P.prompts.length >= 150); assert.strictEqual(new Set(G.P.prompts).size, G.P.prompts.length);
ok('writing: 3 different ideas each, 🎲 flag only for an idea, once, trimmed and capped; ' + G.P.prompts.length + ' prompts, all ≤ 60 chars, no repeats');

// the ink codec: round trip on the grid, junk dropped, caps cut from the end, never refused
{ const st = [{ c: 2, w: 3, pts: [[0, 0], [511, 511], [256, 17], [600, -5]] }, { c: 0, w: 0, pts: [[10, 10]] }];
  const d = I.encode(st); assert.deepStrictEqual(I.decode(d), [{ c: 2, w: 3, pts: [[0, 0], [511, 511], [256, 17], [511, 0]] }, { c: 0, w: 0, pts: [[10, 10]] }]);
  assert.strictEqual(d[0].length, 2 + 4 * 3); assert(/^[0-7][0-3][A-Za-z0-9_-]+$/.test(d[0]));
  assert.deepStrictEqual(I.clean([d[0], 'nonsense', 42, '91AAA', '1xAAA', '10AA', null, d[1]]), [d[0], d[1]]);
  assert.strictEqual(I.clean('nope'), null);
  const long = []; for (let i = 0; i < 400; i++) long.push(I.encode([{ c: 1, w: 1, pts: Array.from({ length: 20 }, (_, k) => [i % 500, k * 20]) }])[0]);
  const c = I.clean(long); assert(c.length <= I.MAX_STROKES && I.size(c) <= I.MAX_CHARS); assert.strictEqual(c[0], long[0]);
  // a full-size drawing still fits easily in a WebSocket frame
  assert(JSON.stringify({ type: 'draw', d: c }).length < 8 * 1024, 'draw message under 8 KB');
  assert(!I.inked([I.encode([{ c: 0, w: 2, pts: [[1, 1], [2, 2]] }])[0]]));
}
ok('ink: 512 grid, 3 chars a point, junk strokes dropped, cut at ' + I.MAX_STROKES + ' strokes / ' + I.MAX_CHARS + ' chars; a full drawing < 8 KB on the wire');

// drawing: you see only the text you were handed; an empty or eraser-only drawing is refused
{ const s = room(4); doAll(s, n => 'prompt of ' + n); run(s); assert.strictEqual(s.pc.stage, 'draw');
  const t = G.view(s, 'B').task; assert.deepStrictEqual(t.prev, { kind: 'text', text: 'prompt of A' }); assert.strictEqual(t.kind, 'draw');
  assert(G.act(s, 'B', { type: 'draw', d: [] })); assert(G.act(s, 'B', { type: 'draw', d: I.encode([{ c: 0, w: 2, pts: [[5, 5], [9, 9]] }]) }));
  assert(G.act(s, 'B', { type: 'guess', text: 'x' }));
  act(s, 'B', { type: 'draw', d: pic(3) }); assert(G.view(s, 'B').task.done); { const v = G.view(s, 'B'); assert.deepStrictEqual(v.blobs[v.task.sent.ink], s.pc.sheets[0].steps[1].d); }
}
ok('drawing: only the prompt you were handed; empty or eraser-only refused; sent shows as done');

// guessing never leaks: a guesser's view holds the drawing and nothing else of the book (no prompt, no names, no dare)
{ const s = room(5, { dares: 'all' }); doAll(s, n => 'SECRET-' + n); run(s); doAll(s); run(s); assert.strictEqual(s.pc.stage, 'guess');
  for (const n of names(s)) { const v = G.view(s, n), js = JSON.stringify(v.task);
    assert.strictEqual(v.task.prev.kind, 'draw'); assert(!/SECRET/.test(js)); assert(!/"by"/.test(js)); assert(!/dare":"/.test(js)); assert.strictEqual(v.task.dare, null);
    assert(!/SECRET/.test(JSON.stringify(Object.assign({}, v, { task: null })))); }
  const tv = G.view(s, null); assert.strictEqual(tv.task, null); assert(!/SECRET/.test(JSON.stringify(tv))); assert.strictEqual(tv.blobs, null);
  // the drawing travels as a blob only: the task names it, no stroke data anywhere else in the view
  const v = G.view(s, 'A'); assert.strictEqual(typeof v.task.prev.ink, 'string'); assert(I.inked(v.blobs[v.task.prev.ink]));
  assert(!/"[0-7][0-3][A-Za-z0-9_-]{6,}"/.test(JSON.stringify(Object.assign({}, v, { blobs: null }))), 'no strokes outside blobs');
}
ok('a guesser sees the drawing only (no prompt, no author, no dare); the big screen sees nothing private');

// dares: dealt per mode, spread fairly, never the same dare twice running for a player; shown to the drawer only
{ const s0 = room(9, { dares: 'off' }); assert.deepStrictEqual(s0.pc.dares, {});
  const sa = room(9, { dares: 'all' }); for (let k = 1; k < sa.pc.L; k += 2) assert(sa.pc.dares[k].every(Boolean));
  for (let t = 0; t < 50; t++) {
    const s = room(9, { dares: 'some' }), g = s.pc, cnt = {};
    assert(!g.dares[1], 'the first drawing is plain when more follow');
    for (let k = 3; k < g.L; k += 2) { assert.strictEqual(g.dares[k].filter(Boolean).length, 3); g.dares[k].forEach((d, j) => { if (d) { const w = g.order[(j + k) % 9]; cnt[w] = (cnt[w] || 0) + 1; } }); }
    const v = Object.values(cnt); assert(Math.max(...v) - Math.min(...v.concat(names(s).filter(n => !cnt[n]).map(() => 0))) <= 1, 'fair spread');
  }
  const s3 = room(3, { dares: 'some' }); assert.strictEqual(s3.pc.dares[1].filter(Boolean).length, 1);
  const s = room(5, { dares: 'all' }); doAll(s); run(s);
  names(s).forEach(n => { const t = G.view(s, n).task; assert(G.DARES.indexOf(t.dare) >= 0); });
}
ok('dares: off / some (a third of each round, not the first drawing, fair) / all; at 3 players the one drawing round can carry one');

// dares are enforced on the ink by coercion, never by refusal
{ const many = I.encode([sq(256, 256, 50, 2), sq(100, 100, 30, 3), sq(400, 400, 30, 0), sq(300, 120, 20, 4), sq(60, 400, 20, 5), sq(200, 450, 10, 6), sq(450, 60, 10, 7)]);
  const D = (dare) => I.decode(I.applyDare(many, dare));
  assert.strictEqual(D('oneline').length, 1); assert.strictEqual(D('oneline')[0].c, 2);
  assert.strictEqual(D('five').length, 5);
  assert(D('mono').every(x => x.c === 0 || x.c === 1)); assert.strictEqual(D('mono')[2].c, 0);
  assert(D('fat').every(x => x.w === 3));
  assert(D('tiny').every(x => x.pts.every(p => p[0] >= I.TINY[0] && p[0] <= I.TINY[1] && p[1] >= I.TINY[0] && p[1] <= I.TINY[1])));
  const u = D('upside'), o = I.decode(many); assert.deepStrictEqual(u[0].pts[0], [511 - o[0].pts[0][0], 511 - o[0].pts[0][1]]);
  assert.deepStrictEqual(I.applyDare(many, 'blind'), many); assert.deepStrictEqual(I.applyDare(many, 'lefty'), many); assert.deepStrictEqual(I.applyDare(many, null), many);
  // through the engine: a dared drawing is stored coerced and keeps its dare for the reveal
  const s = room(5, { dares: 'all' }); doAll(s); run(s);
  const n = 'C', j = book(s, n), dare = s.pc.dares[1][j]; act(s, n, { type: 'draw', d: many });
  assert.deepStrictEqual(s.pc.sheets[j].steps[1].d, I.applyDare(many, dare)); assert.strictEqual(s.pc.sheets[j].steps[1].dare, dare);
}
ok('dares coerce the drawing: one line, five strokes, graphite only, fat brush, tiny box, upside down turned upright; blind and lefty are the phone\'s and the honour system\'s');

// everyone done → a beat (the last ✓ shows, nothing is needed, moves refused), then the books pass
{ const s = room(4); doAll(s);
  assert(s.pc.beat); assert.deepStrictEqual(G.needed(s), []); assert.strictEqual(G.due(s)[0], s.pc.beat.until); assert.strictEqual(G.botMove(s, 'A'), null);
  assert(G.act(s, 'A', { type: 'draw', d: pic(1) })); assert.strictEqual(G.view(s, 'A').msTotal, G.DONE_MS);
  run(s); assert.strictEqual(s.pc.stage, 'draw'); assert(!s.pc.beat); assert.deepStrictEqual(G.needed(s).sort(), names(s).sort());
  // the pass animation does not eat the drawing time
  assert.strictEqual(s.pc.deadline - s.pc.stageAt, G.DEFAULTS.drawSec * 1000 + G.PASS_MS); assert.strictEqual(G.view(s, 'A').passMs, G.PASS_MS);
}
ok('a beat when the last page lands, then the pass; the pass animation is added to the clock');

// clocks: at zero a draft is used (marked clock), else the pencil fairy fills it (marked auto); chains never break
{ const s = room(5, { drawSec: 45, guessSec: 20 }); assert.strictEqual(s.pc.deadline - s.pc.stageAt, G.WRITE_SEC[20] * 1000);
  act(s, 'A', { type: 'draft', text: 'half a thought' }); act(s, 'B', { type: 'write', text: 'done properly' });
  assert.deepStrictEqual(G.view(s, 'A').task.draft, { text: 'half a thought' });
  run(s); assert(s.pc.beat); const st = s.pc.sheets;
  assert.strictEqual(st[0].steps[0].text, 'half a thought'); assert(st[0].steps[0].clock); assert(!st[0].steps[0].auto);
  assert(!st[1].steps[0].clock && !st[1].steps[0].auto);
  [2, 3, 4].forEach(j => { assert(st[j].steps[0].auto); assert(G.P.prompts.indexOf(st[j].steps[0].text) >= 0); });
  run(s); assert.strictEqual(s.pc.stage, 'draw');
  const draft = pic(9); act(s, 'C', { type: 'draft', d: draft }); act(s, 'D', { type: 'draft', d: 'junk' });
  run(s); const g = s.pc;
  const jc = book(s, 'C'); assert.deepStrictEqual(g.sheets[jc].steps[1].d, draft); assert(g.sheets[jc].steps[1].clock);
  g.sheets.forEach(sh => { const x = sh.steps[1]; assert(I.inked(x.d)); if (x.auto) assert(x.src && x.src.length); });
  run(s); assert.strictEqual(s.pc.stage, 'guess'); run(s);
  g.sheets.forEach(sh => { assert(sh.steps[2].text && sh.steps[2].text.length <= G.MAXLEN); });
  // a draft after sending changes nothing; a draft is private
  assert.strictEqual(G.act(s, 'A', { type: 'draft', text: 'x' }), 'One moment');
}
ok('clocks: drafts are used at zero (✓ clock), the pencil fairy fills the rest (auto); every page has content');

// leaving: the fairy does the pages, the game never waits; under two players it ends
{ const s = room(4); act(s, 'A', { type: 'write', text: 'a' }); act(s, 'B', { type: 'write', text: 'b' }); act(s, 'C', { type: 'write', text: 'c' });
  assert(!s.pc.beat); G.kick(s, 'D'); assert(s.pc.beat); assert(s.pc.sheets[3].steps[0].auto);
  run(s); assert.strictEqual(s.pc.stage, 'draw'); assert(G.needed(s).indexOf('D') < 0);
  const jd = book(s, 'D'); assert(s.pc.sheets[jd].steps[1].auto, 'filled at the start of the step');
  doAll(s); run(s); doAll(s); run(s); assert.strictEqual(s.pc.stage, 'reveal');
  assert(G.act(s, 'D', { type: 'star', k: 0 }));
  G.kick(s, 'C'); G.kick(s, 'B'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.pc.why, 'empty');
}
ok('a player who leaves: the fairy fills their pages at once, nobody waits; the game ends when fewer than two remain');

// the reveal: books from the closest chain to the wildest; title, every page, summary; the clock turns pages
{ const s = room(5); const close = { A: 'A dog on a bike', B: 'A cat on a boat' };
  // A's chain comes full circle; the rest drift
  playToReveal(s, (n, t) => { const k = s.pc.k, j = book(s, n), owner = s.pc.order[j]; if (k === 0) return close[n] || 'Prompt number ' + n;
    if (owner === 'A') return 'dogs on a bike'; if (owner === 'B') return k === s.pc.L - 1 ? 'a cat in a rocket' : 'a cat'; return 'something else ' + n + k; });
  const g = s.pc, rv = g.rv; assert.strictEqual(g.stage, 'reveal'); assert.strictEqual(rv.page, -1);
  assert.strictEqual(g.sheets[rv.order[0]].owner, 'A', 'the full circle goes first'); assert(g.sheets[0].full); assert(!g.sheets[1].full);
  const cl = rv.order.map(j => g.sheets[j].close); for (let i = 1; i < cl.length; i++) assert(cl[i] <= cl[i - 1] + 1e-9, 'closest first');
  assert.deepStrictEqual(G.needed(s), []);
  let v = G.view(s, 'B'); assert.strictEqual(v.reveal.owner, 'A'); assert.deepStrictEqual(v.reveal.pages, []); assert.strictEqual(v.msTotal, G.TITLE_MS);
  const seen = [];
  for (let p = 0; p <= g.L; p++) { run(s); v = G.view(s, 'B'); assert.strictEqual(v.reveal.page, p); seen.push(v.reveal.pages.length);
    if (p < g.L) assert.strictEqual(v.msTotal, p % 2 ? G.DRAW_MS : G.TEXT_MS); else { assert.strictEqual(v.msTotal, G.SUM_MS); assert.strictEqual(v.reveal.full, true); } }
  assert.deepStrictEqual(seen, [1, 2, 3, 4, 5, 5]);
  // pages carry the dare (revealed to the room now) and who did them
  assert(v.reveal.pages.every(x => x.by));
  run(s); assert.strictEqual(rv.ci, 1); assert.strictEqual(rv.page, -1); assert(g.sheets[rv.order[0]].closed);
}
ok('the reveal: closest chain first, wildest last; title, each page, the summary ("Full circle!"); the clock turns the pages');
assert(G.fullCircle('A dog on a bike', 'dogs on a bike')); assert(G.fullCircle('Café au lait', 'cafe AU LAIT!'));
assert(!G.fullCircle('A cat stuck in a tree', 'A tax return')); assert(!G.fullCircle('A cat stuck in a tree', 'A cat'));
ok('full circle: the same words, plurals, accents and little words aside');

// Next: the owner presents; the host only when the owner is a bot or gone; never faster than a beat per page
{ const s = room(4, null, ['C']); playToReveal(s); const g = s.pc, t0 = g.rv.pageAt;
  if (g.sheets[g.rv.order[0]].owner === 'C') g.rv.order.push(g.rv.order.shift());   // a person's book first (the bot's comes later)
  const owner = g.sheets[g.rv.order[0]].owner, other = names(s).find(n => n !== owner && n !== 'A');
  assert.strictEqual(G.act(s, owner, { type: 'next' }, t0 + 100), 'One moment');
  assert(G.act(s, other, { type: 'next' }, t0 + 2000));
  act(s, owner, { type: 'next' }, t0 + 2000); assert.strictEqual(g.rv.page, 0);
  assert(G.view(s, owner).reveal.canNext); assert(!G.view(s, other).reveal.canNext);
  // skip ahead to C's book (a bot): the host presents it
  while (g.sheets[g.rv.order[g.rv.ci]].owner !== 'C') run(s);
  assert.strictEqual(G.view(s, 'B').reveal.presenter, 'A'); assert(G.view(s, 'A').reveal.canNext); assert(!G.view(s, 'C').reveal.canNext);
  act(s, 'A', { type: 'next' }, g.rv.pageAt + 1500);
}
ok('Next: the owner turns their own pages (the host for a bot or a leaver), at most one page a beat');

// stars: one per book, on a revealed page, not your own, not the fairy's; toggled or moved; bots give theirs at the close; a star is a point
{ const s = room(5, null, ['F']); playToReveal(s); const g = s.pc, rv = g.rv;
  const sh = g.sheets[rv.order[0]];
  const A = 'A', mineK = sh.steps.findIndex(x => x.by === A);
  assert(G.act(s, A, { type: 'star', k: 0 }), 'title page: nothing revealed');
  while (rv.page < g.L) run(s);
  assert(G.act(s, A, { type: 'star', k: mineK }), 'not your own');
  const other = [0, 1, 2, 3, 4].find(k => sh.steps[k].by !== A);
  act(s, A, { type: 'star', k: other }); assert.strictEqual(rv.stars[A], other);
  act(s, A, { type: 'star', k: other }); assert(!(A in rv.stars), 'toggled off');
  act(s, A, { type: 'star', k: other }); const other2 = [0, 1, 2, 3, 4].find(k => sh.steps[k].by !== A && k !== other); act(s, A, { type: 'star', k: other2 }); assert.strictEqual(rv.stars[A], other2);
  assert.strictEqual(s.events.filter(e => e.type === 'star' && e.who === A).length, 1);
  assert(G.view(s, A).reveal.counts, 'counts on the summary page');
  const before = s.players.reduce((a, p) => a + p.score, 0); run(s);
  assert(sh.closed); assert(sh.steps.some(x => x.from.indexOf('F') >= 0), 'the bot starred at the close');
  assert.strictEqual(s.players.reduce((a, p) => a + p.score, 0) - before, sh.steps.reduce((a, x) => a + x.stars, 0));
  assert.strictEqual(sh.steps[other2].from.indexOf(A) >= 0, true);
  // the fairy's pages cannot be starred
  const s2 = room(3); run(s2); run(s2); while (s2.pc.stage !== 'reveal') { run(s2); }
  const sh2 = s2.pc.sheets[s2.pc.rv.order[0]]; while (s2.pc.rv.page < s2.pc.L) run(s2);
  const autoK = sh2.steps.findIndex(x => x.auto && x.by !== 'A'); if (autoK >= 0) assert.strictEqual(G.act(s2, 'A', { type: 'star', k: autoK }), 'The pencil fairy did that one');
}
ok('stars: one per book on a revealed page, never your own or the fairy\'s; changeable; bots star at the close; each star a point');

// the end: most stars wins; the album keeps every book in reveal order with stars; awards
{ const s = room(4); playToReveal(s); while (s.phase === 'play') { const v = s.pc.rv; if (v.page === s.pc.L) names(s).forEach(n => { const c = G.view(s, n).reveal.canStar; if (c.length) act(s, n, { type: 'star', k: c[c.length - 1] }); }); run(s); }
  const g = s.pc; assert.strictEqual(g.stage, 'end'); const best = Math.max(...s.players.map(p => p.score)); g.winners.forEach(w => assert.strictEqual(s.players.find(p => p.name === w).score, best));
  const v = G.view(s, 'A'); assert.strictEqual(v.album.length, 4); assert.deepStrictEqual(v.album.map(b => b.j), g.rv.order);
  assert(v.album.every(b => b.pages.length === g.L));
  assert.strictEqual(v.album.reduce((a, b) => a + b.pages.reduce((c, p) => c + p.stars, 0), 0), s.players.reduce((a, p) => a + p.score, 0));
  assert(v.awards); if (v.awards.draw) assert.strictEqual(g.sheets[v.awards.draw.j].steps[v.awards.draw.k].kind, 'draw');
}
ok('the end: most stars wins (ties share); the album holds every book in reveal order with its stars; best drawing and guess');

// the host can end it; only the host
{ const s = room(4); assert(G.act(s, 'B', { type: 'endgame' })); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.pc.why, 'host');
  assert(G.view(s, 'A').album.length === 4); }
ok('the host ends early (the album shows what was made)');

// reserved message types are never moves
{ const s = room(4); for (const t of ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping']) assert.strictEqual(G.act(s, 'A', { type: t }), 'Not a move'); }
ok('reserved message types are not moves');

// bots: a prompt from their ideas; a doodle that matches the words; a guess from the doodle; never empty; honest with "upside"
{ const s = room(4); const m = G.botMove(s, 'A'); assert.strictEqual(m.type, 'write'); assert(G.view(s, 'A').task.ideas.indexOf(m.text) >= 0);
  assert.deepStrictEqual(G.doodleKeys('A cat stuck in a tree'), ['cat', 'tree']); assert.deepStrictEqual(G.doodleKeys('A snowman at the beach'), ['snowman', 'umbrella']);
  assert.strictEqual(G.doodleKeys('Qwxz plorb').length, 1);
  const b = G.botDrawing('A cat stuck in a tree'); assert(I.inked(b.d)); assert(I.size(b.d) <= I.MAX_CHARS); assert.deepStrictEqual(b.src, ['cat', 'tree']);
  G.D.DOODLES.forEach(d => { const x = G.botDrawing(d.words[0]); assert(I.size(x.d) <= I.MAX_CHARS && I.inked(x.d), d.k); });
  // an upside dare: the bot draws it upside down so it lands the right way up
  const up = G.botDrawing('A cat', 'upside'); const back = I.decode(I.applyDare(up.d, 'upside')); const yTop = Math.min(...back[1].pts.map(p => p[1])); assert(yTop < 256, 'ears end up on top');
  // the bot's guess of a bot doodle names it; of a human drawing, a misheard version of the text before
  const s2 = room(4, null, ['A', 'B', 'C', 'D']); while (s2.pc.k < 2) { names(s2).forEach(n => { const mv = G.botMove(s2, n); if (mv) act(s2, n, mv); }); run(s2); }
  names(s2).forEach(n => { const mv = G.botMove(s2, n); assert.strictEqual(mv.type, 'guess'); assert(mv.text && mv.text.length <= G.MAXLEN); });
  let named = 0; for (let t = 0; t < 40; t++) { if (/^(The|A|An) /.test(G.botMove(s2, 'A').text)) named++; } assert(named > 20);
  for (let t = 0; t < 30; t++) { const d = G.drift('A cat stuck in a tree'); assert(d && d !== 'A cat stuck in a tree', d); }
  // an away human's draft comes before the fairy
  const s3 = room(4); act(s3, 'A', { type: 'draft', text: 'mine' }); assert.deepStrictEqual(G.botMove(s3, 'A'), { type: 'write', text: 'mine' });
}
ok('bots: an idea for a prompt, a matching doodle (two side by side), a guess that names it or mishears the text; an away player\'s draft first');

// sizes: the worst case (10 players, every drawing at the cap) stays well inside a frame and a storage value
{ const s = room(10); const fat = I.clean(Array.from({ length: 400 }, (_, i) => I.encode([{ c: 1 + i % 7, w: i % 4, pts: Array.from({ length: 30 }, (_, k) => [(i * 7 + k * 13) % 512, (i * 3 + k * 17) % 512]) }])[0]));
  assert(I.size(fat) > I.MAX_CHARS - 200);
  let maxPlay = 0, maxRev = 0;
  while (s.pc.stage !== 'reveal') { for (const n of names(s)) { const t = G.view(s, n).task; act(s, n, t.kind === 'draw' ? { type: 'draft', d: fat } : { type: 'draft', text: 'x'.repeat(60) }); maxPlay = Math.max(maxPlay, JSON.stringify(G.view(s, n)).length); } run(s); run(s); }
  while (s.phase === 'play') { maxRev = Math.max(maxRev, JSON.stringify(G.view(s, 'A')).length, JSON.stringify(G.view(s, null)).length); run(s); }
  const album = JSON.stringify(G.view(s, 'A')).length, state = JSON.stringify(s).length;
  assert(maxPlay < 24 * 1024, 'play view ' + maxPlay); assert(maxRev < 48 * 1024, 'reveal view ' + maxRev); assert(album < 400 * 1024, 'album ' + album); assert(state < 1024 * 1024, 'state ' + state);
  ok('sizes at 10 players, every drawing at the cap: play view ' + (maxPlay / 1024).toFixed(1) + ' KB, reveal view ' + (maxRev / 1024).toFixed(1) + ' KB, end view (album) ' + (album / 1024).toFixed(0) + ' KB, room state ' + (state / 1024).toFixed(0) + ' KB');
  // on the wire (the server's blob path): a phone is sent a drawing once; later updates of the same page carry none
  const fp = x => JSON.stringify(x), wire = (have, v) => { const w = Object.assign({}, v), b = Object.assign({}, v.blobs || {}), now = {}, kept = [];
    Object.keys(b).forEach(id => { now[id] = fp(b[id]); if (have[id] === now[id]) { kept.push(id); delete b[id]; } });
    Object.keys(have).forEach(k => delete have[k]); Object.assign(have, now); w.blobs = v.blobs ? b : null; if (kept.length) w.blobsKept = kept; return JSON.stringify(w); };
  const STROKE = /"[0-7][0-3][A-Za-z0-9_-]{6,}"/, kb = x => (x.length / 1024).toFixed(1);
  { const u = room(10); playToReveal(u); const have = {}, first = wire(have, G.view(u, 'A')), again = wire(have, G.view(u, 'A'));
    while (u.pc.rv.page < 3) run(u); const pg = wire(have, G.view(u, 'A')), pg2 = wire(have, G.view(u, 'A'));
    assert(!STROKE.test(again) && !STROKE.test(pg2) && STROKE.test(pg), 'a repeat update carries no strokes');
    ok('on the wire: a reveal update ' + kb(first) + ' KB, the same page again ' + kb(again) + ' KB; a new drawing page ' + kb(pg) + ' KB, again ' + kb(pg2) + ' KB'); }
  { const u = room(10); doAll(u); run(u); const have = {}, n = names(u)[3], a = wire(have, G.view(u, n)); act(u, n, { type: 'draft', d: fat }); act(u, names(u)[4], { type: 'draw', d: pic(1) });
    const b = wire(have, G.view(u, n)), c = wire(have, G.view(u, n)); assert(!STROKE.test(a) && STROKE.test(b) && !STROKE.test(c), 'drawing step, a repeat update carries no strokes');
    assert.deepStrictEqual(G.QUIET, ['draft']);
    ok('drafts are quiet (the server stores them, broadcasts nothing); a drawing step update after a draft ' + kb(b) + ' KB, the next ' + kb(c) + ' KB'); }
  const t = room(10); while (t.phase === 'play') { names(t).forEach(n => { const mv = G.botMove(t, n); if (mv) act(t, n, mv); }); run(t); }
  ok('the same game drawn by bots: end view ' + (JSON.stringify(G.view(t, 'A')).length / 1024).toFixed(0) + ' KB');
}

// hundreds of bot games: they all end; every book is complete; stars add up; some players time out, some leave
{
  let total = 0, full = 0, autos = 0, pages = 0, dared = 0;
  const NG = 300;
  for (let gi = 0; gi < NG; gi++) {
    const n = 3 + (gi % 8), bots = gi % 4 === 0 ? NAMES.slice(0, n) : [NAMES[1]];
    const s = room(n, { drawSec: [45, 60, 90][gi % 3], guessSec: [20, 30, 45][gi % 3], dares: ['off', 'some', 'all'][gi % 3], length: gi % 5 ? 'full' : 'short' }, bots);
    let t = Date.now(), steps = 0;
    const leaver = gi % 7 === 3 ? names(s)[2] : null;
    while (s.phase === 'play' && steps < 5000) {
      steps++;
      if (leaver && steps === 12 && !s.players.find(p => p.name === leaver).gone) G.kick(s, leaver);
      // stars during the reveal, from people (bots star by themselves at the close)
      if (s.pc.stage === 'reveal') names(s).forEach(x => { if (Math.random() < 0.3) { const m = G.botMove(s, x); if (m) assert.ifError(G.act(s, x, m, t)); } });
      const need = G.needed(s);
      const lazy = need.filter(x => (x.charCodeAt(0) + gi) % 5 === 0);
      const n0 = need.find(x => lazy.indexOf(x) < 0);
      if (n0) { const m = G.botMove(s, n0); assert(m, 'bot has a move ' + s.pc.stage); assert.ifError(G.act(s, n0, m, t)); continue; }
      const d = G.due(s)[0]; assert(d, 'a clock while nobody can move: ' + s.pc.stage); t = Math.max(t, d); assert(G.tick(s, t));
    }
    assert.strictEqual(s.phase, 'over', 'game ' + gi + ' ended');
    const g = s.pc;
    if (g.why !== 'empty') {
      g.sheets.forEach(sh => { assert.strictEqual(sh.steps.length, g.L); assert(sh.closed); sh.steps.forEach(x => { pages++; if (x.auto) autos++; if (x.dare) dared++;
        if (x.kind === 'draw') assert(I.inked(x.d) && I.size(x.d) <= I.MAX_CHARS); else assert(x.text && x.text.length <= G.MAXLEN); }); if (sh.full) full++; });
      const stars = g.sheets.reduce((a, sh) => a + sh.steps.reduce((b, x) => b + (x.stars || 0), 0), 0);
      assert.strictEqual(s.players.reduce((a, p) => a + p.score, 0), stars);
    }
    total++;
  }
  ok(total + ' bot games (3–10 players, every option, timeouts and leavers) all ended; every book complete; stars add up; ' +
    Math.round(100 * autos / pages) + '% fairy pages, ' + dared + ' dared drawings, ' + full + ' full circles');
}

// game length at 8 players with the default clocks: quick players, and a slow table that always runs the clock out
for (const quick of [true, false]) {
  const s = room(8); let t = Date.now(); const t0 = t; let rev = 0;
  while (s.phase === 'play') { const need = G.needed(s); if (quick && need.length) { const m = G.botMove(s, need[0]); assert.ifError(G.act(s, need[0], m, t)); t += 2500; continue; }
    if (s.pc.stage === 'reveal' && !rev) rev = t; t = Math.max(t, G.due(s)[0]); G.tick(s, t); }
  ok('an 8-player game, ' + (quick ? 'quick players' : 'every clock run out') + ': ' + Math.round((rev - t0) / 6000) / 10 + ' min of play, ' + Math.round((t - rev) / 6000) / 10 + ' min of reveal (nobody pressing Next)');
}
console.log('ALL OK');
