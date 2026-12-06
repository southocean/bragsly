/* Spin Cycle harness rigs (scene spinrec is the recording). Sofia is the phone (seat c0). Baskets are dealt from a seeded
   deck and then set where a shot needs particular cards; every move after that is a real engine move, and a stage that
   should stay on screen is held (its deadline pushed out). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N5 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo'];
  const N8 = N5.concat(['Chloé', 'Maximilian', 'Ingrid']);
  const N2 = ['Sofia', 'Lukas'];
  const N3 = ['Sofia', 'Lukas', 'Amara'];
  const X = () => window.SpinCycle;
  const g = () => S.sc;
  const now = () => Date.now();
  const done = () => { S.events = []; };
  const P = n => S.players.find(p => p.name === n);
  const A = (n, m) => { const e = Gm.act(S, n, m, now()); if (e) console.warn('sc scene:', n, JSON.stringify(m), e); return e; };
  const hold = ms => { g().deadline = later(ms || 60000); };
  let claimed = '';
  function start(names, o) {
    o = o || {}; names = names || N5; Math.random = seeded(o.seed || 21); S.gameId = 'spin';
    if (claimed !== names.join()) { claimAll(names); claimed = names.join(); }
    S.phase = 'lobby'; S.scOpts = Object.assign({ hands: 2, turnSec: 20, pileOn: 1 }, o.opts || {}); Gm.start(S);
  }
  // the table in a known spot: the top card (and a few under it), the load, and some baskets; everyone else keeps a dealt basket
  function table(topCards, hands, o) {
    o = o || {};
    const all = X().newDeck(), used = new Set(topCards.concat(...Object.values(hands)));
    S.players.forEach(p => {
      if (hands[p.name]) { p.hand = X().sortHand(hands[p.name]); return; }
      const want = o.counts && o.counts[p.name] != null ? o.counts[p.name] : p.hand.length;
      const pick = all.filter(c => !used.has(c)).slice(0, want); pick.forEach(c => used.add(c)); p.hand = X().sortHand(pick);
    });
    g().pile = topCards.slice(); g().deck = all.filter(c => !used.has(c)).slice(0, o.deck || 31);
    const tp = topCards[topCards.length - 1]; g().color = o.color || X().loadOf(tp) || 'o';
    g().pending = o.pending || 0; g().pendBy = o.pendBy || []; g().drew = null; g().dir = o.dir || 1;
  }
  function turnOf(n, ms) { const g0 = g(); g0.stage = 'turn'; g0.turn = S.players.findIndex(p => p.name === n); g0.drew = null; g0.stageAt = now() - 1200; g0.deadline = later(ms || 14000); }
  const UNDER = ['t-tee-2', 'v-dress-1', 'o-jeans-2'];
  const MYHAND = ['o-sock-2', 'o-hoodie-1', 't-sock-1', 'v-undies-1', 'x-bleach-1', 'w-out-1'];   // six, like everyone's deal
  // a whole bot game from the start to the end (for the end screens): bots play every seat
  function botGame(names, o) {
    start(names, o);
    for (let i = 0; i < 20000 && S.phase === 'play'; i++) {
      const need = Gm.needed(S);
      if (!need.length) { g().deadline = now(); Gm.tick(S, now()); continue; }
      need.forEach(n => { if (S.phase === 'play' && Gm.needed(S).indexOf(n) >= 0) { const m = Gm.botMove(S, n); if (m) A(n, m); } });
    }
    g().stageAt = now() - 9000; F.lobbyIn = 24000; done();
  }
  // play bot moves until a hand ends with someone else out, then stop on the 'out' or the board
  function toHandEnd(names, o) {
    start(names, o);
    table(UNDER.concat(['o-sock-1']), { Lukas: ['o-tee-1'], [ME]: MYHAND.slice(0, 5), Erik: ['t-heap-1', 'v-tee-2', 'k-sock-1'] });
    turnOf('Lukas'); A('Lukas', { type: 'play', card: 'o-tee-1' });
  }
  return {
    sclobby: () => { S.gameId = 'spin'; claimAll(N5); claimed = ''; done(); },
    sclobby8: () => { S.gameId = 'spin'; claimAll(N8); claimed = ''; S.scOpts = { hands: 3, turnSec: 15, pileOn: 0 }; done(); },
    // my turn: four cards fit (orange, sock, the Bleach), the rest dim; the clock on Draw
    scturn: () => { start(); table(UNDER.concat(['o-sock-1']), { [ME]: MYHAND }); turnOf(ME); done(); },
    scturn2: () => { start(N2); table(UNDER.concat(['o-sock-1']), { [ME]: MYHAND, Lukas: null }); turnOf(ME); done(); },
    scturn3: () => { start(N3); table(UNDER.concat(['o-sock-1']), { [ME]: MYHAND }); turnOf(ME); done(); },
    scturn8: () => { start(N8); table(UNDER.concat(['o-sock-1']), { [ME]: MYHAND }, { counts: { Erik: 1, Ingrid: 2 } }); turnOf(ME); done(); },
    // someone else's turn: Lukas is up, Erik is on his last card
    scwait: () => { start(); table(UNDER.concat(['t-dress-2']), { [ME]: MYHAND }, { counts: { Erik: 1 } }); turnOf('Lukas', 16000); done(); },
    scwait8: () => { start(N8); table(UNDER.concat(['t-dress-2']), { [ME]: MYHAND }, { counts: { Erik: 1, Chloé: 11 }, dir: -1 }); turnOf('Maximilian', 16000); done(); },
    // a wild set the load: violet behind the glass, the Bleach on top
    scwild: () => { start(); table(UNDER.concat(['x-bleach-2']), { [ME]: MYHAND }, { color: 'v' }); turnOf(ME); done(); },
    // I drew a card that fits: put it down or keep it
    scdrew: () => { start(); table(UNDER.concat(['t-tee-1']), { [ME]: ['o-sock-2', 'v-undies-1', 'k-jeans-1', 'w-dress-1'] }); turnOf(ME); g().deck.push('t-jeans-1'); A(ME, { type: 'draw' }); hold(7000); g().stageAt = now() - 800; done(); },
    // a pile on me: take 6, or pile on with my Heap
    scpileme: () => { start(); table(UNDER.concat(['o-heap-1']), { [ME]: ['t-heap-1', 'o-hoodie-1', 'v-undies-1', 'k-jeans-1'], Mateo: ['o-heap-2'] }, { pending: 3, pendBy: ['Mateo'] });
      turnOf(ME); g().pending = 6; g().pendBy = ['Lukas', 'Mateo']; g().pile.push('v-heap-1'); g().color = 'v'; done(); },
    // a pile on Lukas, seen from my phone
    scpile: () => { start(); table(UNDER.concat(['x-over-1']), { [ME]: MYHAND }, { color: 't', pending: 8, pendBy: ['Mateo', ME] }); turnOf('Lukas', 15000); done(); },
    // the Spin: Lukas spun; Erik and Amara have passed; my least useful card is lifted for me
    scspin: () => { start(); table(UNDER.concat(['o-sock-1']), { [ME]: MYHAND, Lukas: ['o-spin-1', 'v-tee-1', 'k-dress-1', 't-tee-1'] }); turnOf('Lukas'); A('Lukas', { type: 'play', card: 'o-spin-1' }); ['Erik', 'Amara'].forEach(n => A(n, { type: 'pass', card: P(n).hand[0] })); hold(11000); g().stageAt = now() - 4000; done(); },
    scspin8: () => { start(N8); table(UNDER.concat(['o-sock-1']), { [ME]: MYHAND, Lukas: ['o-spin-1', 'v-tee-1', 'k-dress-1', 't-tee-1'] }); turnOf('Lukas'); A('Lukas', { type: 'play', card: 'o-spin-1' }); ['Erik', 'Amara', 'Chloé', 'Ingrid'].forEach(n => A(n, { type: 'pass', card: P(n).hand[0] })); hold(11000); done(); },
    // I passed: waiting for the others
    scspun: () => { start(); table(UNDER.concat(['o-sock-1']), { [ME]: MYHAND, Lukas: ['o-spin-1', 'v-tee-1', 'k-dress-1', 't-tee-1'] }); turnOf('Lukas'); A('Lukas', { type: 'play', card: 'o-spin-1' }); [ME, 'Erik', 'Amara'].forEach(n => A(n, { type: 'pass', card: n === ME ? 'w-out-1' : P(n).hand[0] })); hold(9000); done(); },
    // the tumble: everyone's card moves one seat (I gave the Out of Order to Mateo, got a teal tee from Lukas)
    sctumble: () => { start(); table(UNDER.concat(['o-sock-1']), { [ME]: MYHAND, Lukas: ['o-spin-1', 'v-tee-1', 'k-dress-1', 't-tee-1'] }); turnOf('Lukas'); A('Lukas', { type: 'play', card: 'o-spin-1' });
      S.players.forEach(p => A(p.name, { type: 'pass', card: p.name === ME ? 'w-out-1' : p.name === 'Lukas' ? 't-tee-1' : p.hand[0] })); g().deadline = now(); Gm.tick(S, now()); hold(1800); done(); },
    // a long basket: 16 cards, swipe sideways
    sclong: () => { start(); table(UNDER.concat(['o-sock-1']), { [ME]: MYHAND.concat(['w-sock-1', 'w-tee-1', 'o-dress-1', 't-jeans-1', 't-hoodie-2', 'v-sock-2', 'v-spin-1', 'k-undies-1', 'k-heap-1']) }); turnOf(ME); done(); },
    // I pick a load for my Bleach (the steps lift it)
    scpick: () => { start(); table(UNDER.concat(['o-sock-1']), { [ME]: MYHAND }); turnOf(ME); done(); },
    // Lukas goes out: the winning card lands, "Empty!" on his seat
    scout: () => { toHandEnd(); hold(3000); g().stageAt = now() - 500; done(); },
    // the hand's board: Lukas emptied his basket, everyone's leftovers, the totals; Erik is ready
    scboard: () => { toHandEnd(); g().deadline = now(); Gm.tick(S, now()); A('Erik', { type: 'ready' }); hold(20000); g().stageAt = now() - 3000; done(); },
    scboard8: () => { toHandEnd(N8); g().deadline = now(); Gm.tick(S, now()); ['Erik', 'Chloé', 'Ingrid'].forEach(n => A(n, { type: 'ready' })); hold(20000); g().stageAt = now() - 3000; done(); },
    scboardwait: () => { toHandEnd(); g().deadline = now(); Gm.tick(S, now()); [ME, 'Erik'].forEach(n => A(n, { type: 'ready' })); hold(14000); g().stageAt = now() - 3000; done(); },
    // the end of a whole game played by bots
    scend: () => botGame(N5, { seed: 4 }),
    scend8: () => botGame(N8, { seed: 9, opts: { hands: 3 } }),
    scend2: () => botGame(N2, { seed: 3 }),
    // the recording: a fresh 4-seat game, Sofia and three bots (record.mjs plays everyone through the real engine)
    spinrec: () => { start(['Sofia', 'Lukas', 'Amara', 'Erik'], { seed: 5, opts: { hands: 1, turnSec: 20 } }); }
  };
});
