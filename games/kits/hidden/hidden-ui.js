/* Hidden-roles kit, UI half (browser only): window.HiddenUI.make(cfg) -> U. Every component returns an HTML string and draws
   with classes `hk-*` (laid out by hidden.css, themed by the --hk-* variables) plus the game's own `<prefix>-*` class, so a
   game can still hook or tune any piece. The kit never writes player-visible text of its own: strings come from the game's
   table first, then the kit's 'hk' table (strings.js); the game passes the rest (lines, labels, art) as parameters.
   cfg: { prefix: 'mu', ns: 'mutiny' (the game's string namespace), av: (name, size) => html, icon: (key, cls) => html,
          K: () => window.Arena, tickStages: ['deal', 'vote'] (the only stages where a seat shows a done tick) }
   Rules the components enforce (docs/kits/hidden-roles.md): one card size and one ink for every role; no names and no counts in
   a secret stage; every delay measured from the stage clock; a leaver's seat stays, struck; votes are final. */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  function make(cfg) {
    const p = cfg.prefix, K = cfg.K || (() => root.Arena), av = cfg.av, ticks = cfg.tickStages || ['deal', 'vote'];
    const cl = n => 'hk-' + n + ' ' + p + '-' + n;                      // kit class + the game's hook class
    const s = (k, vars) => { const gk = cfg.ns + '.' + k; return I18N.t(I18N.has(gk) ? gk : 'hk.' + k, vars); };
    const U = { esc, s, cl };

    /* ---------- helpers ---------- */
    U.since = (v, ago) => (ago || 0) + (Date.now() - (v.receivedAt || Date.now()));
    U.dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
    U.me = v => v.players.find(q => q.name === v.me);
    U.who = (v, n, tv) => (n === v.me && !tv ? s('you') : esc(n));
    U.whoLc = (v, n, tv) => (n === v.me && !tv ? s('you.lc') : esc(n));
    U.andList = l => (l.length < 2 ? l.join('') : s('and', { a: l.slice(0, -1).join(', '), b: l[l.length - 1] }));
    // a row of faces that can't outgrow its slot: past max, the first max-1 and a "+n" chip
    U.faceRow = (list, f, max) => (list.length > max ? list.slice(0, max - 1).map(f).join('') + '<i class="' + cl('more') + '">+' + (list.length - max + 1) + '</i>' : list.map(f).join(''));
    // the refused tap: the same shake for every role, no words
    U.shake = el => { if (!el) return; const c = ['hk-shake', p + '-no']; c.forEach(x => el.classList.remove(x)); void el.offsetWidth; c.forEach(x => el.classList.add(x)); };

    /* ---------- the role reveal: the held card ---------- */
    // spec: { art: cls => html, title, goal, blocks: [html], foot }. The ONLY way to draw a face: one size, one ink for every role.
    U.cardFace = spec => '<div class="' + cl('cf') + '">' + (spec.art ? spec.art(cl('cfart')) : '') + '<h3>' + spec.title + '</h3><p class="' + cl('cfl') + '">' + spec.goal + '</p>' +
      (spec.blocks || []).join('') + (spec.foot ? '<p class="' + cl('cfc') + '">' + spec.foot + '</p>' : '') + '</div>';
    // the kit owns the hold state: U.peek.open is whether the card is up, U.peek.holding whether a finger is on it,
    // U.peek.ctx the shell's ctx of the last draw (the game sets it in phone())
    const pk = U.peek = { open: false, holding: false, key: '', timer: 0, ctx: null };
    // a change of stage closes the card (unless a finger holds it); returns true when the key changed
    U.peekKey = key => { if (pk.key === key) return false; pk.key = key; if (!pk.holding) pk.open = false; return true; };
    // the closed card bar; spec: { act, big (the deal, not yet looked) }
    U.heldBar = (v, spec) => {
      if (!U.me(v) || !v.role) return '';
      return '<div class="' + cl('mine') + (spec.big ? ' call' : '') + (pk.open ? ' open' : '') + '" data-act="' + spec.act + '"><span class="' + cl('back') + '"></span><b>' + (pk.open ? s('my.close') : spec.big ? s('my.peekBig') : s('my.peek')) + '</b></div>';
    };
    // the open card lies over the table while it is held; spec: { act, face: html }
    U.heldOpen = (v, spec) => (pk.open && v.role ? '<div class="' + cl('open') + '" data-act="' + spec.act + '">' + spec.face + '</div>' : '');
    // desktop: a click opens the card for 4 s (or until clicked again, or the stage moves on); phones hold (bindPeek)
    U.peekClick = ctx => { if (pk.holding) return; pk.open = !pk.open; clearTimeout(pk.timer); if (pk.open) pk.timer = setTimeout(() => { pk.open = false; pk.ctx && pk.ctx.render(); }, 4000); ctx.render(); };
    // once: touchstart on the bar or the card opens it, touchend/cancel closes it
    let bound = false;
    U.bindPeek = () => {
      if (bound || typeof document === 'undefined') return; bound = true;
      const down = e => { const el = e.target.closest && e.target.closest('.hk-mine, .hk-open'); if (!el) return; pk.holding = true; pk.open = true; pk.ctx && pk.ctx.render(); };
      const up = () => { if (!pk.holding) return; setTimeout(() => { pk.holding = false; }, 50); pk.open = false; pk.ctx && pk.ctx.render(); };
      document.addEventListener('touchstart', down, { passive: true }); document.addEventListener('touchend', up); document.addEventListener('touchcancel', up);
    };

    /* ---------- the action slot: waiting, the secret stage, the vote ---------- */
    // the clock on a button row (null when there is none): zero = what the clock does at zero; skip = stages without one
    U.clock = (v, zero, skip) => (zero && v.ms != null && !v.beat && v.msTotal && (skip || []).indexOf(v.stage) < 0 ? { end: (v.receivedAt || Date.now()) + (v.ms || 0), total: v.msTotal, zero } : null);
    U.wait = (txt, clk) => '<div class="pk-turn"><div class="pk-btns cols1">' + K().clockIn('<div class="pk-wait-row ' + cl('wait') + '"><span data-fit>' + txt + '</span></div>', clk || null) + '</div></div>';
    U.one = (btn, clk) => '<div class="pk-turn"><div class="pk-btns cols1">' + K().clockIn(btn, clk && Object.assign({}, clk, { pending: true })) + '</div></div>';
    U.two = (a, b, clk) => '<div class="pk-turn"><div class="pk-btns ' + cl('two-btn') + '">' + K().clockIn(a + b, clk && Object.assign({}, clk, { pending: true })) + '</div></div>';
    // "Waiting for A, B" up to two names, "Waiting for 3 more" past that (never in a secret stage)
    U.waitNames = list => (list.length <= 2 ? s('wait.names', { who: list.map(esc).join(', ') }) : s('wait.n', { n: list.length }));
    // the secret stage: whoever is still deciding is the one with a real choice, so no names and no count; just the one line
    U.secretWait = (txt, clk) => U.wait(txt, clk);
    // the vote: two buttons 50/50, the default wears the clock. spec: { act, yes, no (labels), cls: [yesGameCls, noGameCls], clk }
    U.votePanel = (v, spec) => U.two(
      '<button class="btn timed ' + cl('yes') + ' ' + (spec.cls ? spec.cls[0] : '') + '" data-act="' + spec.act + '" data-aye="1"><span data-fit>' + spec.yes + '</span></button>',
      '<button class="btn ghost ' + cl('no') + ' ' + (spec.cls ? spec.cls[1] : '') + '" data-act="' + spec.act + '" data-aye="0"><span data-fit>' + spec.no + '</span></button>', spec.clk);
    // after voting (votes are final): "You said Aye · 4 to go"; label = the word of my vote
    U.voted = (v, spec) => U.wait(s('wait.voted', { v: spec.label, n: v.players.filter(q => !q.done && !q.gone).length }), spec.clk);
    U.waitAll = clk => U.wait(s('wait.all'), clk);
    // the seat's done tick: only in the stages that list it, never in a secret one
    U.tick = (v, q) => (ticks.indexOf(v.stage) >= 0 && q.done ? '<i class="' + cl('ok') + '">✓</i>' : '');

    /* ---------- the leaver ---------- */
    U.nameOf = (v, q, tv) => (q.gone ? '<s>' + U.who(v, q.name, tv) + '</s>' : U.who(v, q.name, tv));
    U.leftTag = () => '<small class="' + cl('left') + '">' + s('seat.left') + '</small>';
    // a leaver (or someone not in the game) gets no buttons
    U.inGame = v => { const m = U.me(v); return !!m && !m.gone; };

    /* ---------- the end ---------- */
    U.endBar = v => '<div class="pk-act"><div class="pk-turn ' + cl('endbar') + '">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div>';
    U.highlights = (list, max) => (list.length ? '<ul class="' + cl('hl') + '">' + list.slice(0, max).map(x => '<li>' + x + '</li>').join('') + '</ul>' : '');
    // spec: { tv, side (class), title, art: html, won: true | false | null (no line), order: [players], rowCls: q => class,
    //   sub: q => html under the name, tag: (q, i, at) => html (at(ms) is the animation-delay for ms after this row turns),
    //   rolesTitle, storyTitle, story: html under the story title, R0: 500, RS: 260 }
    U.endScreen = (v, spec) => {
      const tv = !!spec.tv, el = U.since(v, v.stageAgo), R0 = spec.R0 == null ? 500 : spec.R0, RS = spec.RS == null ? 260 : spec.RS, n = spec.order.length;
      const rows = '<ol class="' + cl('roles') + (n > 5 ? ' two' : '') + '" style="--rows:' + (n > 5 ? Math.ceil(n / 2) : n) + '">' + spec.order.map((q, i) =>
        '<li class="' + spec.rowCls(q) + (q.name === v.me && !tv ? ' me' : '') + '" style="' + U.dl(R0 + i * RS - el) + '">' + av(q.name, tv ? 'md' : 'sm') +
        '<span class="' + cl('rn') + '"><b>' + U.who(v, q.name, tv) + '</b>' + (spec.sub ? spec.sub(q) : '') + '</span>' + spec.tag(q, i, ms => U.dl(R0 + i * RS + ms - el)) + '</li>').join('') + '</ol>';
      const after = R0 + n * RS + 300;
      const head = '<div class="' + cl('endhead') + '">' + (spec.art || '') + '<div><h2 class="' + cl('endt') + '" data-fit>' + spec.title + '</h2>' +
        (spec.won == null ? '' : '<p class="' + cl('mine-res') + (spec.won ? ' won' : '') + '">' + s(spec.won ? 'end.won' : 'end.lost') + '</p>') + '</div></div>';
      const story = '<div class="' + cl('story') + '" style="' + U.dl(after - el) + '"><h4>' + spec.storyTitle + '</h4>' + spec.story + '</div>';
      return '<div class="' + cl('end') + ' side-' + (spec.side || 'none') + (tv ? ' tv' : '') + '" data-key="end' + v.game + (tv ? 't' : '') + '">' + head +
        (tv ? '<div class="' + cl('endcols') + '"><div><h4>' + spec.rolesTitle + '</h4>' + rows + '</div>' + story + '</div>' : '<h4>' + spec.rolesTitle + '</h4>' + rows + story) + '</div>';
    };
    // where the end's own story pieces (Mutiny's crossing rows) start their delays: after the last role has turned
    U.endAfter = (n, R0, RS) => (R0 == null ? 500 : R0) + n * (RS == null ? 260 : RS) + 300;
    return U;
  }
  root.HiddenUI = { make };
})(typeof window !== 'undefined' ? window : this);
