/* Called It! harness rigs (scene calleditrec is the recording). Sofia is the phone (seat c0). Every state is reached with real
   engine moves: the bots (and Sofia, played as a bot) move until the state we want shows up, trying seeds until one fits.
   The clock of a stage is wound (hold) so the shot shows a running chip; beats are held so their moment stays on screen. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N5 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo'];
  const N7 = N5.concat(['Chloé', 'Maximilian']);
  const N4 = ['Sofia', 'Lukas', 'Amara', 'Erik'];
  const N3 = ['Sofia', 'Lukas', 'Amara'];
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('ci scene:', n, JSON.stringify(m), e); };
  const g = () => S.ci;
  const done = () => { S.events = []; };
  const tk = () => { if (g().beat) g().beat.until = Date.now(); g().deadline = Date.now(); Gm.tick(S, Date.now()); };
  const hold = ms => { g().deadline = later(ms || 60000); if (g().beat) g().beat.until = g().deadline; };
  const holdBeat = () => { g().beat.at = later(30000); g().beat.until = later(60000); g().deadline = g().beat.until; }; // a beat that stays at its first frame
  const me = () => S.players.find(p => p.name === ME);
  let claimed = '';
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 7); S.gameId = 'calledit';
    const nm = o.names || N5; if (claimed !== nm.join()) { claimAll(nm); claimed = nm.join(); }
    S.phase = 'lobby'; S.ciOpts = Object.assign({ length: 'classic', callSec: 20, playSec: 20 }, o.opts || {}); Gm.start(S);
  }
  // move the game on (bots for everyone, Sofia too unless skipMe) until pred() holds
  function run(pred, o) {
    o = o || {};
    for (let i = 0; i < 4000; i++) {
      if (pred()) return true;
      if (S.phase !== 'play') return false;
      const need = Gm.needed(S);
      if (!need.length) { tk(); continue; }
      const n = need.find(x => !(o.skipMe && x === ME)); if (!n) return false;
      const m = Gm.botMove(S, n); if (!m) { tk(); continue; } A(n, m);
    }
    return false;
  }
  // try seeds until the state shows up
  function seek(o, pred) { for (let k = 0; k < 300; k++) { start(Object.assign({}, o, { seed: (o.seed || 7) + k })); if (run(pred, o)) return true; } console.warn('ci scene: state not found'); return false; }
  const stg = s => S.phase === 'play' && g().stage === s && !g().beat;
  const inRound = r => g().r === r;
  const myTurn = () => stg('play') && S.players[g().turn].name === ME;
  const led = () => (g().trick.length ? g().trick[0].c.s : null);
  const hasLed = () => me().hand.some(c => c.s === led());
  const callStage = (r, o) => seek(o || {}, () => inRound(r) && stg('call'));
  // everyone but skip calls what the bots would
  function callOthers(skip) { (Gm.needed(S) || []).filter(n => (skip || []).indexOf(n) < 0).forEach(n => A(n, Gm.botMove(S, n))); }
  function callAs(f) { S.players.filter(p => p.dealt && p.bid == null).forEach((p, i) => A(p.name, { type: 'call', n: f(p, i) })); }
  return {
    cilobby: () => { S.gameId = 'calledit'; claimAll(N5); done(); },
    cilobby7: () => { S.gameId = 'calledit'; claimAll(N7); S.ciOpts = { length: 'long', callSec: 30, playSec: 15 }; done(); },
    cideal: () => { seek({}, () => inRound(3) && g().stage === 'deal'); hold(1500); done(); },
    // the call: the picker, a lean, called and waiting, the last ✓, the reveal
    cicall: () => { callStage(3); callOthers([ME, 'Erik', 'Mateo']); hold(14000); done(); },
    cicallpick: () => { callStage(3); callOthers([ME, 'Erik', 'Mateo']); A(ME, { type: 'lean', n: 2 }); hold(12000); done(); },
    cicalled: () => { callStage(3); callOthers(['Erik']); hold(9000); done(); },
    cicallbeat: () => { callStage(3); callOthers(); holdBeat(); done(); },
    cireveal: () => { callStage(3); callAs((p, i) => [2, 1, 1, 2, 0][i % 5]); tk(); hold(2400); done(); },
    cirevealunder: () => { callStage(3); callAs((p, i) => [1, 0, 1, 0, 0][i % 5]); tk(); hold(2400); done(); },
    // the play: my lead, follow suit (some cards dim), void with trumps, a card lifted, someone else's turn
    cilead: () => { seek({}, () => inRound(4) && myTurn() && !g().trick.length && me().hand.length >= 4); hold(15000); done(); },
    cifollow: () => { seek({}, () => inRound(4) && myTurn() && g().trick.length >= 2 && hasLed() && me().hand.filter(c => c.s === led()).length < me().hand.length - 1); hold(13000); done(); },
    cifree: () => { seek({}, () => g().r >= 3 && myTurn() && g().trick.length >= 1 && !hasLed() && me().hand.some(c => c.s === g().trump) && led() !== g().trump); hold(11000); done(); },
    ciwait: () => { seek({}, () => inRound(4) && stg('play') && g().trick.length === 2 && S.players[g().turn].name !== ME && g().trickNo >= 1); hold(16000); done(); },
    citrick: () => { seek({}, () => inRound(4) && g().beat && g().beat.then === 'trick' && g().last.cards.some(x => x.c.s === g().trump && x.c.s !== g().last.cards[0].c.s)); holdBeat(); done(); },
    cilast: () => { seek({}, () => inRound(4) && myTurn() && g().trickNo === g().n - 1 && g().trick.length >= 1); hold(9000); done(); },
    // a live move from the row (window.__ciNext): the last card of a trick puts its winner one over the call → the Over! sticker
    ciover: () => {
      const CI = window.CalledIt;
      seek({}, () => {
        if (!stg('play') || g().r < 2) return false;
        const inN = S.players.filter(p => p.dealt).length, who = S.players[g().turn];
        if (g().trick.length !== inN - 1 || who.name === ME) return false;
        const m = Gm.botMove(S, who.name), c = who.hand.find(x => x.id === m.id);
        const w = CI.trickWinner(g().trick.concat([{ who: who.name, c }]), g().trump), wp = S.players.find(p => p.name === w.who);
        if (wp.won !== wp.bid || wp.name === ME) return false;
        window.__ciNext = { name: who.name, move: m }; return true;
      });
      hold(15000); done();
    },
    // the round board: hits, misses, a snapped streak
    ciscore: () => { seek({}, () => stg('score') && g().r >= 3 && g().res.rows.some(r => r.snapped >= 2) && g().res.rows.some(r => r.hit)); hold(14000); done(); },
    ciscoreend: () => { seek({}, () => stg('score') && g().r >= 3 && g().res.rows.some(r => r.snapped >= 2) && g().res.rows.some(r => r.hit)); g().stageAt = Date.now() - 5000; hold(9000); done(); },
    ciscorewait: () => { seek({}, () => stg('score') && g().r >= 2); A(ME, { type: 'ready' }); A('Lukas', { type: 'ready' }); g().stageAt = Date.now() - 6000; hold(7000); done(); },
    ciend: () => { seek({}, () => S.phase === 'over'); g().stageAt = Date.now() - 9000; F.lobbyIn = 26000; done(); },
    ciendfresh: () => { seek({}, () => S.phase === 'over'); F.lobbyIn = 29000; done(); },
    // the edges: 7 players (long names), the long peak of 7 cards, 3 players
    ci7call: () => { seek({ names: N7 }, () => inRound(4) && stg('call')); callOthers([ME, 'Chloé', 'Maximilian']); A(ME, { type: 'lean', n: 1 }); hold(15000); done(); },
    ci7play: () => { seek({ names: N7 }, () => inRound(4) && myTurn() && g().trick.length >= 4 && hasLed()); hold(12000); done(); },
    ci7wait: () => { seek({ names: N7 }, () => inRound(3) && stg('play') && g().trick.length === 6 && S.players[g().turn].name !== ME); hold(12000); done(); },
    ci7trick: () => { seek({ names: N7 }, () => inRound(4) && g().beat && g().beat.then === 'trick'); holdBeat(); done(); },
    ci7score: () => { seek({ names: N7 }, () => stg('score') && g().r >= 3 && g().res.rows.some(r => r.hit)); g().stageAt = Date.now() - 5000; hold(9000); done(); },
    ci7end: () => { seek({ names: N7 }, () => S.phase === 'over'); g().stageAt = Date.now() - 9000; F.lobbyIn = 26000; done(); },
    cipeak: () => { seek({ names: N7, opts: { length: 'long' } }, () => g().n === 7 && myTurn() && g().trick.length >= 1); hold(12000); done(); },
    cipeakcall: () => { seek({ names: N7, opts: { length: 'long' } }, () => g().n === 7 && stg('call')); callOthers([ME, 'Erik']); A(ME, { type: 'lean', n: 3 }); hold(16000); done(); },
    ci3play: () => { seek({ names: N3 }, () => inRound(4) && myTurn() && g().trick.length >= 1); hold(12000); done(); },
    ci3call: () => { seek({ names: N3 }, () => inRound(2) && stg('call')); callOthers([ME]); hold(15000); done(); },
    cioffclock: () => { seek({ opts: { callSec: 0, playSec: 0 } }, () => inRound(3) && myTurn()); done(); },
    // the recording: a fresh 4-player game; the bots and Sofia's phone play it through
    calleditrec: () => { start({ names: N4, seed: 5 }); done(); }
  };
});
