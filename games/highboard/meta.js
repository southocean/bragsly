/* High Board: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'highboard',
    global: 'HighBoard', ui: 'HighBoardUI', prefix: 'hb',  // window.<global> = the engine, window.<ui> = the screens; data-act="hb-…"
    state: 'hb', opts: 'hbOpts',                            // where the game keeps its state and its lobby settings on the room
    icon: '🏊', players: [2, 8], cap: 8,                    // turns go round the seats from the seat after the dealer
    scripts: ['engine.js', 'strings.js', 'art.js', 'ui.js'], css: ['highboard.css'], v: '202612061630',
    art: ['highboard'], cover: 1,
    scenes: true                                            // test/scenes/highboard.js; the recording scene is highboardrec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
