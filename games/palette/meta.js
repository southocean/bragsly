/* Palette: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'palette',
    global: 'Palette', ui: 'PaletteUI', prefix: 'bm',
    state: 'bm', opts: 'bmOpts',
    icon: '🎨', players: [3, 10], cap: 10,
    scripts: ['engine.js', 'strings.js', 'ui.js'], css: ['palette.css'], v: '202612070100',
    art: ['palette'], cover: 6,
    scenes: true, rec: 'palrec'
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
