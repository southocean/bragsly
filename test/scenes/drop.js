/* Fox & Owl harness rigs (scene droprec is the recording). Sofia is the phone (seat c0). The rings, the handlers, the board
   and the key are fixed so the shots are stable: Fox = Sofia, Erik (handler), Mateo, Noah; Owl = Lukas (handler), Amara,
   Chloé, Ingrid. Fox's drops are sea and sky words, Owl's are music and garden words; ISLAND is the burn. Every state is
   reached with real engine moves; a stage that should stay on screen is held (its deadline pushed out). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N8 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo', 'Chloé', 'Noah', 'Ingrid'];
  const N10 = N8.concat(['Maximilian', 'Yusuf']);
  const N4 = ['Sofia', 'Lukas', 'Erik', 'Amara'];
  const TEAMS = {
    4: { fox: ['Sofia', 'Erik'], owl: ['Lukas', 'Amara'] },
    8: { fox: ['Sofia', 'Erik', 'Mateo', 'Noah'], owl: ['Lukas', 'Amara', 'Chloé', 'Ingrid'] },
    10: { fox: ['Sofia', 'Erik', 'Mateo', 'Noah', 'Maximilian'], owl: ['Lukas', 'Amara', 'Chloé', 'Ingrid', 'Yusuf'] }
  };
  // the board, in table order, and its key
  const BOARD = [['ANCHOR', 'fox'], ['PIANO', 'owl'], ['KNIFE', 'blank'], ['MOON', 'fox'], ['ROSE', 'owl'], ['TENT', 'blank'], ['WHALE', 'fox'], ['CHOIR', 'owl'],
    ['ISLAND', 'burn'], ['DRUM', 'owl'], ['COMET', 'fox'], ['GNOME', 'blank'], ['SHELL', 'fox'], ['SNAIL', 'owl'], ['LION', 'blank'], ['VIOLIN', 'owl'],
    ['OVEN', 'fox'], ['SCARF', 'owl'], ['TUNNEL', 'blank'], ['CRAB', 'fox']];
  const g = () => S.dd;
  const now = () => Date.now();
  const done = () => { S.events = []; };
  const A = (n, m) => { const e = Gm.act(S, n, m, now()); if (e) console.warn('dd scene:', n, JSON.stringify(m), e); };
  const tk = () => { g().deadline = now(); Gm.tick(S, now()); };
  const hold = ms => { g().deadline = later(ms || 60000); };
  const at = w => BOARD.findIndex(b => b[0] === w);
  // a fresh game with fixed rings, handlers and board; o.lead: Sofia is Fox's handler
  function start(names, o) {
    o = o || {}; names = names || N8; Math.random = seeded(o.seed || 7); S.gameId = 'drop';
    claimAll(names); S.phase = 'lobby'; S.ddOpts = Object.assign({ clueSec: 90 }, o.opts || {}); Gm.start(S);
    const T = JSON.parse(JSON.stringify(TEAMS[names.length] || TEAMS[8]));
    g().teams = T; g().lead = { fox: o.lead ? ME : 'Erik', owl: 'Lukas' }; g().starter = 'fox';
    g().words = BOARD.map(b => b[0]); g().key = BOARD.map(b => b[1]); g().open = BOARD.map(() => false); g().by = BOARD.map(() => null);
    done();
  }
  const lead = t => g().lead[t];
  const readyAll = () => { S.players.forEach(p => { if (g().ready.indexOf(p.name) < 0) A(p.name, { type: 'ready' }); }); if (g().beat) tk(); };
  const clue = (t, word, n) => A(lead(t), { type: 'clue', word, n });
  // both clues, the beat, the reveal: the first ring is on
  const round = (fc, oc) => { clue('fox', fc[0], fc[1]); clue('owl', oc[0], oc[1]); tk(); tk(); };
  const open = (n, w) => A(n, { type: 'open', i: at(w) });
  const pick = (n, w) => A(n, { type: 'pick', i: at(w) });
  const stop = n => A(n, { type: 'stop' });
  // round 1 (Fox first): Fox OCEAN 3 opens ANCHOR, WHALE and stops; Owl ORCHESTRA 2 opens PIANO, VIOLIN, DRUM (the extra)
  function round1() {
    round(['OCEAN', 3], ['ORCHESTRA', 2]);
    open('Mateo', 'ANCHOR'); open('Noah', 'WHALE'); stop('Mateo');
    open('Amara', 'PIANO'); open('Chloé', 'VIOLIN'); open('Ingrid', 'DRUM'); tk();
  }
  // round 2 (Owl first): Owl BLOOM 2 opens ROSE then TENT (a blank); Fox NIGHT 2 opens MOON, COMET and stops
  function round2() {
    round(['NIGHT', 2], ['BLOOM', 2]);
    open('Amara', 'ROSE'); open('Ingrid', 'TENT'); tk();
    open('Noah', 'MOON'); open('Mateo', 'COMET'); stop('Noah');
  }
  const toWrite = (names, o) => { start(names, o); readyAll(); };
  return {
    ddlobby: () => { S.gameId = 'drop'; claimAll(N8); done(); },
    ddlobby10: () => { S.gameId = 'drop'; claimAll(N10); S.ddOpts = { clueSec: 0 }; done(); },
    // the brief: three have said Got it
    ddbrief: () => { start(); ['Erik', 'Amara', 'Noah'].forEach(n => A(n, { type: 'ready' })); g().deadline = later(21000); done(); },
    ddbrieflead: () => { start(N8, { lead: true }); ['Erik', 'Amara'].forEach(n => A(n, { type: 'ready' })); g().deadline = later(24000); done(); },
    ddbrief4: () => { start(N4); A('Lukas', { type: 'ready' }); g().deadline = later(21000); done(); },
    ddbrief10: () => { start(N10); ['Erik', 'Amara', 'Noah', 'Yusuf', 'Ingrid'].forEach(n => A(n, { type: 'ready' })); g().deadline = later(16000); done(); },
    // the dispatch: Owl has sealed, Erik is writing (Sofia waits)
    ddwrite: () => { toWrite(); clue('owl', 'ORCHESTRA', 2); hold(52000); done(); },
    // I am Fox's handler: the key on the cards, the input
    ddwriteme: () => { toWrite(N8, { lead: true }); clue('owl', 'ORCHESTRA', 2); hold(61000); done(); },
    ddwriteme2: () => { toWrite(N8, { lead: true }); round1(); round2(); clue('owl', 'MELODY', 1); hold(47000); done(); },
    // I am Fox's handler and have sent: sealed, waiting for Owl
    ddwritesent: () => { toWrite(N8, { lead: true }); clue('fox', 'OCEAN', 3); hold(40000); done(); },
    // the reveal: both clues turn over
    ddreveal: () => { toWrite(); clue('fox', 'OCEAN', 3); clue('owl', 'ORCHESTRA', 2); tk(); hold(); g().stageAt = now() - 400; done(); },
    ddrevealtv: () => { toWrite(); clue('fox', 'OCEAN', 3); clue('owl', 'ORCHESTRA', 2); tk(); hold(); g().stageAt = now() + 1200; done(); },
    ddrevealhold: () => { toWrite(); clue('fox', 'OCEAN', 3); clue('owl', 'ORCHESTRA', 2); tk(); hold(); g().stageAt = now() - 2600; done(); },
    // Fox on turn: ANCHOR open, Noah and Mateo pin WHALE and SHELL (Sofia is an agent)
    ddguess: () => { toWrite(); round(['OCEAN', 3], ['ORCHESTRA', 2]);
      open('Mateo', 'ANCHOR'); pick('Noah', 'WHALE'); pick('Mateo', 'SHELL'); hold(41000); done(); },
    // the same turn on the handler's phone
    ddguesslead: () => { toWrite(N8, { lead: true }); round(['OCEAN', 3], ['ORCHESTRA', 2]);
      open('Mateo', 'ANCHOR'); pick('Noah', 'WHALE'); pick('Mateo', 'SHELL'); hold(41000); done(); },
    // Owl on turn, Sofia watches
    ddguessother: () => { toWrite(); round1(); round(['NIGHT', 2], ['BLOOM', 2]); open('Amara', 'ROSE'); pick('Ingrid', 'TENT'); hold(33000); done(); },
    // a blank: the redaction bar lands, the turn passes
    ddmiss: () => { toWrite(); round1(); round(['NIGHT', 2], ['BLOOM', 2]); open('Amara', 'ROSE'); open('Ingrid', 'TENT');
      g().beat.at = now() - 300; g().beat.until = later(60000); g().deadline = g().beat.until; },
    // the burn: Sofia opens ISLAND for Fox
    ddburn: () => { toWrite(); round1(); round2(); round(['WAVES', 2], ['MELODY', 1]); open('Sofia', 'ISLAND');
      g().beat.at = now() - 300; g().beat.until = later(60000); g().deadline = g().beat.until; },
    // round 3, writing: the log carries two clues a ring
    ddmid: () => { toWrite(); round1(); round2(); clue('owl', 'MELODY', 1); hold(47000); done(); },
    // round 3, Fox guessing, ten players
    dd10: () => { toWrite(N10); round1(); round2(); round(['WAVES', 2], ['MELODY', 1]); open('Maximilian', 'SHELL');
      pick('Noah', 'CRAB'); pick('Mateo', 'CRAB'); pick('Maximilian', 'OVEN'); hold(38000); done(); },
    // a player left: Noah's row struck
    ddleft: () => { toWrite(); round1(); round2(); round(['WAVES', 2], ['MELODY', 1]); pick('Noah', 'CRAB'); Gm.kick(S, 'Noah'); pick('Mateo', 'SHELL'); hold(38000); done(); },
    // the ends: Fox finds all seven; Owl wins on Fox's burn; a long game (12 clues) won by Owl
    ddendfox: () => { toWrite(); round1(); round2(); round(['WAVES', 3], ['MELODY', 1]); open('Mateo', 'SHELL'); open('Noah', 'CRAB'); open('Sofia', 'OVEN'); tk();
      g().stageAt = now() - 12000; F.lobbyIn = 24000; done(); },
    ddendburn: () => { toWrite(); round1(); round2(); round(['WAVES', 2], ['MELODY', 1]); open('Sofia', 'ISLAND'); tk(); g().stageAt = now() - 12000; F.lobbyIn = 24000; done(); },
    ddendlong: () => { toWrite(N10); round1(); round2();
      round(['STATUE', 1], ['WOOL', 1]); open('Mateo', 'GNOME'); tk(); open('Amara', 'SCARF'); stop('Chloé');
      round(['SAFARI', 1], ['SLOW', 1]); open('Yusuf', 'SNAIL'); stop('Amara'); open('Noah', 'LION'); tk();
      round(['CLAWS', 1], ['HYMN', 1]); open('Mateo', 'CRAB'); stop('Noah'); open('Chloé', 'CHOIR'); tk();
      g().stageAt = now() - 12000; F.lobbyIn = 24000; done(); },
    // the recording: a fresh 6-seat game, Sofia and five bots (record.mjs plays everyone through the real engine)
    droprec: () => { start(N8.slice(0, 6), { seed: 5, opts: { clueSec: 60 } }); g().teams = { fox: ['Sofia', 'Erik', 'Mateo'], owl: ['Lukas', 'Amara', 'Chloé'] }; g().deadline = later(25000); }
  };
});
