/* Moon Dash: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'moondash',
    global: 'MoonDash', ui: 'MoonDashUI', prefix: 'md',   // window.<global> = the engine, window.<ui> = the screens; data-act="md-…"
    state: 'md', opts: 'mdOpts',                          // where the game keeps its state and its lobby settings on the room
    icon: '🚀', players: [2, 8], cap: 8, noSeats: true,   // everyone flies at once: the seats don't order anything
    scripts: ['engine.js', 'strings.js', 'art.js', 'ui.js'], css: ['moondash.css'], v: '202612071700',
    art: ['moondash'], cover: 1,
    scenes: true                                          // test/scenes/moondash.js; the recording scene is moondashrec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
