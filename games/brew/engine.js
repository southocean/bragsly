/* Boom Brew — game engine (host-authoritative, pure state machine).
   Runs on the room server and in the browser (window.Engine) and in Node (tests). */
(function (root) {
  'use strict';

  // Demo and test seats: European names with an international mix.
  const NAMES = ['Emma', 'Lukas', 'Sofia', 'Mateo', 'Amara', 'Finn', 'Chloé', 'Oskar', 'Lena', 'Yusuf', 'Ana', 'Niko'];
  const CATS = ['toad', 'mandrake', 'batwing', 'garlic', 'cheese']; // the five ingredients (pair / three / five cards)
  const WILD = 'pepper';                        // Dragon Pepper: the wild ingredient (Big Cauldron Pack)
  const EXP = ['mega', 'reverse', 'bottom', 'pepper', 'alter', 'targeted'];        // Big Cauldron Pack
  const CHARMS = ['charm', 'superskip', 'future5', 'alter5', 'swap', 'garbage', 'catomic', 'mark', 'blind']; // Charms & Curses
  const PACKS = { mega: EXP, charms: CHARMS };
  // cards that do something when played alone
  const ACTIONS = ['attack', 'skip', 'favor', 'shuffle', 'future', 'reverse', 'bottom', 'alter', 'targeted',
    'superskip', 'future5', 'alter5', 'swap', 'garbage', 'catomic', 'mark', 'blind'];
  const TARGETED = ['favor', 'pair', 'triple', 'targeted', 'mark', 'blind'];
  const ALL = ['bomb', 'defuse', 'nope', 'attack', 'skip', 'favor', 'shuffle', 'future'].concat(CATS, EXP, CHARMS);
  // Every name a player sees. Keys are the engine's card ids (internal, never shown).
  const LABEL = {
    bomb: 'Boom Potion', bombs: 'Boom Potions', defuse: 'Cork', nope: 'Not Today', attack: 'Double Trouble', skip: 'Sneak Out',
    favor: 'Borrow a Pinch', shuffle: 'Stir the Pot', future: 'Crystal Ball',
    toad: 'Toad', mandrake: 'Mandrake', batwing: 'Bat Wing', garlic: 'Garlic', cheese: 'Stinky Cheese',
    mega: 'Big Cauldron', reverse: 'Backwards Spell', bottom: 'Scrape the Bottom', pepper: 'Dragon Pepper', alter: 'Meddle', targeted: 'Point the Wand',
    charm: 'Lucky Charm', superskip: 'Vanish', future5: 'Oracle', alter5: 'Rewrite Fate', swap: 'Topsy-Turvy',
    garbage: 'Spring Cleaning', catomic: 'Boil Over', mark: 'Snitch', blind: 'Blindfold',
    ghostBomb: 'Frog Trap', ghostGift: 'Frog’s Gift', frog: 'Frog', frogs: 'Frogs',
    game: 'Boom Brew', packMega: 'Big Cauldron Pack', packCharms: 'Charms & Curses', nopeStamp: 'NOT TODAY!'
  };
  const lab = k => LABEL[k];
  const plural = k => k === 'garlic' ? LABEL[k] : LABEL[k] + 's'; // "a pair of Mandrakes"
  // D13: every message travels as a string-table key and its values: M = Boom Brew's own (games/brew/strings.js),
  // X = the shell's errors (strings.js). Card ids go in as c / cs (the plural) and positions as nth; the brew table's
  // I18N.vars hook turns them into names when the screen draws them.
  const M = (k, p) => ({ k: 'brew.' + k, p: p || {} }), X = (k, p) => ({ k: 'err.' + k, p: p || {} });
  const GHOST_POWERS = ['peek', 'bomb', 'shuffle', 'gift']; // frog powers, each once per game; the first three are secret
  const NOPE_MS = 4000;     // window for anyone to play Not Today
  const PROMPT_MS = 30000;
  const ARRANGE_MS = 20000; // victim arranges their hand for a steal
  const PICK_MS = 15000;    // thief picks — its own clock, never what the victim left over
  const PROMPT_TOTAL = { arrange: ARRANGE_MS, pick: PICK_MS };
  const NO_DIG = ['bomb', 'mega']; // never fished out of the discard pile
  const digPool = (s, exclude) => s.discard.filter(c => NO_DIG.indexOf(c.t) < 0 && (exclude || []).indexOf(c.id) < 0);
  // Cards that take effect straight away. The Not Today window still runs, and a Not Today rewinds the table to
  // just before the card. Everything that reveals a card or moves cards between players waits instead.
  const INSTANT = ['skip', 'attack', 'targeted', 'reverse', 'shuffle', 'superskip', 'swap', 'catomic', 'blind'];
  const TABLE = ['players', 'deck', 'discard', 'turn', 'turnsLeft', 'again', 'dir'];
  const snap = s => JSON.parse(JSON.stringify(TABLE.reduce((o, k) => (o[k] = s[k], o), {})));
  const restore = (s, t) => { const c = JSON.parse(JSON.stringify(t)); TABLE.forEach(k => { s[k] = c[k]; }); };  // favor / defuse / alter auto-resolve if a player stalls

  const rnd = n => Math.floor(Math.random() * n);
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

  function newRoom() {
    return {
      phase: 'lobby', claims: {}, players: [], deck: [], discard: [], turn: 0, turnsLeft: 1, dir: 1, expansion: false, packs: {}, seats: [],
      pending: null, prompt: null, log: [], events: [], seq: 0, winner: null, nid: 1, game: 0, turnNo: 0, stats: {}
    };
  }
  const packOn = (s, k) => k === 'mega' ? !!s.expansion : !!(s.packs && s.packs[k]);
  function stat(s, name, k, n) { const st = s.stats[name] || (s.stats[name] = {}); st[k] = (st[k] || 0) + (n == null ? 1 : n); }
  // A card that changes hands stops being "marked" (Snitch).
  const moved = c => { delete c.mk; return c; };
  // Any display name: 1–14 characters, matched without caring about upper/lower case.
  function cleanName(n) { return String(n == null ? '' : n).replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); }
  function findName(s, n) { const k = cleanName(n).toLowerCase(); return Object.keys(s.claims).find(x => x.toLowerCase() === k) || null; }

  function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
  function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
  function notify(s, p, n) { n.seq = ++s.seq; p.notices.push(n); if (p.notices.length > 6) p.notices.shift(); }
  const byName = (s, n) => s.players.find(p => p.name === n);
  const cur = s => s.players[s.turn];
  const alive = s => s.players.filter(p => p.alive);

  function nameOf(s, clientId) {
    for (const n in s.claims) if (s.claims[n] === clientId) return n;
    return null;
  }

  /* ---------- lobby ---------- */
  let capOf = g => (!g || g === 'brew' ? 8 : 12); // standalone (Node sims): roomy; the router hands in the real caps
  const setCaps = fn => { capOf = fn; };
  function claim(s, clientId, name, force) {
    name = findName(s, name) || (s.phase === 'play' && s.players.find(p => p.name.toLowerCase() === cleanName(name).toLowerCase()) || {}).name || cleanName(name);
    if (!name) return X('typeName');
    const cap = capOf(s.gameId); // seats per game: each game's meta.cap, handed in by the router (games/index.js)
    if (s.phase === 'lobby' && !s.claims[name] && Object.keys(s.claims).length >= cap) return X('full', { n: cap });
    const owner = s.claims[name];
    if (owner && owner !== clientId && !force) return X('taken', { name });
    const mine = nameOf(s, clientId);
    if (s.phase !== 'lobby') {
      if (!byName(s, name)) return X('running');
      if (mine && mine !== name) return X('playingAs', { name: mine });
    } else if (mine && mine !== name) {
      delete s.claims[mine];
    }
    s.claims[name] = clientId;
    if (!s.host || !s.claims[s.host]) s.host = name; // the first one in runs the room
    return null;
  }

  function release(s, clientId) {
    if (s.phase !== 'lobby') return X('inProgress');
    const n = nameOf(s, clientId);
    if (n) delete s.claims[n];
    if (s.host === n) s.host = seatOrder(s)[0] || null;
    return null;
  }

  /* Seating: the order turns go round the table. Everyone claimed is in it; newcomers sit at the end. */
  function seatOrder(s) {
    const claimed = Object.keys(s.claims);
    const seats = (s.seats || []).filter(n => s.claims[n]);
    claimed.forEach(n => { if (seats.indexOf(n) < 0) seats.push(n); });
    return seats;
  }
  function seat(s, name, d) {
    if (s.phase === 'play') return X('seatsBetween');
    const seats = seatOrder(s), i = seats.indexOf(name), j = i + (d < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= seats.length) return null;
    seats[i] = seats[j]; seats[j] = name;
    s.seats = seats;
    return null;
  }
  function shuffleSeats(s) {
    if (s.phase === 'play') return X('seatsBetween');
    s.seats = shuffle(seatOrder(s));
    return null;
  }

  function setExpansion(s, on) {
    if (s.phase === 'play') return X('changeBetween');
    s.expansion = !!on;
    return null;
  }
  function setPack(s, k, on) {
    if (s.phase === 'play') return X('changeBetween');
    if (k === 'mega') return setExpansion(s, on);
    if (!PACKS[k]) return X('unknownPack');
    s.packs = Object.assign({}, s.packs, { [k]: !!on });
    return null;
  }

  function start(s) {
    if (s.phase === 'play') return X('alreadyRunning');
    const names = seatOrder(s); // turns follow the seating order set in the lobby
    const n = names.length;
    if (n < 2) return M('err.need2');
    const big = n >= 5, exp = packOn(s, 'mega'), charms = packOn(s, 'charms');
    const deck = [];
    const add = (t, c) => { for (let i = 0; i < c; i++) deck.push({ id: s.nid++, t }); };
    add('attack', big ? 6 : 4); add('skip', big ? 6 : 4); add('favor', big ? 5 : 4);
    add('shuffle', big ? 5 : 4); add('future', big ? 7 : 5); add('nope', big ? 7 : 5);
    CATS.forEach(c => add(c, big ? 5 : 4));
    if (exp) {
      add('reverse', big ? 5 : 4); add('bottom', big ? 5 : 4); add('pepper', big ? 5 : 4);
      add('alter', big ? 5 : 4); add('targeted', big ? 4 : 3);
    }
    if (charms) { // like the real "streaking" pack: one of each big card, a few of the small ones
      add('superskip', 1); add('future5', 1); add('alter5', 1); add('garbage', 1); add('catomic', 1);
      add('swap', 3); add('mark', 3); add('blind', 2);
    }
    shuffle(deck);
    const handSize = n >= 7 ? 5 : big ? 6 : 7;
    s.players = names.map(name => {
      const hand = deck.splice(0, handSize);
      hand.push({ id: s.nid++, t: 'defuse' });
      return { name, alive: true, hand, notices: [] };
    });
    // Always (players − 1) deadly cards; with the Big Cauldron Pack one of them is the Big Cauldron.
    // Charms & Curses adds the Lucky Charm (which can hold a Boom Potion) and one extra Boom Potion to make up for it.
    const bombs = (exp ? Math.max(1, n - 2) : n - 1) + (charms ? 1 : 0);
    add('bomb', bombs); // 2 players + Big Cauldron Pack: 1 Boom Potion + the Big Cauldron
    if (exp) add('mega', 1);
    if (charms) add('charm', 1);
    add('defuse', n <= 4 ? 2 : 1);
    shuffle(deck);
    s.deck = deck; s.discard = []; s.turn = rnd(n); s.turnsLeft = 1; s.again = false; s.dir = 1; s.turnNo = 1;
    s.pending = null; s.prompt = null; s.winner = null; s.phase = 'play'; s.log = []; s.game++; s.stats = {}; s.awards = null;
    s.firstGhost = null; s.moments = []; s.highlight = null;
    log(s, M(exp ? 'log.newGameMega' : 'log.newGame', { p: n, n: bombs }));
    log(s, M('log.first', { name: cur(s).name }));
    ev(s, { type: 'start' });
    ev(s, { type: 'turn', who: cur(s).name, turns: 1 });
    return null;
  }

  function again(s) {
    if (s.phase === 'play') return X('stillRunning');
    s.phase = 'lobby'; s.players = []; s.deck = []; s.discard = []; s.pending = null; s.prompt = null; s.winner = null; s.awards = null;
    ev(s, { type: 'lobby' });
    return null;
  }

  /* ---------- turn flow ---------- */
  function nextAlive(s, from) {
    const n = s.players.length, d = s.dir || 1;
    let i = from;
    for (let k = 0; k < n; k++) { i = ((i + d) % n + n) % n; if (s.players[i].alive) return i; }
    return from;
  }

  function setTurn(s, i, turns) {
    const was = cur(s);
    if (was && was.blind && was !== s.players[i]) { was.blind = false; log(s, M('log.seeAgain', { name: was.name })); } // a Blindfold lasts one turn
    s.turn = i; s.turnsLeft = turns; s.again = false; s.turnNo = (s.turnNo || 0) + 1;
    ev(s, { type: 'turn', who: cur(s).name, turns });
  }
  function advance(s, turns) { setTurn(s, nextAlive(s, s.turn), turns); }

  function endTurn(s) {
    s.turnsLeft--;
    if (s.turnsLeft <= 0) advance(s, 1);
    else {
      s.again = true; // still owes turns from a Double Trouble / Point the Wand
      log(s, M('log.owes', { name: cur(s).name, n: s.turnsLeft }));
      ev(s, { type: 'turn', who: cur(s).name, turns: s.turnsLeft, again: true });
    }
  }

  function checkWin(s) {
    const a = alive(s);
    if (a.length === 1) {
      s.winner = a[0].name; s.phase = 'over'; s.pending = null; s.prompt = null;
      a[0].lastHand = a[0].hand.map(c => c.t);
      const ms = (s.moments || []).slice().sort((x, y) => y.score - x.score || y.turnNo - x.turnNo);
      s.highlight = ms[0] || { score: 0, kind: 'win', who: a[0].name, text: M('mo.outlast', { name: a[0].name }), cards: ['defuse'], turnNo: s.turnNo, deck: s.deck.length, shot: shot(a[0]),
        table: s.players.map(p => ({ name: p.name, alive: p.alive, count: p.hand.length })) };
      log(s, M('log.win', { name: s.winner }));
      ev(s, { type: 'win', who: s.winner });
      return true;
    }
    return false;
  }

  function eliminate(s, p) {
    const wasTurn = cur(s) === p;
    p.alive = false;
    p.place = alive(s).length + 1; // 2nd, 3rd… (the winner is 1st)
    p.outTurn = s.turnNo; // the end screen tells the story: who turned into a frog when
    p.lastHand = p.hand.map(c => c.t); // shown face-up when the game ends
    p.blind = false;
    const first = !s.firstGhost; // the Frog Trap (a Boom Potion to the top) is strong: only the first frog gets it
    if (first) s.firstGhost = p.name;
    p.ghost = { peek: 1, bomb: first ? 1 : 0, noBomb: !first, shuffle: 1, gift: 1, used: 0 }; // 🐸 frog powers for the rest of the game
    s.discard.unshift.apply(s.discard, p.hand.map(moved)); // bottom of the pile, so the top stays meaningful
    p.hand = [];
    if (!checkWin(s) && wasTurn) advance(s, 1);
  }

  function explode(s, p, bomb) {
    s.discard.push(bomb);
    if (bomb.t === 'mega') log(s, M('log.bigBoom', { name: p.name }));
    else log(s, M('log.boom', { name: p.name }));
    ev(s, { type: 'explode', by: p.name, mega: bomb.t === 'mega' });
    const left = s.deck.length, last = alive(s).length === 2;
    moment(s, (bomb.t === 'mega' ? 75 : 50) + (left <= 3 ? 25 : left <= 8 ? 10 : 0) + (last ? 30 : 0), 'boom', p.name,
      M('mo.boom' + (bomb.t === 'mega' ? 'Big' : '') + (last ? 'Duel' : '') + (left <= 8 ? 'Left' : ''), { name: p.name, n: left }), [bomb.t], null, null, shot(p, [bomb.t], [bomb.t]));
    eliminate(s, p);
  }

  /* ---------- player actions ---------- */
  function act(s, name, msg, now) {
    if (s.phase !== 'play') return X('notRunning');
    const p = byName(s, name);
    if (!p) return X('notInGame');
    if (msg.type === 'ghost') return ghost(s, p, msg, now);
    if (!p.alive) return M('err.frog');
    switch (msg.type) {
      case 'junk': return junk(s, p, msg, now);
      case 'play': return play(s, p, msg, now);
      case 'nope': return nope(s, p, msg, now);
      case 'draw': return draw(s, p, now);
      case 'give': return give(s, p, msg, now);
      case 'defuse': return hide(s, p, msg);
      case 'alter': return alter(s, p, msg);
      case 'present': return present(s, p, msg, now);
      case 'lift': return lift(s, p, msg);
      case 'take': return take(s, p, msg, now);
      case 'dig': return dig(s, p, msg);
      default: return X('unknownAction');
    }
  }

  function busy(s) {
    if (s.pending) return M(s.pending.instant ? 'err.waitNope' : 'err.waitResolve');
    const pr = s.prompt;
    if (pr) {
      if (pr.kind === 'favor') return M('err.waitFavor', { name: pr.from });
      if (pr.kind === 'arrange') return M('err.waitArrange', { name: pr.from });
      if (pr.kind === 'pick') return M('err.waitPick', { name: pr.to });
      if (pr.kind === 'alter') return M('err.waitAlter', { name: pr.player });
      if (pr.kind === 'garbage') return M('err.waitGarbage');
      if (pr.kind === 'dig') return M('err.waitDig', { name: pr.player });
      return M('err.waitPut', { name: pr.player, c: pr.kind === 'mega' ? 'mega' : 'bomb' });
    }
    return null;
  }

  /* Validate a 2–3 card combo. Dragon Pepper is wild: it matches any ingredient. Returns {t} or an error { k, p }. */
  function comboType(cards) {
    const plain = cards.filter(c => c.t !== WILD);
    const wilds = cards.length - plain.length;
    if (!plain.length) return { t: WILD };
    const t = plain[0].t;
    if (plain.some(c => c.t !== t)) return M('err.comboMatch');
    if (t === 'nope' || t === 'defuse' || t === 'bomb' || t === 'mega' || t === 'charm') return M('err.comboNo');
    if (wilds && CATS.indexOf(t) < 0) return M('err.comboPepper');
    return { t };
  }

  function play(s, p, msg, now) {
    const b = busy(s); if (b) return b;
    if (cur(s) !== p) return X('notYourTurn');
    // A blindfolded player only knows positions (-1 = 1st card…), never the real card ids.
    const ids = Array.from(new Set((msg.ids || []).map(id => p.blind && id < 0 && p.hand[-id - 1] ? p.hand[-id - 1].id : id)));
    const cards = ids.map(id => p.hand.find(c => c.id === id));
    if (!cards.length || cards.some(c => !c)) return M('err.pickCards');
    if (p.blind && cards.length > 1) return M('err.blindOne');
    let kind, t;
    if (cards.length === 1) {
      t = cards[0].t;
      if (ACTIONS.indexOf(t) < 0) {
        if (p.blind) { // Blindfold: you find out what it was, and your hand gets mixed again
          shuffle(p.hand);
          return M('err.blindWas', { c: t });
        }
        if (t === 'nope') return M('err.nopeAlone');
        if (t === 'defuse') return M('err.defuseAlone');
        if (t === 'bomb') return M('err.bombHeld');
        if (t === 'charm') return M('err.charmAlone');
        return M('err.foodAlone', { c: t });
      }
      kind = t;
    } else if (cards.length <= 3) {
      const ct = comboType(cards);
      if (ct.k) return ct;
      t = ct.t;
      kind = cards.length === 2 ? 'pair' : 'triple';
    } else if (cards.length === 5) {
      // 5 different cards (any 5 with different names) -> take any card from the discard pile
      if (new Set(cards.map(c => c.t)).size !== 5) return M('err.fiveDiff');
      if (cards.some(c => NO_DIG.indexOf(c.t) >= 0)) return M('err.fiveBomb');
      if (!digPool(s).length) return M('err.fiveEmpty');
      kind = 'five'; t = 'five';
    } else return M('err.count');

    let target = null, named = null;
    if (TARGETED.indexOf(kind) >= 0) {
      const needCards = kind !== 'targeted' && kind !== 'blind';
      let tp = byName(s, msg.target);
      if (p.blind && (!tp || !tp.alive || tp === p)) { // blindfolded: the card picks someone for you
        const pool = s.players.filter(o => o.alive && o !== p && (!needCards || o.hand.length));
        tp = pool.length ? pool[rnd(pool.length)] : null;
      }
      if (!tp || !tp.alive || tp === p) return M('err.pickPlayer');
      if (needCards && !tp.hand.length) return M('err.noCards', { name: tp.name });
      target = tp.name;
    }
    if (kind === 'triple') {
      if (ALL.indexOf(msg.named) < 0 || msg.named === 'bomb' || msg.named === 'mega') return M('err.name');
      named = msg.named;
    }
    p.hand = p.hand.filter(c => ids.indexOf(c.id) < 0);
    cards.forEach(moved);
    s.discard.push.apply(s.discard, cards);
    stat(s, p.name, 'played', cards.length);
    s.pending = { by: p.name, kind, card: t, count: cards.length, target, named, nopes: 0, nopers: [], ids, deadline: now + NOPE_MS };
    // the play-by-play line: the named card of a three stays private
    const ON = { five: 'log.playFive', pair: 'log.playPair', triple: 'log.playThree', favor: 'log.playFavor', targeted: 'log.playTargeted', mark: 'log.playMark', blind: 'log.playBlind' };
    log(s, M(ON[kind] || 'log.play', { name: p.name, to: target, c: t, cs: t === WILD ? 'pepper' : t }));
    ev(s, { type: 'play', by: p.name, card: t, count: cards.length, kind, target, cards: cards.map(c => c.t) });
    if (INSTANT.indexOf(kind) >= 0) {
      const pd = s.pending;
      pd.instant = true;
      pd.before = snap(s);          // the table with the card played but not yet working
      s.pending = null;
      effect(s, pd, now);           // it works straight away…
      s.pending = pd;
      pd.after = snap(s);           // …and a Not Today can flip between these two
    }
    return null;
  }

  function nope(s, p, msg, now) {
    if (!s.pending) return M('err.blockNothing');
    const err = nopeBlocked(s.pending, p.name); if (err) return err;
    const c = p.hand.find(x => x.id === msg.id && x.t === 'nope') || p.hand.find(x => x.t === 'nope');
    if (!c) return M('err.blockNoCard');
    p.hand = p.hand.filter(x => x !== c);
    s.discard.push(c);
    s.pending.nopes++;
    s.pending.nopers.push(p.name);
    s.pending.deadline = now + NOPE_MS;
    stat(s, p.name, 'nopes');
    if (s.pending.nopes >= 2) moment(s, 18 * s.pending.nopes, 'nope', p.name, M('mo.lastWord', { name: p.name, n: s.pending.nopes }), Array.from({ length: Math.min(s.pending.nopes, 4) }, () => 'nope'), s.pending.by, null, shot(p, ['nope'], ['nope']));
    log(s, M(s.pending.nopes > 1 ? 'log.nopeAgain' : 'log.nope', { name: p.name }));
    ev(s, { type: 'nope', by: p.name, nopes: s.pending.nopes });
    const pd = s.pending;
    if (pd.instant) {
      // the Not Today card is spent in both versions of the table, then flip to the right one
      [pd.before, pd.after].forEach(t => {
        const q = t.players.find(x => x.name === p.name);
        q.hand = q.hand.filter(x => x.id !== c.id);
        t.discard.push(c);
      });
      const blocked = pd.nopes % 2 === 1;
      restore(s, blocked ? pd.before : pd.after);
      if (blocked) {
        log(s, M('log.undone', { by: pd.by, c: pd.card, name: cur(s).name }));
        ev(s, { type: 'blocked', by: pd.by, card: pd.card });
      } else {
        log(s, M('log.reblock', { c: pd.card }));
      }
      ev(s, { type: 'turn', who: cur(s).name, turns: s.turnsLeft, again: !!s.again });
    }
    return null;
  }

  /* You can't block your own card, and you can't block your own Not Today (it's already working for you). */
  function nopeBlocked(pd, name) {
    const last = pd.nopers.length ? pd.nopers[pd.nopers.length - 1] : pd.by;
    if (last === name) return M(pd.nopes ? 'err.blockMine' : 'err.blockOwn');
    return null;
  }

  function draw(s, p, now) {
    const b = busy(s); if (b) return b;
    if (cur(s) !== p) return X('notYourTurn');
    if (!s.deck.length) {
      // Only possible when Boom Potions are being held with a charm: the charm gives out and the potion goes off.
      const h = alive(s).find(holdsBomb);
      if (!h) return M('err.deckEmpty');
      const b = h.hand.find(x => x.t === 'bomb');
      h.hand = h.hand.filter(x => x !== b);
      log(s, M('log.charmOut', { name: h.name }));
      defuseOrExplode(s, h, b, now, true);
      return null;
    }
    drawCard(s, p, s.deck.shift(), now, false);
    return null;
  }

  /* Shared by a normal draw (top) and Scrape the Bottom. */
  function drawCard(s, p, c, now, fromBottom) {
    const B = fromBottom ? 'Bottom' : ''; // the log says "from the bottom" after a Scrape the Bottom
    if (c.t === 'mega') {
      if (c.up) { ev(s, { type: 'bomb', by: p.name, saved: false, mega: true }); explode(s, p, c); return; }
      s.prompt = { kind: 'mega', player: p.name, bomb: c, deadline: now + PROMPT_MS };
      log(s, M('log.megaDrawn' + B, { name: p.name }));
      ev(s, { type: 'mega', by: p.name });
      return;
    }
    if (c.t === 'bomb' && canHold(p)) {
      // Lucky Charm: the Boom Potion goes quietly into your hand. Nobody else is told.
      p.hand.push(c);
      stat(s, p.name, 'held');
      moment(s, 40, 'held', p.name, M('mo.pocket', { name: p.name }), ['bomb', 'charm'], null, null, shot(p, ['bomb']));
      log(s, M('log.draws' + B, { name: p.name }));
      ev(s, { type: 'draw', by: p.name });
      notify(s, p, { kind: 'got', text: M('nt.charmHeld'), cards: ['bomb'] });
      endTurn(s);
      return;
    }
    if (c.t === 'bomb') {
      log(s, M('log.drewBomb' + B, { name: p.name }));
      defuseOrExplode(s, p, c, now, false);
      return;
    }
    p.hand.push(c);
    log(s, M('log.draws' + B, { name: p.name }));
    ev(s, { type: 'draw', by: p.name });
    notify(s, p, { kind: 'draw', text: M(p.blind ? 'nt.drewBlind' : 'nt.drew'), cards: [p.blind ? 'hidden' : c.t] });
    endTurn(s);
  }

  const realId = (p, id) => (p.blind && id < 0 && p.hand[-id - 1] ? p.hand[-id - 1].id : id);
  const holdsBomb = p => p.hand.some(x => x.t === 'bomb');
  const canHold = p => p.hand.some(x => x.t === 'charm') && !holdsBomb(p);

  /* A live Boom Potion lands on p. A Cork saves them (then they hide it); otherwise they turn into a frog.
     midTurn: it happened outside their own draw, so hiding it doesn't end anyone's turn. */
  function defuseOrExplode(s, p, c, now, midTurn) {
    const d = p.hand.find(x => x.t === 'defuse');
    if (d) {
      p.hand = p.hand.filter(x => x !== d);
      s.discard.push(moved(d));
      s.prompt = { kind: 'defuse', player: p.name, bomb: c, keep: !!midTurn, deadline: now + PROMPT_MS };
      stat(s, p.name, 'defused');
      const noneLeft = !p.hand.some(x => x.t === 'defuse');
      moment(s, 28 + (s.deck.length <= 5 ? 20 : 0) + (noneLeft ? 8 : 0) + (midTurn ? 15 : 0), 'save', p.name,
        M('mo.cork' + (midTurn ? 'Mid' : '') + (noneLeft ? 'Last' : ''), { name: p.name }), ['bomb', 'defuse'], null, null, shot(p, ['bomb', 'defuse'], ['bomb', 'defuse']));
      log(s, M('log.cork', { name: p.name }));
      ev(s, { type: 'bomb', by: p.name, saved: true });
    } else {
      ev(s, { type: 'bomb', by: p.name, saved: false });
      explode(s, p, c);
    }
  }

  /* Every card that moves between players goes through here, so the charm rules hold everywhere. */
  function handOver(s, from, to, c, now) {
    from.hand = from.hand.filter(x => x !== c);
    moved(c);
    if (c.t === 'charm' && holdsBomb(from)) { // the charm left: the Boom Potion it was holding goes off
      const b = from.hand.find(x => x.t === 'bomb');
      from.hand = from.hand.filter(x => x !== b);
      log(s, M('log.charmLost', { name: from.name }));
      to.hand.push(c);
      defuseOrExplode(s, from, b, now, true);
      return;
    }
    if (c.t === 'bomb' && !canHold(to)) {
      log(s, M('log.liveBomb', { to: to.name, from: from.name }));
      defuseOrExplode(s, to, c, now, true);
      return;
    }
    to.hand.push(c);
  }

  /* Put a corked Boom Potion (secretly) or the Big Cauldron (face-up) back into the deck. */
  function hide(s, p, msg) {
    const pr = s.prompt;
    if (!pr || (pr.kind !== 'defuse' && pr.kind !== 'mega') || pr.player !== p.name) return M('err.nothingPut');
    let pos;
    if (msg.pos === 'random') pos = rnd(s.deck.length + 1);
    else {
      pos = parseInt(msg.pos, 10);
      if (isNaN(pos)) pos = 0;
      if (pos < 0 || pos > s.deck.length) pos = s.deck.length; // -1 = bottom
    }
    s.deck.splice(pos, 0, pr.bomb);
    s.prompt = null;
    if (pr.kind === 'mega') {
      pr.bomb.up = true;
      log(s, M(pos === s.deck.length - 1 ? 'log.megaBackBottom' : 'log.megaBack', { name: p.name, nth: pos + 1 }));
      ev(s, { type: 'megaPlaced', by: p.name, pos });
    } else {
      log(s, M('log.hid', { name: p.name }));
      ev(s, { type: 'hide', by: p.name });
    }
    if (!pr.keep) endTurn(s);
    return null;
  }

  function alter(s, p, msg) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'alter' || pr.player !== p.name) return M('err.nothingAlter');
    const n = Math.min(pr.n || 3, s.deck.length);
    const top = s.deck.slice(0, n);
    const order = (msg.order || []).map(id => top.find(c => c.id === id));
    if (order.length !== n || order.some(c => !c) || new Set(order).size !== n) return M('err.orderAll', { n });
    s.deck.splice(0, n, ...order);
    s.prompt = null;
    log(s, M('log.rewrote', { name: p.name, n }));
    ev(s, { type: 'altered', by: p.name });
    return null;
  }

  /* Steal step 1: the victim puts their hand in the order they want, face-down. */
  function present(s, p, msg, now) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'arrange' || pr.from !== p.name) return M('err.noPicker');
    const ids = (msg.order || []).map(id => realId(p, id));
    const order = ids.map(id => p.hand.find(c => c.id === id));
    if (order.length !== p.hand.length || order.some(c => !c) || new Set(order).size !== order.length) return M('err.orderHand');
    p.hand = order;
    s.prompt = { kind: 'pick', from: p.name, to: pr.to, lifted: null, deadline: (now || Date.now()) + PICK_MS };
    log(s, M('log.holdsOut', { name: p.name, n: order.length, to: pr.to }));
    ev(s, { type: 'present', from: p.name, to: pr.to, n: order.length });
    return null;
  }
  /* Steal step 2: the thief pulls a card up (everyone sees which)… */
  function lift(s, p, msg) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'pick' || pr.to !== p.name) return M('err.notPicking');
    const n = byName(s, pr.from).hand.length, i = msg.i | 0;
    if (i < 0 || i >= n) return M('err.pickOne');
    pr.lifted = i;
    return null;
  }
  /* …step 3: and takes it. Only the card already pulled up can be taken. */
  function take(s, p, msg, now) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'pick' || pr.to !== p.name) return M('err.notPicking');
    const i = msg.i | 0;
    const from = byName(s, pr.from);
    if (pr.lifted !== i && from.hand.length > 1 && !msg.force) return M('err.liftFirst'); // one card: just take it
    const c = from.hand[i];
    if (!c) return M('err.gone');
    s.prompt = null;
    log(s, M('log.takes', { name: p.name, nth: i + 1, from: from.name }));
    ev(s, { type: 'steal', by: p.name, from: from.name, hit: true, i });
    notify(s, p, { kind: 'got', text: M('nt.tookFrom', { name: from.name }), cards: [c.t] });
    notify(s, from, { kind: 'lost', text: M('nt.tookYour', { name: p.name }), cards: [c.t] });
    stat(s, p.name, 'stole');
    if (c.t === 'defuse' || c.t === 'charm') moment(s, 55, 'steal', p.name, M('mo.steal', { name: p.name, c: c.t, from: from.name }), [], from.name, [c.t], shot(from, [c.t]));
    handOver(s, from, p, c, now);
    return null;
  }

  /* 5 different cards: take one card (by name) from the discard pile. Everyone sees what it was. */
  function dig(s, p, msg) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'dig' || pr.player !== p.name) return M('err.nothingTake');
    const pool = digPool(s, pr.exclude);
    const c = pool.slice().reverse().find(x => x.t === msg.t);
    if (!c) return M('err.notInDiscard');
    s.discard = s.discard.filter(x => x !== c);
    p.hand.push(moved(c));
    s.prompt = null;
    log(s, M('log.dug', { name: p.name, c: c.t }));
    ev(s, { type: 'dig', by: p.name, card: c.t });
    notify(s, p, { kind: 'got', text: M('nt.fromDiscard'), cards: [c.t] });
    if (c.t === 'defuse') moment(s, 50, 'dig', p.name, M('mo.dig', { name: p.name }), ['defuse'], null, null, shot(p, ['defuse']));
    return null;
  }

  /* Highlights: notable moments get a score and a frozen picture of the table; the best one is shown when the game ends. */
  // play: cards `who` played (towards `other` if there is one); got: cards that went from `other` to `who`.
  // The highlight is shown as a screenshot of the phone that tells it best: whose hand, plus the card(s) lifted in it.
  function shot(p, lift, add, banner) {
    return { pov: p.name, hand: p.hand.map(c => c.t).concat(add || []), lift: lift || [], banner: banner || null };
  }
  function moment(s, score, kind, who, text, play, other, got, sh) {
    if (!s.moments) s.moments = [];
    s.moments.push({ score, kind, who, other: other || null, text, play: play || [], got: got || [], cards: (play || []).concat(got || []), turnNo: s.turnNo, deck: s.deck.length, shot: sh || null,
      table: s.players.map(p => ({ name: p.name, alive: p.alive, count: p.hand.length })) });
    if (s.moments.length > 40) { s.moments.sort((a, b) => b.score - a.score); s.moments.length = 30; }
  }

  function give(s, p, msg, now) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'favor' || pr.from !== p.name) return M('err.noAsk');
    const c = p.hand.find(x => x.id === realId(p, msg.id));
    if (!c) return M('err.pickCard');
    transferFavor(s, p, c, now);
    return null;
  }

  function transferFavor(s, from, c, now) {
    const to = byName(s, s.prompt.to);
    s.prompt = null;
    log(s, M('log.gives', { from: from.name, to: to.name }));
    ev(s, { type: 'give', from: from.name, to: to.name });
    notify(s, to, { kind: 'got', text: M('nt.gaveYou', { name: from.name }), cards: [c.t] });
    notify(s, from, { kind: 'lost', text: M('nt.youGave', { name: to.name }), cards: [c.t] });
    handOver(s, from, to, c, now);
  }

  function resolve(s, now) {
    const pd = s.pending;
    s.pending = null;
    if (pd.instant) return; // already in effect (or already undone by a Not Today)
    if (pd.nopes % 2 === 1) {
      log(s, M(pd.count > 1 ? 'log.blockedCombo' : 'log.blocked', { by: pd.by, c: pd.card }));
      ev(s, { type: 'blocked', by: pd.by, card: pd.card });
      return;
    }
    if (pd.nopes > 0) log(s, M('log.reblockGo'));
    effect(s, pd, now);
  }

  function effect(s, pd, now) {
    const p = byName(s, pd.by);
    const tp = pd.target ? byName(s, pd.target) : null;
    switch (pd.kind) {
      case 'attack': {
        const owed = (s.turnsLeft > 1 ? s.turnsLeft : 0) + 2;
        advance(s, owed);
        log(s, M('log.mustTake', { name: cur(s).name, n: owed }));
        if (owed >= 4) moment(s, 12 * owed, 'attack', pd.by, M('mo.stack', { by: pd.by, name: cur(s).name, n: owed }), ['attack'], cur(s).name, null, shot(cur(s), [], null, M('mo.yourTurnX', { n: owed })));
        break;
      }
      case 'targeted': {
        if (!tp || !tp.alive) break;
        const owed = (s.turnsLeft > 1 ? s.turnsLeft : 0) + 2;
        setTurn(s, s.players.indexOf(tp), owed);
        log(s, M('log.mustTakeWand', { name: tp.name, n: owed }));
        break;
      }
      case 'skip':
        log(s, M('log.sneak', { by: pd.by }));
        endTurn(s);
        break;
      case 'reverse':
        s.dir = -(s.dir || 1);
        log(s, M('log.reverse', { by: pd.by }));
        ev(s, { type: 'reverse', by: pd.by, dir: s.dir });
        endTurn(s);
        break;
      case 'bottom':
        if (s.deck.length) drawCard(s, p, s.deck.pop(), now, true);
        break;
      case 'shuffle':
        shuffle(s.deck);
        log(s, M('log.shuffled'));
        ev(s, { type: 'shuffle', by: pd.by });
        break;
      case 'future':
        notify(s, p, { kind: 'peek', text: M('nt.top3'), cards: s.deck.slice(0, 3).map(c => c.t) });
        log(s, M('log.peek3', { by: pd.by }));
        ev(s, { type: 'peek', by: pd.by });
        break;
      case 'alter':
        if (s.deck.length > 1) {
          s.prompt = { kind: 'alter', player: pd.by, deadline: now + PROMPT_MS };
          log(s, M('log.rewriting', { by: pd.by }));
          ev(s, { type: 'peek', by: pd.by, alter: true });
        }
        break;
      case 'favor':
        if (tp && tp.alive && tp.hand.length) {
          s.prompt = { kind: 'favor', from: tp.name, to: pd.by, deadline: now + PROMPT_MS };
          log(s, M('log.chooses', { name: tp.name, by: pd.by }));
        }
        break;
      case 'pair':
        if (tp && tp.alive && tp.hand.length) {
          // Like at a real table: the victim arranges their hand face-down, then the thief picks one.
          if (tp.hand.length > 1) {
            s.prompt = { kind: 'arrange', from: tp.name, to: pd.by, deadline: now + ARRANGE_MS };
            log(s, M('log.arranges', { name: tp.name, by: pd.by }));
            ev(s, { type: 'arrange', from: tp.name, to: pd.by });
          } else {
            s.prompt = { kind: 'pick', from: tp.name, to: pd.by, lifted: null, deadline: now + PICK_MS };
            log(s, M('log.lastCard', { by: pd.by, name: tp.name }));
          }
        }
        break;
      case 'triple':
        if (tp && tp.alive) {
          const c = tp.hand.find(x => x.t === pd.named);
          if (c) {
            log(s, M('log.hadIt', { name: tp.name, by: pd.by }));
            notify(s, p, { kind: 'got', text: M('nt.tookFrom', { name: tp.name }), cards: [c.t] });
            notify(s, tp, { kind: 'lost', text: M('nt.tookYour', { name: pd.by }), cards: [c.t] });
            stat(s, p.name, 'sniped');
            moment(s, c.t === 'defuse' ? 70 : 42, 'snipe', p.name, M('mo.snipe', { name: p.name, c: c.t, to: tp.name }), [pd.card, pd.card, pd.card], tp.name, [c.t], shot(tp, [c.t]));
            handOver(s, tp, p, c, now);
          } else {
            log(s, M('log.hadNot', { name: tp.name, by: pd.by }));
            notify(s, p, { kind: 'miss', text: M('nt.doesntHave', { name: tp.name }), cards: [pd.named] });
          }
          ev(s, { type: 'steal', by: pd.by, from: tp.name, hit: !!c, triple: true });
        }
        break;
      case 'five':
        if (digPool(s, pd.ids).length) {
          s.prompt = { kind: 'dig', player: pd.by, exclude: pd.ids || [], deadline: now + PROMPT_MS };
          log(s, M('log.digs', { by: pd.by }));
        } else log(s, M('log.digNothing'));
        break;
      /* ---- Charms & Curses ---- */
      case 'superskip':
        log(s, M('log.vanish', { by: pd.by }));
        s.turnsLeft = 1;
        endTurn(s);
        break;
      case 'future5':
        notify(s, p, { kind: 'peek', text: M('nt.top5'), cards: s.deck.slice(0, 5).map(c => c.t) });
        log(s, M('log.peek5', { by: pd.by }));
        ev(s, { type: 'peek', by: pd.by });
        break;
      case 'alter5':
        if (s.deck.length > 1) {
          s.prompt = { kind: 'alter', player: pd.by, n: 5, deadline: now + PROMPT_MS };
          log(s, M('log.rewriting5', { by: pd.by }));
          ev(s, { type: 'peek', by: pd.by, alter: true });
        }
        break;
      case 'swap':
        if (s.deck.length > 1) { const a = s.deck[0]; s.deck[0] = s.deck[s.deck.length - 1]; s.deck[s.deck.length - 1] = a; }
        log(s, M('log.swap'));
        ev(s, { type: 'swap', by: pd.by });
        break;
      case 'catomic': {
        const hot = s.deck.filter(c => c.t === 'bomb' || c.t === 'mega');
        const rest = shuffle(s.deck.filter(c => c.t !== 'bomb' && c.t !== 'mega'));
        s.deck = hot.concat(rest);
        log(s, M('log.boilOver', { n: hot.length, by: pd.by }));
        moment(s, 30 + 10 * hot.length, 'catomic', pd.by, M('mo.boilOver', { by: pd.by, n: hot.length }), ['catomic'], null, null, shot(s.players.find(x => x.name === pd.by), ['catomic'], ['catomic']));
        ev(s, { type: 'catomic', by: pd.by, n: hot.length });
        endTurn(s);
        break;
      }
      case 'mark':
        if (tp && tp.alive && tp.hand.length) {
          const pool = tp.hand.filter(c => c.mk !== tp.name);
          const c = (pool.length ? pool : tp.hand)[rnd((pool.length ? pool : tp.hand).length)];
          c.mk = tp.name;
          log(s, M('log.snitch', { by: pd.by, name: tp.name, c: c.t }));
          ev(s, { type: 'mark', by: pd.by, target: tp.name, card: c.t });
        }
        break;
      case 'blind':
        if (tp && tp.alive) {
          tp.blind = true;
          shuffle(tp.hand);
          log(s, M('log.blind', { name: tp.name }));
          ev(s, { type: 'blind', by: pd.by, target: tp.name });
        }
        break;
      case 'garbage': {
        const waiting = alive(s).filter(x => x.hand.length).map(x => x.name);
        if (waiting.length) {
          s.prompt = { kind: 'garbage', player: pd.by, waiting, deadline: now + PROMPT_MS };
          log(s, M('log.garbage'));
          ev(s, { type: 'garbage', by: pd.by });
        }
        break;
      }
    }
  }

  /* Spring Cleaning: each player picks a card to throw into the deck. When everyone has, the deck is shuffled. */
  function junk(s, p, msg, now) {
    const pr = s.prompt;
    if (!pr || pr.kind !== 'garbage' || pr.waiting.indexOf(p.name) < 0) return M('err.nothingThrow');
    const c = p.hand.find(x => x.id === realId(p, msg.id));
    if (!c) return M('err.pickCard');
    p.hand = p.hand.filter(x => x !== c);
    s.deck.push(moved(c));
    pr.waiting = pr.waiting.filter(n => n !== p.name);
    if (c.t === 'charm' && holdsBomb(p)) (pr.fuse = pr.fuse || []).push(p.name);
    log(s, M('log.throws', { name: p.name }));
    if (!pr.waiting.length) {
      shuffle(s.deck);
      s.prompt = null;
      log(s, M('log.garbageShuffled'));
      ev(s, { type: 'shuffle', by: pr.player });
      (pr.fuse || []).forEach(n => { // threw away the charm while holding a Boom Potion
        const h = byName(s, n), b = h && h.hand.find(x => x.t === 'bomb');
        if (!b || s.prompt) return;
        h.hand = h.hand.filter(x => x !== b);
        log(s, M('log.charmThrown', { name: n }));
        defuseOrExplode(s, h, b, now, true);
      });
    }
    return null;
  }

  /* 🐸 Frog powers: once out, each player is a frog with four one-time powers for the rest of the game.
     peek / bomb (Frog Trap) / shuffle are secret (everyone only sees "a frog used a power");
     gift (an ingredient from the discard pile to a living player) is public. One power per turn. */
  function ghost(s, p, msg, now) {
    if (p.alive) return M('err.frogOnly');
    const g = p.ghost;
    const power = msg.power;
    if (!g || GHOST_POWERS.indexOf(power) < 0) return M('err.unknownPower');
    if (power === 'bomb' && g.noBomb) return M(s.firstGhost ? 'err.trapTakenBy' : 'err.trapTaken', { name: s.firstGhost });
    if (!g[power]) return M('err.powerUsed');
    if (g.turn === s.turnNo) return M('err.powerTurn');
    if (s.pending || s.prompt) return M('err.calm');
    if (power === 'peek') {
      if (!s.deck.length) return M('err.deckEmpty');
      notify(s, p, { kind: 'peek', text: M('nt.topCard'), cards: [s.deck[0].t] });
    } else if (power === 'bomb') {
      const i = s.deck.findIndex(c => c.t === 'bomb');
      if (i < 0) return M('err.noBombLeft');
      s.deck.unshift(s.deck.splice(i, 1)[0]);
    } else if (power === 'shuffle') {
      shuffle(s.deck);
    } else if (power === 'gift') {
      const to = byName(s, msg.target);
      if (!to || !to.alive) return M('err.pickLiving');
      const foods = s.discard.filter(c => CATS.indexOf(c.t) >= 0 || c.t === WILD);
      if (!foods.length) return M('err.noFood');
      const c = foods[rnd(foods.length)];
      s.discard = s.discard.filter(x => x !== c);
      to.hand.push(moved(c));
      g.gift = 0; g.used++; g.turn = s.turnNo;
      stat(s, p.name, 'ghost');
      log(s, M('log.frogGift', { name: p.name, to: to.name, c: c.t }));
      moment(s, 22, 'ghost', p.name, M('mo.frogGift', { name: p.name, to: to.name }), [c.t], to.name, null, shot(to, [c.t]));
      ev(s, { type: 'ghostgift', by: p.name, to: to.name, card: c.t });
      notify(s, to, { kind: 'got', text: M('nt.frogGave', { name: p.name }), cards: [c.t] });
      return null;
    }
    g[power] = 0; g.used++; g.turn = s.turnNo;
    stat(s, p.name, 'ghost');
    log(s, M('log.frogPower'));
    ev(s, { type: 'ghost' });
    return null;
  }

  /* Called often by the host. Returns true when state changed. */
  function tick(s, now) {
    if (s.phase !== 'play') return false;
    let changed = false;
    if (s.pending && now >= s.pending.deadline) { resolve(s, now); changed = true; }
    if (s.prompt && now >= s.prompt.deadline) {
      const pr = s.prompt;
      if (pr.kind === 'favor') {
        const from = byName(s, pr.from);
        if (from.hand.length) { log(s, M('log.slowFavor', { name: from.name })); transferFavor(s, from, from.hand[rnd(from.hand.length)], now); }
        else s.prompt = null;
      } else if (pr.kind === 'arrange') {
        log(s, M('log.slowArrange', { name: pr.from }));
        present(s, byName(s, pr.from), { order: byName(s, pr.from).hand.map(c => c.id) }, now);
      } else if (pr.kind === 'pick') {
        const n = byName(s, pr.from).hand.length;
        if (pr.lifted == null) pr.lifted = rnd(n);
        log(s, M('log.slowPick', { name: pr.to }));
        take(s, byName(s, pr.to), { i: pr.lifted }, now);
      } else if (pr.kind === 'garbage') {
        log(s, M('log.slowGarbage'));
        pr.waiting.slice().forEach(n => { const q = byName(s, n); if (s.prompt === pr) junk(s, q, { id: q.hand[rnd(q.hand.length)].id }, now); });
      } else if (pr.kind === 'dig') {
        const pool = digPool(s, pr.exclude);
        log(s, M('log.slowDig', { name: pr.player }));
        if (pool.length) dig(s, byName(s, pr.player), { t: pool[rnd(pool.length)].t }); else s.prompt = null;
      } else if (pr.kind === 'alter') {
        log(s, M('log.slowAlter', { name: pr.player }));
        s.prompt = null;
      } else {
        log(s, M('log.slowPut'));
        hide(s, byName(s, pr.player), { pos: 'random' });
      }
      changed = true;
    }
    return changed;
  }

  /* Admin removes a player mid-game (e.g. someone had to leave). */
  function kick(s, name) {
    const p = byName(s, name);
    if (s.phase !== 'play' || !p || !p.alive) return X('cannotRemove');
    if (s.pending && s.pending.instant) s.pending = null; // keep the table as it is now
    let bombGone = holdsBomb(p); // a Boom Potion held with the charm leaves with them
    if (s.prompt && s.prompt.kind === 'garbage' && s.prompt.waiting.indexOf(name) >= 0 && s.prompt.player !== name) {
      s.prompt.waiting = s.prompt.waiting.filter(n => n !== name);
      if (!s.prompt.waiting.length) { shuffle(s.deck); s.prompt = null; }
    }
    if (s.prompt && (s.prompt.from === name || s.prompt.to === name || s.prompt.player === name)) {
      if (s.prompt.bomb) { s.discard.push(s.prompt.bomb); bombGone = true; }
      s.prompt = null;
    }
    if (s.pending && (s.pending.by === name || s.pending.target === name)) s.pending = null;
    if (!bombGone) { // keep "deadly cards = players − 1"
      let i = s.deck.findIndex(c => c.t === 'bomb');
      if (i < 0) i = s.deck.findIndex(c => c.t === 'mega');
      if (i >= 0) s.discard.push(s.deck.splice(i, 1)[0]);
    }
    log(s, M('log.left', { name }));
    ev(s, { type: 'kick', who: name });
    eliminate(s, p);
    p.ghost = null; // gone home — no frog powers
    if (s.firstGhost === name) s.firstGhost = null;
    return null;
  }

  /* Who the game is waiting on right now (for the away-bot). Nobody while a Not Today window runs. */
  function needed(s) {
    if (s.phase !== 'play' || s.pending) return [];
    const pr = s.prompt;
    if (pr) {
      if (pr.kind === 'garbage') return pr.waiting.slice();
      if (pr.kind === 'favor' || pr.kind === 'arrange') return [pr.from];
      if (pr.kind === 'pick') return [pr.to];
      return [pr.player];  // defuse, mega, alter, dig
    }
    return cur(s) && cur(s).alive ? [cur(s).name] : [];
  }

  /* A deliberately simple stand-in for a player who is away: it just draws. If it draws a Boom Potion it hides it at random;
     anything else the game asks of it gets a random answer. */
  function botMove(s, name) {
    const p = byName(s, name), pr = s.prompt;
    if (!p || !p.alive) return null;
    const any = () => p.hand[rnd(p.hand.length)];
    if (pr) {
      if ((pr.kind === 'defuse' || pr.kind === 'mega') && pr.player === name) return { type: 'defuse', pos: 'random' };
      if (pr.kind === 'favor' && pr.from === name) return p.hand.length ? { type: 'give', id: any().id } : null;
      if (pr.kind === 'arrange' && pr.from === name) return { type: 'present', order: p.hand.map(c => c.id) };
      if (pr.kind === 'pick' && pr.to === name) return { type: 'take', i: pr.lifted == null ? 0 : pr.lifted, force: true };
      if (pr.kind === 'alter' && pr.player === name) return { type: 'alter', order: s.deck.slice(0, Math.min(pr.n || 3, s.deck.length)).map(c => c.id) };
      if (pr.kind === 'garbage' && pr.waiting.indexOf(name) >= 0) return p.hand.length ? { type: 'junk', id: any().id } : null;
      if (pr.kind === 'dig' && pr.player === name) { const pool = digPool(s, pr.exclude); return pool.length ? { type: 'dig', t: pool[rnd(pool.length)].t } : null; }
      return null;
    }
    if (s.pending || cur(s) !== p) return null;
    return { type: 'draw' };
  }

  /* What one person (or the public screen when name is null) is allowed to see. */
  function view(s, name, now) {
    const me = name ? byName(s, name) : null;
    const pd = s.pending, pr = s.prompt;
    const megaPos = s.deck.findIndex(c => c.t === 'mega' && c.up);
    const megaIn = s.deck.some(c => c.t === 'mega');
    // a Boom Potion someone is putting back (Cork, Big Cauldron) still counts as in the deck: it is on its way back, and showing
    // "0 cards / Empty" for those seconds made the end of a game look broken
    const back = pr && pr.bomb && (pr.kind === 'defuse' || pr.kind === 'mega') ? pr.bomb : null;
    const bombs = s.deck.filter(c => c.t === 'bomb').length + (back && back.t === 'bomb' ? 1 : 0);
    return {
      phase: s.phase, game: s.game, me: name || null, host: s.host && s.claims[s.host] ? s.host : (seatOrder(s)[0] || null), expansion: !!s.expansion,
      claims: Object.keys(s.claims), seats: seatOrder(s),
      packs: { mega: packOn(s, 'mega'), charms: packOn(s, 'charms') },
      players: s.players.map(p => ({ name: p.name, alive: p.alive, count: p.hand.length, place: p.place || null, blind: !!p.blind,
        marked: p.hand.filter(c => c.mk === p.name).map(c => c.t), ghostUsed: p.ghost ? p.ghost.used : 0,
        lastHand: s.phase === 'over' ? p.lastHand || [] : null,
        outTurn: s.phase === 'over' ? p.outTurn || null : null, corks: s.phase === 'over' ? ((s.stats || {})[p.name] || {}).defused || 0 : null })),
      turn: s.phase === 'play' && cur(s) ? cur(s).name : null,
      next: s.phase === 'play' && cur(s) ? s.players[nextAlive(s, s.turn)].name : null,
      turnsLeft: s.turnsLeft, again: !!s.again, dir: s.dir || 1,
      deckCount: s.deck.length + (back ? 1 : 0),
      bombs, lethal: bombs + (megaIn || (back && back.t === 'mega') ? 1 : 0),
      megaPos, megaIn,
      discard: s.discard.slice(-40).map(c => c.t), // enough for the big screen to show the pile as it was before this turn's cards
      pending: pd && { by: pd.by, kind: pd.kind, card: pd.card, count: pd.count, target: pd.target, named: (name === pd.by || name === pd.target) ? pd.named : null, nopes: pd.nopes, nopers: pd.nopers, instant: !!pd.instant, ms: Math.max(0, pd.deadline - now) },
      prompt: pr && { kind: pr.kind, from: pr.from, to: pr.to, player: pr.player, lifted: pr.lifted == null ? null : pr.lifted,
        n: pr.kind === 'pick' || pr.kind === 'arrange' ? byName(s, pr.from).hand.length : pr.kind === 'alter' ? Math.min(pr.n || 3, s.deck.length) : null,
        waiting: pr.waiting || null, ms: Math.max(0, pr.deadline - now), total: PROMPT_TOTAL[pr.kind] || PROMPT_MS },
      alterCards: pr && pr.kind === 'alter' && pr.player === name ? s.deck.slice(0, pr.n || 3).map(c => ({ id: c.id, t: c.t })) : null,
      digCards: pr && pr.kind === 'dig' && pr.player === name ? digPool(s, pr.exclude).reduce((o, c) => (o[c.t] = (o[c.t] || 0) + 1, o), {}) : null,
      discardCount: s.discard.length,
      highlight: s.phase === 'over' ? s.highlight || null : null,
      ghost: me && !me.alive && me.ghost && s.phase === 'play' ? { peek: me.ghost.peek, bomb: me.ghost.bomb, shuffle: me.ghost.shuffle, gift: me.ghost.gift, waitTurn: me.ghost.turn === s.turnNo,
        bombBy: me.ghost.noBomb ? (s.firstGhost || 'the first frog') : null,
        foods: s.discard.filter(c => CATS.indexOf(c.t) >= 0 || c.t === WILD).length } : null,
      blind: !!(me && me.blind),
      awards: s.awards || null,
      log: s.log.slice(-30), events: s.events.slice(), winner: s.winner,
      inGame: !!me,
      hand: me ? (me.blind ? me.hand.map((c, i) => ({ id: -(i + 1), t: 'hidden' })) : me.hand.slice()) : [],
      notices: me ? me.notices.slice() : []
    };
  }

  const api = { setCaps, plural, needed, botMove, dig, ARRANGE_MS, PICK_MS, PROMPT_MS, nopeBlocked, comboType, NAMES, CATS, WILD, EXP, CHARMS, PACKS, TARGETED, GHOST_POWERS, ACTIONS, ALL, LABEL, NOPE_MS, newRoom, nameOf, claim, release, setExpansion, setPack, cleanName, seatOrder, seat, shuffleSeats, start, again, act, tick, kick, view };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(this);
