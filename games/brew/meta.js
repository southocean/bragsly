/* Boom Brew: what the platform needs to know about the game (games/registry.js lists it). Its name and blurb are in
   strings.js; its phone and TV screens live in the shell (app.js) for now. */
(function (root) {
  const meta = {
    id: 'brew',
    base: true,               // the lobby engine: window.Engine, and the game when the room has no other
    icon: '🧪', players: [2, 8], cap: 8,
    scripts: ['engine.js', 'strings.js', 'cards.js', 'tutorial.js'], css: [], v: '202612061900',
    art: ['brew', 'brewcards'], cover: 7, // art/<dir> folders the build ships; cover: art/brew/cover.webp?v=
    tutorial: true
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = meta; else root.GameLoad(meta);
})(this);
