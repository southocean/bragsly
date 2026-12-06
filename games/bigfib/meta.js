/* Big Fib: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'bigfib',
    global: 'BigFib', ui: 'BigFibUI', prefix: 'bf', // window.<global> = the engine, window.<ui> = the screens; data-act="bf-…"
    state: 'bf', opts: 'bfOpts',                    // where the game keeps its state and its lobby settings on the room
    icon: '🦝', players: [2, 8], cap: 8,           // turns go round the seats, so seat order is turn order
    scripts: ['engine.js', 'strings.js', 'art.js', 'ui.js'], css: ['bigfib.css'], v: '202612070100',
    art: ['bigfib'], cover: 1,
    scenes: true                                    // test/scenes/bigfib.js; the recording scene is bigfibrec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
