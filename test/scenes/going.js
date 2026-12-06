/* Going Gone harness rigs (scene goingrec is the recording). Seat order: Sofia (the phone, c0), Lukas, Erik, Amara, Mateo,
   Chloé, Jonas. Every state is reached with real engine moves (bots play the sale up to the moment we want); a scene that
   needs a particular lot on the block swaps it in from the deck (or from the withdrawn pile), and gives a player a lot the
   same way, so every number is still in exactly one place. window.__ggGo() plays the scene's next move live (rows call it),
   so the coin, the lot and the compliments fly. */
window.MORE_SCENES.push(rig => {
  const { S, Gm, F, claimAll, seeded, later } = rig;
  const ME = 'Sofia';
  const N7 = ['Sofia', 'Lukas', 'Erik', 'Amara', 'Mateo', 'Chloé', 'Jonas'];
  const N5 = N7.slice(0, 5), N3 = N7.slice(0, 3), N4 = N7.slice(0, 4);
  const g = () => S.gg;
  const done = () => { S.events = []; };
  const A = (n, m) => { const e = Gm.act(S, n, m, Date.now()); if (e) console.warn('gg scene:', n, JSON.stringify(m), e); };
  const tk = () => { if (g().deadline) g().deadline = Date.now(); Gm.tick(S, Date.now()); };
  const hold = ms => { g().deadline = later(ms || 60000); };
  const cur = () => S.players[g().turn].name;
  const idx = n => S.players.findIndex(p => p.name === n);
  const live = f => { window.__ggGo = () => { f(); F.broadcast(); }; };
  function start(o) {
    o = o || {}; Math.random = seeded(o.seed || 11); S.gameId = 'going'; claimAll(o.names || N5);
    S.phase = 'lobby'; S.ggOpts = Object.assign({ turnSec: 15, hints: 'on' }, o.opts || {}); Gm.start(S);
  }
  // bots play (no compliments unless o.gifts) until `stop()` holds at the start of a decision
  function play(stop, o) {
    o = o || {};
    for (let i = 0; i < 4000 && S.phase === 'play'; i++) {
      if (g().stage === 'turn' && stop()) return;
      const need = Gm.needed(S);
      if (!need.length) { tk(); continue; }
      const n = need[0]; let m = Gm.botMove(S, n);
      if (m.type === 'gift' && !o.gifts) m = g().coins[n] > 0 ? { type: 'pass' } : { type: 'take' };
      A(n, m);
    }
  }
  // move lot x from wherever it waits (the deck or the withdrawn pile) onto the block, the lot there taking its place
  function put(x) {
    const G = g(); if (G.lot === x) return;
    let i = G.deck.indexOf(x);
    if (i >= 0) { G.deck[i] = G.lot; G.lot = x; return; }
    i = G.out.indexOf(x);
    if (i >= 0) { G.out[i] = G.lot; G.out.sort((a, b) => a - b); G.lot = x; }
  }
  // give player n lot x from the deck or the withdrawn pile (a withdrawn number takes a deck lot's place, so the sale length holds)
  function give(n, x) {
    const G = g(); let i = G.deck.indexOf(x);
    if (i >= 0) G.deck.splice(i, 1);
    else { i = G.out.indexOf(x); if (i < 0) return; G.out.splice(i, 1, G.deck.pop()); G.out.sort((a, b) => a - b); }
    G.lots[n].push(x); G.lots[n].sort((a, b) => a - b);
  }
  // the first run of k numbers from `from` up that nobody holds yet (each still in the deck or withdrawn)
  const avail = x => x !== g().lot && (g().deck.indexOf(x) >= 0 || g().out.indexOf(x) >= 0);
  function run(k, from) { for (let x = from; x <= 34; x++) { let ok = true; for (let j = 0; j < k; j++) if (!avail(x + j)) ok = false; if (ok) return x; } return from; }
  // my turn, after `sold` lots have gone
  const toMe = (sold, o) => play(() => g().sold >= sold && cur() === ME, o);
  const toOther = (sold, n, o) => play(() => g().sold >= sold && cur() === (n || 'Erik'), o);
  // a pot already on the lot: the players before me said No bid
  function pot(k) { const n = S.players.length; for (let j = k; j > 0; j--) { const p = S.players[(idx(ME) - j + n) % n].name; g().coins[p]--; g().pot++; } g().passRun = k; }
  function toEnd(o) { start(o); play(() => false, { gifts: true }); g().stageAt = Date.now() - 12000; F.lobbyIn = 26000; }

  return {
    gglobby: () => { S.gameId = 'going'; claimAll(N5); done(); },
    gglobby7: () => { S.gameId = 'going'; claimAll(N7); S.ggOpts = { turnSec: 25, hints: 'on' }; done(); },
    // the first lot comes up
    ggdeal: () => { start(); g().stageAt = Date.now() - 250; hold(1500); done(); },
    // someone else's turn mid-sale (5 players)
    ggwait: () => { start(); toOther(8, 'Erik'); put(26); hold(11000); done(); },
    // my turn: a costly lot, two coins on it (No bid wears the ring)
    ggmine: () => { start(); toMe(8); put(29); pot(2); hold(12000); done(); },
    // my turn: the lot fits my set (the ghost card shows where it goes; the peek says free)
    ggfits: () => { start(); toMe(7); const x = run(3, 16); give(ME, x); give(ME, x + 1); put(x + 2); pot(1); hold(12000); done(); },
    // my turn: the lot joins two of my sets
    ggbridge: () => { start(); toMe(7); const x = run(3, 20); give(ME, x); give(ME, x + 2); put(x + 1); hold(12000); done(); },
    // my purse is empty: I must take it (Take it wears the ring)
    ggbroke: () => { start(); toMe(10); put(31); pot(3); g().coins[ME] = 0; g().gift[ME] = false; hold(10000); done(); },
    // the last 5 seconds on my turn
    ggurgent: () => { start(); toMe(8); put(29); pot(2); hold(4200); done(); },
    ggnoclock: () => { start({ opts: { turnSec: 0 } }); toMe(8); put(29); pot(2); done(); },
    ggnohint: () => { start({ opts: { hints: 'off' } }); toMe(8); put(29); pot(2); hold(12000); done(); },
    // a lot that went round the room: the pot is fat
    gglap: () => { start(); toOther(9, 'Lukas'); put(33); for (let k = 0; k < 6; k++) { const n = cur(); if (g().coins[n] <= 0) g().coins[n] = 2; A(n, { type: 'pass' }); } hold(12000); done(); },
    // live: Lukas takes the lot (it flies to his seat with its coins; Gone!)
    ggtake: () => { start(); toOther(8, 'Lukas'); put(27); pot(0); A('Lukas', { type: 'pass' }); A('Erik', { type: 'pass' }); A('Amara', { type: 'pass' }); A('Mateo', { type: 'pass' }); A(ME, { type: 'pass' }); hold(12000); done(); live(() => A('Lukas', { type: 'take' })); },
    // live: Lukas sends me lot 33 with compliments (my phone: red edge, buzz)
    gggift: () => { start(); toOther(10, 'Lukas'); put(33); hold(12000); done(); live(() => A('Lukas', { type: 'gift', to: ME })); },
    // the took beat, held: the lot is gone from the block, the next one comes up for the taker
    ggtook: () => { start(); toOther(8, 'Lukas'); put(27); A('Lukas', { type: 'pass' }); A('Erik', { type: 'pass' }); A('Amara', { type: 'take' }); g().stageAt = Date.now() - 900; hold(); done(); },
    gggiftbeat: () => { start(); toOther(10, 'Lukas'); put(33); A('Lukas', { type: 'gift', to: 'Amara' }); g().stageAt = Date.now() - 1500; hold(); done(); },
    // 7 players (a full table) and 3 players (the smallest)
    gg7wait: () => { start({ names: N7, seed: 4 }); toOther(9, 'Chloé'); put(25); hold(11000); done(); },
    gg7mine: () => { start({ names: N7, seed: 4 }); toMe(12); put(30); pot(3); hold(12000); done(); },
    gg3mine: () => { start({ names: N3, seed: 6 }); toMe(12); put(21); pot(1); hold(12000); done(); },
    gg3wait: () => { start({ names: N3, seed: 6 }); toOther(12, 'Lukas'); put(14); hold(9000); done(); },
    gg4late: () => { start({ names: N4, seed: 8 }); toMe(19); pot(2); hold(12000); done(); },
    // a player left: the house bids for them
    ggleft: () => { start(); toOther(6, 'Erik'); Gm.kick(S, 'Mateo'); put(28); hold(11000); done(); },
    // the end
    ggend: () => { toEnd({ seed: 9 }); done(); },
    ggend7: () => { toEnd({ names: N7, seed: 3 }); done(); },
    ggend3: () => { toEnd({ names: N3, seed: 5 }); done(); },
    // the recording: a fresh 4-player game; the bots and Sofia's phone play it through
    goingrec: () => { start({ names: N4, seed: 5 }); done(); }
  };
});
