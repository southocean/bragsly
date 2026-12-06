/* High Board harness rigs (scene highboardrec is the recording). Sofia is the phone (seat c0). The earlier rounds are played
   by real engine moves (a fixed seed and fixed nerve per name), then the round on screen is laid out rung by rung so the
   shots are stable; a flip is a real climb with the card put on top of the deck. A stage that should stay on screen is held. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N3 = ['Sofia', 'Lukas', 'Amara'];
  const N5 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo'];
  const N8 = N5.concat(['Chloé', 'Noah', 'Maximilian']);
  const HB = () => window.HighBoard;
  const g = () => S.hb;
  const now = () => Date.now();
  const done = () => { S.events = []; };
  const A = (n, m) => { const e = Gm.act(S, n, m, now()); if (e) console.warn('hb scene:', n, JSON.stringify(m), e); };
  const tk = () => { if (g().beat) g().beat.until = now(); g().deadline = now(); Gm.tick(S, now()); };
  const hold = ms => { g().deadline = later(ms || 60000); };
  const C = (k, v) => ({ id: 900 + Math.floor(Math.random() * 9000), k, v });
  const NERVE = { Sofia: 3, Lukas: 4, Erik: 2, Amara: 3, Mateo: 5, Chloé: 3, Noah: 4, Maximilian: 2 };
  function start(names, o) {
    o = o || {}; Math.random = seeded(o.seed || 11); S.gameId = 'highboard';
    claimAll(names || N5); S.phase = 'lobby'; S.hbOpts = Object.assign({ goal: 150, turnSec: 15 }, o.opts || {}); Gm.start(S); done();
  }
  // real rounds: everyone climbs to their nerve, picks go to the first name offered, all ready up
  function playTo(round) {
    for (let i = 0; i < 4000 && S.phase === 'play'; i++) {
      const G = g();
      if (G.round >= round && G.stage === 'turn' && G.order.every(n => !G.rows[n].nums.length && G.rows[n].st === 'in')) return;
      if (G.beat) { tk(); continue; }
      if (G.stage === 'turn') { const r = G.rows[G.turn]; A(G.turn, { type: r.nums.length < (NERVE[G.turn] || 3) ? 'climb' : 'dive' }); continue; }
      if (G.stage === 'target') { const v = HB().view(S, G.pick.who, now()); A(G.pick.who, { type: 'target', to: v.pick.to[0] }); continue; }
      if (G.stage === 'result') { S.players.forEach(p => { if (!p.gone && G.ready.indexOf(p.name) < 0) A(p.name, { type: 'next' }); }); if (g().beat) tk(); continue; }
      tk();
    }
  }
  // lay out a ladder: nums, then o = { bonus, dbl, ring, st, flopV }
  function lay(name, nums, o) {
    o = o || {}; const r = g().rows[name];
    Object.assign(r, { nums: nums.slice(), bonus: o.bonus || [], dbl: !!o.dbl, ring: !!o.ring, st: o.st || 'in', why: o.why || null, flopV: o.flopV || null });
    if (r.st === 'flop') r.lost = HB().scoreOf(Object.assign({}, r, { st: 'in' }));
    r.score = HB().scoreOf(r);
    // the cards come out of the deck so the odds stay honest
    nums.forEach(v => { const i = g().deck.findIndex(c => c.k === 'n' && c.v === v); if (i >= 0) r.cards.push(g().deck.splice(i, 1)[0]); });
  }
  const turnTo = (name, ms) => { const G = g(); G.turn = name; G.tIdx = G.order.indexOf(name); G.stage = 'turn'; G.stageAt = now() - 2000; G.beat = null; G.deadline = later(ms || 11000); };
  const onTop = (...cards) => { cards.slice().reverse().forEach(c => g().deck.push(c)); };
  // the flip beat, held at `ago` ms in
  const holdFlip = ago => { g().beat.at = now() - ago; g().beat.until = later(60000); g().deadline = g().beat.until; g().stageAt = g().beat.at; };
  // round 3 at five: Lukas dived, Erik flopped, Amara climbs with a Ring; Sofia's turn
  // the laid-out round starts from a fresh deck (the earlier rounds would have thinned it)
  const fresh = () => { const d = HB().buildDeck(); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } g().deck = d; g().disc = []; g().order.forEach(n => { g().rows[n].cards = []; }); };
  function mid5(o) {
    start(N5, o); playTo(3); fresh();
    lay('Lukas', [9, 4, 11], { st: 'dove', bonus: ['plus3'] });
    lay('Erik', [7, 2, 10], { st: 'flop', flopV: 10 });
    lay('Amara', [12, 6], { ring: true });
    lay('Mateo', [5, 8, 3, 1], { dbl: true });
    lay(ME, [8, 11, 6]);
  }
  function mid8(o) {
    start(N8, o); playTo(3); fresh();
    lay('Lukas', [9, 4, 11], { st: 'dove', bonus: ['plus3'] });
    lay('Erik', [7, 2, 10], { st: 'flop', flopV: 10 });
    lay('Amara', [12, 6], { ring: true });
    lay('Mateo', [5, 8, 3, 1, 12], { dbl: true, bonus: ['plus5'] });
    lay('Chloé', [10, 7], { st: 'dove', why: 'whistle' });
    lay('Noah', [11]);
    lay('Maximilian', [6, 9, 2, 4], { st: 'dove' });
    lay(ME, [8, 11, 6]);
  }
  // the round scored the engine's way: everyone else dives, then Sofia dives last
  const resultOf = (fn, o) => { fn(o); const G = g(); G.order.forEach(n => { const r = G.rows[n]; if (n !== ME && r.st === 'in') { r.st = 'dove'; r.score = HB().scoreOf(r); } }); turnTo(ME); A(ME, { type: 'dive' }); };
  function toEnd(names, seed, who) {
    start(names, { seed: seed || 4 });
    for (let i = 0; i < 40 && S.phase === 'play'; i++) {
      playTo(g().round + 1);
      if (S.phase !== 'play') break;
      // tilt it: the named player banks well
      if (who) { g().totals[who] += 14; }
    }
    g().stageAt = now() - 3000; F.lobbyIn = 24000; done();
  }
  return {
    hblobby: () => { S.gameId = 'highboard'; claimAll(N5); S.hbOpts = { goal: 0, turnSec: 15 }; done(); },
    hblobby8: () => { S.gameId = 'highboard'; claimAll(N8); S.hbOpts = { goal: 180, turnSec: 0 }; done(); },
    // round 1, my turn with nothing yet: Climb wears the clock
    hbfirst: () => { start(N5); turnTo(ME); done(); },
    // round 3, my turn with three rungs: Dive wears the clock, the flop odds show
    hbturn: () => { mid5(); turnTo(ME); done(); },
    hbturn3: () => { start(N3); playTo(2); lay('Lukas', [3, 9, 12, 5], { bonus: ['plus5'] }); lay('Amara', [4, 7], { st: 'dove' }); lay(ME, [2, 10]); turnTo(ME); done(); },
    hbturn8: () => { mid8(); turnTo(ME); done(); },
    // someone else climbing; I have dived
    hbother: () => { mid5(); lay(ME, [8, 11, 6], { st: 'dove' }); turnTo('Amara'); done(); },
    hbother8: () => { mid8(); lay(ME, [8, 11, 6], { st: 'dove' }); turnTo('Mateo'); done(); },
    // my flip lands: a 4 (the card has landed, the caption shows)
    hbflip: () => { mid5(); turnTo(ME); onTop(C('n', 4)); A(ME, { type: 'climb' }); holdFlip(1000); done(); },
    // my flip in the air (before it lands: the ladder still shows three)
    hbflipair: () => { mid5(); turnTo(ME); onTop(C('n', 4)); A(ME, { type: 'climb' }); holdFlip(380); done(); },
    // belly flop: a second 11
    hbflop: () => { mid5(); turnTo(ME); onTop(C('n', 11)); A(ME, { type: 'climb' }); holdFlip(1050); done(); },
    // Amara's Ring catches a second 6
    hbsaved: () => { mid5(); lay(ME, [8, 11, 6], { st: 'dove' }); turnTo('Amara'); onTop(C('n', 6)); A('Amara', { type: 'climb' }); holdFlip(1000); done(); },
    // Mateo reaches the top board
    hbtop: () => { mid5(); lay(ME, [8, 11, 6], { st: 'dove' }); lay('Mateo', [5, 8, 3, 1, 12], { dbl: true }); turnTo('Mateo'); onTop(C('n', 7)); A('Mateo', { type: 'climb' }); holdFlip(1000); done(); },
    // I flip a Whistle: pick who dives (the clock picks at zero)
    hbpickme: () => { mid5(); turnTo(ME); onTop(C('whistle')); A(ME, { type: 'climb' }); tk(); hold(13000); done(); },
    hbpickme8: () => { mid8(); turnTo(ME); onTop(C('splash')); A(ME, { type: 'climb' }); tk(); hold(13000); done(); },
    // Mateo blows the Whistle; I am a climber who may be picked
    hbpick: () => { mid5(); turnTo('Mateo'); onTop(C('whistle')); A('Mateo', { type: 'climb' }); tk(); hold(12000); done(); },
    // the Whistle lands on Amara
    hbwhistle: () => { mid5(); turnTo(ME); onTop(C('whistle')); A(ME, { type: 'climb' }); tk(); A(ME, { type: 'target', to: 'Amara' }); holdFlip(600); done(); },
    // Mateo splashes me: two cards, the first a 3
    hbsplash: () => { mid5(); turnTo('Mateo'); onTop(C('splash'), C('n', 3), C('n', 12)); A('Mateo', { type: 'climb' }); tk(); A('Mateo', { type: 'target', to: ME }); holdFlip(1000); done(); },
    // I hold a Ring and flip a second: give it to a climber
    hbgive: () => { mid5(); lay('Amara', [12, 6]); lay(ME, [8, 11, 6], { ring: true }); turnTo(ME); onTop(C('ring')); A(ME, { type: 'climb' }); tk(); hold(13000); done(); },
    // Mateo whistles me: I must dive
    hbwhistled: () => { mid5(); turnTo('Mateo'); onTop(C('whistle')); A('Mateo', { type: 'climb' }); tk(); A('Mateo', { type: 'target', to: ME }); holdFlip(500); done(); },
    // the deck runs out on my climb: the discard (numbers I don't hold, no specials) is shuffled back in
    hbreshuffle: () => { mid5(); const G = g(); G.disc = G.deck.filter(c => c.k === 'n' && [8, 11, 6].indexOf(c.v) < 0); G.deck = []; turnTo(ME); A(ME, { type: 'climb' }); holdFlip(1000); done(); },
    // I hold a Ring and flip a second, but every other climber holds one already: it is lost
    hbringlost: () => { mid5(); lay('Mateo', [5, 8, 3, 1], { dbl: true, ring: true }); lay(ME, [8, 11, 6], { ring: true }); turnTo(ME); onTop(C('ring')); A(ME, { type: 'climb' }); holdFlip(1000); done(); },
    // Mateo splashes me and my first card is a Whistle: it waits until the Splash is done
    hbsplashwait: () => { mid5(); turnTo('Mateo'); onTop(C('splash'), C('whistle'), C('n', 3)); A('Mateo', { type: 'climb' }); tk(); A('Mateo', { type: 'target', to: ME }); holdFlip(1000); done(); },
    // then the second card lands and the Whistle is mine to blow
    hbsplashpick: () => { mid5(); turnTo('Mateo'); onTop(C('splash'), C('whistle'), C('n', 3)); A('Mateo', { type: 'climb' }); tk(); A('Mateo', { type: 'target', to: ME }); tk(); tk(); hold(13000); done(); },
    // two players, round 2: Lukas dived for 31; my turn
    hbturn2: () => { start(['Sofia', 'Lukas']); playTo(2); fresh(); lay('Lukas', [12, 9, 10], { st: 'dove' }); lay(ME, [5, 7]); turnTo(ME); done(); },
    // the round scored
    hbresult: () => { resultOf(mid5); hold(12000); ['Lukas', 'Erik'].forEach(n => A(n, { type: 'next' })); done(); },
    hbresult8: () => { resultOf(mid8); hold(12000); ['Lukas', 'Erik', 'Noah'].forEach(n => A(n, { type: 'next' })); done(); },
    hbresultready: () => { resultOf(mid5); hold(9000); ['Lukas', 'Erik', ME].forEach(n => A(n, { type: 'next' })); done(); },
    // a tie at the top
    hbtie: () => { mid5(); Object.assign(g().totals, { Lukas: 140, [ME]: 138, Mateo: 96, Amara: 110, Erik: 101 }); lay(ME, [8, 11, 6, 4]); resultOf(() => {}); hold(12000); done(); },
    // the ends
    hbend: () => { toEnd(N5, 4, ME); },
    hbendlost: () => { toEnd(N5, 6, 'Mateo'); },
    hbend8: () => { toEnd(N8, 9, 'Chloé'); },
    hbend2: () => { toEnd(['Sofia', 'Lukas'], 3, 'Lukas'); },
    // a player who left
    hbleft: () => { mid5(); Gm.kick(S, 'Erik'); turnTo(ME); done(); },
    // the recording: a fresh 5-seat game, Sofia and four bots
    highboardrec: () => { start(N5, { seed: 5 }); g().deadline = later(25000); }
  };
});
