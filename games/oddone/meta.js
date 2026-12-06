/* Odd One Out: what the platform needs to know about the game (games/registry.js lists it). Name and blurb: strings.js. */
(function (root) {
  const meta = {
    id: 'oddone',
    global: 'OddOne', ui: 'OddOneUI', prefix: 'sp',
    state: 'sp', opts: 'spOpts',
    icon: '🎭', players: [4, 12], cap: 12,
    scripts: ['words.js', 'engine.js', 'strings.js', 'ui.js'], css: ['oddone.css'], v: '202612070100',
    art: ['oddone'], cover: 7,
    scenes: true, rec: 'sprec'
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
