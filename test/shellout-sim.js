// node test/shellout-sim.js — Shell Out engine: seats 2–8, the set-up, moving and piggyback, the slug (backwards, wrap, slime),
// two from the pot (the twist), the leg end (4 of 5, 3 of 4 without the slug), leg tickets and their payout, race cards and
// theirs, coins never below 0, privacy in view(), turn order and refusals, clocks, leavers, the host, string keys, and bot games
// at every size that all end: length, leg count, seat fairness and bots against random players.
const E = require('../games/brew/engine.js');
const G = require('../games/shellout/engine.js')(E);
const assert = require('assert');
const fs = require('fs'), path = require('path');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K'];
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'shellout'; s.shOpts = Object.assign({ turnSec: 30, slug: 1 }, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const T0 = Date.now();
const cur = s => s.players[s.sh.turn].name;
const act = (s, m, who) => assert.ifError(G.act(s, who || cur(s), m, T0));
const settle = s => { let k = 0; while (s.phase === 'play' && G.needed(s).length === 0 && k++ < 50) G.tick(s, s.sh.deadline); };
// put the snails by hand: { stone: [ids bottom → top] }
const place = (s, t, slug) => { s.sh.b.t = JSON.parse(JSON.stringify(t)); if (slug !== undefined) s.sh.b.slug = slug; };
// force the next roll: the pot hands out these two dice
function rig(s, a, an, b, bn) { const r = Math.random; let k = 0; const seq = [a, b]; s.sh.pot = s.sh.pot.filter(c => c !== a && c !== b); s.sh.pot.unshift(a, b);
  act(s, { type: 'roll' }); Math.random = r; s.sh.drawn = [{ c: a, n: an }, { c: b, n: bn }]; return seq; }

// seats: 2–8
{ for (const n of [1, 9]) { const s = E.newRoom(); s.gameId = 'shellout'; NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm)); if (Object.keys(s.claims).length === n) assert(G.start(s), 'refuses ' + n); } }
for (let n = 2; n <= 8; n++) { const s = room(n); assert.strictEqual(s.players.length, n); }
ok('2–8 players; 1 and 9 refused');

// set-up: every snail on stone 1 or 2, the slug on 15, 2 coins, four race cards, the pot full, three tickets a snail
for (let r = 0; r < 200; r++) {
  const s = room(4), g = s.sh, seen = [];
  Object.keys(g.b.t).forEach(k => { assert(+k === 1 || +k === 2, 'start stone ' + k); seen.push(...g.b.t[k]); });
  assert.deepStrictEqual(seen.sort(), G.SNAILS.slice().sort()); assert.strictEqual(g.b.slug, 15);
  assert.deepStrictEqual(g.pot.slice().sort(), ['b', 'g', 'r', 'x', 'y']); assert.strictEqual(g.stage, 'turn');
  s.players.forEach(p => { assert.strictEqual(g.coins[p.name], 2); assert.deepStrictEqual(Object.values(g.cards[p.name]), [null, null, null, null]); });
  G.SNAILS.forEach(c => assert.deepStrictEqual(g.stacks[c], [6, 4, 2]));
}
{ const s = room(3, { slug: 0 }); assert.strictEqual(s.sh.b.slug, null); assert.deepStrictEqual(s.sh.pot.slice().sort(), ['b', 'g', 'r', 'y']); }
ok('set-up: stones 1–2, the slug on 15 (none when off), 2 coins, 4 race cards, tickets 6 4 2');

// moving: a snail carries its riders and lands on top; order: furthest first, higher in a stack first
{
  const b = { t: { 3: ['r', 'b', 'y'], 5: ['g'] }, slug: 15 };
  let m = G.moveSnail(b, 'b', 2);   // b carries y, lands on g
  assert.deepStrictEqual(b.t, { 3: ['r'], 5: ['g', 'b', 'y'] }); assert.deepStrictEqual(m.ride, ['b', 'y']); assert.strictEqual(m.under, 1);
  assert.deepStrictEqual(G.order(b), ['y', 'b', 'g', 'r']);
  m = G.moveSnail(b, 'g', 1);       // the bottom carries everyone
  assert.deepStrictEqual(b.t, { 3: ['r'], 6: ['g', 'b', 'y'] }); assert.strictEqual(m.under, 0);
  G.moveSnail(b, 'r', 3);           // lands on top of the stack
  assert.deepStrictEqual(b.t[6], ['g', 'b', 'y', 'r']); assert.deepStrictEqual(G.order(b), ['r', 'y', 'b', 'g']);
}
ok('a snail carries every rider and lands on top; higher is ahead');

// the slug: backwards; wraps from 1 to 15; the stack where it stops slips back one stone, on top; nothing slips off stone 1
{
  let b = { t: { 4: ['r'], 6: ['b', 'y'], 7: ['g'] }, slug: 10 };
  let m = G.moveSlug(b, 3);                      // 10 → 7: g slips to 6, on top of b y
  assert.strictEqual(b.slug, 7); assert.deepStrictEqual(m.slimed, { from: 7, to: 6, ride: ['g'] }); assert.deepStrictEqual(b.t[6], ['b', 'y', 'g']); assert(!b.t[7]);
  m = G.moveSlug(b, 2);                          // 7 → 5: nobody there
  assert.strictEqual(m.slimed, null); assert.strictEqual(b.slug, 5);
  m = G.moveSlug(b, 4);                          // 5 → 1: wraps? no, 5 - 4 = 1
  assert.strictEqual(b.slug, 1);
  m = G.moveSlug(b, 3);                          // 1 → 13 (wraps: 1-3 = -2 + 15)
  assert.strictEqual(b.slug, 13);
  b = { t: { 1: ['r', 'g'] }, slug: 3 }; m = G.moveSlug(b, 2); assert.strictEqual(m.slimed, null); assert.deepStrictEqual(b.t[1], ['r', 'g']);
  // the slug never ranks and never carries: a snail landing on its stone just stacks
  b = { t: { 6: ['r'] }, slug: 8 }; G.moveSnail(b, 'r', 2); assert.deepStrictEqual(b.t[8], ['r']); assert.deepStrictEqual(G.order(b), ['r']);
}
ok('the slug crawls back, wraps from 1 to 15, slimes the stack where it stops back one (never off stone 1), never carries');

// two from the pot: a roll draws two dice, the roller picks one, the other goes back; +1 coin; only the roller can pick
{
  const s = room(3), g = s.sh, who = cur(s), c0 = g.coins[who];
  act(s, { type: 'roll' });
  assert.strictEqual(g.stage, 'pick'); assert.strictEqual(g.drawn.length, 2); assert.strictEqual(g.pot.length, 3);
  const other = s.players.find(p => p.name !== who).name;
  assert(G.act(s, other, { type: 'pick', i: 0 }, T0), 'others cannot pick');
  assert(G.act(s, who, { type: 'pick', i: 2 }, T0), 'pick 0 or 1');
  assert(G.act(s, who, { type: 'ticket', c: 'r' }, T0), 'no ticket while picking');
  const d = g.drawn.slice(); act(s, { type: 'pick', i: 1 });
  assert.strictEqual(g.pot.length, 4); assert(g.pot.indexOf(d[0].c) >= 0); assert.strictEqual(g.out.length, 1); assert.strictEqual(g.out[0].c, d[1].c);
  assert.strictEqual(g.coins[who], c0 + 1); assert.strictEqual(g.stage, 'run');
  assert(G.act(s, cur(s), { type: 'roll' }, T0), 'no move during the run');
  settle(s); assert.notStrictEqual(cur(s), who); assert.strictEqual(g.stage, 'turn');
  // the dice faces
  for (let r = 0; r < 400; r++) { const s2 = room(2); act(s2, { type: 'roll' }); s2.sh.drawn.forEach(x => assert((x.c === 'x' ? G.SLUG_DIE : G.DIE).indexOf(x.n) >= 0)); }
}
ok('two dice out, the roller picks one, the other goes back; +1 coin; dice faces 1 2 2 3 3 4 and the slug 2 2 3 3 4 4');

// a leg ends after 4 of 5 dice (3 of 4 without the slug); the pot never has fewer than 2 when someone rolls
for (const slug of [1, 0]) for (let r = 0; r < 60; r++) {
  const s = room(2, { slug }), g = s.sh; place(s, { 1: ['r', 'b', 'y', 'g'] });
  let rolls = 0;
  while (g.leg === 1 && s.phase === 'play') { assert(g.pot.length >= 2); act(s, { type: 'roll' }); act(s, { type: 'pick', i: Math.random() < 0.5 ? 0 : 1 }); rolls++; settle(s); }
  if (s.phase === 'play') { assert.strictEqual(rolls, slug ? 4 : 3); assert.strictEqual(g.pot.length, slug ? 5 : 4); assert.strictEqual(g.out.length, 0); }
}
ok('a leg ends when 4 of 5 dice have run (3 of 4 without the slug); the pot refills');

// leg tickets: top first (6, 4, 2, then none); the leader pays in full, the second half, others cost 1; coins never below 0
{
  const s = room(3), g = s.sh, [A, B, C] = s.players.map(p => p.name);
  g.turn = 0;
  act(s, { type: 'ticket', c: 'r' }, A); act(s, { type: 'ticket', c: 'r' }, B); act(s, { type: 'ticket', c: 'b' }, C);
  assert.deepStrictEqual(g.stacks.r, [2]); assert.deepStrictEqual(g.tickets[A], [{ c: 'r', v: 6 }]); assert.deepStrictEqual(g.tickets[B], [{ c: 'r', v: 4 }]);
  act(s, { type: 'ticket', c: 'r' }, A); assert.deepStrictEqual(g.stacks.r, []); assert(G.act(s, B, { type: 'ticket', c: 'r' }, T0), 'no tickets left');
  act(s, { type: 'ticket', c: 'y' }, B);   // B: r4, y6
  // finish the leg: r leads, b second
  place(s, { 1: ['g'], 2: ['y'], 8: ['b'], 9: ['r'] }, 12); g.out = [{ c: 'g', n: 1 }, { c: 'g', n: 1 }, { c: 'g', n: 1 }]; g.pot = ['g', 'x'];
  g.coins[B] = 0; const c0 = Object.assign({}, g.coins);
  act(s, { type: 'roll' }); g.drawn = [{ c: 'g', n: 1 }, { c: 'x', n: 2 }]; act(s, { type: 'pick', i: 1 });   // the slug 12 → 10: nobody
  settle(s);
  assert.strictEqual(g.stage, 'turn'); assert.strictEqual(g.leg, 2);
  const L = g.legHist[0]; assert.strictEqual(L.first, 'r'); assert.strictEqual(L.second, 'b');
  const roller = C;   // A r, B r, C b, A r, B y: C rolls
  const pays = { [A]: 6 + 2, [B]: 4 - 1, [C]: 3 }; pays[roller] += 1;
  Object.keys(pays).forEach(n => assert.strictEqual(g.coins[n], Math.max(0, c0[n] + pays[n]), n));
  G.SNAILS.forEach(c => assert.deepStrictEqual(g.stacks[c], [6, 4, 2])); Object.values(g.tickets).forEach(t => assert.deepStrictEqual(t, []));
  // a loss never takes a purse below 0
  const s2 = room(2), g2 = s2.sh, P = s2.players.map(p => p.name); g2.turn = 0;
  act(s2, { type: 'ticket', c: 'g' }, P[0]); act(s2, { type: 'ticket', c: 'y' }, P[1]); act(s2, { type: 'ticket', c: 'g' }, P[0]);
  g2.coins[P[0]] = 1; place(s2, { 3: ['g'], 4: ['y'], 9: ['b'], 10: ['r'] }); g2.out = [{}, {}, {}]; g2.pot = ['b', 'x'];
  act(s2, { type: 'roll' }, P[1]); g2.drawn = [{ c: 'b', n: 1 }, { c: 'x', n: 2 }]; act(s2, { type: 'pick', i: 1 }, P[1]); settle(s2);
  assert.strictEqual(g2.coins[P[0]], 0);
}
ok('tickets 6 4 2 then none; 1st pays the ticket, 2nd half (3 2 1), others −1; tickets reset each leg; coins never below 0');

// race cards: each snail once, to win or to lose; hidden from everyone else until the end; right cards pay 10 6 4 2 1 in order, wrong −1
{
  const s = room(4), g = s.sh, P = s.players.map(p => p.name); g.turn = 0;
  act(s, { type: 'final', c: 'r', to: 'win' }, P[0]); act(s, { type: 'final', c: 'b', to: 'win' }, P[1]); act(s, { type: 'final', c: 'r', to: 'win' }, P[2]);
  act(s, { type: 'final', c: 'g', to: 'lose' }, P[3]); act(s, { type: 'final', c: 'y', to: 'lose' }, P[0]);
  assert(G.act(s, P[1], { type: 'final', c: 'b', to: 'lose' }, T0), 'one card per snail');
  assert(G.act(s, P[1], { type: 'final', c: 'y', to: 'third' }, T0), 'to win or to lose');
  act(s, { type: 'final', c: 'r', to: 'win' }, P[1]);
  // privacy: the others see who laid a card, never which snail
  const vB = G.view(s, P[1]), vA = G.view(s, P[0]);
  assert.deepStrictEqual(vB.piles.win, [{ by: P[0] }, { by: P[1] }, { by: P[2] }, { by: P[1] }]);
  assert.strictEqual(JSON.stringify(vB.piles).indexOf('"c"'), -1); assert.strictEqual(vA.myCards.y, 'lose'); assert.strictEqual(vB.myCards.b, 'win');
  assert.strictEqual(JSON.stringify(G.view(s, null)).indexOf('"myCards":null') >= 0, true);
  // r wins, g last
  g.turn = 2; place(s, { 2: ['g'], 5: ['y'], 9: ['b'], 15: ['r'] }); const c0 = Object.assign({}, g.coins);
  act(s, { type: 'roll' }, P[2]); g.drawn = [{ c: 'r', n: 1 }, { c: 'b', n: 1 }]; act(s, { type: 'pick', i: 0 }, P[2]); settle(s);
  assert.strictEqual(s.phase, 'over'); assert.strictEqual(g.finRes.winner, 'r'); assert.strictEqual(g.finRes.loser, 'g');
  assert.deepStrictEqual(g.finRes.win.map(f => f.v), [10, -1, 6, 4]); assert.deepStrictEqual(g.finRes.lose.map(f => f.v), [10, -1]);
  const exp = { [P[0]]: 10 - 1, [P[1]]: -1 + 4, [P[2]]: 6 + 1, [P[3]]: 10 };
  // P[1]: a wrong card and a right one
  P.forEach(n => assert.strictEqual(g.coins[n], Math.max(0, c0[n] + exp[n]), n));
  assert.deepStrictEqual(G.view(s, P[3]).piles.win.map(f => f.c), ['r', 'b', 'r', 'r']);
  // ranking: places by coins, ties share
  s.players.forEach(p => assert.strictEqual(p.place, 1 + s.players.filter(q => g.coins[q.name] > g.coins[p.name]).length));
  assert.deepStrictEqual(g.winners, [P[3]]);
  // payouts after the fifth right card are 1
  const s3 = room(8), g3 = s3.sh, Q = s3.players.map(p => p.name); g3.turn = 0;
  Q.forEach(n => act(s3, { type: 'final', c: 'y', to: 'win' }, n));
  place(s3, { 15: ['y'], 2: ['r', 'b', 'g'] }); act(s3, { type: 'roll' }, cur(s3)); g3.drawn = [{ c: 'y', n: 2 }, { c: 'r', n: 1 }]; act(s3, { type: 'pick', i: 0 }); settle(s3);
  assert.deepStrictEqual(g3.finRes.win.map(f => f.v), [10, 6, 4, 2, 1, 1, 1, 1]);
}
ok('race cards: once per snail, hidden from others (only who laid it), right cards pay 10 6 4 2 1 1…, wrong −1; places share ties');

// the race ends the moment a snail passes stone 15; that leg is scored first; a piggyback rider can win it
{
  const s = room(2), g = s.sh, P = s.players.map(p => p.name); g.turn = 0;
  act(s, { type: 'ticket', c: 'y' }, P[0]);
  place(s, { 14: ['g', 'y'], 10: ['r'], 3: ['b'] });
  act(s, { type: 'roll' }, P[1]); g.drawn = [{ c: 'g', n: 4 }, { c: 'b', n: 1 }]; act(s, { type: 'pick', i: 0 }, P[1]);
  assert.strictEqual(g.stage, 'run'); assert(g.done);
  G.tick(s, g.deadline); assert.strictEqual(g.stage, 'leg'); assert.strictEqual(g.legRes.order[0], 'y'); assert(g.legRes.last);
  G.tick(s, g.deadline); assert.strictEqual(s.phase, 'over'); assert.strictEqual(g.finRes.winner, 'y');
}
ok('a snail past 15 ends the race: the run plays, the leg is scored, then the race cards; the rider on top wins');

// turns: in seat order, skipping leavers; only the player on turn may move; reserved types refused
{
  const s = room(4), g = s.sh, P = s.players.map(p => p.name); g.turn = 0;
  assert(G.act(s, P[1], { type: 'roll' }, T0), 'not your turn'); assert(G.act(s, P[0], { type: 'dance' }, T0), 'not a move');
  act(s, { type: 'ticket', c: 'r' }); assert.strictEqual(cur(s), P[1]);
  assert.ifError(G.kick(s, P[2])); act(s, { type: 'ticket', c: 'r' }); assert.strictEqual(cur(s), P[3]);
  act(s, { type: 'ticket', c: 'b' }); assert.strictEqual(cur(s), P[0]);
  assert.deepStrictEqual(G.needed(s), [P[0]]);
}
ok('turns go round the seats, skip leavers; only the player on turn moves');

// clocks: at zero the turn rolls and picks the first die; the pick's own clock; no clock with Off
{
  const s = room(3), g = s.sh, who = cur(s), c0 = g.coins[who];
  assert.strictEqual(g.deadline - g.stageAt, 30000);
  G.tick(s, g.deadline); assert.strictEqual(g.stage, 'run'); assert.strictEqual(g.out.length, 1); assert.strictEqual(g.coins[who], c0 + 1);
  assert(s.log.some(l => l.k === 'shellout.log.timeup'));
  settle(s); const w2 = cur(s); act(s, { type: 'roll' }); assert.strictEqual(g.deadline - g.stageAt, G.PICK_SEC * 1000);
  const first = g.drawn[0].c; G.tick(s, g.deadline); assert.strictEqual(g.out[1].c, first); assert.strictEqual(g.out[1].by, w2);
  const s2 = room(3, { turnSec: 0 }); assert.strictEqual(s2.sh.deadline, null); assert.strictEqual(G.tick(s2, T0 + 1e9), false);
  act(s2, { type: 'roll' }); assert.strictEqual(s2.sh.deadline, null);
  for (const sec of [20, 45]) { const s3 = room(2, { turnSec: sec }); assert.strictEqual(s3.sh.deadline - s3.sh.stageAt, sec * 1000); }
  const v = G.view(s, who); assert(v.ms != null && v.msTotal > 0);
}
ok('clocks: at zero the clock rolls and picks; the pick clock picks the first; Off has no clocks; 20/30/45 s');

// leavers: a leaver on turn is skipped (picking: the first die runs); one left ends it; a leaver can't win; the host ends
{
  const s = room(3), g = s.sh; const who = cur(s);
  act(s, { type: 'roll' }); assert.ifError(G.kick(s, who)); assert.strictEqual(g.stage, 'run'); settle(s); assert.notStrictEqual(cur(s), who);
  const s2 = room(2); assert.ifError(G.kick(s2, 'A')); assert.strictEqual(s2.phase, 'over'); assert.strictEqual(s2.sh.why, 'empty');
  const s3 = room(3); s3.host = 'c0'; assert(G.act(s3, 'B', { type: 'endgame' }, T0)); assert.ifError(G.act(s3, 'A', { type: 'endgame' }, T0)); assert.strictEqual(s3.sh.why, 'host'); assert.strictEqual(s3.phase, 'over');
  const s4 = room(3); s4.sh.coins.B = 40; assert.ifError(G.kick(s4, 'B')); G.act(s4, 'A', { type: 'endgame' }, T0); assert(s4.sh.winners.indexOf('B') < 0);
  assert.ifError(G.again(s4)); assert.strictEqual(s4.sh, null);
}
ok('leavers are skipped and acted for; one left ends it; leavers never win; the host can end; again resets');

// view: the two dice are public while picking; spectators see no race cards; the run and the leg board travel
{
  const s = room(3); act(s, { type: 'roll' });
  const v = G.view(s, null); assert.strictEqual(v.drawn.length, 2); assert.strictEqual(v.myCards, null); assert.strictEqual(v.stage, 'pick');
  act(s, { type: 'pick', i: 0 }); const v2 = G.view(s, 'A'); assert(v2.run && v2.run.c); assert.strictEqual(v2.drawn, null);
  assert.deepStrictEqual(Object.keys(v2.snails).sort(), ['b', 'g', 'r', 'y']);
}
ok('view: the drawn dice are public, race cards private, the run travels');

// strings: every log key the engine writes exists in strings.js; every value is a string or a plural form set
const TABLE = {}; new Function('I18N', fs.readFileSync(path.join(__dirname, '../games/shellout/strings.js'), 'utf8'))({ add: (id, t) => { assert.strictEqual(id, 'shellout'); Object.assign(TABLE, t); }, vars: () => {}, t: k => k });
const hasKey = k => TABLE[k] != null;
Object.keys(TABLE).forEach(k => { const v = TABLE[k]; assert(typeof v === 'string' || (v && typeof v === 'object' && typeof v.other === 'string'), k); });
const logKeys = new Set();

// bot games: every size, every clock, slug on and off, lazy players timing out, a leaver now and then: all end
function play(n, o, lazy, leaver, random) {
  const s = room(n, o); let t = T0, guard = 0, acts = 0, rolls = 0, picks = 0, ms = 0;
  const left = leaver ? s.players[1 + Math.floor(Math.random() * (n - 1))].name : null;
  while (s.phase === 'play' && guard++ < 4000) {
    s.log.forEach(l => logKeys.add(l.k));
    const need = G.needed(s);
    if (left && acts === 12 && !s.players.find(p => p.name === left).gone) { G.kick(s, left); continue; }
    if (need.length) {
      const who = need[0];
      if (lazy && Math.random() < 0.06 && s.sh.deadline) { ms += s.sh.deadline - t; t = s.sh.deadline; G.tick(s, t); continue; }
      let m;
      if (random && random.indexOf(who) >= 0) {
        const g = s.sh;
        if (g.stage === 'pick') m = { type: 'pick', i: Math.random() < 0.5 ? 0 : 1 };
        else { const cs = G.SNAILS.filter(c => g.stacks[c].length), fc = G.SNAILS.filter(c => !g.cards[who][c]), r = Math.random();
          m = r < 0.45 || (!cs.length && !fc.length) ? { type: 'roll' } : r < 0.85 && cs.length ? { type: 'ticket', c: cs[Math.floor(Math.random() * cs.length)] } : fc.length ? { type: 'final', c: fc[Math.floor(Math.random() * fc.length)], to: Math.random() < 0.5 ? 'win' : 'lose' } : { type: 'roll' }; }
      } else m = G.botMove(s, who);
      if (m.type === 'roll') rolls++; if (m.type === 'pick') picks++; else acts++;
      const e = G.act(s, who, m, t); assert.ifError(e);
      const think = m.type === 'pick' ? 4000 : 12000; ms += think; t += think;   // a person: about 12 s a turn, 4 s a pick
    } else { const d = s.sh.deadline; ms += Math.max(0, d - t); t = Math.max(t, d); G.tick(s, t); }
    // money check: purses never negative
    Object.values(s.sh.coins).forEach(c => assert(c >= 0));
  }
  s.log.forEach(l => logKeys.add(l.k));
  assert.strictEqual(s.phase, 'over', 'game ended');
  return { s, legs: s.sh.leg, acts, rolls, picks, min: ms / 60000 };
}
{
  let games = 0; const byN = {};
  for (let k = 0; k < 420; k++) {
    const n = 2 + (k % 7), o = { turnSec: [20, 30, 45, 0][k % 4], slug: k % 5 === 4 ? 0 : 1 };
    const r = play(n, o, k % 3 === 0, k % 7 === 3);
    const b = byN[n] || (byN[n] = { legs: [], acts: [], min: [], rollShare: 0 }); b.legs.push(r.legs); b.acts.push(r.acts); b.min.push(r.min); b.rollShare += r.rolls / r.acts; games++;
  }
  const med = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  Object.keys(byN).forEach(n => { const b = byN[n]; console.log('   ' + n + ' players: ' + med(b.legs) + ' legs, ' + med(b.acts) + ' turns, about ' + med(b.min).toFixed(1) + ' min (median of ' + b.legs.length + '), rolls ' + Math.round(100 * b.rollShare / b.legs.length) + '% of turns'); });
  ok(games + ' mixed bot games (2–8 players, every clock, slug on/off, lazy players, leavers): all end, purses never negative');
}
// every log key the games wrote is in the table
[...logKeys].forEach(k => { assert(k.indexOf('shellout.log.') === 0, k); assert(hasKey(k.slice('shellout.'.length)), 'strings.js has ' + k); });
for (const k of ['name', 'desc', 'snail.r', 'snail.b', 'snail.y', 'snail.g', 'snail.x', 'btn.roll', 'btn.win', 'btn.lose', 'clock.turn', 'clock.pick', 'rules.1', 'rules.roll', 'rules.ticket', 'rules.final']) assert(hasKey(k), 'strings.js has ' + k);
const src = fs.readFileSync(path.join(__dirname, '../games/shellout/engine.js'), 'utf8');
assert(!/log\(s, '[a-z]+', '/.test(src), 'the engine writes no prose in logs');
ok('every log key (' + logKeys.size + ' seen) is in strings.js (' + Object.keys(TABLE).length + ' strings)');

// fairness: seats (wins by seat from the first player), and bots against players who act at random
{
  for (const n of [3, 5]) {
    const wins = Array(n).fill(0), K = 300;
    for (let k = 0; k < K; k++) { const r = play(n, { turnSec: 30, slug: 1 }); const first = r.s.sh.legHist.length ? 0 : 0; r.s.sh.winners.forEach(w => { wins[NAMES.indexOf(w)] += 1 / r.s.sh.winners.length; }); void first; }
    const exp = K / n; wins.forEach((w, i) => assert(Math.abs(w - exp) < exp * 0.35, 'seat ' + i + ' at ' + n + ': ' + w.toFixed(0)));
    console.log('   seats at ' + n + ': ' + wins.map(w => Math.round(w)).join(' / ') + ' wins of ' + K);
  }
  let w = 0; const K = 200;
  for (let k = 0; k < K; k++) { const r = play(4, { turnSec: 30, slug: 1 }, false, false, ['B', 'C', 'D']); if (r.s.sh.winners.indexOf('A') >= 0) w++; }
  console.log('   a bot beats three random players in ' + w + ' of ' + K);
  assert(w > K * 0.75, 'bots play well');
  // the twist matters: a bot that picks well beats a bot that picks at random (same turn choices otherwise)
  let w2 = 0, n2 = 0;
  for (let k = 0; k < 300; k++) {
    const s = room(2, { turnSec: 30, slug: 1 }); let t = T0, guard = 0;
    while (s.phase === 'play' && guard++ < 4000) { const need = G.needed(s); if (need.length) { const who = need[0]; let m = G.botMove(s, who); if (m.type === 'pick' && who === 'B') m = { type: 'pick', i: Math.random() < 0.5 ? 0 : 1 }; assert.ifError(G.act(s, who, m, t)); t += 1000; } else { t = Math.max(t, s.sh.deadline); G.tick(s, t); } }
    if (s.sh.winners.length === 1) { n2++; if (s.sh.winners[0] === 'A') w2++; }
  }
  console.log('   picking well beats picking at random in ' + w2 + ' of ' + n2 + ' two-player games');
  assert(w2 > n2 * 0.5, 'the pick matters');
}
ok('fairness: no seat advantage; bots beat random play; the pick is a real choice');
console.log('ALL GREEN');
