// Random-bot simulation: checks card conservation, the deadly-card invariant, and that games finish.
// Runs both the base game and the expansion.
const E = require('../games/brew/engine.js');
// messages are { k, p } (D13): render them in English to check what players read
global.I18N = require('../i18n.js'); require('../strings.js'); require('../games/brew/strings.js');
const R = x => I18N.msg(x).replace(/&#39;/g, "'").replace(/&amp;/g, '&');

function deadly(s) {
  return s.deck.filter(c => c.t === 'bomb' || c.t === 'mega').length + (s.prompt && s.prompt.bomb ? 1 : 0) +
    s.players.reduce((a, p) => a + (p.alive ? p.hand.filter(c => c.t === 'bomb').length : 0), 0);
}

let games = 0, maxSteps = 0, ghostUses = 0, held = 0;
// D13: every message (error, log line, notice, highlight) is a key that exists, with every placeholder filled
const d13 = { n: 0 };
function chk(x, where) {
  if (x == null) return;
  if (typeof x === 'string' || !x.k || !I18N.has(x.k)) throw 'D13 ' + where + ': not a known key ' + JSON.stringify(x);
  const txt = I18N.t(x.k, Object.assign({ card: '<b>X</b>' }, x.p));
  if (/\{=?\w+\}|undefined|ord\./.test(txt)) throw 'D13 ' + where + ': unfilled ' + x.k + ' → ' + txt;
  d13.n++;
}
const act0 = E.act;
E.act = function () { const r = act0.apply(this, arguments); if (r) chk(r, 'error'); return r; };
let prevRoom = null;
const NAMES8 = E.NAMES;
for (let g = 0; g < 6000; g++) {
  if (prevRoom && g < 600) { prevRoom.log.forEach(l => chk(l, 'log')); prevRoom.players.forEach(p => p.notices.forEach(n => chk(n.text, 'notice')));
    (prevRoom.moments || []).forEach(m => { chk(m.text, 'moment'); if (m.shot && m.shot.banner) chk(m.shot.banner, 'banner'); }); if (prevRoom.highlight) chk(prevRoom.highlight.text, 'highlight'); }
  const s = prevRoom = E.newRoom();
  E.setExpansion(s, g % 2 === 0);
  E.setPack(s, 'charms', g % 3 === 0);
  const n = 2 + (g % 7);
  NAMES8.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm));
  if (E.start(s)) throw 'start';
  const total = s.deck.length + s.players.reduce((a, p) => a + p.hand.length, 0);
  let now = 0, steps = 0;
  if (g % 7 === 0) E.kick(s, s.players[1].name);
  while (s.phase === 'play') {
    if (++steps > 20000) throw 'stuck';
    now += 100;
    if (!s.pending && !s.prompt && Math.random() < 0.2) { // a ghost haunts
      const gh = s.players.filter(p => !p.alive && p.ghost);
      if (gh.length) {
        const pw = E.GHOST_POWERS[Math.floor(Math.random() * 4)], liv = s.players.filter(p => p.alive);
        if (E.act(s, gh[0].name, { type: 'ghost', power: pw, target: liv[0].name }, now) === null) ghostUses++;
      }
    }
    if (s.players.some(p => p.alive && p.hand.some(c => c.t === 'bomb'))) held++;
    if (s.pending || s.prompt) {
      if (s.pending && Math.random() < 0.3) {
        const ps = s.players.filter(p => p.alive && p.hand.some(c => c.t === 'nope'));
        if (ps.length) E.act(s, ps[0].name, { type: 'nope' }, now);
      }
      if (s.prompt && Math.random() < 0.5) {
        const pr = s.prompt;
        if (pr.kind === 'defuse' || pr.kind === 'mega') E.act(s, pr.player, { type: 'defuse', pos: Math.floor(Math.random() * 5) - 1 }, now);
        else if (pr.kind === 'alter') {
          const v = E.view(s, pr.player, now);
          E.act(s, pr.player, { type: 'alter', order: v.alterCards.map(c => c.id).reverse() }, now);
        } else if (pr.kind === 'arrange') {
          const f = s.players.find(p => p.name === pr.from);
          E.act(s, f.name, { type: 'present', order: f.hand.map(c => c.id).reverse() }, now);
        } else if (pr.kind === 'pick') {
          const n = s.players.find(p => p.name === pr.from).hand.length, i = Math.floor(Math.random() * n);
          E.act(s, pr.to, { type: 'lift', i }, now); E.act(s, pr.to, { type: 'take', i }, now);
        } else if (pr.kind === 'garbage') {
          pr.waiting.slice().forEach(nm => { const q = s.players.find(p => p.name === nm); if (s.prompt === pr) E.act(s, nm, { type: 'junk', id: q.hand[q.hand.length - 1].id }, now); });
        } else { const f = s.players.find(p => p.name === pr.from); E.act(s, f.name, { type: 'give', id: f.hand[0].id }, now); }
      }
      now += 1000; E.tick(s, now);
    } else {
      const p = s.players[s.turn];
      const r = Math.random();
      const act = p.blind ? p.hand[Math.floor(Math.random() * p.hand.length)] : p.hand.find(c => E.ACTIONS.includes(c.t));
      const others = s.players.filter(o => o.alive && o !== p && o.hand.length);
      const anyOther = s.players.filter(o => o.alive && o !== p);
      if (r < 0.4 && act && (anyOther.length)) {
        E.act(s, p.name, { type: 'play', ids: [act.id], target: (others[0] || anyOther[0]).name }, now);
      } else if (r < 0.55 && others.length) {
        const by = {}; p.hand.forEach(c => (by[c.t] = by[c.t] || []).push(c));
        const wild = by[E.WILD] || [];
        const k = Object.keys(by).find(t => E.CATS.includes(t) && by[t].length + wild.length >= 2);
        if (k) {
          const pool = by[k].concat(wild);
          const cnt = 2 + (Math.random() < .3 && pool.length > 2);
          const err = E.act(s, p.name, { type: 'play', ids: pool.slice(0, cnt).map(c => c.id), target: others[0].name, named: 'defuse' }, now);
          if (err && !p.blind) throw 'combo rejected: ' + err;
        } else E.act(s, p.name, { type: 'draw' }, now);
      } else E.act(s, p.name, { type: 'draw' }, now);
    }
    const t2 = s.deck.length + s.discard.length + s.players.reduce((a, p) => a + p.hand.length, 0) + (s.prompt && s.prompt.bomb ? 1 : 0);
    if (t2 !== total) throw 'card count ' + t2 + ' vs ' + total;
    const al = s.players.filter(p => p.alive).length;
    if (s.phase === 'play' && deadly(s) < al - 1) throw 'deadly invariant ' + deadly(s) + ' alive ' + al;
    if (s.phase === 'play' && !s.players[s.turn].alive) throw 'dead turn';
    if (s.phase === 'play' && !s.deck.length && !s.prompt) throw 'deck ran dry'; // even with a Boom Potion held by the Lucky Charm
  }
  if (!s.winner) throw 'no winner';
  games++; maxSteps = Math.max(maxSteps, steps);
}
console.log('OK', games, 'games (Big Cauldron Pack ½, Charms & Curses ⅓, 2–8 players), max steps', maxSteps, '· frog powers used', ghostUses, '· steps with a held Boom Potion', held);

// Regression: the first card drawn must not be deadly more often than chance.
for (const exp of [false, true]) for (let n = 2; n <= 6; n++) {
  let boom = 0, size = 0; const N = 4000;
  for (let g = 0; g < N; g++) {
    const s = E.newRoom(); E.setExpansion(s, exp);
    E.NAMES.slice(0, n).forEach((nm, i) => E.claim(s, 'c' + i, nm));
    E.start(s); size = s.deck.length;
    E.act(s, s.players[s.turn].name, { type: 'draw' }, 0);
    if (s.events.some(e => e.type === 'bomb' || e.type === 'mega')) boom++;
  }
  const fair = (exp && n === 2 ? 2 : n - 1) / size, got = boom / N;
  if (Math.abs(got - fair) > 0.03) throw 'first-draw bias with ' + n + ' players: ' + got + ' vs ' + fair;
}
console.log('OK first draw is fair for 2–6 players, base and expansion');

// Targeted rules.
(function () {
  const mk = () => { const s = E.newRoom(); E.setExpansion(s, true); ['Emma', 'Lukas', 'Sofia'].forEach((n, i) => E.claim(s, 'c' + i, n)); E.start(s); return s; };
  // Big Cauldron: first draw → face-up prompt (no Cork used); second draw → out even with a Cork.
  let s = mk(); let p = s.players[s.turn];
  const mi = s.deck.findIndex(c => c.t === 'mega'); s.deck.unshift(s.deck.splice(mi, 1)[0]);
  const buckets = p.hand.filter(c => c.t === 'defuse').length;
  E.act(s, p.name, { type: 'draw' }, 0);
  if (s.prompt.kind !== 'mega' || p.hand.filter(c => c.t === 'defuse').length !== buckets) throw 'mega first draw';
  E.act(s, p.name, { type: 'defuse', pos: 0 }, 0);
  if (E.view(s, null, 0).megaPos !== 0) throw 'mega not public face-up';
  const q = s.players[s.turn]; q.hand.push({ id: 999, t: 'defuse' });
  E.act(s, q.name, { type: 'draw' }, 0);
  if (q.alive) throw 'face-up mega should be lethal';
  // Reverse flips direction.
  s = mk(); p = s.players[s.turn]; p.hand.push({ id: 990, t: 'reverse' });
  const before = E.view(s, null, 0).next;
  E.act(s, p.name, { type: 'play', ids: [990] }, 0); E.tick(s, 99999);
  if (s.dir !== -1 || s.players[s.turn].name === before) throw 'reverse';
  // Point the Wand hands 2 turns to the chosen player.
  s = mk(); p = s.players[s.turn]; p.hand.push({ id: 991, t: 'targeted' });
  const tgt = s.players.find(x => x !== p && x.name !== E.view(s, null, 0).next);
  E.act(s, p.name, { type: 'play', ids: [991], target: tgt.name }, 0); E.tick(s, 99999);
  if (s.players[s.turn] !== tgt || s.turnsLeft !== 2) throw 'targeted';
  // Dragon Pepper works as a wild in an ingredient pair; not with action cards.
  s = mk(); p = s.players[s.turn]; p.hand.push({ id: 992, t: 'toad' }, { id: 993, t: 'pepper' }, { id: 994, t: 'skip' }, { id: 995, t: 'pepper' });
  if (E.act(s, p.name, { type: 'play', ids: [994, 995], target: s.players.find(x => x !== p).name }, 0) === null) throw 'wild + action allowed';
  if (E.act(s, p.name, { type: 'play', ids: [992, 993], target: s.players.find(x => x !== p).name }, 0) !== null) throw 'wild pair rejected';
  console.log('OK Big Cauldron Pack rules: Big Cauldron, Backwards Spell, Point the Wand, Dragon Pepper');
})();

// Seating: start follows the lobby order; expansion is opt-in.
(function () {
  const s = E.newRoom();
  if (s.expansion) throw 'expansion should be off by default';
  ['Emma', 'Lukas', 'Sofia', 'Finn'].forEach((n, i) => E.claim(s, 'c' + i, n));
  E.seat(s, 'Finn', -1); E.seat(s, 'Finn', -1); // Emma, Finn, Lukas, Sofia
  if (E.seatOrder(s).join() !== 'Emma,Finn,Lukas,Sofia') throw 'seat move ' + E.seatOrder(s).join();
  E.claim(s, 'c9', 'Oskar');
  if (E.seatOrder(s).join() !== 'Emma,Finn,Lukas,Sofia,Oskar') throw 'newcomer sits last';
  E.release(s, 'c2');
  if (E.seatOrder(s).join() !== 'Emma,Finn,Lukas,Oskar') throw 'leaver removed ' + E.seatOrder(s).join();
  E.start(s);
  if (s.players.map(p => p.name).join() !== 'Emma,Finn,Lukas,Oskar') throw 'game uses seating';
  if (E.seat(s, 'Emma', 1) === null) throw 'no seat changes mid-game';
  console.log('OK seating order and opt-in expansion');
})();

// Instant cards: Sneak Out passes the turn at once; Not Today rewinds it; a second Not Today re-applies it.
(function () {
  const s = E.newRoom(); ['Emma', 'Lukas', 'Sofia'].forEach((n, i) => E.claim(s, 'c' + i, n)); E.start(s);
  s.turn = 0; const emma = s.players[0], lukas = s.players[1], sofia = s.players[2];
  emma.hand.push({ id: 901, t: 'skip' }); lukas.hand.push({ id: 902, t: 'nope' }); sofia.hand.push({ id: 903, t: 'nope' });
  const total = () => s.deck.length + s.discard.length + s.players.reduce((a, p) => a + p.hand.length, 0);
  const t0 = total();
  E.act(s, 'Emma', { type: 'play', ids: [901] }, 0);
  if (s.players[s.turn].name !== 'Lukas') throw 'skip should pass the turn at once';
  if (E.act(s, 'Lukas', { type: 'draw' }, 100) === null) throw 'next player must wait for the Not Today window';
  E.act(s, 'Lukas', { type: 'nope', id: 902 }, 1000);
  if (s.players[s.turn].name !== 'Emma' || lukas.hand !== s.players[1].hand && s.players[1].hand.some(c => c.id === 902)) throw 'Not Today should rewind to Emma and spend the card';
  if (s.players[1].hand.some(c => c.id === 902)) throw 'nope card not spent';
  E.act(s, 'Sofia', { type: 'nope', id: 903 }, 2000);
  if (s.players[s.turn].name !== 'Lukas') throw 'second Not Today re-applies the skip';
  if (total() !== t0) throw 'cards lost in rewind ' + total() + ' vs ' + t0;
  E.tick(s, 2000 + E.NOPE_MS + 1);
  if (s.pending) throw 'window should close';
  if (E.act(s, 'Lukas', { type: 'draw' }, 9000) !== null) throw 'Lukas can play once the window closes';
  console.log('OK instant cards: pass at once, Not Today rewinds, double Not Today re-applies');
})();

// Physical steal: the victim arranges, the thief lifts then takes exactly that card.
(function () {
  const s = E.newRoom(); ['Emma', 'Lukas'].forEach((n, i) => E.claim(s, 'c' + i, n)); E.start(s);
  s.turn = 0; const emma = s.players[0], lukas = s.players[1];
  emma.hand.push({ id: 911, t: 'toad' }, { id: 912, t: 'toad' });
  E.act(s, 'Emma', { type: 'play', ids: [911, 912], target: 'Lukas' }, 0);
  E.tick(s, E.NOPE_MS + 1);
  if (!s.prompt || s.prompt.kind !== 'arrange' || s.prompt.from !== 'Lukas') throw 'victim should arrange';
  const bucket = lukas.hand.find(c => c.t === 'defuse');
  const order = lukas.hand.filter(c => c !== bucket).map(c => c.id); order.splice(1, 0, bucket.id);
  if (E.act(s, 'Lukas', { type: 'present', order }, 10) !== null) throw 'present';
  if (s.prompt.kind !== 'pick') throw 'thief should pick';
  if (E.act(s, 'Emma', { type: 'take', i: 1 }, 20) === null) throw 'must lift before taking';
  E.act(s, 'Emma', { type: 'lift', i: 0 }, 20); E.act(s, 'Emma', { type: 'lift', i: 1 }, 30);
  if (E.view(s, null, 30).prompt.lifted !== 1) throw 'everyone sees the lifted card';
  E.act(s, 'Emma', { type: 'take', i: 1 }, 40);
  if (!emma.hand.includes(bucket) || lukas.hand.includes(bucket)) throw 'thief should get exactly the 2nd card (the bucket)';
  console.log('OK physical steal: arrange → lift → take the exact card');
})();

// Charms & Curses + frogs.
(function () {
  const mk = () => { const s = E.newRoom(); E.setPack(s, 'charms', true); ['Emma', 'Lukas', 'Sofia'].forEach((n, i) => E.claim(s, 'c' + i, n)); E.start(s); s.turn = 0; return s; };
  // Lucky Charm: a drawn Boom Potion stays in hand; losing the charm sets it off.
  let s = mk(); const emma = s.players[0], lukas = s.players[1];
  emma.hand = emma.hand.filter(c => c.t !== 'charm' && c.t !== 'defuse'); lukas.hand = lukas.hand.filter(c => c.t !== 'charm');
  emma.hand.push({ id: 801, t: 'charm' });
  const bi = s.deck.findIndex(c => c.t === 'bomb'); s.deck.unshift(s.deck.splice(bi, 1)[0]);
  E.act(s, 'Emma', { type: 'draw' }, 0);
  if (!emma.alive || !emma.hand.some(c => c.t === 'bomb')) throw 'charm should hold the Boom Potion';
  if (s.log.some(l => /Boom Potion/.test(R(l)) && /Emma/.test(R(l)))) throw 'holding a Boom Potion must stay secret';
  // Lukas steals the charm from Emma → Emma has no Cork → frog
  s.turn = 1; lukas.hand.push({ id: 802, t: 'toad' }, { id: 803, t: 'toad' });
  E.act(s, 'Lukas', { type: 'play', ids: [802, 803], target: 'Emma' }, 0); E.tick(s, 99999);
  const order = emma.hand.map(c => c.id), ci = emma.hand.findIndex(c => c.t === 'charm');
  E.act(s, 'Emma', { type: 'present', order }, 99999);
  E.act(s, 'Lukas', { type: 'lift', i: ci }, 99999); E.act(s, 'Lukas', { type: 'take', i: ci }, 99999);
  if (emma.alive) throw 'losing the charm while holding a Boom Potion should set it off';
  if (!lukas.hand.some(c => c.t === 'charm')) throw 'thief keeps the charm';
  // Frog: Emma is out → four powers, secret ones leave no trace of which.
  const v = E.view(s, 'Emma', 99999);
  if (!v.ghost || !v.ghost.peek || !v.ghost.bomb || !v.ghost.shuffle) throw 'ghost powers missing';
  const pub = s.events.length;
  if (E.act(s, 'Emma', { type: 'ghost', power: 'bomb' }, 99999) !== null) throw 'ghost bomb';
  if (s.deck[0].t !== 'bomb') throw 'frog should put a Boom Potion on top';
  const e = s.events[s.events.length - 1];
  if (e.type !== 'ghost' || e.power || /top|Boom/.test(R(s.log[s.log.length - 1]))) throw 'ghost power must stay anonymous';
  if (E.act(s, 'Emma', { type: 'ghost', power: 'peek' }, 99999) === null) throw 'one ghost power per turn';
  if (E.act(s, 'Emma', { type: 'ghost', power: 'bomb' }, 99999) === null) throw 'each power once';
  // Boil Over: every Boom Potion on top.
  s = mk(); const h2 = s.players[0]; h2.hand.push({ id: 810, t: 'catomic' });
  const nb = s.deck.filter(c => c.t === 'bomb').length;
  E.act(s, 'Emma', { type: 'play', ids: [810] }, 0);
  if (!s.deck.slice(0, nb).every(c => c.t === 'bomb')) throw 'catomic';
  // Snitch: everyone sees the marked card. Blindfold: the target's own view hides their hand.
  s = mk(); s.players[0].hand.push({ id: 811, t: 'mark' }, { id: 812, t: 'blind' });
  E.act(s, 'Emma', { type: 'play', ids: [811], target: 'Sofia' }, 0); E.tick(s, 99999);
  if (E.view(s, null, 99999).players[2].marked.length !== 1) throw 'mark should be public';
  E.act(s, 'Emma', { type: 'play', ids: [812], target: 'Lukas' }, 99999); E.tick(s, 999999);
  const nv = E.view(s, 'Lukas', 999999);
  if (nv.hand.some(c => c.id > 0)) throw 'blind ids must not leak';
  if (!nv.blind || nv.hand.some(c => c.t !== 'hidden')) throw 'blindfolded hand should be hidden';
  console.log('OK Charms & Curses: charm holds & backfires, Boil Over, Snitch, Blindfold; frog powers are secret and once each');
})();

// Away-bot: games played only by botMove always finish; a 1-card steal needs no lift; picker gets a fresh clock.
{
  const assert = require('assert');
  const E2 = require('../games/brew/engine.js');
  for (let g = 0; g < 400; g++) {
    const s = E2.newRoom(); const n = 2 + (g % 7);
    for (let i = 0; i < n; i++) E2.claim(s, 'c' + i, 'P' + i);
    E2.setPack(s, 'charms', g % 2 === 0); E2.setExpansion(s, g % 3 !== 0);
    E2.start(s);
    let t = 0;
    for (let step = 0; step < 5000 && s.phase === 'play'; step++) {
      t += 500;
      E2.tick(s, t);
      const need = E2.needed(s);
      if (!need.length) { t += 4000; continue; }
      const m = E2.botMove(s, need[0]);
      if (!m) { t += 31000; continue; }
      const err = E2.act(s, need[0], m, t);
      if (err && m.type !== 'draw') E2.act(s, need[0], { type: 'draw' }, t);
    }
    assert.strictEqual(s.phase, 'over', 'bot game ' + g + ' did not finish');
  }
  const s = E2.newRoom(); E2.claim(s, 'a', 'A'); E2.claim(s, 'b', 'B'); E2.start(s);
  assert.strictEqual(s.host, 'A');
  s.pending = null; s.prompt = null; s.turn = 0;
  const A = s.players[0], B = s.players[1];
  B.hand = [{ id: 501, t: 'skip' }];
  s.prompt = { kind: 'pick', from: 'B', to: 'A', lifted: null, deadline: 1e12 };
  assert.strictEqual(E2.act(s, 'A', { type: 'take', i: 0 }, 0), null);
  assert(A.hand.some(c => c.id === 501));
  B.hand = [{ id: 601, t: 'toad' }, { id: 602, t: 'toad' }];
  s.prompt = { kind: 'arrange', from: 'B', to: 'A', deadline: 100 };
  E2.act(s, 'B', { type: 'present', order: [602, 601] }, 90);
  assert.strictEqual(s.prompt.deadline, 90 + E2.PICK_MS);
  console.log('OK away-bot finishes games; host; one-card take; separate pick clock');
}

// 5 different cards → take any card from the discard pile; only the first frog gets the Frog Trap; a highlight is picked.
{
  const assert = require('assert');
  const E2 = require('../games/brew/engine.js');
  const s = E2.newRoom(); ['A', 'B', 'C'].forEach((n, i) => E2.claim(s, 'c' + i, n)); E2.start(s);
  s.turn = 0; s.pending = null; s.prompt = null;
  const A = s.players[0];
  A.hand = [{ id: 901, t: 'toad' }, { id: 902, t: 'mandrake' }, { id: 903, t: 'skip' }, { id: 904, t: 'batwing' }, { id: 905, t: 'shuffle' }, { id: 906, t: 'toad' }];
  s.discard = [{ id: 950, t: 'defuse' }, { id: 951, t: 'bomb' }];
  assert.match(R(E2.act(s, 'A', { type: 'play', ids: [901, 906, 902, 903, 904] }, 0)), /different/);
  assert.strictEqual(E2.act(s, 'A', { type: 'play', ids: [901, 902, 903, 904, 905] }, 0), null);
  assert.strictEqual(s.pending.kind, 'five');
  E2.tick(s, E2.NOPE_MS + 1);
  assert.strictEqual(s.prompt.kind, 'dig');
  const v = E2.view(s, 'A', E2.NOPE_MS + 2);
  assert.deepStrictEqual(Object.keys(v.digCards).sort(), ['defuse']); // own 5 cards and the Boom Potion can't be taken
  assert.match(R(E2.act(s, 'A', { type: 'dig', t: 'bomb' }, 0)), /isn/);
  assert.strictEqual(E2.act(s, 'A', { type: 'dig', t: 'defuse' }, 0), null);
  assert(A.hand.some(c => c.id === 950) && !s.prompt);
  // first ghost only
  const g = E2.newRoom(); ['A', 'B', 'C', 'D', 'E'].forEach((n, i) => E2.claim(g, 'c' + i, n)); E2.start(g);
  g.pending = null; g.prompt = null;
  E2.kick(g, 'E'); // leaving doesn't use up the first-frog power
  const P = g.players, boom = q => { q.hand = q.hand.filter(c => c.t !== 'defuse'); g.turn = g.players.indexOf(q); g.deck.unshift({ id: 990 + g.players.indexOf(q), t: 'bomb' }); E2.act(g, q.name, { type: 'draw' }, 0); };
  boom(P[0]); boom(P[1]);
  assert.strictEqual(g.firstGhost, P[0].name);
  assert.strictEqual(P[0].ghost.bomb, 1);
  assert.strictEqual(P[1].ghost.bomb, 0);
  assert.match(R(E2.act(g, P[1].name, { type: 'ghost', power: 'bomb' }, 0)), /first frog/);
  assert(E2.view(g, P[1].name, 0).ghost.bombBy === P[0].name);
  boom(P[2]);
  assert.strictEqual(g.phase, 'over');
  assert(g.highlight && g.highlight.text && g.highlight.table.length === 5, 'highlight picked');
  console.log('OK D13: ' + d13.n + ' engine messages checked (errors, log lines, notices, highlights): known keys, every placeholder filled');
console.log('OK 5 different → dig the discard; first frog only has the Frog Trap; highlight of the game');
}
