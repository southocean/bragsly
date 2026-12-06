/* Picnic Pass: the phone and the big screen (docs/games/picnic.md "Screens"). A sunny harbour market, drawn as a 1950s–60s
   food poster: harbour blue, cream paper, four flat inks (games/picnic/art.js draws every food and the gull).
   Phone (D11, one screen at 390 × 650 with 8 players):
     status   the round dots, what to do now, Rules
     table    every basket as one row of the same seven columns (strawberries, baguettes, cheese, olives, fish (how many: what a lemon
              pays for), lemons, chocolate), the score and the pick slot (a face-down card once they've picked, face up at the reveal);
              my row last, in lemon yellow. Olive and chocolate leaders wear a crown.
     pass     who gets my hand ("Your hand goes to Erik"); while I hold a gull, what Erik picks from (the hand I passed)
     hand     my cards in two rows: art, name, scoring line, the +N hint (what it adds now). Tap to lift, Pick (or tap it
              again) to confirm; change it until the last pick is in.
     row      [💬] [Pick] with the D12 ring, or the wait slot with the chip. Tally / chocolate: [Next].
   Big screen: blankets on a checked cloth (the baskets as growing family stacks), the direction ring and the crate in the
   middle, face-down tiles that flip at the reveal, the gull's flight, the tally popping on each blanket, the log at the side.
   The shell routes data-act="pc-…" clicks here. */
(function () {
  'use strict';
  const t = I18N.scope('picnic');
  const K = () => window.Arena;
  const CT = () => window.CardTable;
  const ART = () => window.PicnicArt;
  /* The open UI questions (docs/games/picnic.md "Open"), settled the player-friendly way; each is one switch here.
     hints:  the +N badge on every card in hand (what it adds to my basket now)
     passed: 'gull' = the hand my target picks from shows only while I hold a gull; 'always' = every pick from the second
     (the gull's target is automatic: the player you pass to; the engine has no other mode) */
  const OPT = { hints: true, passed: 'gull' };
  const COLS = ['straw', 'bag', 'cheese', 'olive', 'fish', 'lemon', 'choc'];
  const COLICO = { straw: 'straw', bag: 'bag', cheese: 'cheese', olive: 'olive2', fish: 'mackerel', lemon: 'lemon', choc: 'choc' };
  const TFAMS = ['straw', 'bag', 'cheese', 'olive', 'fish'];
  const pc = { guide: false, mark: null, seen: 0, flyKey: '' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const since = v => Date.now() - ((v.receivedAt || Date.now()) - (v.stageAgo || 0));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const meOf = v => (v.players || []).find(p => p.name === v.me);
  const byName = (v, n) => (v.players || []).find(p => p.name === n);
  const famOf = (v, k) => (v.kinds && v.kinds[k] ? v.kinds[k].fam : k);
  const ico = (k, cls) => '<svg class="pc-ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 80" aria-hidden="true"><use href="#pc-k-' + k + '"></use></svg>';
  const sprite = () => ART() ? ART().sprite() : '';
  const dirWord = v => t(v.dir > 0 ? 'dir.left' : 'dir.right');
  const turnKey = v => v.game + ':' + v.round + ':' + v.turn;
  const av = (n, cls) => K().av(n, cls);
  const names2 = l => l.length === 2 ? t('end.and', { a: l[0], b: l[1] }) : l.join(', ');

  /* ---------- a card face: the art fills the top, the name and its scoring line in the family's band ---------- */
  function card(v, c, o) {
    o = o || {};
    const k = c.k, fam = famOf(v, k), tag = o.act ? 'button' : 'div';
    const how = fam === 'olive' ? t('how.olive') : k === 'gull' ? (o.target ? t('how.gull', { name: o.target }) : t('how.gullAny')) : t('how.' + k);
    return '<' + tag + ' class="pc-card f-' + fam + ' k-' + k + (o.up ? ' up' : '') + (o.picked ? ' picked' : '') + (o.dim ? ' dim' : '') + (o.cls ? ' ' + o.cls : '') + '"' +
      (o.act ? ' data-act="pc-card" data-id="' + c.id + '"' : '') + (c.id != null ? ' data-id="' + c.id + '" data-key="c' + c.id + '"' : '') + '>' +
      '<span class="pc-art">' + ico(k) + '</span>' +
      '<span class="pc-band"><b>' + t('card.' + k) + '</b><small>' + how + '</small></span>' +
      (o.hint ? hintHTML(o.hint) : '') +
      (o.picked ? '<i class="pc-ok">✓</i>' : '') + '</' + tag + '>';
  }
  // the badge in a card's corner (engine hint()): +N points now; a set it starts or grows ("1/2" of a pair, "2/3" of a
  // cheese triple); a lemon with no fish yet (a fish and 0: the fish I have); the olive count / chocolate count it would bring me to
  function hintHTML(h) {
    if (h.add != null) return '<i class="pc-hint' + (h.add ? '' : ' zero') + '">+' + h.add + '</i>';
    if (h.need) return '<i class="pc-hint set" title="' + esc(t('hint.set', { have: h.have, need: h.need, pays: h.pays })) + '">' + h.have + '/' + h.need + '</i>';
    if (h.per) return '<i class="pc-hint cnt per" title="' + esc(t('hint.per')) + '">+1/' + ico('mackerel') + '</i>';
    if (h.olives != null) return '<i class="pc-hint cnt' + (h.lead ? ' lead' : '') + '">' + ico('olive1') + h.olives + (h.lead ? '<s>♛</s>' : '') + '</i>';
    if (h.choc != null) return '<i class="pc-hint cnt">' + ico('choc') + h.choc + '</i>';
    return '';
  }
  const back = cls => '<i class="pc-back' + (cls ? ' ' + cls : '') + '"></i>';

  /* ---------- what each basket holds ---------- */
  function counts(v, p, tv) {
    const c = { straw: 0, bag: 0, cheese: 0, olive: 0, fish: 0, lemon: 0, choc: p.choc || 0 }, K2 = v.kinds || {}, held = inFlight(v, tv);
    (p.basket || []).forEach(x => {
      if (held[x.id]) return;                                    // a stolen card still in the gull's beak: it lands with the gull
      const kd = K2[x.k] || {}, f = kd.fam;
      if (f === 'olive') c.olive += kd.olives || 0;
      else if (f === 'fish') c.fish++;                            // how many fish (what a lemon pays for); the tally shows their points
      else if (f in c) c[f]++;
    });
    return c;
  }
  // the crowns: the most olives this round, the most chocolate so far (nobody when everyone is level or at zero)
  function leaders(v, tv) {
    const ps = v.players.filter(p => !p.gone), cs = ps.map(p => counts(v, p, tv)), out = { olive: [], choc: [] };
    ['olive', 'choc'].forEach(f => {
      const vals = cs.map(c => c[f]), hi = Math.max(0, ...vals), lo = Math.min(...vals);
      if (hi > 0 && hi !== lo) out[f] = ps.filter((p, i) => cs[i][f] === hi).map(p => p.name);
    });
    return out;
  }
  /* The gull's beats, from the stage's age so any re-render draws the same moment (gullRun flies the same clock):
     steal i sets off at 350 + 260·i ms, grabs at 47% of its run, lands home at 92%. Until the grab the victim still shows
     their own card; until the landing the thief shows the gull and the card is not in their basket yet. */
  const GULL_RUN = tv => (tv ? 2000 : 1600);
  const gullAt = (i, tv) => ({ hit: 350 + i * 260 + GULL_RUN(tv) * 0.47, land: 350 + i * 260 + GULL_RUN(tv) * 0.92 });
  const SQUAWK_AT = i => 400 + i * 200;
  function inFlight(v, tv) {
    const r = v.stage === 'reveal' && v.reveal, out = {};
    if (!r) return out;
    const el = since(v);
    r.steals.forEach((x, i) => { if (el < gullAt(i, tv).land) out[x.id] = 1; });
    return out;
  }
  // what landed in each basket at this reveal (own pick, a steal, a squawk), as far as the gulls have got
  function revealOf(v, tv) {
    const r = v.reveal, out = {};
    if (!r) return out;
    const el = since(v);
    r.picks.forEach(x => { out[x.who] = { k: x.k, auto: x.auto }; });
    r.steals.forEach((x, i) => { const g = gullAt(i, tv); if (el >= g.land) out[x.by].stole = x.k; if (el >= g.hit) out[x.from].robbed = x.by; });
    r.squawks.forEach((x, i) => { if (el >= SQUAWK_AT(i)) out[x.by].squawk = true; });
    return out;
  }
  // rows from the player after me round the table, me last (seat order never changes, so nothing jumps between rounds)
  function seatRing(v) {
    const ps = v.players.slice(), i = ps.findIndex(p => p.name === v.me);
    return i < 0 ? ps : ps.slice(i + 1).concat(ps.slice(0, i + 1));
  }

  /* ---------- phone: status ---------- */
  function status(v) {
    const st = v.stage, dots = '<span class="pc-dots">' + [1, 2, 3].map(r => '<i class="' + (r < v.round ? 'past' : r === v.round ? 'on' : '') + '"></i>').join('') + '</span>';
    let txt = '';
    if (st === 'intro') txt = '';                                     // the round card says round and direction; the dots say 1 of 3
    else if (st === 'pick') txt = v.hand.length === 1 ? t('st.last') : v.beat ? t('st.allIn') : t('st.pick');   // the last card drops in by itself (the beat follows at once)
    else if (st === 'reveal') txt = t('st.reveal');
    else if (st === 'tally') txt = t('st.tally', { r: v.round });
    else if (st === 'final') txt = t('st.final');
    return '<div class="pc-status">' + dots + '<b class="pc-stxt">' + txt + '</b><button class="pk-guide-btn pc-rules-btn" data-act="pc-guide">' + t('rules.btn') + '</button></div>';
  }

  /* ---------- the table: one row per basket ---------- */
  function table(v, tv) {
    const lead = leaders(v, tv), rv = revealOf(v, tv), st = v.stage, ring = seatRing(v), n = ring.length;
    // the PTS column is blank on the score screens (the tally panel shows the round), so its header goes too
    const head = '<div class="pc-tr pc-th"><span class="pc-tn"></span>' + COLS.map(f => '<span class="pc-tc" title="' + t('fam.' + f) + '">' + ico(COLICO[f]) + '</span>').join('') +
      '<span class="pc-ts">' + (st === 'tally' || st === 'final' ? '' : t('col.pts')) + '</span><span class="pc-tp"></span></div>';
    const rows = ring.map(p => {
      const c = counts(v, p, tv), me = p.name === v.me, r = rv[p.name];
      const cells = COLS.map(f => {
        const x = c[f], crown = (f === 'olive' || f === 'choc') && lead[f].indexOf(p.name) >= 0;
        return '<span class="pc-tc' + (x ? '' : ' nil') + (crown ? ' crown' : '') + '" data-key="' + p.name + f + x + '">' + (x ? '<em>' + x + '</em>' : '<em>·</em>') + '</span>';
      }).join('');
      let slot = '';
      if (st === 'pick') slot = p.done || v.beat ? back() : '<i class="pc-empty"></i>';
      else if (st === 'reveal' && r) slot = '<i class="pc-face' + (r.robbed ? ' robbed' : '') + '" data-key="rv' + v.turn + p.name + (r.stole ? 's' : r.robbed ? 'r' : '') + '">' + ico(r.stole || r.k) + (r.stole || r.robbed || r.squawk ? '<i class="pc-gmark">' + ico('gull') + '</i>' : '') + '</i>';
      else if ((st === 'tally' || st === 'final') && p.done) slot = '<i class="pc-ready">✓</i>';
      return '<div class="pc-tr' + (me ? ' me' : '') + (p.gone ? ' gone' : '') + (p.name === v.down && !tv ? ' target' : '') + '" data-pc-seat="' + esc(p.name) + '">' +
        '<span class="pc-tn">' + av(p.name, 'sm') + '<b>' + esc(p.name) + '</b></span>' + cells +
        '<span class="pc-ts"><b>' + (st === 'tally' || st === 'final' ? '' : p.score) + '</b></span><span class="pc-tp">' + slot + '</span></div>';
    }).join('');
    return '<div class="pc-table n' + n + '" style="--n:' + n + '">' + head + rows + '</div>';
  }

  /* ---------- the pass line: who gets my hand; while I hold a gull, what they pick from ---------- */
  function passLine(v) {
    const st = v.stage;
    if (!v.down || v.down === v.me) return '<div class="pc-pass"></div>';
    const gull = st === 'pick' && !v.beat && v.hand.some(c => c.k === 'gull') && v.hand.length > 1;
    const showPassed = v.passed && v.passed.length && st === 'pick' && !v.beat && (OPT.passed === 'always' || gull);
    if (showPassed) {
      // duplicates grouped (a lobster, strawberries ×3, …): at most ten kinds, so the strip always fits the line
      const cnt = {}; v.passed.forEach(k => { cnt[k] = (cnt[k] || 0) + 1; });
      const ks = Object.keys(cnt).sort((a, b) => v.order.indexOf(a) - v.order.indexOf(b));
      return '<div class="pc-pass gull">' + (gull ? ico('gull', 'pc-pgull') : '') + '<span>' + t('picksFrom', { name: v.down }) + '</span><span class="pc-pks">' + ks.map(k => '<i class="pc-pk f-' + famOf(v, k) + '">' + ico(k) + (cnt[k] > 1 ? '<b>×' + cnt[k] + '</b>' : '') + '</i>').join('') + '</span></div>';
    }
    if (gull) return '<div class="pc-pass gull">' + ico('gull', 'pc-pgull') + '<span>' + t('gullOn', { name: v.down }) + '</span></div>';
    return '<div class="pc-pass"><i class="pc-arrow">' + (v.dir > 0 ? '→' : '←') + '</i><span>' + t('passTo', { name: v.down }) + '</span></div>';
  }

  /* ---------- my hand ---------- */
  const markOf = v => (pc.mark && pc.mark.key === turnKey(v) ? pc.mark.id : v.mark);
  function handHTML(v) {
    const st = v.stage, can = st === 'pick' && !v.beat && v.inGame && v.hand.length > 1, mark = markOf(v);
    const n = v.hand.length, big = n > 8, cols = n === 9 ? 3 : 4, rows = big ? 3 : 2;   // 9 cards 3×3, 10–12 three rows of four (names never truncate)
    const hand = v.hand.slice().sort((a, b) => v.order.indexOf(a.k) - v.order.indexOf(b.k) || a.id - b.id);
    const key = 'hd' + turnKey(v) + (st === 'intro' ? 'i' : '');
    return '<div class="pc-hand c' + cols + (big ? ' big' : '') + (v.dir > 0 ? ' from-r' : ' from-l') + (can ? '' : ' idle') + '" style="--cols:' + cols + ';--rows:' + rows + '" data-key="' + key + '">' + hand.map(c =>
      card(v, c, { act: can, up: can && c.id === mark, picked: st === 'pick' && c.id === v.pick, dim: !can && st !== 'intro', hint: OPT.hints && st === 'pick' && c.hint != null ? c.hint : null, target: v.down !== v.me ? v.down : null })).join('') + '</div>';
  }

  /* ---------- tally: my basket's lines, then the ranking ticking up ---------- */
  function tallyHTML(v, tv) {
    const T = v.tally, el = since(v), me = v.me, fin = T.final;
    const rows = T.rows.slice(), row = n => rows.find(r => r.name === n) || {};
    const ps = v.players.slice().sort((a, b) => b.score - a.score || a.seat - b.seat);
    const POP = 380, base = 300;
    let mine = '';
    if (!tv && me && row(me).name) {
      const r = row(me);
      if (!fin) mine = '<div class="pc-tmine">' + TFAMS.map((f, i) => '<span class="pc-tf' + (r[f] ? '' : ' nil') + '" style="' + dl(base + i * POP - el) + '">' + ico(COLICO[f]) + '<b>' + (r[f] ? '+' + r[f] : '0') + '</b></span>').join('') +
        '<span class="pc-tf tot" style="' + dl(base + TFAMS.length * POP - el) + '"><small>' + t('tal.total') + '</small><b>+' + r.total + '</b></span></div>';
      else mine = '<div class="pc-tmine choc">' + chocLine(v, r, el) + '</div>';
    }
    const start = base + (fin ? 1 : TFAMS.length + 1) * POP;
    const pos = p => ps.findIndex(q => q.score === p.score) + 1;
    const list = '<ol class="pc-rank n' + ps.length + '">' + ps.map((p, i) => {
      const r = row(p.name), g = p.score - p.before, x = fin ? r : null;
      const extra = fin ? '<span class="pc-rch">' + ico('choc') + '<b>' + (x.chocs || 0) + '</b>' + (x.choc > 0 ? '<i class="pc-ribbon" style="' + dl(start - el) + '"></i>' : x.choc < 0 ? '<i class="pc-cloud" style="' + dl(start - el) + '"></i>' : '') + '</span>' : '';
      return '<li class="' + (p.name === me ? 'me' : '') + (p.gone ? ' gone' : '') + '" style="--i:' + i + '"><span class="pc-rpos">' + pos(p) + '</span>' + av(p.name, tv ? 'md' : 'sm') + '<b class="pc-rname">' + esc(p.name) + '</b>' + extra +
        '<i class="pc-rgain' + (g < 0 ? ' neg' : g ? '' : ' zero') + '" style="' + dl(start + i * 90 - el) + '">' + (g > 0 ? '+' + g : g < 0 ? '−' + Math.abs(g) : '0') + '</i>' +
        '<em class="pc-rtot"><span class="o" style="' + dl(start + 700 - el) + '">' + p.before + '</span><span class="n" style="' + dl(start + 700 - el) + '">' + p.score + '</span></em></li>';
    }).join('') + '</ol>';
    const k = 'tl' + v.game + '-' + T.round + (tv ? 't' : '');
    return '<div class="pc-tally' + (fin ? ' fin' : '') + '" data-key="' + k + '" data-keep="' + k + '">' + mine + list + '</div>';
  }
  function chocLine(v, r, el) {
    const lvl = v.tally.rows.every(x => x.chocs === v.tally.rows[0].chocs);
    // a shared prize says so where it lands ("Least chocolate, shared by 3")
    const shared = r.choc ? v.tally.rows.filter(x => x.choc === r.choc && x.chocs === r.chocs).length : 0;
    const lab = lvl ? t('tal.level') : r.choc ? t(r.choc > 0 ? 'tal.most' : 'tal.fewest') + (shared > 1 ? t('tal.shared', { n: shared }) : '') : '';
    return '<span class="pc-cbar">' + Array.from({ length: Math.min(12, r.chocs || 0) }, (_, i) => '<i style="' + dl(300 + i * 120 - el) + '">' + ico('choc') + '</i>').join('') + '</span>' +
      '<span class="pc-cpr' + (r.choc > 0 ? ' up' : r.choc < 0 ? ' dn' : '') + '" style="' + dl(500 + (r.chocs || 0) * 120 - el) + '"><b>' + (r.choc > 0 ? '+' + r.choc : r.choc < 0 ? '−' + Math.abs(r.choc) : '0') + '</b>' + (lab ? '<small>' + lab + '</small>' : '') + '</span>';
  }

  /* ---------- the round card (intro) ---------- */
  const banner = v => '<div class="pc-banner" data-key="bn' + v.game + '-' + v.round + '"><b>' + t('round', { r: v.round }) + '</b><span><i>' + (v.dir > 0 ? '→' : '←') + '</i>' + t('roundSub', { dir: dirWord(v) }) + '</span></div>';

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    if (v.phase === 'over') return '<section class="pk-ph pc over">' + sprite() + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn pc-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>';
    const st = v.stage;
    let body = '';
    if (st === 'tally' || st === 'final') body = '<div class="pc-top">' + table(v, false) + '</div>' + tallyHTML(v, false);
    else body = '<div class="pc-top">' + table(v, false) + (st === 'intro' ? banner(v) : '') + '</div>' + passLine(v) + handHTML(v);
    return '<section class="pk-ph pc st-' + st + (v.beat ? ' beat' : '') + '">' + sprite() + status(v) + '<div class="pc-body n' + v.players.length + '">' + body + '</div><div class="pk-act">' + actions(v) + '</div></section>';
  }
  function actions(v) {
    const A = K(), me = meOf(v);
    if (!me || me.gone) return '';
    const end = (v.receivedAt || Date.now()) + (v.ms || 0);
    const clk = zero => (v.ms != null && v.msTotal && !v.beat ? { end, total: v.msTotal, zero } : null);
    const row = h => '<div class="pk-turn"><div class="pk-btns cols1">' + h + '</div></div>';
    const wait = (txt, o) => row(A.clockIn('<div class="pk-wait-row pc-wait"><span>' + txt + '</span></div>', o));
    const btn = (act, label, o, cls) => row('<button class="btn' + (o ? ' timed' : '') + ' pc-go' + (cls ? ' ' + cls : '') + '" data-act="' + act + '">' + (o ? A.clock(Object.assign({ ring: true, pending: true }, o)) : '') + label + '</button>');
    const waitFor = () => {
      const left = v.players.filter(p => !p.gone && !p.done && p.name !== v.me).map(p => p.name);
      return left.length && left.length <= 2 ? t('st.wait', { who: names2(left), n: left.length }) : t('st.waitN', { n: left.length });
    };
    const st = v.stage;
    if (st === 'intro') return wait(t('st.dealing'));                // the status line already says the round
    if (st === 'pick') {
      if (v.beat) return wait(t('st.flipping'));                      // the status says "All picked!": the slot says what comes next
      if (v.hand.length <= 1) return wait(t('st.last'));
      const mark = markOf(v);
      if (v.pick != null || v.hand.length <= 1) clearTimeout(pc.pressT);
      if (v.pick == null || (mark != null && mark !== v.pick)) { if (v.pick == null && clk()) pressAtZero(end); return btn('pc-pick', v.pick == null ? t('btn.pick') : t('btn.picked'), clk(t('clock.pick')), mark == null ? 'dim' : ''); }
      return wait(waitFor(), clk(t('clock.pick')));
    }
    if (st === 'reveal') return wait(t('handsMove', { dir: dirWord(v) }));
    if (st === 'tally' || st === 'final') {
      const zero = st === 'final' ? t('clock.end') : v.round < 3 ? t('clock.round') : t('st.final');
      if (!me.done) return btn('pc-next', t('btn.next'), clk(zero));
      return wait(waitFor(), clk(zero));
    }
    return '';
  }

  // D12 "at 0": when my clock runs out unpicked, Pick plays its press just before the auto-pick's reveal replaces it
  function pressAtZero(end) {
    clearTimeout(pc.pressT);
    pc.pressT = setTimeout(() => {
      const b = document.querySelector('.pk-ph.pc [data-act="pc-pick"]');
      if (b) { b.classList.remove('pc-pressed'); void b.offsetWidth; b.classList.add('pc-pressed'); }
    }, Math.max(0, end - Date.now() - 220));
  }

  /* ---------- the end: the winner, the ranking with each round's bar, the highlights ---------- */
  function endHTML(v, tv) {
    const ps = v.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.score - a.score), W = v.winners || [];
    const hist = v.hist || [], el = since(v), k = 'pcend' + v.game + (tv ? 't' : '');
    const title = !W.length ? t('end.title') : W.length === 1 && W[0] === v.me ? t('end.you') : t('end.win', { names: names2(W), n: W.length });
    const sub = v.why === 'host' ? t('end.host') : v.why === 'empty' ? t('end.empty') : '';
    const parts = n => hist.map(h => { const r = h.rows.find(x => x.name === n) || {}; return h.final ? r.choc || 0 : r.total || 0; });
    const max = Math.max(1, ...ps.map(p => parts(p.name).reduce((a, x) => a + Math.max(0, x), 0)));
    const R0 = 500, RS = 160;
    const rows = '<ol class="pc-erank n' + ps.length + '">' + ps.map((p, i) => {
      const segs = parts(p.name).map((x, j) => x > 0 ? '<i class="sg s' + j + '" style="width:' + (x / max * 100).toFixed(2) + '%"></i>' : '').join('');
      const neg = parts(p.name).reduce((a, x) => a + Math.min(0, x), 0);
      return '<li class="' + (W.indexOf(p.name) >= 0 ? 'win' : '') + (p.name === v.me ? ' me' : '') + (p.gone ? ' gone' : '') + '" style="' + dl(R0 + (ps.length - 1 - i) * RS - el) + '">' +
        '<span class="pc-rpos">' + (p.place <= 3 && !p.gone ? ['🥇', '🥈', '🥉'][p.place - 1] : p.place || '') + '</span>' + av(p.name, tv ? 'md' : 'sm') + '<b class="pc-rname">' + esc(p.name) + '</b>' +
        (W.indexOf(p.name) >= 0 ? '<i class="pc-ribbon pc-ewin" style="' + dl(R0 + ps.length * RS - el) + '"></i>' : '') +
        '<span class="pc-ebar">' + segs + (neg ? '<em class="neg">−' + Math.abs(neg) + '</em>' : '') + '</span><em class="pc-escore">' + p.score + '</em></li>';
    }).join('') + '</ol>';
    const legend = '<div class="pc-elegend">' + hist.map((h, j) => '<span><i class="sg s' + j + '"></i>' + (h.final ? ico('choc') : t('end.r', { r: h.round })) + '</span>').join('') + '</div>';
    const st = v.stats || {}, nm = Object.keys(st);
    // a highlight shared by more than half the table tells no story: skip it
    const liveN = v.players.filter(p => !p.gone).length;
    const best = key => { let b = 0, who = []; nm.forEach(n => { const x = (st[n] || {})[key] || 0; if (x > b) { b = x; who = [n]; } else if (x === b && x > 0) who.push(n); }); return b && who.length * 2 <= liveN ? { who, n: b } : null; };
    const hl = [], s1 = best('steals'), s2 = best('robbed'), s3 = best('bestLemon'), s4 = best('bestRound');
    // a "best" names its player; a tie: "Jonas & Erik", three or more "Jonas and 2 others" (escaped here, raw in hl.*)
    const one = l => l.length > 2 ? t('end.others', { name: l[0], n: l.length - 1 }) : l.length === 2 ? t('end.two', { a: l[0], b: l[1] }) : esc(l[0]);
    if (s1) hl.push('<li>' + ico('gull') + '<span>' + t('hl.steals', { name: one(s1.who), n: s1.n }) + '</span></li>');
    if (s2) hl.push('<li>' + ico('mackerel') + '<span>' + t('hl.robbed', { name: one(s2.who), n: s2.n }) + '</span></li>');
    if (s3) hl.push('<li>' + ico('lemon') + '<span>' + t('hl.lemon', { name: one(s3.who), n: s3.n }) + '</span></li>');
    if (s4) hl.push('<li>' + ico('basket') + '<span>' + t('hl.round', { name: one(s4.who), n: s4.n }) + '</span></li>');
    const after = R0 + ps.length * RS + 200;
    return '<div class="pc-end' + (tv ? ' tv' : '') + '" data-key="' + k + '" data-keep="' + k + '">' +
      '<div class="pc-ehead">' + ico('basket', 'pc-ebasket') + '<div><h2>' + title + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div></div>' +
      '<div class="pc-ebox"><h4>' + t('end.chart') + '</h4>' + legend + rows + '</div>' +
      (hl.length ? '<div class="pc-ebox pc-ehl" style="' + dl(after - el) + '"><h4>' + t('hl.title') + '</h4><ul>' + hl.map((h, i) => h.replace('<li>', '<li style="' + dl(after + 250 + i * 260 - el) + '">')).join('') + '</ul></div>' : '') + '</div>';
  }

  /* ---------- rules ---------- */
  function rules() {
    const fake = { kinds: (window.Picnic || {}).KINDS || {} };
    return '<div class="pk-rules pc-rules">' + sprite() + '<p class="pc-rwho">' + t('rules.who') + '</p>' +
      '<p>' + t('rules.1') + '</p><p>' + t('rules.2') + '</p>' +
      '<h4>' + t('rules.cards') + '</h4>' +
      '<div class="pc-rgrid">' + ['straw', 'bag', 'cheese', 'olive2', 'mackerel', 'lemon', 'choc', 'gull'].map(k => card(fake, { k }, { cls: 'sm' })).join('') + '</div>' +
      '<p class="pc-rfish">' + ['sardine', 'mackerel', 'lobster'].map(k => ico(k) + '<b>' + t('how.' + k) + '</b>').join('') + '<span>·</span>' + ['olive1', 'olive2', 'olive3'].map((k, i) => ico(k) + '<b>' + t('olives', { n: i + 1 }) + '</b>').join('') + '</p>' +
      '<h4>' + t('rules.gull') + '</h4>' +
      '<div class="pc-rstrip"><span>' + ico('gull', 'sw') + '<small>' + t('rules.swoop') + '</small></span><span>' + ico('gull', 'gr') + ico('lobster', 'gc') + '<small>' + t('rules.grab') + '</small></span><span>' + ico('basket', 'bk') + ico('lobster', 'bc') + '<small>' + t('rules.fly') + '</small></span></div>' +
      '<p>' + t('rules.3') + '</p><p>' + t('rules.4') + '</p>' + (OPT.hints ? '<p class="pc-rhint"><i class="pc-hint">+5</i>' + t('rules.hint') + '</p>' : '') + '</div>';
  }
  function phoneModal() {
    if (!pc.guide) return '';
    return '<div class="modal-bg" data-act="pc-guide"><div class="modal pc-modal"><div class="pc-mscroll"><h3>' + t('name') + '</h3>' + rules() + '</div><button class="btn ghost pc-close" data-act="pc-guide">' + t('rules.close') + '</button></div></div>';
  }
  function lobbyOptsHTML(v, attr) {
    const o = Object.assign({ pickSec: 30 }, v.pcOpts || {}), n = (v.claims || []).length, H = (window.Picnic || {}).HAND || {};
    const line = n >= 2 && n <= 8 ? '<p class="pc-lobline">' + t('lob.line', { n, h: H[n] || '' }) + '</p>' : '<p class="pc-lobline">' + t('lob.needs') + '</p>';
    const row = CT() && CT().optsRow ? CT().optsRow : (vv, a, key, label, list, oo) => '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(oo[key]) === String(x[0]) ? '' : ' ghost') + '" ' + a + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    return '<div class="pk-opts">' + line + row(v, attr, 'pickSec', t('opt.pick'), [20, 30, 45].map(s => [s, t('opt.sec', { n: s })]).concat([[0, t('opt.off')]]), o) + '</div>';
  }

  /* ---------- big screen ---------- */
  function blanket(v, p, lead, rv, el) {
    const c = counts(v, p, true), st = v.stage, r = rv[p.name], T = v.tally, tr = T ? T.rows.find(x => x.name === p.name) : null;
    const stacks = COLS.map((f, i) => {
      const x = c[f]; if (!x) return '';
      const n = Math.min(4, f === 'olive' ? Math.ceil(x / 2) : x), crown = (f === 'olive' || f === 'choc') && lead[f].indexOf(p.name) >= 0;
      const pts = tr && !T.final && TFAMS.indexOf(f) >= 0 && tr[f] ? '<em class="pc-bpop" style="' + dl(300 + i * 380 - el) + '">+' + tr[f] + '</em>' : '';
      return '<span class="pc-stk f-' + f + (crown ? ' crown' : '') + '" data-key="' + p.name + 'k' + f + x + '">' + Array.from({ length: n }, (_, j) => '<i style="--j:' + j + '">' + ico(COLICO[f]) + '</i>').join('') + '<b>' + x + '</b>' + pts + '</span>';
    }).join('');
    let tile = '';
    if (st === 'pick') tile = p.done || v.beat ? back('big') : '<i class="pc-empty big"></i>';
    else if (st === 'reveal' && r) tile = '<i class="pc-flip" data-key="fl' + v.turn + p.name + '"><i class="b">' + back('big') + '</i><i class="f">' + card(v, { k: r.stole || r.k }, { cls: 'tile' + (r.robbed ? ' robbed' : '') }) + '</i></i>';
    else if ((st === 'tally' || st === 'final') && tr) tile = '<i class="pc-btot' + (tr.total < 0 ? ' neg' : '') + '" style="' + dl((T.final ? 900 : 300 + TFAMS.length * 380) - el) + '">' + (tr.total < 0 ? '−' + Math.abs(tr.total) : '+' + tr.total) + '</i>';
    const choc = T && T.final && tr ? (tr.choc > 0 ? '<i class="pc-ribbon big" style="' + dl(900 - el) + '"></i>' : tr.choc < 0 ? '<i class="pc-cloud big" style="' + dl(900 - el) + '"></i>' : '') : '';
    return '<div class="pc-blk' + (p.gone ? ' gone' : '') + (p.done && st === 'pick' ? ' done' : '') + '" data-pc-seat="' + esc(p.name) + '">' +
      '<header>' + av(p.name, 'md') + '<b>' + esc(p.name) + '</b><span class="pc-bscore">' + ico('basket') + '<em>' + p.score + '</em></span></header>' +
      '<div class="pc-stacks">' + stacks + '</div><div class="pc-tile">' + tile + choc + '</div></div>';
  }
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="pc-tv over">' + sprite() + endHTML(v, true) + '</main>';
    const A = K(), st = v.stage, ps = v.players, n = ps.length, top = Math.ceil(n / 2), lead = leaders(v, true), rv = revealOf(v, true), el = since(v);
    // seats go clockwise: the top row left to right, then the bottom row right to left (a pass "left" is clockwise)
    const topRow = ps.slice(0, top), botRow = ps.slice(top).reverse();
    const live = ps.filter(p => !p.gone), done = live.filter(p => p.done).length;
    let clock = null;
    if (v.ms != null && v.msTotal && !v.beat) {
      const end = (v.receivedAt || Date.now()) + v.ms;
      if (st === 'pick') clock = { end, total: v.msTotal, zero: t('clock.lock'), scope: 'all', done, of: live.length };
      else if (st === 'tally') clock = { end, total: v.msTotal, zero: v.round < 3 ? t('clock.round') : t('st.final'), scope: 'round' };
      else if (st === 'final') clock = { end, total: v.msTotal, zero: t('clock.end'), scope: 'round' };
    }
    const label = st === 'intro' ? t('roundSub', { dir: dirWord(v) }) : st === 'pick' ? (v.beat ? t('st.allIn') : t('tv.picking')) : st === 'reveal' ? t('st.reveal') : st === 'tally' ? t('tv.scores') : t('st.final');   // the kicker says the round
    const mid = '<div class="pc-mid">' +
      '<div class="pc-ring' + (v.dir > 0 ? ' cw' : ' ccw') + '" data-key="rg' + v.dir + '">' + ARROWS + ico('crate', 'pc-crate') + '</div>' +
      '<div class="pc-mtxt"><em>' + t('round', { r: v.round }) + '</em><b data-key="ml' + st + v.round + '">' + label + '</b>' +
      (st === 'pick' && !v.beat ? '<small>' + v.turn + ' / ' + v.turns + '</small>' : '') + '</div></div>';
    const logs = logShown(v, el).slice(-9).reverse().map((l, i) => '<li class="' + (i ? '' : 'new') + '">' + logText(l) + '</li>').join('');
    return '<main class="pc-tv st-' + st + ' n' + n + '">' + sprite() +
      '<div class="pc-cloth"><div class="pc-trow t">' + topRow.map(p => blanket(v, p, lead, rv, el)).join('') + '</div>' + mid +
      '<div class="pc-trow b">' + botRow.map(p => blanket(v, p, lead, rv, el)).join('') + '</div>' +
      (st === 'intro' ? '<div class="pc-banner tv" data-key="bnt' + v.game + '-' + v.round + '"><b>' + t('round', { r: v.round }) + '</b><span><i>' + (v.dir > 0 ? '↻' : '↺') + '</i>' + t('roundSub', { dir: dirWord(v) }) + '</span></div>' : '') + '</div>' +
      '<aside class="pc-tlog"><h3>' + t('tv.log') + '</h3><ul>' + logs + '</ul></aside>' + A.tvClock(clock) + '</main>';
  }
  // the direction ring: three bold arcs with arrowheads round the crate (mirrored for "right"), turning the way the hands go
  const ARROWS = '<svg class="pc-arrows" viewBox="0 0 100 100" aria-hidden="true"><g>' + [0, 120, 240].map(a =>
    '<g transform="rotate(' + a + ' 50 50)"><path d="M50 6 A44 44 0 0 1 84.5 22.7" fill="none" stroke="#2A2420" stroke-width="9" stroke-linecap="round"/>' +
    '<path d="M50 6 A44 44 0 0 1 84.5 22.7" fill="none" stroke="#D9452B" stroke-width="5.5" stroke-linecap="round"/>' +
    '<path d="M80 13 L94 28 L74 31 Z" fill="#D9452B" stroke="#2A2420" stroke-width="2.4" stroke-linejoin="round"/></g>').join('') + '</g></svg>';
  // the reveal's gull lines sit at the log's tail (steals, then squawks): each waits for its gull to land / squawk
  function logShown(v, el) {
    const L = (v.log || []).slice(), r = v.stage === 'reveal' && v.reveal;
    if (!r || !(r.steals.length + r.squawks.length)) return L;
    const m = r.steals.length, q = r.squawks.length, base = L.length - m - q, hide = {};
    r.steals.forEach((x, i) => { if (el < gullAt(i, true).land) hide[base + i] = 1; });
    r.squawks.forEach((x, i) => { if (el < SQUAWK_AT(i)) hide[base + m + i] = 1; });
    return L.filter((l, i) => !hide[i]);
  }
  // the log: the engine's { k, p } lines through t(); the gull's lines get the drawn gull, not the emoji songbird
  const LOGICO = { 'picnic.log.steal': 'gull', 'picnic.log.squawk': 'gull' };
  function logText(l) {
    if (!l) return '';
    if (typeof l === 'string') return esc(l);
    if (LOGICO[l.k]) return ico(LOGICO[l.k], 'pc-lico') + logText({ k: l.k.replace('picnic.log.', 'picnic.logx.'), p: l.p });
    const p = Object.assign({}, l.p || {});
    if (p.card) p.card = t('lc.' + p.card);
    if (Array.isArray(p.names)) { p.n = p.names.length; p.names = names2(p.names); }
    return t(l.k.replace(/^picnic\./, ''), p);
  }

  /* ---------- moments: sounds, the cards flying into baskets, the gull ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  const seatEl = (root, n) => document.querySelector(root + ' [data-pc-seat="' + (window.CSS && CSS.escape ? CSS.escape(n) : n) + '"]');
  function flyIcon(k, from, to, o) {
    o = o || {};
    if (!from || !to || !from.width || !to.width) return;
    const f = document.createElement('div'); f.className = 'pc-fly' + (o.cls ? ' ' + o.cls : '');
    f.innerHTML = o.html || ico(k); document.body.appendChild(f);
    const s = o.size || 44, x0 = from.left + from.width / 2 - s / 2, y0 = from.top + from.height / 2 - s / 2, x1 = to.left + to.width / 2 - s / 2, y1 = to.top + to.height / 2 - s / 2;
    f.style.width = s + 'px'; f.style.height = s * 0.8 + 'px';
    f.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(' + (o.s0 || 1.4) + ')', opacity: 1 },
      { transform: 'translate(' + (x0 + x1) / 2 + 'px,' + (Math.min(y0, y1) - (o.arc || 40)) + 'px) scale(1.1)', opacity: 1, offset: 0.5 },
      { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(' + (o.s1 || 0.6) + ')', opacity: o.fade ? 0 : 1 }], { duration: o.ms || 560, easing: 'cubic-bezier(.25,.9,.35,1)', delay: o.delay || 0, fill: 'both' }).onfinish = () => f.remove();
  }
  // the gull: from the thief to the victim, a grab, then home with the card in its beak
  function gullRun(root, x, tv, onHit) {
    const a = seatEl(root, x.by), b = seatEl(root, x.from);
    if (!a || !b) return;
    // the grab happens on the victim's card (pick slot / tile), the gull comes home to the thief's row
    const ra = a.getBoundingClientRect(), rb = (b.querySelector(tv ? '.pc-tile' : '.pc-tp') || b).getBoundingClientRect(), s = tv ? 120 : 64;
    const g = document.createElement('div'); g.className = 'pc-gullfly' + (tv ? ' tv' : '');
    g.innerHTML = ico('gull', 'g') + '<span class="c">' + ico(x.k) + '</span>'; document.body.appendChild(g);
    g.style.width = s + 'px'; g.style.height = s * 0.8 + 'px';
    const P = (r, dx) => [Math.max(4, Math.min(innerWidth - s - 4, r.left + r.width * (tv ? 0.5 : 0.62) - s / 2 + (dx || 0))), r.top + r.height / 2 - s * 0.4];
    const [x0, y0] = P(ra), x1 = Math.max(4, Math.min(innerWidth - s - 4, rb.left + rb.width / 2 - s / 2)), y1 = rb.top + rb.height / 2 - s * 0.4, flip = x1 > x0 ? -1 : 1;
    const tf = (x2, y2, sc, rot, fl) => 'translate(' + x2 + 'px,' + y2 + 'px) scale(' + (fl * sc) + ',' + sc + ') rotate(' + rot + 'deg)';
    const up = Math.min(y0, y1) - (tv ? 160 : 70);
    const anim = g.animate([
      { transform: tf(x0, y0, 0.4, 0, flip), opacity: 0 },
      { transform: tf((x0 + x1) / 2, up, 1.1, -14, flip), opacity: 1, offset: 0.25 },
      { transform: tf(x1, y1, 1.2, 10, flip), opacity: 1, offset: 0.45 },
      { transform: tf(x1, y1 - 8, 1.15, -6, -flip), opacity: 1, offset: 0.55 },
      { transform: tf((x0 + x1) / 2, up, 1.05, -10, -flip), opacity: 1, offset: 0.78 },
      { transform: tf(x0, y0, 0.7, 0, -flip), opacity: 0.9 }], { duration: GULL_RUN(tv), easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both' });
    at(GULL_RUN(tv) * 0.47, () => { g.classList.add('has'); if (onHit) onHit(b); });
    anim.onfinish = () => g.remove();
  }
  // a sticker on a player's pick slot (phone) or tile (TV), clamped inside the table / cloth so it never hangs off an edge
  function sticker(row, html, cls, tv) {
    if (!row) return;
    const el = row.querySelector(tv ? '.pc-tile' : '.pc-tp') || row, r = el.getBoundingClientRect(); if (!r.width) return;
    const box = (row.closest(tv ? '.pc-cloth' : '.pc-table') || document.body).getBoundingClientRect();
    const s = document.createElement('div'); s.className = 'pc-sticker' + (cls ? ' ' + cls : ''); s.innerHTML = html;
    document.body.appendChild(s);
    const w = s.offsetWidth, h = s.offsetHeight, m = 8, x = Math.max(box.left + w / 2 + m, Math.min(box.right - w / 2 - m, r.left + r.width / 2));
    const lo = box.top + h * 1.3 + m, hi = box.bottom - h * 0.1 - m;                     // it rises as it fades: keep it below the column icons
    let y = Math.max(lo, Math.min(hi, r.top + r.height / 2));
    // never on top of a sticker still showing: slide below it (or above, at the frame's foot), 8 px apart
    const now = Date.now(), life = cls && cls.indexOf('long') >= 0 ? 2600 : 1700;
    pc.stk = (pc.stk || []).filter(o => o.until > now);
    const span = yy => [yy - h * 0.9, yy + h * 0.1];                                     // where it shows while it holds (raised ~40%)
    for (let k = 0; k < 6; k++) {
      const [t0, t1] = span(y), o = pc.stk.find(o => Math.abs(o.x - x) < (o.w + w) / 2 + m && t0 < o.b + m && t1 > o.t - m);
      if (!o) break;
      const down = o.b + m + h * 0.9, up = o.t - m - h * 0.1;
      y = down <= hi ? down : Math.max(lo, up);
    }
    s.style.left = x + 'px'; s.style.top = y + 'px';
    const [t0, t1] = span(y); pc.stk.push({ x, w, t: t0, b: t1, until: now + life * 0.85 });
    setTimeout(() => s.remove(), life);
  }
  function jolt(el, n) { if (el && el.animate) el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-' + n + 'px)' }, { transform: 'translateX(' + n + 'px)' }, { transform: 'translateX(0)' }], { duration: 300, iterations: 2 }); }
  function redEdge() { const d = document.createElement('div'); d.className = 'ct-hit me'; document.body.appendChild(d); d.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => d.remove(); }

  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), quiet = !tv && v.tvs, loud = tv || !quiet, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const root = tv ? '.pc-tv' : '.pk-ph.pc';
    evs.forEach(e => {
      if (e.type === 'round') { if (loud) A.sfx('gong', 0.5); if (tv && e.round > 1) at(400, () => A.sfx('reverse', 0.4)); }
      else if (e.type === 'pick') { if (loud && e.turn > 1) A.sfx('deal', 0.45); pc.mark = null; }
      else if (e.type === 'picked') { if (tv) A.sfx('blip', 0.35); else if (e.who === v.me) A.sfx('snap', 0.5); }
      else if (e.type === 'reveal') {
        if (loud) A.sfx('flip', 0.55);
        // my card leaves the hand for my row (the old hand is still on screen now; the new screen is drawn next)
        if (!tv && v.me) {
          const old = document.querySelector('.pk-ph.pc .pc-card.picked') || document.querySelector('.pk-ph.pc .pc-card.up');
          const r0 = old && old.getBoundingClientRect(), k = old && (old.className.match(/\bk-(\w+)/) || [])[1];
          if (r0 && k && k !== 'gull') at(30, () => { const row = seatEl(root, v.me); if (row) flyIcon(k, r0, row.querySelector('.pc-tp').getBoundingClientRect(), { size: 60, s0: 1.2, s1: 0.4, fade: true }); });
        }
        const lc = k => esc(t('lc.' + k));
        // redraw at each grab and landing (the screen itself reads the moment from the stage's age)
        const redraw = tv ? pc.rerender : ctx && ctx.render, el0 = since(v);
        if (redraw) {
          (e.steals || []).forEach((x, i) => { const g = gullAt(i, tv); at(g.hit - el0 + 15, redraw); at(g.land - el0 + 15, redraw); });
          (e.squawks || []).forEach((x, i) => at(SQUAWK_AT(i) - el0 + 15, redraw));
        }
        (e.steals || []).forEach((x, i) => at(350 + i * 260 - el0, () => {
          const mine = x.from === v.me, thief = x.by === v.me, run = GULL_RUN(tv);
          if (loud || mine || thief) A.sfx('steal', mine ? 0.9 : 0.6);
          gullRun(root, x, tv, () => {
            const b = seatEl(root, x.from);
            sticker(b, ico(x.k) + '<span>' + (mine ? t('robbed', { card: lc(x.k) }) : t('snatched')) + '</span>', 'hit' + (mine ? ' long' : ''), tv);
            if (mine) { redEdge(); buzz([300, 100, 300]); jolt(b, 6); } else if (tv) jolt(b, 10); else jolt(b, 3);
            if (loud || mine) A.sfx('thump', 0.6);
          });
          // the thief's moment: the gull lands home with the card
          at(run * 0.92, () => {
            const a = seatEl(root, x.by);
            sticker(a, ico(x.k) + '<span>' + (thief ? t('stoleMe', { name: x.from, card: lc(x.k) }) : t('gotIt')) + '</span>', 'win' + (thief ? ' long' : ''), tv);
            if (thief) { A.sfx('chipsWin', 0.6); buzz([60, 40, 60]); if (CT() && CT().slam && a) CT().slam(a.querySelector('.pc-tn') || a); }   // the name cell: the slot's ring would hang off the edge
            else if (loud) A.sfx('chip', 0.4);
          });
        }));
        // two gulls on one card: only the gull that came home empty squawks (the target's own gull may still have scored)
        const sq = e.squawks || [];
        if (sq.length > 2) {                                           // a flock: one sticker (on my row if my gull is in it), one boing
          const mineSq = sq.find(x => x.by === v.me), who = (mineSq || sq[0]).by;
          at(SQUAWK_AT(0) - el0, () => { A.sfx('boing', 0.6); sticker(seatEl(root, who), '<span>' + t('squawkN', { n: sq.length }) + '</span>', 'sq long', tv); });
        } else sq.forEach((x, i) => at(SQUAWK_AT(i) - el0, () => {
          if (loud || x.by === v.me) A.sfx('boing', 0.6);
          sticker(seatEl(root, x.by), '<span>' + t('squawkShort') + '</span>', 'sq', tv);
        }));
        // my clock ran out: say so on my row
        const auto = !tv && v.me && v.reveal && v.reveal.picks.find(x => x.who === v.me && x.auto);
        if (auto) at(250, () => sticker(seatEl(root, v.me), '<span>' + t('auto') + '</span>', 'sq long', false));
      }
      else if (e.type === 'tally') { if (loud) { A.sfx('chips', 0.5); TFAMS.forEach((f, i) => at(300 + i * 380, () => A.sfx('chip', 0.4))); } }
      else if (e.type === 'ready') { if (tv) A.sfx('tick', 0.3); }
      else if (e.type === 'final') { if (loud) { A.sfx('chips', 0.5); at(900, () => A.sfx('chipsWin', 0.5)); } }
      else if (e.type === 'gameover') {
        const won = (e.winners || []).indexOf(v.me) >= 0;
        at(900, () => { if (loud || won) A.sfx('win', 0.8); if (CT() && (tv || won)) CT().confetti(tv ? 110 : 70); if (won) buzz([100, 50, 100, 50, 300]);
          if (CT() && CT().slam) CT().slam(root + ' .pc-ehead h2', 2); });
      }
    });
  }

  /* ---------- taps ---------- */
  function nope(el) { if (!el) return; el.classList.remove('pc-nope'); void el.offsetWidth; el.classList.add('pc-nope'); K().sfx('nope', 0.35); }
  function onAct(a, el, ctx) {
    const v = ctx.view;
    if (a === 'pc-guide') { pc.guide = !pc.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play' || !v.inGame) return;
    if (a === 'pc-card') {
      if (v.stage !== 'pick' || v.beat || v.hand.length <= 1) return;
      const id = +el.dataset.id, mark = markOf(v);
      if (mark === id && v.pick !== id) { K().sfx('snap', 0.5); ctx.send({ type: 'pick', id }); return; } // a second tap on the lifted card picks it
      if (mark === id) return;
      pc.mark = { key: turnKey(v), id }; K().sfx('tick', 0.35); ctx.send({ type: 'mark', id }); ctx.render(); return;
    }
    if (a === 'pc-pick') {
      const id = markOf(v);
      if (id == null) { nope(document.querySelector('.pc-hand')); return; }
      K().sfx('snap', 0.5); ctx.send({ type: 'pick', id }); return;
    }
    if (a === 'pc-next') { K().sfx('tick', 0.4); ctx.send({ type: 'ready' }); }
  }

  window.PicnicUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules, OPT,
    onEvents: (evs, v, ctx, first) => events(evs, v, ctx, first, false),
    tvEvents: (evs, v, first, rerender) => { if (rerender) pc.rerender = rerender; const L0 = pc.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); pc.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording: bots at a quick human pace; my phone lifts its card, then taps Pick
    recGap: 700,
    recGapFor: (S, m) => (m.type === 'pick' ? 380 : m.type === 'ready' ? 600 : 700),
    recTap(m) {
      const q = s => document.querySelector('.pk-ph.pc ' + s);
      if (m.type === 'pick') {
        const c = q('.pc-card[data-act=pc-card][data-id="' + m.id + '"]'); if (!c) return false;
        c.click(); setTimeout(() => { const b = q('[data-act=pc-pick]'); if (b) b.click(); }, 650); return true;
      }
      if (m.type === 'ready') { const b = q('[data-act=pc-next]'); if (b) { b.click(); return true; } return false; }
      return false;
    }
  };
})();
