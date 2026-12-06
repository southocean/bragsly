// node test/whoboo-sim.js — Who Goes Boo? engine: seats 3–8, the house (12 rooms, the Hall lit, what hides in the other 11),
// reach (one step, two with the Key, never through a dark room; the ghost two through anything), the round (picks hidden and
// final, first in gets the find, the show), omens and the clock, midnight (the possession, the haunt card), privacy before
// the ghost is out, BOO, Salt, the Camera, the ghost out (scare, shoo), the seance circle (two heroes who sat a round; a
// hidden ghost doesn't count), both haunts' ends and dawn, events, the quiet-round chime, clocks and timeouts, leavers, the
// host, string keys, and thousands of bot games that all end, with each side's win rate by table size.
const E = require('../games/brew/engine.js');
const G = require('../games/whoboo/engine.js')(E);
const assert = require('assert');
const fs = require('fs'), path = require('path');
const ok = m => console.log('OK ' + m);
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K'];
const R = G.ROOMS, RI = id => R.indexOf(id), HALL = G.HALL, ATTIC = G.ATTIC;
function room(n, o) {
  const s = E.newRoom(); s.gameId = 'whoboo'; s.wbOpts = Object.assign({}, o || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}
const names = s => s.players.map(p => p.name);
const act = (s, n, m) => assert.ifError(G.act(s, n, m, Date.now()));
const run = s => assert(G.tick(s, s.wb.deadline));
const go = (s, n, to) => act(s, n, { type: 'go', act: 'move', to: typeof to === 'string' ? RI(to) : to });
const stay = (s, n) => act(s, n, { type: 'go', act: 'stay' });
// everyone not yet locked stays; then the beat and the show play out
const settle = s => { names(s).forEach(n => { if (!s.wb.picks[n] && !s.players.find(p => p.name === n).gone) stay(s, n); }); run(s); assert.strictEqual(s.wb.stage, 'show'); run(s); };
// fix what hides in each room (the rest keep theirs)
const put = (s, map) => Object.keys(map).forEach(id => { s.wb.rooms[RI(id)].thing = map[id]; });
const light = (s, ids) => ids.forEach(id => { s.wb.rooms[RI(id)].lit = true; });
const place = (s, map) => Object.keys(map).forEach(n => { s.wb.pos[n] = RI(map[n]); });
// jump to the haunt with a chosen ghost and haunt (the house fully lit, the card read)
function haunt(s, ghost, scenario) {
  const g = s.wb; g.rooms.forEach(r => { r.lit = true; }); g.hour = G.MIDNIGHT; g.ghost = ghost; g.scenario = scenario; g.midnightBy = scenario === 'seance' ? 'portrait' : 'dummy'; g.night = 0; g.revealed = false;
  g.stage = 'move'; g.picks = {}; g.order = []; g.deadline = Date.now() + 30000; g.show = null; g.beat = null;
}
const still = v => { const c = JSON.parse(JSON.stringify(v)); ['ms', 'stageAgo', 'beatAgo', 'events', 'log', 'myGoal', 'role', 'reach', 'myPick', 'mySeen', 'msTotal'].forEach(k => delete c[k]); return JSON.stringify(c); };

// seats: 3–8
{ for (const n of [2, 9]) { const s = E.newRoom(); s.gameId = 'whoboo'; NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm)); if (Object.keys(s.claims).length === n) assert(G.start(s), 'refuses ' + n); } }
for (let n = 3; n <= 8; n++) { const s = room(n); assert.strictEqual(s.players.length, n); }
ok('3–8 players; 2 and 9 refused');

// the house: 12 rooms, the Hall lit and empty, the other 11 hold 4 omens, 4 items (Key, Salt ×2, Camera) and 3 of the 5 events
for (let r = 0; r < 200; r++) {
  const s = room(4), g = s.wb, things = g.rooms.filter((x, i) => i !== HALL).map(x => x.thing);
  assert.strictEqual(g.rooms.length, 12); assert(g.rooms[HALL].lit && !g.rooms[HALL].thing); assert.strictEqual(g.rooms.filter(x => x.lit).length, 1);
  assert.deepStrictEqual(things.filter(t => G.OMENS.indexOf(t) >= 0).sort(), G.OMENS.slice().sort());
  assert.deepStrictEqual(things.filter(t => G.ITEMS.indexOf(t) >= 0).sort(), G.ITEMS.slice().sort());
  assert.strictEqual(things.filter(t => G.EVENTS.indexOf(t) >= 0).length, 3);
  assert(names(s).every(n => g.pos[n] === HALL)); assert.strictEqual(g.hour, G.START_HOUR); assert.strictEqual(g.stage, 'move'); assert.strictEqual(g.ghost, null);
  // nothing in a dark room shows in a view
  assert(G.view(s, 'A').rooms.every((x, i) => x.lit || x.thing === null));
}
ok('the house: 12 rooms, the Hall lit, 4 omens + 4 items + 3 events hidden; dark rooms show nothing');

// reach: one step; never through a dark room; two with the Key (through lit rooms only); the ghost out flies two through anything
{ const s = room(3); assert.deepStrictEqual(G.reach(s, 'A').map(i => R[i]).sort(), ['kitchen', 'landing', 'library', 'boiler'].sort());
  s.wb.hold.A.push('key'); assert.deepStrictEqual(G.reach(s, 'A').map(i => R[i]).sort(), ['kitchen', 'landing', 'library', 'boiler'].sort(), 'dark rooms block the second step');
  light(s, ['landing']); assert(G.reach(s, 'A').indexOf(RI('nursery')) >= 0 && G.reach(s, 'A').indexOf(RI('boxroom')) >= 0 && G.reach(s, 'A').indexOf(RI('attic')) < 0);
  assert.strictEqual(G.act(s, 'B', { type: 'go', act: 'move', to: RI('attic') }), 'Too far');
  haunt(s, 'B', 'hunt'); s.wb.revealed = true; s.wb.rooms.forEach((r, i) => { r.lit = i === HALL; });
  assert.strictEqual(G.reach(s, 'B').length, 9, 'two steps through dark rooms from the Hall'); }
ok('reach: one step, two with the Key through lit rooms only, a dark room stops you; the ghost flies two through anything');

// the round: picks are hidden and final; when all are in, a beat, then the show; first one in gets the find
{ const s = room(4); put(s, { landing: 'salt', library: 'portrait', kitchen: 'bats', boiler: 'key' });
  go(s, 'B', 'landing'); assert.strictEqual(G.act(s, 'B', { type: 'go', act: 'stay' }), 'Already locked in');
  const vb = G.view(s, 'C'); assert.strictEqual(vb.myPick, null); assert(vb.players.find(p => p.name === 'B').done); assert(!JSON.stringify(vb).includes('"to":' + RI('landing')));
  go(s, 'A', 'landing'); go(s, 'C', 'library'); assert.deepStrictEqual(G.needed(s), ['D']); stay(s, 'D');
  assert(s.wb.beat); assert.deepStrictEqual(G.needed(s), []); assert.strictEqual(G.act(s, 'D', { type: 'go', act: 'stay' }), 'One moment');
  run(s); const g = s.wb; assert.strictEqual(g.stage, 'show');
  assert.deepStrictEqual(g.hold.B, ['salt'], 'B tapped first: B gets the Salt'); assert.deepStrictEqual(g.hold.A, []); assert.deepStrictEqual(g.hold.C, ['portrait']);
  assert.strictEqual(g.hour, G.START_HOUR + 1, 'an omen moves the clock'); assert.strictEqual(g.pos.A, RI('landing'));
  const v = G.view(s, 'D'); assert(v.show && v.show.beats.some(b => b.k === 'move') && v.show.beats.filter(b => b.k === 'found').length === 2);
  assert(v.show.beats.every(b => b.snap && b.snap.pos && b.ms > 0));
  run(s); assert.strictEqual(g.stage, 'move'); assert.strictEqual(g.round, 2); assert.deepStrictEqual(g.picks, {}); }
ok('the round: picks hidden and final, a beat when all are in, the show (beats with snapshots), the first one in gets the find, omens move the clock');

// events: bats (to the Hall), the dumbwaiter (a lit room), the flicker (the clock), sleepwalking (swap), biscuits (nothing)
{ const s = room(3); put(s, { landing: 'bats', library: 'flicker', kitchen: 'biscuits' }); go(s, 'A', 'landing'); go(s, 'B', 'library'); go(s, 'C', 'kitchen'); run(s); run(s);
  assert.strictEqual(s.wb.pos.A, HALL); assert.strictEqual(s.wb.hour, G.START_HOUR + 1); assert.strictEqual(s.wb.pos.C, RI('kitchen')); }
{ const s = room(3); put(s, { landing: 'sleep' }); go(s, 'A', 'boiler'); go(s, 'B', 'landing'); stay(s, 'C'); run(s); run(s);
  assert(s.wb.pos.B !== RI('landing')); assert(['A', 'C'].some(x => s.wb.pos[x] === RI('landing'))); }
{ const s = room(3); put(s, { landing: 'lift' }); light(s, ['wine', 'tower']); go(s, 'A', 'landing'); stay(s, 'B'); stay(s, 'C'); run(s); run(s);
  assert(s.wb.rooms[s.wb.pos.A].lit && s.wb.pos.A !== RI('landing')); }
ok('events: bats send you to the Hall, the dumbwaiter to a lit room, the flicker moves the clock, sleepwalking swaps, biscuits do nothing');

// midnight: four hours; one player is possessed (omen holders likelier); the midnight omen picks the haunt; the haunt card
{ const s = room(4); put(s, { landing: 'portrait', library: 'musicbox', kitchen: 'teeth', boiler: 'dummy' });
  go(s, 'A', 'landing'); go(s, 'B', 'library'); go(s, 'C', 'kitchen'); stay(s, 'D'); run(s); assert.strictEqual(s.wb.hour, 11); run(s);
  assert.strictEqual(s.wb.stage, 'move'); go(s, 'D', 'boiler'); stay(s, 'A'); stay(s, 'B'); stay(s, 'C'); run(s);
  const g = s.wb; assert.strictEqual(g.hour, 12); assert(g.ghost); assert.strictEqual(g.scenario, 'hunt'); assert.strictEqual(g.midnightBy, 'dummy'); assert(g.show.midnight);
  run(s); assert.strictEqual(g.stage, 'haunt'); assert.deepStrictEqual(G.needed(s).sort(), names(s).sort());
  const vg = G.view(s, g.ghost), vh = G.view(s, names(s).find(x => x !== g.ghost));
  assert.strictEqual(vg.role, 'ghost'); assert.strictEqual(vg.myGoal, 'goal.ghost.hunt'); assert.strictEqual(vg.scareGoal, G.SCARES[4]);
  assert.strictEqual(vh.role, 'hero'); assert.strictEqual(vh.myGoal, 'goal.hero.hunt'); assert.strictEqual(vh.ghostGoal, null); assert.strictEqual(vh.scareGoal, null); assert.strictEqual(vh.ghost, null);
  names(s).forEach(n => act(s, n, { type: 'seen' })); assert(g.beat); run(s); assert.strictEqual(g.stage, 'move'); assert.strictEqual(g.night, 0); }
{ // the possession odds: one ticket each plus one per omen held
  let hit = 0; const N = 3000;
  for (let r = 0; r < N; r++) { const s = room(4); s.wb.hold.A = ['portrait', 'musicbox', 'teeth']; s.wb.hour = 11; s.wb.quiet = 1; settle(s); if (s.wb.ghost === 'A') hit++; }
  const p = hit / N; assert(p > 0.5 && p < 0.65, 'A holds 3 omens: 4 tickets of 7 (' + p + ')'); }
{ const s = room(3); for (let i = 0; i < 2; i++) settle(s); assert.strictEqual(s.wb.hour, G.START_HOUR + 1, 'two quiet rounds strike an hour'); }
ok('midnight: four hours (omens, the flicker, two quiet rounds), a possession weighted by omens held, the midnight omen picks the haunt, the haunt card (Got it or the clock)');

// privacy: before the ghost is out, no hero's view depends on who is possessed, on the ghost's goal, or on its pick
function privacy(s) {
  const g = s.wb, ns = names(s);
  ns.forEach(h => {
    if (h === g.ghost) return;
    const v = G.view(s, h); assert.strictEqual(v.role, 'hero'); assert.strictEqual(v.ghost, null); assert.strictEqual(v.ghostGoal, null); assert.strictEqual(v.scareGoal, null);
    assert(v.players.every(p => !p.ghost)); assert(!JSON.stringify(v).includes('goal.ghost'));
    const before = still(v), was = g.ghost;
    ns.filter(x => x !== h).forEach(x => { g.ghost = x; assert.strictEqual(still(G.view(s, h)), before, 'hero ' + h + ' learns nothing (ghost ' + x + ', stage ' + g.stage + ')'); });
    g.ghost = was;
  });
  const sp = G.view(s, null); assert.strictEqual(sp.role, null); assert.strictEqual(sp.ghost, null); assert.strictEqual(sp.ghostGoal, null);
}
for (const sc of ['seance', 'hunt']) {
  const s = room(5); s.wb.hold.B = ['portrait']; haunt(s, 'C', sc); s.wb.stage = 'haunt'; s.wb.seen = []; privacy(s);
  s.wb.stage = 'move'; privacy(s);
  act(s, 'C', { type: 'go', act: 'boo' }); privacy(s);          // the ghost's BOO is a pick like any other
  const vA = still(G.view(s, 'A')); s.wb.picks.C = { act: 'stay' }; assert.strictEqual(still(G.view(s, 'A')), vA); s.wb.picks.C = { act: 'boo' };
  ['A', 'B', 'D'].forEach(n => stay(s, n)); act(s, 'F', { type: 'go', act: 'stay' });
  run(s); assert(s.wb.revealed); assert.strictEqual(G.view(s, 'A').ghost, 'C'); assert.strictEqual(G.view(s, 'A').ghostGoal, 'goal.ghost.' + sc);
}
ok('privacy: before the ghost is out no hero view depends on who is possessed, its goal or its pick (role-swap test at the card and the round); then it is public');

// BOO: everyone in the ghost's room is scared (to the Hall, keeping their things), Salt saves one; the ghost drops what it carried
{ const s = room(5); haunt(s, 'C', 'hunt'); place(s, { A: 'kitchen', B: 'kitchen', C: 'kitchen', D: 'kitchen', F: 'library' }); s.wb.hold.B = ['salt']; s.wb.hold.A = ['teeth']; s.wb.hold.C = ['portrait', 'key'];
  act(s, 'C', { type: 'go', act: 'boo' }); go(s, 'A', 'laundry'); stay(s, 'B'); stay(s, 'D'); stay(s, 'F'); run(s);
  const g = s.wb; assert(g.revealed); assert.strictEqual(g.pos.A, HALL, 'scared before moving'); assert.strictEqual(g.pos.D, HALL); assert.strictEqual(g.pos.B, RI('kitchen'), 'Salt saved B');
  assert.deepStrictEqual(g.hold.B, ['portrait', 'key'], 'Salt spent; B picks up what the ghost dropped'); assert.deepStrictEqual(g.hold.A, ['teeth']); assert.strictEqual(g.scares, 2);
  assert.deepStrictEqual(g.hold.C, []); assert.strictEqual(g.pos.C, RI('kitchen'));
  assert(!g.show.beats.some(b => b.k === 'scare'), 'no second scare in the round it came out'); }
ok('BOO: everyone in the room is scared and runs to the Hall before moving (keeping their things), Salt saves one, the ghost drops what it carried');

// the ghost out: one hero alone is scared, two shoo it to the Boiler Room, Salt shoos it too; it carries nothing
{ const s = room(4); haunt(s, 'A', 'hunt'); s.wb.revealed = true; place(s, { A: 'attic', B: 'landing', C: 'kitchen', D: 'kitchen' });
  go(s, 'A', 'landing'); stay(s, 'B'); stay(s, 'C'); stay(s, 'D'); run(s); assert.strictEqual(s.wb.pos.B, HALL); assert.strictEqual(s.wb.scares, 1); run(s);
  go(s, 'A', 'kitchen'); stay(s, 'B'); stay(s, 'C'); stay(s, 'D'); run(s); assert.strictEqual(s.wb.pos.A, G.BOILER, 'two heroes shoo it'); assert.strictEqual(s.wb.scares, 1); run(s);
  s.wb.hold.B = ['salt']; place(s, { B: 'library' }); go(s, 'A', 'wine'); stay(s, 'B'); stay(s, 'C'); stay(s, 'D'); run(s); run(s);
  go(s, 'A', 'library'); stay(s, 'B'); stay(s, 'C'); stay(s, 'D'); run(s); assert.strictEqual(s.wb.pos.A, G.BOILER); assert.deepStrictEqual(s.wb.hold.B, []); assert.strictEqual(s.wb.scares, 1);
  assert.strictEqual(G.act(s, 'A', { type: 'go', act: 'boo' }) === null, false, 'no second BOO'); }
ok('the ghost out: a lone hero is scared (to the Hall), two heroes shoo it to the Boiler Room, Salt shoos it too; one BOO only');

// the Camera: once, after midnight, a player in your room; the ghost is exposed (no BOO that round), anyone else cleared in public
{ const s = room(4); haunt(s, 'C', 'hunt'); place(s, { A: 'kitchen', B: 'kitchen', C: 'kitchen', D: 'hall' }); s.wb.hold.A = ['camera']; s.wb.hold.C = ['salt'];
  assert(G.act(s, 'B', { type: 'go', act: 'photo', target: 'C' }), 'no camera'); assert(G.act(s, 'A', { type: 'go', act: 'photo', target: 'D' }), 'not in the room');
  act(s, 'A', { type: 'go', act: 'photo', target: 'B' }); stay(s, 'B'); act(s, 'C', { type: 'go', act: 'boo' }); stay(s, 'D'); run(s);
  assert.deepStrictEqual(s.wb.cleared, ['B']); assert.deepStrictEqual(s.wb.hold.A, []); assert(s.wb.revealed, 'C still booed'); }
{ const s = room(4); haunt(s, 'C', 'hunt'); place(s, { A: 'kitchen', B: 'kitchen', C: 'kitchen', D: 'hall' }); s.wb.hold.A = ['camera']; s.wb.hold.C = ['portrait'];
  act(s, 'A', { type: 'go', act: 'photo', target: 'C' }); stay(s, 'B'); act(s, 'C', { type: 'go', act: 'boo' }); stay(s, 'D'); run(s);
  assert(s.wb.revealed); assert.strictEqual(s.wb.scares, 0, 'exposed: no BOO'); assert.strictEqual(s.wb.pos.A, RI('kitchen')); assert.deepStrictEqual(s.wb.floor[RI('kitchen')].length + s.wb.hold.A.length + s.wb.hold.B.length, 1, 'the portrait was dropped and picked up');
  assert(G.view(s, 'D').show.beats.some(b => b.k === 'photo' && b.p.ghost)); }
{ const s = room(3); assert(G.act(s, 'A', { type: 'go', act: 'photo', target: 'B' })); }
ok('the Camera: once, after midnight, someone in your room; it exposes the ghost (no BOO) or clears a hero in public');

// the seance: two heroes who sat a round in the Attic put the cursed objects down; a hidden ghost doesn't count (the candles sputter)
{ const s = room(4); haunt(s, 'D', 'seance'); place(s, { A: 'boxroom', B: 'attic', C: 'tower', D: 'attic' }); s.wb.hold.A = ['portrait', 'teeth']; s.wb.hold.B = ['dummy']; s.wb.hold.D = ['musicbox'];
  go(s, 'A', 'attic'); stay(s, 'B'); stay(s, 'C'); stay(s, 'D'); run(s); assert.strictEqual(s.wb.placed.length, 0, 'A only just arrived'); run(s);
  stay(s, 'A'); stay(s, 'B'); stay(s, 'C'); stay(s, 'D'); run(s); assert.deepStrictEqual(s.wb.placed.sort(), ['dummy', 'musicbox', 'portrait', 'teeth'], 'the circle pulls in every cursed object in the Attic, even a hidden ghost’s'); assert.deepStrictEqual(s.wb.hold.D, []);
  run(s); assert.strictEqual(s.phase, 'over'); }
{ const s = room(4); haunt(s, 'D', 'seance'); place(s, { A: 'attic', B: 'hall', C: 'tower', D: 'attic' }); s.wb.hold.A = ['portrait'];
  stay(s, 'A'); stay(s, 'B'); stay(s, 'C'); stay(s, 'D'); run(s); assert.strictEqual(s.wb.placed.length, 0); assert(s.wb.show.beats.some(b => b.k === 'fizzle')); }
{ const s = room(4); haunt(s, 'D', 'seance'); place(s, { A: 'attic', B: 'attic', C: 'hall', D: 'kitchen' }); s.wb.hold.A = ['portrait', 'teeth']; s.wb.hold.B = ['dummy', 'musicbox'];
  stay(s, 'A'); stay(s, 'B'); stay(s, 'C'); stay(s, 'D'); run(s); assert.strictEqual(s.wb.placed.length, 4); run(s); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.wb.side, 'heroes'); assert.strictEqual(s.wb.why, 'seance');
  assert.deepStrictEqual(s.wb.winners.sort(), ['A', 'B', 'C']); }
// a hoarding ghost: the circle sits with nothing carried in, so it calls the nearest cursed object, wherever it is
{ const s = room(4); haunt(s, 'D', 'seance'); place(s, { A: 'attic', B: 'attic', C: 'hall', D: 'laundry' }); s.wb.hold.D = ['teeth']; s.wb.hold.C = ['dummy']; s.wb.placed = ['portrait'];
  stay(s, 'A'); stay(s, 'B'); stay(s, 'C'); stay(s, 'D'); run(s); assert.deepStrictEqual(s.wb.placed.slice().sort(), ['dummy', 'portrait'], 'the nearest carrier first (C in the Hall)');
  assert(s.wb.show.beats.some(b => b.k === 'place' && b.p.called)); run(s);
  stay(s, 'A'); stay(s, 'B'); stay(s, 'C'); stay(s, 'D'); run(s); assert.deepStrictEqual(s.wb.hold.D, [], 'the hidden ghost can\'t sit on one all night'); assert.strictEqual(s.wb.placed.length, 3); }
ok('the seance: cursed objects go down when two heroes sat a round in the Attic; a hidden ghost doesn\'t count (sputter); the need wins it; with nothing carried in, it calls one');

// the ends: seance dawn (ghost), hunt dawn (heroes), hunt scares (ghost); the winning moment plays before the end
{ const s = room(4); haunt(s, 'D', 'seance'); for (let i = 0; i < G.DAWN.seance[4]; i++) { assert.strictEqual(s.phase, 'play'); settle(s); } assert.strictEqual(s.wb.side, 'ghost'); assert.strictEqual(s.wb.why, 'dawn'); assert.deepStrictEqual(s.wb.winners, ['D']); }
{ const s = room(4); haunt(s, 'D', 'hunt'); for (let i = 0; i < G.DAWN.hunt[4]; i++) settle(s); assert.strictEqual(s.wb.side, 'heroes'); assert.strictEqual(s.wb.why, 'dawn'); }
{ const s = room(4); haunt(s, 'D', 'hunt'); place(s, { A: 'kitchen', B: 'kitchen', C: 'hall', D: 'kitchen' }); act(s, 'D', { type: 'go', act: 'boo' }); stay(s, 'A'); stay(s, 'B'); stay(s, 'C'); run(s);
  assert.strictEqual(s.wb.scares, 2); assert(s.wb.show.beats.some(b => b.k === 'won')); assert.strictEqual(s.phase, 'play', 'the BOO plays out first'); run(s); assert.strictEqual(s.wb.side, 'ghost'); assert.strictEqual(s.wb.why, 'scares'); }
{ const s = room(4); haunt(s, 'D', 'hunt'); place(s, { A: 'kitchen' }); s.wb.rooms[RI('landing')].thing = 'flicker'; s.wb.rooms[RI('landing')].lit = false; go(s, 'B', 'landing'); stay(s, 'A'); stay(s, 'C'); stay(s, 'D'); run(s); assert.strictEqual(s.wb.night, 2, 'a late flicker brings dawn closer'); }
ok('the ends: dawn wins the seance for the ghost and the long night for the heroes; enough scares win it for the ghost; the last moment plays first');

// clocks: a missing pick stays put; with no clock nothing is timed but the shows
{ const s = room(4); go(s, 'A', 'landing'); const d = s.wb.deadline; assert.strictEqual(d - s.wb.stageAt, 30000); assert(G.tick(s, d)); assert.strictEqual(s.wb.stage, 'show'); assert.strictEqual(s.wb.pos.B, HALL); assert(s.log.some(l => l.k === 'whoboo.log.timeup' && l.p.n === 3)); }
{ const s = room(4, { moveSec: 0 }); assert.strictEqual(s.wb.deadline, null); assert.deepStrictEqual(G.due(s), []); names(s).forEach(n => stay(s, n)); assert(s.wb.deadline); run(s); assert(s.wb.deadline, 'the show still has its end'); }
{ const s = room(4, { moveSec: 20 }); assert.strictEqual(s.wb.deadline - s.wb.stageAt, 20000); }
ok('clocks: at zero a missing pick stays put; Off times nothing but the shows');

// leavers, the host, reserved types, again
{ const s = room(4); G.kick(s, 'B'); assert(s.wb.picks.B, 'the bots play a leaver'); names(s).filter(n => n !== 'B').forEach(n => stay(s, n)); assert(s.wb.beat); }
{ const s = room(3); G.kick(s, 'B'); assert.strictEqual(s.phase, 'play'); G.kick(s, 'C'); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.wb.why, 'empty'); assert.strictEqual(G.kick(s, 'C'), 'Cannot remove'); }
{ const s = room(4); haunt(s, 'B', 'hunt'); G.kick(s, 'C'); for (let i = 0; i < G.DAWN.hunt[4]; i++) settle(s); assert.strictEqual(s.wb.side, 'heroes'); assert(s.wb.winners.indexOf('C') < 0); }
{ const s = room(4); assert(G.act(s, 'B', { type: 'endgame' })); act(s, 'A', { type: 'endgame' }); assert.strictEqual(s.phase, 'over'); assert.strictEqual(s.wb.why, 'host'); }
{ const s = room(4); for (const t of ['claim', 'release', 'start', 'again', 'back', 'more', 'bot', 'admin', 'react', 'hold', 'ping', 'ready', 'pick']) assert.strictEqual(G.act(s, 'A', { type: t }), 'Not a move');
  assert(G.again(s)); act(s, 'A', { type: 'endgame' }); assert.ifError(G.again(s)); assert.strictEqual(s.phase, 'lobby'); assert.strictEqual(s.wb, null); }
ok('leavers keep their seat (bots play it, they never win, one left ends it); the host ends it; reserved types are not moves; again');

// strings: every log key exists; every value is a string or a one/other pair
const TABLE = {}; new Function('I18N', fs.readFileSync(path.join(__dirname, '../games/whoboo/strings.js'), 'utf8'))({ add: (id, t) => { assert.strictEqual(id, 'whoboo'); Object.assign(TABLE, t); } });
Object.keys(TABLE).forEach(k => { const v = TABLE[k]; assert(typeof v === 'string' || (v && typeof v.one === 'string' && typeof v.other === 'string'), 'string ' + k); });
const hasKey = k => Object.prototype.hasOwnProperty.call(TABLE, k);
G.ROOMS.forEach(r => assert(hasKey('room.' + r), 'room.' + r)); G.OMENS.concat(G.ITEMS, G.EVENTS).forEach(t => { assert(hasKey('thing.' + t), 'thing.' + t); assert(hasKey('say.' + t), 'say.' + t); });
['seance', 'hunt'].forEach(sc => ['hero', 'ghost'].forEach(r => assert(hasKey('goal.' + r + '.' + sc))));
Object.keys(G.BEAT).forEach(k => assert(hasKey('cap.' + k) || ['found', 'event', 'won', 'move'].indexOf(k) >= 0, 'cap.' + k));
const logKeys = new Set();

// bot games: thousands at every count (timeouts, no clock, leavers) all end
function botGame(n, o, g) {
  const s = room(n, o); let t = Date.now(), steps = 0;
  const leaver = g % 7 === 3 ? names(s)[g % n] : null;
  while (s.phase === 'play' && steps < 4000) {
    steps++;
    if (leaver && steps === 15 && !s.players.find(p => p.name === leaver).gone) G.kick(s, leaver);
    const need = G.needed(s);
    const lazy = s.wb.deadline ? need.filter(x => (x.charCodeAt(0) + g + steps) % 13 === 0) : [];
    const n0 = need.find(x => lazy.indexOf(x) < 0);
    if (n0) { const m = G.botMove(s, n0); assert(m, 'bot has a move at ' + s.wb.stage); assert.ifError(G.act(s, n0, m, t)); continue; }
    const d = G.due(s)[0]; assert(d, 'a clock while nobody can move: ' + s.wb.stage); t = Math.max(t, d); assert(G.tick(s, t));
  }
  assert.strictEqual(s.phase, 'over', 'game ended (' + n + ' players, ' + steps + ' steps)');
  s.log.forEach(l => { assert(l.k && l.p && typeof l.k === 'string'); logKeys.add(l.k); });
  return s;
}
{ const NG = 1200, st = { rounds: 0, pre: 0, out: 0, games: 0 };
  for (let g = 0; g < NG; g++) {
    const n = 3 + (g % 6), s = botGame(n, { moveSec: [20, 30, 45, 0][g % 4] }, g), w = s.wb;
    assert(w.side === 'heroes' || w.side === 'ghost' || w.why === 'empty');
    if (w.side) { assert(w.ghost); assert(w.night <= G.DAWN[w.scenario][n] + 1); }
    st.rounds += w.round; st.pre += w.round - w.night; st.out += w.revealed ? 1 : 0; st.games++;
  }
  ok(NG + ' bot games (3–8 players, every clock, a leaver in one game of seven, lazy players timing out) all ended; ' + (st.rounds / st.games).toFixed(1) + ' rounds a game (' +
    (st.pre / st.games).toFixed(1) + ' before midnight), the ghost out in ' + Math.round(100 * st.out / st.games) + '%'); }
[...logKeys].forEach(k => { assert(k.indexOf('whoboo.log.') === 0, k); assert(hasKey(k.slice('whoboo.'.length)), 'strings.js has ' + k); });
const ENG = fs.readFileSync(path.join(__dirname, '../games/whoboo/engine.js'), 'utf8');
assert(!/log\(s, '[a-z.]+', '/.test(ENG), 'log params are objects');
ok('every log key (' + logKeys.size + ' seen) is in strings.js (' + Object.keys(TABLE).length + ' strings, plain or one/other); logs are { k, p }');

// fairness: each side's win rate by table size (bots on both sides), seeded so every run gives the same numbers
{ const NG = 2000, band = [0.40, 0.62], sBand = [0.33, 0.67], lines = [];
  const R0 = Math.random; let sd = 0x5eed;
  Math.random = () => { sd = (sd + 0x6d2b79f5) | 0; let x = Math.imul(sd ^ (sd >>> 15), 1 | sd); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  for (let n = 3; n <= 8; n++) {
    const r = { seance: [0, 0], hunt: [0, 0] };
    for (let g = 0; g < NG; g++) { const s = botGame(n, { moveSec: 30 }, g * 7 + 1); r[s.wb.scenario][0]++; if (s.wb.side === 'heroes') r[s.wb.scenario][1]++; }
    const all = (r.seance[1] + r.hunt[1]) / NG, se = r.seance[1] / r.seance[0], hu = r.hunt[1] / r.hunt[0];
    lines.push('   ' + n + ' players: heroes ' + Math.round(100 * all) + '% · ghost ' + Math.round(100 * (1 - all)) + '%   (the Séance: heroes ' + Math.round(100 * se) + '%, the Long Night: heroes ' + Math.round(100 * hu) + '%)');
    assert(all >= band[0] && all <= band[1], n + ' players: heroes win ' + all);
    assert(se >= sBand[0] && se <= sBand[1] && hu >= sBand[0] && hu <= sBand[1], n + ' players, per haunt: ' + se + ' / ' + hu);
  }
  Math.random = R0;
  ok('fairness (' + NG + ' seeded bot games per table size; heroes win ' + band.map(x => Math.round(100 * x) + '%').join('–') + ', each haunt ' + sBand.map(x => Math.round(100 * x) + '%').join('–') + ')');
  lines.forEach(l => console.log(l)); }
// game length: every player takes 15 s a round, the haunt card 12 s
{ const mins = [];
  for (let g = 0; g < 40; g++) { const s = room(6, { moveSec: 30 }); let t = Date.now(); const t0 = t;
    while (s.phase === 'play') { const need = G.needed(s); if (need.length) { t += s.wb.stage === 'haunt' ? 12000 : 15000; need.forEach(n => { const m = G.botMove(s, n); if (m) assert.ifError(G.act(s, n, m, t)); }); continue; } t = Math.max(t, G.due(s)[0]); G.tick(s, t); }
    mins.push((t - t0) / 60000); }
  mins.sort((a, b) => a - b);
  ok('a 6-player game with 15 s a round: median ' + mins[20].toFixed(1) + ' minutes (40 games, ' + mins[0].toFixed(1) + '–' + mins[39].toFixed(1) + ')'); }
console.log('ALL OK');
