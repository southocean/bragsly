/* Mutiny harness rigs (scene mutinyrec is the recording). Sofia is the phone (seat c0). Roles are fixed so the shots are
   stable: at 7, Erik, Chloé and Noah are the mutineers; Sofia is crew with a whisper (Erik or Amara). Every state is reached
   with real engine moves; a stage that should stay on screen is held (its deadline pushed out). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N5 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo'];
  const N7 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo', 'Chloé', 'Noah'];
  const N10 = N7.concat(['Maximilian', 'Ingrid', 'Yusuf']);
  const MUTS = { 5: ['Erik', 'Mateo'], 7: ['Erik', 'Chloé', 'Noah'], 10: ['Erik', 'Chloé', 'Yusuf'] };
  const g = () => S.mu;
  const now = () => Date.now();
  const done = () => { S.events = []; };
  const A = (n, m) => { const e = Gm.act(S, n, m, now()); if (e) console.warn('mu scene:', n, JSON.stringify(m), e); };
  const tk = () => { g().deadline = now(); Gm.tick(S, now()); };
  const hold = ms => { g().deadline = later(ms || 60000); };
  // a fresh game with fixed roles and whispers; o.me: 'mut' makes Sofia a mutineer (Erik turns crew)
  function start(names, o) {
    o = o || {}; names = names || N7; Math.random = seeded(o.seed || 7); S.gameId = 'mutiny';
    claimAll(names); S.phase = 'lobby'; S.muOpts = Object.assign({ talkSec: 90, whispers: 1 }, o.opts || {}); Gm.start(S);
    let bad = MUTS[names.length] || MUTS[7];
    if (o.me === 'mut') bad = [ME].concat(bad.slice(1));
    const crew = names.filter(n => bad.indexOf(n) < 0);
    names.forEach(n => { g().roles[n] = bad.indexOf(n) >= 0 ? 'mut' : 'crew'; });
    g().whisper = {}; g().cover = {};
    if (S.muOpts.whispers) {
      const W = window.Mutiny.WHISPERS[names.length], heard = [ME].concat(crew.filter(n => n !== ME)).filter(n => bad.indexOf(n) < 0).slice(0, W);
      heard.forEach((n, i) => { const other = crew.filter(x => x !== n)[i % (crew.length - 1)]; g().whisper[n] = i % 2 ? [other, bad[i % bad.length]] : [bad[i % bad.length], other]; });
      bad.forEach((n, i) => { g().cover[n] = [crew[(i * 2 + 1) % crew.length], crew[(i * 2 + 2) % crew.length]]; });
    }
    done();
  }
  const seeAll = () => { S.players.forEach(p => { if (g().seen.indexOf(p.name) < 0) A(p.name, { type: 'seen' }); }); if (g().beat) tk(); };
  // set the captain of the current pick (the hat jumps there)
  const cap = n => { g().captain = n; g().marks = []; };
  // one whole leg from the pick: captain, watch, votes (names in nays say Nay), the cards (names in cuts cut)
  function leg(c, team, nays, cuts) {
    cap(c); A(c, { type: 'propose', team });
    if (g().stage === 'vote') { S.players.forEach(p => A(p.name, { type: 'vote', aye: (nays || []).indexOf(p.name) < 0 })); tk(); tk(); }
    if (g().stage !== 'sail') return;
    team.forEach(n => A(n, { type: 'card', cut: (cuts || []).indexOf(n) >= 0 })); tk(); tk();
  }
  const down = (c, team, nays) => { cap(c); A(c, { type: 'propose', team }); S.players.forEach(p => A(p.name, { type: 'vote', aye: nays.indexOf(p.name) < 0 })); tk(); tk(); };
  // the deal, then the first pick with Erik as captain
  const toPick = (names, o) => { start(names, o); seeAll(); cap('Erik'); hold(70000); };
  // a game two legs in: leg 1 made (Lukas, Amara), leg 2 lost (Erik cut), a watch turned down in leg 3
  function midGame(names, o) {
    start(names, o); seeAll();
    const n = (names || N7).length, sz = window.Mutiny.SIZES[n];
    leg('Lukas', ['Lukas', 'Amara', 'Sofia', 'Mateo', 'Ingrid'].slice(0, sz[0]), ['Erik'], []);
    leg('Erik', ['Erik', 'Sofia', 'Lukas', 'Amara', 'Mateo'].slice(0, sz[1]), ['Mateo', 'Amara'], ['Erik']);
    down('Amara', ['Amara', 'Chloé', 'Mateo', 'Sofia', 'Lukas'].slice(0, sz[2]), ['Sofia', 'Lukas', 'Mateo', 'Amara'].concat(n > 7 ? ['Ingrid', 'Maximilian'] : []));
    cap('Mateo');
  }
  const mark = (c, team) => { A(c, { type: 'mark', team }); };
  return {
    mulobby: () => { S.gameId = 'mutiny'; claimAll(N7); done(); },
    mulobby10: () => { S.gameId = 'mutiny'; claimAll(N10); S.muOpts = { talkSec: 60, whispers: 0 }; done(); },
    // the deal: Erik and Amara have looked
    mudeal: () => { start(); ['Erik', 'Amara', 'Noah'].forEach(n => A(n, { type: 'seen' })); g().deadline = later(19000); done(); },
    mudealmut: () => { start(N7, { me: 'mut' }); ['Erik', 'Amara'].forEach(n => A(n, { type: 'seen' })); g().deadline = later(19000); done(); },
    mudeal10: () => { start(N10); ['Erik', 'Amara', 'Noah', 'Ingrid'].forEach(n => A(n, { type: 'seen' })); g().deadline = later(19000); done(); },
    mudealnone: () => { start(N7); delete g().whisper[ME]; g().deadline = later(19000); done(); },
    // Erik picks the watch: two marks so far
    mupick: () => { toPick(); mark('Erik', ['Erik', 'Lukas']); done(); },
    // I am captain: one face marked
    mupickme: () => { toPick(); cap(ME); mark(ME, [ME]); hold(64000); done(); },
    mupickme10: () => { toPick(N10); cap(ME); mark(ME, [ME, 'Ingrid']); hold(64000); done(); },
    // the vote: Erik's watch, three have voted
    muvote: () => { toPick(); A('Erik', { type: 'propose', team: ['Erik', 'Lukas'] }); ['Lukas', 'Erik', 'Noah'].forEach(n => A(n, { type: 'vote', aye: true })); hold(14000); done(); },
    muvoted: () => { toPick(); A('Erik', { type: 'propose', team: ['Erik', 'Lukas'] }); ['Lukas', 'Erik', ME].forEach(n => A(n, { type: 'vote', aye: n !== ME })); hold(11000); done(); },
    // the votes turn over: sails 5–2 / turned down 3–4
    muvotes: () => { toPick(); A('Erik', { type: 'propose', team: ['Erik', 'Lukas'] }); S.players.forEach(p => A(p.name, { type: 'vote', aye: ['Amara', ME].indexOf(p.name) < 0 })); tk(); hold(); g().stageAt = now() - 1400; done(); },
    muvotesno: () => { toPick(); A('Erik', { type: 'propose', team: ['Erik', 'Chloé'] }); S.players.forEach(p => A(p.name, { type: 'vote', aye: ['Erik', 'Chloé', 'Noah'].indexOf(p.name) >= 0 })); tk(); hold(); g().stageAt = now() - 1400; done(); },
    // the sail: I am on the watch / I am not (Lukas has played)
    musailme: () => { toPick(); cap('Erik'); A('Erik', { type: 'propose', team: ['Erik', ME] }); S.players.forEach(p => A(p.name, { type: 'vote', aye: true })); tk(); tk(); A('Erik', { type: 'card', cut: true }); hold(12000); done(); },
    musailother: () => { toPick(); cap('Erik'); A('Erik', { type: 'propose', team: ['Erik', 'Lukas'] }); S.players.forEach(p => A(p.name, { type: 'vote', aye: true })); tk(); tk(); A('Lukas', { type: 'card', cut: false }); hold(9000); done(); },
    // the flip, mid-way (two cards turned) and done (a cut, the leg lost)
    muflip: () => { midGame(); cap('Mateo'); A('Mateo', { type: 'propose', team: ['Mateo', 'Chloé', ME] }); S.players.forEach(p => A(p.name, { type: 'vote', aye: true })); tk(); tk(); ['Mateo', 'Chloé', ME].forEach(n => A(n, { type: 'card', cut: n === 'Chloé' })); tk(); hold(); g().stageAt = now() - 2500; done(); },
    muflipdone: () => { midGame(); cap('Mateo'); A('Mateo', { type: 'propose', team: ['Mateo', 'Chloé', ME] }); S.players.forEach(p => A(p.name, { type: 'vote', aye: true })); tk(); tk(); ['Mateo', 'Chloé', ME].forEach(n => A(n, { type: 'card', cut: n === 'Chloé' })); tk(); hold(); g().stageAt = now() - 6500; done(); },
    // two legs in, a watch turned down: the log and the leg dots carry the story
    mumid: () => { midGame(); mark('Mateo', ['Mateo']); hold(50000); done(); },
    mumid10: () => { midGame(N10); mark('Mateo', ['Mateo', 'Yusuf']); hold(50000); done(); },
    // leg 5 at 10 players, two legs each: legs 1 and 4 made, 2 and 3 lost, and leg 5's first watch turned down (five log rows)
    muleg5: () => { midGame(N10); leg('Mateo', ['Mateo', 'Yusuf', 'Lukas', 'Amara', 'Ingrid'], ['Noah'], ['Yusuf']);
      leg('Yusuf', ['Yusuf', 'Chloé', ME, 'Lukas', 'Amara'], [ME, 'Ingrid', 'Noah'], []);
      down('Sofia', [ME, 'Lukas', 'Amara', 'Ingrid', 'Noah'], ['Erik', 'Chloé', 'Yusuf', 'Mateo', 'Maximilian', 'Noah']);
      mark(g().captain, [g().captain]); hold(50000); done(); },
    // a player who left: Noah's seat stays, struck, the bots play it
    muleft: () => { midGame(); Gm.kick(S, 'Noah'); mark('Mateo', ['Mateo']); hold(50000); done(); },
    // the third call: two watches turned down, Noah's sails without a vote
    muthird: () => { toPick(); down('Erik', ['Erik', 'Chloé'], ['Sofia', 'Lukas', 'Amara', 'Mateo']); down('Lukas', ['Lukas', 'Sofia'], ['Erik', 'Chloé', 'Noah', 'Mateo']); cap('Noah'); mark('Noah', ['Noah']); hold(40000); done(); },
    muthirdme: () => { toPick(); down('Erik', ['Erik', 'Chloé'], ['Sofia', 'Lukas', 'Amara', 'Mateo']); down('Lukas', ['Lukas', 'Amara'], ['Erik', 'Chloé', 'Noah', 'Mateo']); cap(ME); hold(40000); done(); },
    // the ends
    muendcrew: () => { midGame(); leg('Mateo', ['Mateo', 'Lukas', 'Amara'], ['Erik'], []); leg('Amara', ['Amara', 'Lukas', ME], ['Erik', 'Noah'], []); g().stageAt = now() - 12000; F.lobbyIn = 24000; done(); },
    muendmut: () => { midGame(N10); leg('Mateo', ['Mateo', 'Yusuf', 'Lukas', 'Amara', 'Ingrid'], [], ['Yusuf']); leg('Yusuf', ['Yusuf', 'Chloé', ME, 'Lukas', 'Amara'], [ME, 'Ingrid'], ['Yusuf', 'Chloé']); g().stageAt = now() - 12000; F.lobbyIn = 24000; done(); },
    muend5: () => { start(N5); seeAll(); leg('Erik', ['Erik', ME], [], ['Erik']); leg('Amara', ['Amara', ME, 'Lukas'], [], []); leg('Mateo', ['Mateo', 'Lukas', 'Amara'], [], ['Mateo']); leg('Lukas', ['Lukas', ME], [], []); leg('Erik', ['Erik', 'Lukas', 'Amara'], [], ['Erik']); g().stageAt = now() - 12000; F.lobbyIn = 24000; done(); },
    // the recording: a fresh 7-seat game, Sofia and six bots (record.mjs plays everyone through the real engine)
    mutinyrec: () => { start(N7, { seed: 5, opts: { talkSec: 60 } }); g().deadline = later(25000); }
  };
});
