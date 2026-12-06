/* Who Goes Boo?: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'whoboo',
    global: 'WhoBoo', ui: 'WhoBooUI', prefix: 'wb',      // window.<global> = the engine, window.<ui> = the screens; data-act="wb-…"
    state: 'wb', opts: 'wbOpts',                          // where the game keeps its state and its lobby settings on the room
    icon: '👻', players: [3, 8], cap: 8,                  // a 3 × 4 doll's house: eight tokens still fit the Hall
    scripts: ['engine.js', 'strings.js', 'art.js', 'ui.js'], css: ['whoboo.css'], v: '202612061800',
    art: ['whoboo'], cover: 1,
    scenes: true                                          // test/scenes/whoboo.js
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
