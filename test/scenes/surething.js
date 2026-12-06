/* Sure Thing harness rigs (scene surethingrec is the recording). 6 players by default: Sofia Lukas Amara Erik Mateo Chloé
   (seat order; Sofia is the phone). Every state is reached with real engine moves; a chosen question can be swapped in
   while reading, and the clock of a timed stage is wound (stageAt) to see its middle or its end. The shooter loads the
   page ~1.7 s after the scene runs, so a reveal wound to -1300 ms is shot about 0.4 s in (scenes wind it to -800). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const N6 = ['Sofia', 'Lukas', 'Amara', 'Erik', 'Mateo', 'Chloé'];
  const N12 = N6.concat(['Jonas', 'Priya', 'Luca', 'Ingrid', 'Noor', 'Felix']);
  const N4 = N6.slice(0, 4), N2 = ['Sofia', 'Lukas'];
  const ST = () => window.SureThing;
  const g = () => S.qz;
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('qz scene:', n, JSON.stringify(m), e); };
  const done = () => { S.events = []; };
  const tk = () => { g().deadline = Date.now(); if (g().beat) g().beat.until = Date.now(); Gm.tick(S, Date.now()); };
  const hold = ms => { g().deadline = later(ms || 60000); if (g().beat) g().beat.until = g().deadline; };
  // the answer clock: ms left of the visible window
  const holdAsk = ms => { const T = (S.qzOpts.askSec || 15) * 1000; g().closeAt = later(ms); g().openAt = g().closeAt - T; g().deadline = g().closeAt + ST().GRACE_MS; };
  const holdRead = ms => { const q = ST().BY_ID[g().cur.id], tot = ST().readMs(q, g().idx === g().n - 1); g().deadline = later(ms); g().stageAt = g().deadline - tot; };
  const ago = ms => { g().stageAt = Date.now() - ms; hold(60000); };
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 7); S.gameId = 'surething'; claimAll(o.names || N6);
    S.qzOpts = Object.assign({ questions: 20, askSec: 15 }, o.opts || {}); Gm.start(S);
  }
  // swap in a question while reading (by id, or the first that matches a test), keeping the bots' plans sensible
  function useQ(test) {
    const B = ST().BANK, q = test === 'longest' ? B.slice().sort((a, b) => (b.text.length + Math.max(...b.opts.map(x => x.length)) * 2) - (a.text.length + Math.max(...a.opts.map(x => x.length)) * 2))[0] : typeof test === 'string' ? ST().BY_ID[test] : B.find(test);
    if (!q) return;
    const order = ST().orderOf(q), right = order.indexOf(0);
    g().cur = { id: q.id, cat: q.cat, d: q.d, order, right };
    Object.keys(g().bot).forEach(n => { const b = g().bot[n]; b.pick = b.know ? right : (right + 1 + (n.length % 3)) % 4; });
  }
  const live = () => S.players.filter(p => !p.gone).map(p => p.name);
  const right = () => g().cur.right, wrong = (k) => (g().cur.right + (k || 1)) % 4;
  // the bots decide their bets (skip: leave these alone)
  function bets(skip) { Gm.needed(S).filter(n => (skip || []).indexOf(n) < 0).forEach(n => { const m = Gm.botMove(S, n); if (m) A(n, m); }); }
  function answers(skip) { live().filter(n => (skip || []).indexOf(n) < 0 && !(n in g().ans)).forEach(n => { const m = Gm.botMove(S, n); if (m) A(n, m); }); }
  // one whole question, from read to the next read (or the board / the end)
  function playQ() { bets(); tk(); answers(); tk(); tk(); }
  function toRead(o) { start(o); tk(); if (o && o.q) useQ(o.q); }
  function toQ(i, o) { start(o); tk(); while (g().idx < i && S.phase === 'play') { if (g().stage === 'board') tk(); else playQ(); } if (g().stage === 'board') tk(); }
  function toAsk(o) { toRead(o); bets(['Sofia']); tk(); }
  function toReveal(o) {
    o = o || {}; toRead(o);
    if (o.sure) A('Sofia', { type: 'sure', on: true });
    if (o.lukasSure) A('Lukas', { type: 'sure', on: true });
    bets(['Sofia']); tk();
    if (o.pick !== 'none') A('Sofia', { type: 'answer', pick: o.pick === 'wrong' ? wrong() : right(), ms: o.ms || 2600 });
    if (o.allWrong) live().forEach((n, i) => { if (!(n in g().ans) && n !== 'Sofia') A(n, { type: 'answer', pick: wrong(1 + (i % 3)), ms: 3000 + i * 400 }); });
    // a spread of picks: some of the room falls for the wrong ones
    ['Erik', 'Chloé', 'Jonas', 'Noor', 'Luca'].forEach((n, i) => { if (live().indexOf(n) >= 0 && !(n in g().ans)) A(n, { type: 'answer', pick: wrong(1 + (i % 3)), ms: 3500 + i * 500 }); });
    answers(o.pick === 'none' ? ['Sofia'] : []); tk(); ago(o.at == null ? -800 : o.at); done();
  }
  function playAll() { for (let guard = 0; guard < 400 && S.phase === 'play'; guard++) { if (g().stage === 'read') bets(); else if (g().stage === 'ask') answers(); tk(); } F.lobbyIn = 26000; }
  return {
    qzlobby: () => { S.gameId = 'surething'; claimAll(N6); done(); },
    qzlobby12: () => { S.gameId = 'surething'; claimAll(N12); S.qzOpts = { questions: 25, askSec: 20 }; done(); },
    qzintro: () => { start(); hold(); done(); },
    // reading: the question alone, the empty frames; Lukas has bet
    qzread: () => { toRead({ q: 'geo12' }); A('Lukas', { type: 'sure', on: true }); holdRead(3400); done(); },
    qzreadarmed: () => { toRead({ q: 'geo12' }); A('Sofia', { type: 'sure', on: true }); A('Lukas', { type: 'sure', on: true }); A('Amara', { type: 'sure', on: true }); holdRead(2600); done(); },
    qzreadnone: () => { toRead({ q: 'geo12' }); g().tokens.Sofia = 0; holdRead(3000); done(); },
    // answering
    qzask: () => { toAsk({ q: 'geo12' }); A('Lukas', { type: 'answer', pick: right(), ms: 2100 }); A('Amara', { type: 'answer', pick: wrong(), ms: 2900 }); holdAsk(11400); done(); },
    qzasked: () => { toAsk({ q: 'geo12' }); A('Sofia', { type: 'answer', pick: right(), ms: 2400 }); A('Lukas', { type: 'answer', pick: right(), ms: 2100 }); A('Erik', { type: 'answer', pick: wrong(), ms: 3000 }); holdAsk(9200); done(); },
    qzasksure: () => { toRead({ q: 'geo12' }); A('Sofia', { type: 'sure', on: true }); A('Mateo', { type: 'sure', on: true }); bets(['Sofia', 'Mateo']); tk(); A('Lukas', { type: 'answer', pick: right(), ms: 2100 }); holdAsk(12600); done(); },
    qzasklate: () => { toAsk({ q: 'geo12' }); answers(['Sofia']); g().beat = null; holdAsk(3600); done(); },
    qzbeat: () => { toAsk({ q: 'geo12' }); A('Sofia', { type: 'answer', pick: right(), ms: 2400 }); answers(); hold(); done(); },
    qzlong: () => { toAsk({ q: 'longest', names: N12 }); A('Lukas', { type: 'answer', pick: right(), ms: 2100 }); A('Priya', { type: 'answer', pick: right(), ms: 2600 }); holdAsk(10400); done(); },
    qznum: () => { toAsk({ q: q => q.opts.every(x => /^\d/.test(x)) && q.text.length < 70 }); holdAsk(12000); done(); },
    // the reveal, at each beat (0.4 s: the answer is coming; 1.4 s: lit; 2.6 s: points; 4.8 s: the swing)
    qzrev0: () => toReveal({ q: 'geo12', at: -800 }),
    qzrev1: () => toReveal({ q: 'geo12', at: 300 }),
    qzrev2: () => toReveal({ q: 'geo12', at: 1500, lukasSure: true }),
    qzrev3: () => toReveal({ q: 'geo12', at: 3500 }),
    qzrevwrong: () => toReveal({ q: 'geo12', at: 1500, pick: 'wrong' }),
    qzrevnone: () => toReveal({ q: 'geo12', at: 1500, pick: 'none' }),
    qzrevsure: () => toReveal({ q: 'geo12', at: 1500, sure: true, ms: 1700 }),
    qzrevburnt: () => toReveal({ q: 'geo12', at: 1500, sure: true, pick: 'wrong' }),
    qzrevnobody: () => toReveal({ q: 'geo12', at: 1500, pick: 'wrong', allWrong: true }),
    qzrevlate: () => { toQ(3); A('Sofia', { type: 'sure', on: true }); bets(['Sofia']); tk(); A('Sofia', { type: 'answer', pick: right(), ms: 1900 }); answers(); tk(); ago(300); done(); },
    // the Final (10 questions: the 10th)
    qzfinal: () => { toQ(9, { opts: { questions: 10 } }); A('Lukas', { type: 'sure', on: true }); holdRead(5200); done(); },
    qzfinalask: () => { toQ(9, { opts: { questions: 10 } }); A('Sofia', { type: 'sure', on: true }); bets(['Sofia']); tk(); holdAsk(12000); done(); },
    qzfinalrev: () => { toQ(9, { opts: { questions: 10 } }); A('Sofia', { type: 'sure', on: true }); bets(['Sofia']); tk(); A('Sofia', { type: 'answer', pick: right(), ms: 2200 }); answers(); tk(); ago(1500); done(); },
    // the board after round 1: the gains pop, then the rows slide
    qzboard: () => { start(); tk(); for (let i = 0; i < 5; i++) playQ(); g().stageAt = Date.now() + 1200; g().deadline = g().stageAt + ST().BOARD_MS; done(); },
    qzboardmid: () => { start(); tk(); for (let i = 0; i < 5; i++) playQ(); g().stageAt = Date.now() + 200; g().deadline = g().stageAt + ST().BOARD_MS; done(); },
    qzboardend: () => { start(); tk(); for (let i = 0; i < 5; i++) playQ(); g().stageAt = Date.now() - 1200; g().deadline = g().stageAt + ST().BOARD_MS; done(); },
    qzboard12: () => { start({ names: N12 }); tk(); for (let i = 0; i < 5; i++) playQ(); g().stageAt = Date.now() - 1200; g().deadline = g().stageAt + ST().BOARD_MS; done(); },
    // the end
    qzend: () => { start(); playAll(); done(); },
    qzend12: () => { start({ names: N12 }); playAll(); done(); },
    qzend2: () => { start({ names: N2, opts: { questions: 10 } }); playAll(); done(); },
    qzendhost: () => { start({ names: N4 }); tk(); for (let i = 0; i < 7; i++) playQ(); A('Sofia', { type: 'endgame' }); F.lobbyIn = 26000; done(); },
    // the edges: 12 players, 2 players
    qz12read: () => { toRead({ names: N12, q: 'geo12' }); ['Lukas', 'Priya', 'Felix', 'Noor'].forEach(n => A(n, { type: 'sure', on: true })); holdRead(3200); done(); },
    qz12ask: () => { toAsk({ names: N12, q: 'geo12' }); answers(['Sofia', 'Jonas', 'Ingrid', 'Felix']); holdAsk(8200); done(); },
    qz12rev: () => toReveal({ names: N12, q: 'geo12', at: 1500, lukasSure: true }),
    qz12rev3: () => { toQ(4, { names: N12 }); bets(); tk(); answers(); tk(); ago(3500); done(); },
    qz2ask: () => { toAsk({ names: N2, q: 'geo12' }); A('Lukas', { type: 'answer', pick: right(), ms: 2100 }); holdAsk(10000); done(); },
    qz2rev: () => toReveal({ names: N2, q: 'geo12', at: 1500 }),
    // the recording: a fresh 4-player game; the bots and Sofia's phone play it through
    surethingrec: () => { start({ names: N4, seed: 5, opts: { questions: 10 } }); done(); } // a 10-question show (~4 min): two rounds, a board, the Final and the end
  };
});
