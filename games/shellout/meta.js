/* Shell Out: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'shellout',
    global: 'ShellOut', ui: 'ShellOutUI', prefix: 'sh',   // window.<global> = the engine, window.<ui> = the screens; data-act="sh-…"
    state: 'sh', opts: 'shOpts',                          // where the game keeps its state and its lobby settings on the room
    icon: '🐌', players: [2, 8], cap: 8,
    scripts: ['engine.js', 'strings.js', 'art.js', 'ui.js'], css: ['shellout.css'], v: '202612061800',
    art: ['shellout'], cover: 1,
    scenes: true                                          // test/scenes/shellout.js
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
