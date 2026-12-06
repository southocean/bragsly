/* Mine!: the Lost & Found race (our take on the spot-it-first genre, mechanics of Dobble / Spot It!). Pure state machine on the
   room (state in s.mn, lobby options in s.mnOpts). Browser: window.Mine = make(window.Engine). Node / server: require(...)(E).

   The deck is a finite projective plane of prime order q: q² + q + 1 symbols and as many round "claim discs", q + 1 symbols a
   disc, and any two discs share exactly one symbol. q = 7 (57 symbols, 57 discs, 8 a disc) is the full deck; q = 5 (31, 31, 6)
   is the easy deck for kids and small screens. Which symbol sits on which point of the plane is shuffled every game.

   A game is R rounds (2–4, default 3). Each round:
     intro   everyone is dealt one disc of their own (face down during a 3·2·1); the rest of the shuffled deck (up to 45) is the
             counter pile.
     race    the top disc of the pile flips. Everyone races to tap the one symbol their own disc shares with it (on either disc).
             A wrong tap freezes you for FREEZE_MS. The fastest right tap wins the disc: it becomes the winner's own disc (the
             Tower), +1 point. Fairness: a right tap is timed from the flip by the server's receive time, and the phone may report
             its own elapsed time (msg.ms) to win back up to LAG_MS of network lag, never more and never slower than the server saw.
             Because a later packet can still carry an earlier time, the race settles LAG_MS after the best time so far (at the
             latest), or at once when every player is in. Ties go to the earlier packet.
             Card clock cardSec (0 = none): at zero (plus an unseen GRACE_MS) nobody has it: the match shows and the disc is set
             aside (skip).
     won     a beat: the match glows on both discs and the disc flies to the winner (the last disc of a round holds longer).
   Between rounds: board (the standings; everyone taps Next or the clock moves on). Most points after the last round wins.

   THE TWIST (Showdown): the leader holds the Crown. Every SHOW_EVERY-th disc of a round, and the last one, is a Showdown: everyone
   races to match the counter disc against the CROWN HOLDER'S disc (the same puzzle for the whole room, big on the TV). If a
   challenger wins, they take the disc and also pull one point from the crown holder. The holder defends with home advantage:
   it's the disc they have been staring at.
   CATCH-UP (Head start, lobby option, on by default): a player ahead of the last-placed live player by more than HEAD.free points
   sees each new disc HEAD.per ms later per extra point, at most HEAD.max ms. Their timing starts from the flip like everyone's.

   Leavers keep their seat and score; a slow bot plays for them; they cannot win. Bot seats (claims "bot:…") and players a bot
   stands in for (s.away) are played by tick() at their planned moment (due() reports it), so the Worker's 1.5 s bot loop never
   rounds their reaction times. botMove() returns the same planned tap for any other driver (sims, harness).
   No player-visible text here (NAM-NGU D13): log lines are { k: 'mine.log.<key>', p } and symbols are keys (games/mine/strings.js). */
(function (root) {
  'use strict';

  // The symbols, as keys (names in strings.js as sym.<key>; drawn in SVG by the UI). The first 31 are the easy deck and the first
  // 21 the quick deck: the boldest, most different silhouettes, in different inks. Order matters only for those splits.
  const SYMS = [
    'umbrella', 'key', 'duck', 'passport', 'apple', 'bowtie', 'cat', 'dog', 'hat', 'boot', 'glasses', 'teapot', 'bicycle', 'guitar',
    'handbag', 'balloon', 'ball', 'teeth', 'headphones', 'sandal', 'backpack', 'phone', 'car', 'sailboat', 'bell', 'scissors', 'trumpet', 'wallet',
    'watch', 'lipstick', 'scarf',
    'glove', 'sock', 'suitcase', 'book', 'camera', 'teddy', 'kite', 'drum', 'clock', 'mug', 'bottle', 'pear', 'banana', 'ticket',
    'cap', 'dummy', 'ring', 'wig', 'rocket', 'plane', 'hammer', 'pencil', 'toothbrush', 'cherries', 'padlock', 'comb'
  ];
  const SYM_IX = {}; SYMS.forEach((k, i) => { SYM_IX[k] = i; });

  // The projective plane of order q over the field GF(q): points (x, y) in GF(q)² → x·q + y, slope points m → q² + m, the point at
  // infinity → q² + q. Lines: y = m·x + b (with slope point m), x = c (with infinity), and the line at infinity. Any two lines meet
  // in exactly one point. A prime q uses arithmetic mod q; q = 4 is not prime (mod 4 breaks the property), so it uses GF(4):
  // addition is XOR on 0..3 and multiplication the table below.
  const GF4_MUL = [[0, 0, 0, 0], [0, 1, 2, 3], [0, 2, 3, 1], [0, 3, 1, 2]];
  const field = q => (q === 4 ? { add: (a, b) => a ^ b, mul: (a, b) => GF4_MUL[a][b] } : { add: (a, b) => (a + b) % q, mul: (a, b) => (a * b) % q });
  function plane(q) {
    const L = [], F = field(q);
    for (let m = 0; m < q; m++) for (let b = 0; b < q; b++) { const l = []; for (let x = 0; x < q; x++) l.push(x * q + F.add(F.mul(m, x), b)); l.push(q * q + m); L.push(l); }
    for (let c = 0; c < q; c++) { const l = []; for (let y = 0; y < q; y++) l.push(c * q + y); l.push(q * q + q); L.push(l); }
    const inf = []; for (let m = 0; m < q; m++) inf.push(q * q + m); inf.push(q * q + q); L.push(inf);
    return L;
  }
  const ORDER = { 8: 7, 6: 5, 5: 4 };           // symbols per disc → the plane's order (q + 1 a disc, q² + q + 1 symbols)
  const PLANES = { 8: plane(7), 6: plane(5), 5: plane(4) };

  // Disc layouts: circle packings in the unit disc ([x, y, r]; margin 0.04, gaps ≥ 0.035), found by a packing search. Biggest to
  // smallest is about 2 : 1. A disc picks one by a hash, turns and maybe mirrors it, and gives each symbol its own angle.
  const PACKS = {
    8: [
      [[-0.168, 0.538, 0.394], [0.464, 0.09, 0.328], [0.077, -0.665, 0.288], [-0.488, -0.497, 0.262], [-0.654, 0.041, 0.262], [-0.099, -0.127, 0.236], [0.579, -0.475, 0.209], [0.439, 0.639, 0.183]],
      [[-0.22, 0.556, 0.36], [0.503, 0.081, 0.36], [0.034, -0.691, 0.266], [-0.516, -0.462, 0.266], [-0.687, 0.083, 0.266], [-0.071, -0.171, 0.226], [0.525, -0.529, 0.212], [0.368, 0.664, 0.199]],
      [[-0.366, -0.376, 0.433], [0.665, -0.178, 0.27], [0.565, 0.392, 0.27], [-0.383, 0.571, 0.27], [0.318, -0.625, 0.256], [0.045, 0.209, 0.243], [0.135, 0.716, 0.229], [-0.704, 0.192, 0.188]],
      [[-0.2, -0.587, 0.338], [0.348, 0.53, 0.324], [0.643, -0.077, 0.311], [-0.104, 0.067, 0.284], [-0.26, 0.652, 0.256], [-0.655, 0.286, 0.243], [0.406, -0.605, 0.229], [-0.658, -0.211, 0.216]]
    ],
    5: [
      [[0.229, 0.484, 0.425], [0.536, -0.294, 0.348], [-0.154, -0.19, 0.314], [-0.511, 0.448, 0.28], [-0.723, -0.059, 0.234]],
      [[0.489, 0.216, 0.425], [-0.006, -0.577, 0.382], [-0.183, 0.614, 0.319], [-0.685, 0.099, 0.263], [-0.169, 0.04, 0.221]],
      [[-0.422, -0.374, 0.396], [-0.232, 0.514, 0.396], [0.301, -0.568, 0.317], [0.56, 0.293, 0.277], [0.134, -0.023, 0.218]],
      [[-0.275, 0.376, 0.417], [-0.109, -0.411, 0.325], [0.501, 0.39, 0.325], [0.538, -0.333, 0.292], [-0.68, -0.197, 0.25]]
    ],
    6: [
      [[0.505, -0.048, 0.436], [-0.318, 0.52, 0.348], [-0.647, -0.089, 0.305], [-0.281, -0.606, 0.29], [0.303, 0.644, 0.246], [0.257, -0.695, 0.217]],
      [[-0.109, 0.565, 0.383], [-0.567, -0.097, 0.383], [-0.117, -0.654, 0.294], [0.56, 0.31, 0.294], [0.14, -0.115, 0.264], [0.539, -0.482, 0.235]],
      [[0.458, -0.035, 0.465], [-0.365, 0.524, 0.319], [-0.666, -0.05, 0.29], [-0.368, -0.575, 0.275], [0.22, 0.677, 0.246], [0.162, -0.708, 0.232]],
      [[-0.081, 0.59, 0.363], [0.57, 0.218, 0.348], [-0.617, 0.079, 0.332], [-0.357, -0.55, 0.302], [0.275, -0.612, 0.287], [-0.006, -0.067, 0.256]]
    ]
  };
  // the round's look: calm (near upright, sizes evened out), mixed (any angle), wild (any angle, small ones smaller). By round.
  const STYLES = { 2: ['calm', 'wild'], 3: ['calm', 'mixed', 'wild'], 4: ['calm', 'mixed', 'mixed', 'wild'] };

  // a tiny seeded PRNG, so every screen draws the same disc the same way
  function prng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const hash2 = (a, b) => { let h = (a | 0) ^ 0x9E3779B9; h = Math.imul(h ^ (b + 0x7F4A7C15), 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); return (h ^ h >>> 16) | 0; };
  // where each of a disc's k symbols goes: [{ x, y, r, rot }] in the unit disc (r = the drawn radius, rot in degrees), in the
  // order of the disc's symbol list. Deterministic in (disc id, game seed, style).
  function layout(id, seed, style, k) {
    const R = prng(hash2(seed, id)), P = PACKS[k], t = P[Math.floor(R() * P.length)], a = R() * Math.PI * 2, flip = R() < 0.5 ? -1 : 1;
    const slots = t.map((_, i) => i); for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
    const rs = t.map(x => x[2]).sort((p, q) => p - q), med = rs[Math.floor(rs.length / 2)];
    return slots.map(si => {
      const [x0, y0, r0] = t[si], x1 = x0 * flip, c = Math.cos(a), s = Math.sin(a);
      let r = r0 * 0.94, rot;
      if (style === 'calm') { r = Math.min(r0, med * 1.12) * 0.94; rot = (R() * 2 - 1) * 20; }
      else if (style === 'wild') { r = (r0 < med ? r0 * 0.8 : r0) * 0.94; rot = R() * 360; }
      else rot = R() * 360;
      return { x: +(x1 * c - y0 * s).toFixed(4), y: +(x1 * s + y0 * c).toFixed(4), r: +r.toFixed(4), rot: Math.round(rot) };
    });
  }

  function make(E) {
    const DEFAULTS = { rounds: 3, deck: 8, cardSec: 30, head: 1 };
    const OPTS_OK = { rounds: [2, 3, 4], deck: [8, 6, 5], cardSec: [20, 30, 0], head: [1, 0] };   // cardSec 0 = no card clock
    const MIN_P = 2, MAX_P = 10, PILE_MAX = 45, SHOW_EVERY = 10;
    // The quick deck has only 21 discs, so 21 − players would make a 10-player round 11 discs long. Instead every table plays a
    // round of QUICK_PILE discs: once the fresh pile runs low, discs set aside (a winner's old disc, a skipped disc) are shuffled
    // back into it, never as the very next disc. Any disc not in a hand still shares exactly one thing with every hand, so the
    // puzzle stays exact. Its Showdowns come every QUICK_SHOW discs (7, 14 and the last): three a round, as on the long decks.
    const QUICK_PILE = 20, QUICK_SHOW = 7;
    const showEvery = g => (g.k === 5 ? QUICK_SHOW : SHOW_EVERY);
    const INTRO_MS = 3000;          // the round card and its 3·2·1 (own discs face down)
    const WIN_MS = 1000;            // the match glows, the disc flies (NAM-NGU §5b)
    const LAST_MS = 1900;           // the round's last disc holds longer
    const SHOW_MS = 1900;           // a Showdown won: time for the room to read the steal / the defence and see the crown move
    const SKIP_MS = 2000;           // nobody found it: everyone's match shows
    const BOARD_MS = 8000;          // the standings between rounds (or everyone taps Next)
    const FREEZE_MS = 1200;         // a wrong tap
    const LAG_MS = 600;             // the most a phone's own clock can win back from the server's receive time
    const GRACE_MS = 600;           // taps still in flight when the visible card clock hits zero
    const HEAD = { per: 150, free: 2, max: 900 };   // head start: per point ahead beyond `free`, capped
    const BOT = { med: { 8: 3000, 6: 2300, 5: 1900 }, sigma: 0.32, min: 1100, skill: 0.15, miss: 0.08, away: 1.6 };

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    function log(s, k, p) { s.log.push({ k: 'mine.log.' + k, p: p || {} }); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => { const o = Object.assign({}, DEFAULTS, s.mnOpts || {}); Object.keys(OPTS_OK).forEach(k => { if (OPTS_OK[k].indexOf(o[k]) < 0) o[k] = DEFAULTS[k]; }); return o; };
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const stat = (s, n, k, v) => { const st = s.mn.stats[n] || (s.mn.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const statMin = (s, n, k, v) => { const st = s.mn.stats[n] || (s.mn.stats[n] = {}); if (!(st[k] <= v)) st[k] = v; };
    const statMax = (s, n, k, v) => { const st = s.mn.stats[n] || (s.mn.stats[n] = {}); if (!(st[k] >= v)) st[k] = v; };
    // bot seats and players a bot stands in for (away, or gone) are driven by tick()
    const auto = (s, n) => /^bot:/.test(String((s.claims || {})[n] || '')) || !!(s.away && s.away[n]) || !!(byName(s, n) || {}).gone;
    const addScore = (s, n, x) => { const p = byName(s, n); if (!p) return; p.score += x; p.chips = p.score; s.mn.gain[n] = (s.mn.gain[n] || 0) + x; };

    /* ---------- the deck ---------- */
    // a game's discs: the plane's lines with this game's symbol shuffle; each disc a list of symbol indices into SYMS
    function deckFor(k) {
      const L = PLANES[k], nSym = L.length, perm = shuffle(Array.from({ length: nSym }, (_, i) => i));
      return L.map(l => l.map(pt => perm[pt]));
    }
    const symsOf = (g, id) => g.cards[id].map(i => SYMS[i]);
    // the one symbol two discs share (an index into SYMS)
    function matchOf(g, a, b) { const B = g.cards[b]; for (const x of g.cards[a]) if (B.indexOf(x) >= 0) return x; return -1; }
    const targetOf = (g, n) => (g.show ? g.show.card : g.hand[n]);      // the disc player n matches against the counter disc

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < MIN_P) return 'Mine! needs at least ' + MIN_P + ' players';
      if (names.length > MAX_P) return 'Mine! is for ' + MIN_P + '–' + MAX_P + ' players';
      const o = opts(s);
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      const skill = {}; names.forEach(nm => { skill[nm] = 1 + (Math.random() * 2 - 1) * BOT.skill; });
      s.mn = { k: o.deck, cards: deckFor(o.deck), seed: (Math.random() * 2147483647) | 0, rounds: o.rounds, round: 0, stage: null,
        pile: [], dealt: 0, idx: 0, hand: {}, centre: null, next: null, flipAt: 0, cardEnd: null, head: {}, frozen: {}, misses: {},
        taps: {}, best: null, settleAt: null, show: null, crown: null, plan: {}, skill, res: null, ready: [], deadline: null, stageAt: 0,
        streak: {}, hist: [], gain: {}, before: {}, stats: {}, winners: [], why: null };
      log(s, 'start', { n: names.length });
      toIntro(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.mn = null; return E.again(s); }

    /* ---------- the flow ---------- */
    function toIntro(s, now) {
      const g = s.mn, ids = shuffle(Array.from({ length: g.cards.length }, (_, i) => i));
      g.round++; g.stage = 'intro'; g.stageAt = now; g.deadline = now + INTRO_MS; g.res = null; g.show = null; g.centre = null; g.next = null;
      g.hand = {}; s.players.forEach(p => { g.hand[p.name] = ids.shift(); });
      g.pile = ids.slice(0, Math.min(PILE_MAX, ids.length)); g.dealt = g.k === 5 ? QUICK_PILE : g.pile.length; g.idx = 0; g.aside = [];
      g.before = {}; s.players.forEach(p => { g.before[p.name] = p.score; }); g.gain = {};
      log(s, 'round', { r: g.round, n: g.dealt });
      ev(s, { type: 'round', round: g.round, rounds: g.rounds, cards: g.dealt });
    }
    // a disc set aside goes back into a short pile (the quick deck) when the round still needs it, at least one disc from the top
    function setAside(g, id) {
      if (id == null) return;
      if (g.dealt > g.idx + g.pile.length) { const at = Math.min(g.pile.length, 1 + rnd(Math.max(1, g.pile.length))); g.pile.splice(at, 0, id); }
      else if (g.aside) g.aside.push(id);
    }
    const isShowSlot = (g, i) => (i % showEvery(g) === 0 || i === g.dealt) && !(g.hist.length && g.hist[g.hist.length - 1].show && g.hist[g.hist.length - 1].r === g.round);
    // the head start each player gets on this disc (ms): points ahead of the last-placed live player, beyond HEAD.free
    function headStarts(s) {
      const g = s.mn, out = {}, L = live(s), low = L.length ? Math.min(...L.map(p => p.score)) : 0, on = opts(s).head;
      s.players.forEach(p => { out[p.name] = on && !p.gone ? clamp(HEAD.per * (p.score - low - HEAD.free), 0, HEAD.max) : 0; });
      return out;
    }
    function toRace(s, now) {
      const g = s.mn;
      g.centre = g.pile.shift(); g.next = null; g.idx++;
      g.stage = 'race'; g.stageAt = now; g.flipAt = now; g.deadline = null;
      const sec = opts(s).cardSec; g.cardEnd = sec ? now + sec * 1000 : null;
      g.taps = {}; g.best = null; g.settleAt = null; g.frozen = {}; g.misses = {}; g.res = null;
      g.show = g.crown && isShowSlot(g, g.idx) ? { crown: g.crown, card: g.hand[g.crown] } : null;
      g.head = headStarts(s);
      g.plan = {}; s.players.forEach(p => plan(s, p.name, now, false));
      if (g.show) log(s, 'show', { crown: g.crown });
      ev(s, { type: 'flip', i: g.idx, n: g.dealt, centre: g.centre, show: g.show ? g.show.crown : null });
    }
    // the fastest right tap takes the disc
    function win(s, at) {
      const g = s.mn, b = g.best, who = b.who, card = g.centre, sym = matchOf(g, targetOf(g, who), card);
      const crownBefore = g.crown;
      // the runner-up (for the photo finish on screen): the next best right tap, by time
      const others = Object.keys(g.taps).filter(n => n !== who).sort((x, y) => g.taps[x].t - g.taps[y].t || g.taps[x].at - g.taps[y].at);
      const runner = others.length ? { who: others[0], gap: g.taps[others[0]].t - b.t } : null;
      const from = g.hand[who];                                                           // the winner's disc before (shown through the win beat)
      addScore(s, who, 1); g.hand[who] = card; setAside(g, from);
      let stole = null;
      if (g.show && who !== g.show.crown) {
        const c = byName(s, g.show.crown);
        if (c && c.score > 0) { addScore(s, c.name, -1); addScore(s, who, 1); stole = c.name; stat(s, who, 'steals'); stat(s, c.name, 'robbed'); }
        stat(s, who, 'showWins'); log(s, 'stole', { by: who, from: g.show.crown });
      } else if (g.show) { stat(s, who, 'defends'); log(s, 'defend', { name: who }); }
      stat(s, who, 'wins'); statMin(s, who, 'fastest', b.t);
      s.players.forEach(p => { g.streak[p.name] = p.name === who ? (g.streak[p.name] || 0) + 1 : 0; });
      statMax(s, who, 'bestStreak', g.streak[who]);
      updateCrown(s);
      const last = !g.pile.length;
      g.res = { who, sym: SYMS[sym], t: b.t, card, from, show: g.show ? g.show.crown : null, stole, runner, skip: false, last };
      g.hist.push({ r: g.round, i: g.idx, card, who, t: b.t, show: g.show ? g.show.crown : null, stole, runner, skip: false });
      g.next = last ? null : g.pile[0];
      g.stage = 'won'; g.stageAt = at; g.deadline = at + (last ? LAST_MS : g.show ? SHOW_MS : WIN_MS); g.settleAt = null; g.plan = {};
      ev(s, { type: 'won', who, sym: SYMS[sym], t: b.t, card, show: g.res.show, stole, runner, last });
      if (g.crown !== crownBefore) { if (g.crown) log(s, 'crown', { name: g.crown }); ev(s, { type: 'crown', who: g.crown, from: crownBefore }); }
    }
    // nobody found it in time: everyone's match shows and the disc is set aside
    function skip(s, at) {
      const g = s.mn; setAside(g, g.centre); const last = !g.pile.length;
      g.res = { who: null, sym: null, t: null, card: g.centre, show: g.show ? g.show.crown : null, stole: null, runner: null, skip: true, last, matches: matchesNow(g, s) };
      g.hist.push({ r: g.round, i: g.idx, card: g.centre, who: null, t: null, show: g.res.show, stole: null, runner: null, skip: true });
      s.players.forEach(p => { g.streak[p.name] = 0; });
      g.next = last ? null : g.pile[0];
      g.stage = 'skip'; g.stageAt = at; g.deadline = at + SKIP_MS; g.settleAt = null; g.plan = {};
      log(s, 'skip', {});
      ev(s, { type: 'skip', card: g.centre, last });
    }
    const matchesNow = (g, s) => { const m = {}; s.players.forEach(p => { m[p.name] = SYMS[matchOf(g, targetOf(g, p.name), g.centre)]; }); return m; };
    // the crown: the live player with the most points; a tie at the top keeps the holder if they are in it, else nobody holds it
    function updateCrown(s) {
      const g = s.mn, L = live(s); if (!L.length) { g.crown = null; return; }
      const top = Math.max(...L.map(p => p.score)), lead = L.filter(p => p.score === top).map(p => p.name);
      if (top <= 0) g.crown = null;
      else if (g.crown && lead.indexOf(g.crown) >= 0) { /* keeps it */ }
      else g.crown = lead.length === 1 ? lead[0] : null;
    }
    function afterCard(s, now) {
      const g = s.mn;
      if (g.pile.length) { toRace(s, now); return; }
      if (g.round >= g.rounds) { finish(s, null); return; }
      toBoard(s, now);
    }
    function toBoard(s, now) {
      const g = s.mn; g.stage = 'board'; g.stageAt = now; g.deadline = now + BOARD_MS; g.ready = []; g.centre = null; g.next = null; g.show = null;
      const L = s.players.filter(p => !p.gone), best = Math.max(...L.map(p => (g.gain[p.name] || 0)));
      log(s, 'roundEnd', { r: g.round, names: L.filter(p => (g.gain[p.name] || 0) === best).map(p => p.name), pts: best });
      ev(s, { type: 'board', round: g.round, next: g.round + 1 });
    }
    function places(s) {
      const r = {}, l = s.players.slice().sort((a, b) => b.score - a.score);
      let place = 0, last = null; l.forEach((p, i) => { if (p.score !== last) { place = i + 1; last = p.score; } r[p.name] = place; });
      return r;
    }
    function finish(s, why) {
      const g = s.mn; g.stage = 'end'; g.deadline = null; g.settleAt = null; g.plan = {}; g.why = why || null; g.stageAt = Date.now();
      const r = places(s); s.players.forEach(p => { p.place = r[p.name]; });
      const L = live(s), top = L.length ? Math.max(...L.map(p => p.score)) : 0;
      g.winners = L.filter(p => p.score === top).map(p => p.name);
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, 'win', { names: g.winners.slice() });
      ev(s, { type: 'gameover', winners: g.winners.slice(), why: why || null });
    }

    /* ---------- moves ---------- */
    // a tap: { type: 'tap', sym: '<key>', c: <counter disc id the phone saw>, ms: <phone's own ms since it showed that disc> }
    function tap(s, name, msg, now) {
      const g = s.mn;
      if (g.stage !== 'race' || +msg.c !== g.centre) return null;                       // a disc already gone: dropped quietly
      if ((g.frozen[name] || 0) > now || g.taps[name]) return null;                       // frozen, or already in: dropped quietly
      if (g.cardEnd && now > g.cardEnd + GRACE_MS) return null;                           // too late: the skip is on its way
      const seen = now - g.flipAt, head = g.head[name] || 0;
      if (seen < head - LAG_MS) return null;                                              // before this phone could have seen it
      const k = SYM_IX[msg.sym], target = targetOf(g, name);
      if (k == null || (g.cards[g.centre].indexOf(k) < 0 && g.cards[target].indexOf(k) < 0)) return 'Not on your discs';
      if (k !== matchOf(g, target, g.centre)) {
        g.frozen[name] = now + FREEZE_MS; g.misses[name] = (g.misses[name] || 0) + 1; stat(s, name, 'misses');
        plan(s, name, g.frozen[name], true);                                              // a bot looks again after the freeze
        ev(s, { type: 'miss', who: name, sym: msg.sym, until: g.frozen[name] });
        return null;
      }
      // the time from the flip: the server's receive time, less up to LAG_MS when the phone's own clock says it saw it later;
      // never before its own head start, never slower than the server saw
      const told = typeof msg.ms === 'number' && isFinite(msg.ms) && msg.ms >= 0 ? head + msg.ms : null;
      const t = Math.round(Math.max(head, told == null ? seen : clamp(told, seen - LAG_MS, seen)));
      g.taps[name] = { t, at: now };
      if (!g.best || t < g.best.t) g.best = { who: name, t, at: now };
      g.settleAt = g.flipAt + g.best.t + LAG_MS;
      ev(s, { type: 'got', who: name });
      if (live(s).every(p => g.taps[p.name])) win(s, now);                                // everyone is in: nothing can beat it now
      return null;
    }
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.mn, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      g.clock = Math.max(g.clock || 0, now);
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, 'host'); return null; }
      if (msg.type === 'tap') return tap(s, name, msg, now);
      if (msg.type === 'ready') {
        if (g.stage !== 'board') return null;
        if (g.ready.indexOf(name) < 0) { g.ready.push(name); ev(s, { type: 'ready', who: name }); }
        if (live(s).every(q => g.ready.indexOf(q.name) >= 0)) { g.deadline = now; tick(s, now); }
        return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks + bots ---------- */
    // the next thing that happens inside a race, at or before `now`: a bot's tap, the settle, or the card clock
    function raceStep(s, now) {
      const g = s.mn; let at = Infinity, what = null, who = null;
      if (g.best && g.settleAt <= now && g.settleAt < at) { at = g.settleAt; what = 'settle'; }
      if (!g.best && g.cardEnd && g.cardEnd + GRACE_MS <= now && g.cardEnd + GRACE_MS < at) { at = g.cardEnd + GRACE_MS; what = 'skip'; }
      s.players.forEach(p => {
        const pl = g.plan[p.name]; if (!pl || !auto(s, p.name) || g.taps[p.name]) return;
        const t = Math.max(pl.at, g.frozen[p.name] || 0);
        if (t <= now && (t < at || (t === at && what !== 'settle'))) { at = t; what = 'bot'; who = p.name; }
      });
      if (!what) return false;
      if (what === 'settle') win(s, at);
      else if (what === 'skip') skip(s, at);
      else { const pl = g.plan[who]; tap(s, who, { type: 'tap', sym: pl.sym, c: g.centre, ms: Math.max(0, pl.at - g.flipAt - (g.head[who] || 0)) }, at); if (g.plan[who] === pl) delete g.plan[who]; }
      return true;
    }
    function tick(s, now) {
      const g = s.mn;
      if (s.phase !== 'play' || !g) return false;
      g.clock = Math.max(g.clock || 0, now);
      if (g.stage === 'race') { let any = false; for (let k = 0; k < 40 && s.phase === 'play' && g.stage === 'race'; k++) { if (!raceStep(s, now)) break; any = true; }
        // a race that just ended may have a beat that is also already over (a slow alarm): let it run on
        if (any && g.stage !== 'race' && g.deadline && now >= g.deadline) tick(s, now);
        return any; }
      if (!g.deadline || now < g.deadline) return false;
      if (g.stage === 'intro') { toRace(s, g.deadline); if (now > g.stageAt) tick(s, now); return true; }
      if (g.stage === 'won' || g.stage === 'skip') { const at = g.deadline; afterCard(s, at); if (s.phase === 'play' && g.stage === 'race' && now > at) tick(s, now); return true; }
      if (g.stage === 'board') { toIntro(s, now); return true; }
      return false;
    }
    function due(s) {
      const g = s.mn; if (s.phase !== 'play' || !g) return [];
      if (g.stage !== 'race') return g.deadline ? [g.deadline] : [];
      const d = [];
      if (g.best) d.push(g.settleAt); else if (g.cardEnd) d.push(g.cardEnd + GRACE_MS);
      s.players.forEach(p => { const pl = g.plan[p.name]; if (pl && auto(s, p.name) && !g.taps[p.name]) d.push(Math.max(pl.at, g.frozen[p.name] || 0)); });
      return d;
    }
    // race: the people who may still tap (bot-driven seats are played by tick, not by the server's bot loop); board: not yet ready
    function needed(s) {
      const g = s.mn; if (!g || s.phase !== 'play') return [];
      if (g.stage === 'race') return live(s).map(p => p.name).filter(n => !g.taps[n] && !auto(s, n));
      if (g.stage === 'board') return live(s).map(p => p.name).filter(n => g.ready.indexOf(n) < 0);
      return [];
    }
    // a human-like reaction: log-normal around the deck's median, scaled by the bot's skill (and slower for a leaver's stand-in);
    // now and then a wrong tap first (then a freeze and a second, quicker look)
    function plan(s, n, base, again) {
      const g = s.mn, target = targetOf(g, n), m = matchOf(g, target, g.centre), p = byName(s, n);
      const pace = (g.skill[n] || 1) * (p && p.gone ? BOT.away : 1) * (again ? 0.6 : 1);
      const z = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
      const react = Math.max(again ? 500 : BOT.min, Math.round(BOT.med[g.k] * pace * Math.exp(BOT.sigma * z)));
      const head = again ? 0 : (g.head[n] || 0);
      if (!again && Math.random() < BOT.miss) {
        const wrong = g.cards[target].filter(x => x !== m);
        g.plan[n] = { at: base + head + Math.round(react * (0.4 + 0.4 * Math.random())), sym: SYMS[wrong[rnd(wrong.length)]], wrong: true };
      } else g.plan[n] = { at: base + head + react, sym: SYMS[m], wrong: false };
    }
    function botMove(s, name, now) {
      const g = s.mn; if (!g || s.phase !== 'play') return null;
      if (g.stage === 'board') return g.ready.indexOf(name) < 0 ? { type: 'ready' } : null;
      if (g.stage !== 'race' || g.taps[name]) return null;
      if (!g.plan[name]) plan(s, name, Math.max(now || 0, g.frozen[name] || 0, g.flipAt), (g.frozen[name] || 0) > g.flipAt);
      const pl = g.plan[name];
      return { type: 'tap', sym: pl.sym, c: g.centre, ms: Math.max(0, pl.at - g.flipAt - (g.head[name] || 0)) };
    }
    // a player who leaves keeps the seat and the score: a slow bot plays for them from now on; they cannot win or hold the crown
    function kick(s, name) {
      const g = s.mn, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, 'left', { name });
      if (live(s).length < MIN_P) { finish(s, 'empty'); return null; }
      const now = Math.max(g.clock || 0, g.stageAt || 0);                       // the room's latest known moment
      const was = g.crown; updateCrown(s);
      if (g.crown !== was) ev(s, { type: 'crown', who: g.crown, from: was });
      if (g.stage === 'race' && !g.taps[name]) plan(s, name, now, false);
      if (g.stage === 'race' && live(s).every(q => g.taps[q.name]) && g.best) win(s, now);
      if (g.stage === 'board' && live(s).every(q => g.ready.indexOf(q.name) >= 0)) { g.deadline = now; tick(s, now); }
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.mn || { hand: {}, head: {}, frozen: {}, taps: {}, gain: {}, before: {}, stats: {}, hist: [], winners: [], streak: {}, misses: {} };
      const me = name ? byName(s, name) : null, st = g.stage || null, over = s.phase === 'over', o = opts(s);
      const racing = st === 'race', reveal = st === 'won' || st === 'skip';
      // the discs on screen, with their symbols: the counter disc, the next one (during a beat, to draw it face down), every
      // player's own disc (public: they sit face up on the table and the TV), and the Showdown disc
      const cards = {};
      const put = id => { if (s.mn && id != null && !(id in cards)) cards[id] = symsOf(g, id); };
      if (s.mn && st !== 'end') { if (st !== 'intro') put(g.centre); if (reveal) { put(g.next); if (g.res) put(g.res.from); } s.players.forEach(p => put(g.hand[p.name])); if (g.show) put(g.show.card); }
      const styles = STYLES[g.rounds || o.rounds];
      const total = { intro: INTRO_MS, race: g.cardEnd ? o.cardSec * 1000 : 0, won: g.res && g.res.last ? LAST_MS : g.res && g.res.show ? SHOW_MS : WIN_MS, skip: SKIP_MS, board: BOARD_MS }[st] || 0;
      return {
        gameId: 'mine', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, score: p.score, chips: p.score, gone: !!p.gone, alive: !p.gone, place: p.place, seat: i,
          card: st && st !== 'end' && g.hand[p.name] != null ? g.hand[p.name] : null, crown: g.crown === p.name,
          head: racing ? (g.head[p.name] || 0) : 0, got: racing ? !!g.taps[p.name] : false,
          frozen: racing ? Math.max(0, (g.frozen[p.name] || 0) - now) : 0, misses: racing ? (g.misses[p.name] || 0) : 0,
          streak: g.streak[p.name] || 0, gain: g.gain[p.name] || 0, before: g.before[p.name] != null ? g.before[p.name] : p.score,
          done: st === 'board' ? (g.ready || []).indexOf(p.name) >= 0 : racing ? !!g.taps[p.name] : false })),
        stage: st, round: g.round || 0, rounds: g.rounds || o.rounds, style: g.round ? styles[g.round - 1] : null, seed: g.seed || 0, k: g.k || o.deck,
        i: g.idx || 0, n: g.dealt || 0, left: g.pile ? (g.k === 5 ? Math.max(0, g.dealt - g.idx) : g.pile.length) : 0,
        centre: st && st !== 'intro' && st !== 'board' && st !== 'end' ? g.centre : null, next: reveal ? g.next : null,
        show: g.show ? { crown: g.show.crown, card: g.show.card } : null, crown: g.crown || null, cards,
        // mine: my disc, the disc I match against (mine, or the crown's in a Showdown), my head start and freeze
        my: me && s.mn ? { card: g.hand[me.name] != null ? g.hand[me.name] : null, target: st && st !== 'end' ? targetOf(g, me.name) : null,
          head: racing ? (g.head[me.name] || 0) : 0, frozen: racing ? Math.max(0, (g.frozen[me.name] || 0) - now) : 0, got: racing ? !!g.taps[me.name] : false } : null,
        res: reveal && g.res ? JSON.parse(JSON.stringify(g.res)) : null,
        ms: racing ? (g.cardEnd ? Math.max(0, g.cardEnd - now) : null) : g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: total,
        stageAgo: g.stageAt ? now - g.stageAt : 0, flipAgo: racing ? now - g.flipAt : null,
        // the board's one-line story: this round's Showdowns, steals and defences
        rstat: st === 'board' ? (g.hist || []).filter(h => h.r === g.round).reduce((a, h) => { if (h.show) { a.sd++; if (h.stole) a.steals++; else if (h.who === h.show) a.defends++; } return a; }, { sd: 0, steals: 0, defends: 0 }) : null,
        hist: over ? JSON.parse(JSON.stringify(g.hist)) : [], stats: over ? JSON.parse(JSON.stringify(g.stats)) : {},
        winners: g.winners || [], why: g.why || null,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(x => x.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, MIN_P, MAX_P, PILE_MAX, SHOW_EVERY, QUICK_PILE, QUICK_SHOW, ORDER, INTRO_MS, WIN_MS, LAST_MS, SHOW_MS, SKIP_MS, BOARD_MS, FREEZE_MS, LAG_MS, GRACE_MS, HEAD, BOT,
      SYMS, PLANES, PACKS, STYLES, plane, layout, matchOf, deckFor,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = make; module.exports.SYMS = SYMS; module.exports.layout = layout; }
  else root.Mine = make(root.Engine);
})(this);
