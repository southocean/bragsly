/* Who Goes Boo? harness rigs. Sofia is the phone (seat c0). The house is fixed (what hides where) so the shots are stable,
   and the ghost is set by hand after midnight (Erik, or Sofia for the ghost's own screens). Every state is reached with real
   engine moves; a stage that should stay on screen is held (its deadline pushed out); a round playing out is shown at the
   beat named (its stage clock wound back to the middle of that beat). */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N3 = ['Sofia', 'Lukas', 'Erik'];
  const N6 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo', 'Chloé'];
  const N8 = N6.concat(['Maximilian', 'Ingrid']);
  const g = () => S.wb;
  const now = () => Date.now();
  const done = () => { S.events = []; };
  const A = (n, m) => { const e = Gm.act(S, n, m, now()); if (e) console.warn('wb scene:', n, JSON.stringify(m), e); };
  const tk = () => { g().deadline = now(); Gm.tick(S, now()); };
  const hold = ms => { g().deadline = later(ms || 60000); };
  // the house: what hides in each room (Hall 7 is empty)
  const HOUSE = ['musicbox', 'dummy', 'salt', 'biscuits', 'salt', 'camera', 'key', null, 'portrait', 'teeth', 'bats', 'flicker'];
  function start(names, o) {
    o = o || {}; Math.random = seeded(o.seed || 7); S.gameId = 'whoboo';
    claimAll(names || N6); S.phase = 'lobby'; S.wbOpts = Object.assign({ moveSec: 30 }, o.opts || {}); Gm.start(S);
    g().rooms.forEach((r, i) => { r.thing = HOUSE[i]; });
    done();
  }
  // a few rounds in: six rooms open, things in pockets, everyone spread out (the clock at 9)
  const AT = { Sofia: 6, Lukas: 4, Erik: 3, Amara: 8, Mateo: 7, Chloé: 10, Maximilian: 7, Ingrid: 4 };
  function mid(names, o) {
    o = o || {}; start(names, o);
    const G = g(), ns = names || N6;
    [7, 6, 4, 3, 8, 10].forEach(i => { G.rooms[i].lit = true; });
    G.rooms[6].by = 'Lukas'; G.rooms[4].by = 'Erik'; G.rooms[3].by = 'Erik'; G.rooms[8].by = 'Amara'; G.rooms[10].by = 'Chloé';
    ns.forEach(n => { G.pos[n] = AT[n] != null ? AT[n] : 7; G.hold[n] = []; });
    G.hold.Lukas = ['key']; if (G.hold.Erik) G.hold.Erik = ['salt']; if (G.hold.Amara) G.hold.Amara = ['portrait'];
    G.hour = 9; G.lastOmen = 'portrait'; G.round = 4; G.stats = { Erik: { opened: 2 }, Lukas: { opened: 1 }, Amara: { opened: 1, omens: 1 }, Chloé: { opened: 1 } };
    if (o.lit) o.lit.forEach(i => { G.rooms[i].lit = true; });
    done();
  }
  // everyone moves at once: m = { name: room | 'stay' | 'boo' | { photo: name } }; the rest stay
  function round(m) {
    S.players.forEach(p => {
      const x = m[p.name];
      if (x == null || x === 'stay') A(p.name, { type: 'go', act: 'stay' });
      else if (x === 'boo') A(p.name, { type: 'go', act: 'boo' });
      else if (typeof x === 'object') A(p.name, { type: 'go', act: 'photo', target: x.photo });
      else A(p.name, { type: 'go', act: 'move', to: x });
    });
    tk();   // the beat, then the round plays out
  }
  // wind the show's clock so the beat k (the n-th of its kind) is on screen when the shot is taken (about 2 s after the scene runs)
  const LEAD = 1950;
  function at(k, n, into) {
    const B = g().show.beats; let acc = 0, seen = 0;
    for (const b of B) {
      if (b.k === k && seen++ === (n || 0)) {
        // stretch the beat so the shot lands inside it whatever the page's load time
        const extra = Math.max(0, 8000 - b.ms); b.ms += extra; g().show.end += extra;
        g().stageAt = now() - acc - (into != null ? into : 1500) + LEAD; hold(); done(); return;
      }
      acc += b.ms;
    }
    console.warn('wb scene: no beat', k);
  }
  // midnight: Sofia walks into the Wine Cellar with the hour at 11 (o.thing: what is down there), the ghost set by hand
  function midnight(names, o) {
    o = o || {}; mid(names, o);
    g().rooms[9].thing = o.thing || 'teeth'; if (o.thing === 'musicbox') g().rooms[0].thing = 'teeth'; g().hour = 11;
    round({ Sofia: 9, Amara: 5, Lukas: 1, Erik: 'stay' });
    g().ghost = o.ghost || 'Erik';
  }
  // the haunt card, read by some
  function haunt(names, o) { midnight(names, o); tk(); ['Erik', 'Amara', 'Mateo'].forEach(n => A(n, { type: 'seen' })); hold(); done(); }
  // the first round after midnight (everyone has read the card)
  function night(names, o) {
    midnight(names, o); tk(); S.players.forEach(p => A(p.name, { type: 'seen' })); tk();
    if (o && o.pos) { Object.assign(g().pos, o.pos); Object.values(o.pos).forEach(i => { g().rooms[i].lit = true; }); }
    if (o && o.hold) Object.assign(g().hold, o.hold);
    if (o && o.placed) g().placed = o.placed.slice();
    hold(); done();
  }
  // the Séance: two of the six already sat in the Attic with an object down (the Lullaby Box woke the house)
  const SEANCE = { thing: 'musicbox', pos: { Lukas: 0, Mateo: 1, Chloé: 4 }, placed: ['portrait'] };
  return {
    wblobby: () => { S.gameId = 'whoboo'; claimAll(N6); done(); },
    wblobby8: () => { S.gameId = 'whoboo'; claimAll(N8); S.wbOpts = { moveSec: 45 }; done(); },
    // round 1: everyone in the Hall
    wbstart: () => { start(N6); hold(28000); done(); },
    wbstart8: () => { start(N8); A('Lukas', { type: 'go', act: 'move', to: 6 }); A('Ingrid', { type: 'go', act: 'move', to: 4 }); hold(24000); done(); },
    wbstart3: () => { start(N3); hold(28000); done(); },
    // a few rounds in: Lukas and Erik have locked in
    wbmid: () => { mid(N6); A('Lukas', { type: 'go', act: 'move', to: 1 }); A('Erik', { type: 'go', act: 'stay' }); hold(21000); done(); },
    wbmid8: () => { mid(N8); A('Lukas', { type: 'go', act: 'move', to: 1 }); hold(21000); done(); },
    wbmid3: () => { mid(N3); hold(21000); done(); },
    // I have locked in (to the Wine Cellar): waiting
    wblocked: () => { mid(N6); A(ME, { type: 'go', act: 'move', to: 9 }); A('Lukas', { type: 'go', act: 'move', to: 1 }); A('Erik', { type: 'go', act: 'stay' }); hold(17000); done(); },
    // the round plays out: everyone moves; I open the Wine Cellar (the Teeth: the clock moves); Amara gets the Camera
    wbmove: () => { mid(N6); round({ Sofia: 9, Amara: 5, Chloé: 11 }); at('move', 0, 300); },
    wbfound: () => { mid(N6); round({ Sofia: 9, Amara: 5, Chloé: 11 }); at('found', 0); },
    wbevent: () => { mid(N6); round({ Sofia: 9, Amara: 5, Chloé: 11 }); at('event', 0); },
    // midnight strikes (the Teeth: the Long Night)
    wbmidnight: () => { midnight(N6); at('midnight', 0, 900); },
    // the haunt card: Sofia a hero / possessed; held open
    wbhaunt: () => { haunt(N6); },
    wbhauntme: () => { haunt(N6, { ghost: ME }); },
    wbhauntseance: () => { haunt(N6, { thing: 'musicbox' }); },
    // the first round of the night: the Séance, one object down; Sofia a hero (and possessed)
    wbnight: () => { night(N6, SEANCE); },
    wbnightme: () => { night(N6, Object.assign({ ghost: ME }, SEANCE)); },
    wbnight8: () => { night(N8, SEANCE); A('Ingrid', { type: 'go', act: 'stay' }); hold(); done(); },
    // the candles sputter: Erik (the hidden ghost) and Lukas sat in the Attic with an object
    wbfizzle: () => { night(N6, { thing: 'musicbox', pos: { Lukas: 0, Erik: 0 }, hold: { Lukas: ['dummy'] }, placed: ['portrait'] }); round({}); at('fizzle', 0); },
    // the objects go down: Lukas and Mateo sat a round (Sofia walks in: hers waits a round)
    // the circle sits with nothing carried in: it calls the Teeth out of Sofia's pocket
    wbcall: () => { night(N6, { thing: 'musicbox', pos: { Lukas: 0, Mateo: 0, Sofia: 4 }, hold: { Sofia: ['teeth'], Lukas: [], Mateo: [] }, placed: ['portrait'] }); round({}); at('place', 0); },
    wbplace: () => { night(N6, { thing: 'musicbox', pos: { Lukas: 0, Mateo: 0, Sofia: 1 }, hold: { Lukas: ['dummy'] }, placed: [] }); round({ Sofia: 0 }); at('place', 0); },
    // BOO: Erik shouts it in the Kitchen, with Sofia there
    wbboo: () => { night(N6, { pos: { Erik: 8, Sofia: 8, Mateo: 7 } }); round({ Erik: 'boo', Mateo: 4 }); at('boo', 0, 700); },
    // the ghost is out: Erik flies; the night goes on (one scare)
    wbout: () => { night(N6, { pos: { Erik: 8, Sofia: 8, Mateo: 7 } }); round({ Erik: 'boo', Mateo: 4 }); tk(); hold(24000); done(); },
    wboutme: () => { night(N6, { ghost: ME, pos: { Sofia: 8, Erik: 8, Mateo: 7 } }); round({ Sofia: 'boo', Mateo: 4 }); tk(); hold(24000); done(); },
    // a lone hero scared / two heroes shoo it
    wbscare: () => { night(N6, { pos: { Erik: 8, Sofia: 8, Mateo: 7 } }); round({ Erik: 'boo', Mateo: 4 }); tk(); round({ Erik: 5 }); at('scare', 0); },
    wbshoo: () => { night(N6, { pos: { Erik: 8, Sofia: 8, Mateo: 7, Lukas: 7 } }); round({ Erik: 'boo', Mateo: 'stay' }); tk(); round({ Erik: 7 }); at('shoo', 0); },
    // the Camera: Sofia has it, Erik and Amara are in her room; the photo catches Erik
    wbcamera: () => { night(N6, { pos: { Erik: 8, Sofia: 8, Amara: 8 }, hold: { Sofia: ['camera'], Amara: ['portrait'] } }); },
    wbphoto: () => { night(N6, { pos: { Erik: 8, Sofia: 8, Amara: 8 }, hold: { Sofia: ['camera'], Amara: ['portrait'] } }); round({ Sofia: { photo: 'Erik' } }); at('photo', 0, 900); },
    wbphotoclear: () => { night(N6, { pos: { Erik: 8, Sofia: 8, Amara: 8 }, hold: { Sofia: ['camera'], Amara: ['portrait'] } }); round({ Sofia: { photo: 'Amara' } }); at('photo', 0, 900); },
    // a player who left: the bots play the seat
    wbleft: () => { mid(N6); Gm.kick(S, 'Chloé'); hold(21000); done(); },
    // the ends
    wbendheroes: () => {
      night(N6, { thing: 'musicbox', pos: { Lukas: 0, Mateo: 0, Sofia: 0 }, hold: { Lukas: ['dummy'], Sofia: ['teeth'], Mateo: ['musicbox'] }, placed: ['portrait'] });
      g().stats.Sofia = { opened: 3, omens: 2, placed: 1 }; g().stats.Lukas = { opened: 2, placed: 1, scared: 2 };
      round({}); tk(); g().stageAt = now() - 12000; F.lobbyIn = 24000; done();
    },
    wbendghost: () => {
      night(N8, { pos: { Erik: 8, Sofia: 8, Mateo: 7 } }); round({ Erik: 'boo', Mateo: 4 }); tk();
      g().scares = 2; round({ Erik: 5 }); tk(); g().stageAt = now() - 12000; F.lobbyIn = 24000; done();
    },
    wbendme: () => {
      night(N6, { ghost: ME, pos: { Sofia: 8, Erik: 8, Mateo: 7 }, hold: { Erik: [] } }); round({ Sofia: 'boo', Mateo: 4 }); tk();
      round({ Sofia: 5 }); tk(); g().stageAt = now() - 12000; F.lobbyIn = 24000; done();
    },
    // the recording: a fresh 6-seat game, Sofia and five bots
    whoboorec: () => { start(N6, { seed: 5 }); g().deadline = later(30000); }
  };
});
