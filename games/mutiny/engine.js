/* Mutiny: hidden mutineers on a night crossing (our lite take on the hidden-traitor team-mission genre). Pure state machine on
   the room (s.mu). Browser: window.Mutiny = make(window.Engine). Node / server: require(...)(E).
   5–10 players. A secret few are MUTINEERS (2/2/3/3/3/3); they know each other. Everyone else is CREW.
   The crossing has five legs; the first side to win three takes the game.
     deal    everyone looks at their card ("Got it"). THE WHISPER (our twist): a set number of crew (public: 2/1/4/5/4/1
             by table) each hear two names: one is a mutineer, the other is crew. Mutineers get no whisper (they know everything) but a ready-made COVER to claim instead.
     pick    the CAPTAIN (the hat moves one seat after every proposal; players who left are skipped) taps faces for the night
             watch: exactly the leg's size. Clock talkSec (0 = no clock): at zero the captain's marks are kept and the rest
             filled for them (flagged auto).
     vote    everyone says AYE or NAY at once; votes are final; a missing vote counts as Aye. More Ayes than Nays: the watch
             sails. Otherwise the hat moves and a new captain picks. THE THIRD CALL SAILS: the third proposal of a leg goes
             without a vote (lite cut: no five-reject loss, no endless loop).
     votes   the votes turn over on every face (a show), then the watch sails or the next captain picks.
     sail    each member of the watch secretly plays HOLD or CUT. Crew can only hold. A missing card is a hold.
     flip    the cards turn one by one, cuts last (NAM-NGU §5c). One cut loses the leg (two at leg 4 with 7+ players).
   The table sizes, mutineer counts and whisper counts were tuned with test/mutiny-sim.js (bot games) to keep each side near 50%.
   3 legs made: the crew bring her home. 3 legs lost: the mutineers take the ship. No assassin, no special roles.
   No player-visible text here: log lines are { k, p } (string keys in games/mutiny/strings.js) and the UI draws them with t(). */
(function (root) {
  'use strict';
  // the hidden-roles kit (games/kits/hidden/hidden.js): the same line in Node, the Worker bundle and the browser
  const HK = (typeof require === 'function' && typeof module !== 'undefined') ? require('../kits/hidden/hidden.js') : root.HiddenKit;

  function make(E) {
    const H = HK(E);
    const DEFAULTS = { talkSec: 90, whispers: 1 };
    const OPTS_OK = { talkSec: [60, 90, 120, 0], whispers: [1, 0] };   // talkSec 0 = no clock anywhere; whispers 1/0 (numbers: the lobby's setOpts only takes numbers or strings)
    const MIN = 5, MAX = 10, LEGS = 5, WIN = 3, TRIES = 3;
    const MUT = { 5: 2, 6: 2, 7: 3, 8: 2, 9: 3, 10: 3 };
    const WHISPERS = { 5: 3, 6: 1, 7: 4, 8: 1, 9: 4, 10: 1 };   // how many crew hear a whisper (public; tuned by the sim)
    const SIZES = { 5: [2, 3, 3, 2, 3], 6: [2, 3, 4, 4, 4], 7: [2, 2, 3, 3, 4], 8: [4, 4, 5, 6, 6], 9: [3, 4, 4, 4, 5], 10: [3, 4, 5, 5, 5] };
    // with the whispers off, 5, 7 and 9 players need a crew-friendlier crossing (5: 2 3 3 2 3 left the crew on 37%, 3 2 3 2 3 is about even;
    // 7: 2 2 3 3 4 left it on 44%, 2 2 2 4 4 is about even; 9: 3 4 4 4 5 sat on 41-45%, 3 3 4 5 5 is about even)
    const SIZES_OFF = { 5: [3, 2, 3, 2, 3], 7: [2, 2, 2, 4, 4], 9: [3, 3, 4, 5, 5] };
    const needOf = (n, leg) => (leg === 4 && n >= 7 ? 2 : 1);    // cuts that lose the leg
    const DEAL_SEC = 25, VOTE_SEC = 20, SAIL_SEC = 15;           // only when the table plays with a clock
    const DONE_MS = H.DONE_MS;       // the last ✓ shows before the next show (NAM-NGU §5b)
    const REVEAL_MS = 3200;          // the votes turn over
    const FLIP_BASE = 1300, FLIP_CARD = 1000, FLIP_END = 2600;   // the cards turn one by one, then the stamp

    const rnd = H.rnd, shuffle = a => H.shuffle(a);
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    const names = s => s.players.map(p => p.name);
    const log = (s, k, p) => H.log(s, 'mutiny', k, p), ev = H.ev;
    const opts = s => Object.assign({}, DEFAULTS, s.muOpts || {});
    const hostOf = H.hostOf;
    const MOVES = ['seen', 'mark', 'propose', 'vote', 'card'];
    const isMut = (s, n) => s.mu.roles[n] === 'mut';
    const muts = s => names(s).filter(n => isMut(s, n));
    const sizesOf = (s, n) => (!opts(s).whispers && SIZES_OFF[n]) || SIZES[n] || [];
    const sizeOf = s => sizesOf(s, s.players.length)[s.mu.leg - 1];
    const need = s => needOf(s.players.length, s.mu.leg);
    const made = s => s.mu.results.filter(r => r.ok).length;
    const lost = s => s.mu.results.filter(r => !r.ok).length;
    const clockOn = s => !!opts(s).talkSec;

    /* ---------- the game ---------- */
    function start(s) {
      const ns = H.begin(s, { min: MIN, max: MAX, msgMin: 'Mutiny needs at least 5 players', msgMax: 'Mutiny is for 5–10 players' });
      if (typeof ns === 'string') return ns;
      const roles = H.deal(ns, { mut: MUT[ns.length] }, 'crew');
      s.mu = { stage: 'deal', roles, whisper: {}, cover: {}, leg: 1, tries: 0, captain: null, marks: [], team: [], forced: false, auto: false,
        votes: {}, cards: {}, seen: [], results: [], hist: [], reveal: null, flip: null, beat: null, deadline: null, stageAt: 0,
        side: null, winners: [], why: null, stats: {} };
      if (opts(s).whispers) dealWhispers(s);
      log(s, 'start', { n: ns.length, m: MUT[ns.length], w: opts(s).whispers ? WHISPERS[ns.length] : 0 });
      const now = Date.now();
      s.mu.stageAt = now; s.mu.deadline = clockOn(s) ? now + DEAL_SEC * 1000 : null;
      ev(s, { type: 'deal' });
      s.players.forEach(p => { if (p.gone) s.mu.seen.push(p.name); });
      return null;
    }
    // THE WHISPER: WHISPERS[n] random crew each hear two other names: exactly one of them is a mutineer, the other is crew.
    // Each mutineer gets a COVER: two crew names (never themselves) to claim as a whisper if they like.
    function dealWhispers(s) {
      const g = s.mu, ns = names(s), bad = muts(s), crew = ns.filter(n => !isMut(s, n));
      shuffle(crew.slice()).slice(0, WHISPERS[ns.length]).forEach(n => {
        const a = bad[rnd(bad.length)], rest = shuffle(crew.filter(x => x !== n));
        g.whisper[n] = shuffle([a, rest[0]]);
      });
      bad.forEach(n => { g.cover[n] = shuffle(crew.slice()).slice(0, 2); });
    }
    const again = s => H.again(s, 'mu');

    function nextCaptain(s) {
      const g = s.mu;
      g.captain = H.rotate(s, g.captain);
    }
    const beat = (s, now, then) => H.beat(s.mu, now, then);

    function toPick(s, now) {
      const g = s.mu;
      nextCaptain(s); g.tries++;
      H.stage(g, 'pick', now, clockOn(s) ? opts(s).talkSec * 1000 : 0); g.marks = []; g.team = []; g.votes = {}; g.cards = {}; g.reveal = null; g.flip = null;
      g.forced = g.tries >= TRIES; g.auto = false;
      ev(s, { type: 'pick', leg: g.leg, tries: g.tries, captain: g.captain, forced: g.forced });
      if (byName(s, g.captain).gone) propose(s, g.captain, botTeam(s, g.captain), now, true);
    }
    function propose(s, cap, team, now, auto) {
      const g = s.mu;
      g.team = team.slice(); g.marks = team.slice(); g.auto = !!auto;
      if (auto && !byName(s, cap).gone) log(s, 'timeup', { n: 1 });
      if (g.forced) {
        g.hist.push({ leg: g.leg, try: g.tries, captain: cap, team: g.team.slice(), nays: [], ayes: [], ok: true, forced: true, auto: !!auto });
        log(s, 'forced', { captain: cap, team: g.team.slice() });
        ev(s, { type: 'forced', captain: cap, team: g.team.slice() });
        toSail(s, now);
        return;
      }
      log(s, 'propose', { captain: cap, team: g.team.slice() });
      ev(s, { type: 'proposed', captain: cap, team: g.team.slice() });
      toVote(s, now);
    }
    function toVote(s, now) {
      const g = s.mu;
      H.stage(g, 'vote', now, clockOn(s) ? VOTE_SEC * 1000 : 0); g.votes = {};
      s.players.forEach(p => { if (p.gone) g.votes[p.name] = botVote(s, p.name); });
      if (allVoted(s)) beat(s, now, 'votes');
    }
    const allVoted = s => s.players.every(p => s.mu.votes[p.name] != null);
    function toVotes(s, now) {
      const g = s.mu, ns = names(s);
      const { ok, ayes, nays } = H.yesNo(g.votes, ns, { rule: 'strict', tie: 'no' });
      g.reveal = { votes: Object.assign({}, g.votes), ayes, nays, ok };
      ns.forEach(n => { g.reveal.votes[n] = !!g.votes[n]; });
      g.hist.push({ leg: g.leg, try: g.tries, captain: g.captain, team: g.team.slice(), nays: nays.slice(), ayes: ayes.slice(), ok, forced: false, auto: g.auto });
      H.stage(g, 'votes', now, REVEAL_MS);
      log(s, ok ? 'sails' : 'rejected', { captain: g.captain, n: nays.length, of: ns.length, tries: g.tries });
      ev(s, { type: 'votes', ok, ayes: ayes.length, nays: nays.length });
    }
    function toSail(s, now) {
      const g = s.mu;
      H.stage(g, 'sail', now, clockOn(s) ? SAIL_SEC * 1000 : 0); g.cards = {};
      ev(s, { type: 'sail', team: g.team.slice() });
      g.team.forEach(n => { if (byName(s, n).gone) g.cards[n] = botCard(s, n) ? 'cut' : 'hold'; });
      if (allPlayed(s)) beat(s, now, 'flip');
    }
    const allPlayed = s => s.mu.team.every(n => s.mu.cards[n] != null);
    function toFlip(s, now) {
      const g = s.mu, cards = g.team.map(n => g.cards[n]);
      const cuts = cards.filter(c => c === 'cut').length, holds = cards.length - cuts, nd = need(s), ok = cuts < nd;
      // bad news last (§5c): holds first, then the cuts; now and then one hold after the first cut so the last card isn't a given
      const order = H.flipOrder(cards, c => c === 'cut', { trailing: 0.35 });
      g.flip = { order, cuts, need: nd, ok, t: { end: FLIP_BASE + FLIP_CARD * order.length + FLIP_END } };
      g.results.push({ leg: g.leg, team: g.team.slice(), captain: g.captain, cuts, need: nd, ok, forced: g.forced });
      g.team.forEach(n => { if (g.cards[n] === 'cut') stat(s, n, 'cuts'); stat(s, n, 'legs'); });
      H.stage(g, 'flip', now, g.flip.t.end);
      log(s, ok ? 'made' : 'lost', { leg: g.leg, n: cuts });
      ev(s, { type: 'flip', leg: g.leg, ok, cuts });
    }
    function afterFlip(s, now) {
      const g = s.mu;
      if (made(s) >= WIN) return finish(s, 'crew');
      if (lost(s) >= WIN) return finish(s, 'mut');
      g.leg++; g.tries = 0;
      log(s, 'leg', { leg: g.leg });
      toPick(s, now);
    }
    const stat = (s, n, k, v) => H.stat(s.mu, n, k, v);
    function endStats(s) {
      const g = s.mu;
      g.hist.forEach(h => {
        const dirty = h.team.some(n => isMut(s, n));
        h.team.forEach(n => stat(s, n, 'picked'));
        if (h.forced) return;
        h.nays.forEach(n => { if (!isMut(s, n)) stat(s, n, dirty ? 'sharp' : 'blind'); });
        h.ayes.forEach(n => { if (!isMut(s, n) && dirty) stat(s, n, 'fooled'); });
      });
    }
    function finish(s, side, why) {
      endStats(s);
      // a player who left can't win; their side still does (the kit sees to that)
      H.finish(s, s.mu, { id: 'mutiny', side, why, wins: n => (side === 'crew' ? !isMut(s, n) : side === 'mut' ? isMut(s, n) : false) });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.mu;
      const gr = H.guard(s, g, name, msg, MOVES, () => finish(s, null, 'host'));
      if (gr) return gr === 'done' ? null : gr;
      msg = msg || {};
      if (msg.type === 'seen') {
        if (g.stage !== 'deal') return 'Nothing to see';
        if (g.seen.indexOf(name) < 0) { g.seen.push(name); ev(s, { type: 'seen', who: name }); }
        if (s.players.every(q => g.seen.indexOf(q.name) >= 0)) beat(s, now, 'deal');
        return null;
      }
      if (msg.type === 'mark' || msg.type === 'propose') {
        if (g.stage !== 'pick') return 'Not time to pick';
        if (name !== g.captain) return 'Only the captain picks';
        const team = Array.isArray(msg.team) ? msg.team : [];
        if (new Set(team).size !== team.length || !team.every(n => byName(s, n))) return 'Pick players at this table';
        if (msg.type === 'mark') { if (team.length > sizeOf(s)) return 'Too many'; g.marks = team.slice(); ev(s, { type: 'mark', team: team.slice() }); return null; }
        if (team.length !== sizeOf(s)) return 'Pick ' + sizeOf(s);
        propose(s, name, team, now, false);
        return null;
      }
      if (msg.type === 'vote') {
        if (g.stage !== 'vote') return 'Not time to vote';
        if (H.collect(g, 'votes', name, !!msg.aye)) return 'Already voted';
        ev(s, { type: 'voted', who: name });
        if (allVoted(s)) beat(s, now, 'votes');
        return null;
      }
      if (msg.type === 'card') {
        if (g.stage !== 'sail') return 'Not time to sail';
        if (g.team.indexOf(name) < 0) return 'You are not on the watch';
        if (g.cards[name] == null && msg.cut && !isMut(s, name)) return 'Crew can only hold';
        if (H.collect(g, 'cards', name, msg.cut ? 'cut' : 'hold')) return 'Already played';
        ev(s, { type: 'played', who: name });
        if (allPlayed(s)) beat(s, now, 'flip');
        return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.mu;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) {
        const then = H.tickBeat(g, now);
        if (then === 'deal') toPick(s, now); else if (then === 'votes') toVotes(s, now); else toFlip(s, now);
        return true;
      }
      if (g.stage === 'deal') { toPick(s, now); return true; }
      if (g.stage === 'pick') {
        const team = g.marks.slice(), fill = botTeam(s, g.captain, team).filter(n => team.indexOf(n) < 0);
        while (team.length < sizeOf(s)) team.push(fill.shift());
        propose(s, g.captain, team, now, true); return true;
      }
      if (g.stage === 'vote') {
        const n = H.fill(g, 'votes', names(s), true);
        if (n) log(s, 'timeup', { n }); toVotes(s, now); return true;
      }
      if (g.stage === 'votes') { if (g.reveal.ok) toSail(s, now); else toPick(s, now); return true; }
      if (g.stage === 'sail') {
        const n = H.fill(g, 'cards', g.team, 'hold');
        if (n) log(s, 'timeup', { n }); toFlip(s, now); return true;
      }
      if (g.stage === 'flip') { afterFlip(s, now); return true; }
      return false;
    }
    const due = s => H.due(s, s.mu);
    function needed(s) {
      const g = s.mu, plain = H.needed(s, g, { deal: 'seen', vote: 'votes' });
      if (plain) return plain;
      const L = live(s).map(p => p.name);
      if (g.stage === 'pick') return L.indexOf(g.captain) >= 0 ? [g.captain] : [];
      if (g.stage === 'sail') return g.team.filter(n => L.indexOf(n) >= 0 && g.cards[n] == null);
      return [];
    }

    /* ---------- bots ---------- */
    // Crew reason over every way the mutineers could be seated, weighted by what the table has seen: their own card, their
    // whisper, and each leg (a leg with k cuts had at least k mutineers on the watch; a mutineer on a watch usually cuts).
    const P_CUT = 0.8, V_DIRTY = 0.65, V_CLEAN = 0.6, V_CREW = 0.6;
    function combos(arr, k) {
      const out = [], cur = [];
      (function go(i) { if (cur.length === k) { out.push(cur.slice()); return; } for (let j = i; j <= arr.length - (k - cur.length); j++) { cur.push(arr[j]); go(j + 1); cur.pop(); } })(0);
      return out;
    }
    const binom = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
    // pretend: reason like a crew member with no whisper (how a mutineer works out what the crew would do)
    function worlds(s, n, pretend) {
      const g = s.mu, ns = names(s);
      if (isMut(s, n) && !pretend) return [{ S: muts(s), w: 1 }];
      const out = [], wh = pretend ? null : g.whisper[n];
      combos(ns.filter(x => x !== n), MUT[ns.length]).forEach(S => {
        if (wh && wh.filter(x => S.indexOf(x) >= 0).length !== 1) return;
        let w = 1;
        for (const r of g.results) {
          const m = r.team.filter(x => S.indexOf(x) >= 0).length;
          if (m < r.cuts) { w = 0; break; }
          w *= binom(m, r.cuts) * Math.pow(P_CUT, r.cuts) * Math.pow(1 - P_CUT, m - r.cuts);
        }
        // the votes: a mutineer backs a watch that carries enough of them, and mostly turns down a clean one
        if (w > 0) for (const h of g.hist) {
          if (h.forced) continue;
          const dirty = h.team.filter(x => S.indexOf(x) >= 0).length >= needOf(ns.length, h.leg);
          S.forEach(x => { if (x === n) return; const aye = h.ayes.indexOf(x) >= 0; w *= aye ? (dirty ? V_DIRTY : V_CLEAN) / V_CREW : (dirty ? 1 - V_DIRTY : 1 - V_CLEAN) / (1 - V_CREW); });
        }
        if (w > 0) out.push({ S, w });
      });
      return out;
    }
    function suspicion(s, n, W) {
      W = W || worlds(s, n); const tot = W.reduce((a, x) => a + x.w, 0) || 1, out = {};
      names(s).forEach(x => { out[x] = 0; }); W.forEach(x => x.S.forEach(m => { out[m] += x.w / tot; }));
      return out;
    }
    function pClean(W, team) { const tot = W.reduce((a, x) => a + x.w, 0) || 1; return W.filter(x => !x.S.some(m => team.indexOf(m) >= 0)).reduce((a, x) => a + x.w, 0) / tot; }
    // the watch a bot would pick (keeping `keep`, e.g. the captain's marks at zero)
    function botTeam(s, n, keep) {
      const g = s.mu, k = sizeOf(s), team = (keep || []).slice(0, k), ns = names(s);
      if (team.length < k && team.indexOf(n) < 0) team.push(n);
      if (isMut(s, n)) {
        // one mutineer (two when the leg needs two cuts), the rest crew who look clean
        const sus = suspicion(s, n, worlds(s, n, true)), bySus = a => a.map(x => [x, sus[x] + Math.random() * 0.1]).sort((p, q) => p[1] - q[1]).map(x => x[0]);
        const mates = bySus(muts(s).filter(x => x !== n && team.indexOf(x) < 0)), crew = bySus(ns.filter(x => !isMut(s, x) && team.indexOf(x) < 0));
        const want = need(s);
        while (team.filter(x => isMut(s, x)).length < want && mates.length && team.length < k) team.push(mates.shift());
        while (team.length < k) team.push(crew.length ? crew.shift() : mates.shift());
        return team;
      }
      return crewTeam(s, team, suspicion(s, n));
    }
    function crewTeam(s, team, sus) {
      const k = sizeOf(s), rest = names(s).filter(x => team.indexOf(x) < 0).map(x => [x, sus[x] + Math.random() * 0.08]).sort((a, b) => a[1] - b[1]);
      team = team.slice(); while (team.length < k) team.push(rest.shift()[0]);
      return team;
    }
    // the vote a crew member would cast, seen from worlds W
    function crewVote(s, n, W) {
      const g = s.mu, team = g.team, mine = pClean(W, team), best = pClean(W, crewTeam(s, [n], suspicion(s, n, W)));
      if (Math.random() < 0.08) return Math.random() < 0.5;
      if (team.indexOf(n) >= 0 && mine >= best - 0.2) return true;
      if (g.tries === TRIES - 1) return mine >= best * 0.5;      // a Nay hands the next captain a watch with no vote
      return mine >= best - 0.12;
    }
    function botVote(s, n) {
      const g = s.mu, team = g.team;
      if (isMut(s, n)) {
        // blend in: vote as the crew would, except where it matters
        const inTeam = team.filter(x => isMut(s, x)).length, blend = crewVote(s, n, worlds(s, n, true));
        if (inTeam >= need(s)) return made(s) >= WIN - 1 || lost(s) >= WIN - 1 || blend || Math.random() < 0.5;
        if (made(s) >= WIN - 1) return false;
        if (g.tries === TRIES - 1) { const nx = nextName(s, g.captain); if (isMut(s, nx)) return false; }
        return blend;
      }
      return crewVote(s, n, worlds(s, n));
    }
    function nextName(s, cap) {
      return H.rotate(s, cap);
    }
    // does mutineer n cut? Mutineers on the same watch share the work: the first `need` on the watch list cut, the others hold.
    function botCard(s, n) {
      const g = s.mu; if (!isMut(s, n)) return false;
      const mates = g.team.filter(x => isMut(s, x)), nd = need(s);
      if (mates.length < nd) return Math.random() < 0.5;                // can't sink it alone: sometimes cut anyway
      const mustNow = made(s) >= WIN - 1 || lost(s) >= WIN - 1;
      if (mates.indexOf(n) >= nd) return false;
      if (mustNow) return true;
      if (g.leg === 1 && mates.length === 1) return Math.random() < 0.6;  // lie low on the first leg now and then
      return Math.random() < 0.9;
    }
    function botMove(s, name) {
      const g = s.mu; if (!g || s.phase !== 'play' || g.beat) return null;
      const p = byName(s, name); if (!p || p.gone) return null;
      if (g.stage === 'deal') return g.seen.indexOf(name) < 0 ? { type: 'seen' } : null;
      if (g.stage === 'pick') return name === g.captain ? { type: 'propose', team: botTeam(s, name) } : null;
      if (g.stage === 'vote') return g.votes[name] == null ? { type: 'vote', aye: botVote(s, name) } : null;
      if (g.stage === 'sail') return g.team.indexOf(name) >= 0 && g.cards[name] == null ? { type: 'card', cut: botCard(s, name) } : null;
      return null;
    }
    // a player who leaves keeps the seat: the hat skips them, and the bots vote and sail for them; they can't win
    function kick(s, name) {
      return H.leave(s, s.mu, name, Date.now(), { id: 'mutiny', finish: why => finish(s, null, why), onLeave: (g, now) => {
        if (g.stage === 'deal') { if (g.seen.indexOf(name) < 0) g.seen.push(name); if (s.players.every(q => g.seen.indexOf(q.name) >= 0)) beat(s, now, 'deal'); }
        else if (g.stage === 'pick' && g.captain === name) propose(s, name, botTeam(s, name, g.marks), now, true);
        else if (g.stage === 'vote' && g.votes[name] == null) { g.votes[name] = botVote(s, name); if (allVoted(s)) beat(s, now, 'votes'); }
        else if (g.stage === 'sail' && g.team.indexOf(name) >= 0 && g.cards[name] == null) { g.cards[name] = botCard(s, name) ? 'cut' : 'hold'; if (allPlayed(s)) beat(s, now, 'flip'); }
      } });
    }

    /* ---------- view ---------- */
    // Never a role, a vote or a card that isn't the viewer's own (or already public). Roles turn over at the end.
    // the kit's H.view does the filtering (roles public only at the end, private fields only for the viewer, shell fields the same for every game)
    const VIEW = {
      id: 'mutiny', key: 'mu', leaverSees: true,
      empty: () => ({ roles: {}, whisper: {}, cover: {}, results: [], hist: [], marks: [], team: [], votes: {}, cards: {}, seen: [], stats: {}, winners: [] }),
      opts: s => opts(s),
      total: (st, g, s) => { const o = opts(s); return { deal: clockOn(s) ? DEAL_SEC * 1000 : 0, pick: o.talkSec * 1000, vote: clockOn(s) ? VOTE_SEC * 1000 : 0, votes: REVEAL_MS, sail: clockOn(s) ? SAIL_SEC * 1000 : 0, flip: g.flip ? g.flip.t.end : 0 }[st]; },
      done: (g, p, st) => (st === 'deal' ? g.seen.indexOf(p) >= 0 : st === 'vote' ? g.votes[p] != null : st === 'sail' ? g.cards[p] != null : false),
      player: (g, p) => ({ alive: !p.gone, place: p.place, score: p.score, chips: p.score, captain: g.captain === p.name, done: false,
        onTeam: (g.team.length ? g.team : g.marks || []).indexOf(p.name) >= 0, vote: g.stage === 'votes' && g.reveal ? g.reveal.votes[p.name] : null, role: null }),
      blank: { role: null, mates: [], whisper: null, cover: null, myVote: null, myCard: null, seen: false },
      mine: (g, me, s) => { const mine = me.name, role = g.roles[mine];
        return { role, mates: role === 'mut' ? names(s).filter(x => g.roles[x] === 'mut') : [],
          whisper: role === 'crew' && g.whisper[mine] ? g.whisper[mine].slice() : null,
          cover: role === 'mut' && g.cover[mine] ? g.cover[mine].slice() : null,
          myVote: g.votes[mine] != null ? !!g.votes[mine] : null, myCard: g.cards[mine] != null ? g.cards[mine] : null,
          seen: g.seen.indexOf(mine) >= 0 }; },
      table: (g, me, s) => { const st = g.stage, n = s.players.length;
        return { stage: st || null, leg: g.leg || 0, legs: LEGS, sizes: sizesOf(s, n), needs: [1, 2, 3, 4, 5].map(l => needOf(n, l)), mutCount: MUT[n] || 0, whisperCount: s.mu && opts(s).whispers ? WHISPERS[n] : 0,
          tries: g.tries || 0, maxTries: TRIES, forced: !!g.forced, captain: g.captain || null, size: s.mu && g.leg ? sizeOf(s) : 0,
          marks: (g.marks || []).slice(), team: (g.team || []).slice(), auto: !!g.auto,
          made: s.mu ? made(s) : 0, lost: s.mu ? lost(s) : 0,
          results: JSON.parse(JSON.stringify(g.results)), hist: JSON.parse(JSON.stringify(g.hist)),
          reveal: st === 'votes' && g.reveal ? { ayes: g.reveal.ayes.slice(), nays: g.reveal.nays.slice(), ok: g.reveal.ok } : null,
          flip: st === 'flip' && g.flip ? JSON.parse(JSON.stringify(g.flip)) : null }; },
      end: (g, over) => ({ side: g.side || null, winners: g.winners || [], why: g.why || null,
        roles: over ? Object.assign({}, g.roles) : null, whispers: over ? JSON.parse(JSON.stringify(g.whisper)) : null, stats: over ? JSON.parse(JSON.stringify(g.stats)) : {} })
    };
    // Never a role, a vote or a card that isn't the viewer's own (or already public). Roles turn over at the end.
    const view = (s, name, now) => H.view(s, name, now || Date.now(), VIEW);

    return { DEFAULTS, OPTS_OK, MIN, MAX, LEGS, WIN, TRIES, MUT, WHISPERS, SIZES, SIZES_OFF, needOf, DEAL_SEC, VOTE_SEC, SAIL_SEC, DONE_MS, REVEAL_MS, FLIP_BASE, FLIP_CARD, FLIP_END,
      worlds, suspicion, pClean, botTeam, botVote, botCard,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Mutiny = make(root.Engine);
})(this);
