/* Spin Cycle: shed your hand first (our lite take on the colour-matching shedding motif). Pure state machine on the room
   (s.sc). Browser: window.SpinCycle = make(window.Engine). Node / server: require(...)(E).
   A laundromat. Your hand is your laundry basket: be the first to empty it.
   THE DECK (85): five LOADS (whites, orange stripes, teal checks, violet zigzags, darks) × six GARMENTS (sock, undies, tee,
     jeans, dress, hoodie) × 2 = 60; per load two OUT OF ORDER (the next player misses a go), one SPIN and one HEAP (+3); three
     BLEACH (wild: pick the load) and two OVERFLOW (wild: pick the load, and the next player takes 5). Six cards a hand.
   A TURN: put down a card that matches the load in play or the top card's garment (sock on sock, Spin on Spin), or a wild.
     Can't or won't: draw one. If it fits you may put it down at once; otherwise (or Keep) your go ends.
   PILE ON (lobby option, on by default): a Heap or an Overflow passes to the next player, who either piles another Heap or
     Overflow on top (it grows and moves on) or takes the lot, and their go ends. With it off, the next player takes it at
     once and misses their go.
   THE SPIN (our twist): a Spin turns the direction round, then the drum spins: everyone at once picks one card from their
     basket, and every picked card tumbles to the next player in the new direction. Counts never change; who holds what does.
   No last-card call (lite cut): a basket down to one card shows on its seat. The first to empty their basket wins the hand and
     scores a point for every card left in the other baskets. A fixed number of hands (1 / 2 / 3, default 2: a lite game of about 15 minutes at most); most points wins.
   No player-visible text here: log lines are { k, p } (keys in games/spin/strings.js) and the UI draws them with t(). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { hands: 2, turnSec: 20, pileOn: 1 };
    const OPTS_OK = { hands: [1, 2, 3], turnSec: [15, 20, 30, 0], pileOn: [1, 0] };
    const MIN = 2, MAX = 8, HAND = 6;
    const LOADS = ['w', 'o', 't', 'v', 'k'];                       // whites, orange (stripes), teal (checks), violet (zigzags), darks
    const KINDS = ['sock', 'undies', 'tee', 'jeans', 'dress', 'hoodie'];
    const ACTIONS = ['out', 'spin', 'heap'];
    const WILDS = ['bleach', 'over'];
    const COPIES = { garment: 2, out: 2, spin: 1, heap: 1, bleach: 3, over: 2 };
    const PEN = { heap: 3, over: 5 };
    const DREW_SEC = 8;           // a drawn card that fits: put it down or keep it
    const PASS_SEC = 15;          // the Spin: everyone picks a card to pass
    const PASS_OFF_SEC = 25;      // ... and with the turn clock Off: one idle player must not freeze the whole table
    const DONE_MS = 900;          // the last pick shows before the tumble (NAM-NGU §5b)
    const TUMBLE_MS = 1900;       // the cards tumble round the table
    const OUT_MS = 2200;          // the winning card lands before the board
    const BOARD_MS = 25000;       // the hand's board: Next hand, or everyone ready
    const MAX_TURNS = 240;        // a soft cap: a hand this long ends with the fewest cards winning (about 1 hand in 300 at 8 players in the sim)

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    function log(s, k, p) { s.log.push({ k: 'spin.log.' + k, p: p || {} }); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 40) s.events.shift(); }
    const CAP7 = 2;               // 6–8 players play at most 2 hands (6 at 3 hands would promise 16 minutes): every lobby promise stays under 15 minutes
    const opts = s => { const o = Object.assign({}, DEFAULTS, s.scOpts || {}); if ((s.players || []).length >= 6 && o.hands > CAP7) o.hands = CAP7; return o; };
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const stat = (s, n, k, v) => { const st = s.sc.stats[n] || (s.sc.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const statMax = (s, n, k, v) => { const st = s.sc.stats[n] || (s.sc.stats[n] = {}); if (!(st[k] >= v)) st[k] = v; };

    /* ---------- cards: ids like 'o-sock-1', 'k-out-2', 'x-bleach-3' ---------- */
    const loadOf = c => (c[0] === 'x' ? null : c[0]);
    const kindOf = c => c.slice(2, c.lastIndexOf('-'));
    const isWild = c => c[0] === 'x';
    const isPen = c => PEN[kindOf(c)] != null;
    const isGarment = c => KINDS.indexOf(kindOf(c)) >= 0;
    function newDeck() {
      const d = [];
      LOADS.forEach(l => {
        KINDS.forEach(k => { for (let i = 1; i <= COPIES.garment; i++) d.push(l + '-' + k + '-' + i); });
        ACTIONS.forEach(k => { for (let i = 1; i <= COPIES[k]; i++) d.push(l + '-' + k + '-' + i); });
      });
      WILDS.forEach(k => { for (let i = 1; i <= COPIES[k]; i++) d.push('x-' + k + '-' + i); });
      return shuffle(d);
    }
    const ORDER = LOADS.concat(['x']), KORDER = KINDS.concat(ACTIONS, WILDS);
    const sortHand = h => h.slice().sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]) || KORDER.indexOf(kindOf(a)) - KORDER.indexOf(kindOf(b)) || (a < b ? -1 : 1));
    const top = s => s.sc.pile[s.sc.pile.length - 1];
    function canPlay(s, c) {
      const g = s.sc;
      if (g.pending) return isPen(c);
      if (g.drew) return c === g.drew && fits(s, c);
      return fits(s, c);
    }
    const fits = (s, c) => isWild(c) || loadOf(c) === s.sc.color || kindOf(c) === kindOf(top(s));

    /* ---------- seats and turns ---------- */
    const idxOf = (s, n) => s.players.findIndex(p => p.name === n);
    // k live seats along the direction from seat i (gone players are skipped)
    function step(s, i, k) {
      const n = s.players.length, d = s.sc.dir;
      let j = i;
      for (let m = 0; m < k; m++) { for (let x = 0; x < n; x++) { j = ((j + d) % n + n) % n; if (!s.players[j].gone) break; } }
      return j;
    }
    function draw(s, n) {
      const g = s.sc, out = [];
      for (let i = 0; i < n; i++) {
        if (!g.deck.length) {
          if (g.pile.length <= 1) break;
          const t = g.pile.pop(); g.deck = shuffle(g.pile); g.pile = [t];
          ev(s, { type: 'reshuffle', n: g.deck.length });
        }
        out.push(g.deck.pop());
      }
      return out;
    }
    function give(s, p, cards) { p.hand = sortHand(p.hand.concat(cards)); }

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < MIN) return 'Spin Cycle needs at least 2 players';
      if (ns.length > MAX) return 'Spin Cycle is for 2–8 players';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = ns.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [], gain: 0 }));
      s.sc = { stage: null, handNo: 0, dealer: rnd(ns.length) - 1, turn: -1, dir: 1, color: null, deck: [], pile: [], drew: null,
        pending: 0, pendBy: [], passes: {}, swap: {}, spinBy: null, nextTurn: -1, beat: null, deadline: null, stageAt: 0,
        result: null, ready: [], hist: [], stats: {}, turns: 0, last: null, winners: [] };
      log(s, 'start', { n: ns.length, hands: opts(s).hands });
      deal(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.sc = null; return E.again(s); }

    function deal(s, now) {
      const g = s.sc, n = s.players.length;
      g.handNo++; g.result = null; g.ready = []; g.drew = null; g.pending = 0; g.pendBy = []; g.passes = {}; g.swap = {}; g.dir = 1; g.turns = 0; g.last = null; g.beat = null;
      g.deck = newDeck(); g.pile = [];
      do { g.dealer = (g.dealer + 1) % n; } while (s.players[g.dealer].gone);
      s.players.forEach(p => { p.hand = []; p.gain = 0; });
      for (let r = 0; r < HAND; r++) for (let k = 1; k <= n; k++) { const p = s.players[(g.dealer + k) % n]; if (!p.gone) p.hand.push(g.deck.pop()); }
      s.players.forEach(p => { p.hand = sortHand(p.hand); });
      // the first card turns face up; an action or a wild goes back under the deck (lite: the hand starts plain)
      let t = g.deck.pop();
      while (!isGarment(t)) { g.deck.unshift(t); t = g.deck.pop(); }
      g.pile.push(t); g.color = loadOf(t);
      const first = step(s, g.dealer, 1);
      log(s, 'deal', { hand: g.handNo, of: opts(s).hands });
      ev(s, { type: 'deal', hand: g.handNo, top: t, dealer: s.players[g.dealer].name });
      setTurn(s, first, now);
    }
    function setTurn(s, i, now) {
      const g = s.sc;
      g.stage = 'turn'; g.turn = i; g.drew = null; g.beat = null; g.stageAt = now;
      g.deadline = opts(s).turnSec ? now + opts(s).turnSec * 1000 : null;
      g.turns++;
      ev(s, { type: 'turn', who: s.players[i].name, pending: g.pending });
    }
    const cur = s => s.players[s.sc.turn];

    function play(s, p, c, color, now) {
      const g = s.sc, k = kindOf(c);
      p.hand = p.hand.filter(x => x !== c);
      g.pile.push(c);
      g.color = isWild(c) ? color : loadOf(c); g.drew = null;
      stat(s, p.name, 'played');
      if (PEN[k]) stat(s, p.name, k);
      g.last = { by: p.name, card: c, color: g.color };
      log(s, 'play', { name: p.name, card: c, color: isWild(c) ? g.color : null });
      ev(s, { type: 'play', by: p.name, card: c, color: g.color, left: p.hand.length, pending: g.pending + (PEN[k] || 0) });
      if (p.hand.length === 1) { ev(s, { type: 'last', who: p.name }); log(s, 'last', { name: p.name }); }
      const i = g.turn;
      if (PEN[k]) {
        g.pending += PEN[k]; g.pendBy.push(p.name);
        const vi = step(s, i, 1), vic = s.players[vi];
        if (!p.hand.length || !opts(s).pileOn) {
          // it lands at once: on the way out, or with Pile on off (and the victim misses their go)
          takePile(s, vic, now, p.name);
          if (!p.hand.length) return outHand(s, p, now);
          return setTurn(s, step(s, vi, 1), now);
        }
        ev(s, { type: 'pile', by: p.name, to: vic.name, n: g.pending });
        return setTurn(s, vi, now);
      }
      if (!p.hand.length) return outHand(s, p, now);
      if (k === 'out') {
        const vi = step(s, i, 1);
        stat(s, p.name, 'outs');
        log(s, 'skip', { name: s.players[vi].name, by: p.name });
        ev(s, { type: 'skip', who: s.players[vi].name, by: p.name });
        return setTurn(s, step(s, vi, 1), now);
      }
      if (k === 'spin') {
        g.dir = -g.dir; stat(s, p.name, 'spins');
        log(s, 'spin', { name: p.name });
        ev(s, { type: 'spin', by: p.name, dir: g.dir });
        return toSpin(s, p.name, step(s, i, 1), now);
      }
      return setTurn(s, step(s, i, 1), now);
    }
    function takePile(s, p, now, by) {
      const g = s.sc, k = g.pending, got = draw(s, k);
      give(s, p, got);
      stat(s, p.name, 'taken', got.length); statMax(s, p.name, 'pileMax', got.length);
      if (g.pendBy.length > 1) g.pendBy.forEach(n => statMax(s, n, 'stackMax', g.pendBy.length));
      log(s, 'take', { name: p.name, n: got.length });
      ev(s, { type: 'take', who: p.name, n: got.length, by: by || g.pendBy[g.pendBy.length - 1] || null, stack: g.pendBy.length });
      g.pending = 0; g.pendBy = [];
    }

    /* ---------- the Spin: everyone passes one card along the new direction ---------- */
    function toSpin(s, by, next, now) {
      const g = s.sc;
      g.stage = 'spin'; g.spinBy = by; g.nextTurn = next; g.passes = {}; g.swap = {}; g.stageAt = now; g.beat = null;
      g.deadline = now + (opts(s).turnSec ? PASS_SEC : PASS_OFF_SEC) * 1000;
      s.players.forEach(p => { if (p.gone) return; if (!p.hand.length) g.passes[p.name] = null; });
      if (allPassed(s)) beat(s, now, 'tumble');
    }
    const spinners = s => s.players.filter(p => !p.gone && p.hand.length);
    const allPassed = s => spinners(s).every(p => s.sc.passes[p.name] != null);
    function beat(s, now, then) { const g = s.sc; g.beat = { at: now, until: now + DONE_MS, then }; g.deadline = g.beat.until; }
    function toTumble(s, now) {
      const g = s.sc, ps = spinners(s), moves = [];
      // every picked card moves one live seat along the direction, all at once
      ps.forEach(p => { const to = s.players[step(s, idxOf(s, p.name), 1)]; moves.push({ from: p.name, to: to.name, card: g.passes[p.name] }); });
      moves.forEach(m => { const p = byName(s, m.from); p.hand = p.hand.filter(x => x !== m.card); });
      moves.forEach(m => { const q = byName(s, m.to); give(s, q, [m.card]); });
      g.swap = {};
      moves.forEach(m => { (g.swap[m.from] = g.swap[m.from] || {}).gave = m.card; (g.swap[m.to] = g.swap[m.to] || {}).got = m.card; (g.swap[m.from]).to = m.to; (g.swap[m.to]).from = m.from; });
      g.stage = 'tumble'; g.beat = null; g.stageAt = now; g.deadline = now + TUMBLE_MS;
      log(s, 'tumble', { n: moves.length });
      ev(s, { type: 'tumble', dir: g.dir, moves: moves.map(m => ({ from: m.from, to: m.to })) });
      s.players.forEach(p => { if (!p.gone && p.hand.length === 1) ev(s, { type: 'last', who: p.name }); });
    }

    /* ---------- the end of a hand ---------- */
    function outHand(s, w, now) {
      const g = s.sc;
      const rows = s.players.map(p => ({ name: p.name, left: sortHand(p.hand), pts: p.name === w.name ? 0 : p.hand.length, gone: !!p.gone }));
      const gain = rows.reduce((a, r) => a + r.pts, 0);
      w.score += gain; w.chips = w.score; w.gain = gain;
      stat(s, w.name, 'handWins'); statMax(s, w.name, 'bestHand', gain);
      g.result = { winner: w.name, rows, gain, last: top(s), hand: g.handNo, before: {} };
      s.players.forEach(p => { g.result.before[p.name] = p.score - (p.name === w.name ? gain : 0); });
      g.hist.push({ hand: g.handNo, winner: w.name, gain, scores: Object.fromEntries(s.players.map(p => [p.name, p.score])) });
      g.stage = 'out'; g.turn = -1; g.drew = null; g.pending = 0; g.pendBy = []; g.stageAt = now; g.deadline = now + OUT_MS; g.beat = null;
      log(s, 'out', { name: w.name, n: gain });
      ev(s, { type: 'out', who: w.name, gain, card: top(s) });
    }
    function toBoard(s, now) {
      const g = s.sc;
      if (g.handNo >= opts(s).hands) return finish(s, 'hands');
      g.stage = 'board'; g.stageAt = now; g.deadline = now + BOARD_MS; g.ready = [];
      s.players.forEach(p => { if (p.gone) g.ready.push(p.name); });
      ev(s, { type: 'board', hand: g.handNo });
    }
    function finish(s, why) {
      const g = s.sc;
      const ranked = s.players.slice().sort((a, b) => b.score - a.score);
      const best = ranked.filter(p => !p.gone).length ? Math.max.apply(null, ranked.filter(p => !p.gone).map(p => p.score)) : 0;
      g.winners = best > 0 ? s.players.filter(p => !p.gone && p.score === best).map(p => p.name) : [];
      let place = 0, prev = null;
      ranked.forEach((p, i) => { if (p.score !== prev) { place = i + 1; prev = p.score; } p.place = place; p.chips = p.score; });
      g.stage = 'end'; g.beat = null; g.deadline = null; g.stageAt = Date.now(); g.why = why;
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, g.winners.length ? 'win' : 'ended', { names: g.winners.slice(), n: g.winners.length });
      ev(s, { type: 'gameover', winners: g.winners.slice(), why });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.sc, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') {
        if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game';
        finish(s, 'host'); return null;
      }
      if (msg.type === 'ready') {
        if (g.stage !== 'board') return null;
        if (g.ready.indexOf(name) < 0) { g.ready.push(name); ev(s, { type: 'ready', who: name }); }
        if (s.players.every(q => q.gone || g.ready.indexOf(q.name) >= 0)) deal(s, now);
        return null;
      }
      if (['play', 'draw', 'keep', 'pass'].indexOf(msg.type) < 0) return 'Not a move';
      if (g.beat) return 'One moment';
      if (msg.type === 'pass') {
        if (g.stage !== 'spin') return 'Not time to pass';
        if (!p.hand.length) return 'Nothing to pass';
        if (g.passes[name] != null) return 'Already passed';
        if (p.hand.indexOf(msg.card) < 0) return 'Not in your basket';
        g.passes[name] = msg.card; stat(s, name, 'passed');
        ev(s, { type: 'passed', who: name });
        if (allPassed(s)) beat(s, now, 'tumble');
        return null;
      }
      if (g.stage !== 'turn') return 'Not now';
      if (cur(s) !== p) return 'Not your turn';
      if (msg.type === 'draw') {
        if (g.drew) return 'You already drew';
        if (g.pending) { takePile(s, p, now); return setTurn(s, step(s, g.turn, 1), now); }
        const got = draw(s, 1);
        stat(s, name, 'drew');
        if (!got.length) { ev(s, { type: 'draw', who: name, n: 0 }); return setTurn(s, step(s, g.turn, 1), now); }
        give(s, p, got);
        ev(s, { type: 'draw', who: name, n: 1 });
        if (fits(s, got[0])) { g.drew = got[0]; g.deadline = opts(s).turnSec ? now + DREW_SEC * 1000 : null; return null; }
        log(s, 'drew', { name });
        return setTurn(s, step(s, g.turn, 1), now);
      }
      if (msg.type === 'keep') {
        if (!g.drew) return 'Draw first';
        log(s, 'drew', { name });
        ev(s, { type: 'keep', who: name });
        return setTurn(s, step(s, g.turn, 1), now);
      }
      // play
      const c = msg.card;
      if (p.hand.indexOf(c) < 0) return 'Not in your basket';
      if (g.drew && c !== g.drew) return 'Only the card you drew';
      if (!canPlay(s, c)) return g.pending ? 'Pile on with a Heap or an Overflow, or take it' : 'That does not match';
      if (isWild(c) && LOADS.indexOf(msg.color) < 0) return 'Pick a load';
      play(s, p, c, msg.color, now);
      return null;
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.sc;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) { g.beat = null; toTumble(s, now); return true; }
      if (g.stage === 'turn') {
        const p = cur(s);
        if (g.turns > MAX_TURNS) { const w = live(s).slice().sort((a, b) => a.hand.length - b.hand.length)[0]; outHand(s, w, now); return true; }
        log(s, 'timeup', { name: p.name });
        ev(s, { type: 'timeup', who: p.name });
        if (g.drew) { act(s, p.name, { type: 'keep' }, now); return true; }
        act(s, p.name, { type: 'draw' }, now);
        if (g.stage === 'turn' && cur(s) === p && g.drew) act(s, p.name, { type: 'keep' }, now);
        return true;
      }
      if (g.stage === 'spin') {
        spinners(s).forEach(p => { if (g.passes[p.name] == null) { g.passes[p.name] = botPick(s, p.name); ev(s, { type: 'passed', who: p.name, auto: true }); } });
        toTumble(s, now); return true;
      }
      if (g.stage === 'tumble') { setTurn(s, g.nextTurn, now); return true; }
      if (g.stage === 'out') { toBoard(s, now); return true; }
      if (g.stage === 'board') { deal(s, now); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.sc && s.sc.deadline ? [s.sc.deadline] : []);
    function needed(s) {
      const g = s.sc; if (!g || s.phase !== 'play' || g.beat) return [];
      if (g.stage === 'turn') { const p = cur(s); return p && !p.gone ? [p.name] : []; }
      if (g.stage === 'spin') return spinners(s).filter(p => g.passes[p.name] == null).map(p => p.name);
      if (g.stage === 'board') return live(s).filter(p => g.ready.indexOf(p.name) < 0).map(p => p.name);
      return [];
    }

    /* ---------- bots ---------- */
    const mostLoad = hand => {
      const cnt = {}; LOADS.forEach(l => { cnt[l] = 0; }); hand.forEach(c => { if (loadOf(c)) cnt[loadOf(c)]++; });
      return LOADS.slice().sort((a, b) => cnt[b] - cnt[a] || Math.random() - 0.5)[0];
    };
    // how useful a card is to keep: wilds and Heaps most, then cards that share a load or a garment with the rest of the basket
    function worth(hand, c) {
      if (isWild(c)) return 100 + (kindOf(c) === 'over' ? 10 : 0);
      if (isPen(c)) return 60;
      let w = (kindOf(c) === 'out' || kindOf(c) === 'spin') ? 20 : 0;
      hand.forEach(x => { if (x === c) return; if (loadOf(x) === loadOf(c)) w += 3; if (kindOf(x) === kindOf(c)) w += 2; });
      return w + Math.random();
    }
    // the card a bot passes in a Spin (and what the clock passes for you): the least useful one
    function botPick(s, name) {
      const p = byName(s, name); if (!p || !p.hand.length) return null;
      return p.hand.slice().sort((a, b) => worth(p.hand, a) - worth(p.hand, b))[0];
    }
    function choose(s, p) {
      const g = s.sc, nx = s.players[step(s, g.turn, 1)], nxLow = nx.hand.length <= 2;
      if (g.pending) {
        const pen = p.hand.filter(c => isPen(c)).sort((a, b) => PEN[kindOf(a)] - PEN[kindOf(b)]);
        return pen.length && Math.random() < 0.9 ? { type: 'play', card: pen[0], color: isWild(pen[0]) ? mostLoad(p.hand.filter(c => c !== pen[0])) : undefined } : { type: 'draw' };
      }
      if (g.drew) return { type: 'play', card: g.drew, color: isWild(g.drew) ? mostLoad(p.hand.filter(c => c !== g.drew)) : undefined };
      const ok = p.hand.filter(c => fits(s, c));
      if (!ok.length) return { type: 'draw' };
      const most = mostLoad(p.hand);
      const score = c => {
        const k = kindOf(c);
        let v = 0;
        if (isWild(c)) v = p.hand.length <= 2 ? 30 : -40 - (k === 'over' ? 10 : 0);
        if (k === 'heap' || k === 'over') v += nxLow ? 40 : 5;
        if (k === 'out') v += nxLow ? 25 : 6;
        if (k === 'spin') v += p.hand.length <= 3 ? -15 : 4;   // a Spin late hands a good card away
        if (loadOf(c) === most) v += 3;
        return v + Math.random() * 4;
      };
      const c = Math.random() < 0.08 ? ok[rnd(ok.length)] : ok.slice().sort((a, b) => score(b) - score(a))[0];
      return { type: 'play', card: c, color: isWild(c) ? mostLoad(p.hand.filter(x => x !== c)) : undefined };
    }
    function botMove(s, name) {
      const g = s.sc, p = byName(s, name);
      if (!g || s.phase !== 'play' || !p || p.gone || g.beat) return null;
      if (g.stage === 'board') return g.ready.indexOf(name) < 0 ? { type: 'ready' } : null;
      if (g.stage === 'spin') return p.hand.length && g.passes[name] == null ? { type: 'pass', card: botPick(s, name) } : null;
      if (g.stage === 'turn' && cur(s) === p) return choose(s, p);
      return null;
    }
    // a player who leaves: their basket goes under the deck and the turn skips their seat; they keep their score but can't win
    function kick(s, name) {
      const g = s.sc, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; g.deck = shuffle(p.hand.slice()).concat(g.deck); p.hand = [];
      log(s, 'left', { name });
      if (live(s).length < 2) { finish(s, 'empty'); return null; }
      const now = Date.now();
      if (g.stage === 'turn' && cur(s) === p) { g.pending = 0; g.pendBy = []; g.drew = null; setTurn(s, step(s, g.turn, 1), now); }
      else if (g.stage === 'turn' && g.turn >= 0 && s.players[g.turn].gone) setTurn(s, step(s, g.turn, 1), now);
      else if (g.stage === 'spin') {
        delete g.passes[name];
        if (s.players[g.nextTurn] === p) g.nextTurn = step(s, g.nextTurn, 1);
        if (!g.beat && allPassed(s)) beat(s, now, 'tumble');
      } else if (g.stage === 'tumble' && s.players[g.nextTurn] === p) g.nextTurn = step(s, g.nextTurn, 1);
      else if (g.stage === 'board') { if (g.ready.indexOf(name) < 0) g.ready.push(name); if (s.players.every(q => q.gone || g.ready.indexOf(q.name) >= 0)) deal(s, now); }
      return null;
    }

    /* ---------- view ---------- */
    // Never another player's basket or pass. Baskets turn over (public) only on the hand's board.
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.sc || { pile: [], deck: [], passes: {}, swap: {}, hist: [], stats: {}, ready: [], winners: [] };
      const me = name ? byName(s, name) : null, o = opts(s), st = g.stage || null, over = s.phase === 'over';
      const myTurn = !!(me && st === 'turn' && !g.beat && s.sc && cur(s) === me);
      const t = st === 'turn' ? (g.drew ? DREW_SEC : o.turnSec) * 1000 : st === 'spin' ? (g.beat ? DONE_MS : (o.turnSec ? PASS_SEC : PASS_OFF_SEC) * 1000) : st === 'tumble' ? TUMBLE_MS : st === 'out' ? OUT_MS : st === 'board' ? BOARD_MS : 0;
      const nextI = s.sc && st === 'turn' && g.turn >= 0 ? step(s, g.turn, 1) : -1;
      return {
        gameId: 'spin', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, seat: i, gone: !!p.gone, alive: !p.gone, place: p.place, score: p.score, chips: p.score, gain: p.gain || 0,
          count: p.hand.length, turn: st === 'turn' && g.turn === i, next: nextI === i, dealer: g.dealer === i,
          passed: st === 'spin' ? g.passes[p.name] != null : false, ready: st === 'board' ? g.ready.indexOf(p.name) >= 0 : false })),
        stage: st, handNo: g.handNo || 0, hands: o.hands, dir: g.dir || 1, color: g.color || null,
        top: g.pile.length ? g.pile[g.pile.length - 1] : null, under: g.pile.slice(-6, -1), deck: g.deck.length,
        pending: g.pending || 0, pendBy: (g.pendBy || []).slice(), turn: st === 'turn' && g.turn >= 0 ? s.players[g.turn].name : null,
        spinBy: st === 'spin' || st === 'tumble' ? g.spinBy : null, last: g.last ? Object.assign({}, g.last) : null,
        // mine only
        hand: me ? sortHand(me.hand) : [], myTurn,
        playable: myTurn ? me.hand.filter(c => canPlay(s, c)) : [],
        drew: myTurn ? g.drew || null : null,
        myPass: me && st === 'spin' ? g.passes[me.name] || null : null,
        suggest: me && st === 'spin' && !g.beat && g.passes[me.name] == null && me.hand.length ? botPick(s, me.name) : null,
        swap: me && st === 'tumble' && g.swap[me.name] ? Object.assign({}, g.swap[me.name]) : null,
        // the hand's end (public: the baskets turn over)
        result: (st === 'out' || st === 'board' || over) && g.result ? JSON.parse(JSON.stringify(g.result)) : null,
        ready: (g.ready || []).slice(), hist: JSON.parse(JSON.stringify(g.hist || [])),
        beat: !!g.beat, ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.beat ? DONE_MS : t, stageAgo: g.stageAt ? now - g.stageAt : 0,
        winners: (g.winners || []).slice(), why: g.why || null, stats: over ? JSON.parse(JSON.stringify(g.stats || {})) : {},
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, MIN, MAX, HAND, LOADS, KINDS, ACTIONS, WILDS, COPIES, PEN, DREW_SEC, PASS_SEC, PASS_OFF_SEC, CAP7, MAX_TURNS, DONE_MS, TUMBLE_MS, OUT_MS, BOARD_MS,
      newDeck, loadOf, kindOf, isWild, isPen, isGarment, sortHand, canPlay, fits, botPick, worth,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.SpinCycle = make(root.Engine);
})(this);
