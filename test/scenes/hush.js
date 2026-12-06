/* Hush harness rigs (scene hushrec is the recording). Seat order: Sofia (the phone, c0), Lukas, Erik, Amara, Mateo, Chloé,
   Jonas, Ines. Every state is reached with real engine moves: a scene deals a leg, sets the hands it needs (all different
   numbers, as a deal would), and lays cards in the past so the clocks read naturally. window.__huGo() plays the scene's
   next moment live (rows call it), so the squawk, the crossed wings and the tailwind fire their effects. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N8 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo', 'Chloé', 'Jonas', 'Ines'];
  const N5 = N8.slice(0, 5), N2 = N8.slice(0, 2), N4 = N8.slice(0, 4);
  const H = () => window.Hush, g = () => S.hu;
  const done = () => { S.events = []; };
  const A = (n, m, t) => { const e = H().act(S, n, m, t || Date.now()); if (e) console.warn('hu scene:', n, JSON.stringify(m), e); };
  const live = f => { window.__huGo = () => { f(); F.broadcast(); }; };
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 7); S.gameId = 'hush'; claimAll(o.names || N5);
    if (o.bots) Object.keys(S.claims).forEach(n => { if (n !== ME) S.claims[n] = 'bot:' + n; });
    S.phase = 'lobby'; S.huOpts = Object.assign({ legs: 7, lift: 1 }, o.opts || {}); Gm.start(S);
  }
  // jump to leg L (dealt at time t, in the ritual)
  function toLeg(L, t) { if (L <= 1) return; t = t || Date.now(); g().leg = L - 1; g().stage = 'clear'; g().deadline = t; H().tick(S, t); }
  // the ritual done and the 3·2·1 over at time t: the leg flies
  function fly(t) { t = t || Date.now(); S.players.forEach(p => { if (g().stage === 'ready') A(p.name, { type: 'ready' }, t - 2500); }); g().deadline = t; H().tick(S, t); }
  // set the hands by hand (every number once), the leg's card count in step
  function hands(Hs) { const G = g(); Object.keys(G.hands).forEach(n => { G.hands[n] = (Hs[n] || []).slice().sort((a, b) => a - b); G.dealt[n] = G.hands[n].slice(); });
    G.cards = Object.values(G.hands).reduce((a, h) => a + h.length, 0); }
  // lay the lowest card on the table k times, from time t, step ms apart (always clean)
  function layLow(k, t, step) { for (let i = 0; i < k; i++) { const G = g(); const n = Object.keys(G.hands).filter(x => G.hands[x].length).sort((a, b) => G.hands[a][0] - G.hands[b][0])[0]; if (!n) return; A(n, { type: 'play', c: G.hands[n][0] }, t + i * step); } }
  const hold = ms => { g().deadline = later(ms || 60000); };
  const lift = (n, t) => A(n, { type: 'lift', on: true }, t || Date.now() - 400);
  // a leg in the air: leg L, these hands, the k lowest already laid (the last one ago ms ago)
  function mid(o) {
    start(o); toLeg(o.leg || 4, Date.now() - 60000); const t0 = Date.now() - 30000; fly(t0); hands(o.hands); g().winds = o.winds != null ? o.winds : 1; if (!o.k) g().lastAt = Date.now() - 3000;
    if (o.k) layLow(o.k, Date.now() - (o.ago || 2500) - (o.k - 1) * 3000, 3000);
  }
  const H5 = { Sofia: [44, 61, 83], Lukas: [12, 70], Erik: [27, 52, 88], Amara: [5, 39], Mateo: [18, 66] };
  function toEnd(o) {
    o = o || {}; if (o.rec != null) S.huRec = { 7: o.rec }; start(o); toLeg(o.leg || 5, Date.now() - 40000); fly(Date.now() - 30000); hands(o.hands || H5); g().lives = 1;
    g().legHist = [1, 2, 3, 4].slice(0, (o.leg || 5) - 1).map(l => ({ leg: l, cards: 8, landed: 8, squawks: l === 2 ? 1 : 0, perfect: l !== 2, cleared: true, reward: (H().REWARDS[7] || {})[l] || null }));
    layLow(o.k == null ? 4 : o.k, Date.now() - 20000, 2500);
    const G = g(); G.crossed = o.crossed || 1; G.stats[ME] = Object.assign(G.stats[ME] || {}, { longest: 14200, longestC: 61, longestFrom: 39 });
    if (o.won) { while (Object.values(G.hands).some(h => h.length)) layLow(1, Date.now() - 1000, 0); G.stage = 'clear'; G.leg = G.legs; G.deadline = Date.now(); H().tick(S, Date.now()); }
    else { // the last feather goes: Lukas lays 70 over Sofia's 61
      const t = Date.now() - 4000, n = Object.keys(G.hands).find(x => G.hands[x][0] === 70) || 'Lukas'; A(n, { type: 'play', c: G.hands[n][0] }, t); H().tick(S, t + 900); g().deadline = Date.now(); H().tick(S, Date.now()); }
    g().stageAt = Date.now() - 12000; F.lobbyIn = 26000;
  }

  return {
    hulobby: () => { S.gameId = 'hush'; claimAll(N5); done(); },
    hulobby8: () => { S.gameId = 'hush'; claimAll(N8); S.huOpts = { legs: 11, lift: 1 }; done(); },
    // the ritual: my numbers face up, Ready wears the ring (two others are ready)
    huready: () => { start(); toLeg(3); hands({ Sofia: [9, 47, 73], Lukas: [21, 58], Erik: [33, 80], Amara: [15, 64], Mateo: [40, 86] }); A('Lukas', { type: 'ready' }); A('Erik', { type: 'ready' }); g().deadline = later(7400); done(); },
    hureadyme: () => { start(); toLeg(3); hands({ Sofia: [9, 47, 73], Lukas: [21, 58], Erik: [33, 80], Amara: [15, 64], Mateo: [40, 86] }); A('Lukas', { type: 'ready' }); A(ME, { type: 'ready' }); g().deadline = later(6200); done(); },
    // 3·2·1 (the "2")
    hucount: () => { start(); toLeg(2); S.players.forEach(p => A(p.name, { type: 'ready' }, Date.now() - 1000)); g().deadline = later(60000); done(); },
    // a leg in the air: four cards on the sky, Erik lifting, 3 cards in my hand
    huplay: () => { mid({ leg: 4, hands: H5, k: 4 }); lift('Erik'); done(); },
    // the start of a leg: the sky is clear
    hufresh: () => { mid({ leg: 2, hands: { Sofia: [23, 71], Lukas: [8, 50], Erik: [36, 64], Amara: [14, 77], Mateo: [42, 59] } }); done(); },
    // a tailwind raised by me and Amara (Tailwind reads Raised)
    huraise: () => { mid({ leg: 4, hands: H5, k: 3 }); A(ME, { type: 'wind', on: true }); A('Amara', { type: 'wind', on: true }); done(); },
    // 38 s of silence: the drift chip on the wait slot
    hudrift: () => { mid({ leg: 4, hands: H5, k: 3, ago: 38000 }); done(); },
    // all mine are flying: no Tailwind, the wait slot says watch
    hunone: () => { mid({ leg: 3, hands: { Sofia: [11], Lukas: [30, 72], Erik: [45], Amara: [58, 81], Mateo: [26, 67] }, k: 3 }); done(); },
    // live: Erik lays 61 while I hold 44 and 52 is held: Squawk (the plate names the fallen)
    husquawk: () => { mid({ leg: 4, hands: H5, k: 4 }); hold(); done(); live(() => { const t = Date.now(); A('Erik', { type: 'play', c: g().hands.Erik[0] }, t - 900); H().tick(S, t - 90); g().deadline = later(2700); }); },
    // the squawk beat, held (static)
    hubreak: () => { mid({ leg: 4, hands: H5, k: 4 }); const t = Date.now() - 1400; A('Erik', { type: 'play', c: 52 }, t); H().tick(S, t + 801); g().deadline = later(60000); done(); },
    // live: I'm the culprit (my 61 lands over Erik's 52): red edge and the buzz on my phone
    husquawkme: () => { mid({ leg: 4, hands: { Sofia: [61, 83], Lukas: [12, 70], Erik: [27, 52, 88], Amara: [5, 39], Mateo: [18, 66] }, k: 5 }); hold(); done();
      live(() => { const t = Date.now(); A(ME, { type: 'play', c: 61 }, t - 900); H().tick(S, t - 90); g().deadline = later(2700); }); },
    // live: Lukas and Erik tap together, the lower arrives second: Crossed wings
    hucrossed: () => { mid({ leg: 4, hands: { Sofia: [61, 83], Lukas: [44, 70], Erik: [46, 88], Amara: [5, 39], Mateo: [18, 66] }, k: 3 }); done();
      live(() => { const t = Date.now(), G = g(); A('Erik', { type: 'play', c: 46, v: G.v, ms: t - 150 - G.vAt[G.v] }, t - 60); A('Lukas', { type: 'play', c: 44, v: G.v, ms: t - 120 - G.vAt[G.v] }, t); }); },
    // live: the last holder raises: the Tailwind blows
    huwind: () => { mid({ leg: 5, hands: { Sofia: [31, 77], Lukas: [12, 70], Erik: [27, 52, 88], Amara: [8, 39], Mateo: [18, 66] } }); A(ME, { type: 'wind', on: true }); A('Lukas', { type: 'wind', on: true }); A('Erik', { type: 'wind', on: true }); A('Amara', { type: 'wind', on: true }); done();
      live(() => { A('Mateo', { type: 'wind', on: true }); g().stageAt = Date.now(); g().deadline = later(2200); }); },
    huwindbeat: () => { mid({ leg: 5, hands: { Sofia: [31, 77], Lukas: [12, 70], Erik: [27, 52, 88], Amara: [8, 39], Mateo: [18, 66] } }); const t = Date.now() - 700; S.players.forEach(p => A(p.name, { type: 'wind', on: true }, t)); g().deadline = later(60000); done(); },
    // a leg flown without a sound; a feather back (leg 2)
    huclear: () => { mid({ leg: 2, hands: { Sofia: [23, 71], Lukas: [8, 50], Erik: [36, 64], Amara: [14, 77], Mateo: [42, 59] }, k: 9, ago: 3000 }); layLow(1, Date.now() - 600, 0); g().deadline = later(60000); done(); },
    // the last 3 s of the ritual
    hureadyurgent: () => { start(); toLeg(3); A('Lukas', { type: 'ready' }); g().deadline = later(2600); done(); },
    // a player left: a bot flies Mateo's seat
    huleft: () => { mid({ leg: 4, hands: H5, k: 3 }); H().kick(S, 'Mateo'); done(); },
    // 8 players: one row of cranes
    hu8play: () => { mid({ names: N8, leg: 6, seed: 4, hands: { Sofia: [34, 79], Lukas: [12], Erik: [27, 60], Amara: [5], Mateo: [48], Chloé: [19, 71], Jonas: [55], Ines: [40, 88] }, k: 3 }); lift('Chloé'); lift('Jonas', Date.now() - 200); A('Ines', { type: 'wind', on: true }); done(); },
    hu8ready: () => { start({ names: N8, seed: 4 }); toLeg(6); ['Lukas', 'Amara', 'Chloé', 'Ines'].forEach(n => A(n, { type: 'ready' })); g().deadline = later(6800); done(); },
    // 2 players, the long journey, leg 11: a big hand (15 cards)
    hu2long: () => { start({ names: N2, opts: { legs: 11 }, seed: 3 }); toLeg(11, Date.now() - 60000); fly(Date.now() - 20000); layLow(4, Date.now() - 12000, 2500); done(); },
    hu4play: () => { mid({ names: N4, leg: 5, seed: 5, hands: { Sofia: [17, 49, 63], Lukas: [8, 35, 81], Erik: [22, 58], Amara: [29, 70, 86] }, k: 2 }); lift('Lukas'); done(); },
    // the end: we landed at the Windmills on the last feather / we reached the Winter Lake / 8 players
    huend: () => { toEnd({ seed: 9, rec: 2.5 }); done(); },
    huendwon: () => { toEnd({ seed: 9, won: true, leg: 7, hands: { Sofia: [44, 61], Lukas: [12, 70], Erik: [27, 52, 88], Amara: [5, 39], Mateo: [18, 66] } }); done(); },
    huend8: () => { toEnd({ names: N8, seed: 3, leg: 4, rec: 5, hands: { Sofia: [44, 61, 83], Lukas: [12, 70], Erik: [27, 52, 88], Amara: [5, 39], Mateo: [18, 66], Chloé: [21, 74], Jonas: [33, 79], Ines: [9, 90] }, k: 3 }); done(); },
    // the recording: Sofia's phone (c0) and four bots; the engine's clock runs here (the bots play at their planned moments)
    hushrec: () => { start({ names: N5, bots: true, seed: 5 }); done();
      setInterval(() => { if (S.gameId === 'hush' && S.phase === 'play' && H().tick(S, Date.now())) F.broadcast(); }, 150); }
  };
});
