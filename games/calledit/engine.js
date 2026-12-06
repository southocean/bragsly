/* Called It!: trick-taking with exact calls, as a party-lite game (the Oh Hell! / Wizard family, our own deck, scoring and text).
   Pure state machine on the room (s.ci). Design: docs/games/calledit.md.
   The deck: 52 cards, four suits (sun, moon, wave, leaf) numbered 1–13; 13 is high. No court cards, no specials.
   A game is a run of rounds whose hand size rises and falls (classic: 1 2 3 4 5 4 3 2 1). Each round:
     deal    the cards go out and the top card of the rest is turned: its suit is trumps this round (a beat).
     call    everyone secretly calls how many tricks they will take, all at once (0..hand size). Clock callSec: at zero
             a missing call is the number the player was leaning on, else a bot's estimate. All in → a beat (§5b).
     reveal  the calls flip together; the table sees the tension meter (calls vs tricks). A beat.
     play    the player after the dealer leads; follow the led suit if you can, else play anything. The highest trump wins
             the trick, else the highest card of the led suit. The winner leads the next. Clock playSec per turn: at zero
             the leaned card (if still legal), else a bot's card. A finished trick holds on the table for a beat.
     score   hit your call exactly: 10 + your call + the HOT STREAK bonus (+5 for each hit in a row before this one, up to
             +15). Miss: 0 and the streak is snapped. Everyone taps Next (bots at once) or the clock does.
   After the last round the most points wins (ties share the place). The twist (the hot streak and the meter): see the doc.
   Browser: window.CalledIt = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const SUITS = ['sun', 'moon', 'wave', 'leaf'];
    const RANKS = 13, DECK = SUITS.length * RANKS;
    const DEFAULTS = { length: 'classic', callSec: 20, playSec: 20 };
    const OPTS_OK = { length: ['short', 'classic', 'long'], callSec: [0, 15, 20, 30], playSec: [0, 15, 20, 30] };
    const PEAK = { short: 4, classic: 5, long: 7 };
    const MIN_P = 3, MAX_P = 7;
    const DEAL_MS = 1800;     // cards fly out, the trump card turns
    const DONE_MS = 900;      // the last ✓ shows before the next step (NAM-NGU §5b)
    const REVEAL_MS = 2800;   // the calls flip together, the meter fills
    const TRICK_MS = 1400;    // a full trick holds on the table, then sweeps to its winner
    const SCORE_MS = 15000;   // the round's result; Next taps itself at zero
    const HIT = 10, STREAK_STEP = 5, STREAK_MAX = 3; // hit = 10 + call + 5 × min(hits in a row before, 3)

    // Every message a player can get back from act (shown by the shell). Keys mirror strings.js err.* (D13).
    const ERR = {
      noGame: 'No game running', notIn: 'You are not in this game', wait: 'One moment', notCall: 'Not time to call',
      called: 'Already called', badCall: 'Call a number from 0 to {n}', notPlay: 'Not time to play', notTurn: 'Not your turn',
      noCard: 'That card is not in your hand', follow: 'Follow suit: play a {suit}', notReady: 'Nothing to wait for',
      host: 'Only the host can end the game', move: 'Not a move', full: 'Called It! is for 3–7 players', few: 'Called It! needs at least 3 players',
      running: 'Game already running', still: 'Game still running', remove: 'Cannot remove'
    };
    const err = (k, p) => ERR[k].replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : ''));

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    const opts = s => Object.assign({}, DEFAULTS, s.ciOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    // the log holds keys + params, drawn with t() by the UI (D13); the shell may still push plain strings
    function log(s, k, p) { s.log.push(Object.assign({ k }, p || {})); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 40) s.events.shift(); }
    const stat = (s, n, k, v) => { const st = s.ci.stats[n] || (s.ci.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const statMax = (s, n, k, v) => { const st = s.ci.stats[n] || (s.ci.stats[n] = {}); st[k] = Math.max(st[k] || 0, v); };

    /* ---------- cards ---------- */
    const card = id => ({ id, s: Math.floor(id / RANKS), r: (id % RANKS) + 1 });
    const fullDeck = () => Array.from({ length: DECK }, (_, i) => card(i));
    // the hand order on every phone (and for the shell's "hold" positions): suits in a fixed order with trumps last, low → high
    function sortHand(h, trump) {
      const key = c => (c.s === trump ? 10 : c.s) * 100 + c.r;
      return h.sort((a, b) => key(a) - key(b));
    }
    const ledSuit = g => (g.trick.length ? g.trick[0].c.s : null);
    // does card a beat card b (b is winning so far) with led suit L and trump T?
    function beats(a, b, L, T) {
      if (a.s === b.s) return a.r > b.r;
      if (a.s === T) return true;
      return false; // off-suit, not trump: never wins
    }
    function trickWinner(trick, T) {
      let w = trick[0];
      for (let i = 1; i < trick.length; i++) if (beats(trick[i].c, w.c, trick[0].c.s, T)) w = trick[i];
      return w;
    }
    function legal(hand, L) {
      if (L == null) return hand.slice();
      const f = hand.filter(c => c.s === L);
      return f.length ? f : hand.slice();
    }

    /* ---------- the run of rounds ---------- */
    function roundSizes(len, n) {
      const peak = Math.max(1, Math.min(PEAK[len] || PEAK.classic, Math.floor((DECK - 1) / n)));
      const up = []; for (let i = 1; i <= peak; i++) up.push(i);
      return up.concat(up.slice(0, -1).reverse());
    }
    // the seats taking part this round (dealt in), in table order from index i (exclusive)
    const inRound = p => !!p.dealt;
    function nextIn(s, i) {
      const n = s.players.length;
      for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (inRound(s.players[j])) return j; }
      return i;
    }
    function nextLive(s, i) {
      const n = s.players.length;
      for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (!s.players[j].gone) return j; }
      return i;
    }

    function start(s) {
      if (s.phase === 'play') return err('running');
      const names = E.seatOrder(s);
      if (names.length < MIN_P) return err('few');
      if (names.length > MAX_P) return err('full');
      const o = opts(s);
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, score: 0, chips: 0, alive: true, gone: false, place: null, hand: [],
        bid: null, won: 0, streak: 0, lean: null, leanCard: null, ready: false, dealt: false }));
      s.ci = { sizes: roundSizes(o.length, names.length), r: -1, n: 0, dealer: rnd(names.length), trump: null, trumpCard: null,
        stage: 'deal', lead: 0, turn: 0, trick: [], trickNo: 0, played: [], last: null, beat: null, deadline: null, stageAt: 0,
        hist: [], stats: {}, winners: [], why: null, res: null, gain: {}, before: {} };
      log(s, 'start', { n: names.length });
      ev(s, { type: 'start', rounds: s.ci.sizes.length });
      deal(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return err('still'); s.ci = null; return E.again(s); }

    function deal(s, now) {
      const g = s.ci;
      g.r++; g.n = g.sizes[g.r];
      if (g.r > 0) g.dealer = nextLive(s, g.dealer);
      const deck = shuffle(fullDeck());
      g.before = {}; g.gain = {}; g.res = null; g.trick = []; g.trickNo = 0; g.played = []; g.last = null;
      s.players.forEach(p => {
        g.before[p.name] = p.score;
        p.bid = null; p.won = 0; p.lean = null; p.leanCard = null; p.ready = false;
        p.dealt = !p.gone; p.hand = p.dealt ? deck.splice(0, g.n) : [];
      });
      g.trumpCard = deck.length ? deck.shift() : null;
      g.trump = g.trumpCard ? g.trumpCard.s : null;
      s.players.forEach(p => sortHand(p.hand, g.trump));
      g.lead = g.turn = nextIn(s, g.dealer);
      g.stage = 'deal'; g.beat = null; g.stageAt = now; g.deadline = now + DEAL_MS;
      s.turn = g.turn;
      log(s, 'round', { r: g.r + 1, of: g.sizes.length, n: g.n, trump: g.trump == null ? null : SUITS[g.trump] });
      ev(s, { type: 'deal', r: g.r, n: g.n, dealer: s.players[g.dealer].name, trump: g.trumpCard });
    }
    function beat(s, now, then, ms) { const g = s.ci; g.beat = { at: now, until: now + (ms || DONE_MS), then }; g.deadline = g.beat.until; }

    function toCall(s, now) {
      const g = s.ci, sec = opts(s).callSec;
      g.stage = 'call'; g.beat = null; g.stageAt = now; g.deadline = sec ? now + sec * 1000 : null;
      ev(s, { type: 'call', r: g.r });
      drive(s, now);
    }
    const allCalled = s => s.players.every(p => !inRound(p) || p.bid != null);
    function setBid(s, p, n, auto) {
      p.bid = n; p.autoBid = !!auto;
      ev(s, { type: 'called', who: p.name, auto: !!auto }); // the number stays hidden until the reveal
    }
    function toReveal(s, now) {
      const g = s.ci;
      g.stage = 'reveal'; g.beat = null; g.stageAt = now; g.deadline = now + REVEAL_MS;
      const bids = {}; s.players.forEach(p => { if (inRound(p)) bids[p.name] = p.bid; });
      const sum = Object.keys(bids).reduce((a, k) => a + bids[k], 0);
      log(s, 'reveal', { sum, n: g.n });
      ev(s, { type: 'reveal', bids, sum, n: g.n });
    }
    function toPlay(s, now) {
      const g = s.ci;
      g.stage = 'play'; g.beat = null; g.stageAt = now; g.turn = g.lead; s.turn = g.turn;
      startTurn(s, now);
    }
    function startTurn(s, now) {
      const g = s.ci, sec = opts(s).playSec;
      g.deadline = sec ? now + sec * 1000 : null; g.turnAt = now;
      ev(s, { type: 'turn', who: s.players[g.turn].name, trick: g.trickNo });
      drive(s, now);
    }

    function playCard(s, p, c, now, auto) {
      const g = s.ci;
      p.hand = p.hand.filter(x => x.id !== c.id);
      p.leanCard = null;
      g.trick.push({ who: p.name, c, auto: !!auto });
      g.played.push(c.id);
      const L = g.trick[0].c.s, off = g.trick.length > 1 && c.s !== L;
      ev(s, { type: 'play', who: p.name, card: c, lead: g.trick.length === 1, trumped: off && c.s === g.trump, off, auto: !!auto });
      const inN = s.players.filter(inRound).length;
      if (g.trick.length >= inN) {
        const w = trickWinner(g.trick, g.trump), wp = byName(s, w.who);
        wp.won++;
        g.last = { cards: g.trick.slice(), winner: w.who, no: g.trickNo };
        stat(s, w.who, 'tricks');
        ev(s, { type: 'trick', winner: w.who, no: g.trickNo, card: w.c, won: wp.won, bid: wp.bid, over: wp.won === wp.bid + 1 });
        g.deadline = null;
        beat(s, now, 'trick', TRICK_MS);
        return;
      }
      g.turn = nextIn(s, g.turn); s.turn = g.turn;
      startTurn(s, now);
    }
    function afterTrick(s, now) {
      const g = s.ci, w = g.last.winner;
      g.trick = []; g.trickNo++;
      if (g.trickNo >= g.n) { scoreRound(s, now); return; }
      g.lead = g.turn = s.players.indexOf(byName(s, w)); s.turn = g.turn;
      startTurn(s, now);
    }

    function scoreRound(s, now) {
      const g = s.ci, rows = [];
      s.players.forEach(p => {
        if (!inRound(p)) return;
        const hit = p.won === p.bid, before = p.streak;
        const bonus = hit ? STREAK_STEP * Math.min(before, STREAK_MAX) : 0;
        const pts = hit ? HIT + p.bid + bonus : 0;
        p.streak = hit ? before + 1 : 0;
        p.score += pts; p.chips = p.score; g.gain[p.name] = pts;
        stat(s, p.name, 'rounds'); if (hit) stat(s, p.name, 'hits'); statMax(s, p.name, 'best', p.streak);
        if (hit && p.bid === 0 && g.n >= 3) stat(s, p.name, 'zeros');
        if (hit && p.bid === g.n && g.n >= 2) stat(s, p.name, 'sweeps');
        rows.push({ name: p.name, bid: p.bid, won: p.won, hit, pts, bonus, streak: p.streak, snapped: !hit && before >= 2 ? before : 0, gone: !!p.gone, auto: !!p.autoBid });
      });
      const sum = rows.reduce((a, x) => a + x.bid, 0);
      g.hist.push({ r: g.r, n: g.n, trump: g.trumpCard, sum, rows });
      g.res = { rows, sum };
      rows.forEach(x => {
        if (x.hit) log(s, 'hit', { name: x.name, bid: x.bid, pts: x.pts, streak: x.streak });
        else log(s, 'miss', { name: x.name, bid: x.bid, won: x.won, snapped: x.snapped });
      });
      ev(s, { type: 'score', r: g.r, rows: JSON.parse(JSON.stringify(rows)) });
      if (g.r + 1 >= g.sizes.length) { finish(s, null); return; }
      g.stage = 'score'; g.beat = null; g.stageAt = now; g.deadline = now + SCORE_MS;
      s.players.forEach(p => { p.ready = !!p.gone; });
      drive(s, now);
    }
    const allReady = s => live(s).every(p => p.ready);

    function finish(s, why) {
      const g = s.ci; g.stage = 'end'; g.beat = null; g.deadline = null; g.why = why || null; g.stageAt = Date.now();
      const ranked = s.players.slice().sort((a, b) => b.score - a.score);
      let place = 0, last = null;
      ranked.forEach((p, i) => { if (p.score !== last) { place = i + 1; last = p.score; } p.place = place; });
      g.winners = ranked.filter(p => p.place === 1).map(p => p.name);
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, 'win', { names: g.winners.slice() });
      ev(s, { type: 'gameover', winners: g.winners.slice(), why: why || null });
    }

    /* Players who left keep their seat for the round; the engine plays for them at once (they are never "needed").
       From the next round they are not dealt in. */
    function drive(s, now) {
      const g = s.ci;
      if (s.phase !== 'play' || g.beat) return;
      if (g.stage === 'call') {
        s.players.forEach(p => { if (inRound(p) && p.gone && p.bid == null) setBid(s, p, estimate(s, p), true); });
        if (allCalled(s)) beat(s, now, 'call');
      } else if (g.stage === 'play') {
        const p = s.players[g.turn];
        if (p && p.gone) playCard(s, p, choose(s, p), now, true);
      } else if (g.stage === 'score') {
        if (allReady(s)) beat(s, now, 'score');
      }
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.ci, p = byName(s, name);
      if (!g || s.phase !== 'play') return err('noGame');
      if (!p || p.gone) return err('notIn');
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return err('host'); finish(s, 'host'); return null; }
      if (msg.type === 'lean') { // a private draft: the number on my picker, or the card I lifted; the clock uses it at zero
        if (g.stage === 'call' && inRound(p) && p.bid == null) { const n = +msg.n; if (Number.isInteger(n) && n >= 0 && n <= g.n) p.lean = n; return null; }
        if (g.stage === 'play' && inRound(p)) { p.leanCard = p.hand.some(c => c.id === +msg.id) ? +msg.id : null; return null; }
        return null;
      }
      if (g.beat) return err('wait');
      if (msg.type === 'call') {
        if (g.stage !== 'call') return err('notCall');
        if (!inRound(p)) return err('notIn');
        if (p.bid != null) return err('called');
        const n = +msg.n;
        if (!Number.isInteger(n) || n < 0 || n > g.n) return err('badCall', { n: g.n });
        setBid(s, p, n, false);
        if (allCalled(s)) beat(s, now, 'call');
        return null;
      }
      if (msg.type === 'play') {
        if (g.stage !== 'play') return err('notPlay');
        if (s.players[g.turn] !== p) return err('notTurn');
        const c = p.hand.find(x => x.id === +msg.id);
        if (!c) return err('noCard');
        const L = ledSuit(g);
        if (legal(p.hand, L).indexOf(c) < 0) return err('follow', { suit: SUITS[L] });
        playCard(s, p, c, now, false);
        return null;
      }
      if (msg.type === 'ready') {
        if (g.stage !== 'score') return err('notReady');
        if (!p.ready) { p.ready = true; ev(s, { type: 'ready', who: name }); }
        if (allReady(s)) beat(s, now, 'score');
        return null;
      }
      return err('move');
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.ci;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) {
        const then = g.beat.then; g.beat = null;
        if (then === 'call') toReveal(s, now);
        else if (then === 'trick') afterTrick(s, now);
        else if (then === 'score') deal(s, now);
        return true;
      }
      if (g.stage === 'deal') { toCall(s, now); return true; }
      if (g.stage === 'call') {
        s.players.forEach(p => { if (inRound(p) && p.bid == null) { setBid(s, p, p.lean != null ? p.lean : estimate(s, p), true); log(s, 'autoCall', { name: p.name }); } });
        beat(s, now, 'call');
        return true;
      }
      if (g.stage === 'reveal') { toPlay(s, now); return true; }
      if (g.stage === 'play') {
        const p = s.players[g.turn], L = ledSuit(g), ok = legal(p.hand, L);
        const lc = p.leanCard != null ? ok.find(c => c.id === p.leanCard) : null;
        log(s, 'autoPlay', { name: p.name });
        playCard(s, p, lc || choose(s, p), now, true);
        return true;
      }
      if (g.stage === 'score') { s.players.forEach(p => { p.ready = true; }); deal(s, now); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.ci && s.ci.deadline ? [s.ci.deadline] : []);
    function needed(s) {
      const g = s.ci; if (!g || s.phase !== 'play' || g.beat) return [];
      if (g.stage === 'call') return s.players.filter(p => inRound(p) && !p.gone && p.bid == null).map(p => p.name);
      if (g.stage === 'play') { const p = s.players[g.turn]; return p && !p.gone ? [p.name] : []; }
      if (g.stage === 'score') return live(s).filter(p => !p.ready).map(p => p.name);
      return [];
    }

    /* ---------- bots ---------- */
    // cards I can't see: not in my hand, not played this round, not the turned trump card
    function unseen(s, p) {
      const g = s.ci, mine = {}; p.hand.forEach(c => { mine[c.id] = 1; });
      g.played.forEach(id => { mine[id] = 1; });
      if (g.trumpCard) mine[g.trumpCard.id] = 1;
      return fullDeck().filter(c => !mine[c.id]);
    }
    // the expected number of tricks this hand takes (the call), from per-card chances
    function expectTricks(s, p) {
      const g = s.ci, h = p.hand.length, T = g.trump, np = s.players.filter(inRound).length;
      const un = unseen(s, p), U = un.length || 1;
      const q = Math.min(1, (np - 1) * h / U);                 // chance one unseen card sits in some opponent's hand
      const iLead = s.players.indexOf(p) === g.lead;
      const reach = iLead ? 1 : Math.min(1, 0.3 + 0.3 * (h - 1)); // short hands: my suit may never be led
      const trumpsUn = T == null ? 0 : un.filter(c => c.s === T).length;
      const myTrumps = T == null ? 0 : p.hand.filter(c => c.s === T).length;
      let e = 0;
      p.hand.forEach(c => {
        const higher = un.filter(x => x.s === c.s && x.r > c.r).length;
        const pHigh = Math.pow(1 - q, higher);
        if (c.s === T) {
          e += pHigh + (1 - pHigh) * (h >= 3 && myTrumps < h ? 0.25 : 0);
        } else {
          const suitUn = un.filter(x => x.s === c.s).length;
          const v = Math.pow(1 - suitUn / U, h);                // one opponent is void in the suit…
          const t = 1 - Math.pow(1 - trumpsUn / U, h);          // …and holds a trump
          const ruff = 1 - Math.pow(1 - v * t, np - 1);
          e += pHigh * (1 - ruff) * reach;
        }
      });
      return e;
    }
    function estimate(s, p) {
      const n = s.ci.n;
      // ×1.2: the per-card chances are cautious (they ignore that a ducking table hands out tricks); tuned in the sim so
      // the table's calls land around the trick count, over about as often as under (the meter has tension)
      return Math.max(0, Math.min(n, Math.round(expectTricks(s, p) * 1.2)));
    }
    const danger = (c, T) => c.r + (c.s === T ? RANKS : 0);
    const lowest = (cs, T) => cs.slice().sort((a, b) => danger(a, T) - danger(b, T))[0];
    const highest = (cs, T) => cs.slice().sort((a, b) => danger(b, T) - danger(a, T))[0];
    // a card nobody can beat in its own suit any more (only a trump could still take it)
    function boss(c, un) { return !un.some(x => x.s === c.s && x.r > c.r); }

    /* A card for player p: call-aware. Needs tricks → win cheaply, cash sure winners; at the call → duck under the winner,
       dump the high cards; already over → play high and spoil. */
    function choose(s, p) {
      const g = s.ci, T = g.trump, L = ledSuit(g), ok = legal(p.hand, L);
      if (ok.length === 1) return ok[0];
      const need = (p.bid == null ? estimate(s, p) : p.bid) - p.won, left = p.hand.length;
      const un = unseen(s, p);
      if (!g.trick.length) { // leading
        if (need === 0) {
          const side = ok.filter(c => c.s !== T);
          return lowest(side.length ? side : ok, T);
        }
        if (need < 0) return highest(ok, T);
        const sure = ok.filter(c => boss(c, un));
        const sureSide = sure.filter(c => c.s !== T);
        if (sureSide.length) return highest(sureSide, T);
        if (sure.length) return highest(sure, T);
        if (need >= left) return highest(ok, T);
        const side = ok.filter(c => c.s !== T);
        return lowest(side.length ? side : ok, T);
      }
      const inN = s.players.filter(inRound).length, later = inN - g.trick.length - 1;
      const w = trickWinner(g.trick, T).c;
      const win = ok.filter(c => beats(c, w, L, T)), lose = ok.filter(c => !beats(c, w, L, T));
      if (need > 0) {
        if (!win.length) return lowest(ok, T);
        if (later === 0) return lowest(win, T);
        const safe = win.filter(c => boss(c, un) && (c.s === T || c.s === L));
        if (safe.length) return lowest(safe, T);
        return highest(win, T);
      }
      if (need === 0) {
        if (lose.length) return highest(lose, T);
        return later === 0 ? highest(win, T) : lowest(win, T);
      }
      return highest(ok, T); // over the call: spoil
    }

    function botMove(s, name) {
      const g = s.ci, p = byName(s, name);
      if (!g || s.phase !== 'play' || g.beat || !p || p.gone) return null;
      if (g.stage === 'call') return inRound(p) && p.bid == null ? { type: 'call', n: estimate(s, p) } : null;
      if (g.stage === 'play') return s.players[g.turn] === p ? { type: 'play', id: choose(s, p).id } : null;
      if (g.stage === 'score') return p.ready ? null : { type: 'ready' };
      return null;
    }

    // a player who leaves keeps the seat for this round (the engine plays for them), and is not dealt in again
    function kick(s, name) {
      const g = s.ci, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return err('remove');
      p.gone = true; p.alive = false; p.ready = true;
      log(s, 'left', { name });
      ev(s, { type: 'left', who: name });
      if (live(s).length < 2) { finish(s, 'empty'); return null; }
      drive(s, Date.now());
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.ci || { sizes: [], trick: [], hist: [], gain: {}, before: {}, stats: {}, winners: [] };
      const me = name ? byName(s, name) : null, o = opts(s), st = g.stage, over = s.phase === 'over';
      const showBids = st === 'reveal' || st === 'play' || st === 'score' || over || (g.beat && g.beat.then === 'trick');
      const L = s.ci ? ledSuit(g) : null;
      const myTurn = !!(me && s.ci && st === 'play' && !g.beat && s.players[g.turn] === me);
      const can = myTurn ? legal(me.hand, L).map(c => c.id) : [];
      // the follow-suit help: why these cards (D: "can I follow suit?")
      let help = null;
      if (me && s.ci && st === 'play' && inRound(me) && me.hand.length) {
        const has = L != null && me.hand.some(c => c.s === L);
        help = L == null ? { k: 'lead' } : has ? { k: 'follow', suit: SUITS[L] } : { k: 'free', suit: SUITS[L], trump: g.trump == null ? null : SUITS[g.trump], hasTrump: me.hand.some(c => c.s === g.trump) };
      }
      const inP = s.players.filter(inRound);
      const bidSum = showBids ? inP.reduce((a, p) => a + (p.bid || 0), 0) : null;
      // the tension meter: tricks still wanted (by players under their call) vs tricks still to play
      const tricksLeft = s.ci ? g.n - g.trickNo - (g.beat && g.beat.then === 'trick' ? 1 : 0) : 0;
      const want = showBids ? inP.reduce((a, p) => a + Math.max(0, (p.bid || 0) - p.won), 0) : null;
      const total = { deal: DEAL_MS, call: o.callSec * 1000, reveal: REVEAL_MS, play: o.playSec * 1000, score: SCORE_MS }[st] || 0;
      const winNow = s.ci && g.trick.length ? trickWinner(g.trick, g.trump).who : null;
      return {
        gameId: 'calledit', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        suits: SUITS, ranks: RANKS,
        players: s.players.map((p, i) => ({
          name: p.name, seat: i, score: p.score, chips: p.score, gone: !!p.gone, alive: !p.gone, place: p.place, dealt: inRound(p),
          count: p.hand.length, called: p.bid != null, bid: showBids || (me === p) ? p.bid : null, autoBid: showBids ? !!p.autoBid : false,
          won: p.won, streak: p.streak, ready: !!p.ready, dealer: !!s.ci && i === g.dealer,
          gain: g.gain[p.name] || 0, before: g.before[p.name] != null ? g.before[p.name] : p.score
        })),
        stage: st || null, round: s.ci ? g.r + 1 : 0, rounds: g.sizes.length, sizes: g.sizes.slice(), n: g.n || 0,
        trump: g.trump == null ? null : SUITS[g.trump], trumpCard: g.trumpCard || null,
        dealer: s.ci && s.players[g.dealer] ? s.players[g.dealer].name : null,
        turn: s.ci && st === 'play' && !g.beat ? s.players[g.turn].name : null,
        lead: s.ci && s.players[g.lead] ? s.players[g.lead].name : null, led: L == null ? null : SUITS[L],
        trick: (g.trick || []).map(x => ({ who: x.who, c: x.c, auto: !!x.auto })), winning: winNow,
        last: g.last ? { cards: g.last.cards.map(x => ({ who: x.who, c: x.c })), winner: g.last.winner, no: g.last.no } : null,
        trickNo: g.trickNo || 0, tricksLeft, bidSum, want, meter: showBids ? { sum: bidSum, n: g.n, over: bidSum - g.n, want, left: tricksLeft } : null,
        hand: me ? me.hand.slice() : [], can, help, myTurn, myBid: me ? me.bid : null, myLean: me ? (st === 'call' ? me.lean : me.leanCard) : null,
        canCall: !!(me && st === 'call' && !g.beat && inRound(me) && me.bid == null),
        canReady: !!(me && st === 'score' && !g.beat && !me.ready),
        res: (st === 'score' || over) && g.res ? JSON.parse(JSON.stringify(g.res)) : null,
        beat: !!g.beat, beatThen: g.beat ? g.beat.then : null, beatAgo: g.beat ? now - g.beat.at : null, beatMs: g.beat ? Math.max(0, g.beat.until - now) : 0,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.beat ? g.beat.until - g.beat.at : total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        hist: JSON.parse(JSON.stringify(g.hist || [])), stats: over ? JSON.parse(JSON.stringify(g.stats || {})) : {},
        winners: g.winners || [], why: g.why || null,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, SUITS, RANKS, DECK, PEAK, MIN_P, MAX_P, DEAL_MS, DONE_MS, REVEAL_MS, TRICK_MS, SCORE_MS, HIT, STREAK_STEP, STREAK_MAX, ERR,
      card, beats, trickWinner, legal, roundSizes, expectTricks, estimate, choose,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.CalledIt = make(root.Engine);
})(this);
