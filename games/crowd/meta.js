/* Crowd Pleaser: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'crowd',
    global: 'CrowdPleaser', ui: 'CrowdPleaserUI', prefix: 'cp',   // window.<global> = the engine, window.<ui> = the screens; data-act="cp-…"
    state: 'cp', opts: 'cpOpts',                                  // where the game keeps its state and its lobby settings on the room
    icon: '🎺', players: [2, 8], cap: 8,
    scripts: ['cast.js', 'engine.js', 'strings.js'], css: [], v: '202612071200',   // the UI phase adds ui.js and the css
    art: ['crowd'], cover: 0,
    scenes: false
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
