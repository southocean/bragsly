/* Crowd Pleaser: the Roll & move MOULD (docs/games/crowd.md). Pure state machine on the room (state in s.cp, lobby options in
   s.cpOpts). Browser: window.CrowdPleaser = make(window.Engine, window.CrowdCast). Node / server: require(...)(E, cast?).
   2–8 players. Street buskers walk a ring of 20 spaces, claim pitches, tip each other, draw Word on the street, and land on
   rivals to drown them out (the bump). The engine knows no game: every rule is a key of the CAST (games/crowd/cast.js).
     pace   (if the cast has more than one die) the player picks Stroll or Dash BEFORE the roll (THE TWIST); clock: first die
     pick   (if the cast has more than one piece that can move) the player taps the piece to move
     run    the piece hops, the space resolves (a beat to watch: HOP_MS a space + LAND_MS)
     decide a choice the landing asks for: claim, draw a crowd, or swap spots (DECIDE_SEC; at zero: walk on / swap with no one)
     land   the landing card stays a moment, then the next seat
   The end: sundown (rounds), last call (money on: someone can't pay; the turn ('turn') or the round ('round') ends the day), or the finish line (a piece
   on the last space / all pieces home). No player-visible text: log lines are { k: 'crowd.log.<key>', p }; spaces and cards are keys. */
(function (root) {
  'use strict';

  function make(E, CAST) {
    const C = CAST;
    const DEFAULTS = { turnSec: 20, length: 'full' };
    const OPTS_OK = { turnSec: [15, 20, 30, 0], length: ['full', 'short'] };
    const MIN = (C.players || [2, 8])[0], MAX = (C.players || [2, 8])[1];
    const DECIDE_SEC = 10;
    const HOP_MS = 330, LAND_MS = 1500, CARD_MS = 900;
    const MONEY = !!(C.money && C.money.on);
    const BOARD = C.board, SP = C.spaces, MODES = C.dice.modes, EACH = (C.pieces && C.pieces.each) || 1, YARD = !!(C.pieces && C.pieces.yard);
    const PIT = C.pitch || { groupMul: 2, upMul: 2 };

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    function log(s, k, p) { s.log.push({ k: 'crowd.log.' + k, p: p || {} }); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 40) s.events.shift(); }
    const opts = s => { const o = Object.assign({}, DEFAULTS, s.cpOpts || {}); Object.keys(OPTS_OK).forEach(k => { if (OPTS_OK[k].indexOf(o[k]) < 0) o[k] = DEFAULTS[k]; }); return o; };
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const stat = (s, n, k, v) => { const st = s.cp.stats[n] || (s.cp.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const statMax = (s, n, k, v) => { const st = s.cp.stats[n] || (s.cp.stats[n] = {}); if (st[k] == null || v > st[k]) st[k] = v; };
    const cur = s => s.players[s.cp.turn];
    const clockOn = s => !!opts(s).turnSec;
    const roundsOf = s => { const r = C.end && C.end.rounds; return r ? (r[opts(s).length] || r.full)[s.players.length] || null : null; };

    /* ---------- the board (pure helpers) ---------- */
    const pathOf = slot => (BOARD.type === 'seat' ? C.path(slot) : null);
    const lastProg = slot => (BOARD.type === 'ring' ? Infinity : BOARD.type === 'line' ? BOARD.n - 1 : pathOf(slot).length - 1);
    function spaceAt(slot, prog) {
      if (prog < 0) return -1;
      if (BOARD.type === 'ring') return ((prog % BOARD.n) + BOARD.n) % BOARD.n;
      if (BOARD.type === 'line') return Math.min(prog, BOARD.n - 1);
      return pathOf(slot)[Math.min(prog, lastProg(slot))];
    }
    const slotOf = (s, i) => { const t = C.slots && C.slots[s.players.length]; return t ? t[i] : i; };
    const isSafe = sp => !!(sp.safe || sp.kind === 'safe' || sp.kind === 'entry');
    const idxOf = (s, name) => s.players.findIndex(p => p.name === name);
    const spOf = (s, name, piece) => spaceAt(slotOf(s, idxOf(s, name)), piece.p);
    const pieces = (s, n) => s.cp.pcs[n];
    // where a piece would go on roll r (a progress), or null: the legality of a move
    function target(s, name, piece, r) {
      const slot = slotOf(s, idxOf(s, name));
      if (piece.done) return null;
      if (piece.p < 0) return C.pieces.enterOn && C.pieces.enterOn.indexOf(r) >= 0 ? 0 : null;
      const t = piece.p + r, last = lastProg(slot);
      if (t <= last) return t;
      if (C.over === 'bounce') return Math.max(0, last - (t - last));
      if (C.over === 'clamp') return last;
      return null;                                             // 'stay' / 'exact': the piece can't take this roll
    }
    const movable = (s, name, r) => pieces(s, name).map((pc, i) => (target(s, name, pc, r) != null ? i : -1)).filter(i => i >= 0);
    const ownedBy = (g, who) => Object.keys(g.own).filter(k => g.own[k].by === who).map(Number);
    function ownsGroup(g, who, grp) { return SP.every((sp, i) => sp.kind !== 'pitch' || sp.group !== grp || (g.own[i] && g.own[i].by === who)); }
    function tipOf(g, i) {
      const o = g.own[i], sp = SP[i]; let t = sp.tip;
      if (ownsGroup(g, o.by, sp.group)) t *= PIT.groupMul;
      if (o.crowd) t *= PIT.upMul;
      return t;
    }
    function worthOf(g, who) {
      let v = g.coins[who] || 0;
      Object.keys(g.own).forEach(k => { if (g.own[k].by === who) v += SP[k].price * (g.own[k].crowd ? 2 : 1); });
      return v;
    }
    const progScore = (s, name) => { const slot = slotOf(s, idxOf(s, name)); return pieces(s, name).reduce((a, pc) => a + (pc.done ? lastProg(slot) + 1 : Math.max(0, pc.p)), 0); };

    /* ---------- money ---------- */
    // pay v from `who` to `to` (a name, a pot as { pot }, or null = the bank). Can't pay: pays all, the day ends at last call.
    function pay(s, who, to, v) {
      if (!MONEY || v <= 0) return 0;
      const g = s.cp, was = g.coins[who], got = Math.min(was, v);
      if (got < v) { g.bust = g.bust || who; log(s, 'broke', { name: who }); }
      g.coins[who] = was - got; sync(s, who);
      if (to && to.pot) g.pots[to.pot] = (g.pots[to.pot] || 0) + got;
      else if (to) { g.coins[to] += got; sync(s, to); }
      return got;
    }
    function gain(s, who, v) { if (!MONEY || v <= 0) return 0; s.cp.coins[who] += v; sync(s, who); return v; }
    function sync(s, n) { const p = byName(s, n), g = s.cp; if (p && MONEY) { p.chips = g.coins[n]; p.score = worthOf(g, n); } }

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < MIN) return 'Crowd Pleaser needs at least ' + MIN + ' players';
      if (ns.length > MAX) return 'Crowd Pleaser is for ' + MIN + '–' + MAX + ' players';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      const st0 = MONEY ? C.money.start : 0;
      s.players = ns.map(nm => ({ name: nm, chips: st0, score: st0, alive: true, place: null, hand: [] }));
      const coins = {}, pcs = {}, first = rnd(ns.length), late = MONEY && C.money.late || 0;
      ns.forEach((n, i) => { coins[n] = st0 + Math.floor(late * ((i - first + ns.length) % ns.length)); pcs[n] = []; for (let k = 0; k < EACH; k++) pcs[n].push({ p: YARD ? -1 : (C.board.stagger ? Math.round(((i - first + ns.length) % ns.length) * BOARD.n / ns.length) : 0), done: false }); });
      const pots = {}; Object.keys(C.pots || {}).forEach(k => { pots[k] = C.pots[k].start; });
      const decks = {}; Object.keys(C.decks || {}).forEach(k => { decks[k] = { draw: shuffle(C.decks[k].map(c => c.id)), disc: [] }; });
      s.cp = { turn: first, stage: 'pace', stageAt: 0, deadline: null, coins, pcs, own: {}, pots, decks, roll: null, mode: null, movable: null,
        dec: null, run: null, again: false, bust: null, finisher: null, taken: 0, turns: 0, done: false, stats: {}, last: null };
      log(s, 'start', { n: ns.length });
      ev(s, { type: 'start' });
      toTurn(s, Date.now(), true);
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.cp = null; return E.again(s); }

    function toTurn(s, now, first) {
      const g = s.cp, k = s.players.length;
      if (!first && !g.again) {
        g.taken++;
        const r = roundsOf(s);
        if (r && g.taken >= r * k) { finish(s, 'sundown'); return; }
        if (g.bust && C.end.bust === 'round' && g.taken % k === 0) { finish(s, 'last'); return; }   // last call: the round is played out, so every seat has had the same turns
        for (let j = 1; j <= k; j++) { const i = (g.turn + j) % k; if (!s.players[i].gone) { g.turn = i; break; } }
      }
      g.again = false;
      g.stage = 'pace'; g.stageAt = now; g.roll = null; g.mode = null; g.movable = null; g.dec = null; g.turns++;
      g.deadline = clockOn(s) ? now + opts(s).turnSec * 1000 : null;
      ev(s, { type: 'turn', who: cur(s).name, round: roundNo(s) });
      if (cur(s).gone) autoTurn(s, now);
    }
    const roundNo = s => Math.floor(s.cp.taken / s.players.length) + 1;
    // a seat that left: its turn plays itself with the clock's choices
    function autoTurn(s, now) {
      const g = s.cp;
      if (g.stage === 'pace') doPace(s, MODES[0].id, now);
      if (s.phase === 'play' && g.stage === 'pick') doMove(s, g.movable[0], now);
      if (s.phase === 'play' && g.stage === 'decide') resolveDecision(s, { type: 'walk' }, now);
    }

    function doPace(s, mode, now) {
      const g = s.cp, who = cur(s).name, m = MODES.find(x => x.id === mode) || MODES[0];
      const r = m.faces[rnd(m.faces.length)];
      g.roll = r; g.mode = m.id;
      stat(s, who, 'rolls'); if (m.id === 'dash') { stat(s, who, 'dashes'); }
      log(s, 'roll', { name: who, mode: m.id, n: r });
      ev(s, { type: 'roll', by: who, mode: m.id, n: r });
      const mv = movable(s, who, r);
      g.movable = mv;
      if (!mv.length) { g.run = { by: who, mode: m.id, n: r, stuck: true, fx: [] }; log(s, 'stuck', { name: who, n: r }); toLand(s, now, LAND_MS); return; }
      if (mv.length === 1 || !s.cp.pcs[who].length) { doMove(s, mv[0], now); return; }
      g.stage = 'pick'; g.stageAt = now; g.deadline = clockOn(s) ? now + DECIDE_SEC * 1000 : null;
    }
    function toLand(s, now, ms) { const g = s.cp; g.stage = 'land'; g.stageAt = now; g.deadline = now + ms; g.dec = null; }

    function doMove(s, pi, now) {
      const g = s.cp, who = cur(s).name, idx = s.cp.turn, slot = slotOf(s, idx), piece = pieces(s, who)[pi], r = g.roll;
      const t = target(s, who, piece, r), from = piece.p, fromSp = spaceAt(slot, from);
      const run = { by: who, pi, mode: g.mode, n: r, from: fromSp, to: null, steps: 0, bumped: [], fx: [], passed: 0 };
      g.run = run;
      if (from < 0) { piece.p = 0; run.steps = 0; run.entered = true; log(s, 'enter', { name: who }); }
      else { stepForward(s, who, slot, piece, t, run); }
      const toSp = spaceAt(slot, piece.p); run.to = toSp;
      if (BOARD.type !== 'ring' && piece.p >= lastProg(slot)) { piece.done = true; run.home = true; log(s, 'home', { name: who }); ev(s, { type: 'home', by: who }); }
      // drowned out: land on a rival on a non-safe space; they step back (or go to the yard) and get no landing effect
      if (C.bump && !isSafe(SP[toSp]) && !piece.done) {
        s.players.forEach((q, qi) => {
          if (q.name === who) return;
          pieces(s, q.name).forEach((pc, k) => {
            if (pc.done || pc.p < 0 || spaceAt(slotOf(s, qi), pc.p) !== toSp) return;
            const was = pc.p;
            pc.p = C.bump.mode === 'yard' ? -1 : (BOARD.type === 'ring' ? pc.p - C.bump.n : Math.max(0, pc.p - C.bump.n));
            run.bumped.push({ name: q.name, pi: k, from: toSp, to: spaceAt(slotOf(s, qi), pc.p) });
            stat(s, who, 'drowns'); stat(s, q.name, 'drowned');
            log(s, 'bump', { name: who, who: q.name, space: SP[toSp].name });
            ev(s, { type: 'bump', by: who, who: q.name, from: toSp, to: spaceAt(slotOf(s, qi), pc.p) });
            void was;
          });
        });
      }
      if (g.mode === 'dash') statMax(s, who, 'bestDash', run.steps);
      ev(s, { type: 'move', by: who, pi, from: fromSp, to: toSp, n: r, mode: g.mode, steps: run.steps });
      const dec = piece.done ? null : land(s, who, pi, 0, run);
      const hopMs = HOP_MS * Math.min(Math.abs(run.steps) || 1, 8) + LAND_MS;
      run.hopMs = hopMs;
      if (dec) {
        g.dec = dec; g.stage = 'decide'; g.stageAt = now; g.deadline = clockOn(s) ? now + hopMs + DECIDE_SEC * 1000 : null;
        ev(s, { type: 'decide', by: who, kind: dec.kind, space: dec.space == null ? null : dec.space });
      } else toLand(s, now, hopMs + (run.fx.some(f => f.t === 'card') ? CARD_MS : 0));
    }
    // forward hops one by one, paying passing paydays on the way (landing on one pays too, once)
    function stepForward(s, who, slot, piece, t, run) {
      const last = lastProg(slot);
      for (let k = piece.p + 1; k <= Math.min(t, last); k++) {
        const sp = SP[spaceAt(slot, k)];
        if (sp.kind === 'payday' && sp.pass) { const v = gain(s, who, sp.n); if (v) { run.passed += v; run.fx.push({ t: 'pay', v, space: spaceAt(slot, k) }); log(s, 'payday', { name: who, n: v }); } }
      }
      run.steps = t - piece.p; piece.p = t;
    }

    // what the space under a piece does. Returns a decision to wait for, or null. depth guards card and jump chains.
    function land(s, who, pi, depth, run) {
      const g = s.cp, slot = slotOf(s, idxOf(s, who)), piece = pieces(s, who)[pi], i = spaceAt(slot, piece.p), sp = SP[i];
      if (depth > 3 || piece.p < 0) return null;
      if (sp.kind === 'pitch') {
        const o = g.own[i];
        if (!o) { if (MONEY && g.coins[who] >= sp.price) return { kind: 'claim', space: i, price: sp.price }; run.fx.push({ t: 'cantClaim', space: i }); return null; }
        if (o.by !== who) {
          const t = tipOf(g, i), got = pay(s, who, o.by, t);
          run.fx.push({ t: 'tip', v: got, to: o.by, space: i, due: t });
          stat(s, who, 'tipsPaid', got); stat(s, o.by, 'tipsGot', got); statMax(s, o.by, 'bigTip', got);
          log(s, 'tip', { name: who, owner: o.by, n: got, space: sp.name });
          ev(s, { type: 'tip', by: who, to: o.by, n: got, space: i });
          return null;
        }
        if (!o.crowd && MONEY && g.coins[who] >= sp.price) return { kind: 'crowd', space: i, price: sp.price };
        return null;
      }
      if (sp.kind === 'payday') { if (!sp.pass) { const v = gain(s, who, sp.n); run.fx.push({ t: 'pay', v, space: i }); } return null; }
      if (sp.kind === 'pot') {
        const pot = g.pots[sp.pot] || 0, v = gain(s, who, pot); g.pots[sp.pot] = C.pots[sp.pot].reset || 0;
        run.fx.push({ t: 'pot', v, space: i }); if (v) { log(s, 'pot', { name: who, n: v }); statMax(s, who, 'jackpot', v); ev(s, { type: 'pot', by: who, n: v }); }
        return null;
      }
      if (sp.kind === 'fine') { const got = pay(s, who, sp.pot ? { pot: sp.pot } : null, sp.n); run.fx.push({ t: 'fine', v: got, space: i }); log(s, 'fine', { name: who, n: got }); return null; }
      if (sp.kind === 'bonus') { const v = gain(s, who, sp.n); run.fx.push({ t: 'bonus', v, space: i }); log(s, 'bonus', { name: who, n: v }); return null; }
      if (sp.kind === 'jump') {
        const to = sp.to, was = piece.p; piece.p = to; run.fx.push({ t: 'jump', from: i, to, up: to > was });
        log(s, 'jump', { name: who, up: to > was ? 1 : 0 }); ev(s, { type: 'jump', by: who, from: i, to });
        if (BOARD.type !== 'ring' && piece.p >= lastProg(slot)) { piece.done = true; run.home = true; return null; }
        return land(s, who, pi, depth + 1, run);
      }
      if (sp.kind === 'card') return drawCard(s, who, pi, sp.deck, depth, run);
      return null;
    }

    function drawCard(s, who, pi, deckName, depth, run) {
      const g = s.cp, dk = g.decks[deckName];
      if (!dk.draw.length) { dk.draw = shuffle(dk.disc.splice(0)); }
      const id = dk.draw.shift(); dk.disc.push(id);
      const card = C.decks[deckName].find(c => c.id === id), slot = slotOf(s, idxOf(s, who)), piece = pieces(s, who)[pi];
      run.fx.push({ t: 'card', id }); log(s, 'card', { name: who, card: id }); ev(s, { type: 'card', by: who, card: id });
      const rivals = live(s).filter(p => p.name !== who);
      switch (card.fx) {
        case 'gain': gain(s, who, card.n); return null;
        case 'rivalsPay': rivals.forEach(p => { pay(s, p.name, who, card.n); }); return null;
        case 'allPot': live(s).forEach(p => { pay(s, p.name, { pot: card.pot }, card.n); }); return null;
        case 'payPot': pay(s, who, { pot: card.pot }, card.n); return null;
        case 'again': g.again = true; return null;
        case 'perPitch': gain(s, who, card.n * ownedBy(g, who).length); return null;
        case 'poorerPay': rivals.filter(p => g.coins[p.name] < g.coins[who]).forEach(p => { pay(s, who, p.name, card.n); }); return null;
        case 'back': piece.p -= card.n; run.fx.push({ t: 'back', n: card.n }); return land(s, who, pi, depth + 1, run);
        case 'gotoKind': {
          let steps = 0, at = spaceAt(slot, piece.p);
          do { steps++; at = (at + 1) % BOARD.n; } while (SP[at].kind !== card.kind && steps < BOARD.n);
          const t = piece.p + steps; stepForward(s, who, slot, piece, t, run);
          run.fx.push({ t: 'goto', to: at }); return land(s, who, pi, depth + 1, run);
        }
        case 'freeAhead': {
          let at = spaceAt(slot, piece.p), found = -1;
          for (let k = 1; k < BOARD.n && found < 0; k++) { const j = (at + k) % BOARD.n; if (SP[j].kind === 'pitch' && !g.own[j]) found = j; }
          if (found < 0) gain(s, who, card.n); else { g.own[found] = { by: who, crowd: false }; sync(s, who); run.fx.push({ t: 'free', space: found }); log(s, 'free', { name: who, space: SP[found].name }); }
          return null;
        }
        case 'swap': return rivals.length ? { kind: 'swap', opts: rivals.map(p => p.name) } : null;
      }
      return null;
    }

    function resolveDecision(s, msg, now) {
      const g = s.cp, who = cur(s).name, d = g.dec, run = g.run;
      if (msg.type === 'claim' && d.kind === 'claim') {
        pay(s, who, null, d.price); g.own[d.space] = { by: who, crowd: false }; sync(s, who); stat(s, who, 'claims');
        run.fx.push({ t: 'claim', space: d.space }); log(s, 'claim', { name: who, space: SP[d.space].name, n: d.price }); ev(s, { type: 'claim', by: who, space: d.space });
        const grp = SP[d.space].group;
        if (ownsGroup(g, who, grp)) { run.fx.push({ t: 'full', group: grp }); log(s, 'full', { name: who, group: grp }); ev(s, { type: 'full', by: who, group: grp }); }
      } else if (msg.type === 'crowd' && d.kind === 'crowd') {
        pay(s, who, null, d.price); g.own[d.space].crowd = true; sync(s, who); stat(s, who, 'crowds');
        run.fx.push({ t: 'crowd', space: d.space }); log(s, 'crowd', { name: who, space: SP[d.space].name, n: d.price }); ev(s, { type: 'crowd', by: who, space: d.space });
      } else if (msg.type === 'swap' && d.kind === 'swap' && d.opts.indexOf(msg.who) >= 0) {
        const a = pieces(s, who)[0], b = pieces(s, msg.who)[0], t = a.p; a.p = b.p; b.p = t;
        run.fx.push({ t: 'swap', with: msg.who }); log(s, 'swap', { name: who, who: msg.who }); ev(s, { type: 'swap', by: who, who: msg.who });
      } else if (msg.type === 'walk') {
        log(s, 'walk', { name: who });
      } else return 'Not now';
      g.dec = null; toLand(s, now, LAND_MS); return null;
    }

    function finishTurn(s, now) {
      const g = s.cp;
      if (MONEY && C.end.bust === 'turn' && g.bust) { finish(s, 'last'); return; }
      if (C.end.finish === 'any') {
        const w = s.players.find(p => !p.gone && pieces(s, p.name).every(pc => pc.done));
        if (w) { g.finisher = w.name; finish(s, 'home'); return; }
      }
      toTurn(s, now, false);
    }

    function finish(s, why) {
      const g = s.cp, now = Date.now();
      g.stage = 'end'; g.deadline = null; g.stageAt = now; g.why = why; g.dec = null;
      const key = n => (C.winner === 'first' ? [(g.finisher === n ? 1e6 : 0) + progScore(s, n), 0] : [worthOf(g, n), g.coins[n]]);
      const better = (a, b) => a[0] - b[0] || a[1] - b[1];
      const ranked = s.players.slice().sort((a, b) => better(key(b.name), key(a.name)));
      s.players.forEach(p => { const k = key(p.name); p.score = k[0]; if (MONEY) p.chips = g.coins[p.name]; p.place = 1 + ranked.filter(q => better(key(q.name), k) > 0).length; });
      const top = ranked.filter(p => !p.gone), best = top.length ? key(top[0].name) : null;
      g.winners = best ? top.filter(p => better(key(p.name), best) === 0).map(p => p.name) : [];
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, why === 'sundown' ? 'sundown' : why === 'last' ? 'last' : why === 'home' ? 'win' : 'ended', { names: g.winners.slice() });
      ev(s, { type: 'gameover', why, winners: g.winners.slice() });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.cp, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, 'host'); return null; }
      if (['pace', 'move', 'claim', 'crowd', 'walk', 'swap'].indexOf(msg.type) < 0) return 'Not a move';
      if (cur(s).name !== name) return 'Not your turn';
      if (msg.type === 'pace') {
        if (g.stage !== 'pace') return 'One moment';
        if (!MODES.some(m => m.id === msg.mode)) return 'No such die';
        doPace(s, msg.mode, now); return null;
      }
      if (msg.type === 'move') {
        if (g.stage !== 'pick') return 'Nothing to move';
        if (g.movable.indexOf(+msg.piece) < 0) return 'That piece cannot move';
        doMove(s, +msg.piece, now); return null;
      }
      if (g.stage !== 'decide') return 'Nothing to decide';
      return resolveDecision(s, msg, now);
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.cp;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      const at = g.deadline;
      if (g.stage === 'pace') { log(s, 'timeup', { name: cur(s).name }); doPace(s, MODES[0].id, at); return true; }
      if (g.stage === 'pick') { log(s, 'timeup', { name: cur(s).name }); doMove(s, g.movable[0], at); return true; }
      if (g.stage === 'decide') { resolveDecision(s, { type: 'walk' }, at); return true; }
      if (g.stage === 'land') { finishTurn(s, at); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.cp && s.cp.deadline ? [s.cp.deadline] : []);
    function needed(s) {
      const g = s.cp; if (!g || s.phase !== 'play') return [];
      if (g.stage === 'pace' || g.stage === 'pick' || g.stage === 'decide') { const p = cur(s); return p && !p.gone ? [p.name] : []; }
      return [];
    }

    /* ---------- bots ---------- */
    const BOT = { noise: 0.15, reserve: 2, crowdReserve: 4, bump: 2, card: 0.3, prog: 0.2 };
    // what landing at progress t is worth to `name` (coins, or progress when money is off)
    function valueOf(s, name, piece, t) {
      const g = s.cp, idx = idxOf(s, name), slot = slotOf(s, idx), last = lastProg(slot);
      const from = piece.p, tt = Math.min(t, last), sp = SP[spaceAt(slot, tt)];
      let v = 0;
      if (from < 0) v += 3;
      else for (let k = from + 1; k <= tt; k++) { const q = SP[spaceAt(slot, k)]; if (q.kind === 'payday' && q.pass) v += q.n; }
      if (!MONEY) { v += (tt - Math.max(from, 0)) * BOT.prog; if (BOARD.type !== 'ring' && tt >= last) v += 10; }
      const i = spaceAt(slot, tt);
      if (sp.kind === 'pitch') {
        const o = g.own[i], c = g.coins[name];
        if (!o) { if (c - sp.price >= BOT.reserve) v += sp.tip * 2.5; }
        else if (o.by !== name) { const tp = tipOf(g, i); v -= tp * (c <= tp + 3 ? 2 : 1); }
        else if (!o.crowd && c - sp.price >= BOT.crowdReserve) v += sp.tip * 1.2;
      } else if (sp.kind === 'pot') v += g.pots[sp.pot] || 0;
      else if (sp.kind === 'fine') v -= sp.n;
      else if (sp.kind === 'bonus') v += sp.n;
      else if (sp.kind === 'card') v += BOT.card;
      else if (sp.kind === 'jump' && !MONEY) v += (sp.to - tt) * BOT.prog;
      if (C.bump && !isSafe(sp) && tt > 0) {
        s.players.forEach((q, qi) => { if (q.name !== name) pieces(s, q.name).forEach(pc => { if (!pc.done && pc.p >= 0 && spaceAt(slotOf(s, qi), pc.p) === i) v += C.bump.mode === 'yard' ? 4 : BOT.bump; }); });
      }
      return v;
    }
    function bestPiece(s, name, r) {
      let best = null, bv = -Infinity;
      movable(s, name, r).forEach(i => { const pc = pieces(s, name)[i], v = valueOf(s, name, pc, target(s, name, pc, r)) + Math.random() * 0.1; if (v > bv) { bv = v; best = i; } });
      return { i: best, v: bv };
    }
    function botPace(s, name, o) {
      if (MODES.length < 2) return MODES[0].id;
      if (o && o.randomPace) return MODES[rnd(MODES.length)].id;
      let best = MODES[0].id, bv = -Infinity;
      MODES.forEach(m => {
        let sum = 0;
        m.faces.forEach(r => { const b = bestPiece(s, name, r); sum += b.i == null ? 0 : b.v; });
        const v = sum / m.faces.length + (Math.random() * 2 - 1) * BOT.noise;
        if (v > bv) { bv = v; best = m.id; }
      });
      return best;
    }
    function botMove(s, name, o) {
      const g = s.cp; if (!g || s.phase !== 'play') return null;
      const p = byName(s, name); if (!p || p.gone || cur(s).name !== name) return null;
      if (g.stage === 'pace') return { type: 'pace', mode: botPace(s, name, o) };
      if (g.stage === 'pick') return { type: 'move', piece: bestPiece(s, name, g.roll).i };
      if (g.stage === 'decide') {
        const d = g.dec, c = g.coins[name];
        if (d.kind === 'claim') return c - d.price >= BOT.reserve ? { type: 'claim' } : { type: 'walk' };
        if (d.kind === 'crowd') return c - d.price >= BOT.crowdReserve ? { type: 'crowd' } : { type: 'walk' };
        if (d.kind === 'swap') { let best = null, bv = -Infinity; d.opts.forEach(n => { const v = pieces(s, n)[0].p + Math.random(); if (v > bv) { bv = v; best = n; } }); return { type: 'swap', who: best }; }
      }
      return null;
    }
    function kick(s, name) {
      const g = s.cp, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, 'left', { name });
      if (live(s).length < MIN) { finish(s, 'empty'); return null; }
      if (cur(s).name === name) {
        const now = Date.now();
        if (g.stage === 'decide') resolveDecision(s, { type: 'walk' }, now);
        else if (g.stage === 'pace' || g.stage === 'pick') autoTurn(s, now);
      }
      return null;
    }

    /* ---------- view: nothing in this game is private ---------- */
    function castView() {
      return { id: C.id, board: BOARD, money: MONEY ? { start: C.money.start } : null, modes: MODES.map(m => ({ id: m.id, faces: m.faces.slice() })), pieces: EACH,
        pitch: PIT, bump: C.bump || null, over: C.over || null, winner: C.winner,
        spaces: SP.map((sp, i) => ({ i, kind: sp.kind, name: sp.name, x: sp.x, y: sp.y, price: sp.price, tip: sp.tip, group: sp.group, n: sp.n, safe: isSafe(sp), deck: sp.deck, to: sp.to })) };
    }
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.cp || { coins: {}, pcs: {}, own: {}, pots: {}, stats: {} };
      const me = name ? byName(s, name) : null, st = g.stage || null, over = s.phase === 'over', o = opts(s);
      const total = { pace: clockOn(s) ? o.turnSec * 1000 : 0, pick: clockOn(s) ? DECIDE_SEC * 1000 : 0, decide: clockOn(s) ? DECIDE_SEC * 1000 : 0 }[st] || (g.deadline && g.stageAt ? g.deadline - g.stageAt : 0);
      const turnOf = s.cp && s.players[g.turn] ? s.players[g.turn].name : null;
      const rounds = s.cp ? roundsOf(s) : null;
      return {
        gameId: 'crowd', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, seat: i, slot: slotOf(s, i), gone: !!p.gone, alive: !p.gone, place: p.place, score: p.score, chips: p.chips,
          coins: MONEY && g.coins[p.name] != null ? g.coins[p.name] : null, worth: MONEY && s.cp ? worthOf(g, p.name) : null, turn: turnOf === p.name && !over,
          pieces: (g.pcs[p.name] || []).map(pc => ({ p: pc.p, at: spaceAt(slotOf(s, i), pc.p), done: pc.done })),
          pitches: ownedBy(g, p.name) })),
        cast: castView(), stage: st, turn: turnOf, round: s.cp ? Math.min(roundNo(s), rounds || 1e9) : 0, rounds,
        own: JSON.parse(JSON.stringify(g.own)), tips: Object.keys(g.own).reduce((a, k) => { a[k] = tipOf(g, +k); return a; }, {}),
        pots: Object.assign({}, g.pots), roll: g.roll == null ? null : g.roll, mode: g.mode || null, movable: g.movable ? g.movable.slice() : null,
        dec: g.dec ? JSON.parse(JSON.stringify(g.dec)) : null, run: g.run ? JSON.parse(JSON.stringify(g.run)) : null,
        done: over, why: g.why || null, lastCall: !!g.bust, winners: g.winners || [], finisher: g.finisher || null,
        stats: over ? JSON.parse(JSON.stringify(g.stats || {})) : {}, decideSec: DECIDE_SEC,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, MIN, MAX, CAST: C, MODES, HOP_MS, LAND_MS, DECIDE_SEC, BOT,
      spaceAt, target, movable, tipOf, worthOf, ownsGroup, roundsOf, valueOf,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = function (E, cast) { return make(E, cast || require('./cast.js')); };
  else root.CrowdPleaser = make(root.Engine, root.CrowdCast);
})(this);
