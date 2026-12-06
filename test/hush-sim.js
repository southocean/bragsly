// node test/hush-sim.js — Hush engine: seats 2–8, the deal, the ritual, laying cards (lowest only, stale drops), the Squawk
// and its unseen wobble, Crossed wings (near-simultaneous plays, the phone's clock credit, the tie rule), the Tailwind, the
// Lift, the drift net, legs and rewards, win and lose, leavers, the host, privacy in the view, the string table, hundreds of
// bot games, and the difficulty curve (how far bot tables get by player count)
const E = require('../games/brew/engine.js');
const G = require('../games/hush/engine.js')(E);
const assert = require('assert');
const ok = m => console.log('OK ' + m);
const SH = G.OPTS_OK.legs[0], LG = G.OPTS_OK.legs[1];                             // the short and the long journey
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K'];
// the lobby's claim() caps seats from the registry's meta (not registered yet), so seat the table directly.
// bots: true → every seat is a bot seat (claims "bot:…"), played by tick() at its planned moments
function room(n, o, bots) {
  const s = E.newRoom(); s.gameId = 'hush'; s.huOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => { s.claims[nm] = bots ? 'bot:' + nm : 'c' + i; });
  assert.ifError(G.start(s));
  return s;
}
const run = s => G.tick(s, s.hu.deadline);                                     // let a timed stage run out
const toPlay = s => { while (s.hu.stage !== 'play') run(s); return s.hu.stageAt; };
// set the hands by hand (for exact scenarios); keeps the dealt record in step
const setHands = (s, H) => { const g = s.hu; Object.keys(g.hands).forEach(n => { g.hands[n] = (H[n] || []).slice().sort((a, b) => a - b); g.dealt[n] = g.hands[n].slice(); }); g.cards = Object.values(g.hands).reduce((a, h) => a + h.length, 0); };
const lay = (s, n, at, ms, v) => G.act(s, n, ms == null ? { type: 'play', c: s.hu.hands[n][0] } : { type: 'play', c: s.hu.hands[n][0], v: v == null ? s.hu.v : v, ms }, at);
const pileOf = s => s.hu.pile.map(x => x.c);
// drive a game to the end: bot seats by tick(); people (non-bot seats) by botMove() at their planned moments
function play(s, f) {
  let t = s.hu.stageAt, steps = 0, still = 0, lastT = -1;
  const people = () => s.players.filter(p => !p.gone && !/^bot:/.test(s.claims[p.name] || '') && !(s.away && s.away[p.name])).map(p => p.name);
  while (s.phase === 'play' && steps++ < 400000) {
    if (f) f(s, t);
    if (s.phase !== 'play') break;
    const g = s.hu;
    if (g.stage === 'ready') { const need = G.needed(s); if (need.length) { need.forEach(n => G.act(s, n, G.botMove(s, n, t), t)); continue; } }
    // a person's next move: ask botMove now (it plans), then wake at its planned time
    let next = Infinity;
    if (g.stage === 'play') people().forEach(n => { const m = G.botMove(s, n, t); if (m) { G.act(s, n, m, t); next = t; return; }
      const pl = g.plan[n]; if (pl) next = Math.min(next, pl.liftAt != null && !g.lifts[n] ? pl.liftAt : pl.at); if (g.wplan[n] != null) next = Math.min(next, g.wplan[n]); });
    if (s.phase !== 'play') break;
    if (t === lastT) assert(++still < 5000, 'time stalls at ' + g.stage); else { still = 0; lastT = t; }
    if (next === t) continue;
    const d = G.due(s); assert(d.length || next < Infinity, 'a clock while nobody can move: ' + g.stage);
    t = Math.max(t, Math.min(next, ...d)); G.tick(s, t);
  }
  assert.strictEqual(s.phase, 'over', 'the game ended');
  return t;
}

/* ---------- seats, options, the deal ---------- */
{ const s = E.newRoom(); s.gameId = 'hush'; s.claims.A = 'c0'; assert(G.start(s), '1 is too few'); }
{ const s = E.newRoom(); s.gameId = 'hush'; NAMES.forEach((n, i) => { s.claims[n] = 'c' + i; }); assert(G.start(s), '9 is too many'); }
for (let n = 2; n <= 8; n++) for (const legs of [SH, LG]) {
  const s = room(n, { legs }), g = s.hu;
  assert.strictEqual(g.stage, 'ready'); assert.strictEqual(g.lives, G.LIVES[n] + (legs === LG ? G.LONG_LIVES[n] : 0)); assert.strictEqual(g.winds, G.WINDS0); assert.strictEqual(g.route.length, legs);
  assert.strictEqual(g.route[legs - 1], 'lake');
  for (let leg = 1; leg <= legs; leg++) {
    if (leg > 1) { g.leg = leg - 1; s.hu.stage = 'clear'; s.hu.deadline = s.hu.stageAt; G.tick(s, s.hu.deadline); }
    const all = [].concat(...Object.values(g.hands)), sizes = Object.values(g.hands).map(h => h.length);
    assert.strictEqual(all.length, G.cardsFor(leg, n, legs)); assert.strictEqual(new Set(all).size, all.length, 'every card once');
    assert(all.every(c => c >= 1 && c <= G.TOP)); Object.values(g.hands).forEach(h => assert.deepStrictEqual(h, h.slice().sort((a, b) => a - b)));
    assert(Math.max(...sizes) - Math.min(...sizes) <= 1, 'hands differ by at most one'); assert(Math.min(...sizes) >= 1, 'at least one each');
  }
}
{ const s = room(3); assert.deepStrictEqual(G.view(s, 'A').opts, G.DEFAULTS);
  const t = room(3, { legs: 9, lift: 'x' }); assert.deepStrictEqual(G.view(t, 'A').opts, G.DEFAULTS, 'bad options fall back'); }
// the odd cards go round: over a long journey every seat holds the extra card about as often
{ const s = room(5, { legs: LG }), g = s.hu, extra = [0, 0, 0, 0, 0];
  for (let leg = 1; leg <= LG; leg++) { if (leg > 1) { g.stage = 'clear'; g.deadline = g.stageAt; G.tick(s, g.deadline); }
    s.players.forEach((p, i) => { if (g.hands[p.name].length > g.each) extra[i]++; }); }
  assert(Math.max(...extra) - Math.min(...extra) <= 1, 'odd cards spread: ' + extra); }
ok('2–8 players (1 and 9 refused); each leg deals ' + [2, 4, 8].map(n => n + 'p ' + [1, 4, SH, LG].map(l => G.cardsFor(l, n, l === LG ? LG : SH)).join('/')).join(', ') + ' cards (legs 1/4/' + SH + '/' + LG + '), numbers 1–' + G.TOP + ', all different, sorted, hands within one; odd cards rotate; options checked');

/* ---------- the ritual: everyone taps Ready, or the clock ---------- */
{ const s = room(3), g = s.hu;
  assert.deepStrictEqual(G.needed(s), ['A', 'B', 'C']); G.act(s, 'A', { type: 'ready' }); G.act(s, 'B', { type: 'ready' }); assert.strictEqual(g.stage, 'ready');
  assert(G.view(s, 'C').players[0].ready && !G.view(s, 'C').players[2].ready);
  G.act(s, 'C', { type: 'ready' }, g.stageAt + 500); assert.strictEqual(g.stage, 'count'); assert.strictEqual(g.deadline, g.stageAt + G.COUNT_MS);
  run(s); assert.strictEqual(g.stage, 'play'); assert.deepStrictEqual(G.needed(s), ['A', 'B', 'C']); assert(G.due(s).length === 1, 'only the drift net is due');
  assert.strictEqual(lay(s, 'A', g.stageAt - 10000), null); }
{ const s = room(4), g = s.hu; G.tick(s, g.stageAt + G.READY_MS - 1); assert.strictEqual(g.stage, 'ready'); G.tick(s, g.stageAt + G.READY_MS); assert.strictEqual(g.stage, 'count'); }
{ const s = room(4, {}, true), g = s.hu; assert.deepStrictEqual(G.needed(s), []); G.tick(s, g.stageAt + 2500); assert.strictEqual(g.stage, 'count', 'bot seats tap Ready by themselves'); }
ok('ritual: everyone taps Ready (or ' + G.READY_MS / 1000 + ' s), then 3·2·1 (' + G.COUNT_MS + ' ms), then the leg flies; bots tap Ready themselves');

/* ---------- laying cards: clean plays ---------- */
{ const s = room(3); toPlay(s); const g = s.hu, t0 = g.stageAt; setHands(s, { A: [10, 50], B: [20], C: [30, 40] });
  assert.strictEqual(G.act(s, 'A', { type: 'play', c: 50 }, t0 + 100), 'Lay your lowest card first');
  assert.strictEqual(G.act(s, 'B', { type: 'play', c: 77 }, t0 + 100), null, 'a card you no longer hold is dropped quietly');
  lay(s, 'A', t0 + 1000); lay(s, 'B', t0 + 2000); lay(s, 'C', t0 + 3000); lay(s, 'C', t0 + 4000);
  assert.deepStrictEqual(pileOf(s), [10, 20, 30, 40]); assert(!g.wob); assert.strictEqual(g.lives, 3);
  assert.strictEqual(G.view(s, 'B').top, 40); assert.strictEqual(G.view(s, 'B').players[0].left, 1);
  lay(s, 'A', t0 + 5000); assert.strictEqual(g.stage, 'clear', 'every card down: the leg is flown'); assert(g.res.perfect);
  assert.strictEqual(g.res.reward, G.REWARDS[g.legs][1] || null, 'leg 1 gives what REWARDS says'); }
ok('laying: only your lowest; stale cards dropped quietly; clean plays land at once; the last card clears the leg');

/* ---------- the Squawk: an unseen wobble, then a feather and the fallen cards ---------- */
{ const s = room(3); toPlay(s); const g = s.hu, t0 = g.stageAt; setHands(s, { A: [10, 60], B: [25, 30], C: [40] });
  lay(s, 'C', t0 + 1000);                                                      // 40 over A's 10 and B's 25, 30
  assert.strictEqual(g.stage, 'play', 'no Squawk yet: a simultaneous lower card may be in flight'); assert(g.wob);
  const j = JSON.stringify(G.view(s, 'A', t0 + 1100)); assert(!j.includes('wob') && !j.includes('until'), 'the wobble is unseen');
  assert.deepStrictEqual(G.due(s).sort((a, b) => a - b)[0], t0 + 1000 + G.LAG_MS + G.TIE_MS);
  G.tick(s, t0 + 1000 + G.LAG_MS + G.TIE_MS - 1); assert.strictEqual(g.stage, 'play');
  G.tick(s, t0 + 1000 + G.LAG_MS + G.TIE_MS); assert.strictEqual(g.stage, 'break'); assert.strictEqual(g.lives, 2);
  assert.strictEqual(g.res.by, 'C'); assert.strictEqual(g.res.c, 40); assert.deepStrictEqual(g.res.fell.map(f => f.c), [10, 25, 30]);
  assert.deepStrictEqual(g.res.fell.map(f => f.by), ['A', 'B', 'B']); assert.strictEqual(g.res.gap, 30);
  assert.deepStrictEqual(g.hands.A, [60]); assert.deepStrictEqual(g.hands.B, []); assert(s.log.some(l => l.k === 'hush.log.squawk'));
  assert.strictEqual(lay(s, 'A', t0 + 2000), null); assert.deepStrictEqual(g.hands.A, [60], 'plays during the beat are dropped');
  run(s); assert.strictEqual(g.stage, 'play', 'play resumes'); lay(s, 'A', g.stageAt + 500); assert.strictEqual(g.stage, 'clear'); assert(!g.res.perfect); }
// the late lower card: tapped well after the card above, it makes the Squawk certain at once (no waiting)
{ const s = room(2); toPlay(s); const g = s.hu, t0 = g.stageAt; setHands(s, { A: [30, 80], B: [35] });
  lay(s, 'B', t0 + 1000, 0); lay(s, 'A', t0 + 1300, 0, g.v - 1);               // A's phone saw the old sky; tapped 300 ms after 35
  assert.strictEqual(g.stage, 'break'); assert.strictEqual(g.res.by, 'B'); assert.deepStrictEqual(g.res.fell.map(f => f.c), [30]); }
// a card that lands with nothing lower held is never punished later
{ const s = room(2); toPlay(s); const g = s.hu, t0 = g.stageAt; setHands(s, { A: [30, 80], B: [35] });
  lay(s, 'A', t0 + 1000); lay(s, 'B', t0 + 1050); assert(!g.wob); G.tick(s, t0 + 5000); assert.strictEqual(g.lives, 3); }
ok('Squawk: a card over a lower held card waits ' + (G.LAG_MS + G.TIE_MS) + ' ms unseen, then a feather goes and every lower card falls (named); a late lower card makes it certain at once');

/* ---------- Crossed wings: near-simultaneous plays, the phone's clock credit, the tie rule ---------- */
// the lower card arrives 120 ms after the higher one, tapped at the same moment: it slips under
{ const s = room(2); toPlay(s); const g = s.hu, t0 = g.stageAt, v = g.v; setHands(s, { A: [41, 90], B: [42] });
  lay(s, 'B', t0 + 2000, 2000, v); lay(s, 'A', t0 + 2120, 2000, v);
  assert.deepStrictEqual(pileOf(s), [41, 42]); assert.strictEqual(g.pile[0].crossed, true); assert(!g.wob); assert.strictEqual(g.lives, 3);
  assert(s.events.some(e => e.type === 'crossed' && e.c === 41 && e.under === 42)); assert.strictEqual(g.crossed, 1); }
// a laggy phone: A tapped 50 ms BEFORE B by its own clock but its packet came 500 ms later: under, no Squawk
{ const s = room(2); toPlay(s); const g = s.hu, t0 = g.stageAt, v = g.v; setHands(s, { A: [41], B: [42, 70] });
  lay(s, 'B', t0 + 2000, 2000, v); lay(s, 'A', t0 + 2500, 1950, v); assert.deepStrictEqual(pileOf(s), [41, 42]); assert.strictEqual(g.lives, 3); }
// within the tie: 150 ms after (nobody reacts that fast) is still together
{ const s = room(2); toPlay(s); const g = s.hu, t0 = g.stageAt, v = g.v; setHands(s, { A: [41, 90], B: [42] });
  lay(s, 'B', t0 + 2000, 2000, v); lay(s, 'A', t0 + 2150, 2150, v); assert.strictEqual(g.lives, 3); }
// beyond the tie: 260 ms after by its own clock: a Squawk
{ const s = room(2); toPlay(s); const g = s.hu, t0 = g.stageAt, v = g.v; setHands(s, { A: [41, 90], B: [42] });
  lay(s, 'B', t0 + 2000, 2000, v); lay(s, 'A', t0 + 2260, 2260, v); assert.strictEqual(g.stage, 'break'); assert.strictEqual(g.lives, 2); }
// the credit is capped: a phone can't claim more than LAG_MS earlier than the server saw; junk ms means server time
{ const s = room(2); toPlay(s); const g = s.hu, t0 = g.stageAt, v = g.v; setHands(s, { A: [41, 90], B: [42] });
  lay(s, 'B', t0 + 2000, 2000, v); lay(s, 'A', t0 + 2000 + G.LAG_MS + G.TIE_MS - 10, 0, v);   // "I tapped at once!" (it didn't)
  assert.strictEqual(g.stage, 'play', 'claimed time clamped to server − LAG_MS, still within the tie: under');
  const s2 = room(2); toPlay(s2); const g2 = s2.hu, u0 = g2.stageAt, v2 = g2.v; setHands(s2, { A: [41, 90], B: [42] });
  lay(s2, 'B', u0 + 2000, 2000, v2); G.act(s2, 'A', { type: 'play', c: 41, v: v2, ms: 'soon' }, u0 + 2300);
  assert.strictEqual(g2.stage, 'break', 'junk ms: server time, 300 ms late: Squawk');
  const s3 = room(2); toPlay(s3); const g3 = s3.hu, w0 = g3.stageAt; setHands(s3, { A: [41, 90], B: [42] });
  lay(s3, 'B', w0 + 2000, 99999, g3.v); assert.strictEqual(g3.pile[0].t, w0 + 2000, 'never later than the server saw'); }
// three at once: 30, 31, 32 tapped together, arriving in reverse order: all slip into place
{ const s = room(3); toPlay(s); const g = s.hu, t0 = g.stageAt, v = g.v; setHands(s, { A: [30, 90], B: [31], C: [32] });
  lay(s, 'C', t0 + 3000, 3000, v); lay(s, 'B', t0 + 3080, 3010, v); lay(s, 'A', t0 + 3170, 3020, v);
  assert.deepStrictEqual(pileOf(s), [30, 31, 32]); assert.strictEqual(g.lives, 3); assert.strictEqual(g.crossed, 2); }
// fuzz: two neighbours tapped at random moments with random lags (≤ LAG_MS); the Squawk happens exactly when the higher card
// arrived first and the lower one was really tapped more than TIE_MS after it
{ let sq = 0, cross = 0;
  for (let k = 0; k < 600; k++) {
    const s = room(2); toPlay(s); const g = s.hu, t0 = g.stageAt, v = g.v; setHands(s, { A: [50, 99], B: [51] });
    const tapA = 1000 + Math.floor(Math.random() * 800), tapB = 1000 + Math.floor(Math.random() * 800);
    const lagA = Math.floor(Math.random() * G.LAG_MS), lagB = Math.floor(Math.random() * G.LAG_MS);
    const sends = [{ n: 'A', at: tapA + lagA, ms: tapA }, { n: 'B', at: tapB + lagB, ms: tapB }].sort((x, y) => x.at - y.at);
    for (const x of sends) { if (g.wob && g.wob.until <= t0 + x.at) G.tick(s, t0 + x.at); if (g.stage === 'play') G.act(s, x.n, { type: 'play', c: g.hands[x.n][0], v, ms: x.ms }, t0 + x.at); }
    G.tick(s, t0 + 5000);
    // the server's receive order decides; the phone's clock only ever forgives (a lower card that arrived first is simply in order)
    const shouldSquawk = tapB + lagB < tapA + lagA && tapA > tapB + G.TIE_MS;
    assert.strictEqual(g.lives === 2, shouldSquawk, 'tapA ' + tapA + ' tapB ' + tapB + ' lags ' + lagA + '/' + lagB);
    if (shouldSquawk) sq++; else if (g.pile.some(p => p.crossed)) cross++;
  }
  ok('Crossed wings: a lower card tapped no later than ' + G.TIE_MS + ' ms after the card above slips under (server receive order, phone clock credit ≤ ' + G.LAG_MS + ' ms, capped); 600 random near-misses with random lags: Squawk exactly when the higher card arrived first and the lower was really late; the clock credit only ever forgives (' + sq + ' squawks, ' + cross + ' crossings)'); }

/* ---------- the Tailwind ---------- */
{ const s = room(3); toPlay(s); const g = s.hu, t0 = g.stageAt; g.winds = 1; setHands(s, { A: [10, 50], B: [20, 60], C: [] });
  assert.strictEqual(G.act(s, 'C', { type: 'wind' }, t0 + 100), 'You have no cards left');
  G.act(s, 'A', { type: 'wind' }, t0 + 200); assert.strictEqual(g.stage, 'play'); assert(G.view(s, 'B').players[0].raise);
  G.act(s, 'A', { type: 'wind', on: false }, t0 + 300); assert(!g.raise.A, 'you can lower it again');
  G.act(s, 'A', { type: 'wind' }, t0 + 400); G.act(s, 'B', { type: 'wind' }, t0 + 500);
  assert.strictEqual(g.stage, 'wind', 'every holder raised: it blows'); assert.strictEqual(g.winds, 0);
  assert.deepStrictEqual(g.res.out.map(x => x.c), [10, 20]); assert.deepStrictEqual(g.hands.A, [50]); assert.deepStrictEqual(pileOf(s), [], 'the sky keeps its top');
  run(s); assert.strictEqual(g.stage, 'play'); assert.strictEqual(G.act(s, 'A', { type: 'wind' }, g.stageAt + 100), 'No tailwind left'); }
// a holder who lays their last card no longer counts: the raise of the rest is enough
{ const s = room(3); toPlay(s); const g = s.hu, t0 = g.stageAt; g.winds = 1; setHands(s, { A: [10, 50], B: [20, 60], C: [5] });
  G.act(s, 'A', { type: 'wind' }, t0 + 100); G.act(s, 'B', { type: 'wind' }, t0 + 200); assert.strictEqual(g.stage, 'play');
  lay(s, 'C', t0 + 300); assert.strictEqual(g.stage, 'wind'); }
// a Tailwind that empties every hand clears the leg after its beat
{ const s = room(2); toPlay(s); const g = s.hu, t0 = g.stageAt; g.winds = 1; setHands(s, { A: [10], B: [20] });
  G.act(s, 'A', { type: 'wind' }, t0 + 100); G.act(s, 'B', { type: 'wind' }, t0 + 200); run(s); assert.strictEqual(g.stage, 'clear'); }
ok('Tailwind: raise and lower freely; when every player still holding has raised, each drops their lowest (the top stays); refused with no cards or none left');

/* ---------- the Lift (the twist) ---------- */
{ const s = room(3); toPlay(s); const g = s.hu, t0 = g.stageAt; setHands(s, { A: [10, 50], B: [20], C: [30] });
  G.act(s, 'A', { type: 'lift' }, t0 + 100); const v = G.view(s, 'B', t0 + 200);
  assert.strictEqual(v.players[0].lift, true); assert.strictEqual(v.players[1].lift, false); assert(!JSON.stringify(v).includes('"hand":[10'), 'a lift shows, never the number');
  assert.strictEqual(G.view(s, 'A', t0 + 200).my.lift, true);
  G.act(s, 'A', { type: 'lift', on: false }, t0 + 300); assert.strictEqual(G.view(s, 'B', t0 + 400).players[0].lift, false, 'settled again');
  G.act(s, 'A', { type: 'lift' }, t0 + 500); assert.strictEqual(G.view(s, 'B', t0 + 500 + G.LIFT_MAX + 1).players[0].lift, false, 'a stuck lift reads settled');
  lay(s, 'A', t0 + 900); assert(!g.lifts.A, 'laying the card settles the wings');
  assert(s.events.some(e => e.type === 'lift' && e.who === 'A' && e.on));
  const u = room(2, { lift: 0 }); toPlay(u); G.act(u, 'A', { type: 'lift' }, u.hu.stageAt + 100); assert(!u.hu.lifts.A, 'option off: no lifts'); }
// bot seats lift before they lay (for the show): a lift shows up on screen ahead of most bot cards
{ let lifted = 0, lays = 0; for (let k = 0; k < 20; k++) { const s = room(4, {}, true); let seen = 0, up = {};
    play(s, s => s.events.forEach(e => { if (e.seq <= seen) return; seen = e.seq; if (e.type === 'lift') up[e.who] = e.on; if (e.type === 'land' && !e.drift) { lays++; if (up[e.who]) lifted++; up[e.who] = false; } if (e.type === 'deal' || e.type === 'squawk' || e.type === 'wind') up = {}; })); }
  assert(lifted > lays * 0.6, 'bots lift before most cards: ' + lifted + '/' + lays);
  ok('Lift: a finger on your card lifts your wings on every screen (never the number); release or lay settles it; stale lifts expire; the option turns it off; bots were lifted before ' + Math.round(100 * lifted / lays) + '% of the cards they laid'); }

/* ---------- the drift net ---------- */
{ const s = room(3); toPlay(s); const g = s.hu, t0 = g.stageAt; setHands(s, { A: [70], B: [20, 90], C: [55] });
  assert.strictEqual(G.view(s, 'A', t0 + G.DRIFT_WARN - 1).drift, null);
  const v = G.view(s, 'A', t0 + G.DRIFT_WARN + 1000); assert(v.drift && v.drift.ms === G.DRIFT_MS - G.DRIFT_WARN - 1000);
  assert.deepStrictEqual(G.due(s), [t0 + G.DRIFT_MS]); G.tick(s, t0 + G.DRIFT_MS);
  assert.deepStrictEqual(pileOf(s), [20]); assert(g.pile[0].drift); assert.strictEqual(g.lives, 3, 'the drift never costs a feather');
  assert.deepStrictEqual(G.due(s), [t0 + 2 * G.DRIFT_MS], 'the net starts again from the drifted card'); }
ok('drift net: after ' + G.DRIFT_WARN / 1000 + ' s of silence a chip; at ' + G.DRIFT_MS / 1000 + ' s the lowest card on the table lays itself, never a Squawk');

/* ---------- legs, rewards, win and lose ---------- */
{ const s = room(2, { legs: SH }); const g = s.hu; let rewards = [];
  for (let leg = 1; leg <= SH; leg++) {
    toPlay(s); assert.strictEqual(g.leg, leg); let t = g.stageAt;
    while (g.stage === 'play') { const lo = Object.keys(g.hands).filter(n => g.hands[n].length).sort((a, b) => g.hands[a][0] - g.hands[b][0])[0]; lay(s, lo, t += 700); }
    assert.strictEqual(g.stage, 'clear'); assert(g.res.perfect); rewards.push(g.res.reward || '-');
    if (leg < SH) run(s);
  }
  const want = Array.from({ length: SH }, (_, i) => (i + 1 < SH && G.REWARDS[SH][i + 1]) || '-'), nOf = k => want.filter(x => x === k).length;
  assert.deepStrictEqual(rewards, want); assert.strictEqual(g.lives, Math.min(G.MAX_LIVES, G.LIVES[2] + nOf('f'))); assert.strictEqual(g.winds, Math.min(G.MAX_WINDS, G.WINDS0 + nOf('t')));
  run(s); assert.strictEqual(s.phase, 'over'); assert(g.won); assert.strictEqual(g.why, 'won'); assert.strictEqual(g.progress, SH);
  assert.deepStrictEqual(g.winners.sort(), ['A', 'B']); const v = G.view(s, 'A'); assert(v.won && v.record.first && !v.record.beat && v.legHist.length === SH && v.legHist.every(x => x.perfect)); }
// caps: a feather at 5 doesn't grow, a tailwind at 3 doesn't grow
{ const s = room(2); toPlay(s); const g = s.hu; g.lives = G.MAX_LIVES; g.winds = G.MAX_WINDS; g.leg = 2; setHands(s, { A: [5], B: [] }); lay(s, 'A', g.stageAt + 100);
  assert.strictEqual(g.res.reward, null); assert.strictEqual(g.winds, G.MAX_WINDS); }
// losing: the last feather goes, the break plays, then it's over; how far is legs cleared + the share of this leg that landed
{ const s = room(2); toPlay(s); const g = s.hu; g.lives = 1; const t0 = g.stageAt; setHands(s, { A: [10, 20, 30], B: [40] });
  lay(s, 'A', t0 + 100); lay(s, 'B', t0 + 200); G.tick(s, t0 + 200 + G.LAG_MS + G.TIE_MS);
  assert.strictEqual(g.stage, 'break'); assert.strictEqual(g.lives, 0); assert.strictEqual(s.phase, 'play', 'the break plays first');
  run(s); assert.strictEqual(s.phase, 'over'); assert(!g.won); assert.strictEqual(g.why, 'lives'); assert.strictEqual(g.progress, 0.5, '2 of 4 cards landed on leg 1');
  assert.deepStrictEqual(g.winners, []); const v = G.view(s, 'B'); assert.deepStrictEqual(v.players[0].held, [], 'at the end everyone sees what was still held');
  // the room keeps its record across games
  assert.strictEqual(s.huRec[SH], 0.5); G.again(s); assert.ifError(G.start(s)); assert.strictEqual(G.view(s, 'A').best, 0.5); }
ok('legs: rewards on the short journey (' + Object.keys(G.REWARDS[SH]).map(l => 'leg ' + l + ' ' + (G.REWARDS[SH][l] === 'f' ? 'feather' : 'tailwind')).join(', ') + '), capped at ' + G.MAX_LIVES + ' feathers and ' + G.MAX_WINDS + ' tailwinds; clearing the last leg wins; the last feather loses after its beat; progress and the room record');

/* ---------- leavers, away players, the host ---------- */
{ const s = room(4); toPlay(s); const g = s.hu; setHands(s, { A: [10], B: [20], C: [30], D: [40, 60] });
  assert.ifError(G.kick(s, 'D')); const d = s.players.find(p => p.name === 'D'); assert(d.gone); assert.strictEqual(s.players.length, 4, 'keeps the seat');
  assert.strictEqual(G.act(s, 'D', { type: 'play', c: 40 }), 'You are not in this game'); assert(G.needed(s).indexOf('D') < 0); assert(g.plan.D, 'a bot flies their seat');
  const pl = g.plan.D; assert(pl.at - g.stageAt > G.BOT.base, 'and waits roughly by the gap (40 from the top 0)');
  play(s); assert.strictEqual(s.phase, 'over'); }
// bots wait roughly in proportion to the gap
{ const s = room(2); toPlay(s); const g = s.hu, waits = { 3: [], 30: [], 80: [] };
  for (let k = 0; k < 400; k++) for (const gap of [3, 30, 80]) { setHands(s, { A: [gap], B: [99] }); g.plan = {}; G.botMove(s, 'A', g.stageAt); waits[gap].push(g.plan.A.at - g.stageAt); }
  const med = a => a.sort((x, y) => x - y)[a.length >> 1];
  assert(med(waits[3]) < med(waits[30]) && med(waits[30]) < med(waits[80]));
  ok('bot timing: median wait for a gap of 3 / 30 / 80 is ' + [3, 30, 80].map(k => (med(waits[k]) / 1000).toFixed(1) + ' s').join(' / ')); }
{ const s = room(3); toPlay(s); G.kick(s, 'A'); assert.strictEqual(s.phase, 'play'); G.kick(s, 'B'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.hu.why, 'empty'); }
{ const s = room(3); G.act(s, 'A', { type: 'ready' }); G.act(s, 'B', { type: 'ready' }); G.kick(s, 'C'); assert.strictEqual(s.hu.stage, 'count', 'a leaver is not waited for at the ritual'); }
// a raise pending when someone leaves: their stand-in agrees
{ const s = room(3); toPlay(s); const g = s.hu, t0 = g.stageAt; g.winds = 1; setHands(s, { A: [10, 50], B: [20], C: [30] });
  G.act(s, 'A', { type: 'wind' }, t0 + 100); G.act(s, 'B', { type: 'wind' }, t0 + 200); G.kick(s, 'C'); G.tick(s, t0 + 1000); assert.strictEqual(g.stage, 'wind'); }
// an away player (s.away) is flown by a bot until they come back
{ const s = room(3); s.away = { B: true }; toPlay(s); const g = s.hu;
  assert.deepStrictEqual(G.needed(s), ['A', 'C']); assert(g.plan.B && !g.plan.A, 'a bot flies the away seat'); }
{ const s = room(4); assert(G.act(s, 'B', { type: 'endgame' })); assert.ifError(G.act(s, 'A', { type: 'endgame' })); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.hu.why, 'host');
  assert(G.act(s, 'A', { type: 'play' })); }
{ const s = room(3); toPlay(s); for (const t of ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'vote', 'pick', 'tap']) assert.strictEqual(G.act(s, 'A', { type: t }), 'Not a move'); }
ok('leavers keep their seat, a bot flies it with gap-shaped timing; under 2 players ends it; the ritual and the Tailwind never wait for a leaver; the host ends early; reserved types are not moves');

/* ---------- privacy: nobody sees anyone else's numbers ---------- */
{ for (let n = 2; n <= 8; n++) {
    const s = room(n); const g = s.hu;
    const check = (label) => {
      const others = s.players.filter(p => p.name !== 'A').map(p => p.name);
      const before = JSON.stringify(G.view(s, 'A', g.stageAt + 1)), tvBefore = JSON.stringify(G.view(s, null, g.stageAt + 1));
      // swap every other hand for different numbers of the same size: A's view and the TV must not change at all
      const save = {}; others.forEach(o => { save[o] = g.hands[o]; g.hands[o] = g.hands[o].map((_, i) => 200 + i); });
      assert.strictEqual(JSON.stringify(G.view(s, 'A', g.stageAt + 1)), before, 'A sees no other hand (' + label + ', ' + n + 'p)');
      assert.strictEqual(JSON.stringify(G.view(s, null, g.stageAt + 1)), tvBefore, 'the TV sees no hand (' + label + ')');
      others.forEach(o => { g.hands[o] = save[o]; });
      const v = G.view(s, 'A', g.stageAt + 1), j = JSON.stringify(v);
      assert.deepStrictEqual(v.my.hand, g.hands.A); assert(!j.includes('"plan"') && !j.includes('"wob"') && !j.includes('"tempo"') && !j.includes('"dealt"') && !j.includes('"hands"'));
      assert(v.players.every(p => p.held === null), 'no hands in players[] before the end');
    };
    check('ready'); toPlay(s); check('play');
    const lo = Object.keys(g.hands).sort((a, b) => g.hands[b][0] - g.hands[a][0])[0];
    if (Object.values(g.hands).some(h => h.length)) { lay(s, lo, g.stageAt + 100); check('wobble'); G.tick(s, g.stageAt + 100 + G.LAG_MS + G.TIE_MS); if (g.stage === 'break') check('break'); }
    assert.strictEqual(G.view(s, null).my, null);
  } }
ok('privacy: at every stage and every table size, swapping everyone else\'s hidden numbers changes nothing in my view or the TV; no plans, wobble, tempo or deal in any view; hands only at the end');

/* ---------- the string table ---------- */
{ const T = {}; global.I18N = { add: (id, o) => { T[id] = o; } }; require('../games/hush/strings.js'); const S = T.hush; assert(S && S.name && S.desc);
  const places = new Set([].concat(...Object.values(G.ROUTES))); places.forEach(k => { assert(S['place.' + k], 'name for ' + k); assert(S['place.' + k].length <= 14, 'short ' + k); });
  const src = require('fs').readFileSync(require('path').join(__dirname, '../games/hush/engine.js'), 'utf8');
  const keys = new Set([...src.matchAll(/log\(s, '([a-zA-Z]+)'/g)].map(m => m[1]).concat(['perfect', 'clear', 'gotWind', 'gotFeather', 'win', 'lose'])); assert(keys.size >= 12);
  keys.forEach(k => assert(S['log.' + k], 'log key ' + k));
  Object.values(S).forEach(v => (typeof v === 'string' ? [v] : Object.values(v)).forEach(x => assert(!/—/.test(x), 'no em dash: ' + x)));
  const s = room(5, {}, true); play(s); s.log.forEach(l => { assert(/^hush\.log\./.test(l.k)); assert(S[l.k.slice(5)], l.k); });
  ok('strings: ' + Object.keys(S).length + ' keys; every place named; every engine log key present (' + [...keys].join(', ') + '); no em dashes'); }

/* ---------- hundreds of bot games: every size, both journeys, lifts on/off, people and leavers; invariants on every step ---------- */
{ const NG = 700; let squawks = 0, crossed = 0, drifts = 0, winds = 0, games = 0;
  for (let gi = 0; gi < NG; gi++) {
    const n = 2 + (gi % 7), legs = gi % 5 === 4 ? LG : SH, lift = gi % 6 === 5 ? 0 : 1;
    const people = gi % 4 === 1;                                               // some tables of "people" driven by botMove
    const s = room(n, { legs, lift }, !people);
    const leaver = gi % 9 === 3 ? s.players[n - 1].name : null, leaveAt = 4 + (gi % 20);
    let lands = 0, seen = 0, legFell = 0, legBlown = 0;
    play(s, (s) => {
      const g = s.hu;
      // the sky always rises
      for (let i = 1; i < g.pile.length; i++) assert(g.pile[i].c > g.pile[i - 1].c, 'the sky rises');
      s.events.forEach(e => { if (e.seq <= seen) return; seen = e.seq;
        if (e.type === 'land') { lands++; if (e.drift) drifts++; }
        if (e.type === 'squawk') legFell += e.fell.length;
        if (e.type === 'wind') { legBlown += e.out.length; winds++; }
        if (e.type === 'deal') { legFell = 0; legBlown = 0; }
        if (e.type === 'clear') { const held = Object.values(g.hands).reduce((a, h) => a + h.length, 0);
          assert.strictEqual(held, 0); assert.strictEqual(g.pile.length + legFell + legBlown, g.cards, 'every card of the leg landed, fell or blew away'); } });
      if (leaver && lands === leaveAt && !s.players[n - 1].gone) G.kick(s, leaver);
      assert(g.lives >= 0 && g.lives <= G.MAX_LIVES && g.winds >= 0 && g.winds <= G.MAX_WINDS);
    });
    const g = s.hu; games++;
    squawks += g.squawks; crossed += g.crossed;
    assert(g.progress >= 0 && g.progress <= legs); if (g.won) assert.strictEqual(g.progress, legs); else if (g.why === 'lives') assert.strictEqual(g.lives, 0);
    assert(['won', 'lives', 'empty'].indexOf(g.why) >= 0, g.why);
  }
  ok(NG + ' bot games (2–8 players, both journeys, lifts on/off, people via botMove, leavers) all ended; the sky always rose; every card of every leg landed, fell or blew away; ' +
    (squawks / games).toFixed(1) + ' squawks, ' + (crossed / games).toFixed(2) + ' crossed wings, ' + (winds / games).toFixed(1) + ' tailwinds a game; ' + drifts + ' drifts (the net never fires at a bot table)');
  assert.strictEqual(drifts, 0, 'bots never stall');
}

/* ---------- seat fairness: cards laid and squawks by seat (equal bots) ---------- */
for (const [n, NG] of [[3, 300], [6, 200]]) { const laid = new Array(n).fill(0), sq = new Array(n).fill(0);
  for (let gi = 0; gi < NG; gi++) { const s = room(n, {}, true); s.players.forEach(p => { s.hu.tempo[p.name] = 1; }); play(s);
    s.players.forEach((p, i) => { const st = s.hu.stats[p.name] || {}; laid[i] += st.landed || 0; sq[i] += st.squawks || 0; }); }
  const tl = laid.reduce((a, b) => a + b, 0), ts = sq.reduce((a, b) => a + b, 0);
  laid.forEach(x => assert(Math.abs(x / tl - 1 / n) < 0.03, 'laid by seat ' + laid));
  ok('seat fairness at ' + n + ' players over ' + NG + ' games: cards laid ' + laid.map(x => Math.round(100 * x / tl) + '%').join(' ') + ', squawks caused ' + sq.map(x => Math.round(100 * x / ts) + '%').join(' ')); }

/* ---------- the difficulty curve: how far bot tables get, by player count ---------- */
const curve = {};
for (const legs of [SH, LG]) { const rows = [];
  for (let n = 2; n <= 8; n++) { const NG = legs === SH ? 300 : 400; let win = 0, prog = 0, sq = 0, ms = 0; const reach = [], hit = new Array(legs + 1).fill(0);
    for (let gi = 0; gi < NG; gi++) { const s = room(n, { legs }, true); const t0 = s.hu.stageAt, t1 = play(s); const g = s.hu;
      if (g.won) win++; prog += g.progress; reach.push(g.progress); sq += g.squawks; ms += t1 - t0; for (let l = 1; l <= legs; l++) if (g.progress >= l) hit[l]++; }
    reach.sort((a, b) => a - b);
    const r = { n, win: win / NG, avg: prog / NG, med: reach[NG >> 1], sq: sq / NG, min: ms / NG / 60000, hit: hit.map(h => h / NG) };
    rows.push(r); curve[legs + ':' + n] = r;
    // a playable curve: nobody walks it, nobody is hopeless
    if (legs === SH) { assert(r.win > 0.15 && r.win < 0.75, n + 'p short journey win rate ' + r.win); assert(r.avg > 4, n + 'p reach ' + r.avg); }
    else assert(r.win > 0.07 && r.win < 0.3, n + 'p long journey (hard mode, aimed at 12–20%) win rate ' + r.win);
  }
  console.log('   ' + (legs === SH ? 'Short' : 'Long') + ' journey (' + legs + ' legs), bot tables: players | win | avg reach | median | cleared leg 2 / ' + Math.round(legs / 2) + ' / ' + (legs - 1) + ' | squawks | minutes');
  rows.forEach(r => console.log('     ' + r.n + 'p | ' + Math.round(100 * r.win) + '% | ' + r.avg.toFixed(1) + ' | ' + r.med.toFixed(1) + ' | ' +
    [2, Math.round(legs / 2), legs - 1].map(l => Math.round(100 * r.hit[l]) + '%').join(' / ') + ' | ' + r.sq.toFixed(1) + ' | ' + r.min.toFixed(1)));
}
ok('difficulty curve reported (bots count at ' + G.BOT.per + ' ms a number, σ ' + G.BOT.sigma + '); short journey win rates ' + [2, 3, 4, 5, 6, 7, 8].map(n => Math.round(100 * curve[SH + ':' + n].win) + '%').join(' '));

/* ---------- the Lift with naive yielding bots ("after you" when another crane lifts): measured, off by default ---------- */
{ const res = {}; for (const y of [false, true]) { G.BOT.yield = y; let win = 0, prog = 0; const NG = 300;
    for (let gi = 0; gi < NG; gi++) { const s = room(4, {}, true); play(s); if (s.hu.won) win++; prog += s.hu.progress; }
    res[y] = { win: win / NG, avg: prog / NG }; }
  G.BOT.yield = false;
  ok('lift + naive yield (4p, 300 games each): win ' + Math.round(100 * res.false.win) + '% / reach ' + res.false.avg.toFixed(1) + ' without yielding, ' + Math.round(100 * res.true.win) + '% / ' + res.true.avg.toFixed(1) + ' with it (a timing bot gains nothing from a lift: the lift is for people reading people)'); }
console.log('ALL OK');
