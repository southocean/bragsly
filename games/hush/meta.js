/* Hush: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'hush',
    global: 'Hush', ui: 'HushUI', prefix: 'hu',          // window.<global> = the engine, window.<ui> = the screens; data-act="hu-…"
    state: 'hu', opts: 'huOpts',                         // where the game keeps its state and its lobby settings on the room
    icon: '🕊️', players: [2, 8], cap: 8,                 // no turns: seat order only places the cranes on screen
    scripts: ['engine.js', 'strings.js', 'ui.js'], css: ['hush.css'], v: '202612070500',
    art: ['hush'], cover: 1,
    scenes: true                                         // test/scenes/hush.js; the recording scene is hushrec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
