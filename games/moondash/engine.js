/* Moon Dash: a rocket race to the Moon (our take on the push-your-luck card race, mechanics of Flip 7). Pure state machine on
   the room (state in s.md, lobby options in s.mdOpts). Browser: window.MoonDash = make(window.Engine). Node / server: require(...)(E).
   2–8 players. Design: docs/games/moondash.md.

   Everyone plays at once. A LAUNCH (a round): every rocket lifts off together, each flipping one fuel cell from its OWN crate
   (every crate holds the same cards, shuffled for each launch). Then the launch runs in COUNTS:
     count   everyone still flying picks, in secret, BURN (flip one more cell) or COAST (keep this launch's distance).
             Fizzled rockets are GREMLINS: each picks a flying rocket to jinx, or passes. Clock countSec (lobby; 0 = off):
             at zero a flyer coasts and a gremlin passes. When every pick is in: a short beat (LOCK_MS) shows every tick.
     flip    the reveal, all at once (a beat, FLIP_MS): every Burn flips a cell; a Coast that a gremlin jinxed must burn one
             more cell first (one, however many gremlins), then coasts if it survives.
     result  the launch is scored; Next launch from everyone (a ✓ each, then DONE_MS), or NEXT_MS runs out.
   The crate (our numbers, not Flip 7's): cells 1–13 in a bell, the middle commonest (1 1 2 2 3 3 4 3 3 2 2 1 1, 28 cells), plus
   Booster +BOOST ×2, Slingshot ×1 (your biggest cell counts twice) and Parachute ×1 (a fizzle keeps half). 32 cards.
   A FIZZLE: a second cell with a number you already hold. This launch scores 0 (half with the Parachute) and you turn Gremlin.
   A gremlin has ONE jinx a launch: fired at a rocket that burns anyway, it is spent for nothing. Every count it fires or waits.
   GOTCHA: a gremlin whose jinx fizzles a rocket scores +GOTCHA.
   The end: after a launch in which someone reached the Moon (the goal), the highest total wins (a tie flies one more launch).
   A player who leaves keeps their total but sits out; they can't win. One player left ends it.
   No player-visible text here (NAM-NGU D13): log lines are { k: 'moondash.log.<key>', p }. */
(function (root) {
  'use strict';

  function make(E) {
    // the Moon is GOAL away. Everyone flies at once, so the length hardly depends on the table: one goal fits every size
    const DEFAULTS = { goal: 400, countSec: 10 };
    const OPTS_OK = { goal: [250, 400, 550], countSec: [6, 10, 15, 0] };
    const MIN = 2, MAX = 8;
    // the crate (docs/games/moondash.md, "Our numbers")
    const VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
    const COUNTS = [1, 1, 2, 2, 3, 3, 4, 3, 3, 2, 2, 1, 1];
    const COPIES = v => COUNTS[v - 1] || 0;
    const SPECIALS = { boost: 2, sling: 1, chute: 1 };
    const BOOST = 5, GOTCHA = 10;
    const LOCK_MS = 700;            // every pick shows its tick before the reveal (NAM-NGU §5b)
    const FLIP_MS = 1500;           // the cells turn over, then land
    const LIFT_MS = 1700;           // liftoff: the first cells of the launch
    const DONE_MS = 900;            // the last ✓ shows before the next launch
    const NEXT_MS = 15000;          // the launch result waits this long for Next launch

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    function log(s, k, p) { s.log.push({ k: 'moondash.log.' + k, p: p || {} }); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => { const o = Object.assign({}, DEFAULTS, s.mdOpts || {}); Object.keys(OPTS_OK).forEach(k => { if (OPTS_OK[k].indexOf(o[k]) < 0) o[k] = DEFAULTS[k]; }); return o; };
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const stat = (s, n, k, v) => { const st = s.md.stats[n] || (s.md.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const statMax = (s, n, k, v) => { const st = s.md.stats[n] || (s.md.stats[n] = {}); if (!(st[k] >= v)) st[k] = v; };

    function buildCrate() {
      const d = []; let id = 0;
      VALUES.forEach(v => { for (let c = 0; c < COPIES(v); c++) d.push({ id: ++id, k: 'n', v }); });
      Object.keys(SPECIALS).forEach(k => { for (let c = 0; c < SPECIALS[k]; c++) d.push({ id: ++id, k }); });
      return d;
    }
    const CRATE_SIZE = buildCrate().length;
    const NUM_CELLS = COUNTS.reduce((a, b) => a + b, 0);

    /* ---------- a row (one rocket this launch) ---------- */
    const newRow = () => ({ nums: [], boost: 0, sling: false, chute: false, st: 'fly', score: 0, fizzV: null, lost: 0, kept: 0, gotcha: 0, jinxed: 0, spent: false, n: 0, why: null });
    // the launch's distance: cells summed, the biggest once more with the Slingshot, plus the Boosters
    function rawOf(r) {
      const sum = r.nums.reduce((a, c) => a + c, 0);
      return sum + (r.sling && r.nums.length ? Math.max(...r.nums) : 0) + r.boost * BOOST;
    }
    function scoreOf(r) {
      if (r.st === 'out') return 0;
      if (r.st === 'fizz') return r.kept || 0;
      return rawOf(r);
    }
    const flying = s => s.md.order.filter(n => s.md.rows[n].st === 'fly');
    const gremlins = s => s.md.order.filter(n => s.md.rows[n].st === 'fizz' && !byName(s, n).gone);
    const armed = s => gremlins(s).filter(n => !s.md.rows[n].spent);   // a gremlin has one jinx a launch

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < MIN) return 'Moon Dash needs at least ' + MIN + ' players';
      if (ns.length > MAX) return 'Moon Dash is for ' + MIN + '–' + MAX + ' players';
      const o = opts(s);
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = ns.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      const totals = {}; ns.forEach(n => { totals[n] = 0; });
      const goal = o.goal;
      s.md = { goal, countSec: o.countSec, round: 0, count: 0, rows: {}, crates: {}, order: ns.slice(), totals, stage: null, stageAt: 0, deadline: null,
        beat: null, pick: {}, last: null, hist: [], ready: [], stats: {}, winners: [], why: null, seqFlip: 0, tie: false };
      log(s, 'start', { n: ns.length, goal });
      startRound(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.md = null; return E.again(s); }

    function beat(s, now, ms) { const g = s.md; g.beat = { at: now, until: now + ms }; g.deadline = g.beat.until; }
    function startRound(s, now) {
      const g = s.md;
      g.round++; g.count = 0; g.pick = {}; g.ready = []; g.tie = false;
      g.rows = {}; g.crates = {};
      s.players.forEach(p => { g.rows[p.name] = newRow(); g.rows[p.name].cards = []; if (p.gone) g.rows[p.name].st = 'out'; else g.crates[p.name] = shuffle(buildCrate()); });
      log(s, 'round', { round: g.round });
      ev(s, { type: 'round', round: g.round });
      // liftoff: every rocket flips its first cell, together (no decision: a launch always burns once)
      const flips = flying(s).map(n => flipOne(s, n, false, []));
      g.last = { n: ++g.seqFlip, count: 0, lift: true, flips, coasts: [], jinx: {} };
      g.stage = 'flip'; g.stageAt = now;
      ev(s, { type: 'flip', count: 0, lift: true, flips: flips.map(f => ({ who: f.who, k: f.c.k, v: f.c.v, res: f.res })) });
      beat(s, now, LIFT_MS);
    }

    // one cell off a rocket's own crate. forced: a gremlin made a coasting rocket burn; by: the gremlins who jinxed it
    function flipOne(s, who, forced, by) {
      const g = s.md, r = g.rows[who], c = g.crates[who].pop();
      if (!c) { r.st = 'coast'; r.why = 'empty'; r.score = scoreOf(r); return { who, c: { k: 'none' }, res: 'empty', forced, by }; }   // can't happen: 17 different cards at most
      r.cards.push(c); r.n++;
      let res = 'add';
      if (c.k === 'n') {
        if (r.nums.indexOf(c.v) >= 0) {
          const pre = rawOf(r);
          r.st = 'fizz'; r.fizzV = c.v; r.lost = pre; r.kept = r.chute ? Math.floor(pre / 2) : 0; r.score = r.kept;
          res = r.chute ? 'chute' : 'fizz';
          stat(s, who, 'fizzles'); statMax(s, who, 'bigFizz', pre - r.kept);
          if (forced) { stat(s, who, 'gremlined'); by.forEach(b => { g.rows[b].gotcha += GOTCHA; stat(s, b, 'gotchas'); }); }
          log(s, forced ? 'fizzJinx' : r.chute ? 'chute' : 'fizz', { name: who, v: c.v, n: pre, kept: r.kept, by: by.slice() });
        } else r.nums.push(c.v);
      } else if (c.k === 'boost') r.boost++;
      else if (c.k === 'sling') r.sling = true;
      else if (c.k === 'chute') r.chute = true;
      if (r.st === 'fly') r.score = rawOf(r);
      return { who, c: { k: c.k, v: c.v }, res, forced: !!forced, by: by.slice(), score: scoreOf(r) };
    }

    function startCount(s, now) {
      const g = s.md;
      if (!flying(s).length) { endRound(s, now); return; }
      g.count++; g.pick = {}; g.stage = 'count'; g.stageAt = now; g.beat = null;
      g.deadline = g.countSec ? now + g.countSec * 1000 : null;
      ev(s, { type: 'count', count: g.count });
    }
    // who still has to pick this count: every flyer, and every gremlin while there is a rocket to jinx
    function pickers(s) {
      const g = s.md, F = flying(s);
      return F.concat(F.length ? armed(s) : []).filter(n => !byName(s, n).gone);
    }
    function maybeLock(s, now) {
      const g = s.md;
      if (g.stage !== 'count') return;
      if (pickers(s).every(n => g.pick[n] !== undefined)) { g.stage = 'lock'; g.stageAt = now; beat(s, now, LOCK_MS); ev(s, { type: 'lock', count: g.count }); }
    }
    // the reveal: everything at once
    function reveal(s, now) {
      const g = s.md, F = flying(s), jinx = {};
      armed(s).forEach(n => { const to = g.pick[n]; if (to && F.indexOf(to) >= 0) { jinx[n] = to; g.rows[n].spent = true; } });
      const on = {}; Object.keys(jinx).forEach(b => { (on[jinx[b]] = on[jinx[b]] || []).push(b); });
      const flips = [], coasts = [];
      F.forEach(n => {
        const r = g.rows[n], ch = g.pick[n] || 'coast';
        if (ch === 'burn') { flips.push(flipOne(s, n, false, [])); return; }
        if (on[n]) {
          r.jinxed++; stat(s, n, 'jinxed');
          const f = flipOne(s, n, true, on[n]); flips.push(f);
          if (r.st !== 'fly') return;
        }
        r.st = 'coast'; r.why = g.pick[n] === undefined ? 'clock' : null; r.score = scoreOf(r);
        statMax(s, n, 'best', r.score);
        coasts.push({ who: n, n: r.score, jinxed: !!on[n] });
        log(s, on[n] ? 'coastJinx' : 'coast', { name: n, n: r.score });
      });
      Object.keys(jinx).forEach(b => { const hit = flips.some(f => f.forced && f.who === jinx[b] && (f.res === 'fizz' || f.res === 'chute')); if (!hit) stat(s, b, 'whiffs'); });
      g.last = { n: ++g.seqFlip, count: g.count, flips, coasts, jinx, picks: Object.assign({}, g.pick) };
      g.stage = 'flip'; g.stageAt = now;
      ev(s, { type: 'flip', count: g.count, flips: flips.map(f => ({ who: f.who, k: f.c.k, v: f.c.v, res: f.res, forced: f.forced, by: f.by })), coasts: coasts.map(c => c.who), jinx });
      beat(s, now, FLIP_MS);
    }
    function afterBeat(s, now) {
      const g = s.md, st = g.stage; g.beat = null;
      if (st === 'lock') { reveal(s, now); return; }
      if (st === 'flip') { startCount(s, now); return; }
      if (st === 'done') { startRound(s, now); return; }
    }

    function endRound(s, now) {
      const g = s.md;
      g.beat = null; g.pick = {};
      const sc = {}, gain = {};
      s.players.forEach(p => { const r = g.rows[p.name]; r.score = scoreOf(r); sc[p.name] = r.score; gain[p.name] = r.score + r.gotcha; g.totals[p.name] += gain[p.name];
        if (r.st === 'coast') stat(s, p.name, 'coasts'); });
      const best = Math.max(0, ...s.players.filter(p => g.rows[p.name].st === 'coast').map(p => sc[p.name]));
      const top = best > 0 ? s.players.filter(p => g.rows[p.name].st === 'coast' && sc[p.name] === best).map(p => p.name) : [];
      g.hist.push({ round: g.round, scores: sc, gain, gotcha: Object.assign({}, ...s.players.map(p => ({ [p.name]: g.rows[p.name].gotcha }))),
        fizz: s.players.filter(p => g.rows[p.name].st === 'fizz').map(p => p.name), chute: s.players.filter(p => g.rows[p.name].st === 'fizz' && g.rows[p.name].kept > 0).map(p => p.name),
        best, top, counts: g.count, totals: Object.assign({}, g.totals) });
      ev(s, { type: 'roundEnd', round: g.round, top, best });
      s.players.forEach(p => { p.score = g.totals[p.name]; p.chips = p.score; });
      const L = live(s), hi = Math.max(...L.map(p => g.totals[p.name])), lead = L.filter(p => g.totals[p.name] === hi);
      if (hi >= g.goal && lead.length === 1) { finish(s, 'goal', now); return; }
      g.stage = 'result'; g.stageAt = now; g.deadline = now + NEXT_MS; g.ready = [];
      g.tie = hi >= g.goal && lead.length > 1;
    }
    function finish(s, why, now) {
      const g = s.md; g.stage = 'end'; g.beat = null; g.deadline = null; g.why = why; g.stageAt = now || Date.now(); g.pick = {};
      const L = live(s), order = L.slice().sort((a, b) => g.totals[b.name] - g.totals[a.name]);
      g.winners = why === 'goal' && order.length ? [order[0].name] : [];
      let place = 0, prev = null;
      s.players.slice().sort((a, b) => (a.gone - b.gone) || (g.totals[b.name] - g.totals[a.name])).forEach((p, i) => { if (g.totals[p.name] !== prev) { place = i + 1; prev = g.totals[p.name]; } p.place = p.gone ? null : place; p.score = g.totals[p.name]; p.chips = p.score; });
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, g.winners.length ? 'win' : 'ended', { name: g.winners[0] || '', n: g.winners.length ? g.totals[g.winners[0]] : 0 });
      ev(s, { type: 'gameover', winners: g.winners.slice(), why });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.md, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, 'host', now); return null; }
      if (['burn', 'coast', 'jinx', 'next'].indexOf(msg.type) < 0) return 'Not a move';
      if (g.beat) return 'One moment';
      if (msg.type === 'next') {
        if (g.stage !== 'result') return 'Not now';
        if (g.ready.indexOf(name) < 0) { g.ready.push(name); ev(s, { type: 'ready', who: name }); }
        if (live(s).every(q => g.ready.indexOf(q.name) >= 0)) { g.stage = 'done'; beat(s, now, DONE_MS); }
        return null;
      }
      if (g.stage !== 'count') return 'Not now';
      const r = g.rows[name];
      if (g.pick[name] !== undefined) return 'Already locked in';
      if (msg.type === 'jinx') {
        if (r.st !== 'fizz') return 'Only a gremlin jinxes';
        if (r.spent) return 'Your jinx is spent';
        const to = msg.to == null || msg.to === '' ? null : String(msg.to);
        if (to !== null && flying(s).indexOf(to) < 0) return 'Pick a rocket still flying';
        g.pick[name] = to;
      } else {
        if (r.st !== 'fly') return 'You are not flying';
        g.pick[name] = msg.type;
      }
      ev(s, { type: 'locked', who: name });
      maybeLock(s, now);
      return null;
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.md;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) { afterBeat(s, now); return true; }
      if (g.stage === 'count') {
        // at zero: a flyer coasts, a gremlin passes
        pickers(s).forEach(n => { if (g.pick[n] === undefined && g.rows[n].st !== 'fly') g.pick[n] = null; });
        g.stage = 'lock'; g.stageAt = now; beat(s, now, LOCK_MS); ev(s, { type: 'lock', count: g.count, clock: true });
        return true;
      }
      if (g.stage === 'result') { g.stage = 'done'; s.players.forEach(p => { if (!p.gone && g.ready.indexOf(p.name) < 0) g.ready.push(p.name); }); beat(s, now, DONE_MS); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.md && s.md.deadline ? [s.md.deadline] : []);
    function needed(s) {
      const g = s.md; if (!g || s.phase !== 'play' || g.beat) return [];
      if (g.stage === 'count') return pickers(s).filter(n => g.pick[n] === undefined);
      if (g.stage === 'result') return live(s).map(p => p.name).filter(n => g.ready.indexOf(n) < 0);
      return [];
    }

    /* ---------- odds: the chance the next cell fizzles this rocket. Every crate holds the same cards and every flip is public,
       so the odds are everyone's to see; only the order is hidden. ---------- */
    function oddsOf(s, name) {
      const g = s.md, r = g.rows[name], c = g.crates[name] || [];
      if (!r || r.st !== 'fly' || !c.length) return { p: 0, dup: 0, left: c.length };
      const dup = c.filter(x => x.k === 'n' && r.nums.indexOf(x.v) >= 0).length;
      return { p: dup / c.length, dup, left: c.length };
    }

    /* ---------- bots ---------- */
    // a steady personality per name: some burn bolder
    const NERVE = n => { let h = 0; for (const ch of String(n)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return 0.85 + (h % 1000) / 1000 * 0.35; };
    // expected gain of one more cell (what is left in my crate), and what a fizzle costs
    function gainOf(s, name) {
      const g = s.md, r = g.rows[name], c = g.crates[name] || [];
      if (!c.length) return 0;
      let sum = 0;
      c.forEach(x => {
        if (x.k === 'n') { if (r.nums.indexOf(x.v) < 0) sum += x.v + (r.sling && x.v > Math.max(0, ...r.nums) ? x.v - Math.max(0, ...r.nums) : 0); }
        else if (x.k === 'boost') sum += BOOST;
        else if (x.k === 'sling') sum += r.nums.length ? Math.max(...r.nums) : 0;
        else if (x.k === 'chute') sum += rawOf(r) * 0.5 * oddsOf(s, name).p;   // the parachute is worth what it would save
      });
      return sum / c.length;
    }
    function botBurn(s, name, style) {
      const g = s.md, r = g.rows[name];
      const cur = rawOf(r), tot = g.totals[name], o = oddsOf(s, name), p = o.p;
      const loss = r.chute ? cur - Math.floor(cur / 2) : cur;
      if (style && style.n) return r.nums.length < style.n;     // the fairness check's fixed strategies
      if (style && style.s) return cur < style.s;
      // coasting wins the race: coast
      const others = live(s).filter(q => q.name !== name).map(q => g.totals[q.name] + (g.rows[q.name].st === 'coast' ? g.rows[q.name].score : g.rows[q.name].st === 'fly' ? rawOf(g.rows[q.name]) : 0));
      if (tot + cur >= g.goal && tot + cur > Math.max(0, ...others)) return false;
      let nerve = NERVE(name);
      const lead = Math.max(...live(s).map(q => g.totals[q.name]));
      if (tot < lead - 40) nerve *= 1.2;
      if (lead >= g.goal - 40 && tot < lead) nerve *= 1.35;
      // gremlins about: a coast may cost one forced cell; burning now is that much less scary
      const gr = armed(s).length;
      const coastRisk = gr ? Math.min(0.6, gr * 0.15) * p * loss : 0;
      return (1 - p) * gainOf(s, name) * nerve + coastRisk > p * loss;
    }
    // a gremlin fires its one jinx at a rocket that looks ready to coast (big row, bad odds; the leader first), else it waits
    function botJinx(s, name) {
      const g = s.md, F = flying(s).filter(n => n !== name);
      if (!F.length) return null;
      const lead = Math.max(...live(s).map(q => g.totals[q.name]));
      const ripe = F.map(n => { const r = g.rows[n], o = oddsOf(s, n), cur = rawOf(r);
        const coast = o.p * cur > (1 - o.p) * gainOf(s, n);
        return { n, coast, w: o.p * cur * (g.totals[n] >= lead ? 1.4 : 1), p: o.p }; }).filter(x => x.coast && x.p >= 0.18);
      if (!ripe.length || Math.random() < 0.2) return null;
      return ripe.sort((a, b) => b.w - a.w)[0].n;
    }
    function botMove(s, name, style) {
      const g = s.md; if (!g || s.phase !== 'play' || g.beat) return null;
      const p = byName(s, name); if (!p || p.gone) return null;
      if (g.stage === 'count' && g.pick[name] === undefined) {
        const r = g.rows[name];
        if (r.st === 'fly') return { type: botBurn(s, name, style) ? 'burn' : 'coast' };
        if (r.st === 'fizz' && pickers(s).indexOf(name) >= 0) return { type: 'jinx', to: style && style.noJinx ? null : botJinx(s, name) };
      }
      if (g.stage === 'result' && g.ready.indexOf(name) < 0) return { type: 'next' };
      return null;
    }
    // a player who leaves: their rocket coasts now (later launches they sit out); they can't win
    function kick(s, name) {
      const g = s.md, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, 'left', { name });
      if (live(s).length < 2) { finish(s, 'empty', Date.now()); return null; }
      const now = Date.now(), r = g.rows[name];
      if (r.st === 'fly') { r.st = 'coast'; r.score = scoreOf(r); r.why = 'left'; }
      delete g.pick[name];
      if (g.stage === 'result') { if (live(s).every(q => g.ready.indexOf(q.name) >= 0)) { g.stage = 'done'; beat(s, now, DONE_MS); } return null; }
      if (g.stage === 'count') { if (!flying(s).length) endRound(s, now); else maybeLock(s, now); }
      return null;
    }

    /* ---------- view: every row and every flip is public; hidden are the order of the crates and this count's picks
       (only my own pick, and who has locked in, until the reveal) ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.md || { rows: {}, order: [], totals: {}, hist: [], ready: [], stats: {}, winners: [], crates: {}, pick: {} };
      const me = name ? byName(s, name) : null, st = g.stage || null, over = s.phase === 'over', o = opts(s);
      const total = g.beat ? g.beat.until - g.beat.at : st === 'count' ? (g.countSec || 0) * 1000 : st === 'result' ? NEXT_MS : 0;
      const P = s.md ? pickers(s) : [];
      return {
        gameId: 'moondash', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => {
          const r = g.rows[p.name] || newRow();
          const od = s.md && r.st === 'fly' ? oddsOf(s, p.name) : null;
          return { name: p.name, seat: i, gone: !!p.gone, alive: !p.gone, place: p.place, score: p.score, chips: p.chips,
            total: g.totals[p.name] || 0,
            ready: st === 'result' || st === 'done' ? g.ready.indexOf(p.name) >= 0 : false,
            // during a count: has this player locked in (never what they picked)
            picking: st === 'count' && P.indexOf(p.name) >= 0, locked: (st === 'count' || st === 'lock') && g.pick[p.name] !== undefined,
            odds: od ? { p: od.p, dup: od.dup, left: od.left } : null,
            row: { nums: r.nums.slice(), boost: r.boost, sling: r.sling, chute: r.chute, st: r.st, why: r.why, fizzV: r.fizzV, lost: r.lost || 0, kept: r.kept || 0,
              gotcha: r.gotcha || 0, jinxed: r.jinxed || 0, spent: !!r.spent, n: r.n || 0, score: scoreOf(r) } };
        }),
        stage: st, round: g.round || 0, count: g.count || 0, goal: g.goal || o.goal, countSec: g.countSec != null ? g.countSec : o.countSec,
        myPick: me && g.pick && g.pick[name] !== undefined && (st === 'count' || st === 'lock') ? (g.pick[name] === null ? '' : g.pick[name]) : null,
        last: g.last ? JSON.parse(JSON.stringify({ n: g.last.n, count: g.last.count, lift: !!g.last.lift, flips: g.last.flips, coasts: g.last.coasts, jinx: g.last.jinx })) : null,
        tie: !!g.tie, hist: JSON.parse(JSON.stringify(g.hist || [])),
        beat: !!g.beat, beatAgo: g.beat ? now - g.beat.at : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        winners: g.winners || [], why: g.why || null, stats: over ? JSON.parse(JSON.stringify(g.stats)) : {},
        consts: { BOOST, GOTCHA, CRATE: CRATE_SIZE, COUNTS: COUNTS.slice() },
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, MIN, MAX, VALUES, COUNTS, COPIES, SPECIALS, BOOST, GOTCHA, LOCK_MS, FLIP_MS, LIFT_MS, DONE_MS, NEXT_MS,
      CRATE_SIZE, NUM_CELLS, buildCrate, rawOf, scoreOf, oddsOf, gainOf, botBurn, botJinx, NERVE,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.MoonDash = make(root.Engine);
})(this);
