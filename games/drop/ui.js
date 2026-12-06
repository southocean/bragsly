/* Fox & Owl: the phone and the big screen. Twenty typed index cards on a manila folder; round rubber stamps for the two
   rings, Fox (amber) and Owl (teal); redaction bars for blanks; a scorched hole for the burn (games/drop/art.js).
   Design: docs/games/drop.md ("UI as built").
   Phone (D11 zones): the top strip (each ring's drops still to find, the round, Rules) · the status line · the wire (the two
     clues, side by side, Fox left and Owl right, all game) · the table (4 × 5 cards; the handler sees the key as a coloured
     corner tab) · the clue log (two columns, a ring each) · my zone (the handler's number while writing) · the button row.
   Big screen: the folder on a desk; each ring's dossier down one side (stamp, drops left, handler, agents, its clues), the
     wire and the cards in the middle, the clock plate bottom centre (D12). It never shows the key until the end.
   Every string is in strings.js (D13). The shell routes data-act="dd-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const T = () => window.DeadDrop;
  const ART = () => window.DeadDropArt;
  const t = I18N.scope('drop');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const RINGS = ['fox', 'owl'];
  const other = r => (r === 'fox' ? 'owl' : 'fox');

  const dd = { story: false, storyKey: '', guide: false, endAsk: 0, seen: 0, ctx: null, v: null, word: '', n: null, wordKey: '', pick: null, pickKey: '', born: {}, armed: false, logOpen: false };
  const since = (v, ago) => (ago || 0) + (Date.now() - (v.receivedAt || Date.now()));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const meOf = v => v.players.find(p => p.name === v.me);
  const who = (v, n, tv) => (n === v.me && !tv ? t('you') : esc(n));
  const andList = l => (l.length < 2 ? l.join('') : t('and', { a: l.slice(0, -1).join(', '), b: l[l.length - 1] }));
  const av = (n, s) => K().av(n, s);
  // a face, faded when that player has left
  const face = (v, n, s) => { const p = v.players.find(x => x.name === n); return p && p.gone ? '<span class="dd-gone">' + av(n, s) + '</span>' : av(n, s); };
  const icon = (k, cls) => ART().icon(k, cls);
  function sprite() { if (typeof document === 'undefined' || document.getElementById('dd-sprite') || !ART()) return; const d = document.createElement('div'); d.innerHTML = ART().sprite(); document.body.appendChild(d.firstChild); }
  const ringName = r => '<b class="dd-rn ' + r + '">' + t('team.' + r) + '</b>';
  // an entrance that plays once: stamped the first time this client sees it (not on the first state after a reload)
  function born(key, dur) {
    if (dd.born[key] == null) dd.born[key] = dd.armed ? Date.now() : 0;
    const ago = Date.now() - dd.born[key];
    return ago >= dur ? ' landed' : '" style="' + dl(-ago);
  }

  /* ---------- the top strip: drops left per ring ---------- */
  function ringChip(v, r, tv) {
    const mine = !tv && v.myTeam === r;
    return '<span class="dd-rc ' + r + (mine ? ' mine' : '') + (v.turn === r && v.stage === 'guess' ? ' turn' : '') + '" title="' + t('ring.' + r) + '">' + icon(r, 'dd-rs') +
      '<b class="dd-left">' + (v.left ? v.left[r] : 7) + '</b></span>';
  }
  function top(v) {
    return '<div class="dd-top">' + ringChip(v, 'fox') + ringChip(v, 'owl') +
      '<button class="pk-guide-btn" data-act="dd-guide">' + t('land.rules') + '</button></div>';
  }

  /* ---------- the status line ---------- */
  function status(v, tv) {
    const st = v.stage, me = !tv && v.me && v.myTeam;
    if (st === 'brief') return { a: t('st.brief') };
    if (st === 'write') {
      if (me && v.iLead) return { a: v.sent[v.myTeam] ? t('st.writeSent') : t('st.writeMe'), cls: v.sent[v.myTeam] ? '' : 'me ' + v.myTeam };
      return { a: t('st.write') };
    }
    if (st === 'reveal') return { a: t('st.reveal') };
    if (st === 'guess') {
      if (v.beat && v.beatThen === 'end' && v.beatSide) return v.beatWhy === 'burn' ? { a: t('st.burned', { ring: ringName(other(v.beatSide)) }), cls: other(v.beatSide) } : { a: t('st.allSeven', { ring: ringName(v.beatSide) }), cls: v.beatSide };
      if (me && v.turn === v.myTeam) return { a: v.iLead && !v.canOpen ? t('st.guessLead') : v.canOpen && !v.beat && myPick(v) == null ? t('pick.hint') : t('st.guessMe'), cls: 'me ' + v.turn };
      return { a: t('st.guessOther', { ring: ringName(v.turn) }), cls: v.turn };
    }
    return { a: '' };
  }

  /* ---------- the wire: the two clues, Fox left, Owl right ---------- */
  function clueHalf(v, r, tv) {
    const c = v.clues && v.clues[r], st = v.stage, lead = v.lead[r];
    const head = '<span class="dd-wh">' + icon(r, 'dd-ws') + face(v, lead, tv ? 'md' : 'sm') + '</span>';
    let body = '', cls = '';
    if (st === 'brief') body = '<span class="dd-wl"><small>' + t('brief.handler') + '</small><b>' + who(v, lead, tv) + '</b></span>';
    else if (st === 'write' && !(c && v.iLead && v.myTeam === r)) {
      body = v.sent[r] ? '<span class="dd-wl sealed">' + icon('env', 'dd-wi') + '<em>' + t('wire.sealed') + '</em></span>' : '<span class="dd-wl writing">' + icon('pen', 'dd-wi') + '<em>' + t('wire.writing') + '</em></span>';
    } else if (c) {
      const i = v.order.indexOf(r), now = st === 'guess' && v.turn === r, done = st === 'guess' && v.order.indexOf(v.turn) > i;
      const hits = c.opened.map(k => v.open[k]), pips = st === 'write' ? '' : '<span class="dd-wp">' + Array.from({ length: c.n + (v.bonus || 1) }, (x, k) => '<i class="' + (hits[k] ? 'k-' + (hits[k] === r ? 'own' : hits[k]) : '') + (k >= c.n ? ' bonus' : '') + '"></i>').join('') + '</span>';
      cls = now ? ' now' : done ? ' done' : '';
      const tag = st === 'reveal' || (st === 'guess' && !now && !done) ? '<small class="dd-wo">' + t(i === 0 ? 'wire.first' : 'wire.waits') + '</small>' : '';
      body = '<span class="dd-wl clue"><b class="dd-cw" data-fit' + (st === 'reveal' ? ' style="' + dl(260 + i * 380 - since(v, v.stageAgo)) + '"' : '') + '>' + esc(c.word) + '</b><i class="dd-cn">' + c.n + '</i>' + (c.auto ? '<i class="dd-auto" title="' + t('wire.auto') + '">⏰</i>' : '') + '</span>' + tag + pips;
    } else body = '<span class="dd-wl"></span>';
    return '<div class="dd-half ' + r + cls + '" data-key="w' + r + v.round + st + '">' + head + body + '</div>';
  }
  const wire = (v, tv) => v.stage === 'brief' ? '' : '<div class="dd-wire st-' + v.stage + (tv ? ' tv' : '') + '">' + clueHalf(v, 'fox', tv) + clueHalf(v, 'owl', tv) + '</div>';

  /* ---------- the table: 4 × 5 typed cards ---------- */
  const myPick = v => {
    const key = v.game + ':' + v.round + ':' + v.turn;
    if (dd.pickKey !== key) { dd.pickKey = key; dd.pick = null; }
    if (dd.pick != null && v.open[dd.pick]) dd.pick = null;
    return dd.pick != null ? dd.pick : (v.picks || {})[v.me] != null ? v.picks[v.me] : null;
  };
  function cardHTML(v, i, tv) {
    const w = v.words[i], o = v.open[i], k = v.key ? v.key[i] : null, can = !tv && v.canOpen && !o;
    const mp = !tv && v.canOpen ? myPick(v) : null;
    const pins = Object.keys(v.picks || {}).filter(n => v.picks[n] === i && !(n === v.me && !tv && dd.pick != null && dd.pick !== i));
    if (!tv && mp === i && pins.indexOf(v.me) < 0) pins.push(v.me);
    let over = '';
    if (o) {
      const b = born('o' + v.game + '-' + i, 900);
      if (o === 'fox' || o === 'owl') over = '<span class="dd-stamp ' + o + b + '">' + icon(o) + '</span>';
      else if (o === 'blank') over = '<span class="dd-bar' + b + '">' + icon('bar') + '</span>';
      else over = '<span class="dd-scorch' + b + '">' + icon('burn') + '</span>';
    }
    if (o && v.by && v.by[i] && v.by[i].name && !v.over) over += '<span class="dd-by">' + face(v, v.by[i].name, 'xs') + '</span>';
    const cls = 'dd-card' + (k && !o ? ' key k-' + k : '') + (o ? ' o-' + o : '') + (mp === i ? ' mp' : '') + (can ? ' can' : '') + (v.over && k && !o ? ' late' : '');
    const inner = '<span class="dd-w" data-fit>' + esc(w) + '</span>' + over +
      (pins.length ? '<span class="dd-pins">' + pins.slice(0, 3).map(n => face(v, n, 'xs')).join('') + (pins.length > 3 ? '<i>+' + (pins.length - 3) + '</i>' : '') + '</span>' : '');
    return can ? '<button class="' + cls + '" data-act="dd-card" data-i="' + i + '" data-key="c' + i + '">' + inner + '</button>' : '<div class="' + cls + '" data-key="c' + i + '">' + inner + '</div>';
  }
  function grid(v, tv) {
    return '<div class="dd-grid' + (tv ? ' tv' : '') + (v.key && !tv ? ' keyed' : '') + '">' + v.words.map((w, i) => cardHTML(v, i, tv)).join('') + '</div>';
  }

  /* ---------- the brief: the two rings ---------- */
  function briefHTML(v, tv) {
    const col = r => {
      const mine = !tv && v.myTeam === r, lead = v.lead[r];
      const rows = v.teams[r].map(n => {
        const p = v.players.find(x => x.name === n) || {}, isL = n === lead, take = mine && !isL && n === v.me;
        return '<li class="' + (isL ? 'lead' : '') + (n === v.me && !tv ? ' me' : '') + (p.gone ? ' gone' : '') + '"' + (take ? ' data-act="dd-lead" role="button"' : '') + '>' + av(n, tv ? 'md' : 'sm') +
          '<b>' + who(v, n, tv) + '</b>' + (isL ? '<em>' + t('role.lead') + '</em>' : take ? '<em class="take">' + t('brief.take') + '</em>' : '') + (p.ready ? '<i class="dd-ok">✓</i>' : '') + '</li>';
      }).join('');
      return '<div class="dd-ring ' + r + (mine ? ' mine' : '') + '"><h3>' + icon(r, 'dd-bs') + '<span>' + t('ring.' + r) + '</span></h3><ol>' + rows + '</ol></div>';
    };
    const note = !tv && v.myTeam ? '<p class="dd-role">' + (v.iLead ? t('brief.yours') : t('brief.agent')) + '</p>' : '';
    return '<div class="dd-brief' + (tv ? ' tv' : '') + '">' + col('fox') + col('owl') + note + '</div>';
  }

  /* ---------- the clue log: a column per ring, newest first ---------- */
  const onWire = (v, h) => (v.stage === 'reveal' || v.stage === 'guess') && h.round === v.round;
  function logCol(v, r, max, tv) {
    const H = (v.hist || []).filter(h => h.team === r && !onWire(v, h)).slice().reverse();
    const rows = H.slice(0, max).map(h => '<li><b>' + esc(h.word) + '</b><i class="dd-ln">' + h.n + '</i><span class="dd-lk">' +
      h.opened.map(k => '<i class="k-' + (v.open[k] === r ? 'own' : v.open[k]) + '"></i>').join('') + '</span></li>').join('');
    const more = tv && H.length > max ? '<li class="more">+' + (H.length - max) + '</li>' : '';
    return '<ol class="dd-lc ' + r + '">' + (rows || '<li class="none">' + t('tv.noClues') + '</li>') + more + '</ol>';
  }
  const logHTML = (v, max) => ((v.hist || []).some(h => !onWire(v, h)) ? '<div class="dd-log">' + logCol(v, 'fox', max) + logCol(v, 'owl', max) + '</div>' : '');

  /* ---------- my zone: the handler's number while writing ---------- */
  function writeKey(v) { const k = v.game + ':' + v.round; if (dd.wordKey !== k) { dd.wordKey = k; dd.word = ''; dd.n = null; } }
  const clueErr = v => { const E = T(); return E ? E.clueError(v.words, v.open, dd.word, dd.n == null ? 1 : dd.n) : null; };
  // a refused word that is near (not equal to) a card on the table says which card
  function errText(v, err) {
    if (err !== 'board') return t('err.' + err);
    const E = T(), w = dd.word.trim().toUpperCase(), near = v.words.find((x, i) => !v.open[i] && E && E.clueError([x], [false], w, 1) === 'board');
    return near && near !== w ? t('err.close', { word: esc(near) }) : t('err.board');
  }
  function mineHTML(v) {
    if (!(v.stage === 'write' && v.iLead && !v.sent[v.myTeam] && !v.beat)) return '';
    writeKey(v);
    const err = dd.word.trim() ? clueErr(v) : null;
    const nums = [1, 2, 3, 4].map(n => '<button class="dd-num' + (dd.n === n ? ' on' : '') + '" data-act="dd-n" data-n="' + n + '">' + n + '</button>').join('');
    return '<div class="dd-mine"><span class="dd-nl' + (err ? ' err' : '') + '" data-fit>' + (err ? errText(v, err) : t('in.n')) + '</span><span class="dd-nums">' + nums + '</span></div>';
  }

  /* ---------- the buttons ---------- */
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const st = v.stage, end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clk = zero => (v.ms != null && !v.beat && v.msTotal && st !== 'reveal' ? { end, total: v.msTotal, zero } : null);
    const wait = (txt, zero) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn('<div class="pk-wait-row dd-wait"><span data-fit>' + txt + '</span></div>', zero ? clk(zero) : null) + '</div></div>';
    const two = (a, b, zero) => '<div class="pk-turn"><div class="pk-btns dd-two">' + A.clockIn(a + b, clk(zero) && Object.assign(clk(zero), { pending: true })) + '</div></div>';
    if (v.beat) {
      if (st === 'guess') return wait(v.beatThen === 'end' ? t('wait.end') : t('wait.miss'));
      return wait(t('wait.all'));
    }
    if (st === 'brief') {
      if (!me.ready) {
        const can = v.teams[v.myTeam].length > 2;
        return two('<button class="btn timed dd-go" data-act="dd-ready"><span data-fit>' + t('btn.ready') + '</span></button>',
          '<button class="btn ghost dd-sw" data-act="dd-switch"' + (can ? '' : ' disabled') + '><span data-fit>' + t('btn.switch') + '</span></button>', t('clock.brief'));
      }
      const left = v.players.filter(p => !p.ready && !p.gone).map(p => p.name);
      return wait(left.length <= 2 ? t('wait.names', { who: left.map(esc).join(', ') }) : t('wait.ready', { n: left.length }), t('clock.brief'));
    }
    if (st === 'write') {
      if (v.iLead && !v.sent[v.myTeam]) {
        writeKey(v);
        const ok = dd.n != null && dd.word.trim() && !clueErr(v);
        return '<div class="pk-turn"><div class="pk-btns dd-in">' + A.clockIn('<input id="dd-word" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="send" placeholder="' + t('in.ph') + '" value="' + esc(dd.word) + '">' +
          '<button class="btn timed dd-go" data-act="dd-send"' + (ok ? '' : ' disabled') + '><span data-fit>' + t('btn.send') + '</span></button>', clk(t('clock.write')) && Object.assign(clk(t('clock.write')), { pending: true })) + '</div></div>';
      }
      return wait(v.iLead ? t('wait.sealed') : t('wait.write'), t('clock.writeWait'));
    }
    if (st === 'reveal') return wait(t('wait.reveal'));
    if (st === 'guess') {
      if (v.canOpen) {
        const p = myPick(v);
        return two('<button class="btn dd-open" data-act="dd-open"' + (p == null ? ' disabled' : '') + '><span data-fit>' + t('btn.open') + '</span></button>',
          '<button class="btn ghost timed dd-stop" data-act="dd-stop"' + (v.opened ? '' : ' disabled') + '><span data-fit>' + t('btn.stop') + '</span></button>', t('clock.guess'));
      }
      return wait(v.turn === v.myTeam ? t('wait.leadGuess') : v.turn === v.order[0] ? t('wait.other') : t('wait.thenWrite'), t('clock.guess'));
    }
    return '';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    sprite(); dd.ctx = ctx; dd.v = v;
    if (v.phase === 'over') return '<section class="pk-ph dd over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn dd-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>';
    const s = status(v), mine = mineHTML(v);
    const body = v.stage === 'brief' ? briefHTML(v, false) : grid(v, false);
    return '<section class="pk-ph dd st-' + v.stage + (mine ? ' writing' : '') + (v.myTeam ? ' my-' + v.myTeam : '') + '">' + top(v) +
      '<div class="dd-st' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b></div>' + wire(v, false) +
      '<div class="dd-mid">' + body + '</div>' + (v.stage === 'brief' ? '' : logHTML(v, 2)) + mine +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }

  /* ---------- the end ---------- */
  function highlights(v, tv) {
    const st = v.stats || {}, names = v.players.map(p => p.name), out = [];
    const best = (key, min) => { let b = null, l = []; names.forEach(n => { const x = (st[n] || {})[key] || 0; if (x < (min || 1)) return; if (b == null || x > b) { b = x; l = [n]; } else if (x === b) l.push(n); }); return b != null && l.length <= 2 ? { l, n: b } : null; };
    const nm = l => andList(l.map(n => who(v, n, tv)));
    const hist = v.hist || [], hits = h => h.opened.filter(k => v.open[k] === h.team).length;
    const bc = hist.slice().sort((a, b) => hits(b) - hits(a))[0];
    if (bc && hits(bc) >= 2) out.push(t('hl.best', { clue: '<b class="dd-hw ' + bc.team + '">' + esc(bc.word) + '</b>', name: bc.by === v.me && !tv ? t('you.lc') : bc.by, n: hits(bc) }));
    const a = best('right', 2); if (a) out.push(t('hl.sharp', { name: nm(a.l), n: a.n }));
    if (v.burnBy && v.why !== 'burn') { const i = v.open.findIndex(o => o === 'burn'); out.push(t('hl.burn', { name: v.burnBy === v.me && !tv ? t('you.lc') : esc(v.burnBy), word: v.words[i] })); }
    const g = best('gift', 2); if (g && out.length < 3) out.push(t('hl.gift', { name: nm(g.l), n: g.n }));
    return out.length ? '<ul class="dd-hl">' + out.slice(0, tv ? 4 : 3).map(x => '<li>' + x + '</li>').join('') + '</ul>' : '';
  }
  // every clue in order: the ring's stamp, the handler, the clue, the cards it opened (coloured squares)
  const bestClue = v => { const hits = h => h.opened.filter(k => v.open[k] === h.team).length; const H = v.hist || []; let b = -1; H.forEach((h, i) => { if (hits(h) >= 2 && (b < 0 || hits(h) > hits(H[b]))) b = i; }); return b; };
  function story(v, tv, el, t0) {
    const H = v.hist || [];
    if (!H.length) return '<p class="dd-none">' + t('end.noClue') + '</p>';
    const key = v.game + ':' + H.length; if (dd.storyKey !== key) { dd.storyKey = key; dd.story = false; }
    const max = tv ? 12 : 6, open = !tv && dd.story, bi = bestClue(v);
    let idx = H.map((h, i) => i);
    if (!open && H.length > max) { idx = idx.slice(-max); if (bi >= 0 && idx.indexOf(bi) < 0) idx = [bi].concat(idx.slice(1)); }
    const hidden = H.length - idx.length;
    const tog = tv ? (hidden ? '<li class="more">' + t('end.more', { n: hidden }) + '</li>' : '') :
      H.length > max ? '<li class="more tog" data-act="dd-story" role="button">' + (open ? '▴ ' + t('end.fewer') : '▾ ' + t('end.more', { n: hidden })) + '</li>' : '';
    const list = idx.map(i => H[i]), pinned = !open && H.length > max && bi >= 0 && idx[0] === bi && idx.length > 1 && idx[1] !== bi + 1;
    const row = (h, i) =>
      '<li class="' + h.team + (i === 0 && pinned ? ' best' : '') + '" style="' + dl(t0 + i * 160 - el) + '">' + icon(h.team, 'dd-ss') + av(h.by, 'xs') + '<b>' + esc(h.word) + '</b><i class="dd-ln">' + h.n + '</i><span class="dd-lk">' +
      h.opened.map(k => '<i class="k-' + (v.open[k] === h.team ? 'own' : v.open[k]) + '" title="' + esc(v.words[k]) + '"></i><em>' + esc(v.words[k]) + '</em>').join('') + '</span></li>';
    const rows = list.map(row);
    return '<ol class="dd-story' + (tv ? ' tv' + (list.length <= 8 ? ' few' : '') : '') + (open ? ' open' : '') + '">' + (pinned ? rows[0] + tog + rows.slice(1).join('') : tog + rows.join('')) + '</ol>';
  }
  function endHTML(v, tv) {
    const side = v.side, el = since(v, v.stageAgo), won = side && v.myTeam === side;
    const title = side ? t('end.' + side) : v.why === 'empty' ? t('end.empty') : t('end.host');
    const why = side ? (v.why === 'burn' ? t('end.why.burn', { who: '<b>' + (v.burnBy ? who(v, v.burnBy, tv) : t('ring.' + other(side))) + '</b>', n: 1 }) : t('end.why.' + v.why)) : '';
    const head = '<div class="dd-endhead">' + (side ? '<span class="dd-endstamp ' + side + '">' + icon(side) + '</span>' : '') +
      '<div><h2 class="dd-endt ' + (side || '') + '" data-fit>' + title + '</h2>' + (why ? '<p class="dd-why">' + why + '</p>' : '') +
      (!tv && v.inGame && side ? '<p class="dd-res' + (won ? ' won' : '') + '">' + t(won ? 'end.won' : 'end.lost') + '</p>' : '') + '</div></div>';
    const key = '<div class="dd-keybox"><h4>' + t('end.board') + '</h4>' + grid(Object.assign({}, v, { canOpen: false, picks: {}, over: true }), tv) + '</div>';
    const st = '<div class="dd-storybox" style="' + dl(700 - el) + '"><h4>' + t('end.story') + '</h4>' + story(v, tv, el, 800) + highlights(v, tv) + '</div>';
    return '<div class="dd-end side-' + (side || 'none') + (tv ? ' tv' : '') + '" data-key="end' + v.game + (tv ? 't' : '') + '">' + head + (tv ? '<div class="dd-endcols">' + key + st + '</div>' : key + st) + '</div>';
  }

  /* ---------- rules and lobby ---------- */
  function rules() {
    sprite();
    const ex = (w, cls, over) => '<span class="dd-rx"><span class="dd-card ' + cls + '"><span class="dd-w">' + w + '</span>' + over + '</span><small>' + t('kind.' + cls.slice(2)) + '</small></span>';
    const cv = (window.GAME_META && window.GAME_META.drop && window.GAME_META.drop.cover) || 3;
    return '<div class="pk-rules dd-rules"><img class="rules-cover" src="art/drop/cover.webp?v=' + cv + '" alt="" onerror="this.remove()">' +
      '<p>' + t('rules.1') + '</p>' +
      '<div class="dd-rex">' + ex('ANCHOR', 'o-fox', '<span class="dd-stamp fox landed">' + icon('fox') + '</span>') + ex('PIANO', 'o-owl', '<span class="dd-stamp owl landed">' + icon('owl') + '</span>') +
      ex('MOSS', 'o-blank', '<span class="dd-bar landed">' + icon('bar') + '</span>') + ex('TOAST', 'o-burn', '<span class="dd-scorch landed">' + icon('burn') + '</span>') + '</div>' +
      '<p>' + t('rules.2') + '</p><p>' + t('rules.3') + '</p><p>' + t('rules.4') + '</p></div>';
  }
  function phoneModal(v) {
    if (!dd.guide) return '';
    return '<div class="modal-bg" data-act="dd-guide"><div class="modal dd-modal"><div class="dd-mscroll"><h3>' + t('name') + '</h3>' + rules() +
      (v.canEnd && v.phase === 'play' ? '<button class="btn ghost dd-endbtn" data-act="dd-endgame">' + (dd.endAsk ? t('end.ask') : t('end.hostBtn')) + '</button>' : '') +
      '</div><button class="btn ghost" data-act="dd-guide">' + I18N.t('close') + '</button></div></div>';
  }
  function optsRow(attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  function lobbyOptsHTML(v, attr) {
    const E = T(), o = Object.assign({}, E ? E.DEFAULTS : { clueSec: 90 }, v.ddOpts || {});
    return '<div class="pk-opts">' + optsRow(attr, 'clueSec', t('opt.clueSec'), [[60, t('opt.clueSec.n', { n: 60 })], [90, t('opt.clueSec.n', { n: 90 })], [120, t('opt.clueSec.n', { n: 120 })], [0, t('opt.clueSec.0')]], o) + '</div>';
  }

  /* ---------- big screen ---------- */
  function dossier(v, r) {
    const lead = v.lead[r], ag = v.teams[r].filter(n => n !== lead);
    const pinOf = n => (v.picks || {})[n];
    const people = '<ul class="dd-dp">' + '<li class="lead">' + av(lead, 'md') + '<b>' + esc(lead) + '</b><em>' + t('role.lead') + '</em></li>' +
      ag.map(n => { const p = v.players.find(x => x.name === n) || {}; return '<li class="' + (p.gone ? 'gone' : '') + '">' + av(n, 'md') + '<b>' + esc(n) + '</b>' + (v.stage === 'brief' && p.ready ? '<i class="dd-ok">✓</i>' : pinOf(n) != null ? '<em class="pin">' + esc(v.words[pinOf(n)]) + '</em>' : '') + '</li>'; }).join('') + '</ul>';
    return '<aside class="dd-dos ' + r + (v.turn === r && v.stage === 'guess' ? ' turn' : '') + '"><div class="dd-dh">' + icon(r, 'dd-ds') + '<div><h3>' + t('ring.' + r) + '</h3><span class="dd-dl"><b>' + v.left[r] + '</b></span></div></div>' +
      people + '<h4>' + t('tv.clues') + '</h4>' + logCol(v, r, 6, true) + '</aside>';
  }
  function tvHTML(v) {
    sprite();
    if (v.phase === 'over') return '<main class="dd-tv over">' + endHTML(v, true) + '</main>';
    const st = v.stage, s = status(v, true), end = (v.receivedAt || Date.now()) + (v.ms || 0);
    let clock = null;
    if (v.ms != null && !v.beat && v.msTotal && st !== 'reveal') {
      if (st === 'brief') clock = { end, total: v.msTotal, zero: t('clock.brief'), scope: 'round' };
      else if (st === 'write') clock = { end, total: v.msTotal, zero: t('tv.clock.write', { done: RINGS.filter(r => v.sent[r]).length }), scope: 'round' };
      else if (st === 'guess') clock = { end, total: v.msTotal, zero: t('tv.clock.guess', { ring: t('team.' + v.turn) }), scope: 'round' };
    }
    const el = since(v, v.stageAgo);
    const plate = (r, k) => { const c = v.clues[r]; return c ? '<div class="dd-rvp ' + r + '" style="' + dl(k * 380 - el) + '">' + icon(r, 'dd-rvs') + '<b>' + esc(c.word) + '</b><i class="dd-cn">' + c.n + '</i></div>' : ''; };
    const rv = st === 'reveal' && !v.beat ? '<div class="dd-rv" data-key="rv' + v.game + '-' + v.round + '" style="' + dl(-el) + '">' + plate(v.order[0], 0) + plate(v.order[1], 1) + '</div>' : '';
    return '<main class="dd-tv st-' + st + '">' + rv + dossier(v, 'fox') +
      '<section class="dd-tc"><div class="dd-tst' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b></div>' + wire(v, true) + grid(v, true) + '</section>' +
      dossier(v, 'owl') + K().tvClock(clock) + '</main>';
  }

  /* ---------- moments: sound, the stamp, the burn ---------- */
  function jolt(sel, px) {
    const el = document.querySelector(sel); if (!el || !el.animate) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.animate([0, 1, 2, 3, 4, 5].map(i => ({ transform: 'translate(' + ((i % 2 ? 1 : -1) * px * (1 - i / 6)).toFixed(1) + 'px,' + ((i % 3 - 1) * px * 0.4 * (1 - i / 6)).toFixed(1) + 'px)' })).concat([{ transform: 'none' }]), { duration: 420, easing: 'ease-out' });
  }
  function edge() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const fx = document.getElementById('fx') || document.body, d = document.createElement('div'); d.className = 'dd-edge'; fx.appendChild(d); setTimeout(() => d.remove(), 1200);
  }
  // a pill over the card that was just opened: what it was and who opened it (fixed layer, so a re-render can't drop it)
  function pop(base, e, me) {
    if (typeof document === 'undefined') return;
    setTimeout(() => {
      const c = document.querySelector(base + ' [data-key="c' + e.i + '"]'); if (!c) return;
      const r = c.getBoundingClientRect(), fx = document.getElementById('fx') || document.body, d = document.createElement('div');
      const k = e.kind === e.team ? 'own' : e.kind === 'blank' ? 'blank' : e.kind === 'burn' ? 'burn' : 'gift';
      d.className = 'dd-pop k-' + k + ' t-' + e.team + (base === '.dd-tv' ? ' tv' : '');
      d.innerHTML = '<b>' + t('open.' + k) + '</b>' + (e.by ? '<small>' + (e.by === me ? t('you') : esc(e.by)) + '</small>' : '');
      d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + r.height * 0.42) + 'px';
      fx.appendChild(d); setTimeout(() => d.remove(), 1500);
    }, 40);
  }
  function splash(tv, team) {
    if (typeof document === 'undefined') return;
    const fx = document.getElementById('fx') || document.body, d = document.createElement('div');
    d.className = 'dd-splash' + (tv ? ' tv' : '');
    d.innerHTML = '<div>' + icon('burn', 'dd-spi') + '<b>' + t('open.burn') + '</b><small>' + t('ring.' + team) + '</small></div>';
    fx.appendChild(d); setTimeout(() => d.remove(), 2100);
  }
  function events(evs, v, ctx, first, tv) {
    // the first state after a load or a late join: what is already on the table shows landed, not replayed (onEvents runs
    // before that first render); entrances arm only after it
    if (first) { setTimeout(() => { dd.armed = true; }, 0); return; }
    dd.armed = true;
    const A = K(), quiet = !tv && v.tvs, loud = tv || !quiet, base = tv ? '.dd-tv' : '.pk-ph.dd';
    const buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const later = (ms, f) => setTimeout(f, ms);
    evs.forEach(e => {
      if (e.type === 'brief') { if (loud) A.sfx('deal', 0.6); }
      else if (e.type === 'write') {
        if (!tv && v.iLead) { A.sfx('yourturn', 0.6); buzz([50, 30, 50]); } else if (loud) A.sfx('turn', 0.3);
      }
      else if (e.type === 'sent') { if (loud) A.sfx('knock', 0.4); }
      else if (e.type === 'reveal') { if (loud) { A.sfx('flip', 0.6); later(380, () => A.sfx('flip', 0.6)); } }
      else if (e.type === 'turn') { if (!tv && e.team === v.myTeam && !v.iLead) { A.sfx('yourturn', 0.6); buzz([40, 30, 40]); } else if (loud) A.sfx('blip', 0.4); }
      else if (e.type === 'pick') { if (tv) A.sfx('tick', 0.4); }
      else if (e.type === 'left') { if (A.toast) A.toast(t('log.left', { name: esc(e.who) })); }
      else if (e.type === 'open') {
        const mine = !tv && e.team === v.myTeam;
        pop(base, e, tv ? null : v.me);
        // the splash: on the TV, or on every phone when there is no TV; with a TV only the guilty ring's phones
        if (e.kind === 'burn' && (tv || !quiet || mine)) splash(tv, e.team);
        if (e.kind === e.team) { if (loud || mine) A.sfx('knock', 0.6); }
        else if (e.kind === 'blank') { if (loud || mine) A.sfx('flick', 0.6); later(200, () => { if (loud || mine) A.sfx('miss', 0.4); }); }
        else if (e.kind === 'burn') { if (loud || mine) { A.sfx('megaBoom', 0.7); } jolt(base + (tv ? ' .dd-grid' : ' .dd-mid'), tv ? 16 : 14); if (mine) { edge(); buzz([300, 100, 300]); } }
        else { if (loud || mine) A.sfx('nope', 0.5); jolt(base + (tv ? ' .dd-grid' : ' .dd-mid'), 4); if (mine) buzz([60]); }
      }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        later(300, () => { if (e.side && (loud || won)) A.sfx(won || tv ? 'win' : 'blocked', 0.6); if (won) buzz([100, 50, 100, 50, 300]); });
        if (e.side && (tv || won) && window.CardTable && window.CardTable.confetti) later(500, () => window.CardTable.confetti(tv ? 90 : 50));
      }
    });
  }

  /* ---------- taps ---------- */
  function shake(el) { if (!el) return; el.classList.remove('dd-no'); void el.offsetWidth; el.classList.add('dd-no'); }
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'dd-guide') { dd.guide = !dd.guide; ctx.render(); return; }
    if (a === 'dd-story') { dd.story = !dd.story; K().sfx('flick', 0.3); ctx.render(); return; }
    if (a === 'dd-endgame') { if (!dd.endAsk) { dd.endAsk = 1; ctx.render(); setTimeout(() => { dd.endAsk = 0; ctx.render(); }, 4000); } else { dd.guide = false; ctx.send({ type: 'endgame' }); } return; }
    if (!v || v.phase !== 'play' || v.beat) return;
    if (a === 'dd-ready') { K().sfx('flip', 0.4); ctx.send({ type: 'ready' }); return; }
    if (a === 'dd-switch') { K().sfx('chip', 0.4); ctx.send({ type: 'switch' }); return; }
    if (a === 'dd-lead') { K().sfx('chip', 0.4); ctx.send({ type: 'lead' }); return; }
    if (a === 'dd-n') { dd.n = +el.dataset.n; K().sfx('tick', 0.5); ctx.render(); const i = document.getElementById('dd-word'); if (i && !dd.word) i.focus(); return; }
    if (a === 'dd-send') {
      const inp = document.getElementById('dd-word'); if (inp) dd.word = inp.value;
      if (dd.n == null || !dd.word.trim() || clueErr(v)) { shake(el); K().sfx('nope', 0.3); ctx.render(); return; }
      K().sfx('knock', 0.5); if (ctx.buzz) ctx.buzz(20); ctx.send({ type: 'clue', word: dd.word.trim(), n: dd.n }); return;
    }
    if (a === 'dd-card') {
      if (!v.canOpen) return;
      const i = +el.dataset.i; if (v.open[i]) return;
      const cur = myPick(v); dd.pick = cur === i ? null : i;
      K().sfx('chip', 0.35); ctx.send({ type: 'pick', i }); ctx.render(); return;
    }
    if (a === 'dd-open') { const i = myPick(v); if (i == null || !v.canOpen) return; K().sfx('snap', 0.4); if (ctx.buzz) ctx.buzz(20); dd.pick = null; ctx.send({ type: 'open', i }); return; }
    if (a === 'dd-stop') { if (!v.opened) return; K().sfx('knock', 0.3); ctx.send({ type: 'stop' }); }
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('input', e => {
      if (!e.target || e.target.id !== 'dd-word') return;
      dd.word = e.target.value;
      if (dd.ctx) dd.ctx.render();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'dd-word') { const b = document.querySelector('[data-act=dd-send]'); if (b) { e.preventDefault(); b.click(); } } });
  }

  window.DeadDropUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first) => { const L0 = dd.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); dd.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording (REC=dropphone): "you" play through the real buttons
    recGap: 1700,
    recGapFor: (S, m) => (m.type === 'clue' ? 4200 : m.type === 'open' ? 2200 : 1700),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.dd ' + s), tap = s => { const e = q(s); if (e) e.click(); return !!e; };
      if (m.type === 'ready') return tap('[data-act=dd-ready]');
      if (m.type === 'clue') {
        const inp = q('#dd-word'); if (!inp) return false;
        [...String(m.word)].forEach((ch, i) => setTimeout(() => { inp.value = String(m.word).slice(0, i + 1); inp.dispatchEvent(new Event('input', { bubbles: true })); }, 200 + i * 160));
        setTimeout(() => tap('[data-act=dd-n][data-n="' + m.n + '"]'), 400 + m.word.length * 160);
        setTimeout(() => tap('[data-act=dd-send]'), 1400 + m.word.length * 160); return true;
      }
      if (m.type === 'open') { tap('[data-act=dd-card][data-i="' + m.i + '"]'); setTimeout(() => tap('[data-act=dd-open]'), 900); return true; }
      if (m.type === 'stop') return tap('[data-act=dd-stop]');
      return false;
    }
  };
})();
