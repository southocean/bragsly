/* High Board: a summer lido diving tower (our take on the push-your-luck card race, mechanics of Flip 7). Pure state machine on
   the room (state in s.hb, lobby options in s.hbOpts). Browser: window.HighBoard = make(window.Engine). Node / server: require(...)(E).
   2–8 players. Design: docs/games/highboard.md.

   A round: everyone climbs their own ladder, in seat order from the seat after the dealer.
     turn    the climber CLIMBS (flips the top card of the shared deck) or DIVES (banks this round's height). With no rungs yet
             you must climb. Clock turnSec (lobby; 0 = off): at zero you dive (you climb if you have no rungs).
     beat    every flipped card is a moment to watch (FLIP_MS): moves are refused, due() reports its end, then the game goes on.
     target  a Whistle, a Splash or a spare Ring was flipped: the flipper picks who gets it (the same clock; at zero the bot pick).
     result  the round is scored; Next round from everyone (a ✓ each, then DONE_MS), or NEXT_MS runs out.
   The cards (our numbers, not Flip 7's): rungs 1–12, ceil(v/2) copies of v (42 cards), and 11 specials:
     +3 ×2 and +5 ×2 (style points), Twist ×1 (doubles your rungs), Ring ×2 (a rubber ring: saves one belly flop; one each,
     a second goes to a climber without one, or is lost), Whistle ×2 (the picked climber must dive now), Splash ×2 (the picked
     climber flips two cards, one after the other; a Whistle or Splash turned up meanwhile waits until the two are done).
   A BELLY FLOP: a rung you already hold. This round scores 0. SIX different rungs: the TOP BOARD, +TOP_BONUS, and the round
   ends for everyone at once (everyone still climbing dives with what they have).
   THE TWIST, GOLD: the best dive of the round (the highest round score above 0; ties share) earns +GOLD. You race the others'
   dives, not just the deck: the last climber knows exactly what to beat.
   The end: after a round in which someone reached the goal, the highest total wins (a tie at the top climbs one more round).
   A player who leaves keeps their total but sits out; they can't win. One player left ends it.
   No player-visible text here (NAM-NGU D13): log lines are { k: 'highboard.log.<key>', p }. */
(function (root) {
  'use strict';

  function make(E) {
    // goal 0 = Auto: scaled by the table so every game stays inside about 15 minutes (docs/games/highboard.md, Our numbers)
    const DEFAULTS = { goal: 0, turnSec: 15 };
    const OPTS_OK = { goal: [0, 100, 150, 180], turnSec: [10, 15, 20, 0] };
    const autoGoal = n => (n >= 7 ? 120 : 150);
    const MIN = 2, MAX = 8;
    const TOP_N = 6, TOP_BONUS = 12, GOLD = 8;
    // the deck (docs/games/highboard.md, "Our numbers")
    const COPIES = v => Math.ceil(v / 2);
    const SPECIALS = { plus3: 2, plus5: 2, dbl: 1, ring: 2, whistle: 2, splash: 2 };
    const PLUS = { plus3: 3, plus5: 5 };
    const SPLASH_N = 2;
    const FLIP_MS = 1300;           // a flipped card turns over, then lands
    const DONE_MS = 900;            // the last ✓ shows before the next round (NAM-NGU §5b)
    const NEXT_MS = 15000;          // the round result waits this long for Next round
    const PICK_SEC = 15;            // a target pick when the turn clock is off

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    function log(s, k, p) { s.log.push({ k: 'highboard.log.' + k, p: p || {} }); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => { const o = Object.assign({}, DEFAULTS, s.hbOpts || {}); Object.keys(OPTS_OK).forEach(k => { if (OPTS_OK[k].indexOf(o[k]) < 0) o[k] = DEFAULTS[k]; }); return o; };
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const stat = (s, n, k, v) => { const st = s.hb.stats[n] || (s.hb.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const statMax = (s, n, k, v) => { const st = s.hb.stats[n] || (s.hb.stats[n] = {}); if (!(st[k] >= v)) st[k] = v; };
    const clockMs = s => opts(s).turnSec * 1000;

    function buildDeck() {
      const d = []; let id = 0;
      for (let v = 1; v <= 12; v++) for (let c = 0; c < COPIES(v); c++) d.push({ id: ++id, k: 'n', v });
      Object.keys(SPECIALS).forEach(k => { for (let c = 0; c < SPECIALS[k]; c++) d.push({ id: ++id, k }); });
      return d;
    }
    const DECK_SIZE = buildDeck().length;

    /* ---------- a row (one player's ladder this round) ---------- */
    const newRow = () => ({ nums: [], bonus: [], dbl: false, ring: false, st: 'in', score: 0, why: null, flopV: null });
    const uniq = r => r.nums.length;   // rungs are always different (a repeat is a flop or a save)
    function scoreOf(r) {
      if (r.st === 'flop' || r.st === 'out') return 0;
      const sum = r.nums.reduce((a, c) => a + c, 0) * (r.dbl ? 2 : 1);
      return sum + r.bonus.reduce((a, k) => a + (PLUS[k] || 0), 0) + (r.st === 'top' ? TOP_BONUS : 0);
    }
    const climbing = s => s.hb.order.filter(n => s.hb.rows[n].st === 'in');

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < MIN) return 'High Board needs at least ' + MIN + ' players';
      if (ns.length > MAX) return 'High Board is for ' + MIN + '–' + MAX + ' players';
      const o = opts(s);
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = ns.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      const totals = {}; ns.forEach(n => { totals[n] = 0; });
      const goal = o.goal || autoGoal(ns.length);
      s.hb = { goal, turnSec: o.turnSec, round: 0, dealer: -1, deck: shuffle(buildDeck()), disc: [], rows: {}, order: [], turn: null, tIdx: -1,
        stage: null, stageAt: 0, deadline: null, beat: null, last: null, pick: null, splash: null, queue: [], totals, hist: [], ready: [],
        stats: {}, winners: [], why: null, seqFlip: 0 };
      log(s, 'start', { n: ns.length, goal });
      startRound(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.hb = null; return E.again(s); }

    function draw(s) {
      const g = s.hb;
      if (!g.deck.length) { g.deck = shuffle(g.disc); g.disc = []; ev(s, { type: 'reshuffle', n: g.deck.length }); log(s, 'reshuffle', { n: g.deck.length }); }
      return g.deck.pop() || null;
    }
    function startRound(s, now) {
      const g = s.hb, k = s.players.length;
      // last round's cards go to the discard (they come back only when the deck runs out)
      Object.keys(g.rows).forEach(n => { const r = g.rows[n]; (r.cards || []).forEach(c => g.disc.push(c)); });
      g.round++;
      let d = (g.dealer + 1) % k; for (let j = 0; j < k && s.players[d].gone; j++) d = (d + 1) % k;
      g.dealer = d;
      g.order = []; for (let j = 1; j <= k; j++) { const p = s.players[(d + j) % k]; if (!p.gone) g.order.push(p.name); }
      g.rows = {}; s.players.forEach(p => { g.rows[p.name] = newRow(); g.rows[p.name].cards = []; if (p.gone) g.rows[p.name].st = 'out'; });
      g.last = null; g.pick = null; g.splash = null; g.queue = []; g.ready = []; g.beat = null; g.gold = [];
      log(s, 'round', { round: g.round, dealer: s.players[d].name });
      ev(s, { type: 'round', round: g.round, dealer: s.players[d].name });
      g.tIdx = -1; nextTurn(s, now);
    }
    function setTurn(s, name, now) {
      const g = s.hb; g.turn = name; g.tIdx = g.order.indexOf(name);
      g.stage = 'turn'; g.stageAt = now; g.deadline = g.turnSec ? now + clockMs(s) : null;
      ev(s, { type: 'turn', who: name });
    }
    function nextTurn(s, now) {
      const g = s.hb, n = g.order.length;
      for (let j = 1; j <= n; j++) { const nm = g.order[(g.tIdx + j + n) % n]; if (g.rows[nm].st === 'in') { setTurn(s, nm, now); return; } }
      endRound(s, now);
    }
    function beat(s, now, ms) { const g = s.hb; g.beat = { at: now, until: now + ms }; g.deadline = g.beat.until; }

    // flip the top card for `who` (a climb, or a card of a Splash). The result is applied at once; the beat lets it be seen.
    function flip(s, who, now, by) {
      const g = s.hb, r = g.rows[who], shuf = !g.deck.length && g.disc.length, c = draw(s);
      if (!c) { endRound(s, now); return; }   // can't happen with 53 cards and 8 rows of at most 6 rungs; never stall
      r.cards.push(c);
      let res = 'add', pend = null;
      if (c.k === 'n') {
        if (r.nums.indexOf(c.v) >= 0) {
          if (r.ring) { r.ring = false; res = 'saved'; stat(s, who, 'saved'); log(s, 'saved', { name: who, v: c.v }); }
          else { r.st = 'flop'; r.flopV = c.v; r.lost = scoreOf(Object.assign({}, r, { st: 'in' })); res = 'flop'; stat(s, who, 'flops'); statMax(s, who, 'bigFlop', r.lost); log(s, 'flop', { name: who, v: c.v, n: r.lost }); }
        } else {
          r.nums.push(c.v);
          if (uniq(r) >= TOP_N) { r.st = 'top'; r.score = scoreOf(r); res = 'top'; stat(s, who, 'tops'); log(s, 'top', { name: who }); }
        }
      } else if (c.k === 'plus3' || c.k === 'plus5') r.bonus.push(c.k);
      else if (c.k === 'dbl') r.dbl = true;
      else if (c.k === 'ring') {
        if (!r.ring) r.ring = true;
        else { const to = ringTargets(s, who); if (to.length) { pend = { who, card: 'ring' }; res = 'give'; } else res = 'lost'; }
      } else if (c.k === 'whistle' || c.k === 'splash') {
        if (g.splash && g.splash.who === who) { g.queue.push(c.k); res = 'wait'; }
        else { pend = { who, card: c.k }; res = 'pick'; }
      }
      if (r.st !== 'in' && g.splash && g.splash.who === who) { g.splash = null; g.queue = []; }
      if (g.splash && g.splash.who === who) g.splash.left--;
      g.pick = pend;
      g.last = { who, c: { k: c.k, v: c.v }, res, by: by || null, n: ++g.seqFlip, score: scoreOf(r) };
      if (shuf) g.last.shuf = g.deck.length + 1;   // this card came off a reshuffled deck: the screens say so
      g.stage = 'flip'; g.stageAt = now;
      ev(s, { type: 'flip', who, k: c.k, v: c.v, res, by: by || null });
      beat(s, now, FLIP_MS);
    }
    function ringTargets(s, who) { const g = s.hb; return climbing(s).filter(n => n !== who && !g.rows[n].ring); }
    const targetsOf = (s, pick) => (pick.card === 'ring' ? ringTargets(s, pick.who) : climbing(s));

    function afterBeat(s, now) {
      const g = s.hb; g.beat = null;
      if (g.last && g.last.res === 'top') { endRound(s, now); return; }
      if (g.pick) {
        const T = targetsOf(s, g.pick);
        if (!T.length) { g.pick = null; return afterBeat(s, now); }
        if (T.length === 1) { applyTarget(s, g.pick.who, T[0], now); return; }
        g.stage = 'target'; g.stageAt = now; g.deadline = now + (g.turnSec ? clockMs(s) : PICK_SEC * 1000);
        ev(s, { type: 'pick', who: g.pick.who, card: g.pick.card });
        return;
      }
      if (g.splash) {
        const sp = g.splash;
        if (g.rows[sp.who].st === 'in' && sp.left > 0) { flip(s, sp.who, now, sp.by); return; }
        g.splash = null;
      }
      // a Whistle or Splash turned up during a Splash: now the splashed climber plays it (if still climbing)
      if (g.queue.length && g.last && g.rows[g.last.who] && g.rows[g.last.who].st === 'in') {
        const k = g.queue.shift(); g.pick = { who: g.last.who, card: k };
        return afterBeat(s, now);
      }
      g.queue = [];
      nextTurn(s, now);
    }
    function applyTarget(s, by, to, now) {
      const g = s.hb, card = g.pick.card; g.pick = null;
      if (card === 'ring') { g.rows[to].ring = true; stat(s, by, 'gave'); log(s, 'ring', { name: by, to }); ev(s, { type: 'ring', by, who: to }); return afterBeat(s, now); }
      if (card === 'whistle') {
        const r = g.rows[to]; r.st = 'dove'; r.why = 'whistle'; r.score = scoreOf(r);
        stat(s, by, 'whistles'); log(s, 'whistle', { name: by, to, n: r.score }); ev(s, { type: 'whistle', by, who: to, n: r.score });
        g.last = Object.assign({}, g.last, { tgt: to, act: 'whistle' });
        g.stage = 'flip'; g.stageAt = now; beat(s, now, FLIP_MS * 0.7);
        return;
      }
      // splash: the target flips two, one after the other
      stat(s, by, 'splashes'); log(s, 'splash', { name: by, to }); ev(s, { type: 'splash', by, who: to });
      g.splash = { who: to, left: SPLASH_N, by };
      flip(s, to, now, by);
    }
    function dive(s, name, now, auto) {
      const g = s.hb, r = g.rows[name]; r.st = 'dove'; r.score = scoreOf(r); r.why = auto ? 'clock' : null;
      statMax(s, name, 'bestDive', r.score);
      log(s, 'dive', { name, n: r.score }); ev(s, { type: 'dive', who: name, n: r.score });
      nextTurn(s, now);
    }
    function endRound(s, now) {
      const g = s.hb;
      g.beat = null; g.pick = null; g.splash = null; g.queue = [];
      s.players.forEach(p => { const r = g.rows[p.name]; if (r.st === 'in') { r.st = 'dove'; r.why = 'top'; } r.score = scoreOf(r); if (r.st !== 'flop' && r.st !== 'out') statMax(s, p.name, 'bestDive', r.score); });
      const sc = {}; s.players.forEach(p => { sc[p.name] = g.rows[p.name].score; });
      const best = Math.max(0, ...Object.values(sc));
      g.gold = best > 0 ? s.players.filter(p => sc[p.name] === best).map(p => p.name) : [];
      const gain = {}; s.players.forEach(p => { gain[p.name] = sc[p.name] + (g.gold.indexOf(p.name) >= 0 ? GOLD : 0); g.totals[p.name] += gain[p.name]; });
      g.gold.forEach(n => stat(s, n, 'golds'));
      const top = s.players.filter(p => g.rows[p.name].st === 'top').map(p => p.name);
      g.hist.push({ round: g.round, scores: sc, gain, gold: g.gold.slice(), top, flops: s.players.filter(p => g.rows[p.name].st === 'flop').map(p => p.name), totals: Object.assign({}, g.totals) });
      if (g.gold.length) log(s, 'gold', { names: g.gold.slice(), n: best });
      ev(s, { type: 'roundEnd', round: g.round, gold: g.gold.slice(), best, top });
      s.players.forEach(p => { p.score = g.totals[p.name]; p.chips = p.score; });
      g.turn = null;
      // the end: someone reached the goal and one player (still here) leads alone
      const L = live(s), hi = Math.max(...L.map(p => g.totals[p.name])), lead = L.filter(p => g.totals[p.name] === hi);
      if (hi >= g.goal && lead.length === 1) { finish(s, 'goal', now); return; }
      g.stage = 'result'; g.stageAt = now; g.deadline = now + NEXT_MS; g.ready = [];
      g.tie = hi >= g.goal && lead.length > 1;
    }
    function finish(s, why, now) {
      const g = s.hb; g.stage = 'end'; g.beat = null; g.deadline = null; g.why = why; g.stageAt = now || Date.now(); g.turn = null; g.pick = null; g.splash = null;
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
      const g = s.hb, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, 'host', now); return null; }
      if (['climb', 'dive', 'target', 'next'].indexOf(msg.type) < 0) return 'Not a move';
      if (g.beat) return 'One moment';
      if (msg.type === 'next') {
        if (g.stage !== 'result') return 'Not now';
        if (g.ready.indexOf(name) < 0) { g.ready.push(name); ev(s, { type: 'ready', who: name }); }
        if (live(s).every(q => g.ready.indexOf(q.name) >= 0)) { g.stage = 'done'; beat(s, now, DONE_MS); }
        return null;
      }
      if (msg.type === 'target') {
        if (g.stage !== 'target' || !g.pick || g.pick.who !== name) return 'Not your pick';
        if (targetsOf(s, g.pick).indexOf(msg.to) < 0) return 'Pick a climber';
        applyTarget(s, name, msg.to, now); return null;
      }
      if (g.stage !== 'turn' || g.turn !== name) return 'Not your turn';
      if (msg.type === 'dive') { if (!g.rows[name].nums.length && !g.rows[name].bonus.length && !g.rows[name].dbl) return 'Climb first'; dive(s, name, now, false); return null; }
      flip(s, name, now, null); return null;
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.hb;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) {
        const was = g.stage;
        if (was === 'done') { startRound(s, now); return true; }
        afterBeat(s, now); return true;
      }
      if (g.stage === 'turn') { const r = g.rows[g.turn]; if (r.nums.length || r.bonus.length || r.dbl) dive(s, g.turn, now, true); else flip(s, g.turn, now, null); return true; }
      if (g.stage === 'target') { const to = botTarget(s, g.pick.who, g.pick.card); applyTarget(s, g.pick.who, to, now); return true; }
      if (g.stage === 'result') { g.stage = 'done'; s.players.forEach(p => { if (!p.gone && g.ready.indexOf(p.name) < 0) g.ready.push(p.name); }); beat(s, now, DONE_MS); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.hb && s.hb.deadline ? [s.hb.deadline] : []);
    function needed(s) {
      const g = s.hb; if (!g || s.phase !== 'play' || g.beat) return [];
      if (g.stage === 'turn') return [g.turn];
      if (g.stage === 'target') return [g.pick.who];
      if (g.stage === 'result') return live(s).map(p => p.name).filter(n => g.ready.indexOf(n) < 0);
      return [];
    }

    /* ---------- odds: the chance the next card is a belly flop for this climber (every flip is public) ---------- */
    function oddsOf(s, name) {
      const g = s.hb, r = g.rows[name]; if (!r || r.st !== 'in' || !g.deck.length) return { p: 0, dup: 0, deck: g.deck.length };
      // the deck's make-up is public: everything not on a row this round and not in the discard pile
      const dup = g.deck.filter(c => c.k === 'n' && r.nums.indexOf(c.v) >= 0).length;
      return { p: dup / g.deck.length, dup, deck: g.deck.length };
    }

    /* ---------- bots ---------- */
    // expected value with a steady personality: climb while (1 − p) × gain × nerve > p × what I'd lose
    const NERVE = n => { let h = 0; for (const ch of String(n)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return 0.8 + (h % 1000) / 1000 * 0.45; };
    function botClimb(s, name) {
      const g = s.hb, r = g.rows[name];
      if (!r.nums.length && !r.bonus.length && !r.dbl) return true;
      const cur = scoreOf(r), tot = g.totals[name];
      // banking wins the game: dive
      const others = live(s).filter(p => p.name !== name).map(p => g.totals[p.name] + (g.rows[p.name].st === 'in' || g.rows[p.name].st === 'dove' ? g.rows[p.name].score || scoreOf(g.rows[p.name]) : 0));
      if (tot + cur >= g.goal && tot + cur > Math.max(0, ...others) + 4) return false;
      if (r.ring) return Math.random() < 0.97;
      const o = oddsOf(s, name), p = o.p;
      const safe = g.deck.filter(c => c.k === 'n' && r.nums.indexOf(c.v) < 0);
      let gain = safe.length ? safe.reduce((a, c) => a + c.v, 0) / safe.length * (r.dbl ? 2 : 1) : 4;
      if (uniq(r) === TOP_N - 1) gain += TOP_BONUS;
      let nerve = NERVE(name);
      const lead = Math.max(...live(s).map(q => g.totals[q.name]));
      if (tot < lead - 30) nerve *= 1.25;
      if (lead >= g.goal - 25 && tot < lead) nerve *= 1.3;
      // GOLD: the best dive so far this round
      const banked = Math.max(0, ...g.order.filter(n => n !== name && (g.rows[n].st === 'dove' || g.rows[n].st === 'top')).map(n => g.rows[n].score));
      const still = climbing(s).filter(n => n !== name).length;
      if (banked > cur && banked - cur < gain * 1.6) gain += GOLD * 0.8;
      if (cur > banked && !still) nerve *= 0.6;   // nobody left to beat me: the gold is mine, dive
      return (1 - p) * gain * nerve > p * cur;
    }
    function botTarget(s, who, card) {
      const g = s.hb, T = targetsOf(s, { who, card });
      if (!T.length) return who;
      const sc = n => scoreOf(g.rows[n]);
      if (card === 'ring') return T.slice().sort((a, b) => g.totals[a] - g.totals[b])[0];   // the one furthest behind
      if (card === 'whistle') {
        const me = g.rows[who];
        if (T.indexOf(who) >= 0 && me.st === 'in' && sc(who) >= 18 && oddsOf(s, who).p >= 0.2) return who;   // freeze my own good row
        const R = T.filter(n => n !== who); if (!R.length) return who;
        // stop a rival with a small row (the leader first)
        return R.slice().sort((a, b) => (sc(a) - g.totals[a] * 0.15) - (sc(b) - g.totals[b] * 0.15))[0];
      }
      // splash: the rival with most to lose
      const R = T.filter(n => n !== who); if (!R.length) return who;
      return R.slice().sort((a, b) => sc(b) * (0.5 + oddsOf(s, b).p) - sc(a) * (0.5 + oddsOf(s, a).p))[0];
    }
    function botMove(s, name) {
      const g = s.hb; if (!g || s.phase !== 'play' || g.beat) return null;
      const p = byName(s, name); if (!p || p.gone) return null;
      if (g.stage === 'turn' && g.turn === name) return { type: botClimb(s, name) ? 'climb' : 'dive' };
      if (g.stage === 'target' && g.pick && g.pick.who === name) return { type: 'target', to: botTarget(s, name, g.pick.card) };
      if (g.stage === 'result' && g.ready.indexOf(name) < 0) return { type: 'next' };
      return null;
    }
    // a player who leaves: they dive now if climbing (or the pick is made for them); later rounds they sit out; they can't win
    function kick(s, name) {
      const g = s.hb, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, 'left', { name });
      if (live(s).length < 2) { finish(s, 'empty', Date.now()); return null; }
      const now = Date.now(), r = g.rows[name];
      if (g.stage === 'result' || g.stage === 'done') {
        if (g.stage === 'result' && live(s).every(q => g.ready.indexOf(q.name) >= 0)) { g.stage = 'done'; beat(s, now, DONE_MS); }
        return null;
      }
      if (g.beat) { if (r.st === 'in') { r.st = 'dove'; r.score = scoreOf(r); r.why = 'left'; } if (g.splash && g.splash.who === name) { g.splash = null; g.queue = []; } return null; }
      if (g.stage === 'target' && g.pick && g.pick.who === name) { applyTarget(s, name, botTarget(s, name, g.pick.card), now); if (r.st === 'in') { r.st = 'dove'; r.score = scoreOf(r); r.why = 'left'; } return null; }
      if (r.st === 'in') { r.st = 'dove'; r.score = scoreOf(r); r.why = 'left'; }
      if (g.stage === 'turn' && g.turn === name) nextTurn(s, now);
      else if (g.stage === 'target' && !targetsOf(s, g.pick).length) { g.pick = null; afterBeat(s, now); }
      return null;
    }

    /* ---------- view: everything is public except the order of the deck ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.hb || { rows: {}, order: [], totals: {}, hist: [], ready: [], stats: {}, winners: [], deck: [], disc: [] };
      const me = name ? byName(s, name) : null, st = g.stage || null, over = s.phase === 'over', o = opts(s);
      const total = g.beat ? (st === 'done' ? DONE_MS : g.beat.until - g.beat.at) : st === 'turn' ? clockMs(s) : st === 'target' ? (g.turnSec ? clockMs(s) : PICK_SEC * 1000) : st === 'result' ? NEXT_MS : 0;
      const odds = g.turn && st === 'turn' && s.hb ? oddsOf(s, g.turn) : null;
      return {
        gameId: 'highboard', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => {
          const r = g.rows[p.name] || newRow();
          return { name: p.name, seat: i, gone: !!p.gone, alive: !p.gone, place: p.place, score: p.score, chips: p.chips,
            total: g.totals[p.name] || 0, dealer: s.hb ? s.players[g.dealer] && s.players[g.dealer].name === p.name : false,
            ready: st === 'result' || st === 'done' ? g.ready.indexOf(p.name) >= 0 : false,
            row: { nums: r.nums.slice(), bonus: r.bonus.slice(), dbl: r.dbl, ring: r.ring, st: r.st, why: r.why, flopV: r.flopV, lost: r.lost || 0, score: scoreOf(r) } };
        }),
        stage: st, round: g.round || 0, goal: g.goal || o.goal || autoGoal(E.seatOrder(s).length), turnSec: g.turnSec != null ? g.turnSec : o.turnSec, turn: g.turn || null,
        order: (g.order || []).slice(), dealer: s.hb && s.players[g.dealer] ? s.players[g.dealer].name : null,
        deck: (g.deck || []).length, disc: (g.disc || []).length, deckSize: DECK_SIZE, odds: odds ? { p: odds.p, dup: odds.dup } : null,
        last: g.last ? JSON.parse(JSON.stringify(g.last)) : null, pick: g.pick && st === 'target' ? { who: g.pick.who, card: g.pick.card, to: targetsOf(s, g.pick) } : null,
        splash: g.splash ? { who: g.splash.who, left: g.splash.left, by: g.splash.by } : null, queue: (g.queue || []).slice(),
        gold: (g.gold || []).slice(), tie: !!g.tie, hist: JSON.parse(JSON.stringify(g.hist || [])),
        beat: !!g.beat, beatAgo: g.beat ? now - g.beat.at : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        winners: g.winners || [], why: g.why || null, stats: over ? JSON.parse(JSON.stringify(g.stats)) : {},
        consts: { TOP_N, TOP_BONUS, GOLD, SPLASH_N },
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, autoGoal, MIN, MAX, TOP_N, TOP_BONUS, GOLD, COPIES, SPECIALS, PLUS, SPLASH_N, FLIP_MS, DONE_MS, NEXT_MS, PICK_SEC, DECK_SIZE,
      buildDeck, scoreOf, oddsOf, botClimb, botTarget, NERVE,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.HighBoard = make(root.Engine);
})(this);
