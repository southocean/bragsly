/* Fox & Owl: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'drop',
    global: 'DeadDrop', ui: 'DeadDropUI', prefix: 'dd',  // window.<global> = the engine, window.<ui> = the screens; data-act="dd-…"
    state: 'dd', opts: 'ddOpts',                          // where the game keeps its state and its lobby settings on the room
    icon: '🗂️', players: [4, 10], cap: 10,
    noSeats: true,                                        // the rings are dealt inside the game: seat order means nothing
    scripts: ['words.js', 'engine.js', 'strings.js', 'art.js', 'ui.js'], css: ['drop.css'], v: '202612080100',
    art: ['drop'], cover: 2,                         // bump with every new cover.webp (the rules image uses it too)
    scenes: true                                          // test/scenes/drop.js; the recording scene is droprec
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
