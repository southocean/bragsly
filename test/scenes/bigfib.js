/* Big Fib harness rigs (scene bigfibrec is the recording). Seat order: Sofia (the phone, c0), Lukas, Erik, Amara, Mateo,
   Chloé, Jonas, Priya. Every state is reached with real engine moves; the dice are set after the roll so the moment we want
   is on the table (who holds what, whether the claim is true). window.__bfGo() plays the scene's next move live (rows call
   it), so the Liar! sticker, the lost die and the shinies fly. A reveal shot at a given moment uses ago(ms). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N8 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo', 'Chloé', 'Jonas', 'Priya'];
  const N4 = N8.slice(0, 4), N2 = ['Sofia', 'Lukas'], N5 = N8.slice(0, 5), N6 = N8.slice(0, 6);
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('bf scene:', n, JSON.stringify(m), e); };
  const g = () => S.bf;
  const done = () => { S.events = []; };
  const tk = () => { g().deadline = Date.now(); if (g().beat) g().beat.until = Date.now(); Gm.tick(S, Date.now()); };
  const hold = ms => { g().deadline = later(ms || 60000); if (g().beat) g().beat.until = g().deadline; };
  const ago = ms => { g().stageAt = Date.now() - ms; hold(60000); };
  const live = f => { window.__bfGo = () => { f(); F.broadcast(); }; };
  // a fresh game: o.first opens round 1 (default Sofia); o.dice sets the lids after the roll
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 11); S.gameId = 'bigfib'; claimAll(o.names || N4);
    S.bfOpts = Object.assign({ turnSec: 30, hints: 'on' }, o.opts || {}); Gm.start(S);
    const G = g(); G.start = o.first == null ? 0 : o.first; G.turn = G.start;
    const lr = S.log[S.log.length - 1]; if (lr && lr.p) lr.p.name = S.players[G.turn].name;
    if (o.dice) setDice(o.dice);
  }
  function setDice(map) { Object.keys(map).forEach(n => { g().dice[n] = map[n].slice().sort((a, b) => a - b); }); }
  const bid = (n, c, f) => A(n, { type: 'bid', n: c, f });
  const call = n => A(n, { type: 'call' });
  const side = (n, pick) => A(n, { type: 'side', pick });
  const bots = skip => g().side.forEach(n => { if ((skip || []).indexOf(n) >= 0 || g().sides[n]) return; const m = Gm.botMove(S, n); if (m) A(n, m); });
  function playOut() { for (let i = 0; i < 4000 && S.phase === 'play'; i++) { const need = Gm.needed(S); if (need.length) need.forEach(n => { const m = Gm.botMove(S, n); if (m) A(n, m); }); else tk(); } }

  // 4 players, 5 dice each (20 in the alley). Sofia holds two 4s and a moon.
  const D4 = { Sofia: [4, 4, 1, 6, 2], Lukas: [3, 5, 5, 1, 2], Erik: [6, 6, 4, 3, 2], Amara: [5, 2, 2, 3, 6] };
  // the round so far: Sofia 2×4, Lukas 3×4, Erik 3×5 (Amara to play)
  function round4(o) { start(Object.assign({ dice: D4 }, o || {})); tk(); bid('Sofia', 2, 4); bid('Lukas', 3, 4); bid('Erik', 3, 5); }
  // … Amara 4×5, Sofia 5×5, Lukas 7×5, and Erik calls Liar! on Lukas (there are five: 3 + 1 and the moon on Sofia's lid)
  function called4(o) { round4(o); bid('Amara', 4, 5); bid('Sofia', 5, 5); bid('Lukas', 7, 5); call('Erik'); }
  // Sofia calls Liar! on Amara's 4×5, and it's true (five 5s): Lukas and Erik pick a side
  function sofiaCalls(o) { round4(o); bid('Amara', 4, 5); call('Sofia'); }
  function toEnd(o) { start(o); playOut(); g().stageAt = Date.now() - 9000; F.lobbyIn = 26000; }
  const D8 = { Sofia: [4, 1, 6], Lukas: [3, 4, 2], Erik: [6, 6, 1], Amara: [5, 2, 4], Mateo: [4, 3, 3], Chloé: [2, 5, 1], Jonas: [6, 4, 5], Priya: [3, 3, 2] };
  function round8() { start({ names: N8, dice: D8 }); tk(); bid('Sofia', 3, 4); bid('Lukas', 4, 4); bid('Erik', 4, 6); bid('Amara', 5, 4); bid('Mateo', 6, 4); bid('Chloé', 6, 5); }
  const D2 = { Sofia: [4, 4, 1, 6, 2, 3], Lukas: [3, 5, 5, 1, 2, 6] };
  return {
    bflobby: () => { S.gameId = 'bigfib'; claimAll(N4); done(); },
    bflobby8: () => { S.gameId = 'bigfib'; claimAll(N8); S.bfOpts = { turnSec: 45, hints: 'on' }; done(); },
    bfroll: () => { start({ dice: D4 }); ago(300); g().deadline = later(1500); done(); },
    bfopen: () => { start({ dice: D4 }); tk(); hold(24000); done(); },
    bfwait: () => { round4(); hold(18000); done(); },
    bfmine: () => { round4(); bid('Amara', 4, 5); hold(22000); done(); },
    bfurgent: () => { round4(); bid('Amara', 4, 5); hold(4200); done(); },
    bfnoclock: () => { round4({ opts: { turnSec: 0 } }); bid('Amara', 4, 5); done(); },
    bfnohint: () => { round4({ opts: { hints: 'off' } }); hold(18000); done(); },
    bfcall: () => { round4(); bid('Amara', 4, 5); bid('Sofia', 5, 5); bid('Lukas', 7, 5); hold(16000); done(); live(() => call('Erik')); },
    bfside: () => { called4(); side('Amara', 'back'); hold(5600); done(); },
    bfsided: () => { called4(); side('Sofia', 'doubt'); hold(4800); done(); },
    bfsidewait: () => { sofiaCalls(); side('Lukas', 'doubt'); hold(5000); done(); },
    bfbeat: () => { called4(); side('Amara', 'back'); side('Sofia', 'doubt'); hold(); done(); },
    // the reveal: Lukas claimed 7×5 and there are 5 (a big fib); Erik called; Sofia doubted (right), Amara backed (wrong)
    bfrevgo: () => { called4(); side('Amara', 'back'); side('Sofia', 'doubt'); hold(); done(); live(() => tk()); },
    // Sofia calls Liar! on Amara's 4×5, and it's true: Sofia loses a die (played live for the red edge)
    bfrevme: () => { sofiaCalls(); side('Lukas', 'doubt'); side('Erik', 'back'); hold(); done(); live(() => tk()); },
    // the top claim (every die, sixes): only Liar! is left, and the clock calls it
    bftop: () => { start({ names: N2, dice: D2 }); tk(); bid('Sofia', 4, 4); bid('Lukas', 12, 6); hold(19000); done(); },
    bf2mine: () => { start({ names: N2, dice: D2 }); tk(); bid('Sofia', 3, 4); bid('Lukas', 4, 5); hold(21000); done(); },
    bf2rev: () => { start({ names: N2, dice: D2 }); tk(); bid('Sofia', 3, 4); bid('Lukas', 5, 5); call('Sofia'); hold(); done(); live(() => tk()); },
    bf2end: () => { toEnd({ names: N2, seed: 4 }); done(); },
    bf5mine: () => { start({ names: N5, seed: 6 }); tk(); bid('Sofia', 2, 3); bid('Lukas', 3, 3); bid('Erik', 3, 6); bid('Amara', 4, 3); bid('Mateo', 4, 5); hold(20000); done(); },
    bf6side: () => { start({ names: N6, seed: 8 }); tk(); bid('Sofia', 3, 2); bid('Lukas', 4, 2); bid('Erik', 5, 2); call('Amara'); side('Mateo', 'back'); hold(5200); done(); },
    bf8wait: () => { round8(); hold(17000); done(); },
    bf8mine: () => { round8(); bid('Jonas', 7, 4); bid('Priya', 7, 5); hold(23000); done(); },
    bf8side: () => { round8(); bid('Jonas', 8, 4); call('Priya'); side('Lukas', 'back'); side('Erik', 'doubt'); side('Mateo', 'back'); hold(4400); done(); },
    bf8rev: () => { round8(); bid('Jonas', 8, 4); call('Priya'); ['Lukas', 'Erik', 'Amara', 'Mateo', 'Chloé'].forEach((n, i) => side(n, i % 2 ? 'doubt' : 'back')); side('Sofia', 'back'); hold(); done(); live(() => tk()); },
    bf8end: () => { toEnd({ names: N8, seed: 3 }); done(); },
    bfend: () => { toEnd({ seed: 9 }); done(); },
    bfleft: () => { start({ names: N5, seed: 6 }); tk(); bid('Sofia', 2, 3); Gm.kick(S, 'Mateo'); bid('Lukas', 3, 3); hold(18000); done(); },
    // the recording: a fresh 4-player game; the bots and Sofia's phone play it through
    bigfibrec: () => { start({ seed: 5, first: 1 }); done(); }
  };
});
