/* Thumbs Down: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'thumbs',
    global: 'ThumbsDown', ui: 'ThumbsUI', prefix: 'td',   // window.<global> = the engine, window.<ui> = the screens; data-act="td-…"
    state: 'td', opts: 'tdOpts',                          // where the game keeps its state and its lobby settings on the room
    icon: '👎', players: [4, 8], cap: 8,                   // turns go round the seats: the seats are the order (and the reach)
    scripts: ['engine.js', 'strings.js', 'art.js', 'ui.js'], css: ['thumbs.css'], v: '202612071800',
    art: ['thumbs'], cover: 1,
    scenes: true                                          // test/scenes/thumbs.js; the recording scene is thumbsrec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
