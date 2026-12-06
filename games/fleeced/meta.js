/* Fleeced: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'fleeced',
    global: 'Fleeced', ui: 'FleecedUI', prefix: 'fc',   // window.<global> = the engine, window.<ui> = the screens; data-act="fc-…"
    state: 'fc', opts: 'fcOpts',                         // where the game keeps its state and its lobby settings on the room
    icon: '🐑', players: [5, 12], cap: 12,
    noSeats: true,                                       // nobody takes turns: everyone chooses at once
    scripts: ['engine.js', 'strings.js', 'art.js', 'ui.js'], css: ['fleeced.css'], v: '202612071800',
    art: ['fleeced'], cover: 1,
    scenes: true                                         // test/scenes/fleeced.js; the recording scene is fleecedrec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
