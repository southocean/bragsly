/* Thumbs Down: hidden roles in the arena (our lite take on the hidden-roles-with-hero-skills genre). Pure state machine on the
   room (s.td). Browser: window.ThumbsDown = make(window.Engine). Node / server: require(...)(E).
   4–8 players. One open EMPEROR; hidden GUARDS (his side), REBELS (want him out) and one lone USURPER (wants to be the last
   one standing, the Emperor last). Every player is also a fighter (a HERO) with one skill that fires by itself.
     deal     everyone looks at their role and hero ("Got it"); the Emperor goes first.
     turn     draw 2 (never above HAND_MAX cards), then play cards: SWORD (one a turn: someone within reach loses 1 unless a
              Shield in their hand blocks it, by itself), BREAD (+1 life), LIONS (everyone else blocks with a Shield or loses 1).
              End turn, or the clock ends it. Nobody answers on someone else's turn: shields and the last-gasp bread are automatic.
     thumbs   THE TWIST: a fighter at 0 life with no bread falls, and everyone else (the stands too) votes thumbs up or down
              at once. More ups than downs: spared, back on 1 life (once a game). Otherwise out: the role turns over.
     verdict  the thumbs turn over on every face, then the fallen is spared or out, and the turn goes on.
   Reach: seats round the living table, the shorter way; reach 2 for everyone (Archer 3; the Charioteer counts as one seat further).
   The numbers (life, roles, the deck) were tuned with test/thumbs-sim.js (bot games) to keep each side near its target.
   No player-visible text here: log lines are { k, p } (games/thumbs/strings.js) and the UI draws them with t(). */
(function (root) {
  'use strict';

  function make(E) {
    const DEFAULTS = { turnSec: 30, thumbs: 1 };
    const OPTS_OK = { turnSec: [20, 30, 45, 0], thumbs: [1, 0] };
    const MIN = 4, MAX = 8, HAND_MAX = 5, DRAW = 2, START_HAND = 3, REACH = 2;
    // roles by table size (e emperor, g guard, r rebel, u usurper): ours, tuned with the sim
    const ROLES = {
      4: ['emp', 'guard', 'rebel', 'rebel'],                                   // the Usurper joins from 5 players
      5: ['emp', 'guard', 'rebel', 'rebel', 'usurper'],
      6: ['emp', 'guard', 'rebel', 'rebel', 'rebel', 'usurper'],
      7: ['emp', 'guard', 'guard', 'rebel', 'rebel', 'rebel', 'usurper'],
      8: ['emp', 'guard', 'guard', 'rebel', 'rebel', 'rebel', 'rebel', 'usurper']
    };
    const LIFE = 3;                                          // every fighter (the Brute 4)
    const EMP_BONUS = { 4: 2, 5: 0, 6: 5, 7: 1, 8: 5 };     // the Emperor's extra life by table size (public, like his role)
    const DECK = { s: 20, h: 11, b: 7, l: 3 };               // Sword, Shield, Bread, Lions: 41 cards
    const HEROES = ['twin', 'archer', 'brute', 'trident', 'medic', 'fav', 'veteran', 'chariot', 'tamer', 'thief', 'hothead'];
    const DEAL_SEC = 20, VOTE_SEC = 10;
    const DONE_MS = 900;      // the last thumb shows before the reveal (NAM-NGU §5b)
    const VERDICT_MS = 3400;  // the thumbs turn over, then spared / out
    const MAX_ROUNDS = 40;    // a stalemate guard: the crowd goes home, nobody wins (never seen in the sim since the showdown)

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const names = s => s.players.map(p => p.name);
    function log(s, k, p) { s.log.push({ k: 'thumbs.log.' + k, p: p || {} }); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.tdOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const kind = c => c[0];
    const G = s => s.td;
    const F = (s, n) => s.td.f[n];
    const alive = s => s.players.filter(p => !F(s, p.name).out);
    const aliveN = s => alive(s).map(p => p.name);
    const roleOf = (s, n) => s.td.roles[n];
    const clockOn = s => !!opts(s).turnSec;

    /* ---------- distance and reach ---------- */
    function dist(s, a, b) {
      const L = aliveN(s), i = L.indexOf(a), j = L.indexOf(b);
      if (i < 0 || j < 0 || a === b) return 0;
      const d = Math.abs(i - j); return Math.min(d, L.length - d);
    }
    const reachOf = (s, n) => REACH + (F(s, n).hero === 'archer' ? 2 : 0);
    // how far a target counts for an attacker (the Charioteer is one seat further)
    const farOf = (s, a, b) => dist(s, a, b) + (F(s, b).hero === 'chariot' ? 1 : 0);
    const inReach = (s, a, b) => a !== b && !F(s, b).out && farOf(s, a, b) <= reachOf(s, a);
    const showdown = s => aliveN(s).length <= 2;
    const swordsMax = (s, n) => (F(s, n).hero === 'twin' ? 2 : 1);

    /* ---------- the deck ---------- */
    function newDeck() { const d = []; Object.keys(DECK).forEach(k => { for (let i = 1; i <= DECK[k]; i++) d.push(k + i); }); return shuffle(d); }
    function draw(s, n, k) {
      const g = G(s), f = F(s, n); let got = 0;
      for (let i = 0; i < k; i++) {
        if (!g.deck.length) { if (!g.discard.length) break; g.deck = shuffle(g.discard); g.discard = []; ev(s, { type: 'reshuffle' }); }
        f.hand.push(g.deck.pop()); got++;
      }
      // a full hand lets go of its oldest cards (no discard step: the hand just keeps HAND_MAX)
      f.dropped = 0; while (f.hand.length > HAND_MAX) { toss(s, f.hand.shift()); f.dropped++; }
      return got;
    }
    const toss = (s, c) => { s.td.discard.push(c); };
    function takeKind(s, n, k) { const f = F(s, n), i = f.hand.findIndex(c => kind(c) === k); if (i < 0) return null; const c = f.hand.splice(i, 1)[0]; toss(s, c); return c; }
    const count = (s, n, k) => F(s, n).hand.filter(c => kind(c) === k).length;

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const ns = E.seatOrder(s);
      if (ns.length < MIN) return 'Thumbs Down needs at least 4 players';
      if (ns.length > MAX) return 'Thumbs Down is for 4–8 players';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = ns.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      const n = ns.length, roles = {}, deal = shuffle(ROLES[n].slice()), heroes = shuffle(HEROES.slice()), f = {};
      ns.forEach((nm, i) => { roles[nm] = deal[i]; });
      ns.forEach((nm, i) => {
        const hero = heroes[i], max = LIFE + (hero === 'brute' ? 1 : 0) + (roles[nm] === 'emp' ? EMP_BONUS[n] : 0);
        f[nm] = { hero, life: max, max, hand: [], out: false, spared: false, swords: 0, outAt: null };
      });
      const emp = ns.find(x => roles[x] === 'emp');
      s.td = { stage: 'deal', roles, f, emp, deck: newDeck(), discard: [], turn: emp, round: 1, turnNo: 0, seen: [], falls: [], fallen: null,
        votes: {}, verdict: null, beat: null, deadline: null, stageAt: 0, turnLeft: null, last: null, side: null, winners: [], why: null,
        order: [], stats: {}, kills: [], turns: 0 };
      ns.forEach(x => draw(s, x, START_HAND));
      log(s, 'start', { n, emp });
      const now = Date.now();
      s.td.stageAt = now; s.td.deadline = clockOn(s) ? now + DEAL_SEC * 1000 : null;
      ev(s, { type: 'deal' });
      s.players.forEach(p => { if (p.gone) s.td.seen.push(p.name); });
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.td = null; return E.again(s); }
    const stat = (s, n, k, v) => { const st = s.td.stats[n] || (s.td.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };

    function beginTurn(s, n, now) {
      const g = G(s); g.turn = n; g.turnNo++; g.turns++; F(s, n).swords = 0;
      g.stage = 'turn'; g.beat = null; g.stageAt = now; g.last = null;
      const got = draw(s, n, F(s, n).hero === 'veteran' ? DRAW + 1 : DRAW);
      g.deadline = clockOn(s) ? now + opts(s).turnSec * 1000 : null;
      ev(s, { type: 'turn', who: n, drew: got, dropped: F(s, n).dropped, turnNo: g.turnNo });
      if (byName(s, n).gone) autoTurn(s, n, now);
    }
    function nextTurn(s, now) {
      const g = G(s), L = names(s), i = L.indexOf(g.turn);
      for (let k = 1; k <= L.length; k++) {
        const x = L[(i + k) % L.length];
        if (!F(s, x).out) { if (i + k >= L.length) g.round++; return beginTurn(s, x, now); }
      }
    }
    function endTurn(s, now, auto) {
      const g = G(s);
      if (auto && !byName(s, g.turn).gone) log(s, 'timeup', { name: g.turn });
      if (g.round > MAX_ROUNDS) return finish(s, null, 'bored');
      nextTurn(s, now);
    }

    /* ---------- playing a card ---------- */
    function hurt(s, by, to, dmg, why, now) {
      const f = F(s, to); f.life -= dmg; stat(s, by, 'dmg', dmg); stat(s, to, 'hurt', dmg);
      if (f.hero === 'hothead' && f.life > 0) { const got = draw(s, to, dmg); if (got) ev(s, { type: 'skill', who: to, hero: 'hothead', n: got }); }
      if (f.life <= 0) g0(s, to, by, why);
    }
    // a fighter at 0: bread in hand is eaten by itself; if that isn't enough, they fall (the thumbs come later, in order)
    function g0(s, n, by, why) {
      const f = F(s, n); let ate = 0;
      while (f.life <= 0 && count(s, n, 'b')) { takeKind(s, n, 'b'); f.life = Math.min(f.max, f.life + (f.hero === 'medic' ? 2 : 1)); ate++; }
      if (ate) { stat(s, n, 'saves'); ev(s, { type: 'rescue', who: n, n: ate }); log(s, 'rescue', { name: n }); }
      if (f.life <= 0 && s.td.falls.indexOf(n) < 0) { f.life = 0; s.td.falls.push(n); s.td.kills.push({ who: n, by, why }); }
    }
    function play(s, n, c, target, now) {
      const g = G(s), f = F(s, n), k = kind(c);
      if (f.hand.indexOf(c) < 0) return 'Not in your hand';
      if (k === 'h') return 'A Shield blocks by itself';
      if (k === 's') {
        if (f.swords >= swordsMax(s, n)) return 'One Sword a turn';
        if (!target || !byName(s, target) || F(s, target).out) return 'Pick someone';
        if (!inReach(s, n, target)) return 'Out of reach';
        f.hand.splice(f.hand.indexOf(c), 1); toss(s, c); f.swords++; stat(s, n, 'swords');
        // THE SHOWDOWN: with two fighters left, Shields stop working (no endless duel)
        const need = showdown(s) ? 99 : f.hero === 'trident' ? 2 : 1, has = count(s, target, 'h');
        if (has >= need) {
          for (let i = 0; i < need; i++) takeKind(s, target, 'h');
          stat(s, target, 'blocks');
          g.last = { k: 's', by: n, to: target, blocked: need, at: now };
          ev(s, { type: 'sword', by: n, to: target, blocked: need, trident: need === 2 });
          log(s, 'blocked', { by: n, to: target });
          noteHostile(s, n, target, 0.5);
          return null;
        }
        g.last = { k: 's', by: n, to: target, blocked: 0, at: now };
        let stole = null;
        if (f.hero === 'thief' && F(s, target).hand.length && f.hand.length < HAND_MAX) {
          const th = F(s, target).hand, i = rnd(th.length); stole = th.splice(i, 1)[0]; f.hand.push(stole);
        }
        ev(s, { type: 'sword', by: n, to: target, blocked: 0, hit: 1, trident: need === 2 && has === 1, showdown: need === 99, stole: !!stole });
        log(s, 'hit', { by: n, to: target });
        noteHostile(s, n, target, 1);
        hurt(s, n, target, 1, 's', now);
        return afterPlay(s, now);
      }
      if (k === 'b') {
        if (f.life >= f.max) return 'Already at full life';
        f.hand.splice(f.hand.indexOf(c), 1); toss(s, c);
        const up = Math.min(f.max - f.life, f.hero === 'medic' ? 2 : 1); f.life += up; stat(s, n, 'bread');
        g.last = { k: 'b', by: n, n: up, at: now };
        ev(s, { type: 'bread', by: n, n: up }); log(s, 'bread', { name: n });
        return null;
      }
      if (k === 'l') {
        f.hand.splice(f.hand.indexOf(c), 1); toss(s, c); stat(s, n, 'lions');
        const L = names(s), i = L.indexOf(n), hits = [], blocks = [], safe = [];
        for (let j = 1; j < L.length; j++) {
          const x = L[(i + j) % L.length]; if (F(s, x).out) continue;
          if (F(s, x).hero === 'tamer') { safe.push(x); continue; }
          if (!showdown(s) && takeKind(s, x, 'h')) { blocks.push(x); stat(s, x, 'blocks'); } else hits.push(x);
        }
        g.last = { k: 'l', by: n, hits, blocks, safe, at: now };
        ev(s, { type: 'lions', by: n, hits: hits.slice(), blocks: blocks.slice(), safe: safe.slice() });
        log(s, 'lions', { name: n, n: hits.length });
        hits.forEach(x => { noteHostile(s, n, x, 0.3); hurt(s, n, x, 1, 'l', now); });
        return afterPlay(s, now);
      }
      return 'Not a card';
    }
    // after a hit: anyone who fell goes to the thumbs, one at a time
    function afterPlay(s, now) {
      const g = G(s);
      if (g.falls.length) toFall(s, now);
      return null;
    }
    function voters(s, who) { return names(s).filter(x => x !== who && !byName(s, x).gone); }
    function toFall(s, now) {
      const g = G(s), who = g.falls[0], f = F(s, who);
      if (g.stage === 'turn') g.turnLeft = g.deadline ? Math.max(5000, g.deadline - now) : null;
      g.fallen = who; g.votes = {}; g.verdict = null;
      const canSpare = opts(s).thumbs && (!f.spared || (f.hero === 'fav' && f.spared < 2));
      ev(s, { type: 'fall', who, vote: !!canSpare });
      log(s, 'fall', { name: who });
      if (!canSpare) return toVerdict(s, now, false);
      g.stage = 'thumbs'; g.beat = null; g.stageAt = now;
      g.deadline = clockOn(s) ? now + VOTE_SEC * 1000 : null;
      s.players.forEach(p => { if (p.gone && p.name !== who) g.votes[p.name] = botThumb(s, p.name, who); });
      if (allVoted(s)) beat(s, now);
    }
    const allVoted = s => voters(s, s.td.fallen).every(x => s.td.votes[x] != null);
    function beat(s, now) { const g = G(s); g.beat = { at: now, until: now + DONE_MS }; g.deadline = g.beat.until; }
    function toVerdict(s, now, voted) {
      const g = G(s), who = g.fallen, f = F(s, who);
      const ups = voted ? Object.keys(g.votes).filter(x => g.votes[x] === true) : [], downs = voted ? Object.keys(g.votes).filter(x => g.votes[x] === false) : [];
      // a tie spares (the crowd likes a fighter who got up); missing thumbs were counted down at zero
      const fu = f.hero === 'fav' ? TUNE.favUp : 0;   // the Darling: the crowd's favourite, a thumb up of their own
      const spared = voted && ups.length + fu > 0 && ups.length + fu >= downs.length;
      g.verdict = { who, ups, downs, spared, voted: !!voted, votes: Object.assign({}, voted ? g.votes : {}), role: spared ? null : g.roles[who], fav: spared && f.hero === 'fav', bonus: voted ? fu : 0 };
      g.falls.shift();
      g.verdicts = g.verdicts || []; g.verdicts.push({ who, ups: ups.slice(), downs: downs.slice(), spared, voted: !!voted, bonus: voted ? fu : 0, turn: g.turns });
      if (spared) { f.life = Math.min(f.max, f.hero === 'fav' ? 2 : 1); f.spared = (f.spared || 0) + 1; stat(s, who, 'spared'); log(s, 'spared', { name: who, up: ups.length, down: downs.length }); }
      else {
        f.out = true; f.outAt = g.turns; f.life = 0; g.order.push(who);
        g.discard.push(...f.hand); f.hand = [];
        log(s, voted ? 'out' : 'outNoVote', { name: who, role: g.roles[who], up: ups.length, down: downs.length });
      }
      // the thumbs are public: every vote is on the record (stats for the end, and for the bots' reasoning)
      ups.forEach(x => noteThumb(s, x, who, true)); downs.forEach(x => noteThumb(s, x, who, false));
      g.stage = 'verdict'; g.beat = null; g.stageAt = now; g.deadline = now + VERDICT_MS;
      ev(s, { type: 'verdict', who, spared, ups: ups.length, downs: downs.length, role: g.verdict.role, voted: !!voted });
    }
    function afterVerdict(s, now) {
      const g = G(s), w = winCheck(s);
      if (w) return finish(s, w, g.coup ? 'coup' : null);
      if (g.falls.length) return toFall(s, now);
      g.fallen = null; g.verdict = null; g.votes = {};
      if (F(s, g.turn).out) return endTurn(s, now);
      g.stage = 'turn'; g.stageAt = now; g.deadline = g.turnLeft != null ? now + g.turnLeft : null; g.turnLeft = null;
      if (byName(s, g.turn).gone) autoTurn(s, g.turn, now);
    }
    function winCheck(s) {
      const g = G(s), L = aliveN(s);
      if (F(s, g.emp).out) {
        // the coup: the Usurper whose own blow brings the Emperor down takes the throne; otherwise only as the last one standing
        const k = (g.kills || []).filter(x => x.who === g.emp).pop(), u = L.find(x => g.roles[x] === 'usurper');
        if (TUNE.coup && u && k && k.by === u && L.length <= coupMax(s)) { g.coup = u; return 'usurper'; }
        return L.length === 1 && g.roles[L[0]] === 'usurper' ? 'usurper' : 'rebel';
      }
      if (!L.some(x => g.roles[x] === 'rebel' || g.roles[x] === 'usurper')) return 'emp';
      return null;
    }
    function finish(s, side, why) {
      const g = G(s); g.stage = 'end'; g.beat = null; g.deadline = null; g.why = why || side || null; g.stageAt = Date.now();
      g.side = side || null;
      const won = n => (side === 'emp' ? g.roles[n] === 'emp' || g.roles[n] === 'guard' : side === 'rebel' ? g.roles[n] === 'rebel' : side === 'usurper' ? g.roles[n] === 'usurper' : false);
      g.winners = side ? s.players.filter(p => !p.gone && won(p.name)).map(p => p.name) : [];
      s.players.forEach(p => { p.place = side ? (won(p.name) ? 1 : 2) : null; p.score = won(p.name) ? 1 : 0; p.chips = p.score; });
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, side ? 'win.' + (g.why === 'coup' ? 'coup' : side) : 'ended', { names: g.winners.slice(), name: g.coup || '' });
      ev(s, { type: 'gameover', side: g.side, winners: g.winners.slice(), why: g.why });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.td, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, null, 'host'); return null; }
      if (['seen', 'play', 'end', 'thumb'].indexOf(msg.type) < 0) return 'Not a move';
      if (g.beat) return 'One moment';
      if (msg.type === 'seen') {
        if (g.stage !== 'deal') return 'Nothing to see';
        if (g.seen.indexOf(name) < 0) { g.seen.push(name); ev(s, { type: 'seen', who: name }); }
        if (s.players.every(q => g.seen.indexOf(q.name) >= 0)) { g.beat = { at: now, until: now + DONE_MS }; g.deadline = g.beat.until; }
        return null;
      }
      if (msg.type === 'thumb') {
        if (g.stage !== 'thumbs') return 'No vote now';
        if (name === g.fallen) return 'You cannot vote on yourself';
        if (g.votes[name] != null) return 'Already voted';
        g.votes[name] = !!msg.up; ev(s, { type: 'voted', who: name });
        if (allVoted(s)) beat(s, now);
        return null;
      }
      if (g.stage !== 'turn') return 'Not now';
      if (name !== g.turn) return 'Not your turn';
      if (msg.type === 'end') { endTurn(s, now, false); return null; }
      return play(s, name, String(msg.card || ''), msg.target || null, now);
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.td;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) {
        g.beat = null;
        if (g.stage === 'deal') beginTurn(s, g.emp, now); else toVerdict(s, now, true);
        return true;
      }
      if (g.stage === 'deal') { beginTurn(s, g.emp, now); return true; }
      if (g.stage === 'turn') { endTurn(s, now, true); return true; }
      if (g.stage === 'thumbs') {   // no thumb in time counts as down: the crowd is hungry
        let k = 0; voters(s, g.fallen).forEach(x => { if (g.votes[x] == null) { g.votes[x] = false; k++; } });
        if (k) log(s, 'thumbLate', { n: k });
        toVerdict(s, now, true); return true; }
      if (g.stage === 'verdict') { afterVerdict(s, now); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.td && s.td.deadline ? [s.td.deadline] : []);
    function needed(s) {
      const g = s.td; if (!g || s.phase !== 'play' || g.beat) return [];
      const live = s.players.filter(p => !p.gone).map(p => p.name);
      if (g.stage === 'deal') return live.filter(n => g.seen.indexOf(n) < 0);
      if (g.stage === 'turn') return live.indexOf(g.turn) >= 0 ? [g.turn] : [];
      if (g.stage === 'thumbs') return voters(s, g.fallen).filter(n => g.votes[n] == null);
      return [];
    }

    /* ---------- bots ---------- */
    // What a bot believes: its own role, the Emperor (open), the roles of the fallen (turned over), and the record: every
    // Sword, Lions hit and thumb is public. lean[x] > 0: x acts for the Emperor; < 0: against him.
    function noteHostile(s, a, b, w) {
      const g = G(s), L = g.lean || (g.lean = {});
      const side = x => (x === g.emp ? 1 : (L[x] || 0));
      // hitting the Emperor (or someone who looks loyal) looks rebel; hitting someone who looks rebel looks loyal
      L[a] = (L[a] || 0) - w * (side(b) > 0.3 ? 1.5 : side(b) < -0.3 ? -1 : 0.2) * (b === g.emp ? 1.6 : 1);
      const h = g.hostile || (g.hostile = {}); h[a + '>' + b] = (h[a + '>' + b] || 0) + w;
    }
    function noteThumb(s, x, who, up) {
      const g = G(s), L = g.lean || (g.lean = {}), r = g.roles[who];
      const stand = who === g.emp ? 1 : (r === 'guard' && F(s, who).out ? 1 : r === 'rebel' && F(s, who).out ? -1 : (L[who] || 0) > 0.3 ? 0.5 : (L[who] || 0) < -0.3 ? -0.5 : 0);
      L[x] = (L[x] || 0) + (up ? 1 : -1) * stand * (who === g.emp ? 2 : 0.8);
      stat(s, x, up ? 'ups' : 'downs');
    }
    // how loyal x looks to bot n (+ Emperor's side, − against); known roles are exact
    function looks(s, n, x) {
      const g = G(s), r = g.roles;
      if (x === g.emp) return 9;
      if (F(s, x).out) return r[x] === 'guard' ? 5 : r[x] === 'rebel' ? -5 : -3;
      if (x === n) return r[n] === 'guard' || r[n] === 'emp' ? 5 : -5;
      return ((g.lean || {})[x] || 0);
    }
    const TUNE = { favUp: 1, coup: true, coupMax: { 5: 1, 6: 2, 7: 3, 8: 4 } };
    // the coup counts once the arena is down to this many (the Usurper and the rest, the Emperor gone)
    const coupMax = s => TUNE.coupMax[s.players.length] || 0;
    const BOT = { guardShy: 0.35, empShy: 0.4, usurpTurn: 0.5, usurpLow: 99, coupAt: 1 };
    // the target bot n strikes this turn (or null: no strike)
    function botTarget(s, n) {
      const g = G(s), r = g.roles[n], L = aliveN(s).filter(x => x !== n && inReach(s, n, x));
      if (!L.length) return null;
      const score = {}; L.forEach(x => { score[x] = looks(s, n, x) + Math.random() * 0.4 - 0.2; });
      const low = () => L.slice().sort((a, b) => score[a] - score[b])[0];
      const lifeOf = x => F(s, x).life, rest = aliveN(s).filter(x => x !== n), left = roleCounts(s).left;
      if (rest.length === 1) return L[0];                                   // the last two: no more hiding
      // the Emperor's side when no rebel is left: whoever looks least loyal is the Usurper
      if ((r === 'guard' || r === 'emp') && !left.rebel) { const x = low(); return x !== g.emp ? x : null; }
      if (r === 'rebel') { if (L.indexOf(g.emp) >= 0) return g.emp; const x = L.slice().sort((a, b) => score[b] - score[a])[0]; return score[x] > 0.4 || Math.random() < 0.3 ? x : null; }
      if (r === 'guard' || r === 'emp') { const x = low(); return score[x] < -0.4 ? x : Math.random() < (r === 'emp' ? BOT.empShy : BOT.guardShy) && x !== g.emp ? x : null; }
      if (r === 'usurper') {
        const rebels = rest.filter(x => g.roles[x] === 'rebel').length, loyal = rest.filter(x => g.roles[x] === 'guard' || x === g.emp).length;
        // keep the sides even; leave the Emperor for last
        if (TUNE.coup && rest.length <= coupMax(s) && L.indexOf(g.emp) >= 0 && lifeOf(g.emp) <= BOT.coupAt) return g.emp;   // the coup: the last blow is mine
        if (rest.length >= BOT.usurpLow && Math.random() < 0.7) return null;   // lie low while the arena is full
        const cand = L.filter(x => x !== g.emp || (rest.length <= 2 && Math.random() < BOT.usurpTurn));
        if (!cand.length) return null;
        const wantRebel = rebels >= loyal;
        const pick = cand.slice().sort((a, b) => (wantRebel ? score[a] - score[b] : score[b] - score[a]))[0];
        if (!TUNE.coup && pick === g.emp && lifeOf(g.emp) <= 1 && rest.length > 1) return null;
        return Math.random() < 0.8 ? pick : null;
      }
      return null;
    }
    function botLions(s, n) {
      const g = G(s), r = g.roles[n], L = aliveN(s).filter(x => x !== n && F(s, x).hero !== 'tamer');
      const foes = L.filter(x => (r === 'rebel' ? looks(s, n, x) > 0.4 : r === 'usurper' ? true : looks(s, n, x) < -0.4)).length;
      const friends = L.length - foes;
      if (r !== 'rebel' && r !== 'usurper' && F(s, g.emp).life <= 1 && count(s, g.emp, 'h') === 0 && n !== g.emp) return false;
      if (r === 'usurper') return (TUNE.coup && aliveN(s).length - 1 <= coupMax(s) && F(s, g.emp).life <= BOT.coupAt && F(s, g.emp).hero !== 'tamer') || (F(s, g.emp).life > 1 && aliveN(s).length - 1 < BOT.usurpLow) || aliveN(s).length <= 2;
      return foes >= friends || Math.random() < 0.25;
    }
    // the thumb bot n gives fallen `who`
    function botThumb(s, n, who) {
      const g = G(s), r = g.roles[n], lk = looks(s, n, who);
      if (r === 'usurper') { if (who === g.emp) return aliveN(s).filter(x => x !== n && x !== who).length > 0; return false; }
      if (r === 'rebel') { if (who === g.emp) return false; return lk < -0.3 ? true : lk > 0.3 ? false : Math.random() < 0.4; }
      return who === g.emp ? true : lk > 0.3 ? true : lk < -0.3 ? false : Math.random() < 0.5;
    }
    function botMove(s, name) { const p = s.td && byName(s, name); return p && !p.gone ? botPlay(s, name) : null; }
    function botPlay(s, name) {
      const g = s.td; if (!g || s.phase !== 'play' || g.beat || !byName(s, name)) return null;
      if (g.stage === 'deal') return g.seen.indexOf(name) < 0 ? { type: 'seen' } : null;
      if (g.stage === 'thumbs') return name !== g.fallen && g.votes[name] == null ? { type: 'thumb', up: botThumb(s, name, g.fallen) } : null;
      if (g.stage !== 'turn' || g.turn !== name) return null;
      const f = F(s, name), hand = f.hand;
      const b = hand.find(c => kind(c) === 'b');
      if (b && f.life < f.max && (f.life <= Math.ceil(f.max / 2) || count(s, name, 'b') > 1 || hand.length >= HAND_MAX)) return { type: 'play', card: b };
      const sw = hand.find(c => kind(c) === 's');
      if (sw && f.swords < swordsMax(s, name)) { const tg = botTarget(s, name); if (tg) return { type: 'play', card: sw, target: tg }; }
      const l = hand.find(c => kind(c) === 'l');
      if (l && botLions(s, name)) return { type: 'play', card: l };
      return { type: 'end' };
    }
    // a player who left, on their turn: the bot plays it at once
    function autoTurn(s, n, now) {
      for (let i = 0; i < 12 && s.phase === 'play' && s.td.stage === 'turn' && s.td.turn === n; i++) {
        const m = botPlay(s, n); if (!m) break;
        if (m.type === 'end') { endTurn(s, now, false); break; }
        const e = play(s, n, m.card, m.target, now); if (e) { endTurn(s, now, false); break; }
      }
    }
    // a player who leaves keeps the seat: the bots play their turns and thumbs; they can't win
    function kick(s, name) {
      const g = s.td, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, 'left', { name });
      if (s.players.filter(q => !q.gone).length < 2) { finish(s, null, 'empty'); return null; }
      if (g.beat) return null;
      const now = Date.now();
      if (g.stage === 'deal') { if (g.seen.indexOf(name) < 0) g.seen.push(name); if (s.players.every(q => g.seen.indexOf(q.name) >= 0)) { g.beat = { at: now, until: now + DONE_MS }; g.deadline = g.beat.until; } }
      else if (g.stage === 'turn' && g.turn === name) autoTurn(s, name, now);
      else if (g.stage === 'thumbs' && name !== g.fallen && g.votes[name] == null) { g.votes[name] = botThumb(s, name, g.fallen); if (allVoted(s)) beat(s, now); }
      return null;
    }

    /* ---------- view ---------- */
    // Never a hidden role, a hand or a thumb that isn't the viewer's own (or already public). Roles of the fallen turn over.
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.td || { roles: {}, f: {}, seen: [], votes: {}, falls: [], order: [], stats: {}, winners: [], kills: [] };
      const me = name ? byName(s, name) : null, st = g.stage, over = s.phase === 'over', o = opts(s);
      const mine = me && s.td ? me.name : null, mf = mine ? g.f[mine] : null;
      const myTurn = !!(mine && st === 'turn' && g.turn === mine && !g.beat);
      const total = { deal: clockOn(s) ? DEAL_SEC * 1000 : 0, turn: o.turnSec * 1000, thumbs: clockOn(s) ? VOTE_SEC * 1000 : 0, verdict: VERDICT_MS }[st] || 0;
      const pub = n => (over || n === g.emp || (g.f[n] && g.f[n].out) ? g.roles[n] || null : null);
      const verdictVotes = st === 'verdict' && g.verdict ? g.verdict.votes : null;
      return {
        gameId: 'thumbs', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => { const f = g.f[p.name] || {};
          return { name: p.name, seat: i, gone: !!p.gone, alive: !f.out, out: !!f.out, place: p.place, score: p.score, chips: p.score,
            hero: f.hero || null, life: f.life || 0, max: f.max || 0, count: (f.hand || []).length, spared: !!f.spared,
            role: pub(p.name), turn: g.turn === p.name && st !== 'end' && s.phase === 'play', fallen: g.fallen === p.name && (st === 'thumbs' || st === 'verdict'),
            done: st === 'deal' ? g.seen.indexOf(p.name) >= 0 : st === 'thumbs' ? g.votes[p.name] != null : false,
            thumb: verdictVotes && verdictVotes[p.name] != null ? verdictVotes[p.name] : null,
            dist: mine && s.td && !f.out && !mf.out ? dist(s, mine, p.name) : null,
            reach: !!(mine && s.td && !mf.out && !f.out && inReach(s, mine, p.name)) }; }),
        // mine only
        role: mine ? g.roles[mine] : null, hero: mf ? mf.hero : null, hand: mf ? mf.hand.slice() : [], myThumb: mine && g.votes && g.votes[mine] != null ? g.votes[mine] : null,
        seen: !!(mine && g.seen.indexOf(mine) >= 0), myTurn, swordsLeft: mf && myTurn ? swordsMax(s, mine) - mf.swords : 0, reach: mf ? reachOf(s, mine) : 0,
        // the table
        stage: st || null, turn: g.turn || null, emp: g.emp || null, round: g.round || 0, turnNo: g.turnNo || 0,
        deck: (g.deck || []).length, discardTop: g.discard && g.discard.length ? g.discard[g.discard.length - 1] : null,
        counts: s.td ? roleCounts(s) : null, handMax: HAND_MAX,
        fallen: (st === 'thumbs' || st === 'verdict') ? g.fallen : null, canSpare: st === 'thumbs',
        voters: st === 'thumbs' ? voters(s, g.fallen).length : 0, votesIn: st === 'thumbs' ? Object.keys(g.votes).length : 0,
        verdict: st === 'verdict' && g.verdict ? { who: g.verdict.who, ups: g.verdict.ups.length, downs: g.verdict.downs.length, spared: g.verdict.spared, voted: g.verdict.voted, role: g.verdict.role, fav: !!g.verdict.fav, bonus: g.verdict.bonus || 0 } : null,
        last: g.last ? JSON.parse(JSON.stringify(g.last)) : null, lastAgo: g.last ? now - g.last.at : null,
        beat: !!g.beat, beatAgo: g.beat ? now - g.beat.at : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.beat ? DONE_MS : total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        side: g.side || null, winners: g.winners || [], why: g.why || null, coupBy: (over && g.coup) || null,
        roles: over ? Object.assign({}, g.roles) : null, order: (g.order || []).slice(), kills: over ? JSON.parse(JSON.stringify(g.kills)) : [],
        stats: over ? JSON.parse(JSON.stringify(g.stats)) : {}, turns: g.turns || 0,
        verdicts: (g.verdicts || []).filter(x => st !== 'verdict' || x !== (g.verdicts || [])[g.verdicts.length - 1] || over).map(x => JSON.parse(JSON.stringify(x))),
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }
    // the role split at this table (public: everyone knows how many of each are in the arena), and how many are still in
    function roleCounts(s) {
      const g = G(s), out = { emp: 0, guard: 0, rebel: 0, usurper: 0 }, left = { guard: 0, rebel: 0, usurper: 0 };
      names(s).forEach(n => { out[g.roles[n]]++; });
      // "left" counts only what is public: the role total minus the fallen of that role
      Object.keys(left).forEach(r => { left[r] = out[r] - g.order.filter(n => g.roles[n] === r).length; });
      return { all: out, left };
    }

    return { TUNE, DEFAULTS, OPTS_OK, MIN, MAX, HAND_MAX, DRAW, START_HAND, REACH, ROLES, LIFE, EMP_BONUS, DECK, HEROES, DEAL_SEC, VOTE_SEC, DONE_MS, VERDICT_MS, MAX_ROUNDS, BOT,
      dist, inReach, reachOf, botTarget, botThumb,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.ThumbsDown = make(root.Engine);
})(this);
