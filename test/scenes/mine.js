/* Mine! harness rigs (scene minerec is the recording). Sofia is the phone (seat c0). Every state is reached with real engine
   moves: discs are won by real taps (the match, worked out the way the phone does), the settle and the beats are ticked
   through, and a stage that should stay on screen is held (its deadline pushed out). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N5 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo'];
  const N10 = N5.concat(['Chloé', 'Maximilian', 'Ingrid', 'Noah', 'Yusuf']);
  const N2 = ['Sofia', 'Lukas'];
  const M = () => window.Mine;
  const g = () => S.mn;
  const done = () => { S.events = []; };
  let claimed = '';
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 11); S.gameId = 'mine';
    const nm = o.names || N5; if (claimed !== nm.join()) { claimAll(nm); claimed = nm.join(); }
    S.phase = 'lobby'; S.mnOpts = Object.assign({ rounds: 3, deck: 8, cardSec: 30, head: 1 }, o.opts || {}); Gm.start(S);
  }
  const now = () => Date.now();
  const tk = () => { if (g().deadline) g().deadline = now(); Gm.tick(S, now()); };
  const toRace = () => { for (let k = 0; k < 5 && g().stage !== 'race' && S.phase === 'play'; k++) tk(); };
  const target = n => (g().show ? g().show.card : g().hand[n]);
  const matchFor = n => M().SYMS[M().matchOf(g(), target(n), g().centre)];
  const wrongFor = n => M().SYMS[g().cards[target(n)].find(x => M().SYMS[x] !== matchFor(n))];
  // a tap lands after the flip and after the player's own head start (the engine drops a tap that comes before either)
  const tapAt = (n, ms) => Math.max(now(), g().flipAt + (g().head[n] || 0) + (ms == null ? 1500 : ms));
  const tap = (n, ms) => Gm.act(S, n, { type: 'tap', sym: matchFor(n), c: g().centre, ms: ms == null ? 1500 : ms }, tapAt(n, ms));
  // n wins the counter disc (a real tap, then the settle)
  function win(n) { toRace(); tap(n); if (g().stage === 'race') { g().settleAt = now() - 1; Gm.tick(S, now()); } }
  // play discs until pred(); pick(w) names the winner of the w-th disc played
  function play(pred, pick) { let w = 0; for (let i = 0; i < 3000 && S.phase === 'play' && !pred(); i++) { if (g().stage === 'race') win(pick(w++)); else tk(); } }
  const hold = ms => { g().deadline = later(ms || 60000); };
  const clockOn = ms => { g().cardEnd = later(ms || 22000); };
  // a lively mid-round table: wins spread round the table, Lukas a little ahead
  const spread = names => i => names[([1, 0, 2, 1, 3, 1, 4, 0, 2, 1, 3, 0][i % 12] + (names.length > 5 && (i >> 3) % 2 ? 5 : 0)) % names.length];
  function midRace(o) {
    o = o || {}; start(o); const nm = o.names || N5;
    play(() => g().stage === 'race' && g().idx >= (o.at || 6) && (o.show == null || !!g().show === o.show), o.pick || spread(nm));
    clockOn(o.clock); done();
  }
  window.__mnWin = () => { if (g().stage === 'race') { g().settleAt = now() - 1; Gm.tick(S, now()); } F.broadcast(); };
  return {
    mnlobby: () => { S.gameId = 'mine'; claimAll(N5); done(); },
    mnlobby10: () => { S.gameId = 'mine'; claimAll(N10); S.mnOpts = { rounds: 4, deck: 6, cardSec: 20, head: 0 }; done(); },
    mnintro: () => { start(); hold(2400); g().stageAt = now() - 600; done(); },
    mnrace: () => { midRace(); },
    mnrace2: () => { midRace({ names: N2, at: 5 }); },
    mnrace3: () => { midRace({ names: N5.slice(0, 3), at: 5 }); },
    mnrace4: () => { midRace({ names: N5.slice(0, 4), at: 5 }); },
    mnrace10: () => { midRace({ names: N10, at: 8 }); },
    mnwild: () => { start(); play(() => g().round === 3 && g().stage === 'race' && g().idx >= 4, spread(N5)); clockOn(); done(); },
    mneasy: () => { start({ opts: { deck: 6 } }); play(() => g().round === 2 && g().stage === 'race' && g().idx >= 3, spread(N5)); clockOn(); done(); },
    mnquick: () => { start({ opts: { deck: 5 } }); play(() => g().round === 1 && g().stage === 'race' && g().idx >= 4, spread(N5)); clockOn(); done(); },
    mnquick10: () => { start({ names: N10, opts: { deck: 5 } }); play(() => g().round === 2 && g().stage === 'race' && g().idx >= 15, spread(N10)); clockOn(); done(); },
    mnlobbyq: () => { S.gameId = 'mine'; claimAll(N5); S.mnOpts = { rounds: 3, deck: 5, cardSec: 30, head: 1 }; done(); },
    mneasy10: () => { start({ names: N10, opts: { deck: 6 } }); play(() => g().round === 3 && g().stage === 'race' && g().idx >= 2, spread(N10)); clockOn(); done(); },
    // I tapped right: my ✓, the symbol ringed, the settle still open; Erik is in too
    mngot: () => { midRace(); tap('Erik', 1700); tap(ME, 1600); g().settleAt = later(60000); done(); },
    // a wrong tap: frozen (the freeze is stretched so the shot catches it)
    mnmiss: () => { midRace(); Gm.act(S, ME, { type: 'tap', sym: wrongFor(ME), c: g().centre, ms: 900 }, tapAt(ME, 900)); g().frozen[ME] = later(20000); done(); },
    // the head start: I am well ahead, so my counter disc arrives under a chalk veil
    mnhead: () => { midRace({ pick: i => (i % 3 ? ME : 'Lukas'), at: 9 }); g().flipAt = later(2500); g().head[ME] = 900; done(); },
    // someone else carries a head start: "+0.6 s" on their seat
    mnheadtag: () => { midRace({ pick: i => (i % 4 ? 'Lukas' : 'Erik'), at: 9 }); done(); },
    // the win beat: the match glows on the counter disc and my own match shows dashed (stageAt ahead: the flight waits)
    mnwon: () => { midRace(); win('Lukas'); hold(); g().stageAt = later(30000); done(); },
    mnwonfly: () => { midRace(); win('Lukas'); hold(); done(); },
    mnwonme: () => { midRace(); win(ME); hold(); g().stageAt = later(30000); done(); },
    // live: a photo finish (Erik 40 ms behind Lukas), played from the row with window.__mnWin
    mnphoto: () => { midRace(); g().flipAt = now() - 2200; const hd = n => g().head[n] || 0; tap('Lukas', 1500); tap('Erik', 1540 + hd('Lukas') - hd('Erik')); g().settleAt = later(60000); done(); },
    // the Showdown: Lukas holds the crown; everyone matches his disc (mine shrinks to a chip)
    mnshow: () => { midRace({ pick: i => (i % 2 ? 'Lukas' : ['Erik', 'Amara', ME, 'Mateo'][(i >> 1) % 4]), at: 10, show: true }); done(); },
    mnshowme: () => { midRace({ pick: i => (i % 2 ? ME : ['Erik', 'Amara', 'Lukas', 'Mateo'][(i >> 1) % 4]), at: 10, show: true }); done(); },
    // live: I steal the Showdown (−1 on Lukas, the crown slides), from the row
    mnsteal: () => { midRace({ pick: i => (i % 2 ? 'Lukas' : ['Erik', 'Amara', 'Mateo'][(i >> 1) % 3]), at: 10, show: true }); g().flipAt = now() - 2000; tap(ME, 1300); g().settleAt = later(60000); done(); },
    mnshow10: () => { midRace({ names: N10, pick: i => (i % 2 ? 'Lukas' : N10[2 + (i >> 1) % 8]), at: 10, show: true }); done(); },
    // nobody found it: everyone's match shows on their own disc
    mnskip: () => { midRace(); g().cardEnd = now() - 1000; Gm.tick(S, now()); hold(); g().stageAt = now() - 300; done(); },
    // the board after round 1 / waiting for the others
    mnboard: () => { start(); play(() => g().stage === 'board', spread(N5)); hold(7000); g().stageAt = now() - 600; done(); },
    mnboardwait: () => { start(); play(() => g().stage === 'board', spread(N5)); Gm.act(S, ME, { type: 'ready' }, now()); Gm.act(S, 'Erik', { type: 'ready' }, now()); hold(5000); g().stageAt = now() - 4000; done(); },
    mnboard10: () => { start({ names: N10 }); play(() => g().stage === 'board', spread(N10)); hold(7000); g().stageAt = now() - 4000; done(); },
    mnend: () => { start(); play(() => S.phase === 'over', spread(N5)); g().stageAt = now() - 9000; F.lobbyIn = 26000; done(); },
    mnend10: () => { start({ names: N10 }); play(() => S.phase === 'over', spread(N10)); g().stageAt = now() - 9000; F.lobbyIn = 26000; done(); },
    mnend2: () => { start({ names: N2 }); play(() => S.phase === 'over', spread(N2)); g().stageAt = now() - 9000; F.lobbyIn = 26000; done(); },
    // the recording: a fresh game, Sofia and three bots; the engine's clock runs (bots tap at their planned moments)
    minerec: () => {
      Math.random = seeded(5); S.gameId = 'mine';
      claimAll(['Sofia', 'Lukas', 'Amara', 'Erik']);
      ['Lukas', 'Amara', 'Erik'].forEach((n, i) => { S.claims[n] = 'bot:' + (i + 1); });
      // a short film (~3 min): the quick deck (5 a disc, 20 discs a round), 2 rounds, quick hands all round. The bots' pace is
      // set here only (the page's copy of BOT and each seat's skill): a real game is untouched.
      S.phase = 'lobby'; S.mnOpts = { rounds: 2, deck: 5, cardSec: 30, head: 1 }; Gm.start(S);
      M().BOT.min = 1000;
      Object.assign(g().skill, { Sofia: 0.94, Lukas: 0.88, Amara: 0.98, Erik: 1.04 });
      // the big screen has no phone of its own: Sofia's seat is played by the engine there, like a bot
      if (new URLSearchParams(location.search).has('host')) S.away = { [ME]: true };
      // no ticker of its own: record.mjs ticks the engine (200 ms) and GEN_AUTO ticks it between moves
      done();
    }
  };
});
