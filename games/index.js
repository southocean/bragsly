/* Bragsly: the game router. One room, one lobby (names, seats, host: games/brew/engine.js keeps those),
   and whichever game the room is set to runs on top. Works in the browser (window.Games) and on the server. */
(function (root) {
  'use strict';
  function make(E, Zingers, OddOne, Palette) {
    const MOD = { brew: E, zingers: Zingers, oddone: OddOne, palette: Palette };
    const STATE = { zingers: 'cg', oddone: 'sp', palette: 'bm' };          // where each game keeps its state on the room
    const OPTS = { zingers: 'cgOpts', oddone: 'spOpts', palette: 'bmOpts' };
    const CAP = { zingers: 10, oddone: 12, palette: 10 };                  // seats per game (Boom Brew: 8)
    const cap = g => CAP[g] || 8;
    const LIST = Object.keys(MOD).filter(k => MOD[k]);
    const id = s => (MOD[s.gameId] && s.gameId) || 'brew';
    const G = s => MOD[id(s)];
    return {
      LIST,
      id,
      CAP, cap,
      view(s, name, now) {
        const g = id(s);
        const v = (g !== 'brew' && s.phase !== 'lobby' && s[STATE[g]]) ? G(s).view(s, name, now) : E.view(s, name, now);
        v.gameId = g;
        Object.keys(OPTS).forEach(k => { if (MOD[k]) v[OPTS[k]] = Object.assign({}, MOD[k].DEFAULTS, s[OPTS[k]] || {}); });
        v.seatCap = cap(g);
        return v;
      },
      start: s => G(s).start(s),
      again: s => G(s).again(s),
      act: (s, n, m, t) => G(s).act(s, n, m, t),
      tick: (s, t) => G(s).tick(s, t),
      needed: s => G(s).needed(s),
      botMove: (s, n) => G(s).botMove(s, n),
      kick: (s, n) => G(s).kick(s, n),
      due: s => (G(s).due ? G(s).due(s) : []),
      // the host switches the room to another game between games
      setGame(s, g) {
        if (LIST.indexOf(g) < 0) return 'Unknown game';
        if (s.phase === 'play') return 'Finish this game first';
        if (Object.keys(s.claims || {}).length > cap(g)) return 'Too many at the table for this game (' + cap(g) + ' at most)';
        if (s.phase === 'over') G(s).again(s);
        s.gameId = g;
        return null;
      },
      // lobby settings of the current game (only the values each game lists in OPTS_OK are accepted)
      setOpts(s, o, g) {
        g = g || id(s);
        if (s.phase === 'play') return 'Change this between games';
        if (!OPTS[g]) return 'This game has no settings';
        o = o || {};
        const cur = Object.assign({}, MOD[g].DEFAULTS, s[OPTS[g]] || {});
        const ok = MOD[g].OPTS_OK || {};
        Object.keys(o).forEach(k => {
          if (!ok[k]) return;
          const want = typeof ok[k][0] === 'number' ? +o[k] : String(o[k]);
          if (ok[k].indexOf(want) >= 0) cur[k] = want;
        });
        s[OPTS[g]] = cur;
        return null;
      }
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Games = make(root.Engine, root.Zingers, root.OddOne, root.Palette);
})(this);
