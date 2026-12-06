/* Fleeced: a moonlit meadow, a flock of sheep, and a few wolves in sheep's clothing (our lite take on the narrated
   hidden-killer genre). The app is the narrator: there is no moderator. Pure state machine on the room (s.fc).
   Browser: window.Fleeced = make(window.Engine). Node / server: require(...)(E).
   5–12 players. A secret few are WOLVES (they know each other); one is the SHEEPDOG; from 7 players one may be the
   BLACK SHEEP (lobby option); everyone else is a SHEEP.
     deal     everyone looks at their card ("Got it").
     night    EVERYONE chooses one face on their phone at once, on identical screens (nobody can tell a role across the room):
              wolves choose who the pack takes (the face most wolves chose; a split is settled at random), the sheepdog
              sniffs one face (wolf or not, in private), sheep and the black sheep stand beside a friend. THE HUDDLE (our
              twist): enough of the flock beside the pack's choice (HUDDLE) keep them safe, but never the same face two
              nights running. The taken are CLOUDS: they keep talking, and each night they cast their SHADOW on a face (the face most
              clouds chose carries one extra vote against it at the next vote).
     dawn     the narrator tells the night (who was taken and what they were, or who the huddle saved), then the shadow.
     The night lasts at least MIN_NIGHT_MS (so the end never shows who chose last) and waits for the clouds too, but
              only CLOUD_GRACE_MS after the living are done (clouds are public: waiting for them leaks nothing).
     talk     the room talks (talkSec; 0 = no talk clock). Anyone alive taps Vote now; more than half ready, or zero, starts the vote.
     vote     everyone alive votes for a face at once (hidden until all are in; a missing vote is no vote).
     verdict  the votes turn over. The top face with at least 2 votes (the shadow counts as one) is chased off and its card
              turns over; a tie, or fewer than 2, chases nobody. The black sheep chased off wins as well as whichever side wins later
              (the game goes on).
   The flock wins when no wolf is left; the wolves win when they are as many as the rest of the living.
   No player-visible text here: log lines are { k, p } (string keys in games/fleeced/strings.js) and the UI draws them with t(). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { talkSec: 90, black: 1 };
    const OPTS_OK = { talkSec: [60, 90, 120, 180, 0], black: [1, 0] };   // talkSec 0 = no talk clock (the deal, night and vote keep theirs); black 1/0
    const MIN = 5, MAX = 12;
    // wolves per table, tuned with test/fleeced-sim.js (bots on both sides) to keep each side near half
    const WOLVES = { 5: 1, 6: 1, 7: 1, 8: 2, 9: 2, 10: 2, 11: 3, 12: 3 };
    const BLACK_FROM = 7;            // the black sheep joins from this many players (when the lobby has it on)
    const DOGS = { 5: 1, 6: 1, 7: 1, 8: 1, 9: 2, 10: 1, 11: 2, 12: 2 };   // sheepdogs per table
    const HUDDLE = { 5: 1, 6: 2, 7: 2, 8: 1, 9: 2, 10: 2, 11: 1, 12: 2 };   // the flock beside the pack's choice that keeps them safe
    const DEAL_SEC = 25, NIGHT_SEC = 30, VOTE_SEC = 25;      // always on (the talk clock is the one the lobby can switch off)
    const MIN_NIGHT_MS = 12000;      // the night never ends sooner: a fast end would show who chose last
    const CLOUD_GRACE_MS = 8000;     // once the living are done, the clouds get this long (or to the night clock)
    const DONE_MS = 900;             // the last mark shows before the next show (NAM-NGU §5b)
    const DAWN_MS = 8500;            // the narrator tells the night
    const VERDICT_MS = 7000;         // the votes turn over, then the card of whoever is chased off
    const MIN_VOTES = 2;

    const rnd = n => Math.floor(Math.random() * n);
    const pick = a => a[rnd(a.length)];
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const names = s => s.players.map(p => p.name);
    function log(s, k, p) { s.log.push({ k: 'fleeced.log.' + k, p: p || {} }); if (s.log.length > 80) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.fcOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const roleOf = (s, n) => s.fc.roles[n];
    const isWolf = (s, n) => roleOf(s, n) === 'wolf';
    const living = s => s.players.filter(p => p.alive).map(p => p.name);
    const here = s => s.players.filter(p => !p.gone).map(p => p.name);           // in the room (alive or a cloud)
    const clouds = s => s.players.filter(p => !p.alive && !p.gone).map(p => p.name);
    const wolvesAlive = s => living(s).filter(n => isWolf(s, n));
    const clockOn = s => !!opts(s).talkSec;
    const blackOn = (s, n) => !!opts(s).black && n >= BLACK_FROM;

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < MIN) return 'Fleeced needs at least 5 players';
      if (ns.length > MAX) return 'Fleeced is for 5–12 players';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = ns.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      const n = ns.length, deck = [];
      for (let i = 0; i < WOLVES[n]; i++) deck.push('wolf');
      for (let i = 0; i < DOGS[n]; i++) deck.push('dog');
      if (blackOn(s, n)) deck.push('black');
      while (deck.length < n) deck.push('sheep');
      shuffle(deck);
      const roles = {}; ns.forEach((nm, i) => { roles[nm] = deck[i]; });
      s.fc = { stage: 'deal', roles, round: 0, seen: [], picks: {}, ready: [], votes: {}, beat: null, deadline: null, stageAt: 0,
        nights: [], days: [], sniffs: {}, lastHuddle: null, dawn: null, verdict: null, shadow: null, out: {},
        side: null, winners: [], why: null, stats: {}, bot: { claims: [] } };
      log(s, 'start', { n: WOLVES[n], p: n, b: blackOn(s, n) ? 1 : 0 });
      const now = Date.now();
      s.fc.stageAt = now; s.fc.deadline = now + DEAL_SEC * 1000;
      ev(s, { type: 'deal' });
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.fc = null; return E.again(s); }
    function beat(s, now, then, until) { const g = s.fc; g.beat = { at: now, until: Math.max(now + DONE_MS, until || 0), then }; g.deadline = g.beat.until; }
    const stat = (s, n, k, v) => { const st = s.fc.stats[n] || (s.fc.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };

    function toNight(s, now) {
      const g = s.fc;
      g.round++; g.stage = 'night'; g.beat = null; g.stageAt = now; g.picks = {}; g.ready = []; g.votes = {}; g.dawn = null; g.verdict = null;
      g.deadline = now + NIGHT_SEC * 1000;
      log(s, 'night', { n: g.round });
      ev(s, { type: 'night', n: g.round });
    }
    const allChose = s => living(s).every(n => s.fc.picks[n] != null);
    // after a choice: everyone in (clouds too) → the beat, never before MIN_NIGHT_MS; the living in → the clouds' grace
    function nightCheck(s, now) {
      const g = s.fc; if (!allChose(s)) return;
      const minEnd = g.stageAt + MIN_NIGHT_MS;
      if (here(s).every(n => g.picks[n] != null)) { beat(s, now, 'night', minEnd); return; }
      g.deadline = Math.min(g.deadline || Infinity, Math.max(now + CLOUD_GRACE_MS, minEnd));
    }
    // the night: the pack's choice, the huddle, the sniff, the shadow
    function resolveNight(s, now) {
      const g = s.fc, L = living(s);
      const wolfPicks = wolvesAlive(s).map(n => g.picks[n]).filter(x => x != null && L.indexOf(x) >= 0 && !isWolf(s, x));
      let victim = null;
      if (wolfPicks.length) {
        const c = {}; wolfPicks.forEach(x => { c[x] = (c[x] || 0) + 1; });
        const top = Math.max.apply(null, Object.values(c));
        victim = pick(Object.keys(c).filter(x => c[x] === top));
      }
      // the huddle: the flock beside the victim (the victim can't stand beside themselves)
      const beside = victim ? L.filter(n => !isWolf(s, n) && n !== victim && g.picks[n] === victim) : [];
      const huddled = !!victim && beside.length >= HUDDLE[s.players.length] && g.lastHuddle !== victim;
      const saved = huddled ? victim : null;
      // the sniff (private to the dog)
      L.forEach(n => { if (roleOf(s, n) === 'dog' && g.picks[n] != null) { (g.sniffs[n] = g.sniffs[n] || []).push({ n: g.round, who: g.picks[n], wolf: isWolf(s, g.picks[n]) }); stat(s, n, 'sniffs'); if (isWolf(s, g.picks[n])) stat(s, n, 'found'); } });
      // the shadow: clouds' choices (living faces only); the face most clouds chose, if one face leads
      const cs = clouds(s).map(n => g.picks[n]).filter(x => x != null && L.indexOf(x) >= 0);
      let shadow = null;
      if (cs.length) { const c = {}; cs.forEach(x => { c[x] = (c[x] || 0) + 1; }); const top = Math.max.apply(null, Object.values(c)), lead = Object.keys(c).filter(x => c[x] === top); if (lead.length === 1) shadow = lead[0]; }
      const taken = victim && !huddled ? victim : null;
      if (huddled) beside.forEach(n => stat(s, n, 'huddles'));
      if (taken) { byName(s, taken).alive = false; g.out[taken] = { how: 'taken', n: g.round }; wolvesAlive(s).forEach(n => stat(s, n, 'takes')); }
      if (shadow === taken) shadow = null;
      g.lastHuddle = saved;
      g.shadow = shadow;
      const night = { n: g.round, taken, role: taken ? roleOf(s, taken) : null, saved, shadow, quiet: !victim,
        picks: Object.assign({}, g.picks), beside: beside.slice() };
      g.nights.push(night);
      g.dawn = { n: g.round, taken, role: night.role, saved, shadow, quiet: !victim };
      g.stage = 'dawn'; g.beat = null; g.stageAt = now; g.deadline = now + DAWN_MS;
      if (taken) log(s, 'taken', { name: taken, role: night.role });
      else if (saved) log(s, 'huddle', { name: saved });
      else log(s, 'quiet', {});
      if (shadow) log(s, 'shadow', { name: shadow });
      ev(s, { type: 'dawn', n: g.round, taken, role: night.role, saved, shadow });
    }
    function toTalk(s, now) {
      const g = s.fc;
      if (decide(s)) return;
      g.stage = 'talk'; g.beat = null; g.stageAt = now; g.ready = []; g.votes = {};
      g.deadline = clockOn(s) ? now + opts(s).talkSec * 1000 : null;
      ev(s, { type: 'talk', n: g.round });
    }
    function toVote(s, now) {
      const g = s.fc;
      g.stage = 'vote'; g.beat = null; g.stageAt = now; g.votes = {};
      g.deadline = now + VOTE_SEC * 1000;
      ev(s, { type: 'vote', n: g.round });
    }
    const allVoted = s => living(s).every(n => s.fc.votes[n] !== undefined);
    function toVerdict(s, now) {
      const g = s.fc, tally = {};
      Object.keys(g.votes).forEach(v => { const x = g.votes[v]; if (x != null) tally[x] = (tally[x] || 0) + 1; });
      const shadow = g.shadow && byName(s, g.shadow).alive ? g.shadow : null;
      if (shadow) tally[shadow] = (tally[shadow] || 0) + 1;
      let out = null; const vals = Object.values(tally), top = vals.length ? Math.max.apply(null, vals) : 0;
      const lead = Object.keys(tally).filter(x => tally[x] === top);
      if (top >= MIN_VOTES && lead.length === 1) out = lead[0];
      const day = { n: g.round, votes: Object.assign({}, g.votes), tally, shadow, out, role: out ? roleOf(s, out) : null, tie: lead.length > 1 && top >= MIN_VOTES };
      Object.keys(g.votes).forEach(v => { const x = g.votes[v]; if (x == null) return; if (isWolf(s, x) && !isWolf(s, v)) stat(s, v, 'sharp'); if (!isWolf(s, x) && !isWolf(s, v)) stat(s, v, 'fooled'); });
      if (out) { byName(s, out).alive = false; g.out[out] = { how: 'voted', n: g.round }; }
      g.days.push(day);
      g.verdict = { n: g.round, votes: Object.assign({}, g.votes), tally, shadow, out, role: day.role, tie: day.tie };
      g.stage = 'verdict'; g.beat = null; g.stageAt = now; g.deadline = now + VERDICT_MS;
      if (out && day.role === 'black') g.blackWon = true;
      if (out) log(s, 'out', { name: out, role: day.role, n: tally[out] });
      if (out && day.role === 'black') log(s, 'black', { name: out });
      else log(s, day.tie ? 'tie' : 'none', {});
      ev(s, { type: 'verdict', n: g.round, out, role: day.role, tie: day.tie });
    }
    // after a show: does the game end?
    function decide(s) {
      const g = s.fc;
      const w = wolvesAlive(s).length, rest = living(s).length - w;
      if (w === 0) { finish(s, 'flock'); return true; }
      if (w >= rest) { finish(s, 'wolves'); return true; }
      return false;
    }
    function finish(s, side, why) {
      const g = s.fc; g.stage = 'end'; g.beat = null; g.deadline = null; g.why = why || side || null; g.stageAt = Date.now();
      g.side = side || null;
      // the black sheep wins on top of either side when the flock voted them off
      const won = n => (roleOf(s, n) === 'black' ? !!(side && g.blackWon) : side === 'flock' ? !isWolf(s, n) : side === 'wolves' ? isWolf(s, n) : false);
      // a player who left can't win; their side still does
      g.winners = side ? s.players.filter(p => !p.gone && won(p.name)).map(p => p.name) : [];
      s.players.forEach(p => { p.place = side ? (won(p.name) ? 1 : 2) : null; p.score = won(p.name) ? 1 : 0; p.chips = p.score; });
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, side ? 'win.' + side : 'ended', { names: g.winners.slice() });
      ev(s, { type: 'gameover', side: g.side, winners: g.winners.slice(), why: g.why });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.fc, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, null, 'host'); return null; }
      if (['seen', 'choose', 'ready', 'vote'].indexOf(msg.type) < 0) return 'Not a move';
      if (g.beat) return 'One moment';
      if (msg.type === 'seen') {
        if (g.stage !== 'deal') return 'Nothing to see';
        if (g.seen.indexOf(name) < 0) { g.seen.push(name); ev(s, { type: 'seen', who: name }); }
        if (here(s).every(n => g.seen.indexOf(n) >= 0)) beat(s, now, 'deal');
        return null;
      }
      if (msg.type === 'choose') {
        if (g.stage !== 'night') return 'Not night';
        if (g.picks[name] != null) return 'Already chosen';
        const x = msg.target, q = byName(s, x);
        if (!q || !q.alive) return 'Choose someone in the meadow';
        if (x === name) return 'Not yourself';
        if (p.alive && isWolf(s, name) && isWolf(s, x)) return 'Not a packmate';
        g.picks[name] = x;
        ev(s, { type: 'chose' });   // no who: a phone must not learn who has chosen, or when
        nightCheck(s, now);
        return null;
      }
      if (!p.alive) return 'Clouds don’t vote';
      if (msg.type === 'ready') {
        if (g.stage !== 'talk') return 'Not time to talk';
        if (g.ready.indexOf(name) < 0) { g.ready.push(name); ev(s, { type: 'ready', who: name }); }
        if (g.ready.length * 2 > living(s).length) beat(s, now, 'talk');
        return null;
      }
      if (msg.type === 'vote') {
        if (g.stage !== 'vote') return 'Not time to vote';
        if (g.votes[name] !== undefined) return 'Already voted';
        const x = msg.target, q = byName(s, x);
        if (!q || !q.alive) return 'Vote for someone in the meadow';
        if (x === name) return 'Not yourself';
        g.votes[name] = x; ev(s, { type: 'voted', who: name });
        if (allVoted(s)) beat(s, now, 'vote');
        return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.fc;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) {
        const then = g.beat.then; g.beat = null;
        if (then === 'deal') toNight(s, now); else if (then === 'night') resolveNight(s, now); else if (then === 'talk') toVote(s, now); else toVerdict(s, now);
        return true;
      }
      if (g.stage === 'deal') { toNight(s, now); return true; }
      if (g.stage === 'night') { const n = living(s).filter(x => g.picks[x] == null).length; if (n) log(s, 'timeup', { n }); resolveNight(s, now); return true; }
      if (g.stage === 'dawn') { toTalk(s, now); return true; }
      if (g.stage === 'talk') { toVote(s, now); return true; }
      if (g.stage === 'vote') {
        let n = 0; living(s).forEach(x => { if (g.votes[x] === undefined) { g.votes[x] = null; n++; } });
        if (n) log(s, 'timeup', { n }); toVerdict(s, now); return true;
      }
      if (g.stage === 'verdict') { if (!decide(s)) toNight(s, now); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.fc && s.fc.deadline ? [s.fc.deadline] : []);
    function needed(s) {
      const g = s.fc; if (!g || s.phase !== 'play' || g.beat) return [];
      if (g.stage === 'deal') return here(s).filter(n => g.seen.indexOf(n) < 0);
      if (g.stage === 'night') return here(s).filter(n => g.picks[n] == null);
      if (g.stage === 'talk') return living(s).filter(n => g.ready.indexOf(n) < 0);
      if (g.stage === 'vote') return living(s).filter(n => g.votes[n] === undefined);
      return [];
    }

    /* ---------- bots ----------
       Bots can't talk, so the sim gives them a stand-in for the table talk: g.bot.claims (never in a view). A sheepdog who
       has found a wolf speaks up now and then; a wolf may answer with a false claim. The flock trusts a lone claim, and
       picks one when two contradict each other. */
    const claimsOf = s => s.fc.bot.claims.filter(c => byName(s, c.by).alive);
    function claimTalk(s, n) {
      const g = s.fc, R = roleOf(s, n), L = living(s);
      if (claimsOf(s).some(c => c.by === n)) return;
      if (R === 'dog') {
        const found = (g.sniffs[n] || []).filter(x => x.wolf && byName(s, x.who).alive);
        if (found.length && Math.random() < 0.7) g.bot.claims.push({ by: n, who: found[found.length - 1].who, wolf: true });
      } else if (R === 'wolf') {
        const real = claimsOf(s).find(c => !isWolf(s, c.by) && isWolf(s, c.who));
        if (real && Math.random() < 0.45) g.bot.claims.push({ by: n, who: real.by, wolf: true });
      }
    }
    function trusted(s, n) {
      const cl = claimsOf(s).filter(c => c.by !== n && byName(s, c.who).alive && c.who !== n);
      if (!cl.length) return null;
      if (cl.length === 1) return Math.random() < 0.85 ? cl[0] : null;
      return pick(cl);
    }
    function botChoose(s, n) {
      const g = s.fc, L = living(s).filter(x => x !== n), me = byName(s, n), R = roleOf(s, n);
      if (!me.alive) {
        // a cloud: the flock's clouds shade a claimed wolf, the wolves' clouds shade a sheep
        if (isWolf(s, n)) return pick(L.filter(x => !isWolf(s, x)) .concat(L)) ;
        const c = trusted(s, n); return c && L.indexOf(c.who) >= 0 ? c.who : pick(L);
      }
      if (R === 'wolf') {
        const prey = L.filter(x => !isWolf(s, x));
        const packPick = wolvesAlive(s).map(w => g.picks[w]).find(x => x != null);
        if (packPick && Math.random() < 0.85) return packPick;
        const dog = claimsOf(s).find(c => !isWolf(s, c.by));
        if (dog && prey.indexOf(dog.by) >= 0 && Math.random() < 0.75) return dog.by;
        return pick(prey);
      }
      if (R === 'dog') {
        const done = (g.sniffs[n] || []).map(x => x.who), fresh = L.filter(x => done.indexOf(x) < 0);
        return pick(fresh.length ? fresh : L);
      }
      // sheep and the black sheep: stand beside a claimant (when the huddle can save them tonight), or anyone
      const cl = claimsOf(s).filter(c => c.by !== n).map(c => c.by).filter(x => x !== g.lastHuddle);
      if (cl.length && Math.random() < 0.6) return pick(cl);
      return pick(L);
    }
    // the flock's read of the record (what a table argues from): who voted a sheep off is suspect; who voted a wolf off is cleared
    function suspicion(s, n) {
      const g = s.fc, out = {};
      living(s).forEach(x => { out[x] = Math.random() * 0.6; });
      g.days.forEach(d => {
        if (!d.out) return;
        Object.keys(d.votes).forEach(v => { if (out[v] == null) return; const x = d.votes[v];
          if (d.role === 'wolf') out[v] += x === d.out ? -1 : 0.4; else out[v] += x === d.out ? 0.9 : -0.2; });
      });
      // a cloud's shadow is a hint, a night's victim was no wolf
      if (g.shadow && out[g.shadow] != null) out[g.shadow] += 0.3;
      delete out[n];
      return out;
    }
    const mostSus = (s, n, L) => { const S = suspicion(s, n); return L.slice().sort((a, b) => S[b] - S[a])[0]; };
    function botVote(s, n) {
      const g = s.fc, L = living(s).filter(x => x !== n), R = roleOf(s, n);
      const tally = {}; Object.values(g.votes).forEach(x => { if (x) tally[x] = (tally[x] || 0) + 1; });
      const lead = Object.keys(tally).filter(x => L.indexOf(x) >= 0).sort((a, b) => tally[b] - tally[a])[0];
      if (R === 'wolf') {
        const sheep = L.filter(x => !isWolf(s, x));
        const real = claimsOf(s).find(c => !isWolf(s, c.by) && L.indexOf(c.by) >= 0);
        if (real) return real.by;
        if (lead && !isWolf(s, lead) && Math.random() < 0.7) return lead;
        if (g.shadow && L.indexOf(g.shadow) >= 0 && !isWolf(s, g.shadow)) return g.shadow;
        return pick(sheep);
      }
      if (R === 'dog') {
        const known = (g.sniffs[n] || []).filter(x => L.indexOf(x.who) >= 0);
        const w = known.find(x => x.wolf); if (w) return w.who;
        const clean = known.filter(x => !x.wolf).map(x => x.who), rest = L.filter(x => clean.indexOf(x) < 0);
        if (lead && clean.indexOf(lead) < 0 && Math.random() < 0.3) return lead;
        return mostSus(s, n, rest.length ? rest : L);
      }
      if (R === 'black') { if (lead && Math.random() < 0.4) return lead; return mostSus(s, n, L); }
      const c = trusted(s, n);
      if (c && L.indexOf(c.who) >= 0) return c.who;
      if (lead && Math.random() < 0.3) return lead;
      return mostSus(s, n, L);
    }
    function botMove(s, name) {
      const g = s.fc; if (!g || s.phase !== 'play' || g.beat) return null;
      const p = byName(s, name); if (!p || p.gone) return null;
      if (g.stage === 'deal') return g.seen.indexOf(name) < 0 ? { type: 'seen' } : null;
      if (g.stage === 'night') return g.picks[name] == null ? { type: 'choose', target: botChoose(s, name) } : null;
      if (!p.alive) return null;
      if (g.stage === 'talk') { if (g.ready.indexOf(name) >= 0) return null; claimTalk(s, name); return { type: 'ready' }; }
      if (g.stage === 'vote') return g.votes[name] === undefined ? { type: 'vote', target: botVote(s, name) } : null;
      return null;
    }
    // a player who leaves: they wander off (out of the game, their card turns over); they can't win, their side still can
    function kick(s, name) {
      const g = s.fc, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      const wasAlive = p.alive;
      p.gone = true; p.alive = false;
      if (wasAlive) g.out[name] = { how: 'left', n: g.round };
      log(s, 'left', { name, role: wasAlive ? roleOf(s, name) : null });
      ev(s, { type: 'left', who: name });
      if (here(s).length < 2) { finish(s, null, 'empty'); return null; }
      if (g.beat) return null;
      const now = Date.now();
      if (g.stage === 'deal') { if (here(s).every(n => g.seen.indexOf(n) >= 0)) beat(s, now, 'deal'); return null; }
      if (wasAlive && ['night', 'talk', 'vote'].indexOf(g.stage) >= 0) {
        // the meadow changed under a live stage: the rest of the table may now be enough
        if (decide(s)) return null;
        Object.keys(g.picks).forEach(k => { if (g.picks[k] === name) delete g.picks[k]; });
        Object.keys(g.votes).forEach(k => { if (g.votes[k] === name) delete g.votes[k]; });
        if (g.stage === 'night') nightCheck(s, now);
        if (g.stage === 'talk' && g.ready.length * 2 > living(s).length) beat(s, now, 'talk');
        if (g.stage === 'vote' && allVoted(s)) beat(s, now, 'vote');
      }
      return null;
    }

    /* ---------- view ---------- */
    // Never a role, a choice or a vote that isn't the viewer's own (or already public). A face's card turns over when it
    // leaves the meadow; every card turns over at the end.
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.fc || { roles: {}, seen: [], picks: {}, ready: [], votes: {}, nights: [], days: [], sniffs: {}, out: {}, stats: {}, winners: [] };
      const me = name ? byName(s, name) : null, st = g.stage, over = s.phase === 'over', n = s.players.length;
      const mine = me && s.fc ? me.name : null, role = mine ? g.roles[mine] : null;
      const total = { deal: DEAL_SEC * 1000, night: NIGHT_SEC * 1000, dawn: DAWN_MS, talk: opts(s).talkSec * 1000,
        vote: VOTE_SEC * 1000, verdict: VERDICT_MS }[st] || 0;
      const shown = x => over || !!g.out[x];                          // a card that has turned over
      const done = x => (st === 'deal' ? g.seen.indexOf(x) >= 0 : st === 'vote' ? g.votes[x] !== undefined : st === 'talk' ? g.ready.indexOf(x) >= 0 : false);
      const wolf = role === 'wolf';
      return {
        gameId: 'fleeced', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: opts(s),
        players: s.players.map((p, i) => ({ name: p.name, seat: i, gone: !!p.gone, alive: !!p.alive, place: p.place, score: p.score, chips: p.score,
          done: done(p.name), out: g.out[p.name] ? Object.assign({}, g.out[p.name]) : null,
          role: shown(p.name) ? g.roles[p.name] || null : null })),
        // mine only
        role, alive: !!(me && me.alive),
        mates: wolf ? names(s).filter(x => g.roles[x] === 'wolf') : [],
        packPicks: wolf && st === 'night' ? wolvesAlive(s).filter(x => g.picks[x] != null).map(x => ({ who: x, target: g.picks[x] })) : [],
        sniffs: role === 'dog' && g.sniffs[mine] ? JSON.parse(JSON.stringify(g.sniffs[mine])) : [],
        myPick: mine && g.picks[mine] != null ? g.picks[mine] : null,
        myVote: mine && g.votes[mine] !== undefined ? g.votes[mine] : undefined,
        myReady: !!(mine && g.ready.indexOf(mine) >= 0),
        lastPick: mine ? (g.nights.length ? g.nights[g.nights.length - 1].picks[mine] || null : null) : null,
        seen: !!(mine && g.seen.indexOf(mine) >= 0),
        // the table
        stage: st || null, round: g.round || 0, wolfCount: WOLVES[n] || 0, black: s.fc ? blackOn(s, n) : false, huddleNeed: HUDDLE[n] || 2, dogCount: DOGS[n] || 0,
        lastHuddle: g.lastHuddle || null, shadow: (st === 'talk' || st === 'vote' || st === 'dawn') ? g.shadow || null : null,
        readyCount: st === 'talk' ? g.ready.length : 0, livingCount: s.fc ? living(s).length : 0,
        dawn: g.dawn ? Object.assign({}, g.dawn) : null,
        verdict: st === 'verdict' && g.verdict ? JSON.parse(JSON.stringify(g.verdict)) : null,
        nights: g.nights.map(x => ({ n: x.n, taken: x.taken, role: x.role, saved: x.saved, shadow: x.shadow, quiet: x.quiet })),
        days: g.days.map(x => JSON.parse(JSON.stringify(x))),
        beat: !!g.beat, beatAgo: g.beat ? now - g.beat.at : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.beat ? (st === 'night' ? total : g.beat.until - g.beat.at) : total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        side: g.side || null, blackWon: !!g.blackWon, winners: g.winners || [], why: g.why || null,
        roles: over ? Object.assign({}, g.roles) : null,
        story: over ? g.nights.map(x => ({ n: x.n, picks: Object.assign({}, x.picks), beside: x.beside.slice() })) : null,
        allSniffs: over ? JSON.parse(JSON.stringify(g.sniffs)) : null,
        stats: over ? JSON.parse(JSON.stringify(g.stats)) : {},
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, MIN, MAX, WOLVES, DOGS, BLACK_FROM, HUDDLE, MIN_VOTES, DEAL_SEC, NIGHT_SEC, VOTE_SEC, DONE_MS, DAWN_MS, VERDICT_MS, MIN_NIGHT_MS, CLOUD_GRACE_MS,
      botChoose, botVote,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Fleeced = make(root.Engine);
})(this);
