/* Shell Out: the phone and the big screen (docs/games/shellout.md). A 1930s Grand Prix poster played straight with garden
   snails: flat screen-print colour on stone cream and poster violet (games/shellout/art.js draws every piece).
   Phone (D11 zones, one screen at 390 × 650 with 8 players):
     top      the heat, the dice already out this heat (and the empty slots still to come), Rules
     status   whose turn, or what just happened ("Ruby +3")
     punters  everyone in one row: face, coins, this heat's tickets; the player on turn ringed in gold
     path     the garden path: 15 stones in four rows (up and back), the lettuce at the top; snails stack on their stones.
              It is never covered: the pick and the heat board take the deck below, so the race stays in view.
     deck     the four ticket stacks and the two race-card piles, then my four race cards; during a pick, the two dice
              (each says where its snail would land, and the path shows a ring there); at the end of a heat, the heat board
     row      [💬] [Roll ◔] [Take ticket] or [Roll ◔] [To win] [To lose]; the wait slot when it isn't my turn
   Big screen: the race is the show. One long path left to right, the lettuce at the far end, the snails big. A slim rail
   above (heat, dice, status, tickets and piles); the lower third holds the punters, or the pick, or the heat board. It
   never shows which snail a race card backs until the end.
   Every string is in strings.js (D13). The shell routes data-act="sh-…" clicks here. */
(function () {
  'use strict';
  const K = () => window.Arena;
  const C = () => window.CardTable;
  const T = () => window.ShellOut;
  const ART = () => window.ShellOutArt;
  const t = I18N.scope('shellout');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const SN = ['r', 'b', 'y', 'g'];
  const nm = c => t('snail.' + c);
  const so = { sel: null, selKey: '', guide: false, endAsk: 0, seen: 0, ctx: null, landT: 0, tvRender: null, sentPick: null };
  const since = v => Date.now() - ((v.receivedAt || Date.now()) - (v.stageAgo || 0));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const who = (v, n, tv) => (n === v.me && !tv ? t('you') : esc(n));
  const av = (n, s) => K().av(n, s);
  const snailSVG = (c, o) => (c === 'x' ? ART().slug(o) : ART().snail(c, o));
  const E = () => T() || { HOP_MS: 380, RUN_MS: 900, SLIME_MS: 900 };
  const cssq = s => (window.CSS && CSS.escape ? CSS.escape(s) : String(s).replace(/"/g, '\\"'));
  let ordRules = null;
  const ordinal = n => { let f = 'other'; try { ordRules = ordRules || new Intl.PluralRules(I18N.lang || 'en', { type: 'ordinal' }); f = ordRules.select(n); } catch (e) { /* old browser */ } return K().t('ord.' + f, { n }); };

  /* ---------- the run: when the moving snails land (badges and labels wait for it, §5c) ---------- */
  function landAt(v) {
    const r = v.run; if (!r || v.stage !== 'run') return 0;
    const hops = r.c === 'x' ? Math.min(r.n, 5) : r.n;
    return 180 + E().HOP_MS * hops + (r.slimed ? 700 : 0);
  }
  const landed = v => v.stage !== 'run' || since(v) >= landAt(v);

  /* ---------- the path ---------- */
  // where stone k sits (percent of the path box), and which way a snail there faces
  function cell(k, tv) {
    k = Math.min(16, Math.max(1, k));
    // the big screen: two straights read like lines of text (1–8 above, 9–15 and the lettuce below), every snail racing right
    if (tv) { const row = k <= 8 ? 0 : 1, i = (k - 1) % 8; return { x: (i + 0.5) * 12.5, y: row ? 80 : 36, left: false }; }
    const row = Math.floor((k - 1) / 4), i = (k - 1) % 4, col = row % 2 ? 3 - i : i;   // the phone: four rows, up and back
    return { x: (col + 0.5) * 25, y: (3 - row + 0.5) * 25, left: row % 2 === 1 };
  }
  // the stacks as drawn: stones 1–15 as the engine has them; every snail past 15 on the lettuce, in finishing order
  function stacks(v) {
    const out = {}, past = [];
    Object.keys(v.stones || {}).forEach(k => { if (+k <= 15) out[k] = v.stones[k].slice(); else v.stones[k].forEach((c, h) => past.push({ c, at: +k, h })); });
    if (past.length) out[16] = past.sort((a, b) => a.at - b.at || a.h - b.h).map(x => x.c);
    return out;
  }
  // where a die would send its racer: a snail forward (16 is the lettuce), the slug back (wrapping from 1 to 15)
  function target(v, d) {
    if (d.c === 'x') { let k = v.slug || 15; for (let i = 0; i < d.n; i++) { k--; if (k < 1) k = 15; } return k; }
    const at = ((v.snails || {})[d.c] || {}).at || 1;
    return Math.min(16, at + d.n);
  }
  function pathHTML(v, tv) {
    const st = stacks(v), ok = landed(v);
    const ghosts = v.stage === 'pick' && v.drawn ? v.drawn.map(d => ({ c: d.c, n: d.n, k: target(v, d) })) : [];
    const slimeAt = v.run && v.run.slimed && v.stage !== 'leg' && ok ? v.run.slimed.from : 0;
    let h = '';
    for (let k = 1; k <= 16; k++) {
      const q = cell(k, tv), gh = ghosts.filter(g => g.k === k);
      h += '<div class="so-st' + (k === 16 ? ' lettuce' : '') + (k === slimeAt ? ' slimed' : '') + '" data-st="' + k + '" style="left:' + q.x + '%;top:' + q.y + '%">' +
        (k === 16 ? ART().lettuce({ cls: 'so-let' }) : '<b class="so-no">' + k + '</b>') +
        gh.map((g, i) => '<i class="so-gh c-' + g.c + '" style="--i:' + i + '"></i>').join('') + '</div>';
    }
    // the slug first (under the snails), then the snails in a fixed order (so morph never swaps them)
    if (v.slugOn && v.slug) { const q = cell(v.slug, tv); h += '<i class="so-slug' + (q.left ? ' rl' : '') + '" data-key="slug" style="left:' + q.x + '%;top:' + q.y + '%">' + ART().slug() + '</i>'; }
    // the rank badges sit on their own snail's shell, drawn above every stack (so a badge never hides under a rider)
    let badges = '';
    SN.forEach(c => {
      let k = 0, hh = 0; Object.keys(st).forEach(s2 => { const i = st[s2].indexOf(c); if (i >= 0) { k = +s2; hh = i; } });
      if (!k) return;
      const q = cell(k, tv), rank = (v.order || []).indexOf(c) + 1, pos = 'left:' + q.x + '%;top:' + q.y + '%;--h:' + hh + ';--n:' + st[k].length;
      h += '<i class="so-sn c-' + c + (q.left ? ' rl' : '') + '" data-key="sn-' + c + '" data-c="' + c + '" style="' + pos + '">' + ART().snail(c) + '</i>';
      if (ok && v.phase === 'play' && rank && rank <= 2) badges += '<em class="so-rk r' + rank + (q.left ? ' rl' : '') + '" data-key="rk-' + c + '" style="' + pos + ';--bx:' + (st[k].length >= 3 ? (hh % 2 ? .5 : -.5) : 0) + '">' + rank + '</em>';
    });
    h += badges;
    // the big screen: a faint dashed line from the end of the first straight back to the start of the second
    const lane = tv ? '<svg class="so-lane" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M96 46 C104 53 104 60 50 60 C-4 60 -4 70 4 78"/></svg>' : '';
    return '<div class="so-path' + (tv ? ' tv' : '') + '"><i class="so-probe" aria-hidden="true"></i>' + lane + h + '</div>';
  }

  /* ---------- the dice: out this heat (top strip), and the two of a roll (in the deck) ---------- */
  const die = (c, n, cls) => '<span class="so-die c-' + c + (cls ? ' ' + cls : '') + '"><b>' + (n == null ? '' : n) + '</b></span>';
  function tray(v, tv) {
    const out = (v.out || []).map(d => die(d.c, d.n)), left = Math.max(0, (v.legDice || 4) - out.length);
    for (let i = 0; i < left; i++) out.push('<span class="so-die empty"></span>');
    return '<span class="so-tray' + (tv ? ' tv' : '') + '" aria-label="' + esc(t('pot.left', { n: left })) + '">' + ART().pot({ cls: 'so-pot' }) + out.join('') + '</span>';
  }
  function pickPanel(v, tv) {
    const mine = !tv && v.turn === v.me, el = since(v);
    const dice = v.drawn.map((d, i) => {
      const k = target(v, d);
      return '<button class="so-pk c-' + d.c + '"' + (mine ? ' data-act="sh-pick" data-i="' + i + '"' : ' disabled tabindex="-1"') + ' style="' + dl(i * 140 - el) + '">' +
        die(d.c, d.n, 'big') + '<span class="so-pkart">' + snailSVG(d.c, { shadow: false }) + '</span><span class="so-pkt"><b>' + nm(d.c) + '</b><small>' + (k >= 16 ? t('pick.finish') : t('pick.to', { k })) + '</small></span></button>';
    }).join('');
    return '<div class="so-panel pick' + (tv ? ' tv' : '') + '" data-key="pk' + v.leg + '-' + (v.out || []).length + '"><div class="so-pks">' + dice + '</div></div>';
  }

  /* ---------- the heat board: who led, and every ticket paid (losses first, the biggest win last) ---------- */
  function legPanel(v, tv) {
    const L = v.legRes, el = since(v), o = L.order || [];
    const pod = '<div class="so-pod">' + [0, 1].map(i => '<span class="p' + (i + 1) + '" style="' + dl(150 + i * 200 - el) + '"><em>' + t(i ? 'legb.second' : 'legb.first') + '</em>' + snailSVG(o[i], { shadow: false }) + '<b>' + nm(o[i]) + '</b></span>').join('') + '</div>';
    const lines = (L.lines || []).slice().sort((a, b) => a.total - b.total);
    const rows = lines.length ? lines.map((l, i) => '<li class="' + (l.total > 0 ? 'up' : l.total < 0 ? 'down' : '') + (l.name === v.me && !tv ? ' me' : '') + '" data-ln="' + esc(l.name) + '" style="' + dl(700 + i * 260 - el) + '">' + av(l.name, 'sm') +
      '<b class="so-ln">' + who(v, l.name, tv) + '</b><span class="so-lt">' + l.items.map(it => '<i class="so-tk sm c-' + it.c + (it.pay < 0 ? ' lost' : '') + '"><b>' + it.v + '</b></i>').join('') + '</span>' +
      '<b class="so-lp">' + (l.total > 0 ? '+' : '') + l.total + '</b></li>').join('') : '<li class="none">' + t('legb.none') + '</li>';
    return '<div class="so-panel leg' + (tv ? ' tv' : '') + '" data-key="lg' + L.leg + '">' + pod +
      '<ol class="so-lines' + (lines.length > 3 ? ' two' : '') + '">' + rows + '</ol></div>';
  }

  /* ---------- the punters: face, coins, this heat's tickets ---------- */
  function punters(v, tv) {
    const ps = v.players || [];
    return '<div class="so-pp n' + ps.length + (tv ? ' tv' : '') + '">' + ps.map(p => {
      const tk = p.tickets || [], max = tv ? 6 : 3;
      const tks = tk.slice(0, tk.length > max ? max - 1 : max).map(x => '<i class="so-tk xs c-' + x.c + '"><b>' + x.v + '</b></i>').join('') + (tk.length > max ? '<i class="so-more">+' + (tk.length - max + 1) + '</i>' : '');
      return '<div class="so-p' + (p.turn ? ' turn' : '') + (p.name === v.me && !tv ? ' me' : '') + (p.gone ? ' gone' : '') + '" data-pname="' + esc(p.name) + '">' +
        '<span class="so-pav">' + av(p.name, tv ? 'md' : 'sm') + '</span><b class="so-pn">' + who(v, p.name, tv) + '</b>' +
        '<span class="so-pc">' + ART().coin() + '<b>' + p.coins + '</b></span><span class="so-ptk">' + tks + '</span></div>';
    }).join('') + '</div>';
  }

  /* ---------- the tickets and the race piles ---------- */
  function ticketRow(v, tv) {
    const myTurn = !tv && v.turn === v.me && v.stage === 'turn' && v.phase === 'play';
    const tk = SN.map(c => {
      const left = (v.stacks || {})[c] || [], top = left[0], sel = so.sel && so.sel.kind === 'ticket' && so.sel.c === c;
      return '<button class="so-tk big c-' + c + (top == null ? ' none' : '') + (sel ? ' sel' : '') + '" data-tk="' + c + '"' + (myTurn && top != null ? ' data-act="sh-sel" data-kind="ticket" data-c="' + c + '"' : ' tabindex="-1"') + ' aria-label="' + esc(nm(c) + ' ' + (top == null ? '' : top)) + '">' +
        '<span class="so-tkb"></span><b>' + (top == null ? '–' : top) + '</b><span class="so-tkl">' + left.map(() => '<i></i>').join('') + '</span></button>';
    }).join('');
    const pile = to => { const n = ((v.piles || {})[to] || []).length;
      return '<span class="so-pile ' + to + '" aria-label="' + esc(t('piles.' + to) + ' · ' + t('piles.n', { n })) + '"><span class="so-pbk">' + (n ? '<i></i>'.repeat(Math.min(n, 3)) : '') + '<b>' + n + '</b></span><small>' + t('piles.' + to) + '</small></span>'; };
    return '<div class="so-tkrow' + (tv ? ' tv' : '') + '"><div class="so-tks">' + tk + '</div><div class="so-piles">' + pile('win') + pile('lose') + '</div></div>';
  }
  function cardsRow(v) {
    if (!v.inGame || !v.myCards) return '';
    const myTurn = v.turn === v.me && v.stage === 'turn' && v.phase === 'play';
    return '<div class="so-mine"><small>' + t('hint.cards') + '</small><div class="so-cards">' + SN.map(c => {
      const used = v.myCards[c], sel = so.sel && so.sel.kind === 'card' && so.sel.c === c;
      return '<button class="so-rc c-' + c + (used ? ' used ' + used : '') + (sel ? ' sel' : '') + '"' + (myTurn && !used ? ' data-act="sh-sel" data-kind="card" data-c="' + c + '"' : ' tabindex="-1"') + ' aria-label="' + esc(nm(c)) + '">' +
        snailSVG(c, { shadow: false }) + (used ? '<em>' + t(used === 'win' ? 'btn.win' : 'btn.lose') + '</em>' : '') + '</button>';
    }).join('') + '</div></div>';
  }
  function deck(v) {
    if (v.stage === 'pick' && v.drawn) return '<div class="so-deck pick">' + pickPanel(v, false) + '</div>';
    if (v.stage === 'leg' && v.legRes) return '<div class="so-deck leg">' + legPanel(v, false) + '</div>';
    return '<div class="so-deck">' + ticketRow(v) + cardsRow(v) + '</div>';
  }

  /* ---------- status ---------- */
  const fresh = v => { const me = (v.players || []).find(p => p.name === v.me); return v.leg === 1 && me && !(me.tickets || []).length && me.cardsLeft === 4 && (v.out || []).length < 2; };
  function statusOf(v, tv) {
    const st = v.stage, r = v.run;
    if (v.phase !== 'play') return { a: t('st.over') };
    if (st === 'run' && r) {
      if (v.done && landed(v)) return { a: t('st.final', { snail: nm(v.order[0]) }), cls: 'gold' };
      return { a: r.c === 'x' ? t('st.runSlug', { n: r.n }) : t('st.run', { snail: nm(r.c), n: r.n }) };
    }
    if (st === 'leg') return { a: v.done ? t('st.final', { snail: nm(v.order[0]) }) : t('st.leg', { leg: v.leg }), cls: v.done ? 'gold' : '' };
    if (st === 'pick') return !tv && v.turn === v.me ? { a: t('st.pickMe'), cls: 'me' } : { a: t('st.pick', { name: v.turn }) };
    return !tv && v.turn === v.me ? { a: fresh(v) ? t('st.mineFirst') : t('st.mine'), cls: 'me' } : { a: t('st.turn', { name: v.turn }) };
  }

  /* ---------- the buttons ---------- */
  function turnsTill(v) { const ps = v.players || [], i = ps.findIndex(p => p.name === v.turn); let n = 0; for (let k = 1; k <= ps.length; k++) { const p = ps[(i + k) % ps.length]; if (p.gone) continue; n++; if (p.name === v.me) return n; } return 0; }
  function actions(v) {
    const A = K(), me = (v.players || []).find(p => p.name === v.me);
    if (!me || me.gone) return '';
    const st = v.stage, end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clk = (zero, pending) => (v.ms != null && v.msTotal && (st === 'turn' || st === 'pick') ? { end, total: v.msTotal, zero, pending: !!pending } : null);
    const row = (h, cols) => '<div class="pk-turn"><div class="pk-btns so-btns cols' + cols + '">' + h + '</div></div>';
    const wait = (txt, c) => row(A.clockIn('<div class="pk-wait-row so-wait"><span data-fit>' + txt + '</span></div>', c), 1);
    const mine = v.turn === v.me;
    if (st === 'turn' && mine) {
      const s = so.sel;
      const roll = '<button class="btn timed so-roll' + (s ? ' ghost' : '') + '" data-act="sh-roll"><span data-fit>' + ART().pot({ cls: 'so-bi' }) + t('btn.roll') + '</span></button>';
      if (s && s.kind === 'ticket') return row(A.clockIn(roll + '<button class="btn so-take" data-act="sh-take"><span data-fit>' + t('btn.ticket') + '</span></button>', clk(t('clock.turn'), true)), 2);
      if (s && s.kind === 'card') return row(A.clockIn(roll + '<button class="btn so-win" data-act="sh-final" data-to="win"><span data-fit>' + t('btn.win') + '</span></button><button class="btn so-lose" data-act="sh-final" data-to="lose"><span data-fit>' + t('btn.lose') + '</span></button>', clk(t('clock.turn'), true)), 3);
      return row(A.clockIn(roll, clk(t('clock.turn'), true)), 1);
    }
    if (st === 'pick' && mine) return wait(t('hint.pick'), clk(t('clock.pick')));
    if (st === 'turn' || st === 'pick') return wait(t('wait.inN', { n: turnsTill(v) }), clk(st === 'pick' ? t('clock.pick') : t('clock.turn')));
    if (st === 'run') { const r = v.run || {}; return wait(r.c === 'x' ? t('wait.slide') : v.leg === 1 && (v.out || []).length === 1 ? t('wait.run') : t('wait.hop')); }
    if (st === 'leg') return wait(v.done ? t('wait.end') : t('wait.leg'));
    return '';
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    so.ctx = ctx || so.ctx;
    const key = v.game + ':' + v.leg + ':' + v.stage + ':' + v.turn;
    if (so.selKey !== key) { so.selKey = key; so.sel = null; so.sentPick = null; }
    if (v.phase === 'over') return '<section class="pk-ph so over">' + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn so-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>';
    // badges and labels wait for the landing: redraw then
    if (v.stage === 'run' && !landed(v) && ctx && ctx.render) { clearTimeout(so.landT); so.landT = setTimeout(() => ctx.render(), landAt(v) - since(v) + 30); }
    const s = statusOf(v);
    return '<section class="pk-ph so st-' + v.stage + ' n' + v.players.length + '">' +
      '<div class="so-top"><b class="so-leg">' + t('leg', { leg: v.leg }) + '</b>' + tray(v) + '<button class="pk-guide-btn so-rules-btn" data-act="sh-guide">' + t('rules.btn') + '</button></div>' +
      '<div class="so-stl' + (s.cls ? ' ' + s.cls : '') + '"><b data-fit>' + s.a + '</b></div>' +
      punters(v) + pathHTML(v, false) + deck(v) +
      '<div class="pk-act">' + actions(v) + '</div></section>';
  }

  /* ---------- the end: who takes the purse, the finish, the race bets turning over, the purse, highlights ---------- */
  function endHTML(v, tv) {
    const el = since(v), o = v.order || [], F = v.finRes, race = v.why === 'race', win = race ? o[0] : null;
    const ws = (v.winners || []).filter(n => (v.players || []).some(p => p.name === n));
    const meWon = !tv && ws.indexOf(v.me) >= 0;
    const title = v.why === 'empty' ? t('end.empty') : v.why === 'host' ? t('end.host') :
      meWon ? t('end.youWin') : ws.length > 1 ? t('end.purse2', { name: ws[0], name2: ws[1] }) : ws.length ? t('end.purse1', { name: ws[0] }) : t('end.derby', { snail: nm(win) });
    const meP = (v.players || []).find(p => p.name === v.me);
    const sub = race ? '<span class="so-esn">' + snailSVG(win, { shadow: false }) + '</span>' + '<span class="so-nb">' + t('end.derby', { snail: nm(win) }) + '</span>' + (!tv && meP && !meWon && meP.place ? '<span class="so-nb so-mine">' + t('end.youPlace', { nth: ordinal(meP.place) }) + '</span>' : '') : '';
    const art = ws.length && v.why !== 'empty' ? '<span class="so-ewav">' + av(ws[0], 'lg') + '</span>' : win ? '<span class="so-ewin">' + snailSVG(win) + '</span>' : '';
    const head = '<div class="so-ehead' + (meWon ? ' won' : '') + '">' + art + '<div><h2 data-fit>' + title + '</h2>' + (sub ? '<p class="so-myres">' + sub + '</p>' : '') + '</div></div>';
    const fin = '<div class="so-ebox so-efin"><h4>' + t(race ? 'end.finish' : 'end.stand') + '</h4><ol>' + o.map((c, i) => '<li class="c-' + c + '" style="' + dl(200 + i * 160 - el) + '"><em>' + (i + 1) + '</em>' + snailSVG(c, { shadow: false }) + '<b>' + nm(c) + '</b></li>').join('') + '</ol></div>';
    // race bets: wrong cards first, then the right ones from the smallest to the biggest (§5c)
    let bets = '';
    if (F) {
      const T0 = 900;
      const pile = to => {
        const list = F[to] || [], c = to === 'win' ? F.winner : F.loser;
        const ord = list.map((f, i) => ({ f, i })).sort((a, b) => (a.f.right - b.f.right) || (a.f.v - b.f.v));
        const step = Math.min(220, 2200 / Math.max(1, list.length)), at = {}; ord.forEach((x, k) => { at[x.i] = k; });
        const cut = tv ? 12 : 7, shown = list.slice(0, cut);
        return '<div class="so-erow ' + to + '"><span class="so-ehd">' + t(to === 'win' ? 'end.toWin' : 'end.toLose', { snail: nm(c) }) + '</span><span class="so-ecs">' +
          (list.length ? shown.map((f, i) => '<span class="so-ec ' + (f.right ? 'ok' : 'no') + (f.v >= 10 ? ' top' : '') + '" style="' + dl(T0 + (to === 'lose' ? 600 : 0) + at[i] * step - el) + '">' + av(f.by, 'sm') + '<i class="so-ecf c-' + f.c + '">' + snailSVG(f.c, { shadow: false }) + '</i><b>' + (f.v > 0 ? '+' : '') + f.v + '</b></span>').join('') +
            (list.length > cut ? '<i class="so-more">+' + (list.length - cut) + '</i>' : '') : '<i class="so-none">–</i>') + '</span></div>';
      };
      bets = '<div class="so-ebox so-ebets"><h4>' + t('end.bets') + '</h4>' + ((F.win || []).length || (F.lose || []).length ? pile('win') + pile('lose') : '<p class="so-none">' + t('end.noBets') + '</p>') + '</div>';
    }
    const ranked = (v.players || []).slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.coins - a.coins);
    const after = 900 + 2800;
    const purse = '<div class="so-ebox so-epurse" style="' + dl(after - el) + '"><h4>' + t('end.purse') + '</h4><ol class="' + (ranked.length > 4 && !tv ? 'two' : '') + '">' + ranked.map((p, i) => '<li class="' + (p.place === 1 ? 'gold' : '') + (p.name === v.me && !tv ? ' me' : '') + (p.gone ? ' gone' : '') + '" style="' + dl(after + i * 120 - el) + '"><em>' + (p.place || '') + '</em>' + av(p.name, 'sm') + '<b>' + who(v, p.name, tv) + '</b><span class="so-epc">' + ART().coin() + p.coins + '</span></li>').join('') + '</ol></div>';
    const hl = highlights(v, tv);
    const k = 'soend' + v.game + (tv ? 't' : '');
    return '<div class="so-end' + (tv ? ' tv' : '') + (ranked.length > 6 ? ' many' : '') + '" data-key="' + k + '">' + head +
      (tv ? '<div class="so-ecols"><div>' + fin + bets + '</div><div>' + purse + hl + '</div></div>' : fin + bets + purse + hl) + '</div>';
  }
  function highlights(v, tv) {
    const st = v.stats || {}, out = [], names = (v.players || []).map(p => p.name);
    const best = k => { let b = null; names.forEach(n => { const x = (st[n] || {})[k]; if (x > 0 && (!b || x > b.n)) b = { name: n, n: x }; }); return b; };
    const o = v.order || [], s0 = v.startOrder || [];
    if (v.why === 'race' && o[0] && s0.length && s0.indexOf(o[0]) === s0.length - 1) out.push(t('hl.dark', { snail: nm(o[0]) }));
    const lp = best('leap'); if (lp) out.push(t('hl.leap', { name: who(v, lp.name, tv), n: lp.n }));
    if (v.rideMax && v.rideMax.n >= 3) out.push(t('hl.ride', { snail: nm(v.rideMax.c), n: v.rideMax.n - 1 }));
    const fl = best('bestFinal'); if (fl) out.push(t('hl.final', { name: who(v, fl.name, tv), n: fl.n }));
    const bl = best('bestLeg'); if (bl) out.push(t('hl.leg', { name: who(v, bl.name, tv), n: bl.n }));
    const sl = best('slug'); if (sl && sl.n >= 2) out.push(t('hl.slug', { name: who(v, sl.name, tv), n: sl.n }));
    if (!out.length) return '';
    return '<div class="so-ebox so-ehl" style="' + dl(4000 - since(v)) + '"><h4>' + t('hl.title') + '</h4><ul>' + out.slice(0, tv ? ((v.players || []).length > 6 ? 2 : 3) : 2).map(x => '<li>' + x + '</li>').join('') + '</ul></div>';
  }

  /* ---------- rules and the lobby ---------- */
  function rules() {
    const A = ART(); if (!A) return '';
    return '<div class="pk-rules so-rules"><img class="rules-cover" src="art/shellout/cover.webp?v=1" alt="" onerror="this.remove()">' +
      '<p>' + t('rules.1') + '</p><p><b>' + t('rules.2') + '</b></p>' +
      '<p class="so-rl">' + A.pot({ cls: 'so-ri' }) + '<span>' + t('rules.roll') + '</span></p>' +
      '<p class="so-rl"><i class="so-tk sm c-r"><b>6</b></i><span>' + t('rules.ticket') + '</span></p>' +
      '<p class="so-rl"><i class="so-rcb"></i><span>' + t('rules.final') + '</span></p>' +
      '<div class="so-rstack">' + ['g', 'b', 'r'].map((c, i) => '<i class="c-' + c + '" style="--h:' + i + '">' + A.snail(c) + '</i>').join('') + '</div>' +
      '<p class="so-rcap">' + t('rules.3') + '</p>' +
      '<p class="so-rl">' + A.slug({ cls: 'so-ri wide' }) + '<span>' + t('rules.4') + '</span></p><p>' + t('rules.5') + '</p></div>';
  }
  function phoneModal(v) {
    if (!so.guide) return '';
    return '<div class="modal-bg" data-act="sh-guide"><div class="modal so-modal"><div class="so-mscroll"><h3>' + t('name') + '</h3>' + rules() +
      (v && v.canEnd && v.phase === 'play' ? '<button class="btn ghost so-endbtn" data-act="sh-endgame">' + (so.endAsk ? t('end.ask') : t('end.hostBtn')) + '</button>' : '') +
      '</div><button class="btn ghost so-close" data-act="sh-guide">' + t('rules.close') + '</button></div></div>';
  }
  function optsRow(attr, key, label, list, o) {
    return '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  }
  function lobbyOptsHTML(v, attr) {
    const G = T(), o = Object.assign({}, G ? G.DEFAULTS : { turnSec: 30, slug: 1 }, v.shOpts || {});
    return '<div class="pk-opts"><p class="so-lobline">' + t('opt.line') + '</p>' +
      optsRow(attr, 'turnSec', t('opt.turnSec'), [20, 30, 45].map(n => [n, t('opt.turnSec.n', { n })]).concat([[0, t('opt.turnSec.0')]]), o) +
      optsRow(attr, 'slug', t('opt.slug'), [[1, t('opt.on')], [0, t('opt.off')]], o) + '</div>';
  }

  /* ---------- big screen ---------- */
  function tvHTML(v) {
    if (!ART()) return '<main class="so-tv"></main>';
    if (v.phase === 'over') return '<main class="so-tv over">' + endHTML(v, true) + '</main>';
    const st = v.stage, s = statusOf(v, true), end = (v.receivedAt || Date.now()) + (v.ms || 0);
    let clock = null;
    if (v.ms != null && v.msTotal && (st === 'turn' || st === 'pick')) clock = { end, total: v.msTotal, zero: t(st === 'pick' ? 'tv.clock.pick' : 'tv.clock.turn', { name: v.turn }), scope: 'round' };
    const low = st === 'pick' && v.drawn ? pickPanel(v, true) : st === 'leg' && v.legRes ? legPanel(v, true) : punters(v, true);
    return '<main class="so-tv st-' + st + '">' +
      '<div class="so-thead"><b class="so-leg">' + t('leg', { leg: v.leg }) + '</b>' + tray(v, true) + ticketRow(v, true) + '</div>' +
      '<b class="so-tst' + (s.cls ? ' ' + s.cls : '') + '" data-fit>' + s.a + '</b>' +
      pathHTML(v, true) + '<div class="so-low">' + low + '</div>' + K().tvClock(clock) + '</main>';
  }

  /* ---------- moments: the hop, piggyback, the slug, the heat, the lettuce ---------- */
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  function center(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  // slide snail element el from stone `from` at height hOld to where it now stands, one hop a stone (WAAPI on transform)
  function hop(root, el, stones, hOld, delay, per) {
    if (!el || calm() || !el.animate || !root) return;
    const path = root.querySelector('.so-path'), probe = path && path.querySelector('.so-probe'); if (!path) return;
    const hNew = +el.style.getPropertyValue('--h') || 0, st0 = parseFloat(getComputedStyle(el).getPropertyValue('--stpx')) || 0, step = st0 || (probe ? probe.getBoundingClientRect().height : 10);
    const end = stones[stones.length - 1], cEnd = center(path.querySelector('[data-st="' + Math.min(16, end) + '"]'));
    const off = k => { const c = center(path.querySelector('[data-st="' + Math.min(16, Math.max(1, k)) + '"]')); return { x: c.x - cEnd.x, y: c.y - cEnd.y + (hNew - hOld) * step }; };
    const frames = [], n = stones.length - 1;
    stones.forEach((k, i) => {
      const o = off(k);
      if (i === n) { frames.push({ transform: 'translate(0px,0px)', offset: 1 }); return; }
      frames.push({ transform: 'translate(' + o.x.toFixed(1) + 'px,' + o.y.toFixed(1) + 'px)', offset: i / n });
      const o2 = off(stones[i + 1]);
      frames.push({ transform: 'translate(' + ((o.x + o2.x) / 2).toFixed(1) + 'px,' + ((o.y + o2.y) / 2 - step * 1.4 - 6).toFixed(1) + 'px)', offset: (i + 0.5) / n });
    });
    el.animate(frames, { duration: per * n, delay, easing: 'linear', fill: 'backwards' });
  }
  function sticker(root, el, text, cls, delay) {
    at(delay || 0, () => {
      const host = typeof el === 'string' ? document.querySelector(root + ' ' + el) : el; if (!host) return;
      const r = host.getBoundingClientRect(); if (!r.width) return;
      const s = document.createElement('div'); s.className = 'so-sticker' + (cls ? ' ' + cls : ''); s.textContent = text;
      s.style.left = '-999px'; document.body.appendChild(s);
      const box = (host.closest('.pk-ph, .so-tv') || document.body).getBoundingClientRect(), w = s.offsetWidth;
      s.style.top = Math.max(box.top + 8, r.top - s.offsetHeight - 2) + 'px';
      s.style.left = Math.max(box.left + 8 + w / 2, Math.min(box.right - 8 - w / 2, r.left + r.width / 2)) + 'px';
      setTimeout(() => s.remove(), 1700);
    });
  }
  // a piece flies across the screen: a ticket from its stack to the punter, a card to its pile, coins to a purse (§4)
  function fly(from, to, html, cls, delay, dur) {
    at(delay || 0, () => {
      const a = typeof from === 'string' ? document.querySelector(from) : from, b = typeof to === 'string' ? document.querySelector(to) : to;
      if (!a || !b || calm()) return;
      const p = center(a), q = center(b), e = document.createElement('div');
      e.className = 'so-fly ' + (cls || ''); e.innerHTML = html; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; document.body.appendChild(e);
      const dx = q.x - p.x, dy = q.y - p.y;
      const an = e.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + (dx / 2).toFixed(0) + 'px), calc(-50% + ' + (dy / 2 - 40).toFixed(0) + 'px)) scale(1.25)', opacity: 1, offset: 0.5 },
        { transform: 'translate(calc(-50% + ' + dx.toFixed(0) + 'px), calc(-50% + ' + dy.toFixed(0) + 'px)) scale(.7)', opacity: 0.2 }], { duration: dur || 650, easing: 'cubic-bezier(.3,.1,.4,1)' });
      an.onfinish = () => { e.remove(); b.animate && b.animate([{ transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 260 }); };
    });
  }
  function jolt(el, px) { if (!el || !el.animate || calm()) return; el.animate([0, 1, 2, 3, 4, 5].map(i => ({ transform: 'translate(' + ((i % 2 ? 1 : -1) * px * (1 - i / 6)).toFixed(1) + 'px,' + ((i % 3 - 1) * px * 0.3 * (1 - i / 6)).toFixed(1) + 'px)' })).concat([{ transform: 'none' }]), { duration: 380, easing: 'ease-out' }); }
  function run(e, root, tv, loud) {
    const A = K(), per = E().HOP_MS, q = s => document.querySelector(root + ' ' + s), R = () => document.querySelector(root);
    const go = () => {
      if (e.c === 'x') {
        // the slug: one slide down the path (wrapping: it leaves at stone 1 and comes back at 15)
        const el = q('.so-slug'); const stones = []; let k = e.from; for (let i = 0; i < e.n; i++) { k--; if (k < 1) k = 15; stones.push(k); }
        const wrap = stones.indexOf(15) > 0;
        if (el && !wrap) hop(R(), el, [e.from].concat(stones), 0, 120, per);
        if (loud) A.sfx('fizz', 0.4);
        if (e.slimed) {
          const t0 = 180 + per * Math.min(e.n, 5);
          e.slimed.ride.forEach((c, i) => { const s2 = q('.so-sn[data-c="' + c + '"]'); if (s2) hop(R(), s2, [e.slimed.from, e.slimed.to], i, t0, 520); });
          at(t0, () => { if (loud) A.sfx('splat', 0.7); jolt(q('.so-path'), tv ? 8 : 5); });
          sticker(root, '.so-sn[data-c="' + e.slimed.ride[e.slimed.ride.length - 1] + '"]', t('pop.slimed'), 'slime', t0 + 540);
        }
        return;
      }
      const stones = []; for (let k = e.from; k <= e.to; k++) stones.push(k);
      (e.ride || [e.c]).forEach((c, i) => hop(R(), q('.so-sn[data-c="' + c + '"]'), stones, (e.below || 0) + i, 120, per));
      for (let i = 1; i <= e.n; i++) at(120 + per * i - 60, () => { if (loud) A.sfx('tick', 0.25); });
      const land = 120 + per * e.n, top = '.so-sn[data-c="' + (e.ride || [e.c])[(e.ride || [e.c]).length - 1] + '"]';
      if (e.done) {
        at(land, () => { if (loud) { A.sfx('poppers', 0.7); A.sfx('win', 0.5); } if (C() && (tv || loud)) C().confetti(tv ? 80 : 40); });
        sticker(root, top, t('pop.lettuce'), 'gold', land + 40);
      } else if (e.leap) {
        at(land, () => { if (loud) { A.sfx('boing', 0.7); A.sfx('shout', 0.35); } jolt(q('.so-path'), tv ? 10 : 7); });
        sticker(root, top, t('pop.leap'), 'gold big', land + 40);
      } else if (e.under) {
        at(land, () => { if (loud) A.sfx('boing', 0.55); });
        const n = (e.under || 0) + (e.ride || []).length;
        sticker(root, top, n >= 3 ? t('pop.stack', { n }) : t('pop.piggy'), n >= 3 ? 'big' : '', land + 40);
      } else at(land, () => { if (loud) A.sfx('knock', 0.35); });
    };
    // the phone draws after its events: start once the new stones are on screen (before the next paint)
    if (tv) go(); else requestAnimationFrame(go);
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), quiet = !tv && v.tvs, loud = tv || !quiet, root = tv ? '.so-tv' : '.pk-ph.so';
    const buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const punter = n => root + ' .so-p[data-pname="' + cssq(n) + '"]';
    evs.forEach(e => {
      if (e.type === 'turn') {
        if (!tv && e.who === v.me) { A.sfx('yourturn', 0.6); buzz([50, 30, 50]); }
      } else if (e.type === 'roll') { if (loud || e.by === v.me) A.sfx('rattle', 0.6); }
      else if (e.type === 'run') run(e, root, tv, loud || e.by === v.me);
      else if (e.type === 'ticket') {
        if (loud || e.by === v.me) A.sfx('snap', 0.5);
        fly(root + ' .so-tk.big[data-tk="' + e.c + '"]', punter(e.by) + ' .so-ptk', '<i class="so-tk sm c-' + e.c + '"><b>' + e.v + '</b></i>', tv ? 'tv' : '', 40, 620);
        sticker(root, punter(e.by).slice(root.length + 1), t('pop.ticket', { snail: nm(e.c), v: e.v }), 'c-' + e.c, 680);
      } else if (e.type === 'final') {
        if (loud || e.by === v.me) A.sfx('flip', 0.5);
        fly(punter(e.by), root + ' .so-pile.' + e.to + ' .so-pbk', '<i class="so-rcb fl"></i>', tv ? 'tv' : '', 40, 620);
        sticker(root, '.so-pile.' + e.to, t('pop.final'), '', 680);
      } else if (e.type === 'leg') {
        if (loud) A.sfx('gong', 0.5);
        const mine = (e.lines || []).find(l => l.name === v.me);
        (e.lines || []).slice().sort((a, b) => a.total - b.total).forEach((l, i) => at(800 + i * 260, () => {
          if (loud || l.name === v.me) A.sfx(l.total > 0 ? 'coin' : 'miss', l.total > 0 ? 0.45 : 0.25);
          if (l.total > 0) for (let k = 0; k < Math.min(4, Math.ceil(l.total / 2)); k++) fly(root + ' .so-lines li[data-ln="' + cssq(l.name) + '"] .so-lp', punter(l.name) + ' .so-pc', ART().coin(), tv ? 'tv coin' : 'coin', 120 + k * 90, 600);
        }));
        if (mine && mine.total >= 6) at(1400, () => buzz([60, 40, 60]));
      } else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        at(900, () => { if (loud) A.sfx('chipsWin', 0.6); });
        at(3800, () => { if (loud || won) A.sfx(won ? 'win' : 'chip', 0.6); if ((won || tv) && C()) C().confetti(tv ? 80 : 50); if (won) buzz([100, 50, 100, 50, 300]); });
      }
    });
  }

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    so.ctx = ctx;
    const v = ctx.view;
    if (a === 'sh-guide') { so.guide = !so.guide; ctx.render(); return; }
    if (a === 'sh-endgame') { if (!so.endAsk) { so.endAsk = 1; ctx.render(); setTimeout(() => { so.endAsk = 0; ctx.render(); }, 4000); } else { so.guide = false; ctx.send({ type: 'endgame' }); } return; }
    if (!v || v.phase !== 'play' || v.turn !== v.me) return;
    if (a === 'sh-pick') {
      if (v.stage !== 'pick' || so.sentPick != null) return;
      so.sentPick = +el.dataset.i; K().sfx('knock', 0.5); if (ctx.buzz) ctx.buzz(20); ctx.send({ type: 'pick', i: so.sentPick }); return;
    }
    if (v.stage !== 'turn') return;
    if (a === 'sh-sel') {
      const kind = el.dataset.kind, c = el.dataset.c;
      so.sel = so.sel && so.sel.kind === kind && so.sel.c === c ? null : { kind, c };
      K().sfx('blip', 0.35); ctx.render(); return;
    }
    if (a === 'sh-roll') { so.sel = null; K().sfx('rattle', 0.5); ctx.send({ type: 'roll' }); return; }
    if (a === 'sh-take') { if (!so.sel || so.sel.kind !== 'ticket') return; const c = so.sel.c; so.sel = null; ctx.send({ type: 'ticket', c }); return; }
    if (a === 'sh-final') { if (!so.sel || so.sel.kind !== 'card') return; const c = so.sel.c; so.sel = null; ctx.send({ type: 'final', c, to: el.dataset.to }); }
  }

  window.ShellOutUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules,
    onEvents: (evs, v, ctx, first) => { so.ctx = ctx || so.ctx; events(evs, v, ctx, first, false); },
    tvEvents: (evs, v, first, rerender) => {
      if (rerender) so.tvRender = rerender;
      const L0 = so.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); so.seen = evs.length ? evs[evs.length - 1].seq : L0;
      if (v.stage === 'run' && !landed(v) && so.tvRender) { clearTimeout(so.tvLand); so.tvLand = setTimeout(() => so.tvRender(), landAt(v) - since(v) + 30); }
    },
    // the recording: my phone plays through the real buttons
    recGap: 1500,
    recGapFor: (S, m) => (m.type === 'pick' ? 1400 : m.type === 'roll' ? 1200 : 1800),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.so ' + s), tap = s => { const e = q(s); if (e) e.click(); return !!e; };
      if (m.type === 'roll') return tap('[data-act=sh-roll]');
      if (m.type === 'pick') return tap('[data-act=sh-pick][data-i="' + m.i + '"]');
      if (m.type === 'ticket') { if (!tap('[data-act=sh-sel][data-kind=ticket][data-c=' + m.c + ']')) return false; setTimeout(() => tap('[data-act=sh-take]'), 600); return true; }
      if (m.type === 'final') { if (!tap('[data-act=sh-sel][data-kind=card][data-c=' + m.c + ']')) return false; setTimeout(() => tap('[data-act=sh-final][data-to=' + m.to + ']'), 700); return true; }
      return false;
    }
  };
})();
