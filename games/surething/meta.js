/* Sure Thing: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'surething',
    global: 'SureThing', ui: 'SureThingUI', prefix: 'qz',   // window.<global> = the engine, window.<ui> = the screens; data-act="qz-…"
    state: 'qz', opts: 'qzOpts',                           // where the game keeps its state and its lobby settings on the room
    icon: '📺', players: [2, 12], cap: 12,
    noSeats: true,                                         // everyone answers at once: the seats don't order anything
    scripts: ['questions.en.js', 'engine.js', 'strings.js', 'ui.js'], css: ['surething.css'], v: '202612062130',
    art: ['surething'], cover: 1,
    scenes: true                                           // test/scenes/surething.js; the recording scene is surethingrec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
