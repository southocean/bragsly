/* Zingers: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'zingers',
    global: 'Zingers', ui: 'ZingersUI', prefix: 'cg', // window.<global> = the engine, window.<ui> = the screens; data-act="cg-…"
    state: 'cg', opts: 'cgOpts',                       // where the game keeps its state and its lobby settings on the room
    icon: '🎤', players: [3, 10], cap: 10,
    noSeats: true,                                     // turn order does not follow the seats (pairs are shuffled)
    scripts: ['engine.js', 'strings.js', 'ui.js'], css: ['zingers.css'], v: '202612070100',
    art: ['zingers'], cover: 9,
    scenes: true, rec: 'cgrec'                         // test/scenes/zingers.js, and the recording scene (test/record.mjs)
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
