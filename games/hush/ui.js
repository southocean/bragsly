/* Hush: the phone and the big screen (docs/games/hush.md "Screens"). A sepia sheet in the manner of Turner's Liber
   Studiorum and Cozens's blots: flat, hard-edged washes in sepia and grey-green on laid paper, brushed edges, no blur. A
   skein of greylag geese flies south over a flat northern marsh; the one red is a windmill's sails on the horizon. Drawn
   here in SVG and CSS: the geese, the marsh, the reeds, the mill, the route, the feather and the tailwind; the numbers
   are type, never pictures.
   Phone (D11, one screen at 390 × 650 with 8 players):
     status   what happens now ("Leg 4 · 9 cards in the air"), Rules; the route ribbon (one dot a stop, the next one red),
              feathers and tailwinds
     flock    the other players as geese in one row: name, cards left; wings rise when they lift; ✓ at the ritual; a wind
              mark when they raised for the Tailwind
     sky      the sage band the cards land on: the top card big and in ink, older ones stepping back; the beats (3·2·1, a
              Squawk with the fallen cards named, the Tailwind with the cards it blew away, the route when a leg is flown)
     me       my lowest card big (hold to lift, swipe up to lay), the rest of my hand small, in order
     row      [💬] [Tailwind] [wait slot: "No words. Feel the moment.", the drift chip after 30 s of silence]  ·  the ritual:
              [💬] [Ready ◔]
   Big screen: the flock along the top lifting live, the sky huge across the middle, the route along the bottom with the
   flock on it, counters and the play-by-play at the side, the clock plate only for the ritual and the drift net. It never
   shows a number that is still in someone's hand. The shell routes data-act="hu-…" clicks here; the card's hold and swipe
   are pointer events on the card itself (data-hu-card). */
(function () {
  'use strict';
  const t = I18N.scope('hush');
  const K = () => window.Arena;
  const CT = () => window.CardTable;
  const HU = () => window.Hush;
  /* The open UI questions (docs/games/hush.md "UI choices"), settled the player-friendly way; each is one switch here.
     lay:        'swipe' = hold to lift, swipe up to lay, let go to settle (a nervous release never costs a feather);
                 'release' = hold to lift, let go to lay (the Phase 1 sketch)
     swipePx:    how far up the card must travel to lay it; flick: a fast flick up (px/ms) lays it from half that (0 = off:
                 every lay passes the visible line first, Nam Int pass 1)
     optimistic: my card leaves my hand and lands on the sky at once (the server's unseen wobble hides in its flight)
     pile:       how many cards of this leg the sky shows (phone, TV)
     seatNames:  'clip' = every goose in one row with its name clipped (8 players fit 390 px); 'initials' = initials only */
  const OPT = { lay: 'swipe', swipePx: 46, flick: 0, optimistic: true, pile: { phone: 5, tv: 8 }, seatNames: 'clip' };
  const hu = { nudge: 0, guide: false, seen: 0, born: {}, hold: null, sent: null, lastV: -1, seenAt: 0, ctx: null, driftKey: '', tvKey: '', rerender: null };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const since = v => Date.now() - ((v.receivedAt || Date.now()) - (v.stageAgo || 0));
  const dl = ms => 'animation-delay:' + Math.round(ms) + 'ms';
  const place = k => (k ? t('place.' + k) : '');
  const placeIn = k => (k ? t('in.' + k) : '');   // inside a sentence: "the Windmills"
  const who = (v, n) => (n === v.me ? t('you') : n);
  const whoL = (v, n) => (n === v.me ? t('you.l') : n);   // mid-sentence: "while you still held 39"
  const live = v => (v.players || []).filter(p => !p.gone);
  const TOP = () => (HU() && HU().TOP) || 90;
  // the first time a key is seen (an entrance plays once; a re-render continues it, NAM-NGU E3)
  const born = k => { if (!hu.born[k]) hu.born[k] = Date.now(); return Date.now() - hu.born[k]; };

  /* ---------- the pieces: drawn in code ---------- */
  // the filters, once per screen: a slight wobble on every stroke (a pen on laid paper, no blur), and a flat wash: a
  // ragged hard edge (displacement only), a darker tide-line where the wet edge dried, and the paper showing through
  const DEFS = '<svg class="hu-defs" width="0" height="0" aria-hidden="true" focusable="false" data-keep="hudefs"><defs>' +
    '<filter id="hu-ink" x="-10%" y="-20%" width="120%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="n"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>' +
    '<filter id="hu-wash" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035 .09" numOctaves="3" seed="8" result="n"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
    '<feMorphology in="d" operator="erode" radius="1.6" result="e"/><feComposite in="d" in2="e" operator="out" result="rim"/>' +
    '<feColorMatrix in="rim" values=".7 0 0 0 0  0 .7 0 0 0  0 0 .7 0 0  0 0 0 .9 0" result="rim2"/>' +
    '<feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="2" result="g"/><feColorMatrix in="g" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.45 1.1" result="ga"/>' +
    '<feComposite in="d" in2="ga" operator="in" result="dg"/><feMerge><feMergeNode in="dg"/><feMergeNode in="rim2"/></feMerge></filter>' +
    '</defs></svg>';
  // a greylag goose in flight, side on, flying right: sepia-grey body, darker neck and head, a pale bill, the pale rump,
  // feet tucked. pose: '' (flying), 'lift' (wings up: about to lay), 'squawk' (bill open, wings flapping), 'out' (no cards)
  const GOOSE = '<path class="hu-far" d="M68 30 C62 22 54 15 44 9 L40 7.5 L44 12 L39 12.5 L46 16 C52 22 57 27 60 31 Z"/>' +
    '<path class="hu-tail" d="M37 33.6 C32 32.6 27.5 34 25 36.4 C29 37.6 33.5 37.4 37.5 36.2 Z"/>' +
    '<path class="hu-torso" d="M34 35 C40 27 62 25.5 80 29.5 C84 31 84.5 34 80.5 36 C64 41.5 46 41.2 34 35 Z"/>' +
    '<ellipse class="hu-rump" cx="38.5" cy="36.4" rx="3.2" ry="1.7"/><path class="hu-neck" d="M79 31.2 C85 29.6 90 28 96 26.8"/>' +
    '<ellipse class="hu-head" cx="99" cy="26.2" rx="5" ry="3.7"/>' +
    '<path class="hu-beak" d="M103 24.4 L112.5 26.4 L103.3 28.2 Z"/><path class="hu-beak2" d="M103 27.6 L111 31.6 L102.4 29.6 Z"/>' +
    '<g class="hu-wing"%WP%><path class="hu-wwash" d="M66 30 C58 24 46 18 28 13 L26 21 C36 25.5 46 30.5 52 35 Z"/>' +
    '<path class="hu-prim" d="M29 13.2 L14 9.5 L22 14 L12.5 14.8 L21.5 17.6 L13.5 19.8 L22.5 21.2 L27 21.4 C28.5 18.6 29.6 15.8 29 13.2 Z"/>' +
    '<path class="hu-trail" d="M28 21.2 C37 25.5 46 30 52 34.6"/></g>';
  // no two geese one copy: a resting wing phase (degrees), and for a seat a size and a small tilt, all from a seed
  // wp: the wing's angle on the up-stroke, or 'd' for the down-stroke (the wings folded under the shoulder line)
  const DOWN = 'matrix(1 0 0 -.8 0 54)';
  const goose = wp => { const w = wp === 'd' ? DOWN : wp ? 'rotate(' + wp + ' 62 30)' : '', f = wp === 'd' ? DOWN : wp ? 'rotate(' + Math.round(wp * 0.7) + ' 62 30)' : '';
    return GOOSE.replace('%WP%', w ? ' transform="' + w + '"' : '').replace('<path class="hu-far" ', f ? '<path class="hu-far" transform="' + f + '" ' : '<path class="hu-far" '); };
  const PH = [0, 'd', 8, -10, 'd', 14, 4], PHS = [0, -8, 8, -4, 12, 4, -12], TI = [0, -3, 2, -1, 3, -2, 1], SC = [1, .94, 1.05, .97, 1.02, .92, 1.07];   // PHS: a seat's goose never folds its wings under (they'd cover the name)
  const seedOf = s => { let h = 7; String(s || '').split('').forEach(ch => { h = (h * 31 + ch.charCodeAt(0)) % 9973; }); return h; };
  function bird(pose, seed) {
    const k = seed == null ? -1 : seedOf(seed), wp = k < 0 || pose ? 0 : PHS[k % 7];
    const st = k < 0 ? '' : ' style="transform:rotate(' + TI[(k >> 3) % 7] + 'deg) scale(' + SC[(k >> 5) % 7] + ')"';
    return '<svg class="hu-bird' + (pose ? ' ' + pose : '') + '"' + st + ' viewBox="0 0 120 64" aria-hidden="true"><g filter="url(#hu-ink)">' + goose(wp) + '</g></svg>';
  }
  // a skein in a V, flying right: the lead in front, the rest trailing back in two lines (n geese, inside a 120 x 64 box)
  function vee(n, cls) {
    let g = '';
    for (let i = n - 1; i >= 0; i--) {
      const k = (i + 1) >> 1, side = i % 2 ? -1 : 1, x = 94 - k * 24, y = 32 + (i ? side * k * 10 : 0);
      g += '<g transform="translate(' + (x + TI[i % 7]) + ' ' + (y + TI[(i + 3) % 7] * .6) + ') rotate(' + TI[(i + 5) % 7] * 1.4 + ') scale(' + (.32 * SC[(i + 2) % 7]).toFixed(3) + ') translate(-60 -32)">' + goose(PH[(i + 1) % 7]) + '</g>';
    }
    return '<svg class="hu-bird hu-vee' + (cls ? ' ' + cls : '') + '" viewBox="0 0 120 64" aria-hidden="true"><g filter="url(#hu-ink)">' + g + '</g></svg>';
  }
  const FEATHER = '<svg class="hu-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21 C7 14 12 7 20 3 C21 10 16 16 8.5 18.5 Z" fill="var(--hu-wash)" opacity=".75"/>' +
    '<path d="M4.5 21.5 C9 15 13.5 9.5 18.5 5" fill="none" stroke="var(--hu-ink)" stroke-width="1.7" stroke-linecap="round"/></svg>';
  const WIND = '<svg class="hu-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 8 C8 5.5 13 9.5 19 6.5 M2.5 13.5 C9 11 14 15 21.5 12 M5 18.5 C9.5 16.5 13 19 17 17.5" fill="none" stroke="var(--hu-ink)" stroke-width="1.9" stroke-linecap="round"/></svg>';
  // the ground under the sky: a flat northern marsh. The far shore a flat strip of sepia wash, the near marsh grey-green,
  // a clump of reeds at the left, and on the horizon a windmill: its sails are the one red in the picture
  const MARSH = '<div class="hu-marsh" aria-hidden="true"><svg class="hu-flat" viewBox="0 0 400 40" preserveAspectRatio="none">' +
    '<path d="M-10 12 L150 10.5 C220 10 260 11.5 300 10.8 L410 11.5 L410 20 L-10 21 Z" fill="var(--hu-wash)" opacity=".55" filter="url(#hu-wash)"/>' +
    '<path d="M-10 22 C60 20 120 21.5 200 20.5 C280 19.5 340 21.5 410 20.8 L410 40 L-10 40 Z" fill="var(--hu-sage2)" opacity=".5" filter="url(#hu-wash)"/></svg>' +
    '<svg class="hu-reeds" viewBox="0 0 60 60" preserveAspectRatio="xMinYMax meet"><g filter="url(#hu-ink)" fill="none" stroke="var(--hu-ink)" stroke-linecap="round" opacity=".8">' +
    '<path d="M8 60 C9 44 11 30 10 16" stroke-width="1.4"/><path d="M14 60 C14 46 16 36 19 26" stroke-width="1.2"/><path d="M20 60 C21 50 24 42 30 36" stroke-width="1"/>' +
    '<path d="M4 60 C3 50 1 42 -2 36" stroke-width="1"/><path d="M26 60 C28 54 34 50 40 48" stroke-width=".9"/></g>' +
    '<g filter="url(#hu-ink)" fill="var(--hu-ink)" opacity=".85"><rect x="8.4" y="16" width="3.2" height="10" rx="1.6"/><rect x="16.6" y="26" width="3" height="8.5" rx="1.5" transform="rotate(16 18 30)"/></g></svg>' +
    '<svg class="hu-mill" viewBox="0 0 40 50"><g filter="url(#hu-ink)"><path d="M15 50 L17.5 22 L22.5 22 L25 50 Z" fill="var(--hu-ink)"/><path d="M16.5 22 L20 16.5 L23.5 22 Z" fill="var(--hu-ink)"/>' +
    [45, 135, 225, 315].map(a => '<g transform="rotate(' + a + ' 20 19)"><path d="M20 19 V2" stroke="var(--hu-red)" stroke-width="1.8" stroke-linecap="round"/><path d="M20.5 14 h3.4 v-11 h-3.4 Z M20.5 10.3 h3.4 M20.5 6.6 h3.4" fill="none" stroke="var(--hu-red)" stroke-width="1"/></g>').join('') +
    '</g></svg></div>';
  const slip = (c, cls, attr) => '<i class="hu-c' + (cls ? ' ' + cls : '') + '"' + (attr || '') + '><b>' + c + '</b></i>';
  const counters = v => '<span class="hu-cts"><span class="hu-ct" aria-label="' + esc(t('ct.feathers', { n: v.lives || 0 })) + '">' + FEATHER + '<b>' + (v.lives || 0) + '</b></span>' +
    '<span class="hu-ct" aria-label="' + esc(t('ct.winds', { n: v.winds || 0 })) + '">' + WIND + '<b>' + (v.winds || 0) + '</b></span></span>';

  /* ---------- the route: a brushed line, one dot a stop (the north first, then a place a leg) ---------- */
  // at: where the flock is, in stops (a fraction at the end); next: the stop this leg flies to (red); hop: the flock hops
  // from the last stop to this one (a cleared leg)
  function route(v, o) {
    o = o || {};
    const n = v.legs || 7, W = o.W || (o.big ? 400 : 300), H = o.big ? 82 : 22, pad = o.big ? 16 : 6, mid = o.big ? 44 : 11, amp = o.big ? 7 : 3.5;
    const pts = Array.from({ length: n + 1 }, (_, i) => [pad + i * (W - 2 * pad) / n, mid + Math.sin(i * 1.25 + 0.6) * amp]);
    let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; d += ' Q' + ((a[0] + b[0]) / 2).toFixed(1) + ' ' + (a[1] + (b[1] - a[1]) * 0.2 - amp * 0.6).toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1); }
    const at = o.at != null ? o.at : Math.max(0, (v.leg || 1) - 1), next = o.next;
    const dots = pts.map((p, i) => {
      const cls = i === next ? 'next' : i <= at ? 'done' : 'todo';
      return '<circle class="hu-dot ' + cls + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (o.big ? (i === n ? 6.5 : 4.6) : (i === next ? 3.6 : 2.6)) + '"/>';
    }).join('');
    // the flock: a small V of geese above its stop (between stops at the end); it hops over from the last stop when a leg clears
    let flock = '';
    if (o.big) {
      const i0 = Math.floor(at), f = at - i0, p0 = pts[Math.min(i0, n)], p1 = pts[Math.min(i0 + 1, n)];
      const x = p0[0] + (p1[0] - p0[0]) * f, y = p0[1] + (p1[1] - p0[1]) * f;
      const from = o.hop && i0 > 0 ? pts[i0 - 1] : null;
      flock = '<g class="hu-flockmark' + (from ? ' hop' : '') + '" style="--fx:' + (from ? (from[0] - x).toFixed(1) : 0) + 'px;--fy:' + (from ? (from[1] - y).toFixed(1) : 0) + 'px' + (o.hopAt != null ? ';' + dl(o.hopAt) : '') + '">' +
        '<g class="hu-bird" transform="translate(' + (x - 40).toFixed(1) + ' ' + (y - 40).toFixed(1) + ') scale(.6)">' + vee(3).replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g></g>';
    }
    // the end's journey: on each leg flown, a red mark per Squawk or a ✓ for a silent leg, and the reward under its stop
    let marks = '';
    if (o.hist) (o.hist || []).forEach(h => {
      const a = pts[h.leg - 1], b = pts[h.leg]; if (!a || !b) return;
      const mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 13;
      if (h.squawks) for (let k = 0; k < Math.min(h.squawks, 4); k++) marks += '<path class="hu-msq" d="M' + (mx - 5 * (Math.min(h.squawks, 4) - 1) / 2 + 5 * k - 2).toFixed(1) + ' ' + (my - 4).toFixed(1) + ' l4 8"/>';
      else if (h.cleared) marks += '<path class="hu-mok" d="M' + (mx - 4).toFixed(1) + ' ' + my.toFixed(1) + ' l3 3.5 l6 -7"/>';
      if (h.reward) marks += '<g transform="translate(' + (b[0] - 6).toFixed(1) + ' ' + (b[1] + 5).toFixed(1) + ') scale(.5)">' + (h.reward === 'f' ? FEATHER : WIND).replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g>';
    });
    const names = o.big && o.names ? '<text class="hu-rname s" x="' + pad + '" y="' + (H - 2) + '">' + esc(place('home')) + '</text>' +
      '<text class="hu-rname e" x="' + (W - pad) + '" y="' + (H - 2) + '" text-anchor="end">' + esc(place(v.route[n - 1])) + '</text>' : '';
    return '<svg class="hu-route' + (o.big ? ' big' : '') + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
      '<path class="hu-rline" d="' + d + '" filter="url(#hu-ink)"/>' + dots + marks + flock + names + '</svg>';
  }

  /* ---------- status: what happens now, the route ribbon, the counters ---------- */
  function statusText(v, tv) {
    const st = v.stage, r = v.res || {};
    if (st === 'ready') return t('st.ready', { leg: v.leg, legs: v.legs, place: place(v.place) });
    if (st === 'count') return t('st.count');
    if (st === 'play') {
      const up = live(v).filter(p => p.left > 0).length, raised = (v.players || []).filter(p => p.raise).length;
      if (tv && raised) return t('tv.raise', { n: raised, of: up });
      return t('st.play', { leg: v.leg, n: v.holding || 0 });
    }
    if (st === 'break') return t('st.squawk');
    if (st === 'wind') return t('st.wind');
    if (st === 'clear') return r.perfect ? t('st.perfect', { place: placeIn(v.place) }) : t('st.clear', { place: placeIn(v.place) });
    return t('st.over');
  }
  function status(v) {
    const txt = statusText(v, false), len = txt.length;
    const next = v.stage === 'clear' ? -1 : v.leg;
    return '<div class="hu-status"><div class="hu-srow"><b class="hu-stxt' + (len > 34 ? ' xl' : len > 26 ? ' l' : '') + (v.stage === 'break' ? ' bad' : '') + '" data-fit>' + esc(txt) + '</b>' +
      '<button class="pk-guide-btn hu-rules-btn" data-act="hu-guide">' + t('rules.btn') + '</button></div>' +
      '<div class="hu-srow r2" aria-label="' + esc(t('ct.route', { leg: v.leg, legs: v.legs })) + '">' + route(v, { at: v.stage === 'clear' ? v.leg : v.leg - 1, next }) + counters(v) + '</div></div>';
  }

  /* ---------- the flock: the other players as geese ---------- */
  function seatHTML(v, p, tv) {
    const st = v.stage, out = (st === 'play' || st === 'break' || st === 'wind') && !p.left;
    const sq = st === 'break' && v.res && v.res.by === p.name;
    const pose = sq ? 'squawk' : p.lift ? 'lift' : out ? 'out' : '';
    const nm = OPT.seatNames === 'initials' && !tv ? p.name.slice(0, 2) : p.name;
    const badge = st === 'ready' && p.ready ? '<i class="hu-badge ok" aria-hidden="true">✓</i>' : p.raise ? '<i class="hu-badge wind" aria-hidden="true">' + WIND + '</i>' : '';
    const left = st === 'ready' || st === 'play' || st === 'break' || st === 'wind' || st === 'count' ? '<em class="hu-left" aria-label="' + esc(t('ct.cards', { n: p.left })) + '">' + p.left + '</em>' : '';
    return '<div class="hu-seat' + (p.lift ? ' lift' : '') + (p.gone ? ' gone' : '') + (out ? ' out' : '') + (sq ? ' sq' : '') + (p.name === v.me ? ' me' : '') + '" data-hu-seat="' + esc(p.name) + '">' +
      '<span class="hu-cr">' + bird(pose, p.name) + badge + left + '</span><b class="hu-nm">' + esc(nm) + '</b></div>';
  }
  function flock(v, tv) {
    const ps = tv ? v.players : (() => { const a = v.players.slice(), i = a.findIndex(p => p.name === v.me); return i < 0 ? a : a.slice(i + 1).concat(a.slice(0, i)); })();
    return '<div class="hu-flock n' + ps.length + (tv ? ' tv' : '') + '">' + ps.map(p => seatHTML(v, p, tv)).join('') + '</div>';
  }

  /* ---------- the sky: the sage band the cards land on ---------- */
  function pileHTML(v, tv) {
    const r = v.res || {}, max = tv ? OPT.pile.tv : OPT.pile.phone;
    let pile = (v.pile || []).slice();
    // my card flies at once (the server's answer, and any unseen wobble, hide in its flight)
    if (!tv && hu.sent && v.stage === 'play' && !pile.some(x => x.c === hu.sent.c)) pile = pile.concat([{ c: hu.sent.c, by: v.me, sending: true }]);
    if (!pile.length && (v.stage === 'wind' || v.stage === 'break')) return '';
    if (!pile.length) return '<p class="hu-skytxt">' + t(v.stage === 'play' ? 'sky.empty' : 'sky.leg', { n: v.cards || 0 }) + '</p>';
    const shown = pile.slice(-max), k = shown.length;
    return '<div class="hu-pile k' + k + '">' + shown.map((x, i) => {
      const top = i === k - 1, key = 'p' + v.game + '-' + v.leg + '-' + x.c, ago = born(key), back = k - 1 - i;
      const cls = (top ? 'top' : 'old b' + Math.min(back, 7)) + (x.by === v.me ? ' mine' : '') + (x.crossed ? ' crossed' : '') + (x.drift ? ' drift' : '') + (x.sending ? ' sending' : '') +
        (v.stage === 'break' && r.c === x.c ? ' crack' : '') + (ago < 700 ? ' new' : '');
      const by = top || tv ? '<small>' + esc(who(v, x.by)) + '</small>' : '';
      return '<i class="hu-c ' + cls + '" data-key="' + key + '"' + (ago < 700 ? ' style="' + dl(-ago) + '"' : '') + '><b>' + x.c + '</b>' + by + '</i>';
    }).join('') + '</div>';
  }
  // the beat's plate: the cards that fell (a Squawk) or blew away (the Tailwind), each named, lowest first
  function plateHTML(v, tv) {
    const r = v.res || {}, list = v.stage === 'break' ? r.fell : v.stage === 'wind' ? r.out : null;
    if (!list || !list.length) return '';
    const el = since(v);
    return '<div class="hu-plate ' + (v.stage === 'break' ? 'fell' : 'blew') + '"><h5>' + t(v.stage === 'break' ? 'sky.fell' : 'sky.blew') + '</h5><div class="hu-pl">' +
      list.map((x, i) => '<span class="hu-pc" style="' + dl(250 + i * 140 - el) + '">' + slip(x.c, 'sm') + '<small>' + esc(who(v, x.by)) + '</small></span>').join('') + '</div></div>';
  }
  function skyHTML(v, tv) {
    const st = v.stage, el = since(v);
    let inner = '';
    if (st === 'ready') inner = '<p class="hu-skytxt big">' + t('sky.leg', { n: v.cards || 0 }) + '</p>';
    else if (st === 'count') inner = '<div class="hu-count" data-key="cnt' + v.game + '-' + v.leg + '">' + [3, 2, 1].map((d, i) => '<b style="' + dl(i * 800 - el) + '">' + d + '</b>').join('') + '</div>';
    else if (st === 'clear') {
      const r = v.res || {};
      inner = '<div class="hu-cleared">' + route(v, { big: true, at: v.leg, hop: true, hopAt: 200 - el, names: true, W: tv ? 900 : 400 }) +
        (!r.last ? '<p class="hu-skytxt">' + t('sky.next', { place: place(v.route[v.leg]) }) + '</p>' : '') + '</div>';
    } else inner = pileHTML(v, tv) + plateHTML(v, tv);
    return '<div class="hu-sky st-' + st + (tv ? ' tv' : '') + '"><div class="hu-band"></div>' + MARSH + '<div class="hu-skyin">' + inner + '</div></div>';
  }

  /* ---------- my zone: my lowest big (hold to lift, swipe up to lay), the rest small ---------- */
  function myHand(v) {
    let h = (v.my && v.my.hand) || [];
    if (hu.sent && h.indexOf(hu.sent.c) >= 0 && v.stage === 'play') h = h.filter(c => c !== hu.sent.c);
    return h;
  }
  function mine(v) {
    if (!v.inGame || !v.my) return '';
    const st = v.stage, h = myHand(v), play = st === 'play';
    if (!h.length) return '<div class="hu-me empty"><span class="hu-mycr">' + bird(st === 'clear' ? '' : 'out') + '</span><p class="hu-none">' + t(st === 'clear' ? 'me.flown' : 'me.empty') + '</p></div>';
    const held = play && hu.hold && hu.hold.c === h[0], lifted = held || (play && v.my.lift);
    const dy = held ? Math.round(hu.hold.dy) : 0;
    const nudge = play && !held && Date.now() - hu.nudge < 1600;
    const lo = '<i class="hu-c big lo' + (play ? ' live' : '') + (lifted ? ' held' : '') + (held && hu.hold.go ? ' go' : '') + (nudge ? ' nudge' : '') + (v.leg === 1 ? ' first' : '') + '" data-hu-card="' + h[0] + '" data-key="lo' + h[0] + '" role="button" aria-label="' + esc(t('me.lowest')) + ' ' + h[0] + '"' +
      (dy ? ' style="transform:translateY(' + dy + 'px)"' : '') + '>' + (play ? '<em class="hu-up" aria-hidden="true">↑</em>' : '') + '<b>' + h[0] + '</b></i>';
    if (nudge && hu.ctx && !hu.nudgeT) hu.nudgeT = setTimeout(() => { hu.nudgeT = 0; if (hu.ctx && hu.ctx.render) hu.ctx.render(); }, 1650);
    const rest = h.slice(1);
    const hint = play ? (nudge ? t(hu.nudgeMsg || 'me.swipe') : lifted ? t('me.lifted') : t('me.hold')) : st === 'ready' ? t('me.ready') : '';
    return '<div class="hu-me' + (lifted ? ' lifted' : '') + ' r' + Math.min(rest.length, 14) + '"><div class="hu-lo">' + lo + '</div>' +
      '<div class="hu-mr"><div class="hu-mh"><span class="hu-mycr">' + bird(lifted ? 'lift' : '') + '</span><small>' + (st === 'ready' ? '' : t('me.lowest')) + '</small></div>' +
      '<div class="hu-rest">' + rest.map(c => slip(c, 'sm')).join('') + '</div><p class="hu-hint' + (nudge ? ' nudge' : '') + '">' + hint + '</p></div></div>';
  }

  /* ---------- the button row ---------- */
  // the drift net's clock (D12: only after DRIFT_WARN of silence, on the wait slot); before that, a timer brings it in
  function driftClock(v, ctx) {
    if (v.stage !== 'play' || v.quiet == null || !v.driftMs) return null;
    const t0 = (v.receivedAt || Date.now()) - v.quiet, warnAt = t0 + v.driftWarn, end = t0 + v.driftMs;
    if (Date.now() >= warnAt) return { end, total: v.driftMs - v.driftWarn, zero: t('clock.drift'), urgentAt: 5000 };
    const key = v.game + ':' + v.leg + ':' + v.v + ':' + v.stage;
    if (ctx && hu.driftKey !== key) { hu.driftKey = key; setTimeout(() => { if (hu.driftKey === key && ctx.render) ctx.render(); }, warnAt - Date.now() + 30); }
    return null;
  }
  function actions(v, ctx) {
    const A = K();
    if (!v.inGame || !v.my) return '';
    const row = (h, cols) => '<div class="pk-turn"><div class="pk-btns cols' + (cols || 1) + '">' + h + '</div></div>';
    const wait = (txt, o) => A.clockIn('<div class="pk-wait-row hu-wait"><span>' + esc(txt) + '</span></div>', o);
    const st = v.stage, end = (v.receivedAt || Date.now()) + (v.ms || 0);
    if (st === 'ready') {
      const c = v.ms != null && v.msTotal ? { end, total: v.msTotal, zero: t('clock.ready'), urgentAt: 3000 } : null;
      if (!v.my.ready) return row('<button class="btn hu-ready' + (c ? ' timed' : '') + '" data-act="hu-ready">' + (c ? A.clock(Object.assign({ ring: true, pending: true }, c)) : '') + '<span class="hu-bl" data-fit>' + t('btn.ready') + '</span></button>');
      const not = live(v).filter(p => !p.ready && p.name !== v.me).map(p => p.name);
      const txt = not.length > 2 ? t('wait.readyN', { who: not.slice(0, 2).join(', '), n: not.length - 2 }) : t('wait.ready', { who: not.join(', ') });
      return row(wait(txt, c));
    }
    if (st === 'count') return row(wait(t('wait.count')));
    if (st === 'play') {
      const dc = driftClock(v, ctx), h = myHand(v);
      if (!h.length) return row(wait(t(dc ? 'clock.drift' : 'wait.done'), dc));
      const on = !!v.my.raise, none = !(v.winds > 0);
      const wind = '<button class="btn hu-wind' + (on ? ' on' : '') + '" data-act="hu-wind"' + (none ? ' disabled' : '') + ' aria-pressed="' + on + '" aria-label="' + esc(t(on ? 'btn.windOn' : 'btn.wind') + ' · ' + t('ct.winds', { n: v.winds || 0 })) + '">' + (t(on ? 'btn.windOn' : 'btn.wind').length > 10 ? '' : WIND) +
        '<span class="hu-bl" data-fit>' + t(on ? 'btn.windOn' : 'btn.wind') + '</span></button>';
      return row(wind + wait(t(dc ? 'clock.drift' : 'wait.play'), dc), 2);
    }
    if (st === 'break' || st === 'wind') return row(wait(t('wait.beat')));
    if (st === 'clear') return row(wait(t('wait.clear')));
    return row(wait(t('st.over')));
  }

  /* ---------- phone ---------- */
  function phone(v, ctx) {
    hu.ctx = ctx || hu.ctx;
    // the version the phone last saw the sky change at: a play carries it back with the ms since (the fairness clock)
    if (v.v !== hu.lastV) { hu.lastV = v.v; hu.seenAt = performance.now(); }
    if (hu.sent && (v.stage !== 'play' || !(v.my && v.my.hand.indexOf(hu.sent.c) >= 0) || Date.now() - hu.sent.at > 2500)) hu.sent = null;
    if (hu.hold && (v.stage !== 'play' || !v.my || v.my.hand[0] !== hu.hold.c)) hu.hold = null;
    if (v.phase === 'over') { requestAnimationFrame(trimHl); return '<section class="pk-ph hup over">' + DEFS + endHTML(v, false) + '<div class="pk-act"><div class="pk-turn hu-endbar">' + K().backBtn(v, v.receivedAt || Date.now(), true) + '</div></div></section>'; }
    return '<section class="pk-ph hup st-' + v.stage + ' n' + v.players.length + '">' + DEFS + status(v) + flock(v, false) + skyHTML(v, false) + mine(v) +
      '<div class="pk-act">' + actions(v, ctx) + '</div></section>';
  }

  // the highlights never show a clipped line: whatever doesn't fit the box (a long language, a short phone) is left out
  function trimHl() {
    document.querySelectorAll('.pk-ph.hup .hu-ehl').forEach(box => {
      const ul = box.querySelector('ul'); if (!ul) return;
      while (ul.children.length > 1 && box.scrollHeight > box.clientHeight + 1) ul.lastElementChild.remove();
    });
  }
  /* ---------- the end: we. How far, the journey leg by leg, the whole flock, what decided it, who still held, highlights ---------- */
  function endHTML(v, tv) {
    const el = since(v), legs = v.legs || 7, prog = Math.max(0, Math.min(legs, v.progress || 0)), pct = Math.round(100 * prog / legs);
    const leg = v.won ? legs : Math.min(legs, Math.floor(prog) + 1), dest = v.route[Math.max(0, leg - 1)];
    // the title names where we were flying to, never a stop we didn't reach
    const title = v.won ? t('end.won') : t(v.why === 'host' ? 'end.host' : v.why === 'empty' ? 'end.empty' : 'end.lost', { place: placeIn(dest) });
    const far = t('end.far', { leg, legs, pct });
    // the room record: a stamp only when an earlier record was beaten; the first flight of a room just sets it
    const rec = v.record || {}, recH = rec.beat ? '<b class="hu-stamp" style="' + dl(1500 - el) + '">' + t('end.record') + '</b>'
      : !rec.first && rec.best ? '<span class="hu-best">' + t('end.best', { pct: Math.round(100 * rec.best / legs) }) + '</span>' : '';
    const L = !v.won && v.why === 'lives' ? v.lastSquawk : null;
    const moment = L ? t('end.last', { name: who(v, L.by), c: L.c, who: whoL(v, L.who), low: L.low }) : '';
    const fl = (v.players || []).map(p => '<span class="hu-ef' + (p.gone ? ' gone' : '') + '"><span class="hu-efb">' + bird(v.won ? 'lift' : '', p.name) + '</span><b>' + esc(who(v, p.name)) + '</b></span>').join('');
    const map = '<div class="hu-ebox hu-emap"><h4>' + t('end.track') + recH + '</h4>' + route(v, { big: true, at: prog, names: true, hist: v.legHist, W: tv ? 1100 : v.won ? 250 : 330 }) +
      '<div class="hu-eflock n' + (v.players || []).length + '">' + fl + '</div>' + (moment ? '<p class="hu-emom">' + esc(moment) + '</p>' : '') + '</div>';
    const held = (v.players || []).filter(p => p.held && p.held.length), cut = tv ? 12 : 6;
    const H = held.length ? '<div class="hu-ebox hu-eheld' + (held.length > 3 ? ' two' : '') + '"><h4>' + t('end.held') + '</h4><ul>' + held.map((p, i) =>
      '<li style="' + dl(900 + i * 160 - el) + '"><b>' + esc(who(v, p.name)) + '</b><span class="hu-hs">' + p.held.slice(0, cut).map(c => slip(c, 'xs')).join('') + (p.held.length > cut ? '<em>+' + (p.held.length - cut) + '</em>' : '') + '</span></li>').join('') + '</ul></div>'
      : '<div class="hu-ebox hu-eheld none"><h4>' + t('end.held') + '</h4><p>' + t('end.none') + '</p></div>';
    // highlights: the closest call, the loudest squawk, the coolest nerve, crossed wings, silent legs
    const hl = [], cl = (v.closest || [])[0], big = v.biggest, st = v.stats || {};
    if (cl) hl.push(t('hl.close', { name: who(v, cl.by), c: cl.c, who: whoL(v, cl.who), next: cl.next }));
    if (big && !(L && L.c === big.c)) hl.push(t('hl.big', { name: who(v, big.by), c: big.c, who: whoL(v, big.who), low: big.low }));
    let nerve = null; Object.keys(st).forEach(n => { const x = st[n]; if (x.longest && x.longest >= 6000 && (!nerve || x.longest > nerve.ms)) nerve = { n, ms: x.longest, c: x.longestC }; });
    if (nerve) hl.push(t('hl.wait', { name: who(v, nerve.n), s: Math.round(nerve.ms / 1000), c: nerve.c }));
    if (v.crossed) hl.push(t('hl.crossed', { n: v.crossed }));
    const quiet = (v.legHist || []).filter(x => x.perfect).length; if (quiet) hl.push(t('hl.perfect', { n: quiet }));
    const cap = tv ? 5 : held.length > 3 ? 2 : held.length ? 3 : 4, budget = tv ? 1e9 : held.length > 3 ? 110 : held.length ? 170 : 240;
    let used = 0; const hlk = hl.slice(0, cap).filter((x, i) => { used += x.length; return i === 0 || used <= budget; });
    const hls = hl.length ? '<div class="hu-ebox hu-ehl" style="' + dl(1300 - el) + '"><h4>' + t('hl.title') + '</h4><ul>' + hlk.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '';
    const k = 'huend' + v.game + (tv ? 't' : '');
    return '<div class="hu-end' + (tv ? ' tv' : '') + (v.won ? ' won' : '') + '" data-key="' + k + '">' +
      '<div class="hu-ehead"><span class="hu-ecr">' + vee(5, v.won ? 'won' : '') + '</span><div><h2>' + esc(title) + '</h2><p>' + esc(far) + '</p></div></div>' +
      map + '<div class="hu-ecols">' + H + hls + '</div></div>';
  }

  /* ---------- rules and the lobby ---------- */
  function rules() {
    return '<div class="pk-rules hu-rules"><p>' + t('rules.1', { top: TOP() }) + '</p><div class="hu-rex">' + [12, 31, 58].map((c, i) => slip(c, i === 2 ? 'top' : 'old b' + (2 - i))).join('') + '</div>' +
      '<p class="hu-rcap">' + t('rules.ex') + '</p><p>' + t('rules.2') + '</p><p class="hu-rlift">' + bird('lift') + '<span>' + t('rules.3') + '</span></p>' +
      '<p class="hu-rlift">' + WIND + '<span>' + t('rules.4') + '</span></p><p class="hu-rlift">' + FEATHER + '<span>' + t('rules.5') + '</span></p></div>';
  }
  function phoneModal() {
    if (!hu.guide) return '';
    return '<div class="modal-bg" data-act="hu-guide"><div class="modal hu-modal">' + DEFS + '<div class="hu-mscroll"><h3>' + t('name') + '</h3>' + rules() + '</div><button class="btn ghost hu-close" data-act="hu-guide">' + t('rules.close') + '</button></div></div>';
  }
  function lobbyOptsHTML(v, attr) {
    const G = HU() || {}, o = Object.assign({ legs: 7, lift: 1 }, v.huOpts || {}), n = (v.claims || []).length;
    const f = G.LIVES && G.LIVES[n] != null ? G.LIVES[n] + (o.legs === (G.OPTS_OK ? G.OPTS_OK.legs[1] : 11) ? (G.LONG_LIVES ? G.LONG_LIVES[n] || 0 : 0) : 0) : null;
    const line = n >= 2 && n <= 8 && f != null ? '<p class="hu-lobline">' + t('opt.line', { n, f }) + '</p>' : '<p class="hu-lobline">' + t('opt.needs') + '</p>';
    const row = CT() && CT().optsRow ? CT().optsRow : (vv, a, key, label, list, oo) => '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(oo[key]) === String(x[0]) ? '' : ' ghost') + '" ' + a + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
    const legs = (G.OPTS_OK && G.OPTS_OK.legs) || [7, 11];
    return '<div class="pk-opts">' + line +
      row(v, attr, 'legs', t('opt.legs'), legs.map(x => [x, t('opt.legs.' + x)]), o) +
      row(v, attr, 'lift', t('opt.lift'), [[1, t('opt.on')], [0, t('opt.off')]], o) + '</div>';
  }

  /* ---------- big screen ---------- */
  function logText(l) {
    if (!l) return '';
    if (typeof l === 'string') return esc(l);
    return t(l.k.replace(/^hush\./, ''), l.p || {});
  }
  function tvClockOf(v) {
    const st = v.stage, rcv = v.receivedAt || Date.now();
    if (st === 'ready' && v.ms != null && v.msTotal) return { end: rcv + v.ms, total: v.msTotal, zero: t('tv.clock.ready', { leg: v.leg }), scope: 'all', done: live(v).filter(p => p.ready).length, of: live(v).length, urgentAt: 3000 };
    if (st === 'play' && v.quiet != null && v.driftMs) {
      const t0 = rcv - v.quiet;
      if (Date.now() >= t0 + v.driftWarn) return { end: t0 + v.driftMs, total: v.driftMs - v.driftWarn, zero: t('tv.clock.drift'), scope: 'round' };
      const key = v.game + ':' + v.leg + ':' + v.v;
      if (hu.rerender && hu.tvKey !== key) { hu.tvKey = key; const rr = hu.rerender; setTimeout(() => { if (hu.tvKey === key) rr(); }, t0 + v.driftWarn - Date.now() + 30); }
    }
    return null;
  }
  function tvHTML(v) {
    if (v.phase === 'over') return '<main class="hu-tv over">' + DEFS + endHTML(v, true) + '</main>';
    const A = K(), st = v.stage, n = (v.players || []).length;
    const legSq = Math.max(0, (v.squawks || 0) - (v.legHist || []).reduce((a, h) => a + (h.squawks || 0), 0));
    const run = (v.pile || []).slice(-10).map(x => '<span class="hu-tr">' + slip(x.c, 'xs') + '<small>' + esc(x.by) + '</small></span>').join('');
    const legBox = st === 'play' || st === 'break' || st === 'wind' ? '<div class="hu-tleg"><h3>' + t('tv.leg') + '</h3><div class="hu-trun">' + run + '</div><p>' + (legSq ? t('tv.sq', { n: legSq }) : t('tv.silent')) + '</p></div>' : '';
    const logs = (v.log || []).slice(-(legBox ? 6 : 12)).reverse().map((l, i) => '<li class="' + (i ? '' : 'new') + '">' + logText(l) + '</li>').join('');
    const txt = statusText(v, true);
    return '<main class="hu-tv st-' + st + ' n' + n + '">' + DEFS +
      '<div class="hu-scene">' + flock(v, true) +
      '<b class="hu-tstat' + (st === 'break' ? ' bad' : '') + '" data-fit>' + esc(txt) + '</b>' + skyHTML(v, true) +
      '<div class="hu-troute">' + (st === 'clear' ? '' : route(v, { big: true, at: Math.max(0, v.leg - 1), next: v.leg, names: true, W: 1100 })) + '</div></div>' +
      '<aside class="hu-tside"><div class="hu-tcts">' + counters(v) + '<small>' + esc(t('ct.route', { leg: v.leg, legs: v.legs })) + ' · ' + esc(place(v.place)) + '</small></div>' +
      legBox + '<h3>' + t('tv.log') + '</h3><ul>' + logs + '</ul></aside>' + A.tvClock(tvClockOf(v)) + '</main>';
  }

  /* ---------- moments: a paper tap, a squawk, the wind, a silent leg ---------- */
  const at = (ms, f) => setTimeout(f, Math.max(0, ms));
  const q = (root, s) => document.querySelector(root + ' ' + s);
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sticker(el, text, cls, at) {
    if (!el) return;
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const s = document.createElement('div'); s.className = 'hu-sticker' + (cls ? ' ' + cls : ''); s.textContent = text;
    // on the phone's sky: high in its free upper part, its top edge inside the sky (never on the flock or the cards); on the
    // TV's sky: in the open sky right of the pile; elsewhere: on the thing
    const isSky = el.classList.contains('hu-sky'), tvSky = isSky && el.classList.contains('tv');
    s.style.top = '-999px'; s.style.left = '-999px';
    document.body.appendChild(s);
    const box = (el.closest('.pk-ph, .hu-tv') || document.body).getBoundingClientRect(), w = s.offsetWidth, h = s.offsetHeight, L = Math.max(0, box.left) + 8, R = Math.min(innerWidth, box.right) - 8;
    const y = at != null ? r.top + r.height * at : tvSky ? r.top + r.height * 0.2 : isSky ? r.top + h / 2 + 6 : r.top + r.height * 0.32;
    s.style.top = y + 'px';
    s.style.left = Math.max(L + w / 2, Math.min(R - w / 2, tvSky ? r.right - w / 2 - r.width * 0.03 : isSky && at == null ? r.left + w / 2 + r.width * 0.06 : r.left + r.width / 2)) + 'px';
    setTimeout(() => s.remove(), 1800);
  }
  // a feather leaves the counter and drifts down, fading (a Squawk); or drifts up into it (a feather won)
  function featherFx(root, gain) {
    const c = q(root, '.hu-ct'); if (!c || calm()) return;
    const r = c.getBoundingClientRect(); if (!r.width) return;
    const d = document.createElement('div'); d.className = 'hu-fx' + (gain ? ' gain' : ''); d.innerHTML = FEATHER;
    Object.assign(d.style, { left: (r.left + 2) + 'px', top: (r.top) + 'px' });
    document.body.appendChild(d); setTimeout(() => d.remove(), 1000);
  }
  function jolt(el, n) { if (el && el.animate && !calm()) el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-' + n + 'px)' }, { transform: 'translateX(' + n + 'px)' }, { transform: 'translateX(0)' }], { duration: 240, iterations: 2 }); }
  function redEdge() { const d = document.createElement('div'); d.className = 'ct-hit me'; document.body.appendChild(d); d.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => d.remove(); }
  // the Tailwind: three brush strokes of wind sweep across the sky
  // drawn inside the sky, under its plate, clipped just inside the torn paper's edge (hush.css .hu-sweep)
  function sweep(el) {
    if (!el || calm()) return;
    const d = document.createElement('div'); d.className = 'hu-sweep';
    d.innerHTML = '<svg viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M-20 40 C80 20 160 60 260 34 S380 30 430 22"/><path d="M-30 70 C90 52 170 88 280 62 S390 60 440 52"/><path d="M-10 98 C70 86 140 108 230 92 S360 90 420 84"/></svg>';
    el.appendChild(d); setTimeout(() => d.remove(), 1500);
  }
  function events(evs, v, ctx, first, tv) {
    if (first) return;
    const A = K(), quiet = !tv && v.tvs, loud = tv || !quiet, buzz = p => { if (!tv && ctx && ctx.buzz) ctx.buzz(p); };
    const root = tv ? '.hu-tv' : '.pk-ph.hup', sky = () => q(root, '.hu-sky');
    evs.forEach(e => {
      if (e.type === 'deal') { if (loud) A.sfx('deal', 0.35); }
      else if (e.type === 'count') { if (loud) A.sfx('tick', 0.4); }
      else if (e.type === 'land') {
        if (loud || e.who === v.me) A.sfx('flip', 0.32);
        if (e.drift) at(60, () => sticker(sky(), t('pop.drift', { c: e.c }), 'calm'));
      } else if (e.type === 'crossed') {
        if (loud || e.who === v.me) { A.sfx('flick', 0.5); at(130, () => A.sfx('flick', 0.4)); }
        at(60, () => sticker(sky(), t('pop.crossed'), 'crossed'));
      } else if (e.type === 'squawk') {
        const me = e.by === v.me, lost = (e.fell || []).some(f => f.by === v.me);
        if (loud || me || lost) { A.sfx('croak', me ? 0.8 : 0.6); A.sfx('nope', 0.22); }
        at(40, () => { if (!tv) sticker(sky(), t('pop.squawk'), 'squawk'); jolt(sky(), tv ? 9 : 7); });
        if (!tv && me) { redEdge(); buzz([300, 100, 300]); } else if (!tv && lost) buzz([120]);
        at(250, () => featherFx(root, false));
        if (e.lives === 1) at(1100, () => sticker(q(root, '.hu-cts, .hu-tcts'), t('pop.lastFeather'), 'squawk'));
      } else if (e.type === 'wind') {
        if (loud) A.sfx('shuffle', 0.6);
        at(30, () => { sweep(sky()); if (!tv) sticker(sky(), t('pop.wind'), 'calm'); });
      } else if (e.type === 'clear') {
        if (e.perfect) { if (loud) A.sfx('saved', 0.45); at(300, () => sticker(sky(), t('pop.perfect'), 'calm')); }
        if (e.reward) at(900, () => { sticker(q(root, '.hu-cts, .hu-tcts'), t(e.reward === 'f' ? 'pop.feather' : 'pop.tailwind'), 'gain'); if (e.reward === 'f') featherFx(root, true); });
      } else if (e.type === 'gameover') {
        if (e.won) at(500, () => { if (loud) A.sfx('win', 0.7); if (CT() && (tv || !quiet)) CT().confetti(tv ? 90 : 50); buzz([100, 50, 100, 50, 300]); });
        else if (loud) at(400, () => A.sfx('ghost', 0.5));
      }
    });
  }

  /* ---------- the card: hold to lift, swipe up to lay, let go to settle ---------- */
  function press(c) {
    const ctx = hu.ctx; if (!ctx) return;
    hu.hold = { c, dy: 0, go: false };
    ctx.send({ type: 'lift', on: true });
    ctx.render();
  }
  function layCard(c) {
    const ctx = hu.ctx, v = ctx && ctx.view; if (!v) return;
    ctx.send({ type: 'play', c, v: hu.lastV, ms: Math.max(0, Math.round(performance.now() - hu.seenAt)) });
    if (OPT.optimistic) hu.sent = { c, at: Date.now() };
    K().sfx('flip', 0.4);
    if (ctx.buzz) ctx.buzz(20);
  }
  function release(lay) {
    const h = hu.hold; if (!h) return;
    hu.hold = null;
    if (lay) layCard(h.c); else hu.ctx.send({ type: 'lift', on: false });
    hu.ctx.render();
  }
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest && e.target.closest('.pk-ph.hup [data-hu-card]'); if (!el) return;
    const v = hu.ctx && hu.ctx.view; if (!v || v.phase !== 'play' || v.stage !== 'play' || !v.inGame || !v.my) return;
    const c = +el.dataset.huCard; if (v.my.hand[0] !== c) return;
    e.preventDefault();
    drag = { id: e.pointerId, y0: e.clientY, ly: e.clientY, lt: performance.now(), t0: performance.now(), vy: 0 };
    try { el.setPointerCapture(e.pointerId); } catch (x) { /* */ }
    press(c);
  }, { passive: false });
  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id || !hu.hold) return;
    const now = performance.now(), dt = Math.max(1, now - drag.lt);
    drag.vy = 0.6 * drag.vy + 0.4 * (e.clientY - drag.ly) / dt; drag.ly = e.clientY; drag.lt = now;
    const dy = Math.max(-140, Math.min(10, e.clientY - drag.y0));
    hu.hold.dy = dy; hu.hold.go = OPT.lay === 'swipe' && dy <= -OPT.swipePx;
    const el = document.querySelector('.pk-ph.hup [data-hu-card]');
    if (el) { el.style.transform = 'translateY(' + Math.round(dy) + 'px)'; el.classList.toggle('go', hu.hold.go); }
  });
  function up(e, cancel) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; if (!hu.hold) return;
    const dy = hu.hold.dy;
    const lay = !cancel && (OPT.lay === 'release' || dy <= -OPT.swipePx || (OPT.flick > 0 && d.vy < -OPT.flick && dy <= -OPT.swipePx / 2));
    // a tap that didn't swipe: the card bobs once and the hint says how (the gesture teaches itself)
    if (!lay && !cancel && dy > -12 && performance.now() - d.t0 < 400) { hu.nudge = Date.now(); hu.nudgeMsg = 'me.swipe'; }
    // an upward swipe short of the line: the card bobs and the hint asks for a little more
    else if (!lay && !cancel && dy <= -12 && dy > -OPT.swipePx) { hu.nudge = Date.now(); hu.nudgeMsg = 'me.further'; }
    release(lay);
  }
  document.addEventListener('pointerup', e => up(e, false));
  document.addEventListener('pointercancel', e => up(e, true));

  /* ---------- taps ---------- */
  function onAct(a, el, ctx) {
    hu.ctx = ctx;
    const v = ctx.view;
    if (a === 'hu-guide') { hu.guide = !hu.guide; ctx.render(); return; }
    if (!v || v.phase !== 'play' || !v.inGame) return;
    if (a === 'hu-ready' && v.stage === 'ready') { K().sfx('tick', 0.4); ctx.send({ type: 'ready' }); return; }
    if (a === 'hu-wind' && v.stage === 'play' && v.winds > 0) { K().sfx('blip', 0.35); ctx.send({ type: 'wind', on: !(v.my && v.my.raise) }); }
  }

  window.HushUI = {
    phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML: rules, OPT,
    onEvents: (evs, v, ctx, first) => { hu.ctx = ctx || hu.ctx; events(evs, v, ctx, first, false); },
    tvEvents: (evs, v, first, rerender) => { if (rerender) hu.rerender = rerender; const L0 = hu.seen || 0; events(evs.filter(e => e.seq > L0), v, null, first, true); hu.seen = evs.length ? evs[evs.length - 1].seq : L0; },
    // the recording: bots at their own human timing (the scene ticks them); my phone lifts the card, then swipes it up
    recGap: 300,
    recGapFor: (S, m) => (m.type === 'play' ? 900 : m.type === 'lift' ? 500 : 700),
    recTap(m) {
      const b = s => document.querySelector('.pk-ph.hup ' + s);
      if (m.type === 'ready') { const x = b('[data-act=hu-ready]'); if (!x) return false; x.click(); return true; }
      if (m.type === 'wind') { const x = b('[data-act=hu-wind]'); if (!x || x.disabled) return false; x.click(); return true; }
      if (m.type === 'lift') { if (!b('[data-hu-card]')) return false; press(m.c != null ? m.c : +b('[data-hu-card]').dataset.huCard); return true; }
      if (m.type === 'play') {
        const x = b('[data-hu-card]'); if (!x || +x.dataset.huCard !== m.c) return false;
        if (!hu.hold) press(m.c);
        // the swipe, drawn: the card rises past the line, then flies
        [16, 34, 52].forEach((dy, i) => setTimeout(() => { if (!hu.hold) return; hu.hold.dy = -dy; hu.hold.go = dy >= OPT.swipePx; hu.ctx.render(); }, 60 + i * 70));
        setTimeout(() => release(true), 300);
        return true;
      }
      return false;
    }
  };
})();
