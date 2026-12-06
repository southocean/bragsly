/* Thumbs Down harness rigs (scene thumbsrec is the recording). Sofia is the phone (seat c0). Roles and heroes are fixed so
   the shots are stable: at 7, Lukas is the Emperor, Sofia and Amara Guards, Erik, Chloé and Noah Rebels, Mateo the Usurper.
   Every state is reached with real engine moves; a stage that should stay on screen is held (its deadline pushed out). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N4 = ['Sofia', 'Lukas', 'Erik', 'Amara'];
  const N7 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo', 'Chloé', 'Noah'];
  const N8 = N7.concat(['Maximilian']);
  const ROLES = {
    4: { Lukas: 'emp', Sofia: 'guard', Erik: 'rebel', Amara: 'rebel' },
    6: { Lukas: 'emp', Sofia: 'guard', Erik: 'rebel', Amara: 'rebel', 'Chloé': 'rebel', Mateo: 'usurper' },
    7: { Lukas: 'emp', Sofia: 'guard', Amara: 'guard', Erik: 'rebel', 'Chloé': 'rebel', Noah: 'rebel', Mateo: 'usurper' },
    8: { Lukas: 'emp', Sofia: 'guard', Amara: 'guard', Erik: 'rebel', 'Chloé': 'rebel', Noah: 'rebel', Maximilian: 'rebel', Mateo: 'usurper' }
  };
  const HERO = { Sofia: 'archer', Lukas: 'brute', Erik: 'twin', Amara: 'medic', Mateo: 'thief', 'Chloé': 'fav', Noah: 'trident', Maximilian: 'tamer' };
  const g = () => S.td;
  const f = n => S.td.f[n];
  const now = () => Date.now();
  const done = () => { S.events = []; };
  const A = (n, m) => { const e = Gm.act(S, n, m, now()); if (e) console.warn('td scene:', n, JSON.stringify(m), e); return e; };
  const tk = () => { g().deadline = now(); Gm.tick(S, now()); };
  const hold = ms => { g().deadline = later(ms || 60000); };
  // a fresh game with fixed roles and heroes; o.me: a role for Sofia (swapped with whoever had it)
  function start(names, o) {
    o = o || {}; names = names || N7; Math.random = seeded(o.seed || 7); S.gameId = 'thumbs';
    claimAll(names); S.phase = 'lobby'; S.tdOpts = Object.assign({ turnSec: 30, thumbs: 1 }, o.opts || {}); Gm.start(S);
    const R = Object.assign({}, ROLES[names.length] || ROLES[7]);
    if (o.me && R[ME] !== o.me) { const x = names.find(n => R[n] === o.me); R[x] = R[ME]; R[ME] = o.me; }
    const n = names.length, E = window.ThumbsDown;
    names.forEach(nm => {
      g().roles[nm] = R[nm]; const hero = HERO[nm], max = E.LIFE + (hero === 'brute' ? 1 : 0) + (R[nm] === 'emp' ? E.EMP_BONUS[n] : 0);
      Object.assign(f(nm), { hero, max, life: max });
    });
    g().emp = names.find(nm => R[nm] === 'emp'); g().turn = g().emp;
    (S.log || []).forEach(l => { if (l && l.p && l.p.emp) l.p.emp = g().emp; });
    done();
  }
  const seeAll = () => { S.players.forEach(p => { if (g().seen.indexOf(p.name) < 0) A(p.name, { type: 'seen' }); }); if (g().beat) tk(); };
  // give a fighter exactly these kinds (s/h/b/l), taking real cards from the deck (or anywhere) so ids stay unique
  function hand(n, kinds) {
    const all = () => [g().deck, g().discard].concat(S.players.map(p => f(p.name).hand));
    f(n).hand.forEach(c => g().discard.push(c)); f(n).hand = [];
    kinds.split('').forEach(k => {
      let c = null;
      for (const pile of all()) { const i = pile.findIndex(x => x[0] === k); if (i >= 0) { c = pile.splice(i, 1)[0]; break; } }
      if (c) f(n).hand.push(c);
    });
  }
  // make it n's turn now (a fresh turn: their Swords unused)
  function turnOf(n) { g().stage = 'turn'; g().turn = n; g().beat = null; g().fallen = null; g().verdict = null; g().last = null; f(n).swords = 0; g().stageAt = now(); g().turnNo++; hold(26000); }
  // a play from someone's hand (the card is put there first)
  function play(n, k, target) { const c = f(n).hand.find(x => x[0] === k) || (hand(n, f(n).hand.map(x => x[0]).join('') + k), f(n).hand.find(x => x[0] === k)); return A(n, target ? { type: 'play', card: c, target } : { type: 'play', card: c }); }
  const ago = ms => { if (g().last) g().last.at = now() - ms; };
  // the deal is over and the Emperor is playing
  const toTurn = (names, o) => { start(names, o); seeAll(); };
  // a fall: n on 1 life with nothing in hand, struck by `by` (it is by's turn)
  // whoever can reach n strikes (the preferred striker when they can)
  const striker = (by, n) => (window.ThumbsDown.inReach(S, by, n) && !f(by).out ? by : S.players.map(p => p.name).find(x => x !== n && !f(x).out && window.ThumbsDown.inReach(S, x, n)));
  function fell(by, n) { by = striker(by, n); turnOf(by); f(n).life = 1; hand(n, ''); play(by, 's', n); }
  // a few rounds in: some hurt, some cards in hands
  function mid(names, o) {
    toTurn(names, o);
    const L = names || N7;
    L.forEach((n, i) => hand(n, ['shb', 'ss', 'sbh', 'hs', 'sl', 'bss', 'sh', 'ssh'][i % 8]));
    f('Lukas').life = f('Lukas').max - 2; f('Erik').life = 2; f('Amara').life = 1; if (f('Noah')) f('Noah').life = 2;
    g().round = 3; g().turnNo = 15; g().turns = 15;
  }
  // knock n out for good (the crowd says down)
  // a fall where the named voters give a thumbs up and the rest thumbs down (a tie or more ups spares)
  function vote(by, n, ups) { fell(by, n); S.players.forEach(p => { if (p.name !== n && g().stage === 'thumbs') A(p.name, { type: 'thumb', up: ups.indexOf(p.name) >= 0 }); }); tk(); tk(); }
  function out(by, n) { fell(by, n); S.players.forEach(p => { if (p.name !== n && g().stage === 'thumbs') A(p.name, { type: 'thumb', up: false }); }); tk(); tk(); }
  return {
    tdlobby: () => { S.gameId = 'thumbs'; claimAll(N7); done(); },
    tdlobby8: () => { S.gameId = 'thumbs'; claimAll(N8); S.tdOpts = { turnSec: 45, thumbs: 0 }; done(); },
    // the deal: Erik, Amara and Noah have looked
    tddeal: () => { start(); ['Erik', 'Amara', 'Noah'].forEach(n => A(n, { type: 'seen' })); g().deadline = later(19000); done(); },
    tddealrebel: () => { start(N7, { me: 'rebel' }); ['Erik', 'Amara'].forEach(n => A(n, { type: 'seen' })); g().deadline = later(19000); done(); },
    tddealemp: () => { start(N7, { me: 'emp' }); g().deadline = later(19000); done(); },
    tddealusurper: () => { start(N8, { me: 'usurper' }); g().deadline = later(19000); done(); },
    tddeal4: () => { start(N4); A('Erik', { type: 'seen' }); g().deadline = later(19000); done(); },
    tddeal8: () => { start(N8); ['Erik', 'Amara', 'Noah', 'Maximilian'].forEach(n => A(n, { type: 'seen' })); g().deadline = later(19000); done(); },
    // my turn: a full hand (Sword, Sword, Shield, Bread, Lions), a little hurt
    tdme: () => { mid(); turnOf(ME); hand(ME, 'sshbl'); f(ME).life = 2; hold(24000); done(); },
    tdme4: () => { mid(N4); turnOf(ME); hand(ME, 'shb'); f(ME).life = 2; hold(24000); done(); },
    tdme8: () => { mid(N8); out('Erik', 'Amara'); turnOf(ME); hand(ME, 'sshbl'); f(ME).life = 2; hold(24000); done(); },
    // other turns: Erik just struck Amara (the Sword lands, −1); Erik struck me and my Shield blocked it; Mateo's Lions
    tdhit: () => { mid(); turnOf('Erik'); f('Amara').life = 3; hand('Amara', 'b'); play('Erik', 's', 'Amara'); ago(900); hold(21000); done(); },
    tdhitfly: () => { mid(); turnOf('Erik'); f('Amara').life = 3; hand('Amara', 'b'); play('Erik', 's', 'Amara'); ago(250); hold(21000); done(); },
    tdblocked: () => { mid(); turnOf('Erik'); hand(ME, 'hs'); play('Erik', 's', ME); ago(900); hold(21000); done(); },
    tdlions: () => { mid(); turnOf('Mateo'); hand(ME, 'h'); f('Erik').life = 3; f('Amara').life = 3; play('Mateo', 'l'); ago(700); hold(20000); done(); },
    tdbread: () => { mid(); turnOf('Amara'); play('Amara', 'b'); ago(500); hold(20000); done(); },
    // the crowd: Amara falls; three have voted / I voted / I am the one who fell
    tdthumbs: () => { mid(); fell('Erik', 'Amara'); ['Lukas', 'Noah', 'Chloé'].forEach(n => A(n, { type: 'thumb', up: n !== 'Noah' })); hold(8000); done(); },
    tdthumbsvoted: () => { mid(); fell('Erik', 'Amara'); [ME, 'Lukas'].forEach(n => A(n, { type: 'thumb', up: true })); hold(6000); done(); },
    tdthumbsme: () => { mid(); fell('Erik', ME); ['Lukas', 'Noah'].forEach(n => A(n, { type: 'thumb', up: n !== 'Noah' })); hold(7000); done(); },
    // the verdict: the thumbs turned over; spared 4–2 / out 2–4 (a Guard turns over)
    tdspared: () => { mid(); fell('Erik', 'Amara'); S.players.forEach(p => p.name !== 'Amara' && A(p.name, { type: 'thumb', up: ['Erik', 'Noah'].indexOf(p.name) < 0 })); tk(); g().deadline = later(20000); g().stageAt = now() - 2400; done(); },
    tdout: () => { mid(); fell('Erik', 'Amara'); S.players.forEach(p => p.name !== 'Amara' && A(p.name, { type: 'thumb', up: ['Lukas', ME].indexOf(p.name) >= 0 })); tk(); g().deadline = later(20000); g().stageAt = now() - 2400; done(); },
    tdverdictmid: () => { mid(); fell('Erik', 'Amara'); S.players.forEach(p => p.name !== 'Amara' && A(p.name, { type: 'thumb', up: ['Lukas', ME].indexOf(p.name) >= 0 })); tk(); g().deadline = later(20000); g().stageAt = now() - 700; done(); },
    // mid-game at 8: two out (roles shown), Chloé on her turn
    tdmid8: () => { mid(N8); out('Erik', 'Amara'); out('Lukas', 'Noah'); turnOf('Chloé'); hold(22000); done(); },
    // I am out, watching from the stands (and voting)
    tdmeout: () => { mid(); out('Erik', ME); turnOf('Mateo'); hold(22000); done(); },
    tdmeoutvote: () => { mid(); out('Erik', ME); fell('Chloé', 'Lukas'); hold(8000); done(); },
    // the showdown: two left (Lukas and Mateo)
    tdshowdown: () => { mid(); ['Erik', 'Amara', 'Chloé', 'Noah'].forEach(n => { out('Lukas', n); }); out('Mateo', ME); turnOf('Lukas'); hold(20000); done(); },
    // a player who left: Noah's seat stays, struck
    tdleft: () => { mid(); Gm.kick(S, 'Noah'); turnOf('Erik'); hold(20000); done(); },
    // the ends
    tdendemp: () => { mid(); ['Erik', 'Chloé', 'Noah', 'Mateo'].forEach(n => { if (S.phase === 'play') out('Lukas', n); }); g().stageAt = now() - 12000; F.lobbyIn = 24000; done(); },
    tdendrebel: () => { mid(); out('Erik', 'Amara'); out('Noah', ME); f('Lukas').life = 1; hand('Lukas', ''); if (S.phase === 'play') out('Chloé', 'Lukas'); g().stageAt = now() - 12000; F.lobbyIn = 24000; done(); },
    tdendusurper: () => { mid(N8); ['Amara', ME, 'Erik', 'Chloé', 'Noah', 'Maximilian'].forEach(n => { if (S.phase === 'play') out('Mateo', n); }); f('Lukas').life = 1; hand('Lukas', ''); if (S.phase === 'play') out('Mateo', 'Lukas'); g().stageAt = now() - 12000; F.lobbyIn = 24000; done(); },
    // the end with the crowd's part: a spare (4 up, 2 down), mixed outs, then the Emperor
    tdendmixed: () => { mid(); vote('Erik', 'Chloé', ['Erik', 'Noah', 'Mateo', ME]); if (S.phase === 'play') vote('Noah', 'Amara', ['Erik', 'Chloé']); if (S.phase === 'play') vote('Chloé', 'Erik', [ME, 'Lukas', 'Amara']); f('Lukas').life = 1; hand('Lukas', ''); if (S.phase === 'play') vote('Noah', 'Lukas', [ME]); g().stageAt = now() - 12000; F.lobbyIn = 24000; done(); },
    // the coup: down to four, the Usurper (Mateo) lands the last blow on the Emperor
    tdendcoup: () => { mid(); ['Amara', 'Erik', 'Chloé'].forEach(n => { if (S.phase === 'play') out('Noah', n); }); f('Lukas').life = 1; hand('Lukas', ''); if (S.phase === 'play') out('Mateo', 'Lukas'); g().stageAt = now() - 12000; F.lobbyIn = 24000; done(); },
    // the Darling (Chloé) spared at 3 up, 4 down: her extra thumb makes it a tie
    tddarling: () => { mid(N8); fell('Erik', 'Chloé'); S.players.forEach(p => p.name !== 'Chloé' && A(p.name, { type: 'thumb', up: ['Mateo', 'Noah', 'Maximilian'].indexOf(p.name) >= 0 })); tk(); g().deadline = later(20000); g().stageAt = now() - 2400; done(); },
    tdend4: () => { mid(N4); out('Lukas', 'Erik'); if (S.phase === 'play') out(ME, 'Amara'); g().stageAt = now() - 12000; F.lobbyIn = 24000; done(); },
    // the recording: a fresh 6-seat game, Sofia and five bots (record.mjs plays everyone through the real engine)
    thumbsrec: () => { start(N7.slice(0, 6), { seed: 5, opts: { turnSec: 20 } }); g().deadline = later(25000); }
  };
});
