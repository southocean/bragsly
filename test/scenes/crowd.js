/* Crowd Pleaser harness rigs. Sofia is the phone (seat c0). Every state is reached with real engine moves; the dice are set by
   hand (the pace pick draws a face from Math.random, so the rig swaps in the index it wants) so the shots are stable. Positions,
   pitches and purses are put where a shot needs them, then a move is played for real. A stage that should stay on screen is held
   (its deadline pushed out); stageAt is set back to show a moment after the busker has hopped. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N3 = ['Sofia', 'Lukas', 'Amara'];
  const N4 = ['Sofia', 'Lukas', 'Amara', 'Erik'];
  const N8 = N4.concat(['Chloé', 'Maximilian', 'Noah', 'Ingrid']);
  const g = () => S.cp;
  const now = () => Date.now();
  const done = () => { S.events = []; };
  const A = (n, m) => { const e = Gm.act(S, n, m, now()); if (e) console.warn('cp scene:', n, JSON.stringify(m), e); return e; };
  const tk = () => { if (g().deadline) { g().deadline = now(); Gm.tick(S, now()); } };
  const hold = ms => { g().deadline = later(ms || 60000); };
  const seat = n => { g().turn = S.players.findIndex(p => p.name === n); };
  const place = (n, p) => { g().pcs[n][0].p = p; };
  const own = (i, by, crowd) => { g().own[i] = { by, crowd: !!crowd }; };
  const coins = o => Object.keys(o).forEach(n => { g().coins[n] = o[n]; });
  const round = r => { g().taken = (r - 1) * S.players.length; };
  const deck = id => { const d = g().decks.street; d.draw = d.draw.filter(x => x !== id); d.draw.unshift(id); };
  // the pace pick with a fixed face: Math.random answers the one draw the roll makes
  const roll = (who, mode, n) => {
    const faces = mode === 'dash' ? [3, 4, 5, 6, 7, 8] : [1, 2, 2, 3, 3, 4], i = faces.indexOf(n), rs = Math.random;
    Math.random = () => (i + 0.5) / faces.length; seat(who);
    const e = A(who, { type: 'pace', mode }); Math.random = rs; return e;
  };
  // a fresh game, seated, with a mid-game table: pitches owned, purses uneven, the Fountain filled
  function start(names, o) {
    o = o || {}; names = names || N4; Math.random = seeded(o.seed || 17); S.gameId = 'crowd';
    claimAll(names); S.phase = 'lobby'; S.cpOpts = Object.assign({ turnSec: 20, length: 'full' }, o.opts || {}); Gm.start(S);
    names.forEach((n, i) => place(n, Math.round(i * 20 / names.length)));
    seat(ME); done();
  }
  // the day under way: round 6 (or r), pitches claimed, a crowd or two, one pair complete
  function mid(names, r) {
    names = names || N4;
    own(1, 'Lukas'); own(2, 'Lukas'); own(6, ME); own(7, 'Erik', true); own(9, ME); own(11, 'Amara', true); own(12, 'Lukas'); own(16, ME, true); own(19, 'Amara');
    if (names.length > 4) { own(18, 'Chloé'); own(14, 'Noah'); }
    coins({ Sofia: 11, Lukas: 17, Amara: 9, Erik: 14, Chloé: 12, Maximilian: 8, Noah: 15, Ingrid: 10 });
    names.forEach(n => { g().coins[n] = g().coins[n] || 10; });
    g().pots.fountain = 6; round(r || 6);
    const pos = { Sofia: 2, Lukas: 8, Amara: 13, Erik: 17, Chloé: 4, Maximilian: 10, Noah: 14, Ingrid: 19 };
    names.forEach(n => place(n, pos[n]));
    S.players.forEach(p => { p.chips = g().coins[p.name]; });
    g().stage = 'pace'; g().stageAt = now() - 1500; g().deadline = later(18500); done();
  }
  const held = (ms, ago) => { hold(ms); g().stageAt = now() - (ago == null ? 3500 : ago); };
  // play on with the bots to the end (seeded: the same every time)
  function toEnd() {
    let k = 0;
    while (S.phase === 'play' && k++ < 4000) {
      const G = g();
      if (G.stage === 'pace' || G.stage === 'pick' || G.stage === 'decide') { const n = S.players[G.turn].name, m = Gm.botMove(S, n); if (m) A(n, m); else tk(); }
      else tk();
    }
  }
  return {
    cplobby: () => { S.gameId = 'crowd'; claimAll(N4); done(); },
    cplobby8: () => { S.gameId = 'crowd'; claimAll(N8); S.cpOpts = { turnSec: 20, length: 'short' }; done(); },
    // the first turn: everyone strolling out of the Station, nothing claimed
    cpfirst: () => { start(); place(ME, 0); g().stageAt = now() - 2000; g().deadline = later(18000); done(); },
    // mid-game, my turn: both reaches lit (4 and 8 players)
    cpturnme: () => { start(); mid(); seat(ME); done(); },
    cpturnme8: () => { start(N8); mid(N8); seat(ME); done(); },
    cpturnother: () => { start(); mid(); seat('Amara'); g().deadline = later(15000); done(); },
    cpturnnext: () => { start(); mid(); seat('Erik'); g().deadline = later(15000); done(); },
    // the hop under way (the card has not read yet)
    cphop: () => { start(); mid(); roll(ME, 'dash', 6); hold(); g().stageAt = now() - 700; done(); },
    // landed on a free pitch: Claim / Walk on
    cpclaim: () => { start(); mid(); roll(ME, 'stroll', 2); held(9000); done(); },
    cpclaim8: () => { start(N8); mid(N8); roll(ME, 'stroll', 2); held(9000); done(); },
    // my own pitch: draw a crowd
    cpcrowd: () => { start(); mid(); coins({ Sofia: 12 }); roll(ME, 'stroll', 4); held(9000); done(); },
    // a rival's pitch: I tip; and the bump (landing right on Lukas drowns him out)
    cptip: () => { start(); mid(); roll(ME, 'dash', 5); hold(); g().stageAt = now() - 4000; done(); },
    cpbump: () => { start(); mid(); place('Lukas', 7); place(ME, 3); roll(ME, 'stroll', 4); hold(); g().stageAt = now() - 4000; done(); },
    // Word on the street: a card text; the Fountain
    cpcard: () => { start(); mid(); deck('coach'); roll(ME, 'stroll', 1); hold(); g().stageAt = now() - 3500; done(); },
    cpfountain: () => { start(); mid(); g().pots.fountain = 9; roll(ME, 'stroll', 3); hold(); g().stageAt = now() - 3500; done(); },
    // swap spots: tap a rival, then Swap
    cpswap: () => { start(); mid(); deck('swapSpots'); roll(ME, 'stroll', 1); held(9000); done(); },
    cpswapsel: () => { start(); mid(); deck('swapSpots'); roll(ME, 'stroll', 1); held(9000); done(); },
    // last call: someone could not pay
    cplast: () => { start(); mid(N4, 10); g().bust = 'Amara'; coins({ Amara: 0 }); seat('Lukas'); g().deadline = later(14000); done(); },
    // a player left (their turns play themselves)
    cpleft: () => { start(); mid(); Gm.kick(S, 'Erik'); seat(ME); g().stage = 'pace'; g().deadline = later(18000); done(); },
    // the ends: 4 and 8 players, played out by the bots
    cpend: () => { start(N4, { seed: 5 }); toEnd(); g().stageAt = now() - 9000; F.lobbyIn = 24000; done(); },
    cpend8: () => { start(N8, { seed: 9 }); toEnd(); g().stageAt = now() - 9000; F.lobbyIn = 24000; done(); },
    cpendhost: () => { start(); mid(); A(ME, { type: 'endgame' }); g().stageAt = now() - 9000; F.lobbyIn = 24000; done(); },
    // the recording: a fresh short game, Sofia and two bots (about 5 minutes)
    crowdrec: () => { start(N3, { seed: 5, opts: { turnSec: 20, length: 'short' } }); g().deadline = later(20000); }
  };
});
