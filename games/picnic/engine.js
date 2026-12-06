/* Picnic Pass: a harbour-market picnic of "pick one, pass the rest" (our take on the drafting genre). Pure state machine on the
   room (s.pc). Browser: window.Picnic = make(window.Engine). Node / server: require(...)(E).
   A game is 3 rounds. Each round:
     intro   the round card (a beat). Everyone is dealt a hand from the market crate (12 cards at 2 players, 10 at 3, 9 at 4, 8 at 5–6, 7 at 7, 6 at 8).
     pick    everyone picks one card from their hand at the same time (they may change it until the last pick is in; a "mark"
             is a provisional pick the clock will honour). Clock pickSec (0 = no clock): at zero the marked card is taken, or the
             bots' choice for anyone who marked nothing (flagged auto). The last card of a hand is taken by itself.
             Everyone in → a short beat (the last ✓ shows), then the reveal.
     reveal  every pick flips at once and goes into its owner's basket. THE GULL (our twist): a gull snatches the card picked by
             the player you pass your hand to (left in rounds 1 and 3, right in round 2). The stolen card goes into your basket,
             the gull flies off. A gull never steals a gull: if the player you pass to played a gull too, yours squawks and gets nothing.
             Then the hands move on one seat in the round's direction, and the next pick opens; after the last card, the tally.
     tally   the round's baskets score (see SCORE below); then everything but the chocolate is cleared.
   After round 3: the chocolate tally (most +5, fewest −5), then the end. The most points wins; ties share the place.
   No player-visible text here: log lines are { k, p } (string keys in games/picnic/strings.js) and the UI draws them with t(). */
(function (root) {
  'use strict';

  /* ---------- the market crate (one box; 5–8 players use two) ---------- */
  // fam: the scoring family. art: the art key (art/picnic/<art>.webp; the UI draws a placeholder until it exists).
  const KINDS = {
    straw:    { fam: 'straw',  n: 15, art: 'straw' },                  // strawberries: 1 / 3 / 5 / 8 / 12 for 1–5+
    bag:      { fam: 'bag',    n: 13, art: 'bag' },                    // baguette: every 2 = 4
    cheese:   { fam: 'cheese', n: 15, art: 'cheese' },                 // cheese: every 3 = 9
    olive1:   { fam: 'olive',  n: 7,  art: 'olive1', olives: 1 },      // olives: the most olives 5, second 2
    olive2:   { fam: 'olive',  n: 10, art: 'olive2', olives: 2 },
    olive3:   { fam: 'olive',  n: 7,  art: 'olive3', olives: 3 },
    sardine:  { fam: 'fish',   n: 8,  art: 'sardine', pts: 1 },        // the fish counter: 1 / 2 / 4
    mackerel: { fam: 'fish',   n: 7,  art: 'mackerel', pts: 2 },
    lobster:  { fam: 'fish',   n: 4,  art: 'lobster', pts: 4 },
    lemon:    { fam: 'lemon',  n: 5,  art: 'lemon' },                  // each lemon: +1 for every fish in your basket at the tally
    choc:     { fam: 'choc',   n: 9,  art: 'choc' },                   // kept to the end: most +5, fewest −5
    gull:     { fam: 'gull',   n: 8,  art: 'gull' }                    // snatches the card picked by the player you pass to
  };
  const ORDER = ['straw', 'bag', 'cheese', 'olive1', 'olive2', 'olive3', 'sardine', 'mackerel', 'lobster', 'lemon', 'choc', 'gull'];
  const FAMS = ['straw', 'bag', 'cheese', 'olive', 'fish', 'choc'];   // the score lines, in the order the tally shows them

  function make(E) {
    const DEFAULTS = { pickSec: 30 };
    const OPTS_OK = { pickSec: [20, 30, 45, 0] };          // 0 = no clock
    const ROUNDS = 3, MIN = 2, MAX = 8;
    const DIRS = [0, 1, -1, 1];                            // by round: +1 = to the next seat ("left"), −1 = back ("right")
    const HAND = { 2: 12, 3: 10, 4: 9, 5: 8, 6: 8, 7: 7, 8: 6 };
    const STRAW = [0, 1, 3, 5, 8, 12];
    const SCORE = { bag: 4, cheese: 9, oliveTop: 5, oliveSecond: 2, chocTop: 5, chocLow: 5 };
    const INTRO_MS = 2600;           // the round card
    const DONE_MS = 700;             // the last ✓ shows before the reveal (NAM-NGU §5b)
    const REVEAL_MS = 1500;          // the picks flip and drop into the baskets
    const GULL_MS = 1700;            // extra when a gull flies (swoop, grab, squawk)
    const TALLY_MS = 7500;           // the round's score lines
    const FINAL_MS = 6500;           // the chocolate tally

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    const names = s => s.players.map(p => p.name);
    function log(s, k, p) { s.log.push({ k: 'picnic.log.' + k, p: p || {} }); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.pcOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const fam = k => KINDS[k].fam;
    const stat = (s, n, k, v) => { const st = s.pc.stats[n] || (s.pc.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const statMax = (s, n, k, v) => { const st = s.pc.stats[n] || (s.pc.stats[n] = {}); if (!(st[k] >= v)) st[k] = v; };
    const addScore = (s, n, x) => { const p = byName(s, n); if (!p) return; p.score += x; p.chips = p.score; s.pc.gain[n] = (s.pc.gain[n] || 0) + x; };
    // seats: the player you pass your hand to this round (your gull's target), and the one you get yours from
    const seatOf = (s, n) => s.players.findIndex(p => p.name === n);
    const downOf = (s, n) => { const k = s.players.length, i = seatOf(s, n); return s.players[((i + s.pc.dir) % k + k) % k].name; };
    const upOf = (s, n) => { const k = s.players.length, i = seatOf(s, n); return s.players[((i - s.pc.dir) % k + k) % k].name; };

    /* ---------- scoring ---------- */
    // a basket's own points this round (the olive majority is table-wide, see olivePrizes)
    // the fish line includes the lemons: each lemon is +1 for every fish in the basket (squeeze = that bonus)
    function basketPts(cards) {
      const c = { straw: 0, bag: 0, cheese: 0, lemon: 0, fishN: 0 }; let fish = 0;
      cards.forEach(x => { const f = fam(x.k); if (f in c) c[f]++; if (f === 'fish') { fish += KINDS[x.k].pts; c.fishN++; } });
      const squeeze = c.lemon * c.fishN;
      return { straw: STRAW[Math.min(5, c.straw)], bag: Math.floor(c.bag / 2) * SCORE.bag, cheese: Math.floor(c.cheese / 3) * SCORE.cheese, fish: fish + squeeze, squeeze };
    }
    const olivesOf = cards => cards.reduce((a, x) => a + (KINDS[x.k].olives || 0), 0);
    // most olives 5 (split between ties, rounded down; a tie for the most leaves no second prize), second most 2; 0 olives win nothing
    function olivePrizes(counts) {
      const out = {}; Object.keys(counts).forEach(n => { out[n] = 0; });
      const vals = [...new Set(Object.values(counts).filter(v => v > 0))].sort((a, b) => b - a);
      if (!vals.length) return out;
      const top = Object.keys(counts).filter(n => counts[n] === vals[0]);
      top.forEach(n => { out[n] = Math.floor(SCORE.oliveTop / top.length); });
      if (top.length === 1 && vals.length > 1) {
        const sec = Object.keys(counts).filter(n => counts[n] === vals[1]);
        sec.forEach(n => { out[n] = Math.floor(SCORE.oliveSecond / sec.length); });
      }
      return out;
    }
    // chocolate at the end: most +5, fewest −5 (split, rounded down); everyone level = nothing; 2 players: no −5
    function chocPrizes(counts, nPlayers) {
      const out = {}; const ns = Object.keys(counts); ns.forEach(n => { out[n] = 0; });
      const vals = ns.map(n => counts[n]), hi = Math.max(...vals), lo = Math.min(...vals);
      if (hi === lo) return out;
      const top = ns.filter(n => counts[n] === hi), low = ns.filter(n => counts[n] === lo);
      top.forEach(n => { out[n] += Math.floor(SCORE.chocTop / top.length); });
      if (nPlayers > 2) low.forEach(n => { out[n] -= Math.floor(SCORE.chocLow / low.length); });
      return out;
    }

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < MIN) return 'Picnic Pass needs at least 2 players';
      if (ns.length > MAX) return 'Picnic Pass is for 2–8 players';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = ns.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      const boxes = ns.length <= 4 ? 1 : 2, deck = []; let id = 1;
      for (let b = 0; b < boxes; b++) ORDER.forEach(k => { for (let i = 0; i < KINDS[k].n; i++) deck.push({ id: id++, k }); });
      s.pc = { round: 0, stage: 'intro', deck: shuffle(deck), hands: {}, baskets: {}, kept: {}, picks: {}, auto: {}, marks: {}, turn: 0, turns: HAND[ns.length],
        dir: 1, beat: null, deadline: null, stageAt: 0, reveal: null, tally: null, hist: [], gain: {}, before: {}, stats: {}, winners: [], why: null };
      ns.forEach(n => { s.pc.baskets[n] = []; s.pc.kept[n] = []; s.pc.hands[n] = []; });
      log(s, 'start', { n: ns.length });
      toIntro(s, Date.now(), 1);
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.pc = null; return E.again(s); }

    function toIntro(s, now, r) {
      const g = s.pc;
      g.round = r; g.dir = DIRS[r]; g.stage = 'intro'; g.beat = null; g.stageAt = now; g.deadline = now + INTRO_MS;
      g.turn = 0; g.reveal = null; g.tally = null; g.picks = {}; g.auto = {}; g.marks = {}; g.gain = {}; g.ready = [];
      g.before = {}; s.players.forEach(p => { g.before[p.name] = p.score; });
      names(s).forEach(n => { g.hands[n] = g.deck.splice(0, g.turns); g.baskets[n] = []; });
      log(s, 'round', { r });
      ev(s, { type: 'round', round: r, dir: g.dir });
    }
    const allPicked = s => s.players.every(p => s.pc.picks[p.name] != null);
    function beat(s, now, then) { const g = s.pc; g.beat = { at: now, until: now + DONE_MS, then }; g.deadline = g.beat.until; }
    function autoPick(s, n) {
      const g = s.pc, h = g.hands[n]; if (!h.length || g.picks[n] != null) return;
      const m = g.marks[n]; g.picks[n] = h.some(c => c.id === m) ? m : choose(s, n, 0); g.auto[n] = true;
    }
    function toPick(s, now) {
      const g = s.pc;
      g.turn++; g.stage = 'pick'; g.beat = null; g.stageAt = now; g.picks = {}; g.auto = {}; g.marks = {}; g.reveal = null;
      const sec = opts(s).pickSec; g.deadline = sec ? now + sec * 1000 : null;
      ev(s, { type: 'pick', turn: g.turn, left: g.hands[s.players[0].name].length });
      // the last card of a hand is not a choice: it goes in by itself (and so do the picks of players who left)
      const last = s.players.every(p => g.hands[p.name].length === 1);
      s.players.forEach(p => { if (last) { g.picks[p.name] = g.hands[p.name][0].id; } else if (p.gone) autoPick(s, p.name); });
      if (allPicked(s)) beat(s, now, 'pick');
    }
    // a card joins a basket
    function addCard(s, n, c) { s.pc.baskets[n].push(c); }
    function toReveal(s, now) {
      const g = s.pc, ns = names(s);
      const card = {}; ns.forEach(n => { const h = g.hands[n], i = h.findIndex(c => c.id === g.picks[n]); card[n] = h.splice(i, 1)[0]; });
      const picks = ns.map(n => ({ who: n, k: card[n].k, id: card[n].id, auto: !!g.auto[n] }));
      const steals = [], squawks = [], lost = {};
      ns.forEach(n => {
        if (card[n].k !== 'gull') return;
        const t = downOf(s, n);
        if (t === n) return;
        if (card[t].k === 'gull') { squawks.push({ by: n, from: t }); stat(s, n, 'squawks'); return; }
        steals.push({ by: n, from: t, k: card[t].k, id: card[t].id }); lost[t] = n;
      });
      // everything lands at once: own picks first (but not gulls, and not what a gull took), then the stolen cards
      ns.forEach(n => { if (card[n].k !== 'gull' && !lost[n]) addCard(s, n, card[n]); });
      steals.forEach(x => { addCard(s, x.by, card[x.from]); stat(s, x.by, 'steals'); stat(s, x.from, 'robbed');
        if (KINDS[x.k].pts) statMax(s, x.by, 'bestSteal', KINDS[x.k].pts); log(s, 'steal', { by: x.by, from: x.from, card: x.k }); });
      squawks.forEach(x => log(s, 'squawk', { by: x.by, from: x.from }));
      ns.forEach(n => { if (g.auto[n] && !byName(s, n).gone) stat(s, n, 'timeouts'); });
      const t = { end: REVEAL_MS + (steals.length || squawks.length ? GULL_MS : 0) };
      g.reveal = { turn: g.turn, picks, steals, squawks, t };
      g.stage = 'reveal'; g.beat = null; g.stageAt = now; g.deadline = now + t.end;
      ev(s, { type: 'reveal', turn: g.turn, steals: steals.map(x => ({ by: x.by, from: x.from, k: x.k })), squawks: squawks.slice() });
    }
    function afterReveal(s, now) {
      const g = s.pc, ns = names(s);
      if (g.hands[ns[0]].length) {
        const k = ns.length, moved = {};
        ns.forEach((n, i) => { moved[s.players[((i + g.dir) % k + k) % k].name] = g.hands[n]; });
        g.hands = moved;
        toPick(s, now);
      } else toTally(s, now);
    }
    function toTally(s, now) {
      const g = s.pc, ns = names(s);
      const prize = olivePrizes(Object.fromEntries(ns.map(n => [n, olivesOf(g.baskets[n])])));
      const rows = ns.map(n => {
        const b = basketPts(g.baskets[n]), r = { name: n, straw: b.straw, bag: b.bag, cheese: b.cheese, olive: prize[n], fish: b.fish, olives: olivesOf(g.baskets[n]) };
        r.total = r.straw + r.bag + r.cheese + r.olive + r.fish;
        addScore(s, n, r.total); statMax(s, n, 'bestRound', r.total); if (b.squeeze) statMax(s, n, 'bestLemon', b.squeeze);
        return r;
      });
      g.tally = { round: g.round, rows, final: false };
      g.hist.push(JSON.parse(JSON.stringify(g.tally)));
      g.stage = 'tally'; g.beat = null; g.stageAt = now; g.deadline = now + TALLY_MS; g.ready = [];
      const best = Math.max(...rows.map(r => r.total));
      log(s, 'tally', { r: g.round, names: rows.filter(r => r.total === best).map(r => r.name), pts: best });
      ev(s, { type: 'tally', round: g.round });
    }
    function afterTally(s, now) {
      const g = s.pc;
      // chocolate stays in the basket; everything else goes back to the market
      names(s).forEach(n => { g.kept[n] = g.kept[n].concat(g.baskets[n].filter(c => c.k === 'choc')); g.baskets[n] = []; });
      if (g.round < ROUNDS) toIntro(s, now, g.round + 1); else toFinal(s, now);
    }
    function toFinal(s, now) {
      const g = s.pc, ns = names(s), counts = Object.fromEntries(ns.map(n => [n, g.kept[n].length]));
      const prize = chocPrizes(counts, ns.length);
      g.gain = {}; g.before = {}; s.players.forEach(p => { g.before[p.name] = p.score; });
      const rows = ns.map(n => ({ name: n, choc: prize[n], chocs: counts[n], total: prize[n] }));
      rows.forEach(r => addScore(s, r.name, r.total));
      g.tally = { round: ROUNDS + 1, rows, final: true };
      g.hist.push(JSON.parse(JSON.stringify(g.tally)));
      g.stage = 'final'; g.beat = null; g.stageAt = now; g.deadline = now + FINAL_MS; g.ready = [];
      log(s, 'choc', {});
      ev(s, { type: 'final' });
    }
    function finish(s, why) {
      const g = s.pc; g.stage = 'end'; g.beat = null; g.deadline = null; g.why = why || null; g.stageAt = Date.now();
      const ranked = s.players.slice().sort((a, b) => b.score - a.score || (a.gone ? 1 : 0) - (b.gone ? 1 : 0));
      let place = 0, last = null;
      ranked.forEach((p, i) => { if (p.score !== last) { place = i + 1; last = p.score; } p.place = place; });
      // a player who left can't win; the best of those still at the table do
      const pool = ranked.filter(p => !p.gone).length ? ranked.filter(p => !p.gone) : ranked;
      const best = pool.length ? pool[0].score : 0;
      g.winners = pool.filter(p => p.score === best).map(p => p.name);
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, 'win', { names: g.winners.slice() });
      ev(s, { type: 'gameover', winners: g.winners.slice(), why: why || null });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.pc, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, 'host'); return null; }
      // the scores hold until the clock, or until everyone has tapped Next (NAM-NGU §0: never a dead countdown)
      if (msg.type === 'ready') {
        if (g.stage !== 'tally' && g.stage !== 'final') return 'Nothing to wait for';
        if (g.ready.indexOf(name) < 0) { g.ready.push(name); ev(s, { type: 'ready', who: name }); }
        if (live(s).every(q => g.ready.indexOf(q.name) >= 0)) { g.deadline = now; tick(s, now); }
        return null;
      }
      if (msg.type !== 'pick' && msg.type !== 'mark') return 'Not a move';
      if (g.beat) return 'One moment';
      if (g.stage !== 'pick') return 'Not time to pick';
      const h = g.hands[name], id = msg.id == null ? null : +msg.id;
      if (msg.type === 'mark') {
        if (id == null) { delete g.marks[name]; return null; }
        if (!h.some(c => c.id === id)) return 'Not in your hand';
        g.marks[name] = id; return null;
      }
      if (!h.some(c => c.id === id)) return 'Not in your hand';
      const first = g.picks[name] == null;
      g.picks[name] = id; g.marks[name] = id; delete g.auto[name];
      if (first) ev(s, { type: 'picked', who: name });
      if (allPicked(s)) beat(s, now, 'pick');
      return null;
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.pc;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) { g.beat = null; toReveal(s, now); return true; }
      if (g.stage === 'intro') { toPick(s, now); return true; }
      if (g.stage === 'pick') { let n = 0; s.players.forEach(p => { if (g.picks[p.name] == null) { autoPick(s, p.name); n++; } }); if (n) log(s, 'timeup', { n }); toReveal(s, now); return true; }
      if (g.stage === 'reveal') { afterReveal(s, now); return true; }
      if (g.stage === 'tally') { afterTally(s, now); return true; }
      if (g.stage === 'final') { finish(s, null); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.pc && s.pc.deadline ? [s.pc.deadline] : []);
    function needed(s) {
      const g = s.pc; if (!g || s.phase !== 'play' || g.beat) return [];
      if (g.stage === 'tally' || g.stage === 'final') return live(s).map(p => p.name).filter(n => g.ready.indexOf(n) < 0);
      if (g.stage !== 'pick') return [];
      return live(s).map(p => p.name).filter(n => g.picks[n] == null);
    }

    /* ---------- bots: a sensible picnic shopper ---------- */
    // how much a card is worth to player n right now (points it adds, plus a share of what it may set up). left = cards in hand.
    function value(s, n, k, left, noGull) {
      const g = s.pc, b = g.baskets[n], after = left - 1, f = fam(k);
      const cnt = ff => b.filter(x => fam(x.k) === ff).length;
      if (f === 'straw') { const c = Math.min(5, cnt('straw')); return STRAW[Math.min(5, c + 1)] - STRAW[c] + (after >= 2 && c < 4 ? 1 : 0); }
      if (f === 'bag') return cnt('bag') % 2 ? SCORE.bag : SCORE.bag * Math.min(0.8, after * 0.2);
      if (f === 'cheese') { const r = cnt('cheese') % 3; return r === 2 ? SCORE.cheese : r === 1 ? SCORE.cheese * Math.min(0.7, after * 0.15) : SCORE.cheese * Math.min(0.45, after * 0.07); }
      if (f === 'fish') return KINDS[k].pts + cnt('lemon') + (after >= 2 ? 0.3 : 0);
      if (f === 'lemon') return cnt('fish') + Math.min(2.4, after * 0.3);
      if (f === 'olive') {
        const mine = olivesOf(b), o = KINDS[k].olives, others = s.players.filter(p => p.name !== n).map(p => olivesOf(g.baskets[p.name]));
        const best = others.length ? Math.max(...others) : 0;
        return o * 1.1 + (mine + o > best && mine <= best ? 2 : 0);
      }
      if (f === 'choc') {
        const c = nm => g.kept[nm].length + g.baskets[nm].filter(x => x.k === 'choc').length;
        const mine = c(n), others = s.players.filter(p => p.name !== n).map(p => c(p.name));
        const hi = Math.max(...others), lo = Math.min(...others), late = g.round / ROUNDS;
        let v = 1.6;
        if (mine + 1 >= hi && mine <= hi) v += 2 * late + 0.6;
        if (s.players.length > 2 && mine <= lo) v += 2.5 * late + 0.6;
        return v;
      }
      if (f === 'gull') {
        if (noGull) return 2.5;
        const t = downOf(s, n); if (t === n) return 0;
        // from turn 2 on, the hand my target picks from is the one I just passed them: I know it
        if (g.turn <= 1) return 2.5;
        const th = g.hands[t]; if (!th.length) return 0;
        let bestK = null, bestV = -1;
        th.forEach(c => { const v = value(s, t, c.k, th.length, true); if (v > bestV) { bestV = v; bestK = c.k; } });
        if (bestK === 'gull') return 0;            // they would likely gull too: squawk
        return Math.max(0, value(s, n, bestK, left, true) + 0.5 * bestV - 0.8);
      }
      return 0;
    }
    function choose(s, n, noise) {
      const g = s.pc, h = g.hands[n]; let best = null, bv = -Infinity;
      h.forEach(c => { const v = value(s, n, c.k, h.length) + (noise ? Math.random() * noise : 0); if (v > bv) { bv = v; best = c.id; } });
      return best;
    }
    function botMove(s, name) {
      const g = s.pc; if (!g || s.phase !== 'play' || g.beat) return null;
      if ((g.stage === 'tally' || g.stage === 'final') && g.ready.indexOf(name) < 0) return { type: 'ready' };
      if (g.stage !== 'pick' || g.picks[name] != null) return null;
      const p = byName(s, name); if (!p || p.gone || !g.hands[name].length) return null;
      return { type: 'pick', id: choose(s, name, 1.5) };
    }
    // a player who leaves keeps the seat (the hands still go round): the bots pick for them from now on; they can't win
    function kick(s, name) {
      const g = s.pc, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, 'left', { name });
      if (live(s).length < 2) { finish(s, 'empty'); return null; }
      if (g.stage === 'pick' && !g.beat) { autoPick(s, name); if (allPicked(s)) beat(s, Date.now(), 'pick'); }
      else if ((g.stage === 'tally' || g.stage === 'final') && live(s).every(q => g.ready.indexOf(q.name) >= 0)) { g.deadline = Date.now(); tick(s, g.deadline); }
      return null;
    }

    /* ---------- view ---------- */
    // the badge on a card in my hand. { add: n } = points it adds to my basket now; { have, need, pays } = it starts or grows a
    // set that is not complete yet (have of need once it lands); { per: 1 } = a lemon with no fish yet; olives / chocolate:
    // { olives: n, lead } / { choc: n } = the count I would reach (lead: it puts me alone at the top); the gull: null
    function hint(s, n, k) {
      const g = s.pc, f = fam(k), b = g.baskets[n], cnt = ff => b.filter(x => fam(x.k) === ff).length;
      if (f === 'gull') return null;
      if (f === 'olive') {
        const mine = olivesOf(b) + KINDS[k].olives, others = s.players.filter(p => p.name !== n).map(p => olivesOf(g.baskets[p.name]));
        return { olives: mine, lead: mine > Math.max(0, ...others) };
      }
      if (f === 'choc') return { choc: (g.kept[n] || []).length + cnt('choc') + 1 };
      if (f === 'straw') { const c = Math.min(5, cnt('straw')); return { add: STRAW[Math.min(5, c + 1)] - STRAW[c] }; }
      if (f === 'bag') { const r = cnt('bag') % 2; return r === 1 ? { add: SCORE.bag } : { have: 1, need: 2, pays: SCORE.bag }; }
      if (f === 'cheese') { const r = cnt('cheese') % 3; return r === 2 ? { add: SCORE.cheese } : { have: r + 1, need: 3, pays: SCORE.cheese }; }
      if (f === 'fish') return { add: KINDS[k].pts + cnt('lemon') };
      if (f === 'lemon') { const fsh = cnt('fish'); return fsh ? { add: fsh } : { per: 1 }; }
      return null;
    }
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.pc || { hands: {}, baskets: {}, kept: {}, picks: {}, marks: {}, hist: [], gain: {}, before: {}, stats: {}, winners: [] };
      const me = name ? byName(s, name) : null, st = g.stage, over = s.phase === 'over', o = opts(s);
      const hand = me && g.hands[me.name] ? g.hands[me.name].map(c => ({ id: c.id, k: c.k, hint: s.pc ? hint(s, me.name, c.k) : null })) : [];
      const total = { intro: INTRO_MS, pick: o.pickSec * 1000, reveal: g.reveal ? g.reveal.t.end : 0, tally: TALLY_MS, final: FINAL_MS }[st] || 0;
      const basket = n => (g.baskets[n] || []).map(c => ({ id: c.id, k: c.k }));
      return {
        gameId: 'picnic', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, score: p.score, chips: p.score, gone: !!p.gone, alive: !p.gone, place: p.place, seat: i,
          done: st === 'pick' ? g.picks[p.name] != null : (st === 'tally' || st === 'final') ? (g.ready || []).indexOf(p.name) >= 0 : false, gain: g.gain[p.name] || 0, before: g.before[p.name] != null ? g.before[p.name] : p.score,
          basket: basket(p.name), choc: (g.kept[p.name] || []).length, olives: olivesOf(g.baskets[p.name] || []), handN: (g.hands[p.name] || []).length,
          down: s.pc ? downOf(s, p.name) : null })),
        stage: st || null, round: g.round || 0, rounds: ROUNDS, turn: g.turn || 0, turns: g.turns || 0, dir: g.dir || 1,
        beat: !!g.beat, beatAgo: g.beat ? now - g.beat.at : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.beat ? DONE_MS : total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        hand, mark: me && g.marks[me.name] != null ? g.marks[me.name] : null, pick: me && g.picks[me.name] != null ? g.picks[me.name] : null,
        down: me && s.pc ? downOf(s, me.name) : null, up: me && s.pc ? upOf(s, me.name) : null,
        // the hand I passed on (what my target picks from): known from turn 2 of a round
        // (it is exactly what I saw last turn minus my pick, so nothing private leaks); the gull's target picks from it
        passed: me && s.pc && st === 'pick' && g.turn > 1 && downOf(s, me.name) !== me.name ? g.hands[downOf(s, me.name)].map(c => c.k) : null,
        reveal: st === 'reveal' && g.reveal ? JSON.parse(JSON.stringify(g.reveal)) : null,
        tally: (st === 'tally' || st === 'final') && g.tally ? JSON.parse(JSON.stringify(g.tally)) : null,
        kinds: KINDS, order: ORDER, fams: FAMS, straw: STRAW, score: SCORE,
        hist: over ? JSON.parse(JSON.stringify(g.hist)) : [], stats: over ? JSON.parse(JSON.stringify(g.stats)) : {},
        winners: g.winners || [], why: g.why || null,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, KINDS, ORDER, FAMS, ROUNDS, MIN, MAX, DIRS, HAND, STRAW, SCORE, INTRO_MS, DONE_MS, REVEAL_MS, GULL_MS, TALLY_MS, FINAL_MS,
      basketPts, olivePrizes, chocPrizes, value, downOf, upOf,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Picnic = make(root.Engine);
})(this);
