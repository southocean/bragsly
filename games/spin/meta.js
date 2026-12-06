/* Spin Cycle: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'spin',
    global: 'SpinCycle', ui: 'SpinCycleUI', prefix: 'sc',  // window.<global> = the engine, window.<ui> = the screens; data-act="sc-…"
    state: 'sc', opts: 'scOpts',                           // where the game keeps its state and its lobby settings on the room
    icon: '🧺', players: [2, 8], cap: 8,                   // play goes round the seats: the seats are the order
    scripts: ['engine.js', 'strings.js', 'art.js', 'ui.js'], css: ['spin.css'], v: '202612072200',
    art: ['spin'], cover: 1,
    scenes: true                                           // test/scenes/spin.js; the recording scene is spinrec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
