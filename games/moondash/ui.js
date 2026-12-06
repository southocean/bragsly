/* Moon Dash: the phone and the big screen. A risograph print: cream paper, blue dots, orange and sunflower inks
   (games/moondash/art.js). Design: docs/games/moondash.md.
   Phone (D11 zones): the top strip (launch, the Moon, Rules) · the status line · the table: every other rocket as a lane
     (avatar and total, its cells this launch, its state: flying with its odds, coasted, fizzled, gremlin) · my zone (my cells
     big, this launch, the odds, my total on the way to the Moon) · the button row ([💬] [Coast ◔] [Burn], or [Wait ◔] [Jinx]).
   Big screen: every lane on the left, the race to the Moon on the right (a dotted sky, a rocket per player climbing to the
     Moon by their total), the clock plate bottom centre (D12).
   Everyone picks at once and in secret: until the reveal a lane only shows that its pilot has locked in (a tick).
   Every string is in strings.js (D13). The shell routes data-act="md-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const T = () => window.MoonDash;
  const ART = () => window.MoonDashArt;
  const t = I18N.scope('moondash');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const md = { guide: false, endAsk: 0, sel: null, selKey: '', tuck: false, tuckKey: '', seen: 0, ctx: null, landT: 0, born: {}, lobbyV: null };
  const LAND = 560;                       // ms into a reveal when the cells land (the beat is FLIP_MS, liftoff LIFT_MS)
  const since = (v, ago) => (ago || 0) + (Date.now() - (v.receivedAt || Date.now()));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const born = k => (md.born[k] || (md.born[k] = Date.now()));
  const ago = k => Date.now() - born(k);
  const meOf = v => v.players.find(p => p.name === v.me);
  const who = (v, n, tv) => (n === v.me && !tv ? t('you') : n);   // raw: t() escapes {name}; HTML sites use whoH
  const whoH = (v, n, tv) => esc(who(v, n, tv));
  const av = (n, s) => K().av(n, s);
  const icon = (k, cls) => (ART() ? ART().icon(k, cls) : '');
  function sprite() { if (typeof document === 'undefined' || document.getElementById('md-sprite') || !ART()) return; const d = document.createElement('div'); d.innerHTML = ART().sprite(); document.body.appendChild(d.firstChild); }
  const andList = l => (l.length < 2 ? l.join('') : t('and', { a: l.slice(0, -1).join(', '), b: l[l.length - 1] }));
  const COUNTS = v => (v && v.consts && v.consts.COUNTS) || [1, 1, 2, 2, 3, 3, 4, 3, 3, 2, 2, 1, 1];
  const heat = (v, n) => Math.max(1, Math.min(4, COUNTS(v)[n - 1] || 1));
  const BOOST = v => (v && v.consts && v.consts.BOOST) || 5;

  /* ---------- the reveal: until the cells land, every row is drawn as it was, with a cell in the air ---------- */
  const flipAgo = v => (v.beat && v.stage === 'flip' ? since(v, v.beatAgo) : null);
  function pres(v) {
    const L = v.last, a = flipAgo(v);
    if (!L || a == null || a >= LAND) return v.players;
    const fl = {}, co = {}, jx = L.jinx || {};
    (L.flips || []).forEach(f => { fl[f.who] = f; });
    (L.coasts || []).forEach(c => { co[c.who] = c; });
    return v.players.map(p => {
      const f = fl[p.name], c = co[p.name], b = jx[p.name];
      if (!f && !c && !b) return p;
      const r = Object.assign({}, p.row, { nums: p.row.nums.slice() });
      if (b) {
        r.spent = false;
        if ((L.flips || []).some(x => x.forced && x.who === b && (x.res === 'fizz' || x.res === 'chute'))) r.gotcha = Math.max(0, r.gotcha - ((v.consts && v.consts.GOTCHA) || 10));
        if (!f && !c) return Object.assign({}, p, { row: r });
      }
      if (c) r.st = 'fly';
      if (f) {
        if (f.res === 'fizz' || f.res === 'chute') { r.st = 'fly'; r.fizzV = null; r.kept = 0; }
        else if (f.c.k === 'n') r.nums.pop(); else if (f.c.k === 'boost') r.boost--; else if (f.c.k === 'sling') r.sling = false; else if (f.c.k === 'chute') r.chute = false;
        r.pend = f.forced ? 'forced' : 'burn';
      }
      r.score = T() ? T().rawOf(r) : r.score;
      return Object.assign({}, p, { row: r, locked: false });
    });
  }
  const landed = v => { const L = v.last, a = flipAgo(v); return L && (a == null || a >= LAND) ? L : null; };
  const flipOf = (L, n) => (L && L.flips ? L.flips.find(f => f.who === n) : null);

  /* ---------- the cells ---------- */
  function cell(v, c, o) {
    o = o || {};
    const cls = 'md-c' + (o.cls ? ' ' + o.cls : ''), st = o.style ? ' style="' + o.style + '"' : '';
    if (c.k === 'n') return '<span class="' + cls + ' k-n h' + heat(v, c.v) + '"' + st + '><b>' + c.v + '</b></span>';
    if (c.k === 'boost') return '<span class="' + cls + ' k-boost"' + st + ' title="' + t('card.name.boost') + '">' + icon('boost') + '<b>' + t('card.boost', { n: BOOST(v) }) + '</b></span>';
    return '<span class="' + cls + ' k-' + c.k + '"' + st + ' title="' + t('card.name.' + c.k) + '">' + icon(c.k) + '</span>';
  }
  const back = cls => '<span class="md-c md-back' + (cls ? ' ' + cls : '') + '">' + icon('rocket') + '</span>';
  // a row's cells in flight order: the numbers as flipped, then the specials it holds
  function cellsHTML(v, p, r, big) {
    const L = landed(v), f = flipOf(L, p.name), k = 'ld' + (L ? L.n : 0), out = [];
    const fresh = (kind, val) => f && f.res === 'add' && f.c.k === kind && (kind !== 'n' || f.c.v === val);
    const pop = 'animation-delay:-' + ago(k) + 'ms';
    r.nums.forEach(n => { const fr = fresh('n', n); out.push(cell(v, { k: 'n', v: n }, { cls: (fr ? 'md-land' : '') + (r.st === 'fizz' && r.fizzV === n ? ' hit' : ''), style: fr ? pop : '' })); });
    for (let i = 0; i < r.boost; i++) { const fr = fresh('boost') && i === r.boost - 1; out.push(cell(v, { k: 'boost' }, { cls: fr ? 'md-land' : '', style: fr ? pop : '' })); }
    if (r.sling) out.push(cell(v, { k: 'sling' }, { cls: fresh('sling') ? 'md-land' : '', style: fresh('sling') ? pop : '' }));
    if (r.chute) out.push(cell(v, { k: 'chute' }, { cls: (fresh('chute') ? 'md-land' : '') + (r.st === 'fizz' ? ' used' : ''), style: fresh('chute') ? pop : '' }));
    if (r.st === 'fizz' && r.fizzV != null) out.push(cell(v, { k: 'n', v: r.fizzV }, { cls: 'dup' + (f && (f.res === 'fizz' || f.res === 'chute') ? ' md-land' : ''), style: f ? pop : '' }));
    if (r.pend) out.push(back('md-air' + (r.pend === 'forced' ? ' forced' : '')));
    return '<span class="md-cells' + (big ? ' md-big' : '') + '">' + out.join('') + '</span>';
  }

  /* ---------- the moment over a lane (from the newest reveal, once the cells land) ---------- */
  function tagOf(v, n, tv) {
    const L = landed(v); if (!L || L.lift) return null;
    const f = flipOf(L, n), c = (L.coasts || []).find(x => x.who === n), jx = L.jinx || {};
    if (f && f.forced && (f.res === 'fizz' || f.res === 'chute')) return ['gotcha', t('tag.got')];
    if (f && f.res === 'fizz') return ['fizz', t('tag.fizz')];
    if (f && f.res === 'chute') return ['chute', t('tag.chute', { n: (v.players.find(p => p.name === n) || { row: {} }).row.kept || 0 })];
    if (c) return [c.jinxed ? 'coast jx' : 'coast', t('tag.coast', { n: c.n })];
    if (jx[n]) { const hit = (L.flips || []).some(f2 => f2.forced && f2.who === jx[n] && (f2.res === 'fizz' || f2.res === 'chute')); return hit ? ['gain', t('tag.gain', { n: v.consts.GOTCHA })] : ['whiff', t('tag.whiff')]; }
    return null;
  }
  const tagHTML = (v, n, tv) => { if (v.stage === 'result' || v.stage === 'done') return ''; const x = tagOf(v, n, tv), L = landed(v); if (!x) return ''; const k = 'tg' + L.n; return '<i class="md-tag ' + x[0] + '" data-key="' + k + n + '" style="animation-delay:-' + ago(k) + 'ms">' + esc(x[1]) + '</i>'; };

  /* ---------- a lane (another rocket) ---------- */
  function stateHTML(v, p, r, tv) {
    if (p.gone || r.st === 'out') return '<span class="md-state out"><b>' + t('row.left') + '</b></span>';
    if (r.st === 'coast') return '<span class="md-state coast">' + icon('coast', 'md-si') + '<b>' + r.score + '</b></span>';
    if (r.st === 'fizz') {
      const g = r.spent ? '' : icon('gremlin', 'md-si md-grem');
      return '<span class="md-state fizz">' + g + '<b>' + (r.kept ? r.kept : t('row.fizz')) + '</b>' + (r.gotcha ? '<small class="md-gain">+' + r.gotcha + '</small>' : '') + '</span>';
    }
    const od = p.odds && r.nums.length ? Math.round(p.odds.p * 100) : null;
    return '<span class="md-state fly"><b>' + r.score + '</b>' + (od != null && v.stage !== 'result' ? '<small class="md-od l' + oddsLvl(od) + '">' + od + '%</small>' : '') + '</span>';
  }
  const oddsLvl = pc => (pc < 12 ? 0 : pc < 25 ? 1 : pc < 40 ? 2 : 3);
  function laneHTML(v, p, o) {
    const r = p.row, tv = !!o.tv, pick = o.pick && r.st === 'fly' && !p.gone, sel = pick && md.sel === p.name;
    const L = landed(v), f = flipOf(L, p.name), fresh = f && (f.res === 'fizz' || f.res === 'chute') ? ' freshfizz' : '';
    const think = p.picking && !p.locked && v.stage === 'count' ? ' md-think' : '';
    const aim = !tv && v.myPick && v.myPick === p.name && (v.stage === 'count' || v.stage === 'lock') ? '<i class="md-aim">' + icon('spanner') + '</i>' : '';
    const pct = Math.min(100, 100 * p.total / Math.max(1, v.goal));
    const tick = (v.stage === 'count' || v.stage === 'lock') && p.locked ? '<i class="md-ok">' + icon('check') + '</i>' : (v.stage === 'result' || v.stage === 'done') && p.ready ? '<i class="md-ok">' + icon('check') + '</i>' : '';
    const tagged = tagOf(v, p.name, tv) && v.stage !== 'result' && v.stage !== 'done' ? ' md-tagged' : '';
    return '<div class="md-lane st-' + (p.gone ? 'out' : r.st) + tagged + think + (pick ? ' pickable' + (md.sel && !sel ? ' md-calm' : '') : '') + (sel ? ' md-picked' : '') + fresh + (p.name === v.me ? ' md-mine' : '') + '" data-key="ln-' + esc(p.name) + '"' +
      (pick ? ' data-act="md-tap" data-n="' + esc(p.name) + '" role="button"' : '') + '>' +
      '<span class="md-who"><span class="md-av">' + av(p.name, tv ? 'md' : 'sm') + tick + '</span><span class="md-nm"><b>' + whoH(v, p.name, tv) + '</b><small>' + icon('moon', 'md-tm') + p.total + '</small></span></span>' +
      cellsHTML(v, p, r, false) + stateHTML(v, p, r, tv) + tagHTML(v, p.name, tv) + aim +
      '<i class="md-track"><i style="width:' + pct.toFixed(1) + '%"></i></i></div>';
  }
  function othersOf(v, players) {
    const n = players.length, mi = players.findIndex(p => p.name === v.me);
    if (mi < 0) return players.slice();
    const out = []; for (let k = 1; k < n; k++) out.push(players[(mi + k) % n]); return out;
  }

  /* ---------- my zone ---------- */
  function meHTML(v, P) {
    const me = P.find(p => p.name === v.me); if (!me) return '';
    const r = me.row, L = landed(v), f = flipOf(L, v.me);
    const fresh = f && (f.res === 'fizz' || f.res === 'chute') ? ' freshfizz' : '';
    const od = me.odds && r.st === 'fly' && r.nums.length && !r.pend ? Math.round(me.odds.p * 100) : null;
    const chips = [];
    if (r.chute && r.st === 'fly') chips.push('<i class="md-chip chute">' + icon('chute') + t('me.chute') + '</i>');
    if (r.sling && r.st === 'fly') chips.push('<i class="md-chip sling">' + icon('sling') + t('me.sling') + '</i>');
    let head;
    if (r.st === 'fizz') head = '<span class="md-mybig fizz">' + (r.kept ? t('me.kept', { n: r.kept }) : t('row.fizz')) + '</span>' + (r.gotcha ? '<i class="md-chip gain">' + t('me.gotcha', { n: r.gotcha }) + '</i>' : '') +
      '<span class="md-gremc' + (r.spent ? ' spent' : '') + '">' + icon('gremlin') + '<b>' + t(r.spent ? 'row.spent' : 'row.ready') + '</b></span>';
    else if (r.st === 'coast') head = '<span class="md-mysc coast">' + icon('coast') + '<b class="coast">' + r.score + '</b></span>'
    else head = '<span class="md-mysc"><small>' + t('me.score') + '</small><b>' + r.score + '</b></span>' + chips.join('') +
      (od != null ? '<span class="md-odds l' + oddsLvl(od) + '" title="' + esc(t('me.oddsTitle', { dup: me.odds.dup, left: me.odds.left })) + '"><b>' + t('me.odds', { p: od }) + '</b></span>' : '<span class="md-odds none"></span>');
    const pct = Math.min(100, 100 * me.total / Math.max(1, v.goal));
    const tagged = tagOf(v, v.me, false) && v.stage !== 'result' && v.stage !== 'done' ? ' md-tagged' : '';
    return '<div class="md-me st-' + r.st + fresh + tagged + '">' + tagHTML(v, v.me, false) +
      '<div class="md-myhead">' + head + '</div>' + cellsHTML(v, me, r, true) +
      '<div class="md-mytrack"><span>' + t('me.total') + ' <b>' + me.total + '</b></span><i class="md-track big"><i style="width:' + pct.toFixed(1) + '%"></i>' + icon('rocket', 'md-tr-r') + '</i>' + icon('moon', 'md-tr-m') + '<b class="md-goal">' + v.goal + '</b></div></div>';
  }

  /* ---------- the status line ---------- */
  function status(v, tv) {
    const st = v.stage, me = !tv && meOf(v), r = me ? me.row : null;
    if (st === 'result' || st === 'done') return { a: v.tie ? t('st.tie') : t('st.result', { n: v.round }) };
    if (st === 'flip' && v.last && v.last.lift) return { a: t('st.lift'), cls: 'md-hot' };
    if (st === 'flip' && r && landed(v)) { const f = flipOf(v.last, v.me); if (f && (f.res === 'fizz' || f.res === 'chute')) return f.forced ? { a: t('st.gotMe', { by: andList((f.by || []).map(n => esc(n))) }), cls: 'fizz' } : { a: t('st.fizzMe'), cls: 'fizz' }; }
    if (st === 'lock') return { a: t('st.lock', { c: v.count }) };
    if (st === 'flip') return { a: t('st.reveal', { c: v.last ? v.last.count : v.count }) };
    if (st === 'count') {
      if (me && me.picking && !me.locked) return r.st === 'fly' ? { a: t('st.pickMe', { c: v.count }), cls: 'md-mine' } : { a: t('st.gremlin'), cls: 'md-mine grem' };
      const n = v.players.filter(p => !p.gone && p.row.st === 'fly').length;
      return { a: t('st.count', { c: v.count, n }) };
    }
    return { a: '' };
  }

  /* ---------- the buttons ---------- */
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const st = v.stage, end = (v.receivedAt || Date.now()) + (v.ms || 0), r = me.row;
    const clk = zero => (v.ms != null && !v.beat && v.msTotal ? { end, total: v.msTotal, zero } : null);
    const wait = (txt, zero, cls) => '<div class="pk-turn"><div class="pk-btns cols1">' + A.clockIn('<div class="pk-wait-row md-wait' + (cls ? ' ' + cls : '') + '"><span data-fit>' + txt + '</span></div>', zero ? clk(zero) : null) + '</div></div>';
    const row = (html, zero, cls) => '<div class="pk-turn"><div class="pk-btns ' + (cls || 'md-two') + '">' + A.clockIn(html, zero && clk(zero) && Object.assign(clk(zero), { pending: true })) + '</div></div>';
    const waiting = () => { const left = v.players.filter(p => p.picking && !p.locked && p.name !== v.me); return { n: left.length, who: left.length === 1 ? left[0].name : '' }; };
    if (st === 'count') {
      if (me.picking && !me.locked) {
        if (r.st === 'fly') return row('<button class="btn ghost timed md-coast" data-act="md-coast">' + icon('coast', 'md-bi') + '<span data-fit>' + t('btn.coast') + '</span></button>' +
          '<button class="btn md-burn" data-act="md-burn">' + icon('burn', 'md-bi') + '<span data-fit>' + t('btn.burn') + '</span></button>', t('clock.coast'));
        const ok = md.sel && v.players.some(p => p.name === md.sel && p.row.st === 'fly' && !p.gone);
        return row('<button class="btn ghost timed md-hold" data-act="md-hold">' + icon('hourglass', 'md-bi') + '<span data-fit>' + t('btn.wait') + '</span></button>' +
          '<button class="btn md-jinx" data-act="md-jinx"' + (ok ? '' : ' disabled') + '>' + icon('spanner', 'md-bi') + '<span data-fit>' + t('btn.jinx') + '</span></button>', t('clock.wait'));
      }
      if (me.locked) {
        const w = waiting(), p = v.myPick;
        const k = p === 'burn' ? 'wait.burn' : p === 'coast' ? 'wait.coast' : p ? 'wait.jinx' : 'wait.hold';
        return wait(t(k, { n: w.n, who: w.who }), t('clock.lock'));
      }
      return wait(r.st === 'coast' ? t('wait.coasted') : r.st === 'fizz' ? t(r.spent ? 'wait.spent' : 'wait.fizz') : '', t('clock.lock'));
    }
    if (st === 'flip') {
      if (v.last && v.last.lift) return wait(t('wait.lift'));
      if (r.st === 'coast') return wait(t('wait.coasted'));
      if (r.st === 'fizz') return wait(t(r.spent ? 'wait.spent' : 'wait.fizz'));
      return wait(t('wait.lock'));
    }
    if (st === 'lock') {
      if (r.st === 'coast' && !(v.myPick === 'coast')) return wait(t('wait.coasted'));
      return wait(t('wait.lock'));
    }
    if (st === 'result') {
      if (!me.ready) return row('<button class="btn timed md-go" data-act="md-next"><span data-fit>' + t('btn.next') + '</span></button>', t('clock.next'), 'cols1');
      const left = v.players.filter(p => !p.gone && !p.ready);
      return wait(t('wait.ready', { n: left.length, who: left.length === 1 ? left[0].name : '' }), t('clock.next'));
    }
    if (st === 'done') return wait(t('wait.beat'));
    return '';
  }

  /* ---------- the launch result: rows by total, the gain, the bar to the Moon ---------- */
  function resultRows(v, tv, final) {
    const H = v.hist || [], h = H[H.length - 1] || { gain: {}, scores: {}, fizz: [], gotcha: {}, totals: {} };
    const max = Math.max(v.goal, ...v.players.map(p => p.total));
    const rows = v.players.slice().sort((a, b) => b.total - a.total || a.seat - b.seat);
    const key = 'rs' + v.game + '-' + v.round + (final ? 'f' : ''), el = ago(key);
    return '<ol class="md-rows' + (final ? ' md-final' : '') + (rows.length > 5 ? ' dense' : rows.length < 4 ? ' md-few' : '') + '" style="--goal:' + (100 * v.goal / max).toFixed(1) + '%">' + rows.map((p, i) => {
      const g = (h.gain || {})[p.name] || 0, fz = (h.fizz || []).indexOf(p.name) >= 0, gt = (h.gotcha || {})[p.name] || 0;
      let segs = '';
      if (final) { let acc = 0; segs = H.map((x, j) => { const w = 100 * ((x.gain || {})[p.name] || 0) / max; const s = '<i class="md-seg s' + (j % 2) + '" style="left:' + acc.toFixed(1) + '%;width:' + w.toFixed(1) + '%"></i>'; acc += w; return s; }).join(''); }
      else segs = '<i class="md-seg old" style="width:' + (100 * (p.total - g) / max).toFixed(1) + '%"></i><i class="md-seg md-new" style="left:' + (100 * (p.total - g) / max).toFixed(1) + '%;width:' + (100 * g / max).toFixed(1) + '%;' + dl(400 + i * 120 - el) + '"></i>';
      const medal = final && !p.gone && p.place && p.place <= 3 ? '<i class="md-medal m' + p.place + '">' + p.place + '</i>' : '<i class="md-medal">' + (i + 1) + '</i>';
      const gainTxt = final ? '' : p.gone ? '<em class="md-g md-left" data-fit>' + t('res.left') + '</em>' : fz && !g ? '<em class="md-g fizz" data-fit>' + t('res.fizz') + '</em>' : '<em class="md-g' + (gt ? ' gt' : '') + '">+' + g + '</em>';
      return '<li class="' + (p.name === v.me && !tv ? 'md-mine' : '') + '" style="' + dl(150 + i * 90 - el) + '">' + medal + '<span class="md-av">' + av(p.name, tv ? 'md' : 'sm') + (p.ready && !final ? '<i class="md-ok">' + icon('check') + '</i>' : '') + '</span>' +
        '<b class="md-rn">' + whoH(v, p.name, tv) + '</b>' + gainTxt +
        '<span class="md-bar">' + segs + '<i class="md-goalline"></i></span><b class="md-rt">' + p.total + '</b></li>';
    }).join('') + '</ol>';
  }
  function resultHTML(v, tv) {
    const h = (v.hist || [])[v.hist.length - 1] || {};
    const names = l => andList(l.map(n => '<b>' + whoH(v, n, tv) + '</b>')), story = [];
    if ((h.top || []).length) story.push('<li>' + icon('coast') + '<span>' + t('res.bestLine', { names: names(h.top), n: h.best }) + '</span></li>');
    const gt = Object.keys(h.gotcha || {}).filter(n => h.gotcha[n] > 0);
    if (gt.length) story.push('<li>' + icon('gremlin') + '<span>' + t('res.gotchaLine', { names: names(gt), n: gt.length, g: v.consts.GOTCHA }) + '</span></li>');
    if ((h.fizz || []).length) story.push('<li>' + icon('puff') + '<span>' + t('res.fizzLine', { names: names(h.fizz), n: h.fizz.length }) + '</span></li>');
    return '<div class="md-res' + (tv ? ' md-tvm' : '') + '"' + (tv ? '' : ' data-act="md-tuck"') + '>' + resultRows(v, tv, false) + (story.length ? '<ul class="md-story">' + story.join('') + '</ul>' : '') + '</div>';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    sprite(); md.ctx = ctx;
    if (v.phase === 'over') return '<section class="pk-ph md md-over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn md-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>';
    // the cells land: draw again then (the beat's own end is a new state from the server)
    const a = flipAgo(v); clearTimeout(md.landT); if (a != null && a < LAND) md.landT = setTimeout(() => md.ctx && md.ctx.render(), LAND - a + 30);
    const skey = v.game + ':' + v.round + ':' + v.count;
    if (md.selKey !== skey) { md.selKey = skey; md.sel = null; }
    const rkey = v.game + ':' + v.round + ':' + v.stage;
    if (md.tuckKey !== rkey) { md.tuckKey = rkey; md.tuck = false; }
    const P = pres(v), others = othersOf(v, P), s = status(v), me = meOf(v);
    const picking = v.stage === 'count' && me && me.picking && !me.locked && me.row.st === 'fizz';
    const res = (v.stage === 'result' || v.stage === 'done') && !md.tuck ? resultHTML(v, false) : '';
    return '<section class="pk-ph md st-' + v.stage + (picking ? ' md-picking' : '') + '">' +
      '<div class="md-top"><span class="md-round">' + t('top.round', { n: v.round }) + '</span><span class="md-goalc">' + icon('moon') + t('top.goal', { n: v.goal }) + '</span>' +
      '<button class="pk-guide-btn" data-act="md-guide">' + t('land.rules') + '</button></div>' +
      '<div class="md-st' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b>' + ((v.stage === 'result' || v.stage === 'done') && md.tuck ? '<button class="md-untuck" data-act="md-tuck">' + t('res.show') + '</button>' : '') + '</div>' +
      '<div class="md-play">' +
        '<div class="md-lanes n' + others.length + '">' + others.map(p => laneHTML(v, p, { pick: picking })).join('') + '</div>' +
        meHTML(v, P) + res + '</div>' +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }

  /* ---------- the end ---------- */
  function highlights(v, tv) {
    const st = v.stats || {}, names = v.players.map(p => p.name), out = [];
    const best = (key, min) => { let b = null, l = []; names.forEach(n => { const x = (st[n] || {})[key] || 0; if (x < (min || 1)) return; if (b == null || x > b) { b = x; l = [n]; } else if (x === b) l.push(n); }); return b != null && l.length <= 2 ? { l, n: b } : null; };
    const nm = l => andList(l.map(n => '<b>' + whoH(v, n, tv) + '</b>'));
    const add = (k, key, min) => { const x = best(key, min); if (x) out.push(t(k, { name: nm(x.l), n: x.n })); };
    add('hl.best', 'best', 1); add('hl.gotchas', 'gotchas'); add('hl.bigFizz', 'bigFizz', 20); add('hl.fizzles', 'fizzles', 2); add('hl.jinxed', 'jinxed', 2); add('hl.coasts', 'coasts', 3);
    return out.length ? '<ul class="md-hl">' + out.slice(0, tv || v.players.length < 4 ? 6 : 4).map(x => '<li>' + x + '</li>').join('') + '</ul>' : '';
  }
  function endHTML(v, tv) {
    const w = v.winners[0], won = w && w === v.me && !tv, k = 'end' + v.game + (tv ? 't' : ''), el = ago(k);
    const title = w ? (won ? t('end.youWon') : t('end.won', { name: w })) : v.why === 'empty' ? t('end.empty') : t('end.host');
    const art = ART() ? ART().endArt(tv ? !!w : won) : '';
    const head = '<div class="md-endhead">' + art + '<div><h2 class="md-endt" data-fit>' + title + '</h2><p class="md-ends">' + t('end.final', { n: v.round }) + ' · ' + t('top.goal', { n: v.goal }) + '</p></div></div>';
    const body = '<div class="md-endrows" style="' + dl(300 - el) + '">' + resultRows(v, tv, true) + '</div>';
    const hl = highlights(v, tv);
    return '<div class="md-end' + (tv ? ' md-tvm' : '') + (w ? ' md-won' : '') + (v.players.length < 4 ? ' md-endfew' : '') + '" data-key="' + k + '">' + head + (tv ? '<div class="md-endcols">' + body + (hl ? '<div><h4>' + t('hl.title') + '</h4>' + hl + '</div>' : '') + '</div>' : body + (hl ? '<h4>' + t('hl.title') + '</h4>' + hl : '')) + '</div>';
  }

  /* ---------- rules and lobby ---------- */
  function goalOf(v) {
    if (v && v.phase === 'play' && v.goal) return v.goal;
    return (v && v.mdOpts && +v.mdOpts.goal) || (T() ? T().DEFAULTS.goal : 400);
  }
  function rules() {
    sprite();
    const E = T() || { GOTCHA: 10, BOOST: 5, CRATE_SIZE: 32 }, v0 = { consts: { COUNTS: E.COUNTS, BOOST: E.BOOST } };
    const ex = [3, 11, 7].map(n => cell(v0, { k: 'n', v: n })).join('') + '<span class="md-rarrow">→</span>' + cell(v0, { k: 'n', v: 7 }, { cls: 'dup' });
    const crate = (E.VALUES || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]).map(n => cell(v0, { k: 'n', v: n })).join('');
    const sp = ['boost', 'sling', 'chute'].map(k => '<span class="md-rsp">' + cell(v0, { k }) + '<b>' + t('card.name.' + k) + '</b></span>').join('');
    const vv = (md.ctx && md.ctx.view && md.ctx.view.phase === 'play') ? md.ctx.view : (md.lobbyV || (md.ctx && md.ctx.view));
    return '<div class="pk-rules md-rules"><img class="rules-cover" src="art/moondash/cover.webp?v=1" alt="" onerror="this.remove()">' +
      '<p>' + t('rules.1') + '</p><p>' + t('rules.2') + '</p><div class="md-rex">' + ex + '</div>' +
      '<p>' + t('rules.3', { g: E.GOTCHA }) + '</p><div class="md-rex md-rgrem">' + icon('gremlin') + '</div><p class="md-rcap">' + t('rules.face') + '</p><p>' + t('rules.4', { goal: goalOf(vv) }) + '</p>' +
      '<div class="md-rex sp">' + sp + '</div><p>' + t('rules.cards', { b: E.BOOST }) + '</p>' +
      '<div class="md-rex md-crate">' + crate + '</div><p class="md-rdeck">' + t('rules.crate', { n: E.CRATE_SIZE }) + '</p></div>';
  }
  function phoneModal(v) {
    if (!md.guide) return '';
    return '<div class="modal-bg" data-act="md-guide"><div class="modal md-modal"><div class="md-mscroll"><h3>' + t('name') + '</h3>' + rules() +
      (v.canEnd && v.phase === 'play' ? '<button class="btn ghost md-endbtn" data-act="md-endgame">' + (md.endAsk ? t('end.ask') : t('end.hostBtn')) + '</button>' : '') +
      '</div><button class="btn ghost" data-act="md-guide">' + I18N.t('close') + '</button></div></div>';
  }
  function lobbyOptsHTML(v, attr) {
    md.lobbyV = v;   // the rules (drawn next) read the goal from here
    const E = T(), o = Object.assign({}, E ? E.DEFAULTS : { goal: 400, countSec: 10 }, v.mdOpts || {});
    const row = (key, label, list) => '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    return '<div class="pk-opts">' + row('goal', t('opt.goal'), (E ? E.OPTS_OK.goal : [250, 400, 550]).map(n => [n, t('opt.goal.n', { n })])) +
      row('countSec', t('opt.countSec'), (E ? E.OPTS_OK.countSec : [6, 10, 15, 0]).map(n => [n, n ? t('opt.countSec.n', { n }) : t('opt.countSec.0')])) + '</div>';
  }

  /* ---------- big screen ---------- */
  let skyCache = '';
  const skySVG = () => skyCache || (skyCache = '<svg class="md-sky" viewBox="0 0 400 900" preserveAspectRatio="none" aria-hidden="true">' + ART().sky(400, 900, { step: 16, top: 0.85, low: 0.08, holes: [[200, 90, 70]] }) + '</svg>');
  function raceHTML(v, P) {
    const n = P.length, max = Math.max(v.goal, ...P.map(p => p.total));
    return '<aside class="md-race">' + skySVG() + '<div class="md-moonbig">' + icon('moon') + '<b>' + v.goal + '</b></div>' +
      '<div class="md-tracks n' + n + '">' + P.map(p => {
        const h = Math.min(100, 100 * p.total / max), won = v.phase === 'over' && (v.winners || []).indexOf(p.name) >= 0;
        return '<div class="md-tk' + (p.gone ? ' gone' : '') + (won ? ' won' : '') + ' st-' + p.row.st + '" data-key="tk-' + esc(p.name) + '"><i class="md-tk-line"></i>' +
          '<span class="md-tk-r" style="bottom:calc(13vh + (100% - 24vh) * ' + (h / 100).toFixed(3) + ')">' + icon(p.row.st === 'fly' ? 'ship' : 'rocket') + '<b>' + p.total + '</b></span>' +
          '<span class="md-tk-av">' + av(p.name, 'sm') + '<small>' + esc(p.name) + '</small></span></div>';
      }).join('') + '</div></aside>';
  }
  function tvHTML(v) {
    sprite();
    if (v.phase === 'over') return '<main class="md-tv md-over"><div class="md-tend">' + endHTML(v, true) + raceHTML(v, v.players) + '</div></main>';
    const st = v.stage, s = status(v, true), end = (v.receivedAt || Date.now()) + (v.ms || 0), P = pres(v);
    let clock = null;
    if (v.ms != null && !v.beat && v.msTotal) {
      if (st === 'count') { const pk = v.players.filter(p => p.picking); clock = { end, total: v.msTotal, zero: t('tv.clock.count', { c: v.count }), scope: 'all', done: pk.filter(p => p.locked).length, of: pk.length }; }
      else if (st === 'result') { const L = v.players.filter(p => !p.gone); clock = { end, total: v.msTotal, zero: t('tv.clock.next', { done: L.filter(p => p.ready).length, of: L.length }), scope: 'round' }; }
    }
    const res = st === 'result' || st === 'done' ? resultHTML(v, true) : '';
    return '<main class="md-tv st-' + st + '">' +
      '<div class="md-thead"><span class="md-round">' + t('top.round', { n: v.round }) + '</span><span class="md-goalc">' + icon('moon') + t('top.goal', { n: v.goal }) + '</span><div class="md-tst' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b></div></div>' +
      '<div class="md-tbody"><div class="md-lanes md-tvm n' + P.length + '">' + P.map(p => laneHTML(v, p, { tv: true })).join('') + '</div>' + raceHTML(v, P) + '</div>' +
      res + K().tvClock(clock) + '</main>';
  }

  /* ---------- moments: sound, shakes ---------- */
  function jolt(sel, px) {
    const el = document.querySelector(sel); if (!el || !el.animate) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.animate([0, 1, 2, 3, 4, 5].map(i => ({ transform: 'translate(' + ((i % 2 ? 1 : -1) * px * (1 - i / 6)).toFixed(1) + 'px,' + ((i % 3 - 1) * px * 0.4 * (1 - i / 6)).toFixed(1) + 'px)' })).concat([{ transform: 'none' }]), { duration: 420, easing: 'ease-out' });
  }
  // the big screen's Gotcha: the rare brag moment gets a splash over everything (outside the re-rendered tree)
  function splash(got) {
    if (typeof document === 'undefined' || !got.length) return;
    const el = document.createElement('div');
    el.className = 'md-splash';
    el.innerHTML = icon('gremlin') + '<div>' + got.map(g => '<b>' + t('tv.gotcha', { by: andList((g.by || []).map(n => esc(n))), name: esc(g.who) }) + '</b>').join('') + '</div>';
    document.body.appendChild(el); setTimeout(() => el.remove(), 2800);
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), CT = C(), quiet = !tv && v.tvs, loud = tv || !quiet, base = tv ? '.md-tv .md-lanes' : '.pk-ph.md .md-play';
    const buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const later = (ms, f) => setTimeout(f, ms);
    evs.forEach(e => {
      if (e.type === 'round') { if (loud) A.sfx('draw', 0.5); }
      else if (e.type === 'count') { const me = meOf(v); if (!tv && me && me.picking) { A.sfx('blip', 0.35); buzz([25]); } }
      else if (e.type === 'locked') { if (tv) A.sfx('tick', 0.25); }
      else if (e.type === 'lock') { if (loud) A.sfx('knock', 0.4); }
      else if (e.type === 'flip') {
        const fl = e.flips || [], mine = fl.find(f => f.who === v.me && !tv);
        if (loud || mine) A.sfx('flip', e.lift ? 0.6 : 0.5);
        later(LAND, () => {
          const fz = fl.filter(f => f.res === 'fizz' || f.res === 'chute'), got = fz.filter(f => f.forced);
          const hitMe = !tv && fz.some(f => f.who === v.me), gotMe = !tv && got.some(f => f.who === v.me);
          const myJinx = !tv && got.some(f => (f.by || []).indexOf(v.me) >= 0);
          if (got.length) {
            // a gremlin's jinx fizzled a rocket: the rare big moment (§0b level 3 for the victim)
            if (loud || gotMe || myJinx) { A.sfx('targeted', 0.6); later(300, () => A.sfx('laugh', 0.5)); }
            if (tv) splash(got);
            if (gotMe && CT) { CT.shake(3, true); buzz([300, 100, 300]); }
            else if (myJinx) { if (CT) CT.confetti(40); buzz([60, 40, 60]); }
            else if (loud) jolt(base, 9);
          } else if (fz.length) {
            if (loud || hitMe) A.sfx('skip', hitMe ? 0.7 : 0.45);
            if (hitMe && CT) { CT.shake(2, true); buzz([200, 80, 120]); } else if (loud) jolt(base, 4);
          }
          if (fz.some(f => f.res === 'chute') && (loud || hitMe)) A.sfx('saved', 0.5);
          if (fl.some(f => f.res === 'add' && f.k === 'boost') && loud) A.sfx('chips', 0.4);
          if (fl.some(f => f.res === 'add' && f.k === 'sling') && loud) A.sfx('boing', 0.5);
          if ((e.coasts || []).length && (loud || (e.coasts || []).indexOf(v.me) >= 0)) { A.sfx('chip', 0.5); later(140, () => A.sfx('coin', 0.35)); }
          if (!fz.length && fl.length && loud) A.sfx('snap', 0.5);
        });
      }
      else if (e.type === 'ready') { if (tv) A.sfx('tick', 0.3); }
      else if (e.type === 'roundEnd') { if (loud) A.sfx('chips', 0.5); }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        later(400, () => { if (loud || won) { A.sfx('win', 0.7); if (CT) CT.confetti(won || tv ? 120 : 50); } if (won) buzz([100, 50, 100, 50, 300]); });
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'md-guide') { md.guide = !md.guide; ctx.render(); return; }
    if (a === 'md-endgame') { if (!md.endAsk) { md.endAsk = 1; ctx.render(); setTimeout(() => { md.endAsk = 0; ctx.render(); }, 4000); } else { md.guide = false; ctx.send({ type: 'endgame' }); } return; }
    if (a === 'md-tuck') { md.tuck = !md.tuck; ctx.render(); return; }
    if (!v || v.phase !== 'play' || v.beat) return;
    if (a === 'md-next') { if (v.stage !== 'result') return; K().sfx('blip', 0.4); ctx.send({ type: 'next' }); return; }
    if (v.stage !== 'count') return;
    if (a === 'md-burn') { K().sfx('knock', 0.4); if (ctx.buzz) ctx.buzz(15); ctx.send({ type: 'burn' }); return; }
    if (a === 'md-coast') { K().sfx('chip', 0.4); ctx.send({ type: 'coast' }); return; }
    if (a === 'md-tap') { const n = el.dataset.n; md.sel = md.sel === n ? null : n; K().sfx('chip', 0.4); ctx.render(); return; }
    if (a === 'md-jinx') { if (!md.sel) return; K().sfx('ghost', 0.5); ctx.send({ type: 'jinx', to: md.sel }); return; }
    if (a === 'md-hold') { ctx.send({ type: 'jinx', to: null }); }
  }

  window.MoonDashUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first) => { const L0 = md.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); md.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording (REC=moondashphone): "you" play through the real buttons
    // everyone picks at once, so the bots lock in close together (the autoplay moves one seat at a time): a whole game to
    // the Moon at 250 then fits a ~6-minute take instead of ~10
    recGap: 1500,
    recGapFor: (S, m) => (m.type === 'jinx' ? 1300 : m.type === 'next' ? 1100 : 750),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.md ' + s), tap = s => { const e = q(s); if (e) e.click(); return !!e; };
      if (m.type === 'burn') return tap('[data-act=md-burn]');
      if (m.type === 'coast') return tap('[data-act=md-coast]');
      if (m.type === 'next') return tap('[data-act=md-next]');
      if (m.type === 'jinx') { if (!m.to) return tap('[data-act=md-hold]'); tap('[data-act=md-tap][data-n="' + (window.CSS && CSS.escape ? CSS.escape(m.to) : m.to) + '"]'); setTimeout(() => tap('[data-act=md-jinx]'), 800); return true; }
      return false;
    }
  };
})();
