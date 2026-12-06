/* Mine!: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'mine',
    global: 'Mine', ui: 'MineUI', prefix: 'mn',          // window.<global> = the engine, window.<ui> = the screens; data-act="mn-…"
    state: 'mn', opts: 'mnOpts',                          // where the game keeps its state and its lobby settings on the room
    icon: '🔎', players: [2, 10], cap: 10,
    noSeats: true,                                        // no turn order: everyone races at once
    scripts: ['engine.js', 'strings.js', 'symbols.js', 'ui.js'], css: ['mine.css'], v: '202612071300',
    art: ['mine'], cover: 1,
    scenes: true                                          // test/scenes/mine.js; the recording scene is minerec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
