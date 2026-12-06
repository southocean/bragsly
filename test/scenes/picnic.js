/* Picnic Pass harness rigs (scene picnicrec is the recording). Seat order: Sofia (the phone, c0), Lukas, Erik, Amara, Mateo,
   Chloé, Jonas, Priya. In round 1 the hands go left: Sofia passes to Lukas (her gull's target) and gets Priya's / the last
   seat's hand. Every state is reached with real engine moves; a few hands are nudged (a card's kind swapped) so the moment
   we want is on the table. window.__pcGo() plays the scene's last move live (rows call it), so the reveal's gull flies. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N8 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo', 'Chloé', 'Jonas', 'Priya'];
  const N4 = N8.slice(0, 4), N2 = ['Sofia', 'Lukas'], N5 = N8.slice(0, 5);
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('pc scene:', n, JSON.stringify(m), e); };
  const g = () => S.pc;
  const done = () => { S.events = []; };
  const tk = () => { g().deadline = Date.now(); if (g().beat) g().beat.until = Date.now(); Gm.tick(S, Date.now()); };
  const hold = ms => { g().deadline = later(ms || 60000); if (g().beat) g().beat.until = g().deadline; };
  const ago = ms => { g().stageAt = Date.now() - ms; hold(60000); };
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 7); S.gameId = 'picnic'; claimAll(o.names || N4);
    S.pcOpts = Object.assign({ pickSec: 30 }, o.opts || {}); Gm.start(S);
  }
  const bots = skip => S.players.forEach(p => { if ((skip || []).indexOf(p.name) >= 0 || g().picks[p.name] != null) return; const m = Gm.botMove(S, p.name); if (m) A(p.name, m); });
  const turn = () => { bots(); tk(); tk(); };                                   // everyone picks, the reveal, the hands move on
  const toTurn = (o, n) => { start(o); tk(); for (let i = 1; i < n; i++) turn(); }; // the pick of turn n of round 1
  const round = () => { for (let guard = 0; guard < 20 && g().stage !== 'tally'; guard++) { if (g().stage === 'intro') tk(); else turn(); } };
  const handK = (n, k) => g().hands[n].find(c => c.k === k);
  // make sure player n holds a card of kind k (the first card that is not already one becomes it)
  const give = (n, k, avoid) => { const h = g().hands[n]; let c = handK(n, k); if (!c) { c = h.find(x => (avoid || []).indexOf(x.k) < 0 && x.k !== k) || h[0]; c.k = k; } return c; };
  const pick = (n, k) => A(n, { type: 'pick', id: give(n, k).id });
  const live = f => { window.__pcGo = () => { f(); F.broadcast(); }; };
  const later2 = (ms, f) => setTimeout(() => { f(); F.broadcast(); }, ms);
  // a steal set up and played live: the thief's gull, the victim's lobster; the rest pick like bots
  function steal(o, thief, victim, n) {
    toTurn(o, n || 3); give(thief, 'gull'); give(victim, 'lobster', ['gull']);
    bots([thief, victim]); hold(19000); done();
    live(() => { pick(victim, 'lobster'); pick(thief, 'gull'); later2(800, tk); });
  }
  function toEnd(o) { start(o); for (let r = 0; r < 3; r++) { round(); tk(); } tk(); F.lobbyIn = 26000; }
  return {
    pclobby: () => { S.gameId = 'picnic'; claimAll(N4); done(); },
    pclobby8: () => { S.gameId = 'picnic'; claimAll(N8); S.pcOpts = { pickSec: 45 }; done(); },
    pcintro: () => { start(); hold(); done(); },
    pcintro2: () => { start(); round(); tk(); hold(); done(); },
    // the first pick: Lukas and Amara are in; Sofia has not lifted a card yet
    pcpick: () => { toTurn({}, 1); bots(['Sofia', 'Erik']); hold(22000); done(); },
    pcmark: () => { toTurn({}, 1); bots(['Sofia', 'Erik']); const c = g().hands.Sofia.find(x => x.k !== 'gull'); A('Sofia', { type: 'mark', id: c.id }); hold(17000); done(); },
    pcpicked: () => { toTurn({}, 2); bots(['Erik', 'Mateo', 'Amara']); A('Amara', Gm.botMove(S, 'Amara')); hold(12000); done(); },
    pcurgent: () => { toTurn({}, 2); bots(['Sofia', 'Erik']); hold(4200); done(); },
    // holding a gull from the second pick: the hand Lukas picks from shows above mine
    pcgull: () => { toTurn({}, 3); give('Sofia', 'gull'); bots(['Sofia', 'Lukas']); hold(20000); done(); },
    pcgull1: () => { toTurn({}, 1); give('Sofia', 'gull'); hold(25000); done(); },
    pcbeat: () => { toTurn({}, 2); bots(); hold(); done(); },
    pclast: () => { toTurn({}, window.Picnic.HAND[4]); hold(); done(); },          // the last turn: one card left, it drops in
    // reveals, played live by the row (window.__pcGo): Sofia's gull, a gull on Sofia, two gulls
    pcsteal: () => steal({}, 'Sofia', 'Lukas'),
    pcrobbed: () => steal({}, 'Amara', 'Sofia'),
    pcsquawk: () => { toTurn({}, 3); give('Sofia', 'gull'); give('Lukas', 'gull'); bots(['Sofia', 'Lukas']); hold(14000); done();
      live(() => { pick('Lukas', 'gull'); pick('Sofia', 'gull'); later2(800, tk); }); },
    pcreveal: () => { toTurn({}, 2); bots(['Sofia']); hold(9000); done(); live(() => { A('Sofia', Gm.botMove(S, 'Sofia')); later2(800, tk); }); },
    // the clock runs out on Sofia: the bots' choice goes in for her ("Picked for you" on her row)
    pcauto: () => { toTurn({}, 2); bots(['Sofia']); hold(2000); done(); live(() => { tk(); later2(800, () => { if (g().stage !== 'reveal') tk(); if (g().stage === 'reveal') hold(8000); }); }); },   // the reveal holds, so pc28 shows it
    pcrevealed: () => { toTurn({}, 3); give('Amara', 'gull'); give('Sofia', 'mackerel', ['gull']); bots(['Sofia', 'Amara']); pick('Sofia', 'mackerel'); pick('Amara', 'gull'); tk(); ago(2400); done(); },
    // tallies
    pctally: () => { start(); round(); done(); },
    pctallyend: () => { start(); round(); A('Lukas', { type: 'ready' }); A('Erik', { type: 'ready' }); ago(5200); g().deadline = later(4800); done(); },
    pctallyme: () => { start(); round(); A('Sofia', { type: 'ready' }); A('Erik', { type: 'ready' }); ago(5200); g().deadline = later(3800); done(); },
    pcfinal: () => { start(); for (let r = 0; r < 3; r++) { round(); tk(); } hold(5000); done(); },
    pcfinalend: () => { start(); for (let r = 0; r < 3; r++) { round(); tk(); } ago(3500); g().deadline = later(3000); done(); },
    pcend: () => { toEnd(); g().stageAt = Date.now() - 9000; done(); },
    pcendfresh: () => { toEnd(); done(); },
    // the edges: 8 players (two crates, 7 cards), 2 players (10 cards, five a row), 5 players
    pc8pick: () => { toTurn({ names: N8 }, 4); bots(['Sofia', 'Erik', 'Chloé', 'Priya']); hold(21000); done(); },
    pc8gull: () => { toTurn({ names: N8 }, 3); give('Sofia', 'gull'); bots(['Sofia', 'Lukas', 'Jonas']); hold(18000); done(); },
    pc8steal: () => steal({ names: N8 }, 'Mateo', 'Chloé', 4),
    pc8robbed: () => steal({ names: N8 }, 'Priya', 'Sofia', 4),
    pc8tally: () => { start({ names: N8 }); round(); ago(5200); done(); },
    pc8final: () => { start({ names: N8 }); for (let r = 0; r < 3; r++) { round(); tk(); } ago(3500); done(); },
    pc8end: () => { toEnd({ names: N8 }); g().stageAt = Date.now() - 9000; done(); },
    pc8intro: () => { start({ names: N8 }); hold(); done(); },
    pc2pick: () => { toTurn({ names: N2 }, 2); hold(24000); done(); },
    pc2end: () => { toEnd({ names: N2 }); g().stageAt = Date.now() - 9000; done(); },
    pc5pick: () => { toTurn({ names: N5 }, 3); bots(['Sofia', 'Erik']); hold(16000); done(); },
    pcround2: () => { start({ names: N5 }); round(); tk(); tk(); for (let i = 1; i < 3; i++) turn(); give('Sofia', 'gull'); bots(['Sofia', 'Amara']); hold(20000); done(); },
    pcnoclock: () => { toTurn({ opts: { pickSec: 0 } }, 2); bots(['Sofia', 'Erik']); done(); },
    pcleft: () => { toTurn({ names: N5 }, 2); Gm.kick(S, 'Mateo'); bots(['Sofia', 'Erik']); hold(18000); done(); },
    // the recording: a fresh 4-player game, the bots and Sofia's phone play it through
    picnicrec: () => { start({ seed: 5 }); done(); }
  };
});
