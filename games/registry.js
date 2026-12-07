/* THE list of Bragsly's games, in the order the landing shows them. Everything else discovers the games from here:
   the page (each game's meta.js loads its own files), the router (games/index.js), the build and the server bundle
   (tools/build.mjs writes server/src/games.gen.js), the shot rows (test/shots.mjs) and the recordings.
   Adding a game: its folder games/<id>/ with meta.js (see docs/ROSTER.md, "Adding a game"), then its id here.
   Brew comes first: it is also the lobby engine the others build on. */
(function (root) {
  'use strict';
  const LIST = ['brew', 'zingers', 'oddone', 'palette', 'surething', 'picnic', 'calledit', 'bigfib', 'mine', 'mutiny', 'going', 'hush', 'spin', 'drop', 'shellout', 'highboard', 'fleeced', 'thumbs', 'whoboo', 'moondash', 'pencil'];
  const V = '202612071800'; // bump when a meta.js changes (each game's own files carry the v in its meta)
  /* The moulds (docs/MOULDS.md): one model game per motif, in the order the landing shows them, each with its motif.
     The landing and the game picker show only these (an empty list shows every game; ?all=1 shows every game anyway);
     the rest stay playable by room link and wait to be rebuilt on their mould. The admin puts them first, marked. */
  const MOULDS = {
    zingers: 'Answer & vote', surething: 'Answer & check', palette: 'Clue & guess', pencil: 'Chain',
    oddone: 'Odd secret', fleeced: 'Night & day', mutiny: 'Team missions', highboard: 'Push your luck',
    spin: 'Hand & pile', calledit: 'Tricks', picnic: 'Pick at once', bigfib: 'Raise or call', shellout: 'Bet on chance', hush: 'Quiet co-op',
  };
  // casts (adaptations of a mould) that stay on the landing page anyway, each right after its mould: { id: mould id }
  const SHOWN_CASTS = { brew: 'spin' };
  if (typeof module !== 'undefined' && module.exports) { LIST.moulds = MOULDS; LIST.shownCasts = SHOWN_CASTS; module.exports = LIST; return; }
  root.GAME_MOULDS = MOULDS; root.GAME_SHOWN_CASTS = SHOWN_CASTS;
  // the files of each motif kit, in load order (strings, engine helpers, UI and CSS join the list as the kit grows)
  const KIT_FILES = { hidden: { scripts: ['strings.js', 'hidden.js', 'hidden-ui.js'], css: ['hidden.css'] } };
  root.GAME_LIST = LIST;
  root.GAME_META = root.GAME_META || {};
  // each meta.js calls this as it loads: its stylesheets and scripts go into the page right after it, in order
  // (document.write keeps them parser-blocking, so the engines are ready before games/index.js and app.js run)
  root.GameLoad = function (m) {
    root.GAME_META[m.id] = m;
    const dir = 'games/' + m.id + '/', q = '?v=' + m.v;
    // motif kits (games/kits/<k>/): each kit's files go in once per page, before the game's own (a game names them in meta.kits)
    root.KITS_LOADED = root.KITS_LOADED || {};
    (m.kits || []).forEach(k => {
      if (root.KITS_LOADED[k]) return; root.KITS_LOADED[k] = 1;
      const kd = 'games/kits/' + k + '/', kf = KIT_FILES[k] || { scripts: [k + '.js'] };
      (kf.css || []).forEach(f => document.write('<link rel="stylesheet" href="' + kd + f + q + '">'));
      kf.scripts.forEach(f => document.write('<script src="' + kd + f + q + '"><\/script>'));
    });
    (m.css || []).forEach(f => document.write('<link rel="stylesheet" href="' + dir + f + q + '">'));
    m.scripts.forEach(f => document.write('<script src="' + dir + f + q + '"><\/script>'));
    if (root.GAME_TEST && m.scenes) document.write('<script src="test/scenes/' + m.id + '.js' + q + '"><\/script>'); // the shot harness
  };
  LIST.forEach(id => document.write('<script src="games/' + id + '/meta.js?v=' + V + '"><\/script>'));
})(this);
