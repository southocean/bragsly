/* Picnic Pass: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'picnic',
    global: 'Picnic', ui: 'PicnicUI', prefix: 'pc', // window.<global> = the engine, window.<ui> = the screens; data-act="pc-…"
    state: 'pc', opts: 'pcOpts',                    // where the game keeps its state and its lobby settings on the room
    icon: '🧺', players: [2, 8], cap: 8,           // the pass goes round the seats, so seat order is turn order
    scripts: ['engine.js', 'strings.js', 'art.js', 'ui.js'], css: ['picnic.css'], v: '202612070400',
    art: ['picnic'], cover: 1,
    scenes: true                                    // test/scenes/picnic.js; the recording scene is picnicrec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
