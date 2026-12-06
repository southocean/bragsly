/* Shell Out harness rigs. Sofia is the phone (seat c0). Every state is reached with real engine moves; the dice are set by
   hand (the roll draws two from the pot, the rig swaps in the two it wants) so the shots are stable. A stage that should stay
   on screen is held (its deadline pushed out); stageAt is set back to show a moment after the snails have landed. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N4 = ['Sofia', 'Lukas', 'Amara', 'Erik'];
  const N8 = N4.concat(['Chloé', 'Maximilian', 'Noah', 'Ingrid']);
  const g = () => S.sh;
  const now = () => Date.now();
  const done = () => { S.events = []; };
  const A = (n, m) => { const e = Gm.act(S, n, m, now()); if (e) console.warn('sh scene:', n, JSON.stringify(m), e); };
  const tk = () => { if (g().deadline) { g().deadline = now(); Gm.tick(S, now()); } };
  const hold = ms => { g().deadline = later(ms || 60000); };
  const seat = n => { g().turn = S.players.findIndex(p => p.name === n); };
  // a fresh game with a fixed start: Ruby and Moss on stone 1 (Moss on top), Sky and Sunny on 2 (Sunny on top); the slug at 15
  function start(names, o) {
    o = o || {}; names = names || N4; Math.random = seeded(o.seed || 11); S.gameId = 'shellout';
    claimAll(names); S.phase = 'lobby'; S.shOpts = Object.assign({ turnSec: 30, slug: 1 }, o.opts || {}); Gm.start(S);
    g().b = { t: { 1: ['r', 'g'], 2: ['b', 'y'] }, slug: S.shOpts.slug ? 15 : null };
    g().startOrder = ['y', 'b', 'g', 'r'];
    seat(ME); done();
  }
  // a roll by n: snail c runs n stones (the other die, o, goes back to the pot)
  function roll(who, c, n, oc, on) {
    seat(who); A(who, { type: 'roll' });
    const G = g(); G.pot = G.pot.concat(G.drawn.map(d => d.c));
    oc = oc || G.pot.filter(x => x !== c)[0]; on = on || 2;
    [c, oc].forEach(x => { const i = G.pot.indexOf(x); if (i >= 0) G.pot.splice(i, 1); });
    G.drawn = [{ c, n }, { c: oc, n: on }];
  }
  const run = (who, c, n, oc, on) => { roll(who, c, n, oc, on); A(who, { type: 'pick', i: 0 }); };
  const go = (who, c, n, oc, on) => { run(who, c, n, oc, on); tk(); };              // ran and landed: on to the next turn (or the leg)
  const tick = (who, c) => { seat(who); A(who, { type: 'ticket', c }); };
  const card = (who, c, to) => { seat(who); A(who, { type: 'final', c, to }); };
  // leg 1 played through: tickets on Sky and Sunny, a race card, Ruby piggybacks, the slug, the leg paid; then leg 2 begins
  function leg1(names) {
    tick('Lukas', 'b'); go('Amara', 'y', 2); tick('Erik', 'y'); go(ME, 'r', 3);
    card('Lukas', 'g', 'win'); go('Amara', 'x', 3); tick(ME, 'r');
    if ((names || N4).length > 4) { tick('Chloé', 'b'); card('Noah', 'y', 'lose'); tick('Ingrid', 'g'); }
    go('Erik', 'b', 2);
    tk();                                                                            // past the leg board: leg 2
  }
  // leg 2 under way: Moss crawls, tickets go, race cards go down
  function leg2(names) {
    leg1(names);
    tick(ME, 'b'); go('Lukas', 'g', 1); tick('Amara', 'b'); card('Erik', 'y', 'win');
    if ((names || N4).length > 4) { tick('Maximilian', 'r'); card('Chloé', 'r', 'lose'); go('Noah', 'y', 2); }
  }
  // play on with the bots to the end of the race (seeded: the same every time)
  function toEnd() {
    let k = 0;
    while (S.phase === 'play' && k++ < 900) {
      const G = g();
      if (G.stage === 'turn' || G.stage === 'pick') { const n = S.players[G.turn].name, m = Gm.botMove(S, n); if (m) A(n, m); else tk(); }
      else tk();
    }
  }
  return {
    shlobby: () => { S.gameId = 'shellout'; claimAll(N4); done(); },
    shlobby8: () => { S.gameId = 'shellout'; claimAll(N8); S.shOpts = { turnSec: 20, slug: 0 }; done(); },
    // the very first turn: mine
    shfirst: () => { start(); hold(30000); g().stageAt = now() - 2000; g().deadline = later(28000); done(); },
    // leg 2: my turn (4 and 8 players)
    shturnme: () => { start(); leg2(); seat(ME); g().stage = 'turn'; g().stageAt = now() - 3000; g().deadline = later(27000); done(); },
    shturnme8: () => { start(N8); leg2(N8); seat(ME); g().stage = 'turn'; g().stageAt = now() - 3000; g().deadline = later(27000); done(); },
    // someone else's turn; and the turn before mine
    shturnother: () => { start(); leg2(); seat('Amara'); g().deadline = later(21000); done(); },
    shturnnext: () => { start(); leg2(); seat('Erik'); g().deadline = later(21000); done(); },
    // two dice out of the pot: I pick / Amara picks
    shpickme: () => { start(); leg2(); roll(ME, 'r', 4, 'b', 1); g().deadline = later(10000); done(); },
    shpickother: () => { start(); leg2(); roll('Amara', 'y', 3, 'x', 4); g().deadline = later(9000); done(); },
    // landed: Sky from the back onto the pack (piggyback, leads); the slug slimes a stack
    shrun: () => { start(); leg2(); run(ME, 'b', 3, 'r', 1); hold(); g().stageAt = now() - 4000; done(); },
    shslug: () => { start(); leg1(); go(ME, 'g', 2); go('Lukas', 'r', 4); g().b.slug = 10; run('Amara', 'x', 4); hold(); g().stageAt = now() - 4000; done(); },
    // four high: Moss, last, lands on the three-stack and leads (the brag moment)
    shstack4: () => { start(); leg1(); g().b.t = { 3: ['g'], 5: ['r', 'b', 'y'] }; run(ME, 'g', 2); hold(); g().stageAt = now() - 4000; done(); },
    // the leg board
    shleg: () => { start(); leg1(); tick(ME, 'r'); tick('Lukas', 'r'); tick('Amara', 'y'); go('Erik', 'r', 2); go(ME, 'y', 3); go('Lukas', 'b', 1); go('Amara', 'g', 3);
      hold(); g().stageAt = now() - 4000; done(); },
    shleg8: () => { start(N8); leg1(N8); tick(ME, 'r'); tick('Lukas', 'r'); tick('Amara', 'y'); tick('Chloé', 'g'); tick('Noah', 'y'); tick('Ingrid', 'b'); go('Erik', 'r', 2); go(ME, 'y', 3); go('Lukas', 'b', 1); go('Amara', 'g', 3);
      hold(); g().stageAt = now() - 4000; done(); },
    // a player left (their turns roll for them)
    shleft: () => { start(); leg2(); Gm.kick(S, 'Erik'); seat(ME); g().stage = 'turn'; g().deadline = later(25000); done(); },
    // the ends: 4 and 8 players, played to the lettuce by the bots
    shend: () => { start(N4, { seed: 5 }); leg2(); toEnd(); g().stageAt = now() - 9000; F.lobbyIn = 24000; done(); },
    shend8: () => { start(N8, { seed: 9 }); leg2(N8); toEnd(); g().stageAt = now() - 9000; F.lobbyIn = 24000; done(); },
    shendhost: () => { start(); leg2(); A(ME, { type: 'endgame' }); g().stageAt = now() - 9000; F.lobbyIn = 24000; done(); },
    // the recording: a fresh 4-seat game, Sofia and three bots
    shelloutrec: () => { start(N4, { seed: 5, opts: { turnSec: 30 } }); g().deadline = later(30000); }
  };
});
