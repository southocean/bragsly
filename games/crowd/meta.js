/* Crowd Pleaser: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'crowd',
    global: 'CrowdPleaser', ui: 'CrowdPleaserUI', prefix: 'cp',   // window.<global> = the engine, window.<ui> = the screens; data-act="cp-…"
    state: 'cp', opts: 'cpOpts',                                  // where the game keeps its state and its lobby settings on the room
    icon: '🎺', players: [2, 8], cap: 8,
    scripts: ['cast.js', 'engine.js', 'strings.js', 'art.js', 'ui.js'], css: ['crowd.css'], v: '202612072000',
    art: ['crowd'], cover: 1,
    scenes: true                                                  // test/scenes/crowd.js
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
