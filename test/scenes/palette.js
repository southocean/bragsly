/* Palette harness rigs. 5 players by default: Sofia Lukas Erik Chiara Mateo (seat order; Sofia is the phone). Every state is reached with real engine
   moves (bots place pawns from the cue words). The cue giver is set per scene. Scene palrec is the recording. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N5 = ['Sofia', 'Lukas', 'Erik', 'Chiara', 'Mateo'];
  const N3 = ['Sofia', 'Lukas', 'Erik'];
  const N10 = ['Sofia', 'Lukas', 'Erik', 'Chiara', 'Mateo', 'Ingrid', 'Jonas', 'Amara', 'Kofi', 'Nadia'];
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('palette scene:', n, JSON.stringify(m), e); };
  const BM = () => window.Palette;
  const ix = n => S.players.findIndex(p => p.name === n);
  function start(o) {
    o = o || {}; const names = o.names || N5;
    Math.random = seeded(o.seed || 11); S.gameId = 'palette'; claimAll(names); S.bmOpts = Object.assign({ turns: 0, cueSec: 60, guessSec: 45 }, o.opts || {}); Gm.start(S);
    if (o.giver) setGiver(o.giver);
  }
  // make `who` the cue giver of the current round (re-dealt, same cards for the seed)
  function setGiver(who) { const g = S.bm; g.first = (ix(who) - g.round + S.players.length * 9) % S.players.length; g.giver = who; g.pawns = {}; S.players.forEach(p => { if (p.name !== who) g.pawns[p.name] = [null, null]; }); }
  const tick = () => { const d = Gm.due(S)[0]; if (d) Gm.tick(S, d); };
  const bots = (except) => { for (let i = 0; i < 40; i++) { const n = Gm.needed(S).find(x => (except || []).indexOf(x) < 0); if (!n) break; const m = Gm.botMove(S, n); if (!m) break; A(n, m); } };
  // the cue giver's own cue for the dealt card (a bot word), so the cue always matches the colour
  const bc = () => A(S.bm.giver, Gm.botMove(S, S.bm.giver));
  const cue = (card, word) => A(S.bm.giver, S.bm.stage === 'cue1' ? { type: 'cue', card, word } : { type: 'cue', word });
  const target = () => S.bm.cards[S.bm.pick];
  const near = (dc, dr) => { const t = target(); return Math.max(0, Math.min(15, Math.floor(t / 30) + dr)) * 30 + Math.max(0, Math.min(29, t % 30 + dc)); };
  const done = () => { S.events = []; };
  const fresh = ms => { if (S.bm.deadline) S.bm.deadline = later(ms); };
  function toEnd(names) {
    start({ names: names || N5, opts: { turns: 1 } });
    for (let r = 0; r < S.bm.rounds; r++) { bots(); tick(); bots(); tick(); if (S.phase !== 'play') break; tick(); }
    F.lobbyIn = 26000; done();
  }
  return {
    pallobby: () => { S.gameId = 'palette'; claimAll(N5); S.events = []; },
    pallobby10: () => { S.gameId = 'palette'; claimAll(N10); S.bmOpts = { turns: 1, cueSec: 90, guessSec: 30 }; S.events = []; },
    // Sofia gives cues: four cards (none picked / the second picked)
    palcueme: () => { start({ giver: 'Sofia' }); fresh(48000); done(); },
    // someone else is thinking
    palcuewait: () => { start({ giver: 'Chiara' }); fresh(40000); done(); },
    // Sofia guesses: the lens in the middle, nothing picked
    palguess: () => { start({ giver: 'Chiara' }); bc(); ['Lukas', 'Mateo'].forEach(n => A(n, Gm.botMove(S, n))); fresh(33000); done(); },
    palplaced: () => { start({ giver: 'Chiara' }); bc(); A('Sofia', { type: 'place', i: near(1, 0) }); A('Lukas', Gm.botMove(S, 'Lukas')); fresh(24000); done(); },
    palgiverwait: () => { start({ giver: 'Sofia' }); bc(); A('Lukas', Gm.botMove(S, 'Lukas')); A('Chiara', Gm.botMove(S, 'Chiara')); fresh(30000); done(); },
    // the beat: all four pawns in, every ✓ on screen
    palbeat: () => { start({ giver: 'Chiara' }); bc(); A('Sofia', { type: 'place', i: near(1, 1) }); bots(); S.bm.beatEnd = later(60000); done(); },
    // cue 2: the first pawns dropped; Sofia gives the second cue / waits for it
    palcue2me: () => { start({ giver: 'Sofia' }); bc(); bots(); tick(); fresh(50000); done(); },
    palcue2: () => { start({ giver: 'Chiara' }); bc(); A('Sofia', { type: 'place', i: near(2, -1) }); bots(); tick(); done(); fresh(45000); },
    palguess2: () => { start({ giver: 'Chiara' }); bc(); A('Sofia', { type: 'place', i: near(2, -1) }); bots(); tick(); bc(); A('Lukas', Gm.botMove(S, 'Lukas')); fresh(36000); done(); },
    // the reveal (frame, points); S.bm.stageAt pushed back to land mid-way or at the end
    palrevealme: () => { start({ giver: 'Chiara' }); bc(); A('Sofia', { type: 'place', i: near(1, 1) }); bots(); tick(); bc(); A('Sofia', { type: 'place', i: near(0, 0) }); bots(); done(); tick(); S.bm.deadline = later(60000); },
    palrevealmid: () => { start({ giver: 'Chiara' }); bc(); A('Sofia', { type: 'place', i: near(1, 1) }); bots(); tick(); bc(); A('Sofia', { type: 'place', i: near(2, 0) }); bots(); done(); tick(); S.bm.stageAt = Date.now() - 1750; S.bm.deadline = later(60000); },
    palrevealend: () => { start({ giver: 'Chiara' }); bc(); A('Sofia', { type: 'place', i: near(1, 1) }); bots(); tick(); bc(); A('Sofia', { type: 'place', i: near(0, 0) }); bots(); done(); tick(); S.bm.stageAt = Date.now() - 6500; S.bm.deadline = later(60000); },
    palrevealgiver: () => { start({ giver: 'Sofia' }); bc(); bots(); tick(); bc(); bots(); done(); tick(); S.bm.stageAt = Date.now() - 6500; S.bm.deadline = later(60000); },
    palmid: () => { start({ seed: 5 }); for (let r = 0; r < 3; r++) { bots(); tick(); bots(); tick(); tick(); } setGiver('Erik'); bc(); A('Sofia', { type: 'place', i: 200 }); bots(['Sofia']); fresh(30000); done(); },
    palmax: () => { start({ names: N10, giver: 'Lukas' }); bc(); A('Sofia', { type: 'place', i: near(1, 1) }); bots(); tick(); fresh(30000); done(); },
    // the beat after the guess clock ran out (Sofia never placed): "Time's up!"
    paltimeout: () => { start({ giver: 'Chiara' }); bc(); bots(['Sofia']); tick(); S.bm.beatEnd = later(60000); done(); },
    palmaxguess2: () => { start({ names: N10, giver: 'Lukas' }); bc(); bots(); tick(); bc(); bots(['Sofia', 'Nadia', 'Kofi']); fresh(30000); done(); },
    palmaxreveal: () => { start({ names: N10, giver: 'Lukas' }); bc(); bots(); tick(); bc(); bots(); done(); tick(); S.bm.stageAt = Date.now() - 7000; S.bm.deadline = later(60000); },
    palmin: () => { start({ names: N3, giver: 'Erik' }); bc(); fresh(40000); done(); },
    palend: () => toEnd(),
    palend10: () => toEnd(N10),
    palend3: () => toEnd(N3),
    // the recording: a fresh game, Sofia + 3 bots, one cue turn each
    palrec: () => { start({ names: ['Sofia', 'Lukas', 'Erik', 'Chiara'], seed: 21, opts: { turns: 1, cueSec: 60, guessSec: 45 } }); done(); }
  };
});
