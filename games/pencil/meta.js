/* Pass the Pencil: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'pencil',
    global: 'Pencil', ui: 'PencilUI', prefix: 'pn',      // window.<global> = the engine, window.<ui> = the screens; data-act="pn-…"
    state: 'pn', opts: 'pnOpts',                         // where the game keeps its state and its lobby settings on the room
    icon: '✏️', players: [3, 10], cap: 10,                // the seats are the passing order: you always receive from the seat before you
    scripts: ['prompts.en.js', 'doodles.js', 'engine.js', 'strings.js', 'art.js', 'ui.js'], css: ['pencil.css'], v: '202612081800',
    art: ['pencil'], cover: 1,
    scenes: true, rec: 'pencilrec'                       // test/scenes/pencil.js, and the recording scene (test/record.mjs)
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
