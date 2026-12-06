/* Bragsly: the game router. One room, one lobby (names, seats, host: games/brew/engine.js keeps those),
   and whichever game the room is set to runs on top. Works in the browser (window.Games) and on the server.
   make(E, games): games is [{ meta, engine }] in registry order (games/registry.js; meta = games/<id>/meta.js). */
(function (root) {
  'use strict';
  function make(E, games) {
    const MOD = {}, STATE = {}, OPTS = {}, CAP = {};
    games.forEach(g => {
      const m = g.meta;
      MOD[m.id] = g.engine;
      if (m.state) STATE[m.id] = m.state;  // where each game keeps its state on the room
      if (m.opts) OPTS[m.id] = m.opts;     // and its lobby settings
      CAP[m.id] = m.cap || 8;              // seats per game
    });
    const cap = g => CAP[g] || 8;
    if (E && E.setCaps) E.setCaps(cap); // the lobby's claim check reads the same caps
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
      // a quiet move is stored by the engine but not broadcast (the game lists the move types in QUIET; see server/src/index.js)
      quiet: (s, m) => !!(m && s.phase === 'play' && G(s).QUIET && G(s).QUIET.indexOf(m.type) >= 0),
      // the host switches the room to another game between games
      setGame(s, g) {
        if (LIST.indexOf(g) < 0) return { k: 'err.unknownGame', p: {} };
        if (s.phase === 'play') return { k: 'err.finishFirst', p: {} };
        if (Object.keys(s.claims || {}).length > cap(g)) return { k: 'err.tooMany', p: { n: cap(g) } };
        if (s.phase === 'over') G(s).again(s);
        s.gameId = g;
        return null;
      },
      // lobby settings of the current game (only the values each game lists in OPTS_OK are accepted)
      setOpts(s, o, g) {
        g = g || id(s);
        if (s.phase === 'play') return { k: 'err.changeBetween', p: {} };
        if (!OPTS[g]) return { k: 'err.noSettings', p: {} };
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
  if (typeof module !== 'undefined' && module.exports) module.exports = make;
  else root.Games = make(root.Engine, root.GAME_LIST.map(id => { const m = root.GAME_META[id]; return { meta: m, engine: m.base ? root.Engine : root[m.global] }; }));
})(this);
