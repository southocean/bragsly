/* Mutiny: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'mutiny',
    global: 'Mutiny', ui: 'MutinyUI', prefix: 'mu',      // window.<global> = the engine, window.<ui> = the screens; data-act="mu-…"
    state: 'mu', opts: 'muOpts',                          // where the game keeps its state and its lobby settings on the room
    icon: '⚓', players: [5, 10], cap: 10,                 // the captain's hat moves one seat at a time: the seats are the order
    scripts: ['engine.js', 'strings.js', 'art.js', 'ui.js'], css: ['mutiny.css'], v: '202612071600',
    kits: ['hidden'],                                     // the motif kit games/kits/hidden/ (engine helpers); loaded once per page, built into dist/
    art: ['mutiny'], cover: 1,
    scenes: true                                          // test/scenes/mutiny.js; the recording scene is mutinyrec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
