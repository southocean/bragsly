/* Sold! (id going): a 1920s auction house selling lots nobody wants (our lite take on the take-it-or-pay-to-pass genre).
   Pure state machine on the room (s.gg). Browser: window.GoingGone = make(window.Engine). Node / server: require(...)(E).
   The catalogue is lots 5–34; 8 are withdrawn unseen before the sale, so 22 go under the hammer. Everyone starts with a
   purse of brass coins (12 at 3 players, 10 at 4, 9 at 5, 8 at 6–7), and THE PURSE IS PRIVATE: only you see your own coins until
   the end. One lot is on the block with the coins on it (the pot). On your turn:
     No bid       drop one of your coins on the lot; the turn moves to the next seat. No coins: you can't.
     Take it      the lot and every coin on it are yours; the next lot comes up and you decide again.
     Compliments  (OUR TWIST, once a game) send the lot, coins and all, to any other player "with compliments"; the next
                  lot comes up and they decide first.
   Scoring: a lot costs its number, but a SET of consecutive numbers (one estate's collection) costs only its lowest lot;
   every coin left is −1. Lowest total wins; a tie goes to more coins, then it's shared.
   Stages:
     deal   the first lot comes up (a beat)
     turn   someone decides; the turn clock (turnSec, 0 = none) acts at zero: Take it when you're broke or the lot is free
            for you (its pot covers what it adds), otherwise No bid. It never sends your compliments.
     took   an engine beat after a take (TAKE_MS) or a gift (GIFT_MS): the lot flies, then the next lot comes up
     fin    the last lot went: a beat (FIN_MS), then the end
   A player who leaves keeps the seat, lots and coins: the bots play their turns at once (never their compliments); they
   can't win and can't be sent a lot. The last place of a game opens the next one (a catch-up); a room's first is random.
   No player-visible text here: log lines are { k, p } (keys in games/going/strings.js) and the UI draws them with t(). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { turnSec: 15, hints: 'on' };
    const OPTS_OK = { turnSec: [10, 15, 25, 0], hints: ['on', 'off'] };      // 0 = no clock
    const MIN = 3, MAX = 7, LOW = 5, HIGH = 34, OUT = 8, SOLD = HIGH - LOW + 1 - OUT;   // 30 lots, 8 withdrawn: 22 go under the hammer
    const COINS = n => 4 + Math.ceil(24 / n);            // 12 coins at 3, 10 at 4, 9 at 5, 8 at 6–7 (docs/games/going.md "Our numbers")
    const DEAL_MS = 1200;           // the first lot comes up
    const TAKE_MS = 1300;           // the lot and its coins fly to the taker
    const GIFT_MS = 2000;           // a lot sent with compliments: an impactful moment, a longer beat
    const FIN_MS = 1800;            // the last lot lands before the end

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    const names = s => s.players.map(p => p.name);
    function log(s, k, p) { s.log.push({ k: 'going.log.' + k, p: p || {} }); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.ggOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const stat = (s, n, k, v) => { const st = s.gg.stats[n] || (s.gg.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };
    const statMax = (s, n, k, v) => { const st = s.gg.stats[n] || (s.gg.stats[n] = {}); if (!(st[k] >= v)) st[k] = v; };
    const cur = s => s.players[s.gg.turn].name;

    /* ---------- scoring ---------- */
    // the lots split into sets of consecutive numbers (ascending); each set costs its lowest lot
    function sets(lots) {
      const c = lots.slice().sort((a, b) => a - b), out = [];
      c.forEach(x => { const r = out[out.length - 1]; if (r && x === r[r.length - 1] + 1) r.push(x); else out.push([x]); });
      return out;
    }
    const points = lots => sets(lots).reduce((a, r) => a + r[0], 0);
    // what lot c adds to these lots' points (0 when it extends a set upwards, negative when it bridges two sets or
    // extends one downwards by less than it saves)
    const delta = (lots, c) => points(lots.concat([c])) - points(lots);
    const scoreOf = (s, n) => points(s.gg.lots[n]) - s.gg.coins[n];

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < MIN) return 'Sold! needs at least 3 players';
      if (ns.length > MAX) return 'Sold! is for 3–7 players';
      const n = ns.length, now = Date.now();
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      // coins live in s.gg (private); s.players carries only what is public until the end
      s.players = ns.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      const deck = shuffle(Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i));
      const out = deck.splice(0, OUT).sort((a, b) => a - b);
      // last game's last place opens (a catch-up for the opener's edge); a room's first game: a random seat
      const opener = ns.indexOf(s.ggLoser) >= 0 ? ns.indexOf(s.ggLoser) : rnd(n);
      s.gg = { stage: 'deal', n, purse: COINS(n), coins: {}, lots: {}, gift: {}, deck, out, lot: deck.shift(), pot: 0, turn: opener,
        opener, passRun: 0, sold: 0, deadline: now + DEAL_MS, stageAt: now, hist: [], last: null, stats: {}, winners: [], why: null };
      ns.forEach(nm => { s.gg.coins[nm] = s.gg.purse; s.gg.lots[nm] = []; s.gg.gift[nm] = true; });
      log(s, 'start', { n, c: s.gg.purse });
      ev(s, { type: 'flip', lot: s.gg.lot, who: cur(s), first: true });
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.gg = null; return E.again(s); }

    function toTurn(s, now) {
      const g = s.gg, sec = opts(s).turnSec;
      g.stage = 'turn'; g.stageAt = now; g.deadline = sec ? now + sec * 1000 : null;
      ghosts(s, now);
    }
    // a player who left keeps the seat: on their turn the bots play for them at once (never their compliments)
    function ghosts(s, now) {
      const g = s.gg; let guard = 0;
      while (s.phase === 'play' && g.stage === 'turn' && byName(s, cur(s)).gone && guard++ < 400) {
        const n = cur(s), m = think(s, n, true);
        if (m.type === 'take') doTake(s, n, now, false); else doPass(s, n, now, false);
      }
    }
    function doPass(s, n, now, auto) {
      const g = s.gg;
      g.coins[n]--; g.pot++; g.passRun++;
      stat(s, n, 'passes');
      if (auto && !byName(s, n).gone) stat(s, n, 'timeouts');
      const around = g.passRun % s.players.length === 0;               // the lot went all the way round the room
      log(s, auto ? 'autopass' : 'pass', { name: n, lot: g.lot, n: g.pot });
      if (around) log(s, 'lap', { lot: g.lot, n: g.pot });
      // the event carries the pot (public), never the passer's purse
      ev(s, { type: 'pass', who: n, lot: g.lot, pot: g.pot, auto: !!auto, around });
      g.turn = (g.turn + 1) % s.players.length;
      toTurn(s, now);
    }
    // the lot and its pot go to `to` (a take: to === by; a gift: by sends it with compliments)
    function land(s, by, to, now, how) {
      const g = s.gg, c = g.lot, pot = g.pot, d = delta(g.lots[to], c);
      g.lots[to].push(c); g.lots[to].sort((a, b) => a - b); g.coins[to] += pot;
      g.sold++;
      const h = { i: g.sold, lot: c, pot, to, by, how, delta: d, passes: g.passRun };
      g.hist.push(h); g.last = Object.assign({}, h);
      statMax(s, to, 'bigPot', pot);
      if (how !== 'gift') statMax(s, to, 'worst', d - pot);   // a worst *buy*: a lot sent with compliments wasn't bought
      statMax(s, to, 'longSet', Math.max.apply(null, sets(g.lots[to]).map(r => r.length)));
      if (d <= 0) stat(s, to, 'fits');
      g.lot = null; g.pot = 0; g.passRun = 0; g.stageAt = now;
      g.turn = names(s).indexOf(to);
      const last = !g.deck.length;
      g.stage = last ? 'fin' : 'took';
      g.deadline = now + (last ? FIN_MS : how === 'gift' ? GIFT_MS : TAKE_MS);
      return { lot: c, pot, delta: d, last };
    }
    function doTake(s, n, now, auto) {
      const r = land(s, n, n, now, auto ? 'auto' : 'take');
      stat(s, n, 'takes');
      if (auto && !byName(s, n).gone) stat(s, n, 'timeouts');
      log(s, auto ? 'autotake' : 'take', { name: n, lot: r.lot, n: r.pot });
      ev(s, { type: 'take', who: n, lot: r.lot, pot: r.pot, delta: r.delta, auto: !!auto, last: r.last });
    }
    function doGift(s, n, to, now) {
      const g = s.gg;
      g.gift[n] = false;
      const r = land(s, n, to, now, 'gift');
      stat(s, n, 'giftsSent'); stat(s, to, 'giftsGot'); statMax(s, n, 'bestGift', r.delta - r.pot);
      log(s, 'gift', { name: n, to, lot: r.lot, n: r.pot });
      ev(s, { type: 'gift', who: n, to, lot: r.lot, pot: r.pot, delta: r.delta, last: r.last });
    }
    function flip(s, now) {
      const g = s.gg;
      g.lot = g.deck.shift(); g.pot = 0; g.passRun = 0;
      ev(s, { type: 'flip', lot: g.lot, who: cur(s) });
      toTurn(s, now);
    }
    function finish(s, why) {
      const g = s.gg, now = Date.now();
      g.stage = 'end'; g.deadline = null; g.why = why || null; g.stageAt = now;
      s.players.forEach(p => { p.points = points(g.lots[p.name]); p.chips = g.coins[p.name]; p.score = p.points - p.chips; });
      // lowest score first; a tie goes to more coins; still tied, the place is shared
      const cmp = (a, b) => a.score - b.score || b.chips - a.chips;
      const ranked = s.players.slice().sort((a, b) => cmp(a, b) || (a.gone ? 1 : 0) - (b.gone ? 1 : 0));
      let place = 0, last = null;
      ranked.forEach((p, i) => { if (!last || cmp(p, last)) place = i + 1; last = p; p.place = place; });
      // a player who left can't win; the best of those still at the table do
      const pool = ranked.filter(p => !p.gone).length ? ranked.filter(p => !p.gone) : ranked;
      g.winners = pool.filter(p => !cmp(p, pool[0])).map(p => p.name);
      // the last place at the table opens the next game (catch-up)
      const atTable = ranked.filter(p => !p.gone);
      s.ggLoser = atTable.length > 1 ? atTable[atTable.length - 1].name : null;
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, 'win', { names: g.winners.slice(), n: g.winners.length });
      ev(s, { type: 'gameover', winners: g.winners.slice(), why: why || null });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.gg, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, 'host'); return null; }
      if (['pass', 'take', 'gift'].indexOf(msg.type) < 0) return 'Not a move';
      if (g.stage !== 'turn') return 'One moment';
      if (cur(s) !== name) return 'Not your turn';
      if (msg.type === 'pass') { if (g.coins[name] <= 0) return 'No coins left: take it'; doPass(s, name, now, false); return null; }
      if (msg.type === 'take') { doTake(s, name, now, false); return null; }
      if (!g.gift[name]) return 'Compliments already sent';
      const to = byName(s, msg.to);
      if (!to || to.name === name || to.gone) return 'Pick someone at the table';
      doGift(s, name, to.name, now);
      return null;
    }

    /* ---------- clocks ---------- */
    // at zero: take it when broke or when the pot covers what the lot adds; otherwise No bid. Never compliments.
    function autoMove(s, n) {
      const g = s.gg;
      if (g.coins[n] <= 0 || delta(g.lots[n], g.lot) - g.pot <= 0) return { type: 'take' };
      return { type: 'pass' };
    }
    function tick(s, now) {
      const g = s.gg;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.stage === 'deal') { toTurn(s, now); return true; }
      if (g.stage === 'took') { flip(s, now); return true; }
      if (g.stage === 'fin') { finish(s, 'sold'); return true; }
      if (g.stage === 'turn') {
        const n = cur(s), m = autoMove(s, n);
        log(s, 'timeup', { name: n });
        if (m.type === 'take') doTake(s, n, now, true); else doPass(s, n, now, true);
        return true;
      }
      return false;
    }
    const due = s => (s.phase === 'play' && s.gg && s.gg.deadline ? [s.gg.deadline] : []);
    function needed(s) {
      const g = s.gg; if (!g || s.phase !== 'play' || g.stage !== 'turn') return [];
      return byName(s, cur(s)).gone ? [] : [cur(s)];
    }

    /* ---------- bots: a shrewd bidder (public information only, plus its own purse) ---------- */
    // what this lot would add to every seat's points: the "who wants this" read, public (lots are public)
    function wants(s) { const g = s.gg; if (g.lot == null) return {}; const o = {}; names(s).forEach(n => { o[n] = delta(g.lots[n], g.lot); }); return o; }
    // the best seat to send this lot to: a lot that hurts them, aimed at whoever leads on public points
    function giftTarget(s, n) {
      const g = s.gg, w = wants(s), pts = {}; names(s).forEach(x => { pts[x] = points(g.lots[x]); });
      const rivals = live(s).map(p => p.name).filter(x => x !== n);
      if (!rivals.length) return null;
      const lo = Math.min.apply(null, rivals.map(x => pts[x])), hi = Math.max.apply(null, rivals.map(x => pts[x]));
      let best = null, bv = -1e9;
      rivals.forEach(x => { const v = w[x] - g.pot + (hi - pts[x]) * 0.25 + (pts[x] === lo ? 3 : 0); if (v > bv) { bv = v; best = x; } });
      return best ? { to: best, hurt: w[best] - g.pot } : null;
    }
    function think(s, n, ghost) {
      const g = s.gg, c = g.lot, pot = g.pot, coins = g.coins[n], mine = g.lots[n];
      const d = delta(mine, c), net = d - pot, left = g.deck.length, w = wants(s);
      const others = live(s).map(p => p.name).filter(x => x !== n);
      // compliments: a bad lot for me, a rival it hurts as much, and it's late enough (or I'm short of coins)
      if (!ghost && g.gift[n] && others.length) {
        const t = giftTarget(s, n);
        const late = g.sold >= 6 || coins <= 2 || left <= 4;
        if (t && net >= 12 && t.hurt >= 12 && late && (coins === 0 || Math.random() < 0.55)) return { type: 'gift', to: t.to };
      }
      if (coins <= 0) return { type: 'take' };
      // a lot that fits my set: if nobody else wants it, let it go round and collect coins (milking); else take it now.
      // A lot that bridges two sets is too precious to risk: take it at once
      if (d <= 1) {
        const rival = others.some(x => w[x] <= 2);
        if (!rival && d >= -1 && pot < 2 + rnd(4) && coins >= 2 && left > 0) return { type: 'pass' };
        return { type: 'take' };
      }
      if (net <= 0) return { type: 'take' };
      // a coin is worth more when the purse runs low (a broke bidder must take whatever comes); near the end, just −1
      const cv = left <= 2 ? 1 : coins >= 7 ? 1 : coins >= 4 ? 1.4 : coins >= 2 ? 2.2 : 3.5;
      const room = 2 + (coins <= 2 ? 5 : 0) + (left <= 3 ? 2 : 0);
      if (d - pot * cv <= room) return { type: 'take' };
      // a fat pot: coins buy future No bids, so a pot worth about a third of the lot is a deal
      if (pot >= d * 0.38) return { type: 'take' };
      return { type: 'pass' };
    }
    function botMove(s, name) {
      const g = s.gg; if (!g || s.phase !== 'play' || g.stage !== 'turn') return null;
      const p = byName(s, name); if (!p || p.gone || cur(s) !== name) return null;
      return think(s, name, false);
    }
    // a player who leaves keeps the seat, lots and coins: the bots play their turns; they can't win
    function kick(s, name) {
      const g = s.gg, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, 'left', { name });
      if (live(s).length < 2) { finish(s, 'empty'); return null; }
      if (g.stage === 'turn') ghosts(s, Date.now());
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.gg || { coins: {}, lots: {}, gift: {}, hist: [], stats: {}, winners: [], deck: [] };
      const me = name ? byName(s, name) : null, st = g.stage, over = s.phase === 'over', o = opts(s);
      const inPlay = !!s.gg && s.phase === 'play', hints = o.hints === 'on';
      const onBlock = inPlay && g.lot != null ? g.lot : null;
      const w = onBlock != null ? wants(s) : {};
      const myTurn = !!(me && inPlay && st === 'turn' && cur(s) === me.name && !me.gone);
      const myCoins = me && g.coins[me.name] != null ? g.coins[me.name] : null;
      // every lot that has shown (sold or on the block): public. The withdrawn ones are only shown at the end
      const seen = [].concat.apply([], names(s).map(n => g.lots[n] || [])).concat(onBlock != null ? [onBlock] : []).sort((a, b) => a - b);
      const stageTotal = { deal: DEAL_MS, turn: o.turnSec * 1000, fin: FIN_MS, took: g.last && g.last.how === 'gift' ? GIFT_MS : TAKE_MS }[st] || 0;
      return {
        gameId: 'going', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => {
          const lots = (g.lots[p.name] || []).slice();
          return { name: p.name, seat: i, gone: !!p.gone, alive: !p.gone, place: p.place,
            lots, sets: sets(lots), points: points(lots),
            gift: !!g.gift[p.name],                                    // the compliments card lies face up: public
            turn: inPlay && (st === 'turn' || st === 'deal') && cur(s) === p.name,
            wants: onBlock != null ? w[p.name] : null,                  // what the lot on the block would add (public)
            // purses are private until the end: the TV and other phones never see a coin count
            chips: over ? p.chips : null, coins: over ? p.chips : null, score: over ? p.score : null };
        }),
        stage: st || null, lot: onBlock, pot: inPlay ? g.pot || 0 : 0, passRun: inPlay ? g.passRun || 0 : 0,
        around: inPlay && g.passRun > 0 && g.passRun >= s.players.length,
        left: inPlay ? g.deck.length : 0, sold: g.sold || 0, toSell: SOLD, hidden: OUT, low: LOW, high: HIGH,
        seen, unseen: (HIGH - LOW + 1) - seen.length,                   // still to come or withdrawn (nobody knows which)
        turn: inPlay && (st === 'turn' || st === 'deal') ? cur(s) : null,
        last: g.last ? Object.assign({}, g.last) : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: stageTotal, stageAgo: g.stageAt ? now - g.stageAt : 0,
        // mine only
        coins: myCoins, myGift: !!(me && g.gift[me.name]),
        hints,
        // the peek (lobby option): what taking the lot now does to MY score (its points, minus the coins on it)
        cost: hints && me && onBlock != null ? delta(g.lots[me.name], onBlock) - g.pot : null,
        myScore: me && g.lots[me.name] ? points(g.lots[me.name]) - g.coins[me.name] : null,
        canPass: myTurn && myCoins > 0, canTake: myTurn, canGift: myTurn && !!g.gift[me.name],
        auto: myTurn && o.turnSec ? autoMove(s, me.name).type : null,  // what the clock presses for me at zero (the ring goes there)
        out: over ? (g.out || []).slice() : null,
        hist: over ? JSON.parse(JSON.stringify(g.hist)) : [], stats: over ? JSON.parse(JSON.stringify(g.stats)) : {},
        winners: g.winners || [], why: g.why || null,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, MIN, MAX, LOW, HIGH, OUT, SOLD, COINS, DEAL_MS, TAKE_MS, GIFT_MS, FIN_MS,
      sets, points, delta, scoreOf, wants, giftTarget, think, autoMove,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.GoingGone = make(root.Engine);
})(this);
