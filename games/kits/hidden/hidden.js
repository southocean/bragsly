/* Motif kit: hidden roles, the engine half (docs/kits/hidden-roles.md). UMD: Node / Worker `require('../kits/hidden/hidden.js')`,
   browser `window.HiddenKit`. make(E) returns H, where E is the shell engine (brew). Every helper works on the game's own state
   object g (s.mu, s.fc, ...): the kit never owns the state. Times are ms and `now` is passed in, never read (except where a game
   passes none). Randomness: rnd(n) -> int in [0, n) and rf() -> float in [0, 1); both default to Math.random read at CALL time,
   so a sim that swaps Math.random (the seeded fairness runs) steers the kit too. No player-visible text here. */
(function (root) {
  'use strict';

  function make(E) {
    const DONE_MS = 900;                                           // the last check shows before the next show
    const rnd = n => Math.floor(Math.random() * n);
    const rf = () => Math.random();
    const shuffle = (a, r) => { r = r || rnd; for (let i = a.length - 1; i > 0; i--) { const j = r(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const copy = x => JSON.parse(JSON.stringify(x));
    const has = (field, n) => (Array.isArray(field) ? field.indexOf(n) >= 0 : field != null && field[n] != null);
    const byName = (s, n) => s.players.find(p => p.name === n);
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));

    /* ---------- start, again, the preamble ---------- */
    // Error string, or the seat order. Sets s.game, phase 'play', winner, awards, log, events, stats, players.
    // o: { min, max, msgMin, msgMax }  (the messages are English for the server's error path, as the games have always had them)
    function begin(s, o) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < o.min) return o.msgMin || 'Not enough players';
      if (ns.length > o.max) return o.msgMax || 'Too many players';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = ns.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      return ns;
    }
    // 'Game still running', else s[key] = null and the shell's own again
    function again(s, key) { if (s.phase === 'play') return 'Game still running'; s[key] = null; return E.again(s); }
    // The top of act(): null = carry on, a string = the error to return, 'done' = a host's endgame was handled (return null).
    // moves: the game's move types. onEnd(): finishes the game for the host's { type: 'endgame' }.
    function guard(s, g, name, msg, moves, onEnd) {
      const p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') {
        if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game';
        onEnd(); return 'done';
      }
      if (moves.indexOf(msg.type) < 0) return 'Not a move';
      if (g.beat) return 'One moment';
      return null;
    }
    function log(s, id, k, p) { s.log.push({ k: id + '.log.' + k, p: p || {} }); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    // per-player story counters; the end turns them into highlights
    function stat(g, name, k, v) { const st = g.stats[name] || (g.stats[name] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); }
    // a free-form row for the end's story (kept on the game state, never in the view until the end)
    function tell(g, entry) { (g.story || (g.story = [])).push(entry); }

    /* ---------- the deal ---------- */
    // counts: { mut: 3 } or { wolf: 2, dog: 1 }; everyone else gets `fill`. One shuffle, no bias by seat. Keys come back in seat order.
    function deal(names, counts, fill, r) {
      const order = shuffle(names.slice(), r), at = {}; let i = 0;
      Object.keys(counts).forEach(role => { for (let k = 0; k < counts[role]; k++) if (i < order.length) at[order[i++]] = role; });
      const out = {}; names.forEach(n => { out[n] = at[n] || fill; });
      return out;
    }
    // a fixed list of roles per table size, shuffled
    function dealList(names, list, r) {
      const order = shuffle(names.slice(), r), out = {}, at = {};
      order.forEach((n, i) => { at[n] = list[i]; });
      names.forEach(n => { out[n] = at[n]; });
      return out;
    }
    // k names drawn without replacement, each with weight weightOf(name) (a late deal by tickets)
    function drawWeighted(names, weightOf, k, r) {
      r = r || rf;
      const pool = names.slice(), out = [];
      while (out.length < k && pool.length) {
        const w = pool.map(n => Math.max(0, weightOf(n))), tot = w.reduce((a, b) => a + b, 0);
        let i = 0;
        if (tot > 0) { let x = r() * tot; for (; i < pool.length - 1; i++) { x -= w[i]; if (x < 0) break; } }
        out.push(pool.splice(i, 1)[0]);
      }
      return out;
    }
    // who `name` knows: sees = { mut: ['mut'] } means a mutineer sees the mutineers. Never includes yourself? It does: the mates list
    // is "everyone on your side you can see" (Mutiny shows the whole crew list), so callers filter themselves out if they need to.
    function mates(roles, name, sees) {
      const want = sees[roles[name]]; if (!want) return [];
      return Object.keys(roles).filter(n => want.indexOf(roles[n]) >= 0);
    }
    // the public numbers: { all: { wolf: 2 }, left: { wolf: 1 } }; sidesOf(role) -> the number's key; out: names that are out
    function countsPublic(roles, sidesOf, out) {
      const all = {}, left = {}; out = out || [];
      Object.keys(roles).forEach(n => { const k = sidesOf(roles[n]); all[k] = (all[k] || 0) + 1; if (out.indexOf(n) < 0) left[k] = (left[k] || 0) + 1; });
      return { all, left };
    }

    /* ---------- stages, clocks, beats ---------- */
    // a new stage: clears any beat, restarts the stage clock, and sets (or clears, ms 0) the deadline
    function stage(g, st, now, ms) { g.stage = st; g.beat = null; g.stageAt = now; g.deadline = ms ? now + ms : null; }
    // the last check shows for ms, then the game's `then` runs from tick
    function beat(g, now, then, ms) { ms = ms == null ? DONE_MS : ms; g.beat = { at: now, until: now + ms, then }; g.deadline = g.beat.until; }
    // if the beat ran out: clears it and returns `then` for the game's switch, else null
    function tickBeat(g, now) { if (!g.beat || now < g.beat.until) return null; const then = g.beat.then; g.beat = null; return then; }
    // a hidden-choice stage: it never ends before minMs (so speed is no tell); once the living are in, the rest (the dead) get graceMs
    function secret(g, now, o) {
      g.secret = { at: now, minMs: o.minMs || 0, graceMs: o.graceMs == null ? 0 : o.graceMs, livingAt: null };
      g.stage = o.stage || g.stage; g.beat = null; g.stageAt = now; g.deadline = o.ms ? now + o.ms : null;
    }
    // call after every choice and on every tick. True when the stage may end now; otherwise it moves g.deadline so tick wakes in time.
    function secretDone(g, now, allLiving, allIn) {
      const sc = g.secret; if (!sc) return allIn;
      if (!allLiving) return false;
      if (sc.livingAt == null) sc.livingAt = now;
      const at = Math.max(sc.at + sc.minMs, allIn ? now : sc.livingAt + sc.graceMs);
      if (now >= at) return true;
      g.deadline = g.deadline ? Math.min(g.deadline, at) : at;
      return false;
    }
    const due = (s, g) => (s.phase === 'play' && g && g.deadline ? [g.deadline] : []);
    // names who still have to act in stages that are plain "everyone who hasn't yet": map { stage: field } (array or object field)
    function needed(s, g, map) {
      if (!g || s.phase !== 'play' || g.beat) return [];
      const field = map[g.stage]; if (!field) return null;          // null: not a plain stage, the game decides
      return s.players.filter(p => !p.gone && !has(g[field], p.name)).map(p => p.name);
    }

    /* ---------- votes and secret actions ---------- */
    // final once cast
    function collect(g, field, name, value) { if (g[field][name] != null) return 'Already'; g[field][name] = value; return null; }
    const missing = (names, g, field) => names.filter(n => g[field][n] == null);
    // the clock's default for each missing one; returns how many (for the log's 'timeup')
    function fill(g, field, names, dflt) { let n = 0; names.forEach(x => { if (g[field][x] == null) { g[field][x] = dflt; n++; } }); return n; }
    // a yes/no on a team: strict majority passes; tie: 'no' (default) or 'yes'. rule 'half' = at least half passes (a tie passes).
    function yesNo(votes, voters, o) {
      o = o || {};
      const ayes = voters.filter(n => votes[n]), nays = voters.filter(n => !votes[n]);
      let ok = ayes.length > nays.length;
      if (!ok && ayes.length === nays.length && (o.rule === 'half' || o.tie === 'yes')) ok = true;
      return { ok, ayes, nays };
    }
    // pick a face. Everyone in `voters` has votes[name] = target or null. extra: { name: bonus } counted on top and returned separately.
    // tie: 'none' (nobody), 'random', or 'spare' (nobody; the caller reads `tie`). min: fewer votes than this is nobody.
    function plurality(votes, voters, o, r) {
      o = o || {}; r = r || rnd;
      const counts = {}, by = {}, extra = o.extra || {};
      voters.forEach(v => { const t = votes[v]; if (t == null) return; counts[t] = (counts[t] || 0) + 1; (by[t] = by[t] || []).push(v); });
      const total = {}; Object.keys(counts).forEach(t => { total[t] = counts[t] + (extra[t] || 0); });
      Object.keys(extra).forEach(t => { if (!(t in total)) total[t] = extra[t]; });
      const best = Math.max(0, ...Object.keys(total).map(t => total[t])), tops = Object.keys(total).filter(t => total[t] === best);
      const tie = tops.length > 1; let top = null;
      if (best >= (o.min || 1) && best > 0) top = !tie ? tops[0] : o.tie === 'random' ? tops[r(tops.length)] : null;
      return { top, counts, total, tie, by };
    }
    // the next player after `current` (null: a random start), skipping leavers and the fallen
    function rotate(s, current, okFn) {
      okFn = okFn || (p => !p.gone);
      const k = s.players.length;
      let i = current == null ? rnd(k) : (s.players.findIndex(p => p.name === current) + 1) % k;
      for (let j = 0; j < k && !okFn(s.players[i]); j++) i = (i + 1) % k;
      return s.players[i].name;
    }
    // a vote inside a turn: the turn clock pauses and resumes
    function interrupt(g, now, kind, payload) { g.hold = { kind, payload, at: now, left: g.deadline ? Math.max(0, g.deadline - now) : null }; }
    function resume(g, now) { const h = g.hold; if (!h) return; g.hold = null; g.deadline = h.left == null ? null : now + h.left; g.stageAt += now - h.at; }
    // good cards first, bad last; now and then one good card after the first bad one so the last card isn't a given
    function flipOrder(cards, isBad, o, r) {
      o = o || {}; r = r || rf;
      const good = cards.filter(c => !isBad(c)), bad = cards.filter(isBad), order = good.concat(bad);
      if (bad.length && good.length >= 2 && r() < (o.trailing == null ? 0.3 : o.trailing)) { const c = order.splice(good.length - 1, 1)[0]; order.splice(good.length, 0, c); }
      return order;
    }

    /* ---------- leavers, the end ---------- */
    // p.gone; the game ends if fewer than 2 are left; else onLeave(stage) lets the bot act for them (not during a beat).
    // o: { id, finish(why), onLeave(g, now) }; returns 'Cannot remove' or null
    function leave(s, g, name, now, o) {
      const p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, o.id, 'left', { name });
      if (s.players.filter(q => !q.gone).length < 2) { o.finish('empty'); return null; }
      if (g.beat) return null;
      if (o.onLeave) o.onLeave(g, now);
      return null;
    }
    // winners = wins && !gone; place, score, chips; phase 'over'; log 'win.<side>'; gameover event. The game's own end stats go before.
    function finish(s, g, o) {
      const side = o.side || null;
      g.stage = 'end'; g.beat = null; g.deadline = null; g.why = o.why || side || null; g.stageAt = o.now == null ? Date.now() : o.now;
      g.side = side;
      const won = n => (side ? !!o.wins(n) : false);
      g.winners = side ? s.players.filter(p => !p.gone && won(p.name)).map(p => p.name) : [];
      s.players.forEach(p => { p.place = side ? (won(p.name) ? 1 : 2) : null; p.score = won(p.name) ? 1 : 0; p.chips = p.score; });
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, o.id, side ? 'win.' + side : 'ended', { names: g.winners.slice() });
      ev(s, { type: 'gameover', side: g.side, winners: g.winners.slice(), why: g.why });
    }
    // the end's turn-over order: `first` roles, then the rest, then `last` roles (a stable order by seat inside each)
    function revealOrder(players, roleOf, o) {
      o = o || {}; const first = o.first || [], last = o.last || [];
      const rank = p => { const r = roleOf(p); return first.indexOf(r) >= 0 ? 0 : last.indexOf(r) >= 0 ? 2 : 1; };
      return players.map((p, i) => ({ p, i, k: rank(p) })).sort((a, b) => a.k - b.k || a.i - b.i).map(x => x.p);
    }
    // the best holder of each stat (>= min), ties broken by seat order, one highlight per player. defs: [{ key, stat, min }]
    function highlights(stats, defs, max, order) {
      const seat = n => { const i = (order || Object.keys(stats)).indexOf(n); return i < 0 ? 1e9 : i; };
      const out = [], used = {};
      defs.forEach(d => {
        if (max != null && out.length >= max) return;
        const cands = Object.keys(stats).filter(n => !used[n] && (stats[n][d.stat] || 0) >= (d.min || 1)).sort((a, b) => stats[b][d.stat] - stats[a][d.stat] || seat(a) - seat(b));
        if (cands.length) { used[cands[0]] = 1; out.push({ key: d.key, name: cands[0], n: stats[cands[0]][d.stat] }); }
      });
      return out;
    }

    /* ---------- the view: private filtering is the kit's job ---------- */
    // H.view(s, name, now, spec) -> view. spec (the game's, written once):
    //   id, key            'mutiny', 'mu' (s[key] is the game state; absent in the lobby)
    //   empty()            the state stub the callbacks see in the lobby (no s[key] yet)
    //   opts(s)            the lobby settings in force
    //   roles(g)           { name: role } (default g.roles)
    //   total(st, g, s)    the full length of the stage's clock, ms (0 / undefined: none)
    //   secret             stages where nobody's progress shows: done is forced false
    //   done(g, name, st)  has this player acted in this stage
    //   revealed(g, name, viewer)  a role is public before the end
    //   player(g, p, viewer, s)    public per-seat fields. If it returns `done` or `role`, the kit overwrites them in place.
    //   mine(g, me, s)     the viewer's private fields. Not called for the spectator (spec.blank is used), nor for a leaver unless spec.leaverSees.
    //   blank              the private fields of a spectator / a seatless viewer (what the viewer sees with no role)
    //   table(g, viewer, s)  public fields (stage, counts, the record...)
    //   end(g, over, s)    fields that turn over at the end only (the game returns blanks until `over`)
    // Field order is fixed: shell, players, mine, table, timing, end, inGame, canEnd, log, events, winner, awards, notices.
    function view(s, name, now, spec) {
      const g = s[spec.key] || spec.empty(), hasG = !!s[spec.key];
      const me = name ? byName(s, name) : null, st = g.stage, over = s.phase === 'over', o = spec.opts(s);
      const secretStage = (spec.secret || []).indexOf(st) >= 0, rolesOf = spec.roles ? spec.roles(g) : (g.roles || {});
      const total = (spec.total && spec.total(st, g, s)) || 0;
      const players = s.players.map((p, i) => {
        const x = Object.assign({ name: p.name, seat: i, gone: !!p.gone }, spec.player(g, p, me, s));
        x.done = secretStage ? false : !!(spec.done && spec.done(g, p.name, st));
        x.role = over || (spec.revealed && spec.revealed(g, p.name, me)) ? rolesOf[p.name] || null : null;
        return x;
      });
      const seeMine = hasG && me && (!me.gone || spec.leaverSees);
      const mine = copy(seeMine ? spec.mine(g, me, s) : spec.blank || {});
      return Object.assign({
        gameId: spec.id, phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players
      }, mine, spec.table(g, me, s), {
        beat: !!g.beat, beatAgo: g.beat ? now - g.beat.at : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.beat ? DONE_MS : total, stageAgo: g.stageAt ? now - g.stageAt : 0
      }, spec.end(g, over, s), {
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      });
    }

    return { DONE_MS, rnd, rf, shuffle, begin, again, guard, hostOf, log, ev, stat, tell,
      deal, dealList, drawWeighted, mates, countsPublic,
      stage, beat, tickBeat, secret, secretDone, due, needed,
      collect, missing, fill, yesNo, plurality, rotate, interrupt, resume, flipOrder,
      leave, finish, revealOrder, highlights, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.HiddenKit = make;
})(this);
