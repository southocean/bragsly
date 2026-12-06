// Sim templates for the hidden-roles kit (docs/kits/hidden-roles.md, 2c). A game's test/<id>-sim.js requires this and keeps only its rules.
//   const K = require('./kits/hidden-sim.js');
// G is the game's engine (make(E) result), E the shell engine (brew). Every template asserts and returns something the game can print.
const assert = require('assert');
const NAMES = ['A', 'B', 'C', 'D', 'F', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'];

// the view without the moving parts (timers, events), as a string, for privacy comparisons
const still = v => { const c = JSON.parse(JSON.stringify(v)); delete c.ms; delete c.stageAgo; delete c.beatAgo; delete c.events; return JSON.stringify(c); };

// a room of n players on the game (opts under `optsKey`), started
function room(G, E, o, n, opts) {
  const s = E.newRoom(); s.gameId = o.id; if (o.optsKey) s[o.optsKey] = Object.assign({}, opts || {});
  NAMES.slice(0, n).forEach((nm, i) => assert.ifError(E.claim(s, 'c' + i, nm)));
  assert.ifError(G.start(s));
  return s;
}

// min..max start; min-1 and max+1 are refused. o: { id, key, min, max }
function seats(G, E, o) {
  for (const n of [o.min - 1, o.max + 1]) {
    const s = E.newRoom(); s.gameId = o.id; NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm));
    if (Object.keys(s.claims).length === n) assert(G.start(s), 'refuses ' + n);
  }
  for (let n = o.min; n <= o.max; n++) { const s = room(G, E, o, n); assert.strictEqual(s.players.length, n); }
}

// for each viewer, swap two OTHER players' roles (and whatever follows the role) and compare still(view) before and after.
// o: { key, viewers: s => names, pair?: (s, viewer) => [a, b], swap: (s, g, a, b, viewer) => restore() }
function privacy(G, s, o) {
  const g = s[o.key], roleOf = n => g.roles[n], all = s.players.map(p => p.name);
  const viewers = o.viewers ? o.viewers(s) : all;
  let n = 0;
  viewers.forEach(v => {
    let pair = o.pair ? o.pair(s, v) : null;
    if (!pair) { const others = all.filter(x => x !== v), a = others[0], b = others.find(x => roleOf(x) !== roleOf(a)); pair = a && b ? [a, b] : null; }
    if (!pair || !pair[0] || !pair[1]) return;
    const before = still(G.view(s, v)), restore = o.swap(s, g, pair[0], pair[1], v);
    const after = still(G.view(s, v)); restore();
    assert.strictEqual(after, before, v + ' learns nothing at ' + g.stage); n++;
  });
  return n;
}

// another player's secret choice or vote never changes this viewer's view. mutate(s) -> restore()
function blind(G, s, viewer, mutate) {
  const before = still(G.view(s, viewer)), restore = mutate(s);
  const after = still(G.view(s, viewer)); if (restore) restore();
  assert.strictEqual(after, before, viewer + ' can see another player\'s choice');
}

// view(s, null): no role, no mates, no private field. o: { blank: { field: value } } the private fields a spectator must see blank
function spectator(G, s, o) {
  const sp = G.view(s, null);
  assert(sp.players.every(p => p.role == null || s.phase === 'over'), 'spectator sees a role');
  Object.keys(o.blank).forEach(k => assert.deepStrictEqual(sp[k], o.blank[k], 'spectator field ' + k));
  return sp;
}

// mulberry32 over Math.random for fn, then restored
function seeded(seed, fn) {
  const R0 = Math.random; let sd = seed;
  Math.random = () => { sd = (sd + 0x6d2b79f5) | 0; let x = Math.imul(sd ^ (sd >>> 15), 1 | sd); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  try { return fn(); } finally { Math.random = R0; }
}

// needed -> botMove -> act, else due -> tick; asserts it ends.
// o: { key, leaver?: name (kicked at step 25), lazy?: (name, step) => bool (skipped while a clock runs), maxSteps = 3000 }
function botLoop(G, E, s, o) {
  o = o || {}; let t = Date.now(), steps = 0; const max = o.maxSteps || 3000;
  while (s.phase === 'play' && steps < max) {
    steps++;
    if (o.leaver && steps === 25 && !s.players.find(p => p.name === o.leaver).gone) G.kick(s, o.leaver);
    const need = G.needed(s), g = s[o.key];
    const lazy = o.lazy && g.deadline ? need.filter(x => o.lazy(x, steps)) : [];
    const n0 = need.find(x => lazy.indexOf(x) < 0);
    if (n0) { const m = G.botMove(s, n0); assert(m, 'bot has a move at ' + g.stage); assert.ifError(G.act(s, n0, m, t)); continue; }
    const d = G.due(s)[0]; assert(d, 'a clock while nobody can move: ' + g.stage); t = Math.max(t, d); assert(G.tick(s, t));
  }
  assert.strictEqual(s.phase, 'over', 'game ended (' + s.players.length + ' players, ' + steps + ' steps)');
  return s;
}

// the win rate of each side at every size, seeded (one stream, size by size, variant by variant). Asserts the band for each.
// o: { sizes, sideOf: s => side, side: 'crew', band: [lo, hi], seed, label, variants: [{ key, games, play: (n, g) => state }] }
// -> rows [{ n, rates: { key: rate } }]. The caller prints the table (the game doc keeps it as printed).
function fairness(G, o) {
  const rows = [];
  seeded(o.seed == null ? 0x5eed : o.seed, () => {
    for (const n of o.sizes) {
      const row = { n, rates: {} };
      for (const v of o.variants) {
        let won = 0; for (let g = 0; g < v.games; g++) if (o.sideOf(v.play(n, g)) === o.side) won++;
        const rate = won / v.games; row.rates[v.key] = rate;
        assert(rate >= o.band[0] && rate <= o.band[1], (o.label || 'fairness') + ' ' + n + ' players' + (v.key === 'main' ? '' : ', ' + v.key) + ': ' + rate);
      }
      rows.push(row);
    }
  });
  return rows;
}

// a game where every choice takes its full think time: median and range in minutes. o: { n, think: stage => ms, games = 40, make: n => state, key }
function length(G, o) {
  const mins = [];
  for (let g = 0; g < (o.games || 40); g++) {
    const s = o.make(o.n); let t = Date.now(); const t0 = t;
    while (s.phase === 'play') {
      const need = G.needed(s);
      if (need.length) { t += o.think(s[o.key].stage); need.forEach(n => { const m = G.botMove(s, n); if (m) assert.ifError(G.act(s, n, m, t)); }); continue; }
      t = Math.max(t, G.due(s)[0]); G.tick(s, t);
    }
    mins.push((t - t0) / 60000);
  }
  mins.sort((a, b) => a - b);
  return { median: mins[Math.floor(mins.length / 2)], lo: mins[0], hi: mins[mins.length - 1] };
}

// strings: every value in TABLE is a string or { one, other }; every log key the games wrote exists; logs are { k, p }
// TABLE: the loaded strings table (keys without the game prefix); logKeys: Set of full keys ('mutiny.log.sails')
function strings(G, TABLE, id, logKeys) {
  Object.keys(TABLE).forEach(k => { const v = TABLE[k]; assert(typeof v === 'string' || (v && typeof v.one === 'string' && typeof v.other === 'string'), 'string ' + k); });
  const has = k => Object.prototype.hasOwnProperty.call(TABLE, k);
  [...logKeys].forEach(k => { assert(k.indexOf(id + '.log.') === 0, k); assert(has(k.slice(id.length + 1)), 'strings.js has ' + k); });
}

// the logs a finished game wrote must be { k: string, p: object }
function logsOk(s, keys) { s.log.forEach(l => { assert(l.k && l.p && typeof l.k === 'string'); if (keys) keys.add(l.k); }); }

module.exports = { NAMES, still, room, seats, privacy, blind, spectator, seeded, botLoop, fairness, length, strings, logsOk };
