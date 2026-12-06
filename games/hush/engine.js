/* Hush: the silent flight (our take on the silent co-op sync genre, mechanics of The Mind). Pure state machine on the room
   (state in s.hu, lobby options in s.huOpts). Browser: window.Hush = make(window.Engine). Node / server: require(...)(E).

   A flock of cranes flies south in silence. Every leg of the journey, each player is dealt secret numbers from 1 to 90 (TOP) and the
   whole table must lay them onto one shared line, the sky, in rising order: no talking, no turns, no clock. Co-op: the table
   wins or loses together.

   A leg:
     ready   the cards are dealt (each phone sees only its own). Everyone taps Ready (the ritual), or READY_MS runs out.
     count   a 3·2·1 (COUNT_MS), then the leg flies.
     play    anyone may lay their LOWEST card at any moment. A card laid while somebody still holds a lower one is a Squawk:
             one feather (life) is lost and every lower card still held falls out, face up. At 0 feathers the flight is over.
             Fairness (the server's receive time decides the order, with lag credit and a tie rule; see play()):
               - a card that lands with nobody holding a lower one is clean at once (no waiting, nothing to settle);
               - a card that lands over a lower held card opens a short, unseen wobble (LAG_MS + TIE_MS after it landed). If
                 the lower card arrives in it and its own phone says it was tapped no later than TIE_MS after the card above
                 (both hands hit the pile together; nobody reacts in 200 ms), it slips under: Crossed wings, no Squawk.
               - otherwise the wobble ends in a Squawk.
             Tailwind (the shared star): anyone holding cards may raise for it; when every player still holding cards has
             raised, it blows: one tailwind is spent and everyone drops their lowest card face up (the sky's top stays).
             The drift net (silence is the game, so no turn clock): after DRIFT_MS without a landed card the lowest card on
             the whole table lays itself (always safe, it never costs a feather), so a sleeping table can't stall.
     break   a beat after a Squawk (BREAK_MS); wind: a beat after a Tailwind (WIND_MS). Then play resumes, or the leg is clear.
     clear   the leg is flown (CLEAR_MS): its reward lands (a feather or a tailwind on some legs), then the next leg is dealt.
   Win: clear the last leg (the Winter Lake). Lose: the last feather goes. The score is how far the flock got.

   THE TWIST (the Lift): online, The Mind loses its soul, the hand hovering over the pile that the whole table can see. Here a
   finger down on your card lifts your crane's wings on every screen (not your number, only that you're about to fly); slide
   back to settle, release to the sky to lay it. Cranes about to fly see each other and can yield ("after you"). Bots lift
   before they lay (so a table with bots still shows it) but don't yield by default: the sim shows a pure timing bot gains
   nothing from a lift (BOT.yield measures it); the lift is for people reading people.

   Leavers keep their seat; a bot lays their cards with human timing (it waits roughly in proportion to the gap). Bot seats
   (claims "bot:…"), away players (s.away) and leavers are played by tick() at their planned moments (due() reports them).
   No player-visible text here (NAM-NGU D13): log lines are { k: 'hush.log.<key>', p } and places are keys (strings.js). */
(function (root) {
  'use strict';

  // the route: place keys (strings: place.<key>), one per leg; the last is always the Winter Lake
  const ROUTES = {
    7: ['birch', 'heath', 'ferry', 'mill', 'gorge', 'delta', 'lake'],
    11: ['birch', 'reeds', 'heath', 'ferry', 'mill', 'salt', 'bridge', 'gorge', 'vines', 'delta', 'lake']
  };

  function make(E) {
    // our own numbers (docs/games/hush.md "Numbers"): cards 1–90, journeys of 7 or 11 legs, caps 6 feathers and 2 tailwinds
    const DEFAULTS = { legs: 7, lift: 1 };
    const OPTS_OK = { legs: [7, 11], lift: [1, 0] };
    const LONG = OPTS_OK.legs[1];
    const MIN_P = 2, MAX_P = 8, TOP = 90;
    const READY_MS = 10000;        // the ritual: everyone taps Ready, or this runs out
    const COUNT_MS = 2400;         // 3·2·1
    const BREAK_MS = 2800;         // the Squawk beat: the fallen cards fly out, named
    const WIND_MS = 2200;          // the Tailwind beat: everyone's lowest blows away
    const CLEAR_MS = 3200;         // the leg is flown, its reward lands
    const LAG_MS = 600;            // the most a phone's own clock can win back from the server's receive time
    const TIE_MS = 200;            // two taps this close are simultaneous: nobody reacts that fast
    const DRIFT_WARN = 30000, DRIFT_MS = 50000;   // the drift net: a chip after 30 s of silence, the table's lowest lays itself at 50 s
    const LIFT_MAX = 8000;         // a lift older than this reads as settled (a phone that dropped mid-hold)
    const MAX_LIVES = 7, MAX_WINDS = 2, WINDS0 = 0;   // no tailwind to start: the first is earned on the way
    // the long journey (the hard mode): extra feathers to start, by table size, and its last legs a little lighter (tuned in
    // the sim to about 12–20% bot wins at every size; pass 2)
    const LONG_LIVES = { 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3, 8: 2 };
    const LONG_SOFT = { from: 8, k: { 2: 0.6, 3: 0.5, 4: 0.75, 5: 0.5, 6: 0.5, 7: 0.5, 8: 0.5 }, density: { 5: 2.0 } };   // 5 was the long journey's dip
    // cards in the air per leg: about DENSITY × leg in all, at least one each. Difficulty is about how many neighbours on the
    // number line sit in different hands, which grows with the table: so big tables hold fewer cards each (tuned in the sim)
    const DENSITY = { 2: 2.75, 3: 2.3, 4: 2.0, 5: 2.25, 6: 2.0, 7: 1.85, 8: 1.5 };
    // on the long journey the deal grows more slowly from leg LONG_SOFT.from on (k a leg instead of 1): never fewer than the leg before
    const effLeg = (leg, n, legs) => legs === OPTS_OK.legs[1] && leg >= LONG_SOFT.from ? LONG_SOFT.from - 1 + (leg - LONG_SOFT.from + 1) * LONG_SOFT.k[n] : leg;
    const cardsFor = (leg, n, legs) => Math.max(n, Math.round(effLeg(leg, n, legs) * ((legs === OPTS_OK.legs[1] && LONG_SOFT.density[n]) || DENSITY[n])));
    // feathers to start, by table size; one tailwind
    const LIVES = { 2: 3, 3: 3, 4: 3, 5: 4, 6: 4, 7: 4, 8: 4 };
    // rewards for clearing a leg (not the last): t = a tailwind, f = a feather
    const REWARDS = { 7: { 1: 'f', 4: 't' }, 11: { 1: 'f', 4: 't', 7: 'f', 10: 't' } };
    // bots: wait base + per × gap (ms), × lognormal noise; a per-bot tempo; lift lead; yield to an earlier lift
    const BOT = { base: 900, per: 230, sigma: 0.2, tempo: 0.08, react: 250, lead: [450, 1100], yieldWin: 1200, yieldBy: 900, yield: false,
      ready: [600, 2200], agree: [700, 1900], agreeP: 0.92, windEach: 4 };

    const rnd = n => Math.floor(Math.random() * n);
    const between = (a, b) => a + Math.random() * (b - a);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    function log(s, k, p) { s.log.push({ k: 'hush.log.' + k, p: p || {} }); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => { const o = Object.assign({}, DEFAULTS, s.huOpts || {}); Object.keys(OPTS_OK).forEach(k => { if (OPTS_OK[k].indexOf(o[k]) < 0) o[k] = DEFAULTS[k]; }); return o; };
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const stat = (s, n, k, v) => { const st = s.hu.stats[n] || (s.hu.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const auto = (s, n) => /^bot:/.test(String((s.claims || {})[n] || '')) || !!(s.away && s.away[n]) || !!(byName(s, n) || {}).gone;
    const topOf = g => (g.pile.length ? g.pile[g.pile.length - 1].c : 0);
    const held = g => Object.keys(g.hands).reduce((a, n) => a + g.hands[n].length, 0);
    const holders = s => s.players.filter(p => s.hu.hands[p.name] && s.hu.hands[p.name].length).map(p => p.name);
    const lowestHeld = g => { let m = Infinity, who = null; Object.keys(g.hands).forEach(n => { const h = g.hands[n]; if (h.length && h[0] < m) { m = h[0]; who = n; } }); return who ? { c: m, who } : null; };
    const anyBelow = (g, c) => Object.keys(g.hands).some(n => g.hands[n].length && g.hands[n][0] < c);
    const z = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < MIN_P) return 'Hush needs at least ' + MIN_P + ' players';
      if (names.length > MAX_P) return 'Hush is for ' + MIN_P + '–' + MAX_P + ' players';
      const o = opts(s);
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      const tempo = {}; names.forEach(nm => { tempo[nm] = 1 + (Math.random() * 2 - 1) * BOT.tempo; });
      const n = names.length;
      s.hu = { legs: o.legs, route: ROUTES[o.legs].slice(), lift: !!o.lift, leg: 0, each: 0, cards: 0, odd: 0, stage: null, stageAt: 0, deadline: null,
        lives: LIVES[n] + (o.legs === LONG ? LONG_LIVES[n] : 0), winds: WINDS0, hands: {}, dealt: {}, pile: [], fell: [], v: 0, vAt: {}, lastAt: 0, wob: null,
        lifts: {}, raise: {}, ready: [], big: null, plan: {}, wplan: {}, rplan: {}, tempo, res: null, legHist: [], squawks: 0, crossed: 0,
        stats: {}, closest: [], won: false, why: null, progress: 0, record: null, clock: 0 };
      log(s, 'start', { n, legs: o.legs });
      deal(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.hu = null; return E.again(s); }

    /* ---------- the flow ---------- */
    function deal(s, now) {
      const g = s.hu, all = s.players;
      g.leg++; const n = all.length; g.cards = cardsFor(g.leg, n, g.legs); g.each = Math.floor(g.cards / n);
      const deck = shuffle(Array.from({ length: TOP }, (_, i) => i + 1)), extra = g.cards - g.each * n, off = g.odd % n;
      g.hands = {}; g.dealt = {}; g.odd += extra;
      // the odd cards go round the table leg by leg, so no seat holds more more often
      all.forEach((p, i) => { const k = g.each + (((i - off + n) % n) < extra ? 1 : 0); const h = deck.splice(0, k).sort((a, b) => a - b); g.hands[p.name] = h; g.dealt[p.name] = h.slice(); });
      g.pile = []; g.fell = []; g.wob = null; g.lifts = {}; g.raise = {}; g.plan = {}; g.wplan = {}; g.res = null; g.legSquawks = 0;
      g.stage = 'ready'; g.stageAt = now; g.deadline = now + READY_MS; g.ready = [];
      g.rplan = {}; s.players.forEach(p => { if (auto(s, p.name)) g.rplan[p.name] = now + Math.round(between(BOT.ready[0], BOT.ready[1])); });
      g.windTried = false;
      log(s, 'leg', { leg: g.leg, place: g.route[g.leg - 1], n: g.cards });
      ev(s, { type: 'deal', leg: g.leg, legs: g.legs, place: g.route[g.leg - 1], cards: g.cards });
    }
    function toCount(s, now) { const g = s.hu; g.stage = 'count'; g.stageAt = now; g.deadline = now + COUNT_MS; g.rplan = {}; ev(s, { type: 'count' }); }
    function toPlay(s, now, resume) {
      const g = s.hu; g.stage = 'play'; g.stageAt = now; g.deadline = null; g.lifts = {};
      bump(s, now);
      if (!resume) ev(s, { type: 'fly', leg: g.leg });
      else ev(s, { type: 'resume' });
      planAll(s, now, true);
      botWind(s, now);
    }
    // the play-relevant state changed (a card landed, play resumed): a new version, its server time; bots count again from here
    function bump(s, now) { const g = s.hu; g.v++; g.vAt[g.v] = now; g.lastAt = now; delete g.vAt[g.v - 40]; }
    function clearLeg(s, now) {
      const g = s.hu, last = g.leg >= g.legs, r = last ? null : (REWARDS[g.legs][g.leg] || null);
      let got = null;
      if (r === 't' && g.winds < MAX_WINDS) { g.winds++; got = 't'; }
      if (r === 'f' && g.lives < MAX_LIVES) { g.lives++; got = 'f'; }
      const perfect = !g.legSquawks;
      g.legHist.push({ leg: g.leg, cards: g.cards, landed: g.pile.length, squawks: g.legSquawks, perfect, cleared: true, reward: got });
      g.progress = g.leg; g.stage = 'clear'; g.stageAt = now; g.deadline = now + CLEAR_MS; g.plan = {}; g.wplan = {}; g.lifts = {}; g.raise = {};
      g.res = { kind: 'clear', leg: g.leg, perfect, reward: got, last };
      log(s, perfect ? 'perfect' : 'clear', { leg: g.leg, place: g.route[g.leg - 1] });
      if (got) log(s, got === 't' ? 'gotWind' : 'gotFeather', {});
      ev(s, { type: 'clear', leg: g.leg, perfect, reward: got, last });
    }
    function finish(s, why) {
      const g = s.hu; const now = Math.max(g.clock || 0, g.stageAt || 0);
      if (g.stage === 'play' || g.stage === 'break' || g.stage === 'wind' || g.stage === 'ready' || g.stage === 'count') {
        // how far the flock got: legs cleared, plus the share of this leg's cards that landed
        const tot = g.cards, landed = g.pile.length;
        if (!g.legHist.length || g.legHist[g.legHist.length - 1].leg !== g.leg) g.legHist.push({ leg: g.leg, cards: tot, landed, squawks: g.legSquawks, perfect: false, cleared: false });
        g.progress = g.leg - 1 + (tot ? landed / tot : 0);
      }
      g.won = why === 'won'; g.why = why; g.stage = 'end'; g.deadline = null; g.plan = {}; g.wplan = {}; g.rplan = {}; g.lifts = {}; g.raise = {}; g.wob = null; g.stageAt = now;
      // the room's record for this journey (kept across games on the room)
      const rec = s.huRec || (s.huRec = {}), was = rec[g.legs] || 0;
      g.record = { best: Math.max(was, g.progress), was, beat: was > 0 && g.progress > was, first: !was };   // the first flight sets the record, it doesn't beat one
      rec[g.legs] = g.record.best;
      const winners = g.won ? live(s).map(p => p.name) : [];
      s.players.forEach(p => { p.place = g.won ? 1 : null; p.score = Math.floor(g.progress); p.chips = p.score; });
      s.phase = 'over'; s.winner = winners[0] || null; g.winners = winners;
      log(s, g.won ? 'win' : 'lose', { leg: g.leg, place: g.route[g.leg - 1] });
      ev(s, { type: 'gameover', won: g.won, why, progress: g.progress });
    }

    /* ---------- moves ---------- */
    // the estimated moment of a tap: the server time of the version the phone saw, plus the phone's own ms since it saw it;
    // never more than LAG_MS before the server received it, never after
    function tapTime(g, msg, now) {
      const v = +msg.v, ms = msg.ms;
      if (!(v > 0) || g.vAt[v] == null || typeof ms !== 'number' || !isFinite(ms) || ms < 0) return now;
      return Math.round(clamp(g.vAt[v] + ms, now - LAG_MS, now));
    }
    // lay your lowest card: { type: 'play', c: <the card>, v: <state version the phone saw>, ms: <ms since it saw it> }
    function play(s, name, msg, now, drift) {
      const g = s.hu, h = g.hands[name];
      if (g.stage !== 'play') return null;                                   // during a beat: dropped quietly
      const c = +msg.c;
      if (!h || h.indexOf(c) < 0) return null;                               // not in your hand any more (fell, blew away): stale
      if (h[0] !== c) return 'Lay your lowest card first';
      const t = drift ? now : tapTime(g, msg, now), top = topOf(g);
      h.shift(); delete g.lifts[name]; delete g.plan[name];
      if (!h.length) { delete g.raise[name]; delete g.wplan[name]; }                // out of cards: out of the Tailwind call
      const since = now - g.lastAt;
      if (c > top) {
        g.pile.push({ c, by: name, t, at: now, drift: !!drift });
        stat(s, name, 'landed');
        // the longest calm wait before a big leap (a highlight: "waited 14 s for 92")
        const st = g.stats[name]; if (c - top >= 15 && !(st.longest >= since)) { st.longest = since; st.longestC = c; st.longestFrom = top; }
        if (anyBelow(g, c)) {
          // over a lower held card: an unseen wobble, long enough for a simultaneous lower card still in flight
          const until = now + LAG_MS + TIE_MS;
          if (!g.wob) g.wob = { until }; else g.wob.until = Math.max(g.wob.until, until);
        } else noteClose(s, g.pile[g.pile.length - 1]);
        bump(s, now);
        ev(s, { type: 'land', who: name, c, drift: !!drift });
        if (drift) log(s, 'drift', { name, c });
        if (!g.wob && !held(g)) { clearLeg(s, now); return null; }
        planAll(s, now, false); checkWind(s, now);
        return null;
      }
      // lower than the top: only possible inside a wobble. Did both hands hit the pile together?
      const above = g.pile.findIndex(x => x.c > c);
      const over = g.pile[above];
      if (g.wob && over && t <= over.t + TIE_MS) {
        g.pile.splice(above, 0, { c, by: name, t, at: now, crossed: true });
        g.crossed++; stat(s, name, 'landed'); stat(s, name, 'crossed');
        ev(s, { type: 'crossed', who: name, c, under: over.c, by: over.by });
        log(s, 'crossed', { name, c, under: over.c, by: over.by });
        if (!anyBelow(g, topOf(g))) { g.wob = null; noteClose(s, g.pile[above]); }
        bump(s, now);
        if (!g.wob && !held(g)) { clearLeg(s, now); return null; }
        planAll(s, now, false); checkWind(s, now);
        return null;
      }
      // a late lower card: the Squawk is certain now
      g.fell.push({ c, by: name, late: true });
      squawk(s, now);
      return null;
    }
    // a margin worth remembering: the gap from this card to the lowest card still held when it landed cleanly
    function noteClose(s, x) {
      const g = s.hu, lo = lowestHeld(g); if (!lo) return;
      const m = lo.c - x.c; g.closest.push({ by: x.by, c: x.c, next: lo.c, who: lo.who, m, leg: g.leg });
      g.closest.sort((a, b) => a.m - b.m); if (g.closest.length > 5) g.closest.length = 5;
    }
    // the wobble ends badly: one feather, every held card under the top falls out face up
    function squawk(s, now) {
      const g = s.hu, top = topOf(g);
      Object.keys(g.hands).forEach(n => { const h = g.hands[n]; while (h.length && h[0] < top) g.fell.push({ c: h.shift(), by: n }); });
      g.fell.sort((a, b) => a.c - b.c);
      // the culprit: the lowest card on the sky that went over a card still held (the pile is always in rising order)
      const cul = g.fell.length ? g.pile.find(x => x.c > g.fell[0].c) : null;
      g.lives--; g.squawks++; g.legSquawks++; g.wob = null; g.plan = {}; g.lifts = {}; g.wplan = {}; g.raise = {};
      if (cul) stat(s, cul.by, 'squawks');
      g.fell.forEach(f => stat(s, f.by, 'fell'));
      const low = g.fell.length ? g.fell[0].c : null;
      g.res = { kind: 'squawk', by: cul ? cul.by : null, c: cul ? cul.c : null, fell: g.fell.slice(), gap: cul && low != null ? cul.c - low : null, lives: g.lives };
      if (cul && low != null) g.lastSq = { by: cul.by, c: cul.c, low, who: g.fell[0].by, leg: g.leg };
      if (cul && low != null && (!g.big || g.res.gap > g.big.gap)) g.big = { by: cul.by, c: cul.c, low, who: g.fell[0].by, gap: g.res.gap, n: g.fell.length, leg: g.leg };
      g.stage = 'break'; g.stageAt = now; g.deadline = now + BREAK_MS;
      log(s, 'squawk', { name: cul ? cul.by : '', c: cul ? cul.c : 0, n: g.fell.length });
      ev(s, { type: 'squawk', by: g.res.by, c: g.res.c, fell: g.fell.slice(), lives: g.lives });
      g.fell = [];
    }
    // the Tailwind blows: everyone still holding drops their lowest card, face up
    function blow(s, now) {
      const g = s.hu, out = [];
      Object.keys(g.hands).forEach(n => { const h = g.hands[n]; if (h.length) out.push({ c: h.shift(), by: n }); });
      out.sort((a, b) => a.c - b.c);
      g.winds--; g.raise = {}; g.wplan = {}; g.plan = {}; g.lifts = {};
      g.res = { kind: 'wind', out, winds: g.winds };
      g.stage = 'wind'; g.stageAt = now; g.deadline = now + WIND_MS;
      log(s, 'wind', { n: out.length });
      ev(s, { type: 'wind', out, winds: g.winds });
    }
    function checkWind(s, now) {
      const g = s.hu; if (g.stage !== 'play' || g.wob || g.winds <= 0) return;
      const H = holders(s);
      if (H.length && H.every(n => g.raise[n])) blow(s, now);
    }
    function markReady(s, name, now) {
      const g = s.hu; if (g.stage !== 'ready') return;
      if (g.ready.indexOf(name) < 0) { g.ready.push(name); ev(s, { type: 'ready', who: name }); }
      if (live(s).every(q => g.ready.indexOf(q.name) >= 0)) toCount(s, now);
    }
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.hu, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      g.clock = Math.max(g.clock || 0, now);
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, 'host'); return null; }
      if (msg.type === 'ready') { markReady(s, name, now); return null; }
      if (msg.type === 'play') { const r = play(s, name, msg, now, false); return r; }
      if (msg.type === 'lift') {
        if (g.stage !== 'play' || !g.lift || !(g.hands[name] || []).length) return null;
        const on = msg.on !== false;
        if (on && !g.lifts[name]) { g.lifts[name] = now; ev(s, { type: 'lift', who: name, on: true }); botsSeeLift(s, name, now); }
        else if (!on && g.lifts[name]) { delete g.lifts[name]; ev(s, { type: 'lift', who: name, on: false }); }
        return null;
      }
      if (msg.type === 'wind') {
        if (g.stage !== 'play') return null;
        if (!(g.hands[name] || []).length) return 'You have no cards left';
        if (g.winds <= 0) return 'No tailwind left';
        const on = msg.on !== false;
        if (on && !g.raise[name]) { g.raise[name] = now; ev(s, { type: 'raise', who: name, on: true }); log(s, 'raise', { name }); botsAgree(s, now); checkWind(s, now); }
        else if (!on && g.raise[name]) { delete g.raise[name]; ev(s, { type: 'raise', who: name, on: false }); }
        return null;
      }
      return 'Not a move';
    }

    /* ---------- bots ---------- */
    // count from the top at a steady pace: wait base + per × gap, × noise (tempo per bot, a fresh draw per count). A bot whose
    // hand is already moving (within BOT.react ms of laying) keeps going: nobody stops a tap in a quarter second.
    function planOne(s, n, now) {
      const g = s.hu, h = g.hands[n];
      if (!h || !h.length) { delete g.plan[n]; return; }
      const c = h[0], top = topOf(g);
      if (c < top) { delete g.plan[n]; return; }                              // it's under: wait for the Squawk
      const gap = c - top;
      const wait = Math.round((BOT.base + BOT.per * gap) * (g.tempo[n] || 1) * Math.exp(BOT.sigma * z()));
      const at = now + Math.max(350, wait);
      const lead = Math.round(between(BOT.lead[0], BOT.lead[1]));
      g.plan[n] = { c, v: g.v, at, liftAt: g.lift && at - lead > now + 150 ? at - lead : null, yielded: false };
    }
    function planAll(s, now, fresh) {
      const g = s.hu; if (g.stage !== 'play') return;
      s.players.forEach(p => {
        if (!auto(s, p.name)) return;
        const pl = g.plan[p.name];
        if (!fresh && pl && pl.c === (g.hands[p.name] || [])[0] && pl.at - now <= BOT.react) return;   // already moving
        planOne(s, p.name, now);
        // a lifted bot that now has longer to wait settles its wings again
        if (g.lifts[p.name] && (!g.plan[p.name] || g.plan[p.name].liftAt)) { delete g.lifts[p.name]; ev(s, { type: 'lift', who: p.name, on: false }); }
      });
    }
    // another crane lifted: a bot about to fly soon, not lifted first, yields once ("after you")
    function botsSeeLift(s, who, now) {
      const g = s.hu; if (!BOT.yield) return;
      s.players.forEach(p => {
        const n = p.name, pl = g.plan[n]; if (n === who || !pl || !auto(s, n) || pl.yielded) return;
        if (g.lifts[n] && g.lifts[n] < g.lifts[who]) return;                  // I lifted first
        if (pl.at - now < BOT.yieldWin && pl.at - now > BOT.react) {
          pl.at += BOT.yieldBy; pl.yielded = true;
          if (g.lifts[n]) { delete g.lifts[n]; ev(s, { type: 'lift', who: n, on: false }); }
          pl.liftAt = g.lift ? pl.at - Math.round(between(BOT.lead[0], BOT.lead[1])) : null;
        }
      });
    }
    function botsAgree(s, now) {
      const g = s.hu;
      // (people get a suggested moment too, for sims and the harness via botMove; only bot-driven seats act on it in tick)
      s.players.forEach(p => { const n = p.name; if (g.raise[n] || g.wplan[n] || !(g.hands[n] || []).length) return;
        const gone = p.gone || (s.away && s.away[n]);
        if (gone || Math.random() < BOT.agreeP) g.wplan[n] = now + Math.round(between(BOT.agree[0], BOT.agree[1])); });
    }
    // a bot may call the tailwind once a leg: at the start of a big leg, or when one feather is left and the table holds a lot
    function botWind(s, now) {
      const g = s.hu; if (g.winds <= 0 || g.windTried) return;
      const H = holders(s), big = g.cards >= BOT.windEach * s.players.length && g.pile.length === 0, tight = g.lives === 1 && held(g) >= 2 * s.players.length;
      if (!big && !tight) return;
      const b = H.find(n => auto(s, n)); if (!b) return;
      g.windTried = true; g.wplan[b] = now + Math.round(between(BOT.agree[0], BOT.agree[1]));
    }

    /* ---------- clocks ---------- */
    // the next thing due inside play, at or before now: the wobble's end, the drift net, a bot's lift, lay or raise
    function playStep(s, now) {
      const g = s.hu; let at = Infinity, what = null, who = null;
      if (g.wob && g.wob.until <= now) { at = g.wob.until; what = 'wob'; }
      if (!g.wob && g.lastAt + DRIFT_MS <= now && g.lastAt + DRIFT_MS < at) { at = g.lastAt + DRIFT_MS; what = 'drift'; }
      s.players.forEach(p => {
        const n = p.name; if (!auto(s, n)) return;
        const pl = g.plan[n];
        if (pl) {
          if (pl.liftAt != null && !g.lifts[n] && pl.liftAt <= now && pl.liftAt < at) { at = pl.liftAt; what = 'lift'; who = n; }
          if (pl.at <= now && pl.at < at) { at = pl.at; what = 'lay'; who = n; }
        }
        const w = g.wplan[n]; if (w != null && w <= now && w < at) { at = w; what = 'raise'; who = n; }
      });
      if (!what) return false;
      if (what === 'wob') squawk(s, at);
      else if (what === 'drift') { const lo = lowestHeld(g); if (lo) play(s, lo.who, { c: lo.c }, at, true); else g.lastAt = at; }
      else if (what === 'lift') { const pl = g.plan[who]; g.lifts[who] = at; pl.liftAt = null; ev(s, { type: 'lift', who, on: true }); botsSeeLift(s, who, at); }
      else if (what === 'lay') { const pl = g.plan[who]; delete g.plan[who]; const r = play(s, who, { c: pl.c, v: g.v, ms: at - g.vAt[g.v] }, at, false); if (r) planOne(s, who, at); }
      else if (what === 'raise') { delete g.wplan[who]; if (g.winds > 0 && (g.hands[who] || []).length && !g.raise[who]) { g.raise[who] = at; ev(s, { type: 'raise', who, on: true }); botsAgree(s, at); checkWind(s, at); } }
      return true;
    }
    function tick(s, now) {
      const g = s.hu;
      if (s.phase !== 'play' || !g) return false;
      g.clock = Math.max(g.clock || 0, now);
      if (g.stage === 'play') {
        let any = false;
        for (let k = 0; k < 200 && s.phase === 'play' && g.stage === 'play'; k++) { if (!playStep(s, now)) break; any = true; }
        if (any && s.phase === 'play' && g.stage !== 'play' && g.deadline && now >= g.deadline) tick(s, now);
        return any;
      }
      if (g.stage === 'ready') {
        // bot seats tap Ready at their planned moment; the ritual clock starts the count for everyone
        let any = false;
        Object.keys(g.rplan).sort((a, b) => g.rplan[a] - g.rplan[b]).forEach(n => { if (g.stage === 'ready' && g.rplan[n] <= now && g.rplan[n] <= g.deadline) { const at = g.rplan[n]; delete g.rplan[n]; markReady(s, n, at); any = true; } });
        if (g.stage === 'ready' && now >= g.deadline) { toCount(s, g.deadline); any = true; }
        if (any && g.stage === 'count' && now >= g.deadline) tick(s, now);
        return any;
      }
      if (!g.deadline || now < g.deadline) return false;
      const at = g.deadline;
      if (g.stage === 'count') { toPlay(s, at, false); if (now > at) tick(s, now); return true; }
      if (g.stage === 'break' || g.stage === 'wind') {
        if (g.lives <= 0) { finish(s, 'lives'); return true; }
        if (!held(g)) { clearLeg(s, at); if (now >= g.deadline) tick(s, now); return true; }
        toPlay(s, at, true); if (now > at) tick(s, now); return true;
      }
      if (g.stage === 'clear') { if (g.leg >= g.legs) finish(s, 'won'); else deal(s, at); if (s.phase === 'play' && now > at) tick(s, now); return true; }
      return false;
    }
    function due(s) {
      const g = s.hu; if (s.phase !== 'play' || !g) return [];
      if (g.stage === 'ready') return [g.deadline].concat(Object.values(g.rplan));
      if (g.stage !== 'play') return g.deadline ? [g.deadline] : [];
      const d = [];
      if (g.wob) d.push(g.wob.until); else d.push(g.lastAt + DRIFT_MS);
      s.players.forEach(p => { if (!auto(s, p.name)) return; const pl = g.plan[p.name];
        if (pl) { d.push(pl.at); if (pl.liftAt != null && !g.lifts[p.name]) d.push(pl.liftAt); }
        if (g.wplan[p.name] != null) d.push(g.wplan[p.name]); });
      return d;
    }
    // ready: people who haven't tapped Ready; play: people still holding cards (bot-driven seats are played by tick)
    function needed(s) {
      const g = s.hu; if (!g || s.phase !== 'play') return [];
      if (g.stage === 'ready') return live(s).map(p => p.name).filter(n => g.ready.indexOf(n) < 0 && !auto(s, n));
      if (g.stage === 'play') return live(s).map(p => p.name).filter(n => (g.hands[n] || []).length && !auto(s, n));
      return [];
    }
    // for sims and the harness: the same human-like plan; a move only when its moment has come
    function botMove(s, name, now) {
      now = now || Date.now();                                               // the router (games/index.js) passes no time
      const g = s.hu; if (!g || s.phase !== 'play') return null;
      if (g.stage === 'ready') return g.ready.indexOf(name) < 0 ? { type: 'ready' } : null;
      if (g.stage !== 'play' || !(g.hands[name] || []).length) return null;
      if (g.wplan[name] != null && g.wplan[name] <= now) { delete g.wplan[name]; return { type: 'wind', on: true }; }
      const old = g.plan[name];
      if (!old || old.c !== g.hands[name][0] || (old.v !== g.v && old.at - now > BOT.react)) planOne(s, name, now);
      const pl = g.plan[name]; if (!pl) return null;
      if (pl.liftAt != null && !g.lifts[name] && pl.liftAt <= now) { pl.liftAt = null; return { type: 'lift', on: true }; }
      if (pl.at <= now) return { type: 'play', c: pl.c, v: g.v, ms: Math.max(0, now - g.vAt[g.v]) };
      return null;
    }
    // a player who leaves keeps the seat: a bot lays their cards from now on (the flock flies on)
    function kick(s, name) {
      const g = s.hu, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, 'left', { name });
      if (live(s).length < MIN_P) { finish(s, 'empty'); return null; }
      const now = Math.max(g.clock || 0, g.stageAt || 0);
      delete g.lifts[name];
      if (g.stage === 'ready' && live(s).every(q => g.ready.indexOf(q.name) >= 0)) toCount(s, now);
      if (g.stage === 'play') { planOne(s, name, now); if (Object.keys(g.raise).length && !g.raise[name] && (g.hands[name] || []).length) g.wplan[name] = now + 600; }
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.hu || { hands: {}, dealt: {}, pile: [], lifts: {}, raise: {}, ready: [], stats: {}, legHist: [], closest: [] };
      const me = name ? byName(s, name) : null, st = g.stage || null, over = s.phase === 'over', o = opts(s);
      const total = { ready: READY_MS, count: COUNT_MS, break: BREAK_MS, wind: WIND_MS, clear: CLEAR_MS }[st] || 0;
      const lifted = n => !!(g.lifts && g.lifts[n] && now - g.lifts[n] < LIFT_MAX);
      const quiet = st === 'play' && !g.wob ? now - g.lastAt : 0;
      const stats = over ? JSON.parse(JSON.stringify(g.stats)) : {};
      return {
        gameId: 'hush', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, gone: !!p.gone, alive: !p.gone, seat: i, place: p.place, score: p.score, chips: p.chips,
          left: (g.hands[p.name] || []).length, lift: st === 'play' && lifted(p.name), raise: st === 'play' && !!(g.raise || {})[p.name],
          ready: st === 'ready' ? g.ready.indexOf(p.name) >= 0 : false,
          // at the end, what everyone still held (the groan: "you had 99?")
          held: over ? (g.hands[p.name] || []).slice() : null })),
        stage: st, leg: g.leg || 0, legs: g.legs || o.legs, route: g.route || ROUTES[o.legs], place: g.leg ? g.route[g.leg - 1] : null,
        cards: g.cards || 0, lives: g.lives != null ? g.lives : null, winds: g.winds != null ? g.winds : null, maxLives: MAX_LIVES, maxWinds: MAX_WINDS,
        lift: g.lift != null ? g.lift : !!o.lift,
        // the sky: every card laid this leg, in order, with who laid it (public); the version phones echo back with a play
        pile: (g.pile || []).map(x => ({ c: x.c, by: x.by, crossed: !!x.crossed, drift: !!x.drift })), top: s.hu ? topOf(g) : 0, v: g.v || 0,
        holding: s.hu && st !== 'end' ? held(g) : 0,
        my: me && s.hu ? { hand: st === 'end' ? [] : (g.hands[me.name] || []).slice(), lift: lifted(me.name), raise: !!(g.raise || {})[me.name],
          ready: g.ready ? g.ready.indexOf(me.name) >= 0 : false } : null,
        res: g.res && (st === 'break' || st === 'wind' || st === 'clear') ? JSON.parse(JSON.stringify(g.res)) : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        // the drift net's chip: only after DRIFT_WARN of silence
        drift: st === 'play' && !g.wob && quiet >= DRIFT_WARN ? { ms: Math.max(0, DRIFT_MS - quiet), total: DRIFT_MS - DRIFT_WARN } : null,
        // ms since the last card landed (public: every landing is seen), so a phone can show the drift chip at 30 s by itself
        quiet: st === 'play' ? now - g.lastAt : null, driftWarn: DRIFT_WARN, driftMs: DRIFT_MS,
        progress: over ? g.progress : (g.leg ? g.leg - 1 : 0), won: !!g.won, why: g.why || null, record: g.record || null,
        best: (s.huRec || {})[g.legs || o.legs] || 0,
        legHist: (g.legHist || []).map(x => Object.assign({}, x)), squawks: g.squawks || 0, crossed: g.crossed || 0,
        closest: over ? JSON.parse(JSON.stringify(g.closest)) : [], biggest: over ? (g.big || null) : null, lastSquawk: over ? (g.lastSq || null) : null, stats,
        winners: g.winners || [],
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(x => x.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, MIN_P, MAX_P, TOP, READY_MS, COUNT_MS, BREAK_MS, WIND_MS, CLEAR_MS, LAG_MS, TIE_MS, DRIFT_WARN, DRIFT_MS,
      LIFT_MAX, MAX_LIVES, MAX_WINDS, WINDS0, LONG_LIVES, LONG_SOFT, LIVES, REWARDS, ROUTES, BOT, DENSITY, cardsFor,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = make; module.exports.ROUTES = ROUTES; }
  else root.Hush = make(root.Engine);
})(this);
