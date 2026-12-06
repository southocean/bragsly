/* Called It!: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'calledit',
    global: 'CalledIt', ui: 'CalledItUI', prefix: 'ci', // window.<global> = the engine, window.<ui> = the screens; data-act="ci-…"
    state: 'ci', opts: 'ciOpts',                        // where the game keeps its state and its lobby settings on the room
    icon: '🃏', players: [3, 7], cap: 7,
    scripts: ['engine.js', 'strings.js', 'ui.js'], css: ['calledit.css'], v: '202612062100',
    art: ['calledit'], cover: 1,
    scenes: true                                        // test/scenes/calledit.js; the recording scene is calleditrec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
