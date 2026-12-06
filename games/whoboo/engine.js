/* Who Goes Boo?: explore a creaky house together until midnight, when one of you is secretly possessed (our lite take on
   the explore-then-a-traitor genre). Pure state machine on the room (s.wb). Browser: window.WhoBoo = make(window.Engine).
   Node / server: require(...)(E). 3–8 players. Design: docs/games/whoboo.md.
     The house is a doll's-house cut-away: four floors of three rooms (12), the Hall lit at the start, the other 11 dark.
     Every round everyone picks a room at once (one step; two with the Skeleton Key) and taps Go. A dark room you walk into
     lights up and gives the first one in (by tap order) what is inside: an ITEM (Key, Salt, Camera), an OMEN (a cursed
     object: it moves the clock an hour) or an EVENT (bats, the dumbwaiter, the lights flicker, sleepwalking, biscuits).
     The clock starts at 8; at midnight (four hours: omens, the flickering lights, or two quiet rounds) THE HAUNT begins:
     one player is secretly possessed (one ticket each, plus one per omen held). Nobody knows who. The possessed one plays
     along until they shout BOO (instead of moving): every hero in their room is scared (runs to the Hall) and the ghost is
     out: it drops what it carried, moves two rooms through walls, scares a lone hero it ends a round with, and is SHOOED
     to the Boiler Room by two or more. Salt saves one scare (and shoos the ghost).
     The midnight omen picks the haunt:
       seance  heroes: put {need} cursed objects in the Attic before dawn; they go down when two heroes have sat in the
               Attic for a round (a hidden ghost stands in the circle but doesn't count: the candles sputter).
               ghost: keep the circle broken until dawn.
       hunt    heroes: last until dawn. ghost: scare {n} heroes first.
     The Camera (once, after midnight, instead of moving): photograph a player in your room. The ghost is exposed (out,
     drops everything, no BOO this round); anyone else is cleared, in public.
   No player-visible text here: log lines are { k, p } (keys in games/whoboo/strings.js). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { moveSec: 30 };
    const OPTS_OK = { moveSec: [20, 30, 45, 0] };            // 0 = no clock (shows still move on by themselves)
    const MIN = 3, MAX = 8;
    // the house, top floor first: [attic floor] [upstairs] [ground] [cellar], three rooms a floor, left to right
    const ROOMS = ['attic', 'boxroom', 'tower', 'nursery', 'landing', 'bathroom', 'library', 'hall', 'kitchen', 'wine', 'boiler', 'laundry'];
    const HALL = 7, ATTIC = 0, BOILER = 10, COLS = 3;
    const OMENS = ['portrait', 'musicbox', 'dummy', 'teeth'];
    const ITEMS = ['key', 'salt', 'salt', 'camera'];
    const EVENTS = ['bats', 'lift', 'flicker', 'sleep', 'biscuits'];   // three of the five are in each house
    const SCENARIO = { portrait: 'seance', musicbox: 'seance', dummy: 'hunt', teeth: 'hunt' };
    const START_HOUR = 8, MIDNIGHT = 12;
    // tuned with test/whoboo-sim.js (bot games) to keep each side near half: rounds from midnight to dawn, cursed objects the
    // seance needs, scares the hunting ghost needs
    const DAWN = { seance: { 3: 5, 4: 5, 5: 5, 6: 5, 7: 5, 8: 5 }, hunt: { 3: 8, 4: 8, 5: 6, 6: 6, 7: 9, 8: 9 } };
    const dawnOf = (sc, n) => (DAWN[sc || 'seance'] || DAWN.seance)[n] || 6;
    const NEED = { 3: 3, 4: 4, 5: 4, 6: 4, 7: 4, 8: 4 };
    const SCARES = { 3: 2, 4: 2, 5: 2, 6: 2, 7: 3, 8: 3 };
    const HAUNT_SEC = 25;           // reading the haunt card (only with a clock)
    const DONE_MS = 900;            // the last ✓ shows before the round plays out (NAM-NGU §5b)
    const BEAT = { photo: 2400, boo: 2800, move: 1100, found: 1700, event: 1900, pickup: 900, place: 1500, scare: 1800, salt: 1700, shoo: 1900, fizzle: 2000, chime: 1500, midnight: 2600, dawn: 2200, won: 1800 };
    const TAIL = 500;
    const CIRCLE = 2;               // heroes who must sit a round in the Attic for the cursed objects to go down

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    const names = s => s.players.map(p => p.name);
    function log(s, k, p) { s.log.push({ k: 'whoboo.log.' + k, p: p || {} }); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.wbOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const clockOn = s => !!opts(s).moveSec;
    const kindOf = t => (OMENS.indexOf(t) >= 0 ? 'omen' : EVENTS.indexOf(t) >= 0 ? 'event' : 'item');
    const isOmen = t => OMENS.indexOf(t) >= 0;
    const rc = i => [Math.floor(i / COLS), i % COLS];
    const nbrs = i => { const [r, c] = rc(i), out = []; if (r > 0) out.push(i - COLS); if (r < 3) out.push(i + COLS); if (c > 0) out.push(i - 1); if (c < COLS - 1) out.push(i + 1); return out; };
    const dist = (a, b) => { const [r1, c1] = rc(a), [r2, c2] = rc(b); return Math.abs(r1 - r2) + Math.abs(c1 - c2); };
    const haunted = s => !!s.wb.ghost;
    const out = s => !!(s.wb.ghost && s.wb.revealed);
    const isGhost = (s, n) => s.wb.ghost === n;
    const heroes = s => names(s).filter(n => !isGhost(s, n));
    const at = (s, room) => names(s).filter(n => s.wb.pos[n] === room);

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < MIN) return 'Who Goes Boo? needs at least 3 players';
      if (ns.length > MAX) return 'Who Goes Boo? is for 3–8 players';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = ns.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      const deck = shuffle(OMENS.concat(ITEMS, shuffle(EVENTS.slice()).slice(0, 3)));
      const rooms = ROOMS.map((id, i) => ({ id, lit: i === HALL, thing: i === HALL ? null : null, by: null }));
      let k = 0; rooms.forEach((r, i) => { if (i !== HALL) r.thing = deck[k++]; });
      const pos = {}, hold = {}; ns.forEach(n => { pos[n] = HALL; hold[n] = []; });
      s.wb = { stage: 'move', round: 0, hour: START_HOUR, night: 0, rooms, pos, hold, floor: ROOMS.map(() => []), placed: [], scares: 0,
        picks: {}, order: [], ghost: null, revealed: false, revealedAt: null, scenario: null, midnightBy: null, cleared: [], seen: [], quiet: 0,
        show: null, beat: null, deadline: null, stageAt: 0, side: null, winners: [], why: null, pending: null, lastOmen: null, stats: {}, story: [] };
      log(s, 'start', { n: ns.length });
      ev(s, { type: 'start' });
      toMove(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.wb = null; return E.again(s); }

    // the night's story (the end screen's timeline): every entry carries its round
    const tell = (s, e) => { s.wb.story.push(Object.assign({ round: s.wb.round }, e)); };
    const stat = (s, n, k, v) => { const st = s.wb.stats[n] || (s.wb.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    function toMove(s, now) {
      const g = s.wb;
      g.stage = 'move'; g.round++; g.picks = {}; g.order = []; g.beat = null; g.show = null; g.stageAt = now;
      g.deadline = clockOn(s) ? now + opts(s).moveSec * 1000 : null;
      ev(s, { type: 'round', round: g.round, night: g.night, haunted: haunted(s) });
      s.players.forEach(p => { if (p.gone) lock(s, p.name, botPick(s, p.name)); });
      if (allLocked(s)) beat(s, now);
    }
    function beat(s, now) { const g = s.wb; g.beat = { at: now, until: now + DONE_MS }; g.deadline = g.beat.until; }
    const allLocked = s => s.players.every(p => s.wb.picks[p.name]);
    function lock(s, n, pk) { const g = s.wb; g.picks[n] = pk; g.order.push(n); }

    // where n can go this round: one step (two with the Key), never through a dark room; the ghost, once out, two through anything
    function reach(s, n) {
      const g = s.wb, from = g.pos[n], ghostOut = out(s) && isGhost(s, n), steps = ghostOut ? 2 : (g.hold[n] || []).indexOf('key') >= 0 ? 2 : 1;
      const seen = new Set([from]); let front = [from];
      for (let k = 0; k < steps; k++) {
        const nx = [];
        front.forEach(i => { if (i !== from && !ghostOut && !g.rooms[i].lit) return; nbrs(i).forEach(j => { if (!seen.has(j)) { seen.add(j); nx.push(j); } }); });
        front = nx;
      }
      seen.delete(from);
      return [...seen].sort((a, b) => a - b);
    }

    function snap(s) {
      const g = s.wb;
      return { pos: Object.assign({}, g.pos), lit: g.rooms.map(r => r.lit), hold: JSON.parse(JSON.stringify(g.hold)), floor: g.floor.map(f => f.slice()),
        placed: g.placed.slice(), scares: g.scares, ghost: out(s) ? g.ghost : null, hour: g.hour, night: g.night, cleared: g.cleared.slice() };
    }
    function drop(s, n) { const g = s.wb, h = g.hold[n] || []; g.floor[g.pos[n]].push(...h); g.hold[n] = []; return h; }
    function scare(s, n, by) { const g = s.wb; const lost = []; g.pos[n] = HALL; g.scares++; stat(s, n, 'scared'); if (by) stat(s, by, 'scares'); return lost; }
    function spend(s, n, t) { const h = s.wb.hold[n], i = h.indexOf(t); if (i >= 0) { h.splice(i, 1); return true; } return false; }
    function reveal(s, now) { const g = s.wb; g.revealed = true; g.revealedAt = g.round; drop(s, g.ghost); }

    // the round plays out: photos, BOO, the moves, rooms lighting up, pickups, the seance, the ghost's encounters, the clock
    function resolve(s, now) {
      const g = s.wb, beats = [], n = s.players.length, order = g.order.slice();
      const B = (k, p) => beats.push({ k, p: p || {}, ms: BEAT[k] || 1200, snap: snap(s) });
      const pk = nm => g.picks[nm] || { act: 'stay' };
      let voided = null; const fled = new Set(), start0 = Object.assign({}, g.pos);
      // 1. photos (in tap order), before anyone moves
      order.forEach(nm => {
        const p = pk(nm); if (p.act !== 'photo' || !haunted(s)) return;
        if ((g.hold[nm] || []).indexOf('camera') < 0 || g.pos[p.target] !== g.pos[nm] || p.target === nm) return;
        spend(s, nm, 'camera'); stat(s, nm, 'photos');
        const hit = isGhost(s, p.target) && !g.revealed;
        if (hit) { reveal(s, now); voided = p.target; stat(s, nm, 'exposed'); log(s, 'exposed', { name: nm, ghost: p.target }); tell(s, { k: 'exposed', name: nm, ghost: p.target, night: g.night }); }
        else { if (g.cleared.indexOf(p.target) < 0 && !isGhost(s, p.target)) g.cleared.push(p.target); log(s, 'photo', { name: nm, target: p.target }); tell(s, { k: 'clear', name: nm, target: p.target }); }
        B('photo', { by: nm, target: p.target, ghost: hit, clear: !isGhost(s, p.target) });
        ev(s, { type: 'photo', by: nm, target: p.target, ghost: hit });
      });
      // 2. BOO
      const gh = g.ghost;
      if (gh && !g.revealed && pk(gh).act === 'boo') {
        reveal(s, now); voided = gh;
        const room = g.pos[gh], scared = [], salted = [];
        at(s, room).filter(x => x !== gh).forEach(x => { if (spend(s, x, 'salt')) salted.push(x); else { scare(s, x, gh); scared.push(x); fled.add(x); } });
        stat(s, gh, 'booed', scared.length);
        log(s, 'boo', { name: gh, n: scared.length });
        tell(s, { k: 'boo', name: gh, scared: scared.slice(), night: g.night, room: ROOMS[room] });
        B('boo', { by: gh, scared, salted, room: ROOMS[room] });
        ev(s, { type: 'boo', by: gh, scared, salted });
      }
      // 3. the moves (everyone at once; the scared already fled, a voided ghost stays put)
      const moves = [], entered = {};
      order.concat(names(s).filter(x => order.indexOf(x) < 0)).forEach(nm => {
        const p = pk(nm); if (p.act !== 'move' || fled.has(nm) || voided === nm) return;
        const from = g.pos[nm]; if (from === p.to) return;
        g.pos[nm] = p.to; moves.push({ name: nm, from, to: p.to });
        if (!g.rooms[p.to].lit && !(out(s) && isGhost(s, nm))) (entered[p.to] = entered[p.to] || []).push(nm);
      });
      if (moves.length) B('move', { moves });
      // 4. dark rooms light up; the first one in gets what is inside
      let opened = 0, midnightBy = null;
      Object.keys(entered).map(Number).sort((a, b) => order.indexOf(entered[a][0]) - order.indexOf(entered[b][0])).forEach(i => {
        const r = g.rooms[i], who = entered[i][0], t = r.thing; r.lit = true; r.by = who; opened++; stat(s, who, 'opened');
        const kind = kindOf(t), pre = !haunted(s);
        if (kind === 'omen') { g.hold[who].push(t); g.lastOmen = t; stat(s, who, 'omens'); tell(s, { k: 'omen', name: who, thing: t, room: ROOMS[i] }); if (pre) { g.hour++; if (g.hour >= MIDNIGHT && !midnightBy) midnightBy = t; } }
        else if (kind === 'item') g.hold[who].push(t);
        let extra = {};
        if (kind === 'event') {
          if (t === 'bats') g.pos[who] = HALL;
          else if (t === 'lift') { const lit = g.rooms.map((x, j) => j).filter(j => g.rooms[j].lit && j !== i); g.pos[who] = lit[rnd(lit.length)]; extra.to = ROOMS[g.pos[who]]; }
          else if (t === 'flicker') { if (pre) { g.hour++; if (g.hour >= MIDNIGHT && !midnightBy) midnightBy = g.lastOmen || OMENS[rnd(OMENS.length)]; } else g.night++; }
          else if (t === 'sleep') { const o = names(s).filter(x => x !== who && !(out(s) && isGhost(s, x))); if (o.length) { const x = o[rnd(o.length)], a = g.pos[x]; g.pos[x] = g.pos[who]; g.pos[who] = a; extra.with = x; } }
        }
        log(s, 'found.' + kind, { name: who, thing: t, room: ROOMS[i] });
        B(kind === 'event' ? 'event' : 'found', Object.assign({ name: who, room: ROOMS[i], thing: t, kind, clock: kind === 'omen' && pre || t === 'flicker' }, extra));
        ev(s, { type: 'found', name: who, room: ROOMS[i], thing: t, kind });
      });
      // 5. things on the floor go to whoever is there (first in by tap order); the ghost, once out, carries nothing
      g.floor.forEach((f, i) => {
        if (!f.length) return;
        const here = at(s, i).filter(x => !(out(s) && isGhost(s, x))).sort((a, b) => order.indexOf(a) - order.indexOf(b));
        if (!here.length) return;
        const who = here[0], got = f.splice(0); g.hold[who].push(...got);
        B('pickup', { name: who, things: got, room: ROOMS[i] });
      });
      // 6. the seance: cursed objects carried into the Attic go into the circle (anyone's, even a hidden ghost's)
      // the circle needs CIRCLE heroes: a hidden ghost stands in it but doesn't count (the candles sputter: a clue)
      // and it sits for a round: only those who were already in the Attic when the round began (a BOO can still break it up)
      const inAttic = at(s, ATTIC).filter(x => !(out(s) && isGhost(s, x)) && start0[x] === ATTIC), circle = inAttic.filter(x => !isGhost(s, x));
      if (g.scenario === 'seance' && circle.length < CIRCLE && inAttic.length >= CIRCLE && inAttic.some(x => g.hold[x].some(isOmen))) { B('fizzle', { names: inAttic }); ev(s, { type: 'fizzle' }); tell(s, { k: 'fizzle', names: inAttic.slice() }); }
      const stat0 = {}; inAttic.forEach(x => { stat0[x] = g.hold[x].filter(isOmen).length; });
      if (g.scenario === 'seance' && circle.length >= CIRCLE) inAttic.forEach(x => {
        const om = g.hold[x].filter(isOmen); if (!om.length) return;
        g.hold[x] = g.hold[x].filter(t => !isOmen(t)); g.placed.push(...om); stat(s, x, 'placed', om.length);
        log(s, 'placed', { name: x, n: om.length, total: g.placed.length });
        B('place', { name: x, things: om, total: g.placed.length, need: NEED[n] }); tell(s, { k: 'place', name: x, things: om.slice(), total: g.placed.length, need: NEED[n] });
        ev(s, { type: 'placed', name: x, n: om.length });
      });
      // nothing carried in: the circle calls one cursed object from whoever is nearest the Attic (so nobody can sit on one all night)
      if (g.scenario === 'seance' && circle.length >= CIRCLE && !inAttic.some(x => (stat0[x] || 0) > 0) && g.placed.length < NEED[n]) {
        const far = names(s).filter(x => g.hold[x].some(isOmen)).sort((a, b) => dist(g.pos[a], ATTIC) - dist(g.pos[b], ATTIC))[0];   // a stable sort: seat order breaks ties
        if (far) {
          const k = g.hold[far].find(isOmen); g.hold[far].splice(g.hold[far].indexOf(k), 1); g.placed.push(k);
          log(s, 'placed', { name: far, n: 1, total: g.placed.length });
          B('place', { name: far, things: [k], total: g.placed.length, need: NEED[n], called: true }); tell(s, { k: 'place', name: far, things: [k], total: g.placed.length, need: NEED[n], called: true });
          ev(s, { type: 'placed', name: far, n: 1 });
        }
      }
      // 7. the ghost, once out: two or more heroes in its room shoo it to the Boiler Room; one alone is scared (unless Salt)
      let won = null;
      if (out(s) && voided !== gh) {   // not in the round it came out (BOO or the photo is its moment)
        const room = g.pos[gh], here = at(s, room).filter(x => x !== gh);
        if (here.length >= 2) { g.pos[gh] = BOILER; here.forEach(x => stat(s, x, 'shoo')); log(s, 'shoo', { names: here }); B('shoo', { by: here, ghost: gh, room: ROOMS[room] }); ev(s, { type: 'shoo', by: here }); tell(s, { k: 'shoo', by: here, night: g.night }); }
        else if (here.length === 1) {
          const x = here[0];
          if (spend(s, x, 'salt')) { g.pos[gh] = BOILER; log(s, 'salt', { name: x }); tell(s, { k: 'salt', name: x }); B('salt', { name: x, room: ROOMS[room] }); ev(s, { type: 'salt', name: x }); }
          else if (!fled.has(x)) { const lost = scare(s, x, gh); log(s, 'scared', { name: x }); B('scare', { name: x, lost, room: ROOMS[room] }); ev(s, { type: 'scare', name: x }); tell(s, { k: 'scare', name: x, night: g.night }); }
        }
      }
      // 8. the goals
      if (!won && g.scenario === 'seance' && g.placed.length >= NEED[n]) won = { side: 'heroes', why: 'seance' };
      if (!won && g.scenario === 'hunt' && g.scares >= SCARES[n]) won = { side: 'ghost', why: 'scares' };
      // 9. the clock: before midnight two quiet rounds strike an hour; after it, every round is an hour to dawn
      let midnight = false;
      if (!won && !haunted(s)) {
        g.quiet = opened ? 0 : g.quiet + 1;
        if (g.quiet >= 2 && g.hour < MIDNIGHT) { g.hour++; g.quiet = 0; if (g.hour >= MIDNIGHT) midnightBy = g.lastOmen || OMENS[rnd(OMENS.length)]; B('chime', { hour: g.hour }); }
        if (g.hour >= MIDNIGHT) { midnight = true; possess(s, midnightBy || g.lastOmen); B('midnight', { thing: g.midnightBy, scenario: g.scenario }); }
      } else if (!won) {
        g.night++;
        if (g.night >= dawnOf(g.scenario, n)) { won = g.scenario === 'seance' ? { side: 'ghost', why: 'dawn' } : { side: 'heroes', why: 'dawn' }; B('dawn', { side: won.side }); tell(s, { k: 'dawn', side: won.side }); }
      }
      if (won) { B('won', won); g.pending = won; }
      g.stage = 'show'; g.beat = null; g.stageAt = now;
      const total = beats.reduce((a, b) => a + b.ms, 0) + TAIL;
      g.show = { beats, at: now, end: now + total, midnight };
      g.deadline = now + total;
      ev(s, { type: 'show', round: g.round, beats: beats.map(b => b.k) });
    }
    // midnight: one player is secretly possessed (one ticket each, plus one per omen held); the midnight omen picks the haunt
    function possess(s, by) {
      const g = s.wb, L = live(s).length ? live(s) : s.players, bag = [];
      L.forEach(p => { const k = 1 + (g.hold[p.name] || []).filter(isOmen).length; for (let i = 0; i < k; i++) bag.push(p.name); });
      g.ghost = bag[rnd(bag.length)]; g.midnightBy = by || OMENS[0]; g.scenario = SCENARIO[g.midnightBy] || 'seance'; g.night = 0; g.seen = [];
      s.players.forEach(p => { if (p.gone) g.seen.push(p.name); });
      log(s, 'midnight', { thing: g.midnightBy, scenario: g.scenario });
      tell(s, { k: 'midnight', thing: g.midnightBy, scenario: g.scenario, ghost: g.ghost });
    }
    function afterShow(s, now) {
      const g = s.wb;
      if (g.pending) return finish(s, g.pending.side, g.pending.why);
      if (g.show && g.show.midnight) {
        g.stage = 'haunt'; g.show = null; g.stageAt = now; g.beat = null;
        g.deadline = clockOn(s) ? now + HAUNT_SEC * 1000 : null;
        ev(s, { type: 'haunt', scenario: g.scenario });
        if (s.players.every(p => g.seen.indexOf(p.name) >= 0)) beat(s, now);
        return;
      }
      toMove(s, now);
    }
    function finish(s, side, why) {
      const g = s.wb; g.stage = 'end'; g.beat = null; g.deadline = null; g.why = why || side || null; g.stageAt = Date.now(); g.show = null;
      g.side = side || null;
      const won = n => (side === 'heroes' ? !isGhost(s, n) : side === 'ghost' ? isGhost(s, n) : false);
      g.winners = side ? s.players.filter(p => !p.gone && won(p.name)).map(p => p.name) : [];
      s.players.forEach(p => { p.place = side ? (won(p.name) ? 1 : 2) : null; p.score = won(p.name) ? 1 : 0; p.chips = p.score; });
      s.phase = 'over'; s.winner = g.winners[0] || null;
      // tonight's tally, kept on the room across Play again (a ghost's win is worth 2, each winning hero 1)
      if (side) { const T = s.wbTally = s.wbTally || { nights: 0, pts: {} }; T.nights++; s.players.forEach(p => { T.pts[p.name] = (T.pts[p.name] || 0) + (won(p.name) && !p.gone ? (isGhost(s, p.name) ? 2 : 1) : 0); }); }
      log(s, side ? 'win.' + side : 'ended', { names: g.winners.slice(), why: g.why || '' });
      ev(s, { type: 'gameover', side: g.side, winners: g.winners.slice(), why: g.why });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.wb, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, null, 'host'); return null; }
      if (['seen', 'go'].indexOf(msg.type) < 0) return 'Not a move';
      if (g.beat) return 'One moment';
      if (msg.type === 'seen') {
        if (g.stage !== 'haunt') return 'Nothing to read';
        if (g.seen.indexOf(name) < 0) { g.seen.push(name); ev(s, { type: 'seen', who: name }); }
        if (s.players.every(q => g.seen.indexOf(q.name) >= 0)) beat(s, now);
        return null;
      }
      if (g.stage !== 'move') return 'Not time to move';
      if (g.picks[name]) return 'Already locked in';
      const e = check(s, name, msg); if (e) return e;
      lock(s, name, { act: msg.act, to: msg.act === 'move' ? +msg.to : null, target: msg.act === 'photo' ? msg.target : null });
      ev(s, { type: 'locked', who: name });
      if (allLocked(s)) beat(s, now);
      return null;
    }
    function check(s, name, m) {
      const g = s.wb;
      if (m.act === 'stay') return null;
      if (m.act === 'move') return reach(s, name).indexOf(+m.to) >= 0 ? null : 'Too far';
      if (m.act === 'boo') return isGhost(s, name) && !g.revealed ? null : 'Nothing happens';
      if (m.act === 'photo') {
        if (!haunted(s) || g.revealed) return 'Not now';
        if ((g.hold[name] || []).indexOf('camera') < 0) return 'No camera';
        if (!m.target || m.target === name || !byName(s, m.target) || g.pos[m.target] !== g.pos[name]) return 'Nobody to photograph there';
        return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.wb;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) {
        g.beat = null;
        if (g.stage === 'haunt') { toMove(s, now); return true; }
        resolve(s, now); return true;
      }
      if (g.stage === 'move') {
        let n = 0; s.players.forEach(p => { if (!g.picks[p.name]) { lock(s, p.name, { act: 'stay' }); n++; } });
        if (n) log(s, 'timeup', { n }); resolve(s, now); return true;
      }
      if (g.stage === 'show') { afterShow(s, now); return true; }
      if (g.stage === 'haunt') { toMove(s, now); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.wb && s.wb.deadline ? [s.wb.deadline] : []);
    function needed(s) {
      const g = s.wb; if (!g || s.phase !== 'play' || g.beat) return [];
      const L = live(s).map(p => p.name);
      if (g.stage === 'move') return L.filter(n => !g.picks[n]);
      if (g.stage === 'haunt') return L.filter(n => g.seen.indexOf(n) < 0);
      return [];
    }

    /* ---------- bots ---------- */
    // heroes know only what the table knows: where everyone is, what they carry, who was cleared; the ghost knows itself
    const near = (from, targets) => { let b = null, d = 99; targets.forEach(t => { const x = dist(from, t); if (x < d) { d = x; b = t; } }); return b; };
    function stepTo(s, n, goal) {
      const R = reach(s, n), from = s.wb.pos[n];
      if (goal == null || goal === from) return null;
      let best = null, d = dist(from, goal);
      shuffle(R.slice()).forEach(i => { const x = dist(i, goal); if (x < d) { d = x; best = i; } });
      return best;
    }
    const mv = to => (to == null ? { act: 'stay' } : { act: 'move', to });
    function explore(s, n) {
      const g = s.wb, R = reach(s, n), dark = R.filter(i => !g.rooms[i].lit);
      if (dark.length) return mv(dark[rnd(dark.length)]);
      const all = g.rooms.map((r, i) => i).filter(i => !g.rooms[i].lit);
      if (all.length) return mv(stepTo(s, n, near(g.pos[n], all)));
      return null;
    }
    function botPick(s, n) {
      const g = s.wb, me = g.pos[n], N = s.players.length;
      if (!haunted(s)) return explore(s, n) || mv(R1(s, n));
      if (isGhost(s, n)) return ghostPick(s, n);
      // a hero
      const others = names(s).filter(x => x !== n && !(out(s) && isGhost(s, x)));
      const gpos = out(s) ? g.pos[g.ghost] : null;
      // the camera: photograph a suspect in my room now and then (hidden ghost only)
      if (!g.revealed && g.hold[n].indexOf('camera') >= 0) {
        const sus = at(s, me).filter(x => x !== n && g.cleared.indexOf(x) < 0);
        if (sus.length && Math.random() < 0.55) { sus.sort((a, b) => g.hold[b].filter(isOmen).length - g.hold[a].filter(isOmen).length); return { act: 'photo', target: sus[0] }; }
      }
      // the ghost is out: pounce with a partner close by, else don't be alone near it
      if (gpos != null) {
        const R = reach(s, n);
        const partners = others.filter(x => dist(g.pos[x], gpos) <= 1);
        if ((R.indexOf(gpos) >= 0 || me === gpos) && partners.length >= 1 && Math.random() < 0.65) return me === gpos ? { act: 'stay' } : mv(gpos);
        if (dist(me, gpos) <= 2) {
          const safe = R.concat([me]).filter(i => at(s, i).filter(x => x !== n && !isGhost(s, x)).length >= 1 && dist(i, gpos) >= 1);
          if (safe.length && Math.random() < 0.8) { const i = safe[rnd(safe.length)]; return i === me ? { act: 'stay' } : mv(i); }
        }
      }
      if (g.scenario === 'seance') {
        if (g.hold[n].some(isOmen)) return me === ATTIC ? { act: 'stay' } : mv(stepTo(s, n, ATTIC));
        const lying = g.floor.map((f, i) => (f.some(isOmen) ? i : -1)).filter(i => i >= 0);
        if (lying.length) return mv(stepTo(s, n, near(me, lying)));
        const left = OMENS.filter(o => g.placed.indexOf(o) < 0 && !names(s).some(x => g.hold[x].indexOf(o) >= 0) && !g.floor.some(f => f.indexOf(o) >= 0));
        if (left.length) { const e = explore(s, n); if (e) return e; }
        // the circle needs company: go up and wait for the carriers
        return me === ATTIC ? { act: 'stay' } : mv(stepTo(s, n, ATTIC));
      }
      // the hunt: stay in twos (a crowd is what a hidden ghost wants)
      const here = at(s, me).filter(x => x !== n);
      if (here.length === 1 && g.cleared.indexOf(here[0]) >= 0) return { act: 'stay' };
      if (here.length >= 2 || here.length === 0) {
        const R = reach(s, n), pairs = R.filter(i => at(s, i).length === 1);
        if (pairs.length && Math.random() < 0.75) return mv(pairs[rnd(pairs.length)]);
        if (here.length === 0) { const o = others.map(x => g.pos[x]); return mv(stepTo(s, n, near(me, o))); }
        const e = explore(s, n); if (e && Math.random() < 0.4) return e;
      }
      return { act: 'stay' };
    }
    const R1 = (s, n) => { const R = reach(s, n); return R[rnd(R.length)]; };
    function ghostPick(s, n) {
      const g = s.wb, N = s.players.length, me = g.pos[n], left = dawnOf(g.scenario, N) - g.night;
      const hs = x => at(s, x).filter(y => y !== n);
      if (!g.revealed) {
        const here = hs(me), carry = here.filter(x => g.hold[x].some(isOmen)).length;
        if (g.scenario === 'seance') {
          // camp in the Attic: the circle sits a round, so a BOO at the start of the next one breaks it up
          const hereOm = here.reduce((a, x) => a + g.hold[x].filter(isOmen).length, 0);
          if (me === ATTIC && here.length >= CIRCLE && hereOm && g.placed.length + hereOm >= NEED[N]) return { act: 'boo' };
          if (me === ATTIC && here.length >= CIRCLE && hereOm && Math.random() < 0.5) return { act: 'boo' };
          if (here.length >= 3 && carry && Math.random() < 0.5) return { act: 'boo' };
          if (me !== ATTIC && Math.random() < 0.8) return mv(stepTo(s, n, ATTIC));
          if (me === ATTIC) return { act: 'stay' };
          // keep my own cursed objects out of the Attic; walk with the carriers
          const carriers = names(s).filter(x => x !== n && g.hold[x].some(isOmen));
          if (carriers.length) { const to = stepTo(s, n, g.pos[carriers[0]]); if (to !== ATTIC) return mv(to); }
          const e = explore(s, n); if (e && e.to !== ATTIC) return e;
          return { act: 'stay' };
        }
        const want = SCARES[N] - g.scares;
        if (here.length >= Math.min(3, want) || here.length >= 1 && left <= 2 || here.length >= 2 && Math.random() < 0.35) return { act: 'boo' };
        // drift to the biggest group
        let best = me, k = here.length; reach(s, n).forEach(i => { const c = hs(i).length; if (c > k) { k = c; best = i; } });
        return best === me ? { act: 'stay' } : mv(best);
      }
      // out: land on a lone hero, never on two; in the seance, haunt the stairs to the Attic
      const R = reach(s, n).concat([me]), score = i => { const c = hs(i).length; return c === 1 ? 10 + Math.random() * 4 : c >= 2 ? -20 : (g.scenario === 'seance' && dist(i, ATTIC) <= 1 ? 2 : 0) + Math.random() * 3; };
      const best = R.sort((a, b) => score(b) - score(a))[0];
      return best === me ? { act: 'stay' } : mv(best);
    }
    function botMove(s, name) {
      const g = s.wb; if (!g || s.phase !== 'play' || g.beat) return null;
      const p = byName(s, name); if (!p || p.gone) return null;
      if (g.stage === 'haunt') return g.seen.indexOf(name) < 0 ? { type: 'seen' } : null;
      if (g.stage === 'move' && !g.picks[name]) {
        let pk = botPick(s, name); if (check(s, name, pk)) pk = { act: 'stay' };
        return Object.assign({ type: 'go' }, pk);
      }
      return null;
    }
    // a player who leaves keeps the seat: the bots play it; they can't win
    function kick(s, name) {
      const g = s.wb, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, 'left', { name });
      if (live(s).length < 2) { finish(s, null, 'empty'); return null; }
      if (g.beat) return null;
      const now = Date.now();
      if (g.stage === 'move' && !g.picks[name]) { let pk = botPick(s, name); if (check(s, name, pk)) pk = { act: 'stay' }; lock(s, name, pk); if (allLocked(s)) beat(s, now); }
      else if (g.stage === 'haunt') { if (g.seen.indexOf(name) < 0) g.seen.push(name); if (s.players.every(q => g.seen.indexOf(q.name) >= 0)) beat(s, now); }
      return null;
    }

    /* ---------- view ---------- */
    // Never who is possessed (or the ghost's goal) before it is out, except to the ghost itself; never anyone else's pick.
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.wb || { rooms: ROOMS.map((id, i) => ({ id, lit: i === HALL })), pos: {}, hold: {}, floor: ROOMS.map(() => []), placed: [], picks: {}, seen: [], cleared: [], stats: {}, winners: [], story: [] };
      const me = name ? byName(s, name) : null, st = g.stage, over = s.phase === 'over', n = s.players.length, mine = me && s.wb ? me.name : null;
      const H = !!g.ghost, mineGhost = !!(mine && g.ghost === mine), shown = over || g.revealed;
      const role = mine && H ? (mineGhost ? 'ghost' : 'hero') : null;
      const total = { move: clockOn(s) ? opts(s).moveSec * 1000 : 0, haunt: clockOn(s) ? HAUNT_SEC * 1000 : 0, show: g.show ? g.show.end - g.show.at : 0 }[st] || 0;
      const done = p => (st === 'move' ? !!g.picks[p] : st === 'haunt' ? g.seen.indexOf(p) >= 0 : false);
      const my = mine && g.picks ? g.picks[mine] : null;
      return {
        gameId: 'whoboo', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: opts(s),
        players: s.players.map((p, i) => ({ name: p.name, seat: i, gone: !!p.gone, alive: !p.gone, place: p.place, score: p.score, chips: p.score, done: done(p.name),
          ghost: shown && g.ghost === p.name, cleared: (g.cleared || []).indexOf(p.name) >= 0 })),
        // mine only
        role, myGoal: role ? 'goal.' + role + '.' + g.scenario : null, mySeen: !!(mine && (g.seen || []).indexOf(mine) >= 0),
        myPick: my ? { act: my.act, to: my.to, target: my.target } : null,
        reach: mine && s.wb && st === 'move' && !me.gone ? reach(s, mine) : [],
        // the table
        stage: st || null, round: g.round || 0, hour: g.hour || START_HOUR, night: g.night || 0, dawn: dawnOf(g.scenario, n), haunted: H, scenario: g.scenario || null,
        heroGoal: H ? 'goal.hero.' + g.scenario : null, ghostGoal: H && (shown || mineGhost) ? 'goal.ghost.' + g.scenario : null,
        need: NEED[n] || 3, scareGoal: H && (shown || mineGhost) && g.scenario === 'hunt' ? SCARES[n] : null,
        revealed: !!g.revealed, ghost: shown ? g.ghost : null, midnightBy: g.midnightBy || null,
        rooms: ROOMS.map((id, i) => ({ id, lit: !!g.rooms[i].lit, thing: g.rooms[i].lit && i !== HALL ? g.rooms[i].thing : null, by: g.rooms[i].lit ? g.rooms[i].by || null : null })),
        pos: Object.assign({}, g.pos), hold: JSON.parse(JSON.stringify(g.hold)), floor: g.floor.map(f => f.slice()), placed: (g.placed || []).slice(), scares: g.scares || 0,
        cleared: (g.cleared || []).slice(),
        show: st === 'show' && g.show ? { beats: JSON.parse(JSON.stringify(g.show.beats)), midnight: !!g.show.midnight } : null,
        beat: !!g.beat, beatAgo: g.beat ? now - g.beat.at : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.beat ? DONE_MS : total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        side: g.side || null, winners: g.winners || [], why: g.why || null,
        stats: over ? JSON.parse(JSON.stringify(g.stats)) : {}, story: over ? JSON.parse(JSON.stringify(g.story)) : [],
        tally: over && s.wbTally ? JSON.parse(JSON.stringify(s.wbTally)) : null,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, MIN, MAX, ROOMS, HALL, ATTIC, BOILER, OMENS, ITEMS, EVENTS, SCENARIO, START_HOUR, MIDNIGHT, DAWN, NEED, SCARES, HAUNT_SEC, DONE_MS, BEAT, TAIL,
      reach, nbrs, dist, botPick, kindOf,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.WhoBoo = make(root.Engine);
})(this);
