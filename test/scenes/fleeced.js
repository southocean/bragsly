/* Fleeced harness rigs (scene fleecedrec is the recording). Sofia is the phone (seat c0). Roles are fixed so the shots are
   stable: Erik is a wolf (with Chloé from 8 players, and Yusuf at 11-12), Amara is the Sheepdog, Noah the Black Sheep
   (7+), everyone else a sheep. o.me: 'wolf' | 'dog' | 'black' swaps Sofia into that card. Every state is reached with real
   engine moves; a stage that should stay on screen is held (its deadline pushed out). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N5 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo'];
  const N7 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo', 'Chloé', 'Noah'];
  const N10 = N7.concat(['Maximilian', 'Ingrid', 'Yusuf']);
  const N12 = N10.concat(['Olivia', 'Bartholomew']);
  const g = () => S.fc;
  const now = () => Date.now();
  const done = () => { S.events = []; };
  const A = (n, m) => { const e = Gm.act(S, n, m, now()); if (e) console.warn('fc scene:', n, JSON.stringify(m), e); };
  const tk = () => { g().deadline = now(); Gm.tick(S, now()); };
  const hold = ms => { g().deadline = later(ms || 60000); };
  const ago = ms => { g().stageAt = now() - ms; };
  const alive = () => S.players.filter(p => p.alive).map(p => p.name);
  const here = () => S.players.filter(p => !p.gone).map(p => p.name);
  const wolf = n => g().roles[n] === 'wolf';
  function start(names, o) {
    o = o || {}; names = names || N7; Math.random = seeded(o.seed || 7); S.gameId = 'fleeced';
    claimAll(names); S.phase = 'lobby'; S.fcOpts = Object.assign({ talkSec: 90, black: 1 }, o.opts || {}); Gm.start(S);
    const n = names.length, wolves = ['Erik', 'Chloé', 'Yusuf'].slice(0, window.Fleeced.WOLVES[n]);
    const R = {}; names.forEach(x => { R[x] = 'sheep'; });
    wolves.forEach(x => { R[x] = 'wolf'; }); R.Amara = 'dog';
    if (window.Fleeced.DOGS[n] > 1) R.Lukas = 'dog';
    if (n >= 7 && S.fcOpts.black) R.Noah = 'black';
    if (o.me && o.me !== 'sheep') { const swap = Object.keys(R).find(x => R[x] === o.me && x !== ME); R[swap] = R[ME]; R[ME] = o.me; }
    g().roles = R;
    done();
  }
  const seeAll = () => { here().forEach(n => { if (g().seen.indexOf(n) < 0) A(n, { type: 'seen' }); }); if (g().beat) tk(); };
  // one night: picks = { name: target }; the rest choose the first living face that isn't them, a packmate or the victim
  function night(picks, keep) {
    picks = picks || {};
    const L = alive(), victim = Object.keys(picks).filter(wolf).map(x => picks[x])[0];
    here().sort((a, b) => L.indexOf(a) - L.indexOf(b)).forEach(n => {   // clouds first: the night never waits for them
      if (keep && keep.indexOf(n) >= 0) return;
      const t = picks[n] || (wolf(n) && victim && S.players.find(p => p.name === n).alive ? victim : L.find(x => x !== n && x !== victim && !(wolf(n) && wolf(x))));
      if (g().picks[n] == null) A(n, { type: 'choose', target: t });
    });
    if (!keep) while (g().stage === 'night') tk();
  }
  // a day: straight to the vote; votes = { name: target } (the rest vote for nobody in particular: no vote)
  function day(votes, keep) {
    while (g().stage === 'dawn' || g().stage === 'talk') tk();
    if (g().stage !== 'vote') return;
    Object.keys(votes || {}).forEach(n => A(n, { type: 'vote', target: votes[n] }));
    if (keep) return;
    while (g().stage === 'vote') tk();
  }
  const next = () => { while (g().stage === 'verdict') tk(); };
  // night 1 takes Lukas (a sheep); day 1 votes off Mateo (a sheep); night 2: the flock huddles round Sofia
  function midGame(names, o) {
    start(names, o); seeAll();
    night({ Erik: 'Lukas' });
    day({ Sofia: 'Erik', Amara: 'Erik', Erik: 'Mateo', Chloé: 'Mateo', Noah: 'Mateo', Mateo: 'Noah' }); next();
  }
  return {
    fclobby: () => { S.gameId = 'fleeced'; claimAll(N7); done(); },
    fclobby12: () => { S.gameId = 'fleeced'; claimAll(N12); S.fcOpts = { talkSec: 60, black: 0 }; done(); },
    // the deal: three have looked
    fcdeal: () => { start(); ['Erik', 'Amara', 'Noah'].forEach(n => A(n, { type: 'seen' })); hold(19000); done(); },
    fcdealwolf: () => { start(N10, { me: 'wolf' }); ['Erik', 'Amara'].forEach(n => A(n, { type: 'seen' })); hold(19000); done(); },
    fcdealdog: () => { start(N7, { me: 'dog' }); hold(19000); done(); },
    fcdealblack: () => { start(N7, { me: 'black' }); hold(19000); done(); },
    fcdeal12: () => { start(N12); ['Erik', 'Amara', 'Noah', 'Ingrid', 'Olivia'].forEach(n => A(n, { type: 'seen' })); hold(19000); done(); },
    fcdeal5: () => { start(N5); hold(21000); done(); },
    // night 1: some have chosen (nothing shows), I haven't
    fcnight: () => { start(); seeAll(); ['Erik', 'Amara', 'Noah'].forEach(n => A(n, { type: 'choose', target: n === 'Erik' ? 'Lukas' : 'Lukas' })); hold(21000); done(); },
    fcnightwolf: () => { start(N10, { me: 'wolf' }); seeAll(); A('Chloé', { type: 'choose', target: 'Lukas' }); hold(21000); done(); },
    fcnightdog: () => { midGame(N7, { me: 'dog' }); night({ Erik: 'Chloé' }, ['Sofia']); hold(18000); done(); },
    fcchosen: () => { start(); seeAll(); A(ME, { type: 'choose', target: 'Mateo' }); hold(14000); done(); },
    // a cloud at night (Sofia was taken in night 1)
    fcnightcloud: () => { start(); seeAll(); night({ Erik: ME }); day({ Amara: 'Mateo', Lukas: 'Mateo', Erik: 'Noah' }); next(); hold(20000); done(); },
    // dawn: taken (my card wiggles: something new on it) / huddled / quiet with a shadow
    fcdawntaken: () => { start(); seeAll(); night({ Erik: 'Lukas', Sofia: 'Mateo' }); hold(); ago(4000); done(); },
    fcdawntakenearly: () => { start(); seeAll(); night({ Erik: 'Lukas', Sofia: 'Mateo' }); hold(); ago(0); done(); },
    fcdawnclaw: () => { start(); seeAll(); night({ Erik: 'Lukas', Sofia: 'Mateo' }); hold(); ago(1300); done(); },
    fcdawnhuddle: () => { start(); seeAll(); night({ Erik: 'Mateo', Sofia: 'Mateo', Amara: 'Mateo', Lukas: 'Mateo' }); hold(); ago(3600); done(); },
    fcdawnquiet: () => { start(N10); seeAll(); night({ Erik: 'Lukas', Chloé: 'Lukas' }); day({}); next();
      // night 2: the wolves never choose (the clock runs out on them); Lukas (a cloud) casts the shadow on Noah
      night({ Lukas: 'Noah' }, ['Erik', 'Chloé']); tk(); hold(); ago(4000); done(); },
    // the day
    fctalk: () => { start(); seeAll(); night({ Erik: 'Lukas' }); tk(); ['Amara', 'Noah'].forEach(n => A(n, { type: 'ready' })); hold(62000); done(); },
    fcready: () => { start(); seeAll(); night({ Erik: 'Lukas' }); tk(); [ME, 'Amara'].forEach(n => A(n, { type: 'ready' })); hold(48000); done(); },
    fctalkcloud: () => { start(); seeAll(); night({ Erik: ME }); tk(); A('Amara', { type: 'ready' }); hold(55000); done(); },
    fcvote: () => { start(); seeAll(); night({ Erik: 'Lukas' }); day({ Amara: 'Erik', Noah: 'Mateo' }, true); hold(17000); done(); },
    fcvoted: () => { start(); seeAll(); night({ Erik: 'Lukas' }); day({ Sofia: 'Erik', Amara: 'Erik', Noah: 'Mateo' }, true); hold(11000); done(); },
    // the verdict: a wolf off / a sheep off / a tie / the Black Sheep off
    fcverdictwolf: () => { start(N10); seeAll(); night({ Erik: 'Lukas', Chloé: 'Lukas' }); day({ Sofia: 'Erik', Amara: 'Erik', Mateo: 'Erik', Ingrid: 'Erik', Erik: 'Mateo', Chloé: 'Mateo', Noah: 'Sofia' }); hold(); ago(3400); done(); },
    fcverdictearly: () => { start(N10); seeAll(); night({ Erik: 'Lukas', Chloé: 'Lukas' }); day({ Sofia: 'Erik', Amara: 'Erik', Mateo: 'Erik', Ingrid: 'Erik', Erik: 'Mateo', Chloé: 'Mateo', Noah: 'Sofia' }); hold(); ago(300); done(); },
    fcverdictsheep: () => { start(); seeAll(); night({ Erik: 'Lukas' }); day({ Sofia: 'Mateo', Amara: 'Mateo', Erik: 'Mateo', Noah: 'Erik', Chloé: 'Mateo' }); hold(); ago(3400); done(); },
    fcverdicttie: () => { start(); seeAll(); night({ Erik: 'Lukas' }); day({ Sofia: 'Erik', Amara: 'Erik', Erik: 'Mateo', Noah: 'Mateo', Mateo: 'Chloé' }); hold(); ago(3400); done(); },
    fcverdictblack: () => { start(); seeAll(); night({ Erik: 'Lukas' }); day({ Sofia: 'Noah', Amara: 'Noah', Erik: 'Noah', Mateo: 'Noah', Noah: 'Erik' }); hold(); ago(3400); done(); },
    // the middle of a game: two nights and a day on the record
    fcmid: () => { midGame(); night({ Erik: ME, Amara: ME, Chloé: ME }); tk(); hold(70000); done(); },
    fcmid12: () => { midGame(N12); night({ Erik: 'Olivia', Chloé: 'Olivia', Yusuf: 'Olivia' }); tk();
      day({ Sofia: 'Yusuf', Amara: 'Yusuf', Ingrid: 'Yusuf', Bartholomew: 'Yusuf', Maximilian: 'Yusuf', Yusuf: 'Ingrid', Erik: 'Ingrid' }); next();
      night({ Erik: 'Ingrid', Chloé: 'Ingrid' }); tk(); hold(70000); done(); },
    fcleft: () => { midGame(); Gm.kick(S, 'Chloé'); night({ Erik: 'Amara' }); tk(); hold(60000); done(); },
    // the ends
    fcendflock: () => { midGame(); night({ Erik: 'Amara' }); day({ Sofia: 'Erik', Noah: 'Erik', Chloé: 'Erik' }); while (S.phase === 'play') tk(); ago(12000); F.lobbyIn = 24000; done(); },
    fcendwolves: () => { midGame(N12); night({ Erik: 'Olivia', Chloé: 'Olivia', Yusuf: 'Olivia' }); day({ Erik: 'Sofia', Chloé: 'Sofia', Yusuf: 'Sofia', Noah: 'Amara' }); next();
      night({ Erik: 'Amara' }); day({ Erik: 'Ingrid', Chloé: 'Ingrid', Yusuf: 'Ingrid' }); next(); night({ Erik: 'Maximilian' }); day({ Erik: 'Bartholomew', Chloé: 'Bartholomew', Yusuf: 'Bartholomew' });
      while (S.phase === 'play') { if (g().stage === 'night') night({ Erik: alive().find(x => !wolf(x)) }); else if (g().stage === 'vote') day({}); else tk(); }
      ago(12000); F.lobbyIn = 24000; done(); },
    fcendblack: () => { start(); seeAll(); night({ Erik: 'Lukas' }); day({ Sofia: 'Noah', Amara: 'Noah', Erik: 'Noah', Mateo: 'Noah' }); next();
      night({ Erik: 'Mateo' }); day({ Sofia: 'Erik', Amara: 'Erik', Chloé: 'Erik' }); while (S.phase === 'play') tk(); ago(12000); F.lobbyIn = 24000; done(); },
    fcend5: () => { start(N5); seeAll(); night({ Erik: 'Lukas' }); day({ Sofia: 'Erik', Amara: 'Erik', Mateo: 'Sofia' }); while (S.phase === 'play') tk(); ago(12000); F.lobbyIn = 24000; done(); },
    // the recording: a fresh 7-seat game, Sofia and six bots
    fleecedrec: () => { start(N7, { seed: 5, opts: { talkSec: 60 } }); hold(25000); }
  };
});
