/* Sold! (id going): what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'going',
    global: 'GoingGone', ui: 'GoingGoneUI', prefix: 'gg', // window.<global> = the engine, window.<ui> = the screens; data-act="gg-…"
    state: 'gg', opts: 'ggOpts',                         // where the game keeps its state and its lobby settings on the room
    icon: '🔨', players: [3, 7], cap: 7,                 // turns go round the seats, so seat order is turn order
    scripts: ['engine.js', 'strings.js', 'ui.js'], css: ['going.css'], v: '202612061800',
    art: ['going'], cover: 1,
    scenes: true                                         // test/scenes/going.js; the recording scene is goingrec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
