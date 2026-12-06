/* Pass the Pencil harness rigs (scene pencilrec is the recording). Sofia is the phone (seat c0). Every state is reached with
   real engine moves: the first pages are fixed prompts, drawings are the engine's own doodles (botDrawing), guesses the
   bots' guesses; a stage that should stay on screen is held (its deadline pushed out). At 6 the books have 5 pages. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N3 = ['Sofia', 'Lukas', 'Erik'];
  const N6 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo', 'Chloé'];
  const N10 = N6.concat(['Noah', 'Maximilian', 'Ines', 'Yusuf']);
  const PROMPTS = ['A cat stuck in a tree', 'A snowman on holiday', 'Grandma on a skateboard', 'A shark at the dentist', 'A dragon doing yoga',
    'A pirate who lost his ship', 'A robot walking a dog', 'The world’s smallest elephant', 'A haunted bicycle', 'A penguin at a job interview'];
  const g = () => S.pn;
  const E = () => window.Pencil;
  const now = () => Date.now();
  const done = () => { S.events = []; };
  const A = (n, m) => { const e = Gm.act(S, n, m, now()); if (e) console.warn('pn scene:', n, JSON.stringify(m), e); return e; };
  const tk = () => { g().deadline = now(); Gm.tick(S, now()); };
  const hold = ms => { g().deadline = later(ms || 60000); };
  const seat = n => g().order.indexOf(n);
  const bookOf = (n, k) => (seat(n) - k + g().n) % g().n;             // the book n works on at step k
  const isDone = (n, k) => !!g().sheets[bookOf(n, k)].steps[k];
  function start(names, o) {
    o = o || {}; Math.random = seeded(o.seed || 7); S.gameId = 'pencil';
    claimAll(names || N6); S.phase = 'lobby'; S.pnOpts = Object.assign({ dares: 'some', drawSec: 60, guessSec: 30, length: 'full' }, o.opts || {});
    Gm.start(S);
    g().dares = {};                                                     // the scenes place their own dares
    done();
  }
  // a dare on the book `owner` started, at step k
  const dare = (owner, k, d) => { if (!g().dares[k]) g().dares[k] = g().order.map(() => null); g().dares[k][seat(owner)] = d; };
  // one player's move at the current step
  function move(n) {
    if (isDone(n, g().k)) return;
    if (g().k === 0) { A(n, { type: 'write', text: PROMPTS[seat(n) % PROMPTS.length] }); return; }
    const m = Gm.botMove(S, n); if (m) A(n, m);
  }
  const stepAll = except => { S.players.forEach(p => { if (!p.gone && (!except || except.indexOf(p.name) < 0)) move(p.name); }); };
  // play every page before step k; the game then stands at the start of step k
  function toK(k, o) { o = o || {}; while (g().stage !== 'reveal' && g().k < k) { stepAll(o.skip && o.skip[g().k]); tk(); if (g().beat) tk(); } }
  const stageAgo = ms => { g().stageAt = now() - ms; };
  // the reveal: every page done; o.full: an owner whose book comes full circle
  function toReveal(names, o) {
    o = o || {}; start(names, o); (o.dares || []).forEach(x => dare(x[0], x[1], x[2]));
    toK(g().L - 1, o); stepAll(o.skip && o.skip[g().k]);
    if (o.full) { const sh = g().sheets[seat(o.full)]; sh.steps[g().L - 1].text = sh.steps[0].text; }
    if (!g().beat) tk(); tk();
  }
  // open the book `owner` at page p (−1 the cover, L the summary), ago ms in
  function open(owner, p, ago) {
    const rv = g().rv, j = seat(owner); rv.order = [j].concat(rv.order.filter(x => x !== j)); rv.ci = 0; rv.page = p; rv.stars = {}; rv.once = {};
    rv.pageAt = now() - (ago || 0); g().deadline = later(30000);
  }
  const starAll = (except, k) => { S.players.forEach(p => { if (except.indexOf(p.name) >= 0) return; const can = g().sheets[g().rv.order[0]].steps.map((st, i) => (st && st.by !== p.name && !st.auto ? i : -1)).filter(i => i >= 0 && i <= Math.min(g().rv.page, g().L - 1));
    if (can.length) A(p.name, { type: 'star', k: k != null && can.indexOf(k) >= 0 ? k : can[(seat(p.name) * 7) % can.length] }); }); };
  // the end: every book presented, with stars from the room
  function toEnd(names, o) {
    toReveal(names, o);
    for (let i = 0; i < 400 && S.phase === 'play'; i++) { if (g().rv.page >= 2) S.players.forEach(p => { const m = Gm.botMove(S, p.name); if (m) A(p.name, m); }); tk(); }
    if (g()) g().stageAt = now() - 12000; F.lobbyIn = 24000; done();
  }
  const draft = (n, prompt) => { g().drafts[n] = { d: E().botDrawing(prompt || 'cat', null).d }; };
  const DARES = ['oneline', 'five', 'mono', 'fat', 'tiny', 'upside', 'blind', 'lefty'];
  const sc = {
    pnlobby: () => { S.gameId = 'pencil'; claimAll(N6); done(); },
    pnlobby10: () => { S.gameId = 'pencil'; claimAll(N10); S.pnOpts = { dares: 'all', drawSec: 90, guessSec: 45, length: 'short' }; done(); },
    // page 1: write a prompt (Erik and Amara are in)
    pnwrite: () => { start(); ['Erik', 'Amara'].forEach(move); hold(40000); stageAgo(6000); done(); },
    pnwritesent: () => { start(); ['Erik', 'Amara', ME].forEach(move); hold(32000); stageAgo(14000); done(); },
    // page 2: draw the prompt I was handed (plain), blank and part-drawn; then sent
    pndraw: () => { start(); toK(1); ['Lukas'].forEach(move); hold(52000); stageAgo(3000); done(); },
    pndrawn: () => { start(); toK(1); draft(ME, 'snowman'); ['Lukas', 'Mateo'].forEach(move); hold(31000); stageAgo(30000); done(); },
    pndrawsent: () => { start(); toK(1); ['Lukas', 'Mateo', ME, 'Chloé'].forEach(move); hold(20000); stageAgo(40000); done(); },
    // page 3: guess the drawing I was handed; then sent
    pnguess: () => { start(); toK(2); ['Erik'].forEach(move); hold(26000); stageAgo(6000); done(); },
    pnguessin: () => { start(); toK(2); hold(30000); stageAgo(300); done(); },
    pnguesssent: () => { start(); toK(2); S.players.forEach(p => p.name !== 'Amara' && move(p.name)); hold(9000); stageAgo(22000); done(); },
    // the pass: everyone is in, the books slide on
    pnbeat: () => { start(); toK(1); stepAll(); g().beat = { at: now() - 200, until: later(60000) }; g().deadline = g().beat.until; done(); },
    // page 4 at 6: Mateo left (the fairy does his pages)
    pnleft: () => { start(); toK(3); Gm.kick(S, 'Mateo'); ['Lukas'].forEach(move); hold(40000); done(); },
    // the big screen during play at 3 and 10
    pndraw3: () => { start(N3); toK(1); ['Lukas'].forEach(move); hold(40000); done(); },
    pndraw10: () => { start(N10); toK(1); ['Lukas', 'Erik', 'Noah', 'Ines', 'Yusuf'].forEach(move); hold(40000); done(); },
    // the reveal: Lukas's book (cover, his prompt, a drawing with a dare finished and mid-replay), the summary
    pnrvcover: () => { toReveal(N6, { dares: [['Lukas', 3, 'five']] }); open('Lukas', -1, 800); done(); },
    pnrvtext: () => { toReveal(N6, { dares: [['Lukas', 3, 'five']] }); open('Lukas', 0, 3000); done(); },
    pnrvdraw: () => { toReveal(N6, { dares: [['Lukas', 3, 'five']] }); open('Lukas', 1, 7000); starAll([ME, 'Lukas']); done(); },
    pnrvdare: () => { toReveal(N6, { dares: [['Lukas', 3, 'five']] }); open('Lukas', 3, 7000); starAll(['Lukas']); done(); },
    pnrvreplay: () => { toReveal(N6, { dares: [['Lukas', 3, 'upside']] }); open('Lukas', 3, 1300); done(); },
    pnrvguess: () => { toReveal(N6, { dares: [['Lukas', 3, 'five']] }); open('Lukas', 2, 4000); A(ME, { type: 'star', k: 1 }); done(); },
    pnrvsum: () => { toReveal(N6, { dares: [['Lukas', 3, 'five']] }); open('Lukas', 3, 7000); starAll(['Lukas']); g().rv.page = 5; g().rv.pageAt = now() - 3000; done(); },
    // my own book: I present (Next wears the clock)
    pnrvme: () => { toReveal(N6, { dares: [[ME, 3, 'mono']] }); open(ME, 1, 7000); done(); },
    pnrvmesum: () => { toReveal(N6, { full: ME }); open(ME, 4, 7000); starAll([ME]); g().rv.page = 5; g().rv.pageAt = now() - 3000; done(); },
    // full circle: Erik's last guess is his own prompt
    pnrvfull: () => { toReveal(N6, { full: 'Erik' }); open('Erik', 4, 7000); starAll(['Erik']); g().rv.page = 5; g().rv.pageAt = now() - 2500; done(); },
    // the fairy's page: Mateo ran out of time on his guess (page 3 of Amara's book)
    pnrvauto: () => { toReveal(N6, { skip: { 2: ['Mateo'] } }); const who = g().order[(seat('Mateo') - 2 + 6) % 6]; open(who, 2, 4000); done(); },
    // the ends
    pnend: () => { toEnd(N6, { dares: [['Lukas', 3, 'five'], ['Amara', 1, 'blind']], full: 'Erik' }); },
    pnend3: () => { toEnd(N3, { seed: 3 }); },
    pnend10: () => { toEnd(N10, { seed: 9, opts: { length: 'short' } }); },
    // the recording: a fresh 6-seat game, Sofia and five bots (record.mjs plays everyone through the real engine)
    pencilrec: () => { start(N6, { seed: 5, opts: { drawSec: 45, guessSec: 30 } }); g().dares = {}; dare('Lukas', 3, 'five'); hold(25000); }
  };
  // every dare on my page (page 4 of Amara's book at 6 is mine: I draw step 3 of the book two seats before me)
  DARES.forEach(d => { sc['pndare' + d] = () => { start(); const owner = g().order[(seat(ME) - 3 + 6) % 6]; dare(owner, 3, d); toK(3); if (d === 'five') { g().drafts[ME] = { d: E().ink.encode(E().ink.decode(E().botDrawing('cat', null).d).slice(0, 3)) }; } hold(50000); stageAgo(4000); done(); }; });
  return sc;
});
