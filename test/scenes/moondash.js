/* Moon Dash harness rigs (scene moondashrec is the recording). Sofia is the phone (seat c0). The earlier launches are flown by
   the real bots (a fixed seed), then the launch on screen is laid out row by row so the shots are stable; every crate is
   rebuilt without the cells on the row, so the odds stay honest. A reveal is real: the picks go in, the count locks, and
   the cells that should come up are put on top of the crates. A stage that should stay on screen is held. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N3 = ['Sofia', 'Lukas', 'Amara'];
  const N5 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo'];
  const N8 = N5.concat(['Chloé', 'Noah', 'Maximilian']);
  const MD = () => window.MoonDash;
  const g = () => S.md;
  const now = () => Date.now();
  const done = () => { S.events = []; };
  const A = (n, m) => { const e = Gm.act(S, n, m, now()); if (e) console.warn('md scene:', n, JSON.stringify(m), e); };
  const tk = () => { if (g().beat) g().beat.until = now(); g().deadline = now(); Gm.tick(S, now()); };
  const hold = ms => { g().deadline = later(ms || 60000); };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function start(names, o) {
    o = o || {}; Math.random = seeded(o.seed || 11); S.gameId = 'moondash';
    claimAll(names || N5); S.phase = 'lobby'; S.mdOpts = Object.assign({ goal: 400, countSec: 10 }, o.opts || {}); Gm.start(S); done();
  }
  // fly with the bots until the launch `round` lifts off (or the game ends); tilt: someone banks a little extra each launch
  function fly(stop, tilt) {
    let tilted = 0;
    for (let i = 0; i < 8000 && S.phase === 'play'; i++) {
      const G = g();
      if (stop && stop(G)) return;
      if (G.beat) { tk(); continue; }
      if (G.stage === 'count') { let moved = false; S.players.forEach(p => { const m = MD().botMove(S, p.name); if (m) { A(p.name, m); moved = true; } }); if (!moved) tk(); continue; }
      if (G.stage === 'result') {
        if (tilt && tilted !== G.round) { tilted = G.round; G.totals[tilt] += 26; const h = G.hist[G.hist.length - 1]; if (h) { h.gain[tilt] += 26; h.totals[tilt] = G.totals[tilt]; } }
        S.players.forEach(p => { if (!p.gone && G.ready.indexOf(p.name) < 0) A(p.name, { type: 'next' }); });
        continue;
      }
      tk();
    }
  }
  const playTo = round => fly(G => G.round >= round && G.stage === 'flip' && G.last && G.last.lift);
  // lay out a rocket: nums, then o = { boost, sling, chute, st, fizzV, spent, gotcha }
  function lay(name, nums, o) {
    o = o || {}; const G = g(), r = G.rows[name];
    Object.assign(r, { nums: nums.slice(), boost: o.boost || 0, sling: !!o.sling, chute: !!o.chute, st: o.st || 'fly', fizzV: o.fizzV || null, why: null,
      gotcha: o.gotcha || 0, spent: !!o.spent, jinxed: 0, kept: 0, lost: 0, cards: [] });
    r.n = nums.length + r.boost + (r.sling ? 1 : 0) + (r.chute ? 1 : 0) + (r.st === 'fizz' ? 1 : 0);
    if (r.st === 'fizz') { r.lost = MD().rawOf(r); r.kept = r.chute ? Math.floor(r.lost / 2) : 0; }
    r.score = MD().scoreOf(r);
    const c = shuffle(MD().buildCrate());
    const take = (k, v) => { const i = c.findIndex(x => x.k === k && (k !== 'n' || x.v === v)); if (i >= 0) c.splice(i, 1); };
    nums.forEach(v => take('n', v)); for (let i = 0; i < r.boost; i++) take('boost'); if (r.sling) take('sling'); if (r.chute) take('chute'); if (r.fizzV) take('n', r.fizzV);
    G.crates[name] = c;
  }
  // the next cells off a crate (the first listed comes up first), taken out of the crate where they are
  const C = (k, v) => ({ k, v });
  function onTop(name, ...cards) {
    const c = g().crates[name];
    cards.slice().reverse().forEach(x => { const i = c.findIndex(y => y.k === x.k && (x.k !== 'n' || y.v === x.v)); const card = i >= 0 ? c.splice(i, 1)[0] : { id: 900 + Math.floor(Math.random() * 9000), k: x.k, v: x.v }; c.push(card); });
  }
  // a count, open: nobody has picked
  function countAt(n, ms) { const G = g(); Object.assign(G, { stage: 'count', count: n, pick: {}, beat: null, last: null, stageAt: now() - 1500, deadline: later(ms || 7000) }); }
  // the picks go in, the count locks; then the reveal (held `ago` ms in)
  function pickAll(picks) { Object.keys(picks).forEach(n => { const p = picks[n]; A(n, p === 'burn' || p === 'coast' ? { type: p } : { type: 'jinx', to: p }); }); }
  const holdFlip = ago => { const G = g(); G.beat.at = now() - ago; G.beat.until = later(60000); G.deadline = G.beat.until; G.stageAt = G.beat.at; };
  function reveal(picks, ago) { pickAll(picks); tk(); holdFlip(ago == null ? 1000 : ago); done(); }
  // launch 3 at five: Lukas coasted, Erik fizzled (a gremlin, jinx ready), Amara flies with a Parachute, Mateo with a Slingshot
  function mid5(o) {
    start(N5, o); playTo(3);
    lay('Lukas', [9, 4, 11], { st: 'coast', boost: 1 });
    lay('Erik', [7, 2, 10], { st: 'fizz', fizzV: 10 });
    lay('Amara', [12, 6, 8], { chute: true });
    lay('Mateo', [5, 8, 3, 1], { sling: true });
    lay(ME, [8, 11, 6]);
    Object.assign(g().totals, { [ME]: 96, Lukas: 121, Erik: 74, Amara: 88, Mateo: 103 });
    countAt(3);
  }
  function mid8(o) {
    start(N8, o); playTo(3);
    lay('Lukas', [9, 4, 11], { st: 'coast', boost: 1 });
    lay('Erik', [7, 2, 10], { st: 'fizz', fizzV: 10 });
    lay('Amara', [12, 6, 8], { chute: true });
    lay('Mateo', [5, 8, 3, 1, 12], { sling: true, boost: 1 });
    lay('Chloé', [10, 7], { st: 'coast' });
    lay('Noah', [11, 6, 9, 3], { st: 'fizz', fizzV: 6, spent: true });
    lay('Maximilian', [6, 9]);
    lay(ME, [8, 11, 6]);
    Object.assign(g().totals, { [ME]: 96, Lukas: 121, Erik: 74, Amara: 88, Mateo: 103, Chloé: 112, Noah: 67, Maximilian: 131 });
    countAt(3);
  }
  // everyone still flying coasts (Erik waits), so the launch is scored the engine's way
  function resultOf(fn, o, extra, pre) {
    fn(o); if (pre) pre(); const G = g(), picks = {};
    G.order.forEach(n => { const r = G.rows[n]; if (r.st === 'fly') picks[n] = 'coast'; else if (r.st === 'fizz' && !r.spent) picks[n] = null; });
    Object.assign(picks, extra || {});
    pickAll(picks); tk(); tk();
  }
  function toEnd(names, seed, who) { start(names, { seed: seed || 4 }); fly(null, who); g().stageAt = now() - 3000; F.lobbyIn = 24000; done(); }
  return {
    mdlobby: () => { S.gameId = 'moondash'; claimAll(N5); S.mdOpts = { goal: 400, countSec: 10 }; done(); },
    mdlobby8: () => { S.gameId = 'moondash'; claimAll(N8); S.mdOpts = { goal: 550, countSec: 0 }; done(); },
    // launch 1 lifts off: every rocket's first cell (landed, and in the air)
    mdlift: () => { start(N5); holdFlip(1000); done(); },
    mdliftair: () => { start(N5); holdFlip(-4000); done(); },
    // count 3: burn or coast? Coast wears the clock
    mdcount: () => { mid5(); done(); },
    mdcount3: () => { start(N3); playTo(2); lay('Lukas', [3, 9, 12, 5], { boost: 1 }); lay('Amara', [4, 7], { st: 'coast' }); lay(ME, [2, 10]); countAt(2); done(); },
    mdcount8: () => { mid8(); done(); },
    mdcount2: () => { start(['Sofia', 'Lukas']); playTo(2); lay('Lukas', [12, 9, 10], { st: 'coast' }); lay(ME, [5, 7]); countAt(2); done(); },
    // I burned; Amara is in too: the ticks
    mdlocked: () => { mid5(); A(ME, { type: 'burn' }); A('Amara', { type: 'coast' }); done(); },
    // everyone is in: the lock beat
    mdlock: () => { mid5(); pickAll({ [ME]: 'burn', Amara: 'coast', Mateo: 'burn', Erik: null }); holdFlip(300); done(); },
    // I coasted: the rest still fly
    mdcoasted: () => { mid5(); lay(ME, [8, 11, 6], { st: 'coast' }); g().rows[ME].score = 25; A('Amara', { type: 'burn' }); done(); },
    // the reveal: I burn a 4, Mateo a 13, Amara coasts but Erik jinxed her: her forced cell is a 6. Gotcha!
    mdreveal: () => { mid5(); onTop(ME, C('n', 4)); onTop('Mateo', C('n', 13)); onTop('Amara', C('n', 6)); reveal({ [ME]: 'burn', Amara: 'coast', Mateo: 'burn', Erik: 'Amara' }); },
    // the same, in the air (before the cells land)
    mdair: () => { mid5(); onTop(ME, C('n', 4)); onTop('Mateo', C('n', 13)); onTop('Amara', C('n', 6)); reveal({ [ME]: 'burn', Amara: 'coast', Mateo: 'burn', Erik: 'Amara' }, -4000); },
    // my fizzle: a second 11
    mdfizz: () => { mid5(); onTop(ME, C('n', 11)); onTop('Mateo', C('n', 7)); reveal({ [ME]: 'burn', Amara: 'coast', Mateo: 'burn', Erik: null }); },
    // Erik jinxes me as I coast: my forced cell is an 8. Gotcha on me
    mdgotme: () => { mid5(); onTop(ME, C('n', 8)); reveal({ [ME]: 'coast', Amara: 'coast', Mateo: 'coast', Erik: ME }); },
    // Erik jinxes Mateo, who burns anyway: missed
    mdwhiff: () => { mid5(); onTop('Mateo', C('n', 9)); onTop(ME, C('n', 2)); reveal({ [ME]: 'burn', Amara: 'coast', Mateo: 'burn', Erik: 'Mateo' }); },
    // my Parachute keeps half
    mdchute: () => { mid5(); lay(ME, [8, 11, 6], { chute: true }); onTop(ME, C('n', 6)); reveal({ [ME]: 'burn', Amara: 'coast', Mateo: 'coast', Erik: null }); },
    // a Booster and a Slingshot land
    mdboost: () => { mid5(); lay('Mateo', [5, 8, 3, 1]); onTop(ME, C('boost')); onTop('Mateo', C('sling')); reveal({ [ME]: 'burn', Amara: 'coast', Mateo: 'burn', Erik: null }); },
    // I'm a gremlin: pick a rocket (nothing picked; Amara picked)
    mdgrem: () => { mid5(); lay(ME, [8, 11, 6], { st: 'fizz', fizzV: 6 }); done(); },
    mdgrem8: () => { mid8(); lay(ME, [8, 11, 6], { st: 'fizz', fizzV: 6 }); done(); },
    mdgremjx: () => { mid5(); lay(ME, [8, 11, 6], { st: 'fizz', fizzV: 6 }); A(ME, { type: 'jinx', to: 'Amara' }); done(); },
    // my jinx is spent: watch
    mdspent: () => { mid5(); lay(ME, [8, 11, 6], { st: 'fizz', fizzV: 6, spent: true, gotcha: 10 }); done(); },
    // the launch scored (Erik's jinx fizzled Amara: a Gotcha line)
    mdresult: () => { resultOf(mid5, null, { Erik: 'Amara' }, () => onTop('Amara', C('n', 6))); hold(12000); ['Lukas', 'Erik'].forEach(n => A(n, { type: 'next' })); done(); },
    mdresult8: () => { resultOf(mid8); hold(12000); ['Lukas', 'Erik', 'Noah'].forEach(n => A(n, { type: 'next' })); done(); },
    mdresultready: () => { resultOf(mid5); hold(9000); ['Lukas', 'Erik', ME].forEach(n => A(n, { type: 'next' })); done(); },
    // a tie past the Moon
    mdtie: () => { mid5(); Object.assign(g().totals, { Lukas: 380, [ME]: 384, Mateo: 250, Amara: 301, Erik: 292 }); resultOf(() => {}); hold(12000); done(); },
    // a player who left mid-launch
    mdleft: () => { mid5(); Gm.kick(S, 'Mateo'); done(); },
    // the ends
    mdend: () => { toEnd(N5, 4, ME); },
    mdendlost: () => { toEnd(N5, 6, 'Mateo'); },
    mdend8: () => { toEnd(N8, 9, 'Chloé'); },
    mdend2: () => { toEnd(['Sofia', 'Lukas'], 3, 'Lukas'); },
    // the recording: a short game that fits a TV take (about 5–6 minutes): four seats, the Moon at 250, the 6 s count clock
    moondashrec: () => { start(N5.slice(0, 4), { seed: 5, opts: { goal: 250, countSec: 6 } }); }
  };
});
