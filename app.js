/* Bragsly — the platform shell: networking (room server on Cloudflare), landing, the big screen (TV) and the phone,
   plus Boom Brew's own screens (the other games bring their UI in games/<id>/ui.js). */
(function () {
  'use strict';
  const E = window.Engine, C = window.Cards, L = C.L; // L: Boom Brew's card names, from its string table (games/brew/strings.js)
  // every player-visible string comes from a table (NAM-NGU D13): t() the shell's (strings.js), tb() Boom Brew's
  // tb(): Boom Brew's strings, with every card name ({bomb}, {defuse}, …) on hand as a placeholder
  const t = I18N.t, tbs = I18N.scope('brew'), tb = (k, v) => tbs(k, v ? Object.assign({}, L, v) : L);
  const BRAND = window.BRAND || 'Bragsly'; // the site's name, in one place (editions.js sets window.BRAND)
  /* Avatar colours: 12 mid-tone hues, distinct from each other, dark letters readable, visible on dark and light (paper) games.
     In a room each name takes the next colour in claim order, so no colour repeats until all 12 are used; every device sees
     the same claims, so a player has the same colour on every phone and the TV. With no room known, the name's hash picks one. */
  const PALETTE = ['#f03e3e', '#339af0', '#fab005', '#40c057', '#9775fa', '#fd7e14', '#15aabf', '#e64980', '#82c91e', '#c08552', '#868e96', '#12b886'];
  let seatIx = null; // name → colour index in the current room
  function noteSeats(v) {
    if (!v || !v.claims) return;
    const o = Object.create(null); let i = 0; const add = n => { if (n && !(n in o)) o[n] = i++; };
    v.claims.forEach(add); (v.seats || []).forEach(add); (v.players || []).forEach(p => add(p && typeof p === 'object' ? p.name : p)); // then anyone who left mid-game
    seatIx = o;
  }
  const colorOf = n => (!n ? '#888' : seatIx && n in seatIx ? PALETTE[seatIx[n] % PALETTE.length]
    : PALETTE[Array.from(String(n)).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTE.length]);
  const $app = document.getElementById('app'), $modal = document.getElementById('modal'),
    $toasts = document.getElementById('toasts'), $fx = document.getElementById('fx');
  const params = new URLSearchParams(location.search);
  const looksLikePhone = /iPhone|iPod|Android.*Mobile/i.test(navigator.userAgent); // device type only — never block a laptop
  const isPhone = looksLikePhone || (window.matchMedia && matchMedia('(pointer: coarse) and (max-width: 820px)').matches);
  // Painted UI icons (art/icons, cut from one ChatGPT sheet by art/cut_icons.py) — one style for every control.
  const ICON_V = '?v=3';
  const icon = n => '<img class="ico" src="art/icons/' + n + '.webp' + ICON_V + '" alt="" draggable="false">';

  // a drawn ✕ (the text glyph sits off-centre in Baloo 2)
  const XSVG = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
  const baseUrl = () => location.origin + location.pathname;
  /* Room server. Deployed, the Worker serves the site itself, so the rooms are on the same host (wss://<this host>).
     Opened from anywhere else (localhost preview, a file), it falls back to the deployed Worker.
     ?server=ws://localhost:8787 points at a local `wrangler dev` for testing. */
  const DEFAULT_SERVER = 'wss://bragsly.hainam2511.workers.dev';
  const sameOrigin = /(^|\.)workers\.dev$|(^|\.)bragsly\.com$/.test(location.hostname);
  const SERVER = (params.get('server') || window.BRAGSLY_SERVER || (sameOrigin ? (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host : DEFAULT_SERVER)).replace(/\/$/, '');
  // Your profile lives on this device: a random key and the name you play under (it fills in the name box next time).
  function profile() {
    let p = load('bragsly-me');
    if (!p || typeof p !== 'object') p = {};
    if (!/^[a-z0-9]{12,40}$/.test(p.key || '')) { p.key = Array.from({ length: 20 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join(''); store('bragsly-me', p); }
    return p;
  }
  const saveProfile = p => store('bragsly-me', p);

  // A view's blobs (heavy parts such as drawings) arrive only when they changed; the ids listed in blobsKept come from the copy
  // this socket already holds. Afterwards view.blobs is whole again and the copy is exactly the view's blobs.
  function unblob(v, have) {
    const b = v.blobs || {};
    (v.blobsKept || []).forEach(id => { if (id in have) b[id] = have[id]; });
    Object.keys(have).forEach(id => { delete have[id]; });
    if (v.blobs || v.blobsKept) { Object.assign(have, b); v.blobs = b; }
    delete v.blobsKept;
  }
  // One WebSocket to the room, reconnecting by itself. onMsg gets parsed messages, onStatus 'online' or a message.
  function roomLink(code, role, cid, onMsg, onStatus) {
    if (code === 'DEMO' && window.BragslyDemo) return window.BragslyDemo.link(role, cid, onMsg, onStatus); // the cheat room runs in this browser (demo.js)
    let ws = null, tries = 0, lastMsg = 0, closed = false;
    function open() {
      if (closed) return;
      try { ws && ws.close(); } catch (e) { /* ignore */ }
      onStatus(I18N.t(tries ? 'net.reconnecting' : 'net.connecting'));
      const w = new WebSocket(SERVER + '/room/' + code + '?role=' + role + '&cid=' + encodeURIComponent(cid || ''));
      ws = w;
      const blobs = {}; // this socket's copy of the view's blobs (server/src/index.js, unchanged): one per socket, like the server's
      w.onopen = () => { if (w !== ws) return; tries = 0; lastMsg = Date.now(); onStatus('online'); };
      w.onmessage = e => { if (w !== ws) return; lastMsg = Date.now(); let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m.type === 'state' && m.view) unblob(m.view, blobs);
        if (m.type !== 'pong') onMsg(m); };
      w.onclose = () => { if (w !== ws || closed) return; tries++; onStatus(I18N.t('net.lost')); setTimeout(open, Math.min(8000, 600 * tries)); };
      w.onerror = () => { /* onclose follows */ };
    }
    setInterval(() => {
      if (ws && ws.readyState === 1) { try { ws.send('{"type":"ping"}'); } catch (e) { /* ignore */ } }
      if (ws && ws.readyState === 1 && Date.now() - lastMsg > 12000) open(); // silent connection: start over
    }, 4000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && (!ws || ws.readyState > 1 || Date.now() - lastMsg > 8000)) open(); });
    open();
    return {
      send(m) { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(m)); return true; } return false; },
      close() { closed = true; try { ws && ws.close(); } catch (e) { /* ignore */ } }
    };
  }
  const fold = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  // A letter avatar in the player's own colour.
  const av = (n, cls) => '<span class="av ' + (cls || '') + '" style="background:' + colorOf(n) + '">' + esc(Array.from(String(n || '?'))[0].toUpperCase()) + '</span>';

  /* Painted emoji (art/emoji, cut from the sticker sheets by art/cut_stickers.py) replace system emoji in everything we show. */
  const EMO = { '💥': 'boom', '✋': 'stop', '🔀': 'shuffle', '🔮': 'crystal',
    '🙈': 'blind', '👁️': 'eye', '👁': 'eye', '🔄': 'uturn', '🎲': 'dice', '🫳': 'snatch', '🤫': 'shh', '🏠': 'roof', '♻️': 'recycle', '🗑️': 'trash',
    '🧿': 'charm', '⏳': 'hourglass', '🪑': 'chair', '📚': 'books', '✅': 'check', '📵': 'offline' };
  const EMO_RE = new RegExp(Object.keys(EMO).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  const sym = n => '<img class="sym" src="art/emoji/' + n + '.webp?v=5" alt="" draggable="false">';
  // Only text between tags is touched, never attributes.
  /* morph(el, html): put new HTML on screen by changing only what changed. Every state update re-renders the whole
     screen; with innerHTML every element was rebuilt and every running CSS animation restarted (an arrow on any
     discard, a picture on a new round, the vote lock when someone else voted). Here an element that is the same
     tag at the same place keeps living: its animation runs on, and only differing attributes and text are written.
     An animation therefore replays only on its own trigger: a class or attribute it depends on changes, or the element
     is new. To force a fresh element, give it a different data-key (or id). data-keep="x": left untouched entirely.
     data-own: its children are drawn by script (a QR code), so they are not cleared when the HTML leaves it empty. */
  function morph(el, html) {
    const t = document.createElement('div'); t.innerHTML = html; morphKids(el, t); fitText(el);
  }
  /* data-fit: a one-line label (a banner title, a big button) that shrinks its font until it fits its box instead of
     wrapping, for long languages (?lang=xx-long). Runs after every morph; the morph drops the old inline size first. */
  function fitText(root) {
    root.querySelectorAll('[data-fit]').forEach(el => {
      el.style.fontSize = '';
      const w = el.clientWidth, sw = el.scrollWidth;
      if (w > 0 && sw > w + 1) el.style.fontSize = Math.max(parseFloat(getComputedStyle(el).fontSize) * w / sw * .97, 9).toFixed(1) + 'px';
    });
  }
  // the web fonts arrive after the first paint and change every width: fit again then, and when the window changes size
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitText(document.body));
  addEventListener('resize', () => fitText(document.body));
  const mKey = n => n.nodeType === 1 ? (n.id || n.getAttribute('data-key') || '') : '';
  function morphKids(o, n) {
    const nk = Array.from(n.childNodes);
    for (let i = 0; i < nk.length; i++) {
      const a = o.childNodes[i], b = nk[i];
      if (!a) o.appendChild(b);
      else if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || mKey(a) !== mKey(b)) o.replaceChild(b, a);
      else morphNode(a, b);
    }
    while (o.childNodes.length > nk.length) o.removeChild(o.lastChild);
  }
  function morphNode(a, b) {
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    if (a.hasAttribute('data-keep') && a.getAttribute('data-keep') === b.getAttribute('data-keep')) return;
    for (const at of Array.from(a.attributes)) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
    for (const at of Array.from(b.attributes)) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    if (!(b.hasAttribute('data-own') && !b.childNodes.length)) morphKids(a, b);
    if (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT') {
      if (document.activeElement !== a && a.value !== b.value) a.value = b.value;
      if (a.checked !== b.checked) a.checked = b.checked;
    }
  }
  const paint = html => html.split(/(<[^>]*>)/).map(part => part.charAt(0) === '<' ? part : part.replace(EMO_RE, m => sym(EMO[m]))).join('');

  /* Reactions (NAM-NGU D14): the 💬 button is the first slot of the button row on every phone screen; the tray opens above
     the row. Keys travel (reactions.js; the server checks them): standard emoji, or a gamer phrase drawn from the string
     table as a text chip. Everyone's reaction floats up on every screen; a 👋 floats by itself when someone joins. */
  const RX = window.Reactions;
  // a log entry, notice, error or highlight is either a ready string (escaped) or { k, p }: a string-table key and its values
  const logLine = I18N.msg;
  const rxFace = k => RX.EMOJI[k] || RX.LOCAL[k] || '';
  function flyReact(m, big) {
    const phrase = RX.PHRASES.indexOf(m.e) >= 0, face = rxFace(m.e);
    if (!phrase && !face) return;
    // Smooth, organic path: the rise eases out, a slow sine sway (its own layer) rocks it side to side, and the whole
    // thing drifts a little one way. Each one gets its own sway size, speed, phase and drift.
    const el = document.createElement('div'), r = (a, b) => a + Math.random() * (b - a), sign = Math.random() < 0.5 ? -1 : 1, amp = sign * r(8, 16);
    el.className = 'react-fly' + (big ? ' big' : '') + (phrase ? ' phrase' : '');
    el.style.setProperty('--amp', amp.toFixed(1) + 'px');
    el.style.setProperty('--rot', (amp * 0.5).toFixed(1) + 'deg');
    el.style.setProperty('--drift', (-sign * r(4, 22)).toFixed(1) + 'px');
    el.style.setProperty('--sway', r(0.9, 1.3).toFixed(2) + 's');
    el.style.setProperty('--ph', (-r(0, 0.3)).toFixed(2) + 's');
    // from the player when they are on screen (a seat, a name tile, a chip), else from the side (TV) or above the row (phone)
    const from = m.name && document.querySelector('[data-pname="' + CSS.escape(m.name) + '"]'), fr = from && from.getBoundingClientRect();
    // (a chip in a strip at the very top of a phone, like Boom Brew's turn strip, leaves no room to rise: use the row)
    if (fr && fr.width && fr.bottom > 0 && fr.top < innerHeight && (big || fr.top > innerHeight * 0.35)) { el.style.left = Math.round(fr.left + fr.width / 2) + 'px'; el.style.right = 'auto'; el.style.bottom = Math.round(innerHeight - fr.top - fr.height / 2) + 'px'; el.classList.add('at'); }
    else if (big) el.style.setProperty('--x', (86 + Math.random() * 7).toFixed(1) + '%');
    else { const row = document.querySelector('.rx-btn'), rt = row && row.getBoundingClientRect().top, tray = document.querySelector('.react-tray'), tt = tray && tray.getBoundingClientRect().top;
      const top = tt || rt; if (top && top > innerHeight * 0.35) el.style.bottom = Math.round(innerHeight - top + 4) + 'px'; }
    el.innerHTML = '<span class="rf-sway">' + (phrase ? '<span class="rf-p">' + t('rx.' + m.e) + '</span>' : '<span class="rf-e">' + face + '</span>') + (big || m.e === 'wave' ? '<span class="rf-n">' + esc(m.name) + '</span>' : '') + '</span>';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), big ? 3000 : 2200);
  }
  // the 👋: a name that was not in the room before floats one up, on every screen (never on the first update: that is us arriving)
  function waveJoins(prev, v) {
    if (!prev || !v || prev.room !== v.room) return;
    const was = (prev.claims || []).map(n => n.toLowerCase());
    (v.claims || []).filter(n => was.indexOf(n.toLowerCase()) < 0).forEach((n, i) => setTimeout(() => flyReact({ name: n, e: 'wave' }, !isPhoneView()), 250 + i * 300));
  }
  const isPhoneView = () => document.body.classList.contains('phone-body');

  /* Boom: a burst hits the player's avatar and it turns into a frog. Big (full screen) on the TV and on the phone of
     whoever blew up; small (a card under the header) on everyone else's phone — enough to see who is out. */
  function boomStage(name, mega) {
    return '<div class="bf-stage' + (mega ? ' mega' : '') + '"><span class="bf-av">' + av(name, 'xl') + '</span><span class="bf-ghost">' + C.frog() + '</span>' +
      C.extra('boom', '💥', 'bf-burst') + '</div>';
  }
  function boomFX(name, opts) {
    opts = opts || {};
    const el = document.createElement('div');
    el.className = 'boomfx ' + (opts.big ? 'big' : 'small');
    el.innerHTML = boomStage(name, opts.mega) + '<div class="bf-cap">' + (opts.big
      ? '<b>' + tb(opts.mega ? 'boom.bigBoom' : 'boom.boom') + '</b><span>' + (opts.me ? tb('boom.youFrog') : tb('boom.isFrog', { name })) + '</span>'
      : tb('boom.turnedFrog', { name })) + '</div>';
    document.body.appendChild(el);
    if (opts.big) { document.body.classList.add('quake'); setTimeout(() => document.body.classList.remove('quake'), 900); }
    setTimeout(() => el.remove(), opts.big ? 3200 : 2600);
  }

  /* The story of a game, for the end screens: who turned into a frog when (first frog first), how many Corks each used,
     and the winner last, still brewing. */
  // end-screen confetti: placed by index (not random), so a re-render keeps every piece where it is
  const endConfetti = (n, cls) => '<div class="confetti end-conf ' + (cls || '') + '" aria-hidden="true">' + Array.from({ length: n }, (_, i) =>
    '<i style="--x:' + ((i * 37 + 11) % 100) + ';--d:' + (2.4 + (i * 7 % 10) / 5).toFixed(1) + 's;--h:' + ((i * 47) % 360) + ';--dl:' + ((i * 13 % 20) / 10).toFixed(1) + 's"></i>').join('') + '</div>';
  function storyHTML(v, me) {
    const out = v.players.filter(p => !p.alive).sort((a, b) => (b.place || 0) - (a.place || 0)), win = v.players.find(p => p.alive) || { name: v.winner };
    const cork = () => ''; // the row's words say the Corks (no second count)
    const row = (p, i) => '<li class="' + (p.name === me ? 'me' : '') + '"><span class="ov-n">' + (p.place || out.length - i + 1) + '</span>' + av(p.name, 'sm') +
      '<span class="ov-t"><b>' + esc(p.name) + '</b><small>' + (p.outTurn ? tb('story.blewOn', { n: p.outTurn }) : tb('story.blew')) + (i === 0 ? tb('story.firstFrog') : '') + '<span class="ov-l2">' +
      (p.corks ? tb('story.savedBy', { n: p.corks }) : tb('story.noCork')) + '</span></small></span>' + cork(p.corks) + '</li>';
    return '<ol class="ov-story">' + out.map(row).join('') +
      '<li class="win' + (win.name === me ? ' me' : '') + '"><span class="ov-n">1</span>' + av(win.name, 'sm') + '<span class="ov-t"><b>' + esc(win.name) + '</b><small>' + tb('story.still') + '<span class="ov-l2">' +
      (win.corks ? tb('story.corksUsed', { n: win.corks }) : tb('story.neverCork')) + '</span></small></span>' + cork(win.corks) + '</li></ol>';
  }
  /* The highlight is a screenshot of the phone that tells the moment best: small, tap to see it big.
     It is drawn as that player's actual screen (their seat strip, the deck, their hand with the card that matters lifted). */
  function hlPhoneHTML(h) {
    const sh = h.shot, W = 92, inner = 292;
    const order = t => { const i = C.ORDER.indexOf(t); return i < 0 ? 99 : i; };
    const hand = sh.hand.filter(t => C.DEFS[t]).slice().sort((a, b) => order(a) - order(b));
    const want = sh.lift.slice(), up = hand.map(t => { const k = want.indexOf(t); if (k < 0) return false; want.splice(k, 1); return true; });
    const n = hand.length, mid = (n - 1) / 2, step = n > 1 ? Math.min(W * 0.62, (inner - W - 64) / (n - 1)) : 0, x0 = (inner - (W + step * (n - 1))) / 2, ang = Math.min(4, 22 / Math.max(n, 1));
    const fan = hand.map((t, i) => { const d = i - mid; return C.card(t, { cls: 'hp-card' + (up[i] ? ' up' : ''), noDesc: true, style: '--w:' + W + 'px;--x:' + (x0 + i * step).toFixed(1) + 'px;--r:' + (d * ang).toFixed(1) + 'deg;--y:' + (d * d * 1.6).toFixed(1) + 'px;z-index:' + (i + 1) }); }).join('');
    const chips = (h.table || []).map(p => '<span class="hp-chip' + (p.name === sh.pov ? ' me' : '') + (p.alive ? '' : ' out') + '">' + av(p.name, 'sm') + esc(p.name) + ' <b>' + (p.alive ? (p.name === sh.pov ? n : p.count) : '🐸') + '</b></span>').join('');
    return '<div class="hp"><div class="hp-head"><span class="brand">🧪 ' + L.game + '</span><span class="hp-me">' + av(sh.pov, 'sm') + esc(sh.pov) + '</span></div>' +
      '<div class="hp-chips">' + chips + '</div>' +
      (sh.banner ? '<div class="hp-banner">👉 ' + logLine(sh.banner) + '</div>' : '') +
      '<div class="hp-deck">' + C.back('hp-back') + tb('hl.inDeck', { n: h.deck }) + '</div>' +
      '<div class="hp-fan">' + (n ? fan : '<p class="hint center">' + tb('hl.noCards') + '</p>') + '</div></div>';
  }
  // The highlight slaps down once: later re-renders pick the animation up where it is, and leave it still once it has landed.
  const hlShown = {};
  function hlStyle(h) {
    const k = (h.turnNo || 0) + ':' + JSON.stringify(h.text || ''), t = hlShown[k] || (hlShown[k] = Date.now()), el = Date.now() - t;
    return ' style="' + (el > 1100 ? 'animation:none' : 'animation-delay:' + (300 - el) + 'ms') + '"';
  }
  function highlightHTML(h) {
    if (!h) return '';
    const st = hlStyle(h);
    if (!h.shot) return '<figure class="hl2"' + st + '><div class="hl-tape">' + t('hl.tape') + '</div><figcaption>' + logLine(h.text) + '</figcaption></figure>';
    return '<figure class="hl2"' + st + '><div class="hl-tape">' + t('hl.tape') + '</div><div class="hl2-row">' +
      '<button class="hl-thumb" data-hl-zoom title="' + t('hl.seeBig') + '" aria-label="' + t('hl.seeBig') + '">' + hlPhoneHTML(h) + '<i class="hl-zoom-ico" aria-hidden="true">⤢</i></button>' +
      '<figcaption><b>' + logLine(h.text) + '</b><small>' + tb('hl.phoneLeft', { name: h.shot.pov, n: h.deck }) + '</small></figcaption></div></figure>';
  }
  // Tap the highlight screenshot (phone or TV) to see it full size; tap again to close.
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-hl-zoom]'), lb = document.getElementById('hl-lb');
    if (lb && (e.target === lb || e.target.closest('#hl-lb'))) { lb.remove(); return; }
    if (!t) return;
    const box = document.createElement('div');
    box.id = 'hl-lb'; box.className = 'hl-lb';
    box.innerHTML = '<div class="hl-lb-in">' + t.querySelector('.hp').outerHTML + '<p>' + (t.closest('.hl2').querySelector('figcaption b') || {}).innerHTML + '</p></div>';
    document.body.appendChild(box);
  });
  // A small pile of card backs: how many cards someone holds, at a glance.
  const miniStack = n => '<i class="mini-stack" style="--n:' + Math.min(n, 12) + '" title="' + tb('cards', { n }) + '">' + Array.from({ length: Math.min(n, 12) }, () => '<i></i>').join('') + '</i>';

  function toast(html, ms) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = paint(html);
    $toasts.appendChild(el);
    setTimeout(() => el.classList.add('out'), ms || 2600);
    setTimeout(() => el.remove(), (ms || 2600) + 400);
    while ($toasts.children.length > 4) $toasts.firstChild.remove();
  }

  /* ---------------- sound kit: everything synthesized with WebAudio (no files) ---------------- */
  const Sound = (function () {
    let ctx = null, master = null, on = load('bragsly-sound') !== false, vol = 1;
    function ac() {
      if (!ctx) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
        ctx = new A(); master = ctx.createGain(); master.gain.value = 0.9 * vol; master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    const unlocked = () => !!ctx && ctx.state === 'running';
    // primitives -------------------------------------------------------------
    function tone(f, t0, dur, o) {
      o = o || {}; const c = ctx, t = c.currentTime + t0;
      const osc = c.createOscillator(), g = c.createGain();
      osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.slide || dur));
      if (o.detune) osc.detune.value = o.detune;
      const v = (o.vol == null ? 0.2 : o.vol), a = o.attack || 0.005;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(o.dest || master); osc.start(t); osc.stop(t + dur + 0.05);
    }
    function noise(t0, dur, o) {
      o = o || {}; const c = ctx, t = c.currentTime + t0;
      const len = Math.max(1, Math.floor(c.sampleRate * dur)), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = buf; f.type = o.filter || 'bandpass'; f.Q.value = o.q || 1;
      f.frequency.setValueAtTime(o.f || 2000, t); if (o.fTo) f.frequency.exponentialRampToValueAtTime(o.fTo, t + dur);
      const v = o.vol == null ? 0.3 : o.vol;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.004));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(o.dest || master); src.start(t); src.stop(t + dur + 0.05);
    }
    const bell = (f, t0, v) => { tone(f, t0, 1.2, { vol: v || 0.15 }); tone(f * 2.76, t0, 0.5, { vol: (v || 0.15) * 0.35 }); tone(f * 5.4, t0, 0.25, { vol: (v || 0.15) * 0.15 }); };
    const crackle = (t0, n, spread) => { for (let i = 0; i < n; i++) noise(t0 + Math.random() * spread, 0.03 + Math.random() * 0.04, { f: 2500 + Math.random() * 5000, q: 3, vol: 0.12 + Math.random() * 0.15 }); };
    const whoosh = (t0, up) => noise(t0, 0.35, { f: up ? 400 : 3000, fTo: up ? 3000 : 400, q: 2, vol: 0.35, attack: 0.08 });
    const boom = (t0, big) => {
      tone(big ? 70 : 90, t0, big ? 2.2 : 1.4, { to: 28, vol: 0.9, slide: big ? 1.6 : 1.0 });
      noise(t0, big ? 2.4 : 1.5, { filter: 'lowpass', f: big ? 1400 : 1000, fTo: 60, q: 0.5, vol: 1.0 });
      crackle(t0 + 0.15, big ? 40 : 18, big ? 2 : 1.2);
    };
    // the library ----------------------------------------------------------
    const LIB = { // every sound is a key, so a game names it (games/<id>/ui.js call Arena.sfx('<key>'))
      splat: () => { noise(0, 0.18, { filter: 'lowpass', f: 900, fTo: 120, q: 0.7, vol: 0.8 }); tone(160, 0, 0.12, { type: 'sine', to: 60, vol: 0.18 }); for (let i = 0; i < 4; i++) noise(0.05 + i * 0.03, 0.04, { f: 1800 + i * 500, q: 2, vol: 0.12 }); }, // a wet tomato
      laugh: () => { for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) { const f = 300 + k * 90 + Math.random() * 40; tone(f, k * 0.04 + i * 0.13, 0.08, { type: 'sawtooth', to: f * 0.8, vol: 0.035 }); } noise(0, 0.8, { f: 1200, q: 0.6, vol: 0.12, attack: 0.1 }); }, // a small crowd laugh
      flick: () => { noise(0, 0.07, { f: 3500, q: 1.5, vol: 0.35 }); tone(880, 0, 0.12, { type: 'triangle', vol: 0.08 }); },
      draw: () => noise(0, 0.22, { f: 1200, fTo: 3500, q: 1.2, vol: 0.25, attack: 0.05 }),
      turn: () => { tone(784, 0, 0.35, { type: 'triangle', vol: 0.12 }); tone(1047, 0.12, 0.5, { type: 'triangle', vol: 0.12 }); },
      yourturn: () => { [659, 880, 1175].forEach((f, i) => tone(f, i * 0.1, 0.45, { type: 'triangle', vol: 0.18 })); },
      start: () => { tone(110, 0, 3, { vol: 0.5 }); tone(220.5, 0, 2.2, { vol: 0.2 }); tone(331, 0, 1.4, { vol: 0.1 }); noise(0, 0.15, { filter: 'lowpass', f: 600, vol: 0.4 }); },
      nope: () => { tone(155, 0, 0.45, { type: 'square', vol: 0.16 }); tone(160, 0, 0.45, { type: 'sawtooth', vol: 0.1 }); noise(0, 0.08, { filter: 'lowpass', f: 300, vol: 0.7 }); },
      blocked: () => { [392, 370, 349].forEach((f, i) => tone(f, i * 0.28, 0.3, { type: 'sawtooth', vol: 0.09 })); tone(330, 0.84, 0.9, { type: 'sawtooth', to: 300, vol: 0.09 }); },
      attack: () => { whoosh(0, true); tone(98, 0.25, 0.3, { vol: 0.5 }); tone(98, 0.5, 0.45, { vol: 0.5 }); },
      targeted: () => { bell(1319, 0, 0.12); whoosh(0.12, true); tone(98, 0.4, 0.5, { vol: 0.5 }); },
      skip: () => { tone(330, 0, 0.9, { to: 196, vol: 0.12, attack: 0.15 }); tone(392, 0.9, 0.8, { to: 262, vol: 0.08, attack: 0.2 }); },
      reverse: () => { tone(1200, 0, 0.35, { type: 'sawtooth', to: 200, vol: 0.07 }); tone(200, 0.35, 0.35, { type: 'sawtooth', to: 1200, vol: 0.07 }); noise(0, 0.7, { f: 1500, q: 4, vol: 0.08 }); },
      bottom: () => { tone(1400, 0, 0.6, { to: 300, vol: 0.12 }); noise(0.5, 0.15, { f: 800, vol: 0.2 }); },
      shuffle: () => { for (let i = 0; i < 22; i++) noise(i * 0.028, 0.025, { f: 3000 + Math.random() * 2000, q: 2, vol: 0.18 }); },
      peek: () => { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.08, 0.8, { vol: 0.06 })); },
      alter: () => { [2637, 2093, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.08, 0.7, { vol: 0.06 })); whoosh(0.2, false); },
      favor: () => { bell(1568, 0, 0.12); bell(2093, 0.1, 0.1); },
      give: () => { bell(2093, 0, 0.1); bell(2637, 0.08, 0.1); noise(0, 0.15, { f: 6000, vol: 0.06 }); },
      steal: () => { whoosh(0, true); tone(660, 0.25, 0.2, { type: 'triangle', vol: 0.1 }); },
      miss: () => { tone(220, 0, 0.5, { to: 110, type: 'triangle', vol: 0.18 }); },
      // Boom Brew: a Boom Potion fizzes in your hand, a Cork pops in, the cauldron blows, a frog croaks
      fizz: () => { for (let i = 0; i < 16; i++) { const t = i * 0.075 + Math.random() * 0.04; tone(300 + Math.random() * 500, t, 0.09, { to: 900 + Math.random() * 700, type: 'sine', vol: 0.07 }); } noise(0, 1.3, { f: 900, fTo: 2500, q: 2, vol: 0.08, attack: 0.2 }); [440, 415, 440, 415].forEach((f, i) => tone(f, i * 0.28, 0.22, { type: 'triangle', vol: 0.06 })); },
      saved: () => { tone(700, 0, 0.07, { to: 180, vol: 0.35 }); noise(0, 0.06, { f: 1800, q: 1.2, vol: 0.5 }); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25 + i * 0.08, 0.4, { type: 'triangle', vol: 0.13 })); },
      explode: () => boom(0, false),
      croak: () => { [0, 0.22].forEach(t => { tone(140, t, 0.16, { to: 95, type: 'sawtooth', vol: 0.16 }); tone(280, t, 0.12, { to: 190, type: 'square', vol: 0.04 }); noise(t, 0.14, { f: 600, q: 5, vol: 0.12 }); }); },
      erupt: () => { tone(80, 0, 1.0, { to: 160, type: 'sawtooth', vol: 0.14, attack: 0.2 }); for (let i = 0; i < 20; i++) tone(200 + Math.random() * 600, Math.random() * 0.9, 0.1, { to: 1200, type: 'sine', vol: 0.06 }); bell(1760, 0.95, 0.1); },
      megaPlaced: () => { tone(73, 0, 1.6, { type: 'sawtooth', vol: 0.12, attack: 0.3 }); tone(110, 0, 1.6, { vol: 0.15, attack: 0.3 }); bell(880, 0.2, 0.12); },
      megaBoom: () => { tone(120, 0, 0.6, { to: 400, type: 'sawtooth', vol: 0.12 }); boom(0.6, true); },
      hide: () => { [784, 659, 523, 392].forEach((f, i) => tone(f, i * 0.14, 0.12, { type: 'triangle', vol: 0.1 })); },
      kick: () => { noise(0, 0.25, { filter: 'lowpass', f: 400, vol: 0.6 }); tone(80, 0, 0.3, { vol: 0.4 }); },
      win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.5, { type: 'triangle', vol: 0.16 })); [523, 659, 784, 1047].forEach(f => tone(f, 0.6, 1.8, { type: 'triangle', vol: 0.1 })); crackle(0.7, 50, 2.5); },
      // table sounds: cards on felt, clay chips, knocks
      snap: () => { noise(0, 0.06, { f: 1800, q: 0.7, vol: 0.75 }); tone(170, 0, 0.09, { to: 80, vol: 0.35 }); },
      deal: () => { for (let i = 0; i < 4; i++) { noise(i * 0.1, 0.05, { f: 1600 + i * 120, q: 0.8, vol: 0.55 }); tone(150, i * 0.1, 0.07, { to: 80, vol: 0.2 }); } },
      flip: () => { noise(0, 0.08, { f: 2600, fTo: 1200, q: 1.2, vol: 0.5 }); tone(700, 0.02, 0.06, { type: 'triangle', vol: 0.08 }); },
      chip: () => { [0, 0.06].forEach((t, i) => { noise(t, 0.035, { f: 4200 - i * 500, q: 5, vol: 0.6 }); tone(2400 - i * 300, t, 0.07, { type: 'triangle', vol: 0.12 }); }); },
      chips: () => { for (let i = 0; i < 5; i++) { const t = i * 0.045 + Math.random() * 0.02; noise(t, 0.03, { f: 3600 + Math.random() * 1400, q: 5, vol: 0.5 }); tone(2000 + Math.random() * 900, t, 0.06, { type: 'triangle', vol: 0.09 }); } },
      chipsWin: () => { for (let i = 0; i < 16; i++) { const t = i * 0.05 + Math.random() * 0.03; noise(t, 0.03, { f: 3400 + Math.random() * 1800, q: 5, vol: 0.45 }); tone(1900 + Math.random() * 1100, t, 0.06, { type: 'triangle', vol: 0.08 }); } [784, 988, 1175].forEach((f, i) => tone(f, 0.55 + i * 0.09, 0.5, { type: 'triangle', vol: 0.12 })); },
      knock: () => { [0, 0.14].forEach(t => { tone(130, t, 0.1, { to: 70, vol: 0.55 }); noise(t, 0.05, { filter: 'lowpass', f: 600, vol: 0.6 }); }); },
      thump: () => { tone(110, 0, 0.25, { to: 55, vol: 0.7 }); noise(0, 0.12, { filter: 'lowpass', f: 500, vol: 0.7 }); },
      shout: () => { [392, 494, 587].forEach(f => tone(f, 0, 0.45, { type: 'sawtooth', to: f * 1.12, slide: 0.2, vol: 0.09 })); tone(784, 0.05, 0.4, { type: 'square', vol: 0.05 }); },
      // a gong (round starts)
      gong: () => { tone(110, 0, 2.4, { vol: 0.4 }); tone(220.5, 0, 1.8, { vol: 0.18 }); tone(331, 0, 1.2, { vol: 0.1 }); tone(497, 0, 0.8, { vol: 0.06 }); noise(0, 0.08, { filter: 'lowpass', f: 400, vol: 0.5 }); },
      tick: () => tone(1800, 0, 0.04, { type: 'square', vol: 0.03 }),
      blip: () => tone(1200, 0, 0.08, { type: 'triangle', vol: 0.08 }),
      ghost: () => { tone(440, 0, 1.6, { to: 330, vol: 0.08, attack: 0.4, detune: 12 }); tone(660, 0.2, 1.4, { to: 495, vol: 0.05, attack: 0.4 }); noise(0, 1.4, { f: 900, fTo: 300, q: 6, vol: 0.05, attack: 0.5 }); },
      boing: () => { tone(180, 0, 0.5, { to: 520, slide: 0.08, type: 'triangle', vol: 0.18 }); tone(520, 0.08, 0.4, { to: 260, type: 'triangle', vol: 0.1 }); },
      // dice rattling in a cup, coins, a burst of party poppers
      rattle: () => { for (let i = 0; i < 14; i++) { const t = i * 0.075 + Math.random() * 0.03; noise(t, 0.035, { f: 2200 + Math.random() * 1600, q: 4, vol: 0.4 }); tone(1300 + Math.random() * 900, t, 0.05, { type: 'triangle', vol: 0.07 }); if (i % 3 === 0) tone(180, t, 0.08, { to: 90, vol: 0.25 }); } },
      coin: () => { tone(2637, 0, 0.25, { type: 'triangle', vol: 0.1 }); tone(3951, 0.01, 0.18, { vol: 0.05 }); noise(0, 0.03, { f: 5000, q: 4, vol: 0.3 }); },
      poppers: () => { for (let i = 0; i < 9; i++) { const t = i * 0.11 + Math.random() * 0.05; noise(t, 0.05, { f: 1400 + Math.random() * 1800, q: 0.8, vol: 0.5 }); tone(500 + Math.random() * 300, t, 0.08, { to: 200, vol: 0.12 }); } crackle(0.15, 30, 1.4); [784, 988, 1175].forEach((f, i) => tone(f, 0.3 + i * 0.09, 0.5, { type: 'triangle', vol: 0.1 })); },
    };
    // a tense underscore for a cutscene: drone + heartbeat + a creeping minor ostinato, swelling, then fading out.
    // Goes straight to the speakers (not the shared sfx master, whose level each sfx call resets). Returns stop().
    function score(sec, v) {
      if (!on) return () => {};
      try {
        const c = ac(); if (!c) return () => {};
        const out = c.createGain(), lp = c.createBiquadFilter(), t0 = c.currentTime, end = Math.max(3, sec || 16), V = v == null ? 1 : v;
        lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t0); lp.frequency.exponentialRampToValueAtTime(3500, t0 + end * 0.8);
        out.gain.setValueAtTime(0.0001, t0); out.gain.exponentialRampToValueAtTime(0.55 * V, t0 + 1.2);
        out.gain.setValueAtTime(0.55 * V, t0 + end - 1.2); out.gain.exponentialRampToValueAtTime(0.0001, t0 + end);
        lp.connect(out); out.connect(c.destination);
        const o = x => Object.assign({ dest: lp }, x), beat = 60 / 128, q = beat / 2;
        tone(55, 0, end, o({ type: 'sawtooth', vol: 0.1, attack: 1.5 })); tone(55.4, 0, end, o({ type: 'sawtooth', vol: 0.08, attack: 1.5 })); tone(82.4, end * 0.5, end * 0.5, o({ type: 'sawtooth', vol: 0.05, attack: 2 }));
        const riff = [110, 110, 131, 110, 156, 110, 165, 131], lift = [1, 1, 1.0595, 1.0595, 1.1225, 1.1892];
        for (let i = 0, t = 0; t < end - 0.4; i++, t = i * q) {
          const bar = Math.floor(i / 16), f = riff[i % 8] * lift[Math.min(bar, lift.length - 1)];
          tone(f, t, 0.16, o({ type: 'triangle', vol: 0.12 })); tone(f * 2, t, 0.08, o({ type: 'square', vol: 0.02 }));
          if (i % 2 === 0) { tone(62, t, 0.16, o({ to: 38, vol: 0.5 })); if (i % 4 === 0) tone(58, t + 0.16, 0.14, o({ to: 36, vol: 0.32 })); }
          if (i % 16 === 8 && t > 2) noise(t, 0.4, o({ f: 6000, fTo: 1500, q: 1, vol: 0.06, attack: 0.3 }));
        }
        let stopped = false;
        return () => { if (stopped) return; stopped = true; const n = c.currentTime; out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), n); out.gain.exponentialRampToValueAtTime(0.0001, n + 0.6); setTimeout(() => out.disconnect(), 800); };
      } catch (e) { return () => {}; }
    }
    LIB.crackers = LIB.poppers; // the older name some games still call
    function play(name, v) {
      if (!on || !LIB[name]) return;
      try { if (!ac()) return; const old = vol; vol = v || 1; master.gain.value = 0.9 * vol; LIB[name](); vol = old; } catch (e) { /* no audio */ }
    }
    function toggle() { on = !on; store('bragsly-sound', on); if (on) { ac(); LIB.blip(); } return on; }
    // any tap unlocks audio (browsers require a gesture)
    ['pointerdown', 'keydown'].forEach(evn => document.addEventListener(evn, () => { if (on) ac(); }, { passive: true }));
    function unlock() { if (ac()) setTimeout(() => LIB.yourturn(), 150); }
    // recorded clips (voice lines): fetched once, decoded, played through the same unlocked context as the synth sounds
    const clips = {};
    function clip(url, v) {
      if (!on) return;
      try {
        const c = ac(); if (!c) return;
        const go = buf => { const src = c.createBufferSource(), g = c.createGain(); src.buffer = buf; g.gain.value = v == null ? 1 : v; src.connect(g); g.connect(c.destination); src.start(); };
        if (clips[url] instanceof AudioBuffer) return go(clips[url]);
        if (!clips[url]) clips[url] = fetch(url).then(r => r.arrayBuffer()).then(b => new Promise((res, rej) => c.decodeAudioData(b, res, rej))).then(buf => (clips[url] = buf)).catch(() => { delete clips[url]; });
        clips[url].then && clips[url].then(buf => buf && go(buf));
      } catch (e) { /* no audio */ }
    }
    const preload = url => { try { const c = ac(); if (!c || clips[url]) return; clips[url] = fetch(url).then(r => r.arrayBuffer()).then(b => new Promise((res, rej) => c.decodeAudioData(b, res, rej))).then(buf => (clips[url] = buf)).catch(() => { delete clips[url]; }); } catch (e) { /* none */ } };
    return { play, score, toggle, unlock, clip, preload, isOn: () => on, unlocked };
  })();
  const sfx = Sound.play;
  const clip = Sound.clip, preloadClip = Sound.preload, score = Sound.score;

  /* ---------------- shared bits ---------------- */
  function rulesHTML() {
    return '<ol class="rules">' + ['r1', 'r2', 'r3', 'r4', 'r5'].map(k => '<li>' + tb('rules.' + k) + '</li>').join('') + '<li>' + tb('rules.r6') + ' ' + icon('trophy') + '</li></ol>';
  }
  // The rules in six tiles: a picture and a few words each (landing page and phone lobby).
  function rulesTilesHTML() {
    const tile = (img, k) => '<li>' + img + '<span>' + tb('tiles.' + k) + '</span></li>';
    return '<ol class="rule-tiles">' + tile(sym('snatch'), 't1') + tile(C.art('bomb'), 't2') + tile(C.art('defuse'), 't3') +
      tile(sym('stop'), 't4') + tile(sym('handshake'), 't5') + tile(icon('trophy'), 't6') + '</ol>';
  }
  function guideHTML(list) {
    return '<div class="guide">' + (list || C.ORDER).map(t => C.card(t)).join('') + '</div>';
  }

  // Seating order: turns go round the table in this order (top → bottom → back to top).
  function seatsHTML(v, act) {
    if (GAMES[gameOf(v)].noSeats) return ''; // seat order does nothing in this game (meta.noSeats)
    const seats = v.seats || [];
    if (seats.length < 2) return '';
    return '<div class="seats-box"><h3>🪑 ' + t('seats.title') + '</h3><p class="hint">' + t('seats.hint') + '</p>' +
      '<ol class="seat-list">' + seats.map((n, i) =>
        '<li>' + av(n, 'sm') + '<b>' + esc(n) + '</b>' +
        '<button class="mini-btn" ' + act + '="seat" data-arg="' + n + '|-1"' + (i ? '' : ' disabled') + ' title="' + t('seats.up') + '">▲</button>' +
        '<button class="mini-btn" ' + act + '="seat" data-arg="' + n + '|1"' + (i < seats.length - 1 ? '' : ' disabled') + ' title="' + t('seats.down') + '">▼</button></li>').join('') +
      '</ol><button class="btn ghost sm" ' + act + '="seats-shuffle">🔀 ' + t('seats.random') + '</button></div>';
  }
  // Classic is always in; each pack is an opt-in extra.
  function packsHTML(v, act) {
    const p = v.packs || { mega: v.expansion };
    const b = (k, label) => '<button class="seg' + (p[k] ? ' on' : '') + '" ' + act + '="pack" data-arg="' + k + '|' + (p[k] ? 0 : 1) + '">' + (p[k] ? '✓ ' : '+ ') + label + '</button>';
    return '<div class="exp-pick"><span>' + tb('packs.cards') + '</span>' + b('mega', L.packMega + ' 🌋') + b('charms', L.packCharms + ' 🍀') + '</div>';
  }
  function ghostRulesHTML() {
    const gr = (k, name, line) => '<li><span class="gr-i">' + C.power(k) + '</span> <span class="gr-t"><b>' + name + '</b><span class="gr-d">' + line + '</span></span></li>';
    return '<div class="ghost-rules"><h4>🐸 ' + tb('frogRules.title') + '</h4><p>' + tb('frogRules.intro') + '</p><ul>' +
      gr('peek', tb('power.peek'), tb('frogRules.peek')) + gr('bomb', L.ghostBomb, tb('frogRules.bomb')) +
      gr('shuffle', tb('power.stir'), tb('frogRules.stir')) + gr('gift', L.ghostGift, tb('frogRules.gift')) + '</ul>' +
      '<p class="hint">' + tb('frogRules.hint') + '</p></div>';
  }
  // Every card, grouped by pack, so newcomers can learn while they wait.
  function libraryHTML(packs, open) {
    packs = packs || {};
    const sec = (title, sub, list, on) => '<details class="lib-sec' + (on ? ' on' : '') + '"' + (open && on ? ' open' : '') + '><summary><b>' + title + '</b>' +
      '<span class="lib-tag">' + (on ? '✅ ' + tb('lib.in') : tb('lib.out')) + '</span><small>' + sub + '</small></summary>' + guideHTML(list) + '</details>';
    return '<div class="library"><h3>📚 ' + tb('lib.title') + '</h3>' +
      sec(tb('lib.classic'), tb('lib.classicSub'), C.BASE_ORDER, true) +
      sec(L.packMega + ' 🌋', tb('lib.megaSub'), C.EXP_ORDER, !!packs.mega) +
      sec(L.packCharms + ' 🍀', tb('lib.charmsSub'), C.CHARMS_ORDER, !!packs.charms) +
      '<details class="lib-sec on"><summary><b>🐸 ' + tb('lib.frogs') + '</b><span class="lib-tag">✅ ' + tb('lib.always') + '</span><small>' + tb('lib.frogsSub') + '</small></summary>' + ghostRulesHTML() + '</details></div>';
  }

  function danger(v) {
    if (!v.deckCount) return 0;
    if (v.megaPos === 0) return 100;
    return Math.round(100 * (v.lethal != null ? v.lethal : v.bombs) / v.deckCount);
  }
  /* The TV's boom meter is a cauldron: the higher the boom odds, the harder it bubbles (level 0–4, thresholds 12/25/50%,
     100% when the Big Cauldron is face-up on top). Bubbles are placed deterministically so morph() keeps them steady. */
  const cauldronLvl = (d, megaTop) => megaTop || d >= 100 ? 4 : d >= 50 ? 3 : d >= 25 ? 2 : d >= 12 ? 1 : 0;
  function cauldronHTML(d, megaTop) {
    const lvl = cauldronLvl(d, megaTop);
    const n = 6 + lvl * 3;
    let bubs = '';
    for (let i = 0; i < n; i++) {
      const x = 12 + ((i * 37) % 76), s = 6 + ((i * 13) % 9), dl = ((i * 0.37) % 2.2).toFixed(2);
      bubs += '<i style="--x:' + x + '%;--s:' + s + 'px;--dl:' + dl + 's"></i>';
    }
    return '<div class="cauldron lvl-' + lvl + '" style="--heat:' + Math.min(100, d) + '" aria-hidden="true">' +
      '<div class="cd-steam"><span></span><span></span><span></span></div>' +
      '<div class="cd-bubs">' + bubs + '</div>' +
      // the pot keeps its copper; only the brew changes colour (a cut-out of the painted brew laid over it), and from level 3
      // the same painted brew boils over the rim
      '<div class="cd-pot">' + C.extra('cauldron', '🫕', 'cd-img') +
        (lvl ? '<img class="cd-brew" src="art/brew/cauldron-brew-' + lvl + '.webp?v=3" alt="" draggable="false" onerror="this.remove()">' : '') +
        (lvl >= 3 ? '<img class="cd-over" src="art/brew/cauldron-over-' + lvl + '.webp?v=3" alt="" draggable="false" onerror="this.remove()">' : '') + '</div></div>';
  }
  // ordinals come from the table: 'ord' with CLDR ordinal forms (en: one 1st, two 2nd, few 3rd, other 4th)
  let ordRules = null;
  const ordinal = n => { let f = 'other'; try { ordRules = ordRules || new Intl.PluralRules(I18N.lang, { type: 'ordinal' }); f = ordRules.select(n); } catch (e) { /* old browser */ } return t('ord.' + f, { n }); };
  // The deck as a stack (top card last). A face-up Big Cauldron shows at its real place, sticking out so everyone sees it;
  // one deeper than the drawn cards sits at the bottom of the stack.
  function deckCards(v) {
    const n = Math.min(v.deckCount, 10), at = v.megaPos >= 0 ? Math.max(0, n - 1 - v.megaPos) : -1;
    return Array.from({ length: n }, (_, i) => i === at ? C.card('mega', { cls: 'deck few-card mega-up' + (v.megaPos === 0 ? ' on-top' : ''), style: '--i:' + i, noDesc: true }) : C.back('deck few-card" style="--i:' + i)).join('');
  }
  function megaWhere(v) {
    if (v.megaPos == null || v.megaPos < 0) return '';
    if (v.megaPos === 0) return tb('mega.onTop');
    if (v.megaPos === v.deckCount - 1) return tb('mega.atBottom');
    return tb('mega.fromTop', { nth: ordinal(v.megaPos + 1) });
  }
  function deckLine(v) {
    return tb('deck.line', { n: v.deckCount, title: L.bombs, bombs: v.bombs, mega: v.megaIn ? ' + 🌋' : '', pct: danger(v) });
  }
  function describePending(pd) {
    const o = { by: pd.by, target: pd.target, cards: pd.card && (pd.kind === 'pair' || pd.kind === 'triple') ? tb('plural.' + pd.card) : '', card: pd.card ? L[pd.card] : '' };
    if (pd.kind === 'triple') o.what = pd.named ? L[pd.named] : tb('pend.secret');
    return tb({ five: 'pend.five', pair: 'pend.pair', triple: 'pend.triple', favor: 'pend.favor', targeted: 'pend.targeted', mark: 'pend.mark', blind: 'pend.blind' }[pd.kind] || 'pend.plays', o);
  }
  // Instant cards are already working; Not Today undoes them.
  function instantLine(pd) {
    if (!pd.instant) return '';
    return pd.nopes % 2 ? '<div class="instant undone">' + tb('instant.back') + '</div>' : '<div class="instant">' + tb('instant.undo') + '</div>';
  }
  // A row of face-down cards (or the owner's own faces), with the one being reached for pulled up.
  function pickFan(n, lifted, opts) {
    opts = opts || {};
    let h = '<div class="pick-fan' + (opts.big ? ' big' : '') + '">';
    for (let i = 0; i < n; i++) {
      const face = opts.cards ? C.card(opts.cards[i].t, { noDesc: true, cls: 'pf-face' }) : C.back();
      h += '<div class="pf' + (lifted === i ? ' up' : '') + '" style="--i:' + i + ';--n:' + n + '"' + (opts.click ? ' data-act="pk" data-i="' + i + '"' : '') + '>' + face + '</div>';
    }
    return h + '</div>';
  }
  function describePrompt(pr) {
    const k = { favor: 'prompt.favor', arrange: 'prompt.arrange', pick: 'prompt.pick', mega: 'prompt.mega', alter: pr.n > 3 ? 'prompt.alterN' : 'prompt.alter', dig: 'prompt.dig', garbage: 'prompt.garbage' }[pr.kind] || 'prompt.hide';
    return tb(k, { from: pr.from, to: pr.to, player: pr.player, n: pr.n, waiting: (pr.waiting || []).join(', ') });
  }
  /* The clock (NAM-NGU D12): one chip on the thing that happens at zero.
     A.clock({ end, total, zero, scope: 'turn' | 'all' | 'round', who, done, of, tv, ring, pending, wait })
     - phone: returns the chip (plus the ring when ring: true, for a .btn host). Put it as the host's FIRST child and give the
       host the class "timed" (A.clockHost(cls) does both class names). wait: true on a wait slot (fades out at zero).
       pending: my action is still open, so the last 5 s widen the chip to say what happens at zero ("Votes lock · 4s").
     - tv: returns the clock plate, for the reserved bottom-centre slot: A.tvClock(o) gives the whole slot (empty when o is null).
     The label is always the outcome at zero (zero: a t() string), never a name; on the TV the scope adds who / progress.
     The pie, the ring and the plate's bar are one CSS animation started "elapsed ago" (a negative delay), keyed by the clock
     (data-key / data-keep): morph() keeps them while the clock is the same, and a new clock is a new element. The 250 ms ticker
     keeps the seconds, the last-5-seconds state and the zero state fresh. */
  const clockKey = (end, total) => Math.round(end / 1000) + ':' + total;
  const secsOf = end => Math.max(0, Math.ceil((end - Date.now()) / 1000));
  const anim = (end, total) => { const left = Math.max(0, Math.min(total, end - Date.now())), k = clockKey(end, total);
    return ' data-key="' + k + '" data-keep="' + k + '" style="animation-duration:' + total + 'ms;animation-delay:-' + (total - left) + 'ms"'; };
  function clock(o) {
    if (!o || o.end == null || !o.total) return '';
    // o.urgentAt: ms left when the clock turns red and widens (default 5000); a 3 s stage passes 1500 so it isn't red from the start
    const ua = o.urgentAt != null ? +o.urgentAt : 5000, du = ua !== 5000 ? ' data-urgent="' + ua + '"' : '';
    const n = secsOf(o.end), st = o.end - Date.now() <= ua ? (n === 0 ? ' urgent zero' : ' urgent') : '', zero = o.zero || '';
    if (o.tv) {
      const lab = o.scope === 'turn' && o.who ? t('clock.turn', { who: o.who, zero }) : o.scope === 'all' && o.of ? t('clock.all', { zero, done: o.done || 0, of: o.of }) : zero;
      return '<div class="tvc-plate' + st + '" role="timer" data-clock="tv"><span class="tvc-l" data-fit>' + lab + '</span><span class="tvc-bar"><i' + anim(o.end, o.total) + '></i></span>' +
        '<b class="tvc-s" data-end="' + o.end + '"' + du + '>' + n + 's</b></div>';
    }
    return (o.ring ? '<i class="tring" aria-hidden="true"' + anim(o.end, o.total) + '></i>' : '') +
      '<span class="cchip' + (o.pending ? ' pend' : '') + (o.wait ? ' wait' : '') + st + '" role="timer" aria-label="' + esc(zero) + '" data-clock="phone">' +
      '<i class="cc-pie" aria-hidden="true"' + anim(o.end, o.total) + '></i>' + (zero && o.pending ? '<span class="cc-z">' + zero + ' ·</span>' : '') +
      '<b class="cc-s" data-end="' + o.end + '"' + du + '>' + n + 's</b></span>';
  }
  // the TV's reserved clock slot (bottom centre): it keeps its place when there is no clock
  const tvClock = o => '<div class="tv-clock">' + (o ? clock(Object.assign({ tv: true }, o)) : '') + '</div>';
  let clockWarned = false;
  setInterval(() => {
    document.querySelectorAll('[data-end]').forEach(el => {
      const n = secsOf(+el.dataset.end), urgent = +el.dataset.end - Date.now() <= (el.dataset.urgent ? +el.dataset.urgent : 5000), zero = n === 0;
      if (el.textContent !== n + 's') el.textContent = n + 's';
      const box = el.closest('.cchip, .tvc-plate') || el;
      box.classList.toggle('urgent', urgent); box.classList.toggle('zero', zero);
      const host = el.closest('.timed'); if (host) { host.classList.toggle('urgent', urgent); host.classList.toggle('zero', zero); }
    });
    // one clock per screen (D12): say so in development when two show at once
    if (!clockWarned && /^(localhost|127\.)/.test(location.hostname)) {
      const shown = Array.from(document.querySelectorAll('[data-clock]')).filter(el => el.offsetParent !== null);
      if (shown.length > 1) { clockWarned = true; console.warn('D12: ' + shown.length + ' clocks on screen at once', shown); }
    }
  }, 250);
  // puts the clock on the first host in a row's html: a .btn.timed (the button zero presses: ring + chip), else the first
  // wait slot (chip). o = false/null: no clock. Games call A.clockIn(rowHtml, { end, total, zero, pending }).
  function clockIn(html, o) {
    if (!o || o.end == null || !o.total || !html) return html;
    let m = /<button\b[^>]*class="btn\b[^"]*\btimed\b[^"]*"[^>]*>/.exec(html);
    if (m) return html.slice(0, m.index + m[0].length) + clock(Object.assign({ ring: true }, o)) + html.slice(m.index + m[0].length);
    m = /<div class="pk-wait-row\b([^"]*)"([^>]*)>/.exec(html);
    if (m) return html.slice(0, m.index) + '<div class="pk-wait-row' + m[1] + ' timed"' + m[2] + '>' + clock(Object.assign({ wait: true }, o, { pending: false })) + html.slice(m.index + m[0].length);
    return html;
  }

  /* The games of Bragsly, from games/registry.js (each games/<id>/meta.js; name and blurb from its string table). Each room
     runs one; the lobby can switch. */
  const GAMES = {};
  window.GAME_LIST.forEach(k => { const m = window.GAME_META[k]; GAMES[k] = Object.assign({}, m, { name: t(k + '.name'), desc: t(k + '.desc'), players: m.players[0] + '–' + m.players[1] }); });
  const ORDER = window.GAME_LIST.slice(); // the order they are shown in
  // what the landing and the picker offer: the moulds (games/registry.js), unless there are none or the URL says ?all=1
  const CASTS_SHOWN = window.GAME_SHOWN_CASTS || {}; // e.g. Boom Brew, a cast of Spin Cycle, shown right after it
  const MOULD_IDS = Object.keys(window.GAME_MOULDS || {}).filter(k => GAMES[k]).reduce((a, k) => a.concat(k, Object.keys(CASTS_SHOWN).filter(c => CASTS_SHOWN[c] === k && GAMES[c])), []);
  const SHOWN = MOULD_IDS.length && !params.has('all') ? MOULD_IDS : ORDER;
  const gameOf = v => (v && GAMES[v.gameId] ? v.gameId : 'brew');
  /* Game modules with their own UI (Boom Brew's lives in this file). Each registers itself on window (meta.ui); data-act="<prefix>-…"
     clicks are routed to it (meta.prefix). */
  const MODS = () => { const o = {}; ORDER.forEach(k => { o[k] = GAMES[k].ui ? window[GAMES[k].ui] || null : null; }); return o; };
  const modOf = v => MODS()[gameOf(v)] || null;
  const prefixOf = p => { const m = MODS(); const k = Object.keys(m).find(g => m[g] && m[g].prefix === p); return k || ORDER.find(g => GAMES[g].prefix === p) || null; };
  /* Top left of every room screen: the Bragsly mark, a link back to the landing. In the waiting room it says the brand;
     during a game, the game's name. Mid-game the first tap only warns, the second leaves (a stray tap never drops you out). */
  const BUBS = '<span class="ar-bubs mini" aria-hidden="true"><b>★</b></span>';
  const brandHTML = (v, tv) => {
    const inGame = v && v.phase !== 'lobby' && v.gameId && GAMES[v.gameId], g = inGame ? GAMES[v.gameId] : null;
    return '<a class="brand-link" href="' + baseUrl() + '" data-home' + (v && v.phase === 'play' ? ' data-guard="1"' : '') + ' title="' + t('brand.home', { brand: BRAND }) + '">' + BUBS +
      '<span class="brand-txt">' + (g ? (!tv && g.short || g.name) : BRAND) + '</span></a>';
  };
  let homeArmed = 0;
  document.addEventListener('click', e => {
    const h = e.target.closest && e.target.closest('[data-home]'); if (!h) return;
    if (h.dataset.guard && Date.now() - homeArmed > 3000) { e.preventDefault(); homeArmed = Date.now(); toast(t('brand.again')); }
  }, true);
  const recentGames = () => (Array.isArray(load('bragsly-recent')) ? load('bragsly-recent') : []).filter(k => GAMES[k]);
  function markPlayed(k) { if (!GAMES[k]) return; store('bragsly-recent', [k].concat(recentGames().filter(x => x !== k)).slice(0, 6)); }
  // the room this device was last in, with its game: the landing offers it back ("Continue") for a few hours
  let lastNote = 0;
  function noteRoom(code, game, tv) { const o = load('bragsly-last') || {}; if (o.code === code && o.game === game && Date.now() - lastNote < 60000) return; lastNote = Date.now(); store('bragsly-last', { code, game: GAMES[game] ? game : (o.code === code ? o.game : null), tv: !!tv, t: Date.now() }); }
  const gRange = k => GAMES[k].players ? window.GAME_META[k].players : [1, 99];
  const fitOf = (k, n) => { if (!n) return ''; const r = gRange(k); return n < r[0] ? t('fit.needs', { n: r[0] }) : n > r[1] ? t('fit.max', { n: r[1] }) : ''; };
  // the game switcher in the lobby (any phone in the room, or the TV): every game, each saying whether it fits the people seated
  // a small crop of the game's cover (art/<id>/cover.webp); a missing one falls back to the game's emoji
  const gpCover = k => '<span class="gp-cov cover-' + k + '"><img src="art/' + k + '/cover.webp?v=' + (GAMES[k].cover || 1) + '" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'gp-ico\',textContent:\'' + GAMES[k].icon + '\'}))"></span>';
  function gamePickHTML(v, attr) {
    const cur = gameOf(v), n = (v.claims || []).length;
    const tile = k => { const fit = fitOf(k, n); return '<button class="gp-tile' + (k === cur ? ' on' : '') + (fit ? ' unfit' : '') + '" ' + attr + '="game" data-arg="' + k + '"' + (k === cur ? ' aria-pressed="true"' : '') + '>' +
      gpCover(k) + '<b>' + GAMES[k].name + '</b><small>' + (fit ? '<em>' + fit + '</em>' : t('players', { range: GAMES[k].players })) + '</small></button>'; };
    return '<div class="gp-wrap"><div class="game-pick">' + (SHOWN.includes(cur) ? SHOWN : SHOWN.concat(cur)).map(tile).join('') + '</div></div>';
  }
  // the phone waiting room's compact choice: the current game as one row (cover, name, fit) and Change, which opens the picker
  function gameCurHTML(v, open) {
    const k = gameOf(v), n = (v.claims || []).length; if (!GAMES[k]) return gamePickHTML(v, 'data-act');
    const fit = fitOf(k, n);
    return '<div class="gp-cur' + (open ? ' open' : '') + '">' + gpCover(k) + '<div class="gpc-t"><b data-fit>' + GAMES[k].name + '</b><small>' + (fit ? '<em>' + fit + '</em>' : t('players', { range: GAMES[k].players })) + '</small></div>' +
      '<button class="btn sm ghost" data-act="gpopen" aria-expanded="' + !!open + '">' + t(open ? 'lobby.changeDone' : 'lobby.change') + '</button></div>' + (open ? gamePickHTML(v, 'data-act') : '');
  }
  /* Desktop notifications: waiting in a room with the tab in the background, you hear about it when someone joins.
     The browser only asks for permission after a tap, so the waiting room has a button for it. */
  const canNotify = () => typeof Notification !== 'undefined' && window.isSecureContext !== false;
  const notifyOn = () => canNotify() && Notification.permission === 'granted' && load('bragsly-notify') !== false;
  function notifyBtn(attr) {
    if (!canNotify() || Notification.permission === 'denied') return '';
    const on = notifyOn();
    return '<button class="btn sm ' + (on ? '' : 'ghost') + ' notify-btn" ' + attr + '="notify">' + (on ? '🔔 ' + t('notify.on') : '🔕 ' + t('notify.ask')) + '</button>';
  }
  function toggleNotify(then) {
    if (!canNotify()) return;
    if (Notification.permission === 'granted') { store('bragsly-notify', !notifyOn()); then(); return; }
    Notification.requestPermission().then(p => { if (p === 'granted') { store('bragsly-notify', true); try { new Notification(BRAND, { body: t('notify.ok'), tag: 'ba-join' }); } catch (e) { /* ignore */ } } then(); });
  }
  function notifyJoins(prev, v, room) {
    if (!prev || !v || v.phase !== 'lobby' || prev.room !== v.room || !notifyOn() || !document.hidden) return;
    const was = (prev.claims || []).map(n => n.toLowerCase()), fresh = (v.claims || []).filter(n => was.indexOf(n.toLowerCase()) < 0 && n !== v.me);
    if (!fresh.length) return;
    try {
      const nt = new Notification(t('notify.joined', { names: fresh.join(', '), room }), { body: t('notify.count', { n: (v.claims || []).length }), tag: 'ba-join-' + room });
      nt.onclick = () => { window.focus(); nt.close(); };
    } catch (e) { /* some browsers only allow notifications from a service worker */ }
  }
  // The 💬 reactions button: the first slot of every phone button row (NAM-NGU D14), the same size everywhere
  const rxBtn = () => '<button class="rx-btn" data-act="react-open" title="' + t('rx.title') + '" aria-label="' + t('rx.title') + '"><span aria-hidden="true">💬</span></button>';
  // After a game: tapping takes this phone back to the waiting room; everyone else follows when the clock runs out.
  // …or taps Play again: the avatars of everyone who wants one more pile up on it; when all do, the next game starts by itself.
  function backBtn(v, rcv, big) {
    // status, not a control: the wait slot with its seconds badge
    if (v.startIn != null) return '<div class="again-row rxr">' + (v.me ? rxBtn() : '') + startSlot(v, rcv) + '</div>';
    const more = v.more || [], mine = more.indexOf(v.me) >= 0;
    const pile = more.length ? '<span class="more-pile">' + more.slice(0, 6).map(p => av(p, 'sm')).join('') + (more.length > 6 ? '<em>+' + (more.length - 6) + '</em>' : '') + '</span>' : '';
    return '<div class="again-row rxr">' + (v.me ? rxBtn() : '') +
      '<button class="btn ' + (big ? 'big ' : '') + 'ghost' + (v.lobbyIn != null ? ' timed' : '') + '" data-act="again">' + (v.lobbyIn != null ? clock({ end: rcv + v.lobbyIn, total: 30000, zero: t('clock.toRoom'), ring: true }) : '') + '<span class="more-l" data-fit>' + icon('again') + ' ' + t('end.back') + '</span></button>' +
      '<button class="btn ' + (big ? 'big ' : '') + 'more-btn' + (mine ? ' on' : '') + '" data-act="more">' + pile + '<span class="more-l" data-fit>' + (mine ? '✓ ' : icon('play') + ' ') + t('end.again') + '</span></button></div>';
  }
  // the 3 s countdown to a new game, over whatever screen this device shows
  // "New game starting": the wait slot with its chip (phone); on the big screen, the clock plate
  const startSlot = (v, rcv) => '<div class="pk-wait-row starting timed">' + clock({ end: rcv + v.startIn, total: v.startTotal || 3000, zero: t('clock.newGame'), wait: true }) + '<span>' + icon('play') + ' ' + t('end.starting') + '</span></div>';
  const startCountdown = (v, rcv) => v && v.startIn != null ? tvClock({ end: rcv + v.startIn, total: v.startTotal || 3000, zero: t('clock.newGame'), scope: 'round' }) : '';
  window.Arena = { BRAND, profile, backBtn, rxBtn, clock, tvClock, clockIn, icon, av, esc, sfx, score, clip, preloadClip, toast, paint, colorOf, XSVG, t };
  /* Table effects the game modules call through window.CardTable (each guards for it): confetti, a card slam, a shake. */
  const calmMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function fxShake(level, onMe) {
    level = Math.max(1, Math.min(3, level || 1));
    const el = document.querySelector('main, section');
    if (el && !calmMotion()) {
      const a = [0, 4, 8, 14][level], n = [0, 6, 8, 12][level], k = [];
      for (let i = 0; i <= n; i++) { const f = 1 - i / n, x = (i % 2 ? 1 : -1) * a * f, y = ((i * 7) % 3 - 1) * a * 0.5 * f; k.push({ transform: 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)' }); }
      el.animate(k, { duration: [0, 320, 460, 720][level], easing: 'ease-out' });
    }
    if (onMe || level >= 3) {
      const d = document.createElement('div'); d.className = 'ct-hit' + (onMe ? ' me' : ''); document.body.appendChild(d);
      d.animate([{ opacity: 0 }, { opacity: level >= 2 ? 1 : 0.6, offset: 0.15 }, { opacity: 0 }], { duration: 500 + level * 150, easing: 'ease-out' }).onfinish = () => d.remove();
    }
  }
  function fxSlam(sel, level) {
    const host = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!host || !host.animate) return;
    const r = host.getBoundingClientRect(); if (!r.width) return;
    host.animate([{ scale: 1 + 0.08 * level }, { scale: 1 }], { duration: 260, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    if (level < 2) return;
    const d = document.createElement('div'); d.className = 'ct-shock';
    Object.assign(d.style, { left: (r.left + r.width / 2) + 'px', top: (r.top + r.height / 2) + 'px' });
    document.body.appendChild(d);
    d.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0.9 }, { transform: 'translate(-50%,-50%) scale(' + (1.6 + level * 0.6) + ')', opacity: 0 }], { duration: 520, easing: 'ease-out' }).onfinish = () => d.remove();
  }
  function fxConfetti(n) {
    if (calmMotion()) return;
    const box = document.createElement('div'); box.className = 'ct-confetti';
    const cols = ['#f2c14e', '#e85d75', '#7bd389', '#6ec8ff', '#fff8e7', '#9b7bff'];
    for (let i = 0; i < (n || 90); i++) {
      const p = document.createElement('i');
      p.style.left = (Math.random() * 100) + '%'; p.style.background = cols[i % cols.length];
      p.style.animationDelay = (Math.random() * 0.6) + 's'; p.style.animationDuration = (1.8 + Math.random() * 1.6) + 's';
      p.style.setProperty('--dx', ((Math.random() - 0.5) * 160).toFixed(0) + 'px'); p.style.setProperty('--r', (Math.random() * 720 - 360).toFixed(0) + 'deg');
      box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 4200);
  }
  // one option row of a game's waiting-room settings: label, then a button per value (attr = data-act on phones, data-admin on the TV)
  const optsRow = (v, attr, key, label, list, o) => '<div class="pk-opt"><span>' + label + '</span>' + list.map(x => '<button class="btn sm' + (String(o[key]) === String(x[0]) ? '' : ' ghost') + '" ' + attr + '="gopts" data-arg="' + key + '|' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  window.CardTable = window.CardTable || { confetti: fxConfetti, slam: fxSlam, shake: fxShake, optsRow };

  /* =====================================================================
     LANDING
     ===================================================================== */
  // The four games as big cards, join with a code, or create a room and say which game and whether this device is a
  // player's phone or the big screen. Above the games, Continue: the room you were just in.
  function landing() {
    document.body.className = 'landing arena-body';
    const lastRoom = load('bragsly-room');
    const last = lastRoom && typeof lastRoom === 'object' && Date.now() - lastRoom.t < 3 * 3600 * 1000 ? lastRoom.code : '';
    // Covers: each game's art/<id>/cover.webp (16:9); a missing one falls back to the game's emoji.
    const cover = k => // meta.cover: bump with a new cover
      '<div class="gc-art cover-' + k + '"><img src="art/' + k + '/cover.webp?v=' + (GAMES[k].cover || 1) + '" alt="""" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'gc-emoji\',textContent:\'' + GAMES[k].icon + '\'}))"></div>';
    const gameCard = k => { const g = GAMES[k]; return '<article class="gcard">' + cover(k) + '<div class="gc-body"><h3>' + g.icon + ' ' + g.name + '</h3>' +
      '<p class="gc-meta">' + t('players', { range: g.players }) + ' · ' + t('land.modes') + '&nbsp;· <span class="nw">' + t('land.modesTv') + '</span></p><p>' + g.desc + '</p>' +
      '<div class="gc-btns"><button class="btn" data-land="create" data-game="' + k + '">' + icon('play') + ' ' + t('land.play') + '</button>' +
      '<button class="btn ghost" data-land="rules" data-game="' + k + '">' + t('land.rules') + '</button></div></div></article>'; };
    // Continue: the room you were in (a few hours)
    const contHTML = () => {
      const lr = load('bragsly-last'), fresh = lr && lr.code && Date.now() - lr.t < 3 * 3600 * 1000;
      if (!fresh) return '';
      const ago = at => { const m = Math.round((Date.now() - at) / 60000); return m < 2 ? t('ago.now') : m < 60 ? t('ago.min', { n: m }) : t('ago.h', { n: Math.round(m / 60) }); };
      const g = lr.game && GAMES[lr.game];
      return '<section class="cont"><div class="cont-row"><a class="cont-card room" href="' + (lr.tv ? '?host&code=' : '?room=') + lr.code + '"><span class="cont-ico">' + (g ? g.icon : '🎲') + '</span><span class="cont-txt"><b>' + t('land.backTo', { code: lr.code }) + '</b><small>' +
        (g ? esc(g.name) + ' · ' : '') + (lr.tv ? t('land.bigScreen') + ' · ' : '') + ago(lr.t) + '</small></span><span class="cont-go">' + icon('join') + '</span></a></div></section>';
    };
    $app.innerHTML = paint(
      '<div class="arena">' +
      '<header class="ar-top"><div class="ar-logo"><span class="ar-bubs" aria-hidden="true"><b>★</b></span><span><b>' + BRAND + '</b></span></div>' +
      '<nav><button class="btn sm" data-land="create">' + icon('play') + ' ' + t('land.create') + '</button></nav></header>' +
      '<section class="ar-hero"><h1>' + t('land.h1') + '</h1><p>' + t('land.lead') + '</p>' +
      '<form id="joinf" class="entry-join ar-join"><input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="' + t('land.codePh') + '" aria-label="' + t('land.codeLabel') + '" value="' + esc(last || '') + '"><button class="btn">' + icon('join') + ' ' + t('land.join') + '</button></form></section>' +
      contHTML() +
      '<section class="lib" id="ar-lib"><div class="lib-head"><div class="lib-ttl"><h2 class="sec ar-sec">' + t('land.games') + '</h2></div></div>' +
      '<div class="lib-list lay-big">' + SHOWN.map(gameCard).join('') + '</div></section>' +
      '<footer class="ar-foot">' + t('land.foot', { brand: BRAND }) + '</footer></div>' +
      '<div id="ar-dlg"></div>');
    const dlg = document.getElementById('ar-dlg');
    const pick = { game: null, dev: isPhone ? 'player' : 'screen' };
    const opt = k => '<button class="ar-opt' + (pick.game === k ? ' on' : '') + '" data-land="g" data-game="' + k + '"><span>' + GAMES[k].icon + '</span><b>' + GAMES[k].name + '</b><small>' + GAMES[k].players + '</small></button>';
    function drawDlg() {
      dlg.innerHTML = paint('<div class="modal-bg" data-land="bg"><div class="modal ar-create" role="dialog" aria-label="' + t('create.title') + '"><button class="icon-btn ar-x" data-land="close" aria-label="' + t('close') + '">' + icon('close') + '</button>' +
        '<h3>' + t('create.title') + '</h3><p class="ar-q">' + t('create.which') + '</p><div class="ar-choose g">' + SHOWN.map(opt).join('') +
        '<button class="ar-opt' + (!pick.game ? ' on' : '') + '" data-land="g" data-game=""><span>🎲</span><b>' + t('create.decide') + '</b></button></div>' +
        '<p class="ar-q">' + t('create.device') + '</p><div class="ar-choose d">' +
        '<button class="ar-opt dev' + (pick.dev === 'player' ? ' on' : '') + '" data-land="d" data-dev="player"><span>📱</span><b>' + t('create.player') + '</b><small>' + t('create.playerSub') + '</small></button>' +
        '<button class="ar-opt dev' + (pick.dev === 'screen' ? ' on' : '') + '" data-land="d" data-dev="screen"><span>📺</span><b>' + t('create.screen') + '</b><small>' + t('create.screenSub') + '</small></button></div>' +
        '<button class="btn big" data-land="go">' + icon('play') + ' ' + t('land.create') + '</button></div></div>');
    }
    function rules(k) {
      if (GAMES[k].tutorial) { Tutorial.open({ mega: true, charms: true }); return; }
      const m = MODS()[k];
      dlg.innerHTML = paint('<div class="modal-bg" data-land="bg"><div class="modal"><button class="icon-btn ar-x" data-land="close" aria-label="' + t('close') + '">' + icon('close') + '</button><h3>' + GAMES[k].icon + ' ' + t('land.howTo', { game: GAMES[k].name }) + '</h3>' + (m ? m.rulesHTML() : '') + '<button class="btn" data-land="create" data-game="' + k + '">' + icon('play') + ' ' + t('land.playGame', { game: GAMES[k].name }) + '</button></div></div>');
    }
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-land]'); if (!el) return;
      const a = el.dataset.land;
      if (a === 'bg' && e.target !== el) return;
      if (a === 'create') { pick.game = el.dataset.game || pick.game || null; drawDlg(); }
      else if (a === 'rules') rules(el.dataset.game);
      else if (a === 'close' || a === 'bg') dlg.innerHTML = '';
      else if (a === 'g') { pick.game = el.dataset.game || null; drawDlg(); }
      else if (a === 'd') { pick.dev = el.dataset.dev; drawDlg(); }
      else if (a === 'go') {
        const c = randomCode(), first = pick.game || (SHOWN.includes('brew') ? '' : SHOWN[0]), g = first ? '&game=' + first : ''; // "decide in the room" opens on the first mould, not a hidden game
        if (pick.dev === 'screen') { store('bragsly-host', { code: c }); location.href = '?host&code=' + c + g; } else location.href = '?room=' + c + g;
      }
    });
    document.getElementById('joinf').onsubmit = e => {
      e.preventDefault();
      const c = document.getElementById('code').value.trim().toUpperCase();
      if (c.length === 4) location.href = '?room=' + c;
    };
  }

  /* =====================================================================
     HOST / TV OBSERVER
     ===================================================================== */
  const randomCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(Math.random() * 23)]).join('');

  function startHost() {
    document.body.className = 'tv';
    const saved = load('bragsly-host');
    const want = String(params.get('code') || '').toUpperCase();
    const code = /^[A-Z]{4}$/.test(want) ? want : (saved && saved.code) || randomCode(); // ?code= watches a room a phone started
    store('bragsly-host', { code });
    let netStatus = t('net.connecting'), lastSeq = null, guideOpen = false, lastV = null, lastTickSec = -1, lastLift = null, lastDir = 1, dirAt = 0;
    const now = () => Date.now();
    let wantGame = params.get('game');
    const rerender = () => renderTV(lastV || Object.assign(E.view(E.newRoom(), null, now()), { online: [], room: code }));

    // The room lives on the server now: this screen just watches it (any number of TVs can).
    const link = roomLink(code, 'tv', 'tv', m => {
      if (m.type === 'error') { toast('⚠️ ' + logLine(m.msg)); return; }
      if (m.type === 'react') { flyReact(m, true); return; }
      if (m.type === 'hold') { tbl.holds = { name: m.name, idx: m.idx || [] }; rerender(); return; }
      if (m.type !== 'state') return;
      const prevV = lastV;
      lastV = m.view; lastV.receivedAt = now(); noteSeats(lastV);
      notifyJoins(prevV, lastV, code);
      waveJoins(prevV, lastV);
      if (lastV.phase === 'play' && lastV.gameId && (!prevV || prevV.phase !== 'play' || prevV.gameId !== lastV.gameId)) markPlayed(lastV.gameId);
      noteRoom(code, lastV.gameId, true);
      renderTV(lastV);
    }, st => { netStatus = st; renderStatus(); });

    // countdown ticks during the Not Today window
    setInterval(() => {
      const v = lastV;
      if (!v || !v.pending) { lastTickSec = -1; return; }
      const left = Math.ceil((v.pending.ms - (now() - v.receivedAt)) / 1000);
      if (left !== lastTickSec && left <= 2 && left > 0) sfx('tick');
      lastTickSec = left;
    }, 250);

    // ---- admin controls on the TV ----
    function admin(kind, arg) {
      if (kind === 'kick' && !confirm(t('confirm.kick', { name: arg }))) return;
      if (kind === 'abort' && !confirm(t('confirm.abortTv'))) return;
      if (kind === 'seat') { const p = String(arg).split('|'); link.send({ type: 'admin', kind: 'seat', arg: { name: p[0], d: +p[1] } }); return; }
      if (kind === 'pack') { const p = String(arg).split('|'); link.send({ type: 'admin', kind: 'pack', arg: { pack: p[0], on: p[1] === '1' } }); return; }
      if (kind === 'tutorial') { Tutorial.open(lastV && lastV.packs); return; }
      if (kind === 'gopts') { const o = {}; String(arg).split(';').forEach(kv => { const p = kv.split('|'); o[p[0]] = p[1]; }); link.send({ type: 'admin', kind: 'gopts', arg: o }); return; } // 'k|v' or 'k|v;k2|v2'
      if (kind === 'pkopts') { const p = String(arg).split('|'); link.send({ type: 'admin', kind: 'pkopts', arg: { [p[0]]: p[1] } }); return; }
      if (['start', 'again', 'free', 'kick', 'abort', 'exp', 'seats-shuffle', 'game'].indexOf(kind) >= 0) {
        if (!link.send({ type: 'admin', kind, arg })) toast(t('net.notConnected'));
        return;
      }
      if (kind === 'newroom') {
        if (!confirm(t('confirm.newCode'))) return;
        store('bragsly-host', { code: randomCode() });
        link.close();
        location.href = baseUrl() + '?host';
        return;
      }
      if (kind === 'leave') { store('bragsly-host', null); link.close(); location.href = baseUrl(); return; }
      if (kind === 'guide') guideOpen = !guideOpen;
      else if (kind === 'sound') {
        if (arg === 'unlock') { Sound.unlock(); toast('🔊 ' + t('sound.enabled')); }
        else toast(Sound.toggle() ? '🔊 ' + t('sound.on') : '🔇 ' + t('sound.off'));
      }
      else if (kind === 'notify') { toggleNotify(rerender); return; }
      else if (kind === 'fs') { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen(); return; }
      rerender();
    }
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-admin]');
      if (el) admin(el.dataset.admin, el.dataset.arg);
    });

    // ---- render ----
    let qrDone = '';
    function renderStatus() {
      const el = document.getElementById('net');
      if (el) { el.textContent = netStatus === 'online' ? '● ' + t('net.live') : netStatus; el.className = 'net ' + (netStatus === 'online' ? 'ok' : 'bad'); }
    }

    function renderTV(v) {
      const joinUrl = baseUrl() + '?room=' + code;
      let h = '<div class="tv-wrap phase-' + v.phase + (modOf(v) ? ' mod-game' : '') + '">' +
        '<header class="tv-head"><div class="logo">' + brandHTML(v, true) + '</div>' +
        (v.phase === 'lobby' ? '<div class="room"></div>' : '<div class="room">' + t('tv.joinAt', { url: baseUrl().replace(/^https?:\/\//, ''), code }) + '</div>') + // the waiting room's QR box already says it
        (Sound.isOn() && !Sound.unlocked() ? '<button class="btn sound-btn" data-admin="sound" data-arg="unlock">' + icon('soundOn') + ' ' + t('tv.clickSound') + '</button>' : '<button class="icon-btn" data-admin="sound" title="' + t('tv.soundTitle') + '">' + icon(Sound.isOn() ? 'soundOn' : 'soundOff') + '</button>') +
        '<button class="icon-btn" data-admin="fs" title="' + t('tv.fullscreen') + '">' + icon('fullscreen') + '</button>' +
        '<div id="net" class="net"></div></header>';

      const mod = modOf(v), own = !!mod;
      if (v.phase === 'lobby') h += tvLobby(v, joinUrl);
      else h += mod ? mod.tvHTML(v) : tvGame(v);

      if (v.phase === 'over' && v.startIn == null) h += '<div class="tv-end-bar"><button class="btn" data-admin="again">' + icon('again') + ' ' + t('end.back') + '</button>' +
        (v.lobbyIn != null ? tvClock({ end: v.receivedAt + v.lobbyIn, total: 30000, zero: t('clock.toRoom'), scope: 'round' }) : '') + '</div>';
      h += '<div class="tv-controls">' +
        (v.phase === 'lobby' ? '<button class="btn" data-admin="start"' + (v.claims.length < 2 ? ' disabled' : '') + '>' + icon('play') + ' ' + t('lobby.start') + '</button>' : '') +
        (v.phase === 'play' ? '<button class="btn ghost" data-admin="abort">' + t('tv.endGame') + '</button>' : '') +
        (own ? '' : '<button class="btn ghost" data-admin="tutorial">' + icon('tutorial') + ' ' + t('tutorial') + '</button>' +
        '<button class="btn ghost" data-admin="guide">' + icon('guide') + ' ' + tb(guideOpen ? 'guide.hide' : 'guide.show') + '</button>') +
        '<button class="btn ghost" data-admin="fs">' + icon('fullscreen') + ' ' + t('tv.fullscreen') + '</button>' +
        '<button class="btn ghost" data-admin="newroom">' + t('tv.newCode') + '</button>' +
        (!(v.online || []).length ? '<button class="btn" data-admin="leave">' + icon('leave') + ' ' + t('menu.leave') + '</button>' : '') + '</div></div>';
      // the card guide fits one screen (nobody scrolls a TV): 7 columns, the card size from the number of rows
      if (guideOpen) { const gl = C.inGame(v.packs); h += '<div class="tv-guide" data-admin="guide"><div class="tv-guide-in" style="--rows:' + Math.ceil(gl.length / 7) + '"><h2>' + tb('guide.show') + '</h2>' + guideHTML(gl) + ghostRulesHTML() + '<p class="hint">' + t('tv.clickClose') + '</p></div></div>'; }
      morph($app, paint(h + startCountdown(v, v.receivedAt))); // only what changed is touched: running animations run on (elements marked data-keep are left alone)
      renderStatus();

      const q = document.getElementById('qr');
      if (q && window.QRCode) { q.innerHTML = ''; new QRCode(q, { text: joinUrl, width: 220, height: 220, colorDark: '#2b0a0f', colorLight: '#fff8e7' }); qrDone = joinUrl; }

      const lf = v.prompt && v.prompt.kind === 'pick' ? v.prompt.lifted : null;
      if (lf != null && lf !== lastLift) sfx('blip');
      lastLift = lf;
      // event effects (only for a real room state: the placeholder drawn before the first update must not mark events as seen,
      // or a screen joining mid-game would replay the last 30 events as if they just happened)
      if (!lastV) return;
      if (wantGame && v.phase === 'lobby' && GAMES[wantGame]) { if (gameOf(v) !== wantGame) link.send({ type: 'admin', kind: 'game', arg: wantGame }); wantGame = null; }
      if (own) { const evs = v.events || [], first = lastSeq === null; if (first) lastSeq = 0; mod.tvEvents(evs, v, first, rerender); if (evs.length) lastSeq = evs[evs.length - 1].seq; return; }
      const evs = v.events || [];
      if (lastSeq === null) { lastSeq = evs.length ? evs[evs.length - 1].seq : 0; if (v.phase === 'play') { tableInit(evs, v); setTimeout(rerender, 0); } }
      curView = v;
      evs.forEach(e => { if (e.seq > lastSeq) { lastSeq = e.seq; fx(e, v); } });
      if (v.phase === 'play' && !v.pending && tableResolve(true)) setTimeout(rerender, 0);
      tableAim();
      tbl.prevLen = v.discardCount != null ? v.discardCount : (v.discard || []).length;
    }

    function tvLobby(v, joinUrl) {
      const on = v.online || [];
      return '<main class="tv-lobby"><div class="tvl-left">' +
        '<div class="join"><div id="qr" class="qr"></div><div class="join-txt"><h2>' + t('tv.scan') + '</h2>' +
        '<p class="join-url"><b>' + esc(joinUrl.replace(/^https?:\/\//, '')).replace('?', '<wbr>?') + '</b></p>' +
        '<p class="hint">' + t('players', { range: GAMES[gameOf(v)].players }) + '</p><div class="join-btns">' + notifyBtn('data-admin') + '</div></div></div>' +
        '<div class="names">' + v.claims.map(n => {
          const live = on.indexOf(n) >= 0;
          return '<div class="name-tile taken" data-pname="' + esc(n) + '">' + av(n, 'xl') + '<b>' + esc(n) + '</b><span>' + (n === v.host ? '' + icon('crown') + ' ' + t('lobby.host') + ' · ' : '') + (live ? '✅ ' + t('lobby.here') : '📵 ' + t('lobby.offline')) + '</span>' +
            '<button class="mini" data-admin="free" data-arg="' + esc(n) + '" title="' + t('tv.free') + '" aria-label="' + t('tv.free') + '">' + XSVG + '</button></div>';
        }).join('') + (v.claims.length < (v.seatCap || 8) ? '<div class="name-tile"><span class="av xl join-ico">' + icon('join') + '</span><b>' + t('lobby.join') + '</b><span>' + t('tv.onPhone') + '</span></div>' : '') + '</div></div>' +
        '<div class="tvl-right"><h2>' + t('lobby.game') + '</h2>' + gamePickHTML(v, 'data-admin') + '<div class="lobby-info">' + (modOf(v) ? '<h2>' + t('lobby.settings') + '</h2>' + modOf(v).lobbyOptsHTML(v, 'data-admin') + seatsHTML(v, 'data-admin') + '<h2>' + t('lobby.howTo') + '</h2>' + modOf(v).rulesHTML() + '</div></div></main>' :
        packsHTML(v, 'data-admin') + '<div class="li-cols">' + seatsHTML(v, 'data-admin') + '<div><h2>' + t('lobby.howTo') + '</h2>' + rulesHTML() + '</div></div></div></div></main>'); // the pack cards are in the Card guide
    }

    function tvOverHTML(v) {
      return endConfetti(70, 'tv') + '<section class="tv-end"><div class="te-left"><div class="ov-win"><div class="te-rays" aria-hidden="true"></div>' + av(v.winner, 'xl') + '<h2>' + icon('trophy') + ' ' + t('end.wins', { name: v.winner }) + '</h2><p>' + tb('end.last') + '</p></div>' +
        '<h3>' + tb('end.how') + '</h3>' + storyHTML(v) + '</div><div class="te-right win-box over2">' + highlightHTML(v.highlight) + '</div></section>';
    }
    function tvGame(v) {
      const on = v.online || [];
      if ((v.dir || 1) !== lastDir) { lastDir = v.dir || 1; dirAt = Date.now(); }
      const flip = Date.now() - dirAt < 900 ? ' flipping' : '', rev = (v.dir || 1) < 0 ? ' rev' : '';
      const arrowH = v.phase === 'play' ? '<i class="dir-ar' + rev + flip + '" aria-hidden="true"></i>' : '';
      const seats = '<section class="seats' + rev + '">' + v.players.map(p => {
        const isTurn = v.turn === p.name && v.phase === 'play';
        const backs = Array.from({ length: Math.min(p.count, 12) }, (_, i) => '<i style="--i:' + i + '"></i>').join('');
        return '<div data-seat="' + esc(p.name) + '" data-pname="' + esc(p.name) + '" class="seat ' + (isTurn ? 'turn ' : '') + (v.phase === 'play' && !isTurn && v.next === p.name ? 'next ' : '') + (p.alive ? '' : 'dead ') + (on.indexOf(p.name) >= 0 ? '' : 'off ') + (v.winner === p.name ? 'winner' : '') + '">' +
          av(p.name, 'lg') + '<div class="seat-name">' + esc(p.name) + (on.indexOf(p.name) >= 0 ? '' : ' <small title="' + t('lobby.offline') + '">📵</small>') + '</div>' +
          (p.alive ? '<div class="fan">' + backs + '</div><div class="cnt">' + tb('cards', { n: p.count }) + (p.blind ? ' · 🙈' : '') + '</div>' +
            (p.marked && p.marked.length ? '<div class="marked" title="' + tb('seat.shownBy') + '">👁️ ' + p.marked.map(t => C.card(t, { cls: 'mini-card', noDesc: true })).join('') + '</div>' : '')
            : '<div class="boom-badge">🐸 ' + tb('seat.frog') + '</div>') +
          ((v.away || []).indexOf(p.name) >= 0 && p.alive ? '<div class="bot-badge">' + icon('bot') + ' ' + t('seat.bot') + '</div>' : '') +
          (isTurn && v.turnsLeft > 1 ? '<div class="turn-badge">' + tb('turnsX', { n: v.turnsLeft }) + '</div>' : '') +
          (v.phase === 'play' && !isTurn && v.next === p.name ? '<div class="next-badge">' + t('seat.next') + '</div>' : '') +
          (v.phase === 'play' && p.alive ? '<button class="mini kick" data-admin="kick" data-arg="' + p.name + '" title="' + t('seat.remove') + '" aria-label="' + t('seat.remove') + '">' + XSVG + '</button>' : '') +
          '</div>';
      }).join(arrowH) + '</section>' + (v.phase === 'play' ? '<div class="seat-loop' + rev + flip + '" style="--n:' + v.players.length + '"></div>' : '');

      const d = danger(v);
      const onTable = tbl.groups.length || tbl.sweep;
      // the discard pile shows its newest card that is not still lying on the table (counted from the top: the engine can also
      // slip cards in at the bottom, e.g. an exploded player's hand)
      let top = null;
      if (onTable) {
        const left = {};
        tbl.groups.concat(tbl.sweep ? tbl.sweep.groups : []).forEach(g => { g.cards.forEach(c => { left[c] = (left[c] || 0) + 1; }); if (g.nopes.length) left.nope = (left.nope || 0) + g.nopes.length; });
        for (let i = v.discard.length - 1; i >= 0; i--) { const c = v.discard[i]; if (left[c]) left[c]--; else { top = c; break; } }
        const sw = tbl.sweep;
        if (sw && sw.flights) { const el = now() - sw.t, landed = sw.flights.filter(f => el >= f.d + SWEEP_FLY); if (landed.length) top = landed[landed.length - 1].t; }
      } else top = v.discard[v.discard.length - 1];
      let center = '';
      {
        let tvc = null, status = '' +
          (v.megaPos >= 0 ? '<div class="mega-warn' + (v.megaPos === 0 ? ' top' : '') + '">🌋 ' + (v.megaPos === 0 ? '<b>' + tb('mega.onTopShort') + '</b>' : tb('mega.faceUp', { where: v.megaPos === v.deckCount - 1 ? tb('mega.bottom') : ordinal(v.megaPos + 1) })) + '</div>' : '');
        if (v.pending) {
          status += '<div class="pending"><div>' + describePending(v.pending) + '</div>' +
            (v.pending.nopes ? '<div class="nopes">' + v.pending.nopers.map(n => '<span class="stamp">✋ ' + esc(n) + '</span>').join('') +
              '<em>' + tb(v.pending.nopes % 2 ? 'nope.blocked' : 'nope.through') + '</em></div>' : '') +
            '</div>';
          tvc = { end: v.receivedAt + v.pending.ms, total: E.NOPE_MS, zero: tb('clock.goes'), scope: 'round' };
        } else if (v.prompt) status += '<div class="pending">' + describePrompt(v.prompt) +
          (v.prompt.kind === 'pick' ? pickFan(v.prompt.n, v.prompt.lifted, { big: true }) : v.prompt.kind === 'arrange' ? '<div class="arranging">' + pickFan(v.prompt.n, null) + '</div>' : '') +
          '</div>';
        if (v.prompt) tvc = { end: v.receivedAt + v.prompt.ms, total: v.prompt.total || 30000, zero: tb('clock.pick'), scope: 'turn', who: v.prompt.player || v.prompt.from || '' };
        else if (!v.pending && v.turnIdle && v.turnIdle.ms < 20000) tvc = { end: v.receivedAt + v.turnIdle.ms, total: 20000, zero: tb('clock.draw'), scope: 'turn', who: v.turn };
        const picking = v.prompt && (v.prompt.kind === 'pick' || v.prompt.kind === 'arrange');
        center = (v.phase === 'play' && !picking ? turnHandHTML(v) : '') + playedHTML() + status + tvClock(v.phase === 'play' ? tvc : null);
      }
      if (v.phase === 'over') return '<main class="tv-main tv-over">' + tvOverHTML(v) + '</main>'; // the end screen hides the table
      const stage = tb('heat.' + cauldronLvl(d, v.megaPos === 0));
      const table = '<section class="table">' +
        '<div class="danger brew-hero">' + cauldronHTML(d, v.megaPos === 0) + '<div class="danger-txt"><b class="dh-pct">' + d + '%</b><span class="dh-stage">' + stage + '</span>' +
          '<small>🧪 ' + tb(v.megaIn ? 'heat.bombsMega' : 'heat.bombs', { n: v.bombs }) + '</small></div></div>' +
        '<div class="center' + (v.prompt && (v.prompt.kind === 'pick' || v.prompt.kind === 'arrange') ? ' compact' : '') + (v.pending || v.prompt ? ' busy' : '') + '">' + center + '</div>' +
        '<div class="piles"><div class="pile deck-pile"><div class="stack few' + (v.megaPos >= 0 ? ' has-mega' : '') + '" style="--n:' + Math.min(v.deckCount, 10) + '">' + (v.deckCount ? deckCards(v) : '<div class="empty-pile">' + tb('pile.empty') + '</div>') + '</div>' + '<div class="pile-lbl">' + tb('pile.left', { n: v.deckCount }) + (v.deckCount && v.lethal >= v.deckCount ? '<br><b class="all-boom">' + tb('pile.allBoom', { n: v.deckCount }) + '</b>' : '') + '</div></div>' +
        '<div class="pile discard-pile">' + (top ? C.card(top, { cls: 'tv-top' }) : '<div class="empty-pile">' + tb('pile.empty') + '</div>') + '<div class="pile-lbl">' + tb('pile.discard') + '</div></div></div>' +
        '</section>';
      const logH = '<aside class="tv-log"><h3>' + tb('log.title') + '</h3>' + v.log.slice(-14).reverse().map((l, i) => '<div class="ll' + (i === 0 ? ' new' : '') + '">' + logLine(l) + '</div>').join('') + '</aside>';
      return '<main class="tv-main">' + seats + '<div class="tv-mid">' + table + logH + '</div></main>';
    }

    /* ---- the table ----
       The player on turn holds their hand up (backs; the cards they lift on their phone rise). Played cards fly out of the player's seat,
       flip face-up and slap down (harder for bigger cards). A Not Today lands beside the play it targets; when the Not Today window closes the
       Not Today cards settle on top of it and the play reads CANCELLED (odd number of Not Today) or GOES THROUGH. The newest pile is marked LAST.
       When the turn passes, the piles fly to the discard pile in the order they were played; until then the discard pile shows what
       was on top before this turn, so nothing appears twice. */
    const tbl = { groups: [], sweep: null, holds: null, base: null, prevLen: 0 };
    const IMPACT = { attack: 1.5, targeted: 1.5, catomic: 1.5, blind: 1.3, garbage: 1.25, favor: 1.15, mark: 1.15, superskip: 1.1, reverse: 1.05, shuffle: 0.95, swap: 0.95, future: 0.85, bigfuture: 0.9, alter: 0.9, bigalter: 0.95, bottom: 0.9, skip: 0.85 };
    const impactOf = e => e.type === 'nope' ? 1.4 : e.count >= 5 ? 1.45 : e.count >= 2 ? 1.15 + 0.08 * e.count : (IMPACT[e.card] || 1);
    const tableCards = () => tbl.groups.reduce((n, g) => n + g.cards.length + g.nopes.length, 0);
    function tableAdd(e, live) {
      if (!tbl.groups.length && !tbl.sweep) tbl.base = live ? tbl.prevLen : null;
      const t = live ? now() : 0;
      if (e.type === 'nope') {
        const g = tbl.groups.slice().reverse().find(x => !x.res);
        if (g) g.nopes.push({ seq: e.seq, by: e.by, t, from: live ? null : 'none' });
      } else {
        const cards = e.cards || Array.from({ length: e.count || 1 }, () => e.card);
        tbl.groups.push({ seq: e.seq, by: e.by, target: e.target || null, cards, imp: impactOf(e), t, nopes: [], res: null, from: live ? null : 'none' });
        if (tbl.groups.length > 6) tbl.groups.shift();
      }
      if (live && impactOf(e) >= 1.35) setTimeout(() => { document.body.classList.add('quake-s'); setTimeout(() => document.body.classList.remove('quake-s'), 380); }, 420);
    }
    function tableResolve(live) { // the Not Today window is over: every open pile is settled
      let changed = false;
      tbl.groups.forEach(g => { if (!g.res) { g.res = { t: live ? now() : 0, cancel: g.nopes.length % 2 === 1 }; changed = true; } });
      return changed;
    }
    function tableTurn() {
      // an instant card's play event can come right after the turn change in the same update, so the cut is taken once the update is in
      setTimeout(() => tableSweepAt(lastSeq), 0);
    }
    const SWEEP_STEP = 260, SWEEP_FLY = 520; // ms between cards leaving the table, and each card's flight to the discard pile
    function tableSweepAt(seq) {
      const last = tbl.groups.reduce((m, g) => Math.max(m, g.t, g.res ? g.res.t : 0, ...g.nopes.map(n => n.t)), 0), wait = Math.max(0, last + 1600 - now());
      setTimeout(() => {
        const out = tbl.groups.filter(g => g.seq <= seq);
        if (!out.length) return;
        if (out.some(g => !g.res)) { setTimeout(() => tableSweepAt(seq), 300); return; } // a Not Today window is still open: let it settle (and show) first
        // measure where each card lies now and where the discard pile is, then let them go one by one, oldest first
        const pile = document.querySelector('.discard-pile .card, .discard-pile .empty-pile'), pr = pile && pile.getBoundingClientRect();
        const cards = [];
        out.forEach(g => {
          const el = document.querySelector('[data-g="' + g.seq + '"]');
          const base = el ? Array.from(el.querySelectorAll('.tpg-cards > .tp .tp-f .card')) : [];
          g.cards.forEach((c, k) => cards.push({ t: c, seq: g.seq + k / 100, el: base[k] }));
          g.nopes.forEach(n => { const ne = document.querySelector('[data-n="' + n.seq + '"] .card'); cards.push({ t: 'nope', seq: n.seq, el: ne }); });
        });
        cards.sort((a, b) => a.seq - b.seq);
        const flights = cards.map((c, i) => {
          const r = c.el ? c.el.getBoundingClientRect() : pr, w = c.el ? c.el.offsetWidth : 100;
          return { t: c.t, x: r.left + r.width / 2, y: r.top + r.height / 2, w, dx: pr ? pr.left + pr.width / 2 - (r.left + r.width / 2) : 0, dy: pr ? pr.top + pr.height / 2 - (r.top + r.height / 2) : 0,
            k: pr && w ? pr.width / w : 0.8, d: i * SWEEP_STEP };
        });
        tbl.groups = tbl.groups.filter(g => g.seq > seq);
        const sw = tbl.sweep = { groups: out, flights, t: now() };
        rerender();
        flights.forEach(f => setTimeout(() => { if (tbl.sweep === sw) { sfx('blip', 0.35); rerender(); } }, f.d + SWEEP_FLY));
        setTimeout(() => { if (tbl.sweep === sw) { tbl.sweep = null; if (!tbl.groups.length) tbl.base = null; rerender(); } }, (flights.length - 1) * SWEEP_STEP + SWEEP_FLY + 450);
      }, wait);
    }
    function tableInit(evs, v) { // joining mid-turn: lay down what was played since the turn began, no animation
      let k = -1; evs.forEach((e, i) => { if (e.type === 'turn') k = i; });
      evs.slice(k + 1).forEach(e => { if (e.type === 'play' || e.type === 'nope') tableAdd(e, false); });
      if (!v.pending) tableResolve(false);
      else tbl.groups.slice(0, -1).forEach(g => { g.res = { t: 0, cancel: g.nopes.length % 2 === 1 }; });
      tbl.base = tbl.groups.length ? (v.discardCount != null ? v.discardCount : (v.discard || []).length) - tableCards() : null;
    }
    // where each new card starts its flight: the centre of the seat of whoever played it
    function tableAim() {
      const fly = (item, el) => {
        if (item.from || !el) return;
        const seat = document.querySelector('.seat[data-seat="' + CSS.escape(item.by) + '"]');
        if (!seat) { item.from = 'none'; return; }
        const a = seat.getBoundingClientRect(), b = (el.classList.contains('tpn') ? el.parentElement : el).getBoundingClientRect(); // measure an untransformed box
        item.from = { x: Math.round(a.left + a.width / 2 - (b.left + b.width / 2)), y: Math.round(a.top + a.height / 2 - (b.top + b.height / 2)) };
        el.style.setProperty('--fx', item.from.x + 'px'); el.style.setProperty('--fy', item.from.y + 'px');
      };
      tbl.groups.forEach(g => {
        fly(g, document.querySelector('[data-g="' + g.seq + '"]'));
        g.nopes.forEach(n => fly(n, document.querySelector('[data-n="' + n.seq + '"]')));
      });
    }
    function turnHandHTML(v) {
      const p = v.players.find(x => x.name === v.turn);
      if (!p || !p.alive) return '';
      const held = tbl.holds && tbl.holds.name === p.name ? tbl.holds.idx : [], n = Math.min(p.count, 16);
      return '<div class="tz"><div class="tz-who">' + av(p.name, 'sm') + '<b>' + esc(p.name) + '</b>' + (v.turnsLeft > 1 ? ' <i class="tz-x">' + tb('turnsX', { n: v.turnsLeft }) + '</i>' : '') + '</div>' +
        '<div class="tz-hand" style="--n:' + n + '">' + Array.from({ length: n }, (_, i) => '<i class="tzc' + (held.indexOf(i) >= 0 ? ' up' : '') + '" style="--i:' + i + '">' + C.back() + '</i>').join('') + '</div></div>';
    }
    function playedHTML() {
      const t = now();
      const from = it => it.from && it.from !== 'none' ? '--fx:' + it.from.x + 'px;--fy:' + it.from.y + 'px;' : '';
      // Glows: gold breathing on the newest card(s) while their Not Today window is open; once settled, a blue glow marks the
      // newest pile that actually took effect (a cancelled play gets none, the next play that goes through takes it).
      const lastSeq = tbl.groups.reduce((m, g) => Math.max(m, g.seq, ...g.nopes.map(n => n.seq)), 0);
      const eff = tbl.groups.filter(g => g.res && !g.res.cancel).reduce((m, g) => Math.max(m, g.seq), -1);
      const groupHTML = (g, i, sweeping) => {
        const age = g.t ? t - g.t : 1e9, live = age < 1400 && !sweeping;
        const r = g.res, rAge = r && r.t ? t - r.t : 1e9;
        const cancel = r && r.cancel, under = r && !cancel && g.nopes.length; // an even number of Not Today cancel each other out: they tuck under the play
        const beside = g.nopes.length && !r;
        const nopes = g.nopes.map((n, j) => {
          const nAge = n.t ? t - n.t : 1e9;
          return '<div class="tpn' + (nAge < 1400 && !sweeping ? ' slap' : '') + (n.seq === lastSeq && !r && !sweeping ? ' breathe' : '') + '" data-n="' + n.seq + '" style="--j:' + j + ';--imp:1.4;--d:' + (-nAge) + 'ms;' + from(n) + '">' + C.card('nope', { noDesc: true }) + '</div>';
        }).join('');
        return '<div class="tpg' + (g.seq === lastSeq && !r && !sweeping ? ' breathe' : '') + (g.seq === eff && !sweeping ? ' effect' : '') + (beside ? ' aimed' : '') + (cancel ? ' cancel' : '') + (under ? ' under' : '') + '" data-g="' + g.seq + '"' +
          ' style="--imp:' + g.imp + ';--sd:' + (i * 140) + 'ms;--rd:' + (rAge < 2000 ? -rAge : -5000) + 'ms;' + from(g) + '">' +
          '<div class="tpg-cards">' + g.cards.map((c, k) =>
            '<div class="tp' + (live ? ' slap' : '') + '" style="--i:' + k + ';--k:' + g.cards.length + ';--d:' + (k * 90 - age) + 'ms"><div class="tp-in"><div class="tp-f">' + C.card(c, { noDesc: true }) + '</div><div class="tp-b">' + C.back() + '</div></div></div>').join('') +
          (nopes ? '<div class="tp-nopes' + (cancel ? ' merged' : under ? ' tucked' : '') + '">' + nopes + (under ? '<b class="tp-nres">' + tb('nope.cancelled') + '</b>' : '') + '</div>' : '') +
          (cancel ? '<b class="tp-res">' + tb('nope.cancelled') + '</b>' : '') + '</div>' +
          '<div class="tpg-cap">' + av(g.by, 'sm') + esc(g.by) + (g.target ? ' → ' + esc(g.target) : '') +
          (g.nopes.length ? ' <span class="tp-nb">✋' + g.nopes.map(n => esc(n.by)).join(' ✋') + '</span>' : '') + '</div></div>';
      };
      const sw = tbl.sweep;
      const flying = sw && sw.flights ? '<div class="sweep-layer">' + sw.flights.map((f, i) => {
        const left = f.d + SWEEP_FLY - (t - sw.t);
        return left < -200 ? '' : '<div class="flight" style="left:' + f.x + 'px;top:' + f.y + 'px;--fw:' + f.w + 'px;--dx:' + f.dx + 'px;--dy:' + f.dy + 'px;--k:' + f.k + ';--d:' + (f.d - (t - sw.t)) + 'ms;--z:' + (i + 1) + '">' + C.card(f.t, { noDesc: true }) + '</div>';
      }).join('') + '</div>' : '';
      if (!tbl.groups.length && !sw) return '<div class="tv-played empty"></div>';
      return '<div class="tv-played">' + flying +
        tbl.groups.map((g, i) => groupHTML(g, i, false)).join('') + '</div>';
    }

    // ---- big screen effects ----
    const fxQ = []; let fxBusy = false, lastFxView = null, curView = null;
    const PLAY_SFX = { attack: 'attack', targeted: 'targeted', skip: 'skip', reverse: 'flick', bottom: 'bottom', favor: 'favor', future: 'flick', alter: 'flick', shuffle: 'flick', superskip: 'skip', catomic: 'attack', blind: 'miss', mark: 'peek' };
    function fx(e) {
      if (e.type === 'lobby' || e.type === 'start') { tbl.groups = []; tbl.sweep = null; tbl.base = null; }
      if (e.type === 'lobby') return;
      if (e.type === 'draw') { sfx('draw'); return; }
      if (e.type === 'play' || e.type === 'nope') { tableAdd(e, true); setTimeout(rerender, 0); }
      if (e.type === 'turn') { tbl.holds = null; tableTurn(); }
      fxQ.push(e); runFx();
    }
    function runFx() {
      if (fxBusy || !fxQ.length) return;
      const e = fxQ.shift(), v = curView || {};
      const long = { explode: 2800, bomb: 1700, win: 3500, play: 1700, turn: 1100, mega: 2200, megaPlaced: 2200, reverse: 1600 }[e.type] || 1500;
      const dur = fxQ.length > 2 ? 600 : long;
      fxBusy = true;
      let html = '', cls = 'fx-' + e.type;
      switch (e.type) {
        case 'start': html = '<div class="fx-big">🧪 ' + tb('fx.start') + '</div>'; sfx('start'); break;
        case 'play':
          // the cards slap onto the table (tableAdd); effects that follow wait for them to land
          sfx('flick'); if (e.count === 1 && PLAY_SFX[e.card] && PLAY_SFX[e.card] !== 'flick') setTimeout(() => sfx(PLAY_SFX[e.card]), 120);
          setTimeout(() => { fxBusy = false; runFx(); }, 700); return;
        case 'playOld':
          html = '<div class="fx-cards' + (e.count > 3 ? ' many' : '') + '">' + (e.cards || Array.from({ length: e.count }, () => e.card)).map(t => C.card(t, { cls: 'fx-card' })).join('') + '</div>' +
            '<div class="fx-cap">' + av(e.by, 'md') + ' ' + esc(e.by) + (e.target ? ' → ' + esc(e.target) : '') + (e.kind === 'triple' ? ' ' + tb('fx.secret') : '') + '</div>';
          sfx('flick'); if (e.count === 1 && PLAY_SFX[e.card] && PLAY_SFX[e.card] !== 'flick') setTimeout(() => sfx(PLAY_SFX[e.card]), 120); break;
        case 'nope': sfx('nope');
          setTimeout(() => { const st = Array.from(document.querySelectorAll('.tpn')).pop(); if (st) fxSlam(st, 2); fxShake(1); }, 140);
          setTimeout(() => { fxBusy = false; runFx(); }, 700); return;
        case 'nopeOld': html = '<div class="fx-stamp">' + L.nopeStamp + '</div><div class="fx-cap">' + tb(e.nopes > 1 ? 'fx.blocksBlock' : 'fx.blocks', { name: e.by }) + '</div>'; sfx('nope'); break;
        case 'blocked': sfx('blocked'); fxBusy = false; runFx(); return; // the pile on the table says CANCELLED
        case 'bomb':
          if (e.mega) { html = C.card('mega', { cls: 'fx-card shake' }) + '<div class="fx-cap">' + tb('fx.drewMegaUp', { name: e.by }) + '</div>'; sfx('erupt'); break; }
          html = C.card('bomb', { cls: 'fx-card shake' }) + '<div class="fx-cap">' + tb('fx.drewBomb', { name: e.by }) + '</div>'; sfx('fizz'); if (e.saved) fxQ.unshift({ type: 'saved', by: e.by }); break;
        case 'saved': html = C.card('defuse', { cls: 'fx-card' }) + '<div class="fx-cap">🍾 ' + tb('fx.saved') + '</div>'; sfx('saved'); break;
        case 'explode':
          html = '<div class="boomfx tvboom">' + boomStage(e.by, e.mega) + '</div><div class="fx-cap huge">' + tb(e.mega ? 'boom.bigBoom' : 'boom.boom') + ' ' + tb('boom.isFrog', { name: e.by }) + '</div>';
          sfx(e.mega ? 'megaBoom' : 'explode'); setTimeout(() => sfx('croak'), 1300); document.body.classList.add('quake'); setTimeout(() => document.body.classList.remove('quake'), 900); break;
        case 'mega': cls += ' fx-explode-lite'; html = C.card('mega', { cls: 'fx-card shake' }) + '<div class="fx-cap">🌋 ' + tb('fx.drewMega', { name: e.by }) + '</div><div class="fx-cap">' + tb('fx.megaBack') + '</div>'; sfx('erupt'); break;
        case 'megaPlaced': html = '<div class="fx-big">🌋</div><div class="fx-cap huge">' + tb('fx.megaUp') + '</div><div class="fx-cap">' + tb('fx.megaWhere', { where: megaWhere(v) }) + '</div>'; sfx('megaPlaced'); break;
        case 'reverse': html = '<div class="fx-big spin-once">🔄</div><div class="fx-cap huge">' + L.reverse + '!</div><div class="fx-cap">' + tb('fx.reversed') + '</div>'; sfx('reverse'); break;
        case 'altered': html = '<div class="fx-big">🔮</div><div class="fx-cap">' + tb('fx.rewrote', { name: e.by }) + '</div>'; sfx('alter'); break;
        case 'hide': html = '<div class="fx-big">🤫</div><div class="fx-cap">' + tb('fx.hid', { name: e.by }) + '</div>'; sfx('hide'); break;
        case 'shuffle': html = '<div class="fx-shuffle">' + C.back() + C.back() + C.back() + '</div><div class="fx-cap">' + tb('fx.shuffled') + '</div>'; sfx('shuffle'); break;
        case 'peek': html = '<div class="fx-big">🔮</div><div class="fx-cap">' + tb(e.alter ? 'fx.rewriting' : 'fx.gazes', { name: e.by }) + '</div>'; sfx('peek'); break;
        case 'give': html = '<div class="fx-big">🤏</div><div class="fx-cap">' + tb('fx.gave', { from: e.from, to: e.to }) + '</div>'; sfx('give'); break;
        case 'arrange': html = '<div class="fx-shuffle">' + C.back() + C.back() + C.back() + '</div><div class="fx-cap">' + tb('fx.arrange', { from: e.from, to: e.to }) + '</div>'; sfx('shuffle'); break;
        case 'present': fxBusy = false; runFx(); return;
        case 'steal': html = '<div class="fx-big">' + (e.hit ? '🫳' : '🙅') + '</div><div class="fx-cap">' + tb(e.hit ? 'fx.steals' : 'fx.empty', { name: e.by, from: e.from }) + '</div>'; sfx(e.hit ? 'steal' : 'miss'); break;
        case 'dig': html = C.card(e.card, { cls: 'fx-card' }) + '<div class="fx-cap">♻️ ' + tb('fx.dig', { name: e.by, card: L[e.card] }) + '</div>'; sfx('give'); break;
        case 'turn': sfx('turn'); fxBusy = false; runFx(); return; // the turn wheel shows it
        case 'turnOld': cls += ' quick'; html = av(e.who, 'xxl') + '<div class="fx-cap huge">' + tb(e.again ? 'fx.again' : 'fx.turn', { name: e.who }) + (e.turns > 1 ? ' ×' + e.turns : '') + '</div>' + (e.again ? '<div class="fx-cap">' + tb('fx.owes', { n: e.turns }) + '</div>' : ''); sfx('turn'); break;
        case 'kick': html = '<div class="fx-big">🚪</div><div class="fx-cap">' + t('fx.left', { name: e.who }) + '</div>'; sfx('kick'); break;
        case 'ghost': cls += ' fx-ghost'; html = '<div class="fx-big ghost-float">🐸</div><div class="fx-cap huge">' + tb('fx.ribbit') + '</div><div class="fx-cap">' + tb('fx.secretPower') + '</div>'; sfx('croak'); break;
        case 'ghostgift': cls += ' fx-ghost'; html = '<div class="fx-big ghost-float">🐸🎁</div>' + C.card(e.card, { cls: 'fx-card' }) + '<div class="fx-cap">' + tb('fx.gift', { by: e.by, to: e.to, card: L[e.card] }) + '</div>'; sfx('croak'); setTimeout(() => sfx('give'), 500); break;
        case 'swap': html = '<div class="fx-big spin-once">🔃</div><div class="fx-cap huge">' + L.swap + '!</div><div class="fx-cap">' + tb('fx.swapped') + '</div>'; sfx('reverse'); break;
        case 'catomic': html = '<div class="fx-big">♨️🧪</div><div class="fx-cap huge">' + L.catomic + '!</div><div class="fx-cap">' + tb('fx.boilOver', { n: e.n }) + '</div>'; sfx('fizz'); break;
        case 'mark': html = C.card(e.card, { cls: 'fx-card' }) + '<div class="fx-cap">👁️ ' + tb('fx.mark', { name: e.target }) + '</div>'; sfx('peek'); break;
        case 'blind': html = '<div class="fx-big">🙈</div><div class="fx-cap huge">' + L.blind + '!</div><div class="fx-cap">' + tb('fx.blind', { name: e.target }) + '</div>'; sfx('miss'); break;
        case 'garbage': html = '<div class="fx-big">🗑️</div><div class="fx-cap huge">' + L.garbage + '!</div><div class="fx-cap">' + tb('fx.garbage') + '</div>'; sfx('shuffle'); break;
        case 'win': html = '<div class="confetti">' + Array.from({ length: 60 }, (_, i) => '<i style="--x:' + Math.random() * 100 + ';--d:' + (Math.random() * 2 + 1.5) + 's;--h:' + Math.floor(Math.random() * 360) + ';--dl:' + Math.random() + 's"></i>').join('') + '</div>' +
          av(e.who, 'xxl') + '<div class="fx-cap huge">' + icon('trophy') + ' ' + t('fx.wins', { name: e.who }) + '</div>'; sfx('win'); break;
        default: fxBusy = false; runFx(); return;
      }
      $fx.className = 'on ' + cls; lastFxView = v;
      $fx.innerHTML = paint('<div class="fx-in">' + html + '</div>');
      setTimeout(() => { $fx.className = ''; $fx.innerHTML = ''; fxBusy = false; runFx(); }, dur);
    }

    rerender();
  }

  /* =====================================================================
     PHONE / PLAYER
     ===================================================================== */
  function startPlayer(code) {
    document.body.className = 'phone-body';
    store('bragsly-room', { code, t: Date.now() });
    let clientId = params.get('cid') || load('bragsly-cid'); // ?cid= lets one browser test several players
    if (!clientId) { clientId = 'c' + Math.random().toString(36).slice(2, 12); store('bragsly-cid', clientId); }

    let link = null, view = null, status = t('net.connecting'), wantGame = params.get('game');
    let autoClaimed = false;
    let sel = new Set(), ui = null, receivedAt = 0, lastNotice = null, lastEvent = null, lastTurnKey = '', guide = false, lastPromptKey = '', alterOrder = [], arrangeOrder = [], lastLiftSeen = null;
    let reactOpen = false, reactTimer = null, blindMin = null, blindKey = '';
    let lastDir = 1, dirAt = 0, lastHold = '', phHold = null, phSeenPlay = null;
    function send(m) { if (!link || !link.send(m)) toast(t('net.notConnected')); }

    function onMsg(m) {
      if (m.type === 'react') { flyReact(m, false); if (m.name !== (view && view.me)) buzz(15); return; }
      if (m.type === 'hold') { phHold = { name: m.name, idx: m.idx || [] }; if (view && !view.tvs) render(); return; }
      if (m.type === 'cheat-peek') { ui = { kind: 'peek', cards: m.cards, cheat: m.count }; render(); return; }
      if (m.type === 'error') {
        if (Date.now() - nopeSentAt < 3000 && m.msg && /^brew\.err\.block/.test(m.msg.k || '')) { nudgeNope(); return; }
        toast('⚠️ ' + logLine(m.msg)); return;
      }
      if (m.type !== 'state') return;
      const prev = view;
      view = m.view; receivedAt = Date.now(); view.receivedAt = receivedAt; noteSeats(view);
      notifyJoins(prev, view, code);
      waveJoins(prev, view);
      if (view.phase === 'play' && view.gameId && (!prev || prev.phase !== 'play' || prev.gameId !== view.gameId)) markPlayed(view.gameId);
      noteRoom(code, view.gameId, false);
      const prof = profile();
      if (view.me && prof.name !== view.me) { prof.name = view.me; saveProfile(prof); }
      if (!view.me && !autoClaimed && prof.name) {
        autoClaimed = true; // once per visit: rejoin as yourself (also takes your seat back after a reconnect)
        const lower = prof.name.toLowerCase(), on = (view.online || []).map(n => n.toLowerCase());
        const inGame = view.players.some(p => p.name.toLowerCase() === lower);
        if ((view.phase === 'lobby' || inGame) && on.indexOf(lower) < 0) send({ type: 'claim', name: prof.name, key: prof.key });
      }
      // a link that picked the game (?room=CODE&game=palette): switch the fresh room to it once
      if (wantGame && view.phase === 'lobby' && GAMES[wantGame]) { if (gameOf(view) !== wantGame) send({ type: 'admin', kind: 'game', arg: wantGame }); wantGame = null; history.replaceState(null, '', baseUrl() + '?room=' + code); }
      if (modOf(view) && view.phase !== 'lobby') {
        const evs = view.events || [], first = lastEvent === null;
        if (first) lastEvent = evs.length ? evs[evs.length - 1].seq : 0;
        modOf(view).onEvents(evs.filter(e => e.seq > lastEvent), view, pkCtx(), first);
        if (evs.length) lastEvent = Math.max(lastEvent, evs[evs.length - 1].seq);
        if (view.turn === view.me && view.options && (!prev || prev.turn !== view.me || prev.handNo !== view.handNo || prev.street !== view.street)) { buzz(200); sfx('yourturn', 0.6); }
        if (view.phase !== 'play' && ui && ui.kind !== 'room') ui = null;
        render(); return;
      }
      // drop selections no longer in hand
      const ids = new Set(view.hand.map(c => c.id));
      sel.forEach(id => { if (!ids.has(id)) sel.delete(id); });
      if (view.phase !== 'play') { sel.clear(); if (ui && ui.kind !== 'peek' && ui.kind !== 'room') ui = null; }
      // private notices
      const ns = view.notices || [];
      if (lastNotice === null || (prev && prev.game !== view.game)) lastNotice = ns.length ? ns[ns.length - 1].seq : 0;
      ns.forEach(n => {
        if (n.seq <= lastNotice) return;
        lastNotice = n.seq;
        if (n.kind === 'peek') { ui = { kind: 'peek', cards: n.cards }; sfx('peek', 0.7); }
        else { sfx(n.kind === 'lost' ? 'miss' : n.kind === 'miss' ? 'miss' : n.kind === 'got' ? 'give' : 'draw', 0.6); toast('<div class="nt">' + C.card(n.cards[0], { cls: 'mini-card', noDesc: true }) + '<span>' + (typeof n.text === 'string' ? esc(n.text) + ' <b>' + C.DEFS[n.cards[0]].name + '</b>' : t(n.text.k, Object.assign({}, n.text.p, { card: '<b>' + C.DEFS[n.cards[0]].name + '</b>' }))) + '</span></div>', 3200); }
      });
      // public events → light toasts + buzz
      const evs = view.events || [];
      if (lastEvent === null) lastEvent = evs.length ? evs[evs.length - 1].seq : 0;
      evs.forEach(e => {
        if (e.seq <= lastEvent) return;
        lastEvent = e.seq;
        if (e.type === 'explode') {
          const mine = e.by === view.me;
          boomFX(e.by, { big: mine, me: mine, mega: e.mega });
          if (mine) { buzz([300, 100, 300]); sfx(e.mega ? 'megaBoom' : 'explode', 0.5); } else { buzz(80); sfx('explode', 0.25); }
        }
        else if (e.type === 'nope' && e.by !== view.me) sfx('nope', 0.5);
        else if (e.type === 'play' && e.by !== view.me && view.hand.some(c => c.t === 'nope') && view.inGame) { sfx('blip', 0.8); buzz(60); }
        else if (e.type === 'play' && e.target === view.me) { sfx(e.card === 'targeted' ? 'targeted' : 'favor', 0.6); buzz([80, 60, 80]); }
        else if (e.type === 'reverse') { toast('🔄 ' + tb('toast.reversed')); sfx('reverse', 0.5); }
        else if (e.type === 'ghost') { toast('🐸 ' + tb('toast.ghost')); sfx('croak', 0.5); }
        else if (e.type === 'ghostgift') toast('🐸🎁 ' + tb('toast.gift', { by: e.by, to: e.to, card: L[e.card] }));
        else if (e.type === 'catomic') { toast('♨️ ' + tb('toast.boilOver')); sfx('fizz', 0.5); }
        else if (e.type === 'blind' && e.target === view.me) { toast('🙈 ' + tb('toast.blind')); buzz([200, 100, 200]); }
        else if (e.type === 'mark') toast('👁️ ' + tb('toast.mark', { name: e.target, card: L[e.card] }));
        else if (e.type === 'megaPlaced') { toast('🌋 ' + tb('toast.megaUp')); sfx('megaPlaced', 0.5); }
        else if (e.type === 'win') { fxConfetti(e.who === view.me ? 140 : 90); sfx('win', e.who === view.me ? 0.8 : 0.4); }
      });
      const tk = view.game + ':' + view.turn + ':' + view.turnsLeft;
      if (view.phase === 'play' && view.turn === view.me && tk !== lastTurnKey && (!prev || prev.turn !== view.me)) { buzz(200); sfx('yourturn', 0.8); }
      // a game prompt just landed on me (Borrow a Pinch, Big Cauldron placement, Meddle)
      const pr = view.prompt, prK = pr ? pr.kind + (pr.from || pr.player) : '';
      if (pr && prK !== lastPromptKey && (pr.from === view.me || pr.player === view.me || (pr.kind === 'pick' && pr.to === view.me))) {
        buzz([100, 50, 100]);
        if (pr.kind === 'alter') alterOrder = (view.alterCards || []).map(c => c.id);
        if (pr.kind === 'arrange') { arrangeOrder = view.hand.map(c => c.id); for (let i = arrangeOrder.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = arrangeOrder[i]; arrangeOrder[i] = arrangeOrder[j]; arrangeOrder[j] = t; } }
      }
      const lf = pr && pr.kind === 'pick' ? pr.lifted : null;
      if (lf != null && lf !== lastLiftSeen && (pr.from === view.me || pr.to === view.me)) { sfx('blip', 0.7); if (pr.from === view.me) buzz(40); }
      lastLiftSeen = lf;
      lastPromptKey = prK;
      lastTurnKey = tk;
      render();
    }
    // A Not Today that arrived after the window closed: the card shakes "no" and stays in your hand.
    let nopeSentAt = 0;
    function nudgeNope() {
      sfx('miss', 0.5); buzz([40, 40, 40]);
      const cards = Array.from(document.querySelectorAll('.in-fan')).filter(e => e.textContent.indexOf(L.nope) >= 0);
      cards.forEach(e => { e.classList.remove('nudge'); void e.offsetWidth; e.classList.add('nudge'); });
      toast('✋ ' + tb('toast.late'), 1800);
    }
    function buzz(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* ignore */ } }

    // ---------- selection logic ----------
    function selInfo() {
      const cards = Array.from(sel).map(id => view.hand.find(c => c.id === id)).filter(Boolean);
      if (!cards.length) return null;
      const t = cards[0].t;
      if (t === 'hidden') return cards.length === 1 ? { ok: true, kind: 'hidden', label: '🙈 ' + tb('sel.blind') } : { ok: false, label: tb('sel.blindOne') };
      if (cards.length === 1) {
        if (E.ACTIONS.indexOf(t) >= 0) return { ok: true, kind: t, label: tb('sel.play', { card: L[t] }), needTarget: E.TARGETED.indexOf(t) >= 0, anyTarget: t === 'targeted' || t === 'blind' };
        if (t === 'charm') return { ok: false, label: tb('sel.keep') };
        if (t === 'bomb') return { ok: false, label: tb('sel.bomb') };
        if (t === 'nope') return { ok: false, label: tb('sel.nope') };
        if (t === 'defuse') return { ok: false, label: tb('sel.defuse') };
        if (t === E.WILD) return { ok: false, label: tb('sel.pepper') };
        return { ok: false, label: tb('sel.tapGlow') };
      }
      const ct = cards.length <= 3 ? E.comboType(cards) : { k: 'x' };
      if (!ct.k) {
        if (cards.length === 2) return { ok: true, kind: 'pair', label: tb('sel.pair'), needTarget: true };
        return { ok: true, kind: 'triple', label: tb('sel.three'), needTarget: true, needNamed: true };
      }
      const distinct = new Set(cards.map(c => c.t)).size === cards.length;
      if (distinct && fiveOK()) return cards.length === 5 ? { ok: true, kind: 'five', label: tb('sel.five') } : { ok: false, label: tb('sel.more', { n: 5 - cards.length }) };
      return { ok: false, label: cards.length <= 3 ? logLine(ct) : tb('sel.combos') }; // ct: the engine's own reason, a { k, p }
    }

    // ---------- combos: once a card is selected, matching cards join with one tap ----------
    const isFood = t => E.CATS.indexOf(t) >= 0 || t === E.WILD;
    const selCards = () => Array.from(sel).map(id => view.hand.find(c => c.id === id)).filter(Boolean);
    // 5 different: any five cards with different names (never a Boom Potion; the Cork and the charm are too precious to tap in).
    const NO_FIVE = ['bomb', 'mega', 'hidden', 'defuse', 'charm'];
    function fiveOK() { return !!view && (view.discardCount || 0) > 0 && new Set(view.hand.filter(c => NO_FIVE.indexOf(c.t) < 0).map(c => c.t)).size >= 5; }
    function fits(c) {
      const cards = selCards();
      if (!c || !cards.length || sel.has(c.id) || c.t === 'hidden') return false;
      if (cards.length < 3 && !E.comboType(cards.concat([c])).k) return true;
      const types = cards.map(x => x.t);
      return cards.length < 5 && fiveOK() && new Set(types).size === types.length && types.indexOf(c.t) < 0 && NO_FIVE.indexOf(c.t) < 0 && types.every(t => NO_FIVE.indexOf(t) < 0);
    }
    function partners(c) { return view.hand.filter(x => x.id !== c.id && (c.t === E.WILD ? isFood(x.t) : x.t === c.t || (isFood(c.t) && x.t === E.WILD))); }
    function comboTap(id) {
      if (!sel.size || view.blind) return false;
      if (sel.has(id)) { sel.delete(id); sfx('blip', 0.5); render(); return true; }
      const c = view.hand.find(x => x.id === id);
      if (fits(c)) { sel.add(id); sfx('blip', 0.7); buzz(15); render(); return true; }
      return false;
    }

    // ---------- clicks ----------
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el) return;
      const a = el.dataset.act;
      const pre = prefixOf(a.split('-')[0]);
      if (pre && a.indexOf('-') > 0) { MODS()[pre].onAct(a, el, pkCtx()); return; }
      if (a === 'gopts') { const o = {}; el.dataset.arg.split(';').forEach(kv => { const p = kv.split('|'); o[p[0]] = p[1]; }); send({ type: 'admin', kind: 'gopts', arg: o }); return; }
      if (a === 'game') { gpOpen = false; send({ type: 'admin', kind: 'game', arg: el.dataset.arg }); return; }
      if (a === 'gpopen') { gpOpen = !gpOpen; render(); return; }
      if (a === 'pkopts') { const p = el.dataset.arg.split('|'); send({ type: 'admin', kind: 'pkopts', arg: { [p[0]]: p[1] } }); return; }
      if (a === 'claim') {
        const n = el.dataset.name;
        if (el.dataset.takeover && !confirm(t('confirm.takeover', { name: n }))) return;
        const prof = profile();
        if (el.dataset.takeover && !el.classList.contains('bubble')) { /* asked above */ }
        send({ type: 'claim', name: n, key: prof.key });
      } else if (a === 'botadd') send({ type: 'bot', op: 'add' });
      else if (a === 'botrm') { e.stopPropagation(); send({ type: 'bot', op: 'rm', name: el.dataset.name }); }
      else if (a === 'release') { const prof = profile(); delete prof.name; saveProfile(prof); send({ type: 'release' }); }
      else if (a === 'tutorial') Tutorial.open(view && view.packs);
      else if (a === 'ghost') {
        const pw = el.dataset.arg;
        if (pw === 'gift') { ui = { kind: 'ggift' }; render(); return; }
        if (confirm(tb('confirm.power.' + pw))) send({ type: 'ghost', power: pw });
      } else if (a === 'ggift') { send({ type: 'ghost', power: 'gift', target: el.dataset.name }); ui = null; render(); }
      else if (a === 'junk') send({ type: 'junk', id: +el.dataset.id });
      else if (a === 'react-open') { reactOpen = !reactOpen; clearTimeout(reactTimer); render(); }
      else if (a === 'react-close') { reactOpen = false; render(); }
      else if (a === 'react') {
        send({ type: 'react', e: el.dataset.e }); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
        clearTimeout(reactTimer); reactTimer = setTimeout(() => { reactOpen = false; render(); }, 5000);
      }
      else if (a === 'dig') send({ type: 'dig', t: el.dataset.t });
      else if (a === 'blind-min') { blindMin = true; render(); }
      else if (a === 'blind-open') { blindMin = false; render(); }
      else if (a === 'ghost-claimed') toast('🧪 ' + tb('toast.claimed', { name: el.dataset.by }));
      else if (a === 'start') send({ type: 'start' });
      else if (a === 'back') send({ type: 'back' });
      else if (a === 'again') { if (view && view.phase === 'over' && view.lobbyView) { leftGame = (view.gameId || '') + view.game; sfx('blip', 0.4); send({ type: 'again' }); render(); } else send({ type: 'again' }); }
      else if (a === 'more') { sfx('blip', 0.5); send({ type: 'more' }); }
      else if (a === 'guide') { guide = !guide; render(); }
      else if (a === 'sel') {
        const id = +el.dataset.id;
        if (sel.has(id)) sel.delete(id); else sel.add(id);
        render();
      } else if (a === 'zoom') {
        const id = +el.dataset.id;
        if (comboTap(id)) return; // building a combo: matching cards go straight in
        ui = { kind: 'zoom', id, at: Date.now() }; zoomP = 0; render();
      }
      else if (a === 'znav') zoomStep(+el.dataset.d);
      else if (a === 'pick') {
        const id = +el.dataset.id, c = view.hand.find(x => x.id === id);
        if (sel.has(id)) sel.delete(id);
        else if (c) {
          if (sel.size && !fits(c)) sel.clear(); // "select instead"
          sel.add(id);
        }
        ui = null; render();
      } else if (a === 'playnow') {
        sel.clear(); sel.add(+el.dataset.id); ui = null;
        const si = selInfo();
        if (si && si.ok && si.needTarget) ui = { kind: 'target', si };
        else if (si && si.ok) { send({ type: 'play', ids: Array.from(sel) }); sel.clear(); }
        render();
      } else if (a === 'clear') { sel.clear(); render(); }
      else if (a === 'play') {
        const si = selInfo();
        if (!si || !si.ok) return;
        if (si.needTarget) { ui = { kind: 'target', si }; render(); }
        else { send({ type: 'play', ids: Array.from(sel) }); sel.clear(); render(); }
      } else if (a === 'target') {
        const si = ui && ui.si;
        if (!si) return;
        if (si.needNamed) { ui = { kind: 'named', si, target: el.dataset.name }; render(); }
        else { send({ type: 'play', ids: Array.from(sel), target: el.dataset.name }); sel.clear(); ui = null; render(); }
      } else if (a === 'named') {
        send({ type: 'play', ids: Array.from(sel), target: ui.target, named: el.dataset.t }); sel.clear(); ui = null; render();
      } else if (a === 'draw') { send({ type: 'draw' }); sel.clear(); }
      else if (a === 'nope') { el.disabled = true; el.textContent = t('sending'); nopeSentAt = Date.now(); send({ type: 'nope' }); }
      else if (a === 'give') send({ type: 'give', id: +el.dataset.id });
      else if (a === 'defuse') send({ type: 'defuse', pos: el.dataset.pos });
      else if (a === 'close') { if (ui && ui.kind === 'zoom') zoomClose(); else { ui = null; render(); } }
      else if (a === 'bgclose') { if (e.target === el) { ui = null; render(); } }
      else if (a === 'cheat-mode') { ui = { kind: 'room', cheat: el.dataset.arg }; render(); }
      else if (a === 'cheat') {
        const k = el.dataset.k, arg = el.dataset.arg;
        send({ type: 'cheat', kind: k, arg });
        if (k === 'give' || k === 'top') toast('🛠 ' + tb(k === 'give' ? 'cheat.added' : 'cheat.onTop', { card: C.DEFS[arg].name }), 1400);
        else if (k !== 'speed' && k !== 'pause' && k !== 'peek' && k !== 'addbot' && k !== 'rmbot') { ui = null; render(); }
      }
      else if (a === 'amove') {
        const i = +el.dataset.i, j = i + (+el.dataset.d);
        if (j >= 0 && j < alterOrder.length) { const t = alterOrder[i]; alterOrder[i] = alterOrder[j]; alterOrder[j] = t; sfx('blip', 0.6); render(); }
      } else if (a === 'adone') send({ type: 'alter', order: alterOrder.slice() });
      else if (a === 'arr-move') {
        const i = +el.dataset.i, j = i + (+el.dataset.d);
        if (j >= 0 && j < arrangeOrder.length) { const t = arrangeOrder[i]; arrangeOrder[i] = arrangeOrder[j]; arrangeOrder[j] = t; sfx('blip', 0.6); render(); }
      } else if (a === 'arr-shuffle') {
        for (let i = arrangeOrder.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = arrangeOrder[i]; arrangeOrder[i] = arrangeOrder[j]; arrangeOrder[j] = t; }
        sfx('shuffle', 0.5); render();
      } else if (a === 'arr-done') send({ type: 'present', order: arrangeOrder.slice() });
      else if (a === 'pk') {
        const i = +el.dataset.i, pr = view.prompt;
        if (!pr || pr.kind !== 'pick') return;
        send(pr.lifted === i || pr.n === 1 ? { type: 'take', i } : { type: 'lift', i });
      }
      else if (a === 'room') { ui = { kind: 'room' }; render(); }
      else if (a === 'rules') { ui = { kind: 'rules' }; render(); }
      else if (a === 'pack') { const p = el.dataset.arg.split('|'); send({ type: 'admin', kind: 'pack', arg: { pack: p[0], on: p[1] === '1' } }); }
      else if (a === 'seat') { const p = el.dataset.arg.split('|'); send({ type: 'admin', kind: 'seat', arg: { name: p[0], d: +p[1] } }); }
      else if (a === 'seats-shuffle') send({ type: 'admin', kind: 'seats-shuffle' });
      else if (a === 'abort') { if (confirm(t('confirm.abort'))) { send({ type: 'admin', kind: 'abort' }); ui = null; render(); } }
      else if (a === 'kick') { if (confirm(t('confirm.kick', { name: el.dataset.name }))) { send({ type: 'admin', kind: 'kick', arg: el.dataset.name }); ui = null; render(); } }
      else if (a === 'notify') { toggleNotify(render); }
      else if (a === 'copylink') {
        const url = baseUrl() + '?room=' + code;
        const done = () => { toast('🔗 ' + t('share.copiedUrl', { url: url.replace(/^https?:\/\//, '') })); el.classList.add('copied'); setTimeout(() => el.classList.remove('copied'), 1500); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, () => toast(esc(url)));
        else { const ta = document.createElement('textarea'); ta.value = url; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (x) { toast(esc(url)); } ta.remove(); }
      }
      else if (a === 'share') {
        const url = baseUrl() + '?room=' + code;
        if (navigator.share) navigator.share({ title: BRAND, text: t('share.text', { brand: BRAND, code }), url }).catch(() => {});
        else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('🔗 ' + t('share.copied')), () => toast(esc(url)));
        else toast(esc(url));
      }
      else if (a === 'sound') { const on = Sound.toggle(); toast(on ? '🔊 ' + t('sound.on') : '🔇 ' + t('sound.off')); render(); }
      else if (a === 'lang') I18N.setLang(el.value || el.dataset.arg);
      else if (a === 'home') { location.href = baseUrl(); }
    });
    document.addEventListener('submit', e => {
      if (e.target.id !== 'namef') return;
      e.preventDefault();
      const n = E.cleanName(document.getElementById('newname').value);
      if (n) send({ type: 'claim', name: n, key: profile().key });
    });

    // ---------- Meddle: drag a card to a slot; the cards in between slide over to make way ----------
    /* Zoomed card = a strip of the real cards, lifted out of the hand. zoomP is how far the strip has slid
       (-1 = the next card is in the middle, +1 = the previous one). Every card's pose comes from its distance to the
       middle (o), so dragging slides them all continuously: the middle card sinks back into the hand while its neighbour
       rises out of it, under your finger. Letting go glides on to where it was heading (with the finger's speed);
       only then does the state change — to exactly what is on screen, so nothing jumps. */
    let zoomDrag = null, zoomP = 0, zoomAnim = null;
    function zoomPose(o) {
      const a = Math.abs(o), sg = o < 0 ? -1 : 1, m = Math.min(a, 1), x = Math.max(0, a - 1);
      const tx = sg * (m * 64 + x * 48), ty = 73 * Math.pow(m, 1.5) + x * 6, rot = sg * (m * 11 + x * 7), sc = 1 - 0.14 * m;
      return 'transform:translate(' + tx.toFixed(2) + '%,' + ty.toFixed(2) + '%) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ');' +
        'filter:brightness(' + (1 - 0.5 * m).toFixed(3) + ');opacity:' + (a > 1 ? Math.max(0, 2 - a) : 1).toFixed(3) + ';z-index:' + Math.round(100 - a * 20);
    }
    function zoomLayout(p) {
      zoomP = p;
      document.querySelectorAll('.zslot').forEach(el => { el.style.cssText = zoomPose(+el.dataset.k + p); });
    }
    function zoomLimits() { // how far the strip may slide: not past the first or last card
      const hand = sortedHand(), i = hand.findIndex(c => c.id === ui.id);
      return { hand, i, min: i < hand.length - 1 ? -1 : 0, max: i > 0 ? 1 : 0 };
    }
    const easeOut = t => 1 - Math.pow(1 - t, 3);
    function zoomGlide(to, ms, done) {
      cancelAnimationFrame(zoomAnim && zoomAnim.raf);
      document.body.classList.add('zswipe');
      const from = zoomP, t0 = performance.now(), A = zoomAnim = { raf: 0 };
      const f = t => {
        if (zoomAnim !== A) return;
        const k = Math.min(1, (t - t0) / ms);
        zoomLayout(from + (to - from) * easeOut(k));
        if (k < 1) A.raf = requestAnimationFrame(f); else { zoomAnim = null; if (!zoomDrag) document.body.classList.remove('zswipe'); done && done(); }
      };
      A.raf = requestAnimationFrame(f);
    }
    function zoomSettle(target, ms) { // glide to -1 / 0 / +1, then make that card the zoomed one
      const L = zoomLimits();
      target = Math.max(L.min, Math.min(L.max, target));
      zoomGlide(target, ms || Math.max(160, Math.min(340, Math.abs(target - zoomP) * 340)), () => {
        if (target && ui && ui.kind === 'zoom') { const n = L.hand[L.i - target]; if (n) { ui = { kind: 'zoom', id: n.id }; sfx('flick', 0.35); } }
        zoomP = 0; render();
      });
    }
    function zoomStep(d) {
      if (!ui || ui.kind !== 'zoom') return;
      const L = zoomLimits();
      if (L.hand[L.i + d]) zoomSettle(-d);
      else zoomGlide(-d * 0.12, 120, () => zoomGlide(0, 200)); // the end of the hand: a little nudge
    }
    function zoomClose() {
      const bg = document.querySelector('.zoom-bg');
      if (!bg) { ui = null; render(); return; }
      // the card flies back to its own spot in the fan below (same size, same tilt)
      const lift = bg.querySelector('.zslot[data-k="0"]'), hand = bg.querySelector('.zoom-hand'), home = document.querySelector('.in-fan[data-id="' + ui.id + '"]');
      if (lift && hand && home) {
        const hr = hand.getBoundingClientRect(), fr = home.getBoundingClientRect(), zw = hand.offsetWidth;
        const m = /rotate\((-?[\d.]+)deg\)/.exec(getComputedStyle(home).getPropertyValue('--r') ? 'rotate(' + parseFloat(getComputedStyle(home).getPropertyValue('--r')) + 'deg)' : '');
        lift.style.setProperty('--tx', (fr.left + fr.width / 2 - (hr.left + zw / 2)).toFixed(1) + 'px');
        lift.style.setProperty('--ty', (fr.top + fr.height / 2 - (hr.top + zw * 0.7)).toFixed(1) + 'px');
        lift.style.setProperty('--ts', (home.offsetWidth / zw).toFixed(3));
        lift.style.setProperty('--tr', (m ? +m[1] : 0) + 'deg');
        bg.classList.add('home');
      }
      bg.classList.add('closing');
      setTimeout(() => { if (ui && ui.kind === 'zoom') { ui = null; zoomP = 0; render(); } }, 300);
    }
    document.addEventListener('pointerdown', e => {
      const st = e.target.closest('.zoom-stage');
      if (!st || !ui || ui.kind !== 'zoom') return;
      if (zoomAnim) { cancelAnimationFrame(zoomAnim.raf); zoomAnim = null; } // catch the strip mid-glide
      const hand = st.querySelector('.zoom-hand'), slot = e.target.closest('.zslot');
      zoomDrag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, p0: zoomP, axis: null, step: (hand ? hand.offsetWidth : 260) * 0.64,
        slot: slot ? +slot.dataset.k : null, v: 0, lx: e.clientX, lt: performance.now() };
    });
    document.addEventListener('pointermove', e => {
      const d = zoomDrag;
      if (!d || e.pointerId !== d.id) return;
      d.dx = e.clientX - d.x0; d.dy = e.clientY - d.y0;
      if (!d.axis && Math.hypot(d.dx, d.dy) > 8) d.axis = d.dy > Math.abs(d.dx) ? 'y' : 'x';
      const t = performance.now();
      if (t > d.lt) { d.v = 0.7 * d.v + 0.3 * (e.clientX - d.lx) / (t - d.lt); d.lx = e.clientX; d.lt = t; }
      if (d.axis === 'x') {
        document.body.classList.add('zswipe');
        const L = zoomLimits();
        let p = d.p0 + d.dx / d.step;
        if (p > L.max) p = L.max + (p - L.max) * 0.25; else if (p < L.min) p = L.min + (p - L.min) * 0.25; // rubber band at the ends
        zoomLayout(p);
      } else if (d.axis === 'y') {
        const c = document.querySelector('.zslot[data-k="0"]');
        if (c) c.style.transform = 'translateY(' + Math.max(0, d.dy) + 'px) scale(' + Math.max(0.6, 1 - Math.max(0, d.dy) / 900) + ')';
      }
    });
    function zoomDrop(e) {
      const d = zoomDrag;
      if (!d || e.pointerId !== d.id) return;
      zoomDrag = null;
      if (d.axis === 'y') {
        if (d.dy > 70) { zoomClose(); return; }
        const c = document.querySelector('.zslot[data-k="0"]');
        if (c) { c.style.transition = 'transform .25s cubic-bezier(.3, 1.4, .5, 1)'; c.style.transform = ''; setTimeout(() => { c.style.transition = ''; zoomLayout(zoomP); }, 260); }
        if (d.stale) render();
        return;
      }
      if (d.axis !== 'x') document.body.classList.remove('zswipe');
      if (d.axis === 'x') { // carry on with the finger's speed, settle on the nearest card
        const proj = zoomP + d.v * 180 / d.step;
        zoomSettle(Math.round(Math.max(-1, Math.min(1, proj))));
        return;
      }
      // a tap: on a neighbour → slide to it; beside the cards → put it back
      if (d.slot) zoomSettle(-Math.sign(d.slot));
      else if (d.slot === null) zoomClose();
      else if (d.stale) render();
    }
    document.addEventListener('pointerup', zoomDrop);
    document.addEventListener('pointercancel', zoomDrop);
    document.addEventListener('keydown', e => {
      if (!ui || ui.kind !== 'zoom') return;
      if (e.key === 'ArrowLeft') zoomStep(-1); else if (e.key === 'ArrowRight') zoomStep(1); else if (e.key === 'Escape' || e.key === 'ArrowDown') zoomClose();
    });

    let alterDrag = null;
    document.addEventListener('pointerdown', e => {
      const el = e.target.closest('.alter-h.drag .ah');
      if (!el) return;
      const row = el.parentElement, cards = Array.from(row.children);
      alterDrag = { el, from: +el.dataset.ai, to: +el.dataset.ai, x0: e.clientX, y0: e.clientY, cards, xs: cards.map(c => c.getBoundingClientRect().left), ys: cards.map(c => c.getBoundingClientRect().top), id: e.pointerId, moved: false };
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      el.classList.add('lifted');
      e.preventDefault();
    });
    document.addEventListener('pointermove', e => {
      const d = alterDrag;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) d.moved = true;
      d.el.style.transform = 'translate(' + dx + 'px,' + (dy - 10) + 'px) scale(1.06)';
      const hx = d.xs[d.from] + dx, hy = d.ys[d.from] + dy;
      let to = 0, best = 1e9;
      d.xs.forEach((x, i) => { const k = Math.hypot(x - hx, d.ys[i] - hy); if (k < best) { best = k; to = i; } });
      if (to !== d.to) { d.to = to; sfx('blip', 0.4); buzz(8); }
      d.cards.forEach((c, i) => {
        if (i === d.from) return;
        let j = i;
        if (d.from < to && i > d.from && i <= to) j = i - 1;
        else if (d.from > to && i >= to && i < d.from) j = i + 1;
        c.style.transform = j === i ? '' : 'translate(' + (d.xs[j] - d.xs[i]) + 'px,' + (d.ys[j] - d.ys[i]) + 'px)';
      });
    });
    function alterDrop(e) {
      const d = alterDrag;
      if (!d || e.pointerId !== d.id) return;
      alterDrag = null;
      if (d.to !== d.from) { const id = alterOrder.splice(d.from, 1)[0]; alterOrder.splice(d.to, 0, id); sfx('flick', 0.6); }
      render();
    }
    document.addEventListener('pointerup', alterDrop);
    document.addEventListener('pointercancel', alterDrop);

    // ---------- render ----------
    // "Back to waiting room" is personal: this phone shows the waiting room (sent by the server as lobbyView) while the
    // room is still on the result screen for the others; the room itself goes back when the clock runs out.
    let leftGame = null;
    const inLobbyEarly = () => view && view.phase === 'over' && view.lobbyView && leftGame === (view.gameId || '') + view.game;
    function render() {
      if (!inLobbyEarly()) return renderNow();
      const real = view;
      view = Object.assign({}, real, real.lobbyView);
      try { renderNow(); } finally { view = real; }
    }
    function renderNow() {
      if (alterDrag) { alterDrag.stale = true; return; }
      if ((zoomDrag && zoomDrag.axis) || zoomAnim) { if (zoomDrag) zoomDrag.stale = true; return; } // never rebuild the cards under a moving finger
      if (!view) {
        $app.innerHTML = '<div class="phone"><header class="ph-head"><span class="brand">' + BRAND + '</span><span class="pill">' + code + '</span></header>' +
          '<div class="connecting"><div class="spin">🎲</div><p>' + esc(status) + '</p><button class="btn ghost" data-act="home">' + t('net.changeCode') + '</button></div></div>';
        $modal.innerHTML = '';
        return;
      }
      const me = view.me;
      // nobody else here (bots don't count): you can leave in one tap
      const alone = () => { const bots = view.bots || []; return !(view.online || []).some(n => n !== me && bots.indexOf(n) < 0) && !(view.claims || []).some(n => n !== me && bots.indexOf(n) < 0); };
      const pkOn = !!modOf(view) && view.phase !== 'lobby';
      // the 💬 button is the first slot of the button row (D14): the game's own pinned row (.pk-act) gets it from here
      let body = view.phase === 'lobby' ? phLobby() : modOf(view) ? modOf(view).phone(view, pkCtx()) : phGame();
      if (me && pkOn) body = rxIntoRow(body);
      let h = '<div class="phone">' +
        '<header class="ph-head"><span class="brand">' + brandHTML(view) + '</span>' +
        '<span class="ph-right">' + (alone() ? '<button class="icon-btn ph-leave" data-act="home" title="' + t('menu.leave') + '" aria-label="' + t('menu.leave') + '">' + icon('leave') + '</button>' : '') +
        '<button class="icon-btn" data-act="room" title="' + t('head.room') + '">' + icon('menu') + '</button><button class="icon-btn" data-act="sound" title="' + t('head.sound') + '">' + icon(Sound.isOn() ? 'soundOn' : 'soundOff') + '</button>' +
        '<span class="pill ' + (view.stale ? 'bad' : 'ok') + '" title="' + (me ? esc(me) + ' · ' : '') + t('head.roomCode', { code }) + '">' + (me ? av(me, 'sm') : t('head.spectator') + ' · ') + code + (view.stale ? ' · ' + t('lobby.offline') : '') + '</span></span></header>';
      h += body;
      if (me && reactOpen) h += trayHTML();
      h += '</div>'; // "New game starting" is the wait slot in the bottom row (D12: no full-screen countdown)
      h = paint(h);
      const inp = document.getElementById('newname'), typed = inp ? inp.value : null, focused = inp && document.activeElement === inp;
      morph($app, h); placeTray(); remeasureHand(); // only what changed is touched: running animations run on
      const inp2 = document.getElementById('newname');
      if (inp2 && typed != null) { inp2.value = typed; if (focused) { inp2.focus(); try { inp2.setSelectionRange(typed.length, typed.length); } catch (e) { /* ignore */ } } }
      if (inp2) { inp2.oninput = () => { const g = document.getElementById('sugg'); if (g) g.innerHTML = suggHTML(inp2.value); }; }
      morph($modal, paint((view.phase === 'play' && me && (view.away || []).indexOf(me) >= 0)
        ? '<div class="away-ov" data-act="back"><div class="away-in"><div class="away-bot">' + icon('bot') + '</div><h2>' + t('away.title') + '</h2><p>' + t('away.sub') + '</p><button class="btn big away-back" data-act="back">' + icon('play') + ' ' + t('away.back') + '</button></div></div>'
        : (ui && ui.kind === 'room') || !modOf(view) || view.phase === 'lobby' ? modalHTML() : modOf(view).phoneModal(view, pkCtx())));
      // the room QR (lobby and room menu, maybe both at once): drawn once per box; data-own keeps morph() from clearing it
      if (window.QRCode) document.querySelectorAll('#app .pqr, #modal .pqr').forEach(q => { if (q.dataset.done === code) return; q.innerHTML = ''; q.dataset.done = code; new QRCode(q, { text: baseUrl() + '?room=' + code, width: 120, height: 120, colorDark: '#2b0a0f', colorLight: '#fff8e7' }); });
      document.body.classList.toggle('myturn', view.phase === 'play' && view.turn === me && !!me);
      document.body.classList.toggle('pk-on', pkOn);
      document.body.classList.toggle('bp-on', !pkOn && view.phase !== 'lobby'); // Boom Brew in play / over: one screen, height-driven
      document.body.classList.toggle('modal-open', !!$modal.firstElementChild); // the reactions tray never sits over a dialog
      // games with an action panel (.pk-act): the phone's padding follows its height
      const pkAct = document.querySelector('.pk-act');
      if (pkAct) document.body.style.setProperty('--pk-act-h', Math.max(0, Math.round(innerHeight - pkAct.getBoundingClientRect().top - 8)) + 'px');
      const ctHand = document.querySelector('.ct-hand'); document.body.style.setProperty('--hand-h', (ctHand ? ctHand.offsetHeight : 0) + 'px');
      // the big screen shows your hand face-down with the cards you lift raised, like at a real table
      if (view.phase === 'play' && view.turn === me && me && link && gameOf(view) === 'brew') {
        const idx = sortedHand().map((c, i) => sel.has(c.id) ? i : -1).filter(i => i >= 0), k = view.game + ':' + idx.join(',');
        if (k !== lastHold) { lastHold = k; link.send({ type: 'hold', idx }); }
      } else lastHold = '';
    }

    // The name this phone played under last time, offered as a bubble (filtered as you type).
    const pkCtx = () => ({ view, send, render, receivedAt, buzz });
    function suggHTML(q) {
      const prof = profile(), here = view.claims.map(x => x.toLowerCase()), bots = (view.bots || []).map(x => x.toLowerCase()), on = (view.online || []).map(x => x.toLowerCase()).filter(x => bots.indexOf(x) < 0);
      const seen = {}, list = [];
      [prof.name].forEach(n => { if (!n) return; const k = n.toLowerCase(); if (seen[k] || (here.indexOf(k) >= 0 && on.indexOf(k) >= 0)) return; seen[k] = 1; list.push(n); });
      const f = fold(q).trim();
      const hits = f ? list.filter(n => fold(n).indexOf(f) === 0).concat(list.filter(n => fold(n).indexOf(f) > 0)) : list;
      if (!hits.length) return f ? '<p class="hint">' + t('lobby.newName') + '</p>' : '';
      return hits.slice(0, 12).map(n => '<button class="bubble' + (prof.name && prof.name.toLowerCase() === n.toLowerCase() ? ' mine' : '') + '" data-act="claim" data-name="' + esc(n) + '"' +
        (prof.name && prof.name.toLowerCase() === n.toLowerCase() ? ' data-mine="1"' : '') + (here.indexOf(n.toLowerCase()) >= 0 && bots.indexOf(n.toLowerCase()) < 0 ? ' data-takeover="1"' : '') + '>' + av(n, 'sm') + esc(n) + '</button>').join('');
    }
    let gpOpen = false; // the waiting room's game picker, opened by Change
    function phLobby() {
      const me = view.me, on = view.online || [], bots = view.bots || [];
      const canBot = !!me && (view.host === me || !!view.demo); // the host seats bots (anyone in the demo room)
      const prof = profile();
      let h = '<section class="ph-lobby">';
      if (!me) {
        h += '<h2>' + t('lobby.who') + '</h2><form id="namef" class="namef"><input id="newname" maxlength="14" placeholder="' + t('lobby.namePh') + '" autocomplete="off" autocapitalize="words"><button class="btn">' + t('lobby.join') + '</button></form>' +
          '<div class="sugg" id="sugg">' + suggHTML('') + '</div>';
      } else h += '<h2>' + t('lobby.youAre', { name: '<span style="color:' + colorOf(me) + '">' + esc(me) + '</span>' }) + ' 🎉</h2>';
      h += '<h3 class="sec">' + t('lobby.inRoom') + ' <small>' + view.claims.length + ' / ' + (view.seatCap || 8) + '</small></h3>' +
        (view.claims.length ? '<div class="ph-names">' + view.claims.map(n => {
          const mine = n === me, bot = bots.indexOf(n) >= 0, live = !bot && on.indexOf(n) >= 0, takeover = !mine && !live && !bot;
          return '<button data-pname="' + esc(n) + '" class="ph-name ' + (mine ? 'mine ' : '') + (!mine ? 'taken' : '') + (bot ? ' bot' : '') + '" data-act="claim" data-name="' + esc(n) + '"' + (takeover ? ' data-takeover="1"' : '') + (!mine && live ? ' disabled' : '') + '>' +
            av(n, 'lg') + '<b>' + esc(n) + '</b><small>' + (n === view.host ? icon('crown') + ' ' : '') + (mine ? t('lobby.you') : bot ? '🤖 ' + t('lobby.bot') : live ? t('lobby.here') : t('lobby.takeover')) + '</small>' +
            (bot && canBot ? '<span class="bot-x" data-act="botrm" data-name="' + esc(n) + '" title="' + t('menu.remove') + '">✕</span>' : '') + '</button>';
        }).join('') + '</div>' : '<p class="hint">' + t('lobby.nobody', { code }) + '</p>') +
        (canBot && view.phase !== 'play' && view.claims.length < (view.seatCap || 8) ? '<button class="btn ghost add-bot" data-act="botadd">🤖 ' + t('lobby.addBot') + '</button>' : '');
      h += '<h3 class="sec">' + t('lobby.game') + '</h3>' + gameCurHTML(view, gpOpen);
      h += shareHTML();
      // Start (or who it is waiting for) is pinned in the bottom row, like the game screens: the host never hunts for it
      if (me) {
        h += '<button class="btn ghost" data-act="release">' + t('lobby.notMe') + '</button>';
        h += '<div class="lobby-act rxr">' + rxBtn() + (view.startIn != null ? startSlot(view, receivedAt) : view.host === me
          ? '<button class="btn big" data-act="start"' + (view.claims.length < 2 ? ' disabled' : '') + '>' + icon('play') + ' <span class="la-l" data-fit>' + t('lobby.start') + '</span></button>'
          : '<div class="pk-wait-row"><span>' + icon('timer') + ' ' + t('lobby.waitHost', { crown: icon('crown'), name: view.host || '?' }) + '</span></div>') + '</div>';
      }
      if (modOf(view)) {
        h += '<h3 class="sec">' + t('lobby.settings') + '</h3>' + modOf(view).lobbyOptsHTML(view, 'data-act') + seatsHTML(view, 'data-act');
        h += '<h3 class="sec">' + t('lobby.howTo') + '</h3>' + modOf(view).rulesHTML();
        return h + '</section>';
      }
      h += packsHTML(view, 'data-act') + seatsHTML(view, 'data-act');
      h += '<div class="learn"><button class="btn" data-act="tutorial">' + icon('tutorial') + ' ' + t('tutorial') + '</button></div>';
      h += '<h3 class="sec">' + t('lobby.howTo') + '</h3>' + rulesTilesHTML() + libraryHTML(view.packs, true);
      return h + '</section>';
    }

    function phGame() {
      const v = view, me = v.me;
      const mine = v.players.find(p => p.name === me);
      const myTurn = v.phase === 'play' && v.turn === me;
      const d = v.dir || 1;
      const playing = v.phase === 'play';
      if (v.phase === 'over') return overHTML(v, me); // the end screen is its own page: no turn chips, no deck line
      // the turn order: whose turn (gold), who is next (dashed)
      let h = '<section class="ph-status"><div class="chips order' + (d < 0 ? ' rev' : '') + '">' + v.players.map(p =>
        '<span data-pname="' + esc(p.name) + '" class="chip ' + (v.turn === p.name && playing ? 'turn ' : '') + (playing && v.next === p.name && v.turn !== p.name ? 'next ' : '') + (p.alive ? '' : 'dead ') + (p.name === me ? 'me' : '') + '">' +
        av(p.name, 'sm') + esc(p.name) + ' <b>' + (p.alive ? p.count : '🐸') + '</b>' + (p.blind ? ' 🙈' : '') + ((v.away || []).indexOf(p.name) >= 0 && p.alive ? ' ' + icon('bot') + '' : '') +
        (p.marked && p.marked.length ? ' <i class="mk">👁️ ' + p.marked.map(t => L[t]).join(', ') + '</i>' : '') +
        '</span>').join(playing ? '<i class="dir-ar sm' + (d < 0 ? ' rev' : '') + '"></i>' : '') + '</div>';
      const tbox = !myTurn && playing && !v.tvs;
      h += tbox ? tableBoxHTML(v, !!v.prompt || (v.pending && (v.pending.instant || v.pending.by !== v.turn))) // the wait slot or the plate says it: no log echo
        : myTurn
        ? '<div class="ph-turn mine"><div class="pt-big" data-fit>👉 ' + tb(v.again ? 'turn.extra' : 'turn.yours') + (v.turnsLeft > 1 ? ' ×' + v.turnsLeft : '') + '</div><div class="pt-sub">' +
          (v.pending ? tb('turn.waitNope') : v.again ? tb('turn.owe', { n: v.turnsLeft }) : tb('turn.sub')) + '</div></div>'
        : '';
      h += '<div class="ph-deck"><span class="pd-line">' + deckLine(v) + '</span><button class="pk-guide-btn" data-act="rules">' + t('land.rules') + '</button></div>' +
        (v.megaPos >= 0 ? '<div class="ph-mega' + (v.megaPos === 0 ? ' top' : '') + '">🌋 ' + tb('mega.faceUp', { where: megaWhere(v) }) + '</div>' : '');
      // the Not Today window in one line (the table box already shows it when there is one; on your turn you know what you played)
      // (an instant card has already moved the turn on, so the box shows the next player: then the line shows too)
      if (v.pending && !myTurn && (!tbox || v.pending.instant || v.pending.by !== v.turn)) h += '<div class="ph-pending">' + describePending(v.pending) + (v.pending.nopes ? ' <i class="pp-stamp' + (v.pending.nopes % 2 ? '' : ' back') + '">✋' + (v.pending.nopes > 1 ? '×' + v.pending.nopes : '') + ' ' + tb(v.pending.nopes % 2 ? 'nope.blocked' : 'nope.backOn') + '</i>' : '') + '</div>';
      h += '</section>';

      if (!mine) return h + '<p class="hint center">' + t('watching') + '</p>' + '<div class="actionbar"><div class="ab-row rxr">' + (me ? rxBtn() : '') + '</div></div>';
      if (!mine.alive) {
        const left = v.players.filter(p => p.alive).length, g = v.ghost;
        let gh = '';
        if (g) {
          const calm = !v.pending && !v.prompt;
          const btn = (k, icon, name, sub, secret) => (k === 'bomb' && g.bombBy)
            ? '<button class="gp claimed" data-act="ghost-claimed" data-by="' + esc(g.bombBy) + '"><span class="gp-i">' + icon + '</span><b>' + name + '</b><small>' + tb('power.claimedBy', { name: g.bombBy }) + '</small>' + (secret ? '<i class="secret">' + tb('power.secret') + '</i>' : '') + '</button>'
            : '<button class="gp" data-act="ghost" data-arg="' + k + '"' + (g[k] && calm && !g.waitTurn && (k !== 'gift' || g.foods) ? '' : ' disabled') + '>' +
            '<span class="gp-i">' + icon + '</span><b>' + name + '</b><small>' + (g[k] ? sub : tb('power.used')) + '</small>' + (secret ? '<i class="secret">' + tb('power.secret') + '</i>' : '') + '</button>';
          const wait = g.waitTurn ? tb('power.nextTurn') : !calm ? tb('power.waitTable') : '';
          gh = '<div class="ghost-box"><h3>' + tb('lib.frogs') + ' <small>' + tb('power.once') + '</small></h3>' +
            (wait ? '<p class="hint gp-wait">' + icon('timer') + ' ' + wait + '</p>' : '') +
            '<div class="gp-grid">' + btn('peek', C.power('peek'), tb('power.peek'), tb('power.peekSub'), 1) + btn('bomb', C.power('bomb'), L.ghostBomb, tb('power.bombSub'), 1) +
            btn('shuffle', C.power('shuffle'), tb('power.stir'), tb('power.stirSub'), 1) + btn('gift', C.power('gift'), L.ghostGift, tb(g.foods ? 'power.giftSub' : 'power.giftNone')) + '</div></div>';
        }
        // the powers are in view from the first frame; who you are now and where you finished sit in a small header beside the frog
        return h + '<div class="ph-out compact"><div class="out-row">' + C.frog() + '<div><b>' + tb('out.title') + '</b><span>' + tb('out.sub', { nth: ordinal(mine.place || left + 1), n: v.players.length }) + '</span></div></div>' + gh + '</div>' +
          '<div class="actionbar"><div class="ab-row rxr">' + rxBtn() + (v.turn ? '<div class="pk-wait-row ab-wait"><span class="aw-t">' + t('wait.playing', { av: av(v.turn, 'sm'), name: v.turn }) + '</span></div>' : '') + '</div></div>';
      }
      if (v.blind) {
        const bk = v.game + ':' + (v.turn === me ? 'mine' : 'wait') + ':' + v.players.map(p => p.blind ? 1 : 0).join('');
        if (bk !== blindKey) { blindKey = bk; blindMin = false; const end = Date.now() + 6000; blindMin = { end }; setTimeout(() => { if (blindMin && blindMin.end === end) { blindMin = true; render(); } }, 6000); }
        h = blindMin === true ? h.replace('<span class="pd-line">', '<button class="blind-badge" data-act="blind-open" title="' + L.blind + '">🙈</button><span class="pd-line">')
          : h + '<div class="blind-bar"><span>🙈 ' + tb('blind.bar') + '</span><button class="btn ghost sm" data-act="blind-min" title="' + t('hide') + '">–</button></div>';
      }

      const hand = v.hand.slice().sort((a, b) => C.ORDER.indexOf(a.t) - C.ORDER.indexOf(b.t) || a.id - b.id);
      h += fanHTML(hand);

      // The selection line floats just above the button row (over the foot of the hand): picking a card never moves the layout.
      const si = selInfo();
      let detail = '';
      const clr = '<button class="detail-clear" data-act="clear" aria-label="' + tb('sel.clearLabel') + '">✕ ' + tb('sel.clear') + '</button>';
      if (sel.size === 1) { const c = v.hand.find(x => sel.has(x.id)); if (c) detail = '<div class="detail">' + clr + '<span><b>' + C.DEFS[c.t].name + '</b>: ' + C.DEFS[c.t].desc + '</span></div>'; }
      else if (sel.size > 1) detail = si && !si.ok ? '<div class="detail">' + clr + '<span>' + esc(si.label) + '</span></div>' : '<div class="detail only-clr">' + clr + '</div>'; // playable: the button names it
      const canAct = myTurn && !v.pending && !v.prompt;
      // The button row holds the action of the moment, and only real actions. Nothing to do: the wait slot, with its clock.
      const pd = v.pending, pr = v.prompt;
      const haveNope = pd && v.hand.some(c => c.t === 'nope');
      const nopeErr = haveNope ? E.nopeBlocked(pd, me) : null;
      // the wait slot; its chip says what happens at zero (D12)
      const waitRow = (txt, end, total, zero) => '<div class="pk-wait-row ab-wait' + (end ? ' timed' : '') + '">' + (end ? clock({ end, total: total || 30000, zero, wait: true }) : '') + '<span class="aw-t">' + txt + '</span></div>';
      let row;
      if (pd && haveNope && !nopeErr) row = '<button class="btn nope-btn timed" data-act="nope">' + clock({ end: receivedAt + pd.ms, total: E.NOPE_MS, zero: tb('clock.goes'), pending: true }) + '✋ ' + L.nopeStamp + '</button>';
      else if (pd) row = waitRow(nopeErr && pd.nopes ? '✓ ' + logLine(nopeErr) : myTurn ? tb('wait.nopeWindow') : nopeErr ? logLine(nopeErr) : tb('wait.noNope'), receivedAt + pd.ms, E.NOPE_MS, tb('clock.goes'));
      else if (pr && !canAct) row = (pr.kind === 'garbage' ? (pr.waiting || []).indexOf(me) >= 0 : pr.player === me || pr.from === me || (pr.kind === 'pick' && pr.to === me))
        ? '<div class="pk-slot ab-slot solo" aria-hidden="true"></div>' // your own prompt: its modal carries the clock (one clock per screen)
        : waitRow(describePrompt(pr), receivedAt + pr.ms, pr.total || 30000, tb('clock.pick'));
      else if (canAct) {
        const idle = v.turnIdle && v.turnIdle.name === me;
        row = (si && si.ok ? '<button class="btn play" data-act="play">' + esc(si.label) + '</button>' : '<div class="pk-slot ab-slot" aria-hidden="true"></div>') +
          '<button class="btn draw' + (idle ? ' timed' : '') + '" data-act="draw">' + (idle ? clock({ end: receivedAt + v.turnIdle.ms, total: v.turnIdle.total, zero: tb('clock.draw'), ring: true, pending: true }) : '') + tb('draw') + '</button>';
      } else if (playing && v.turn) {
        const idle = v.turnIdle && v.turnIdle.name === v.turn && (v.away || []).indexOf(v.turn) < 0;
        row = waitRow(t('wait.playing', { av: av(v.turn, 'sm'), name: v.turn }), idle ? receivedAt + v.turnIdle.ms : 0, v.turnIdle && v.turnIdle.total, tb('clock.draw'));
      } else row = '';
      h += '<div class="actionbar">' + detail + '<div class="ab-row rxr">' + rxBtn() + row + '</div></div>';
      return h;
    }
    /* The end of a game is its own screen: the winner, then the story (who turned into a frog when, who corked how many),
       then the highlight. The buttons sit in the bottom row like every other screen. */
    function overHTML(v, me) {
      return endConfetti(36, 'ph') + '<section class="ph-over end"><div class="ov-win">' + av(v.winner, 'lg') + '<h2>' + icon('trophy') + ' ' + t('end.wins', { name: v.winner }) + '</h2>' +
        '<p>' + tb(v.winner === me ? 'end.lastMe' : 'end.lastDot') + '</p></div>' +
        storyHTML(v, me) + highlightHTML(v.highlight) + '</section>' +
        '<div class="actionbar over-bar">' + backBtn(v, receivedAt, true) + '</div>';
    }

    /* No big screen watching (an online game): the turn box shows the table instead — whose turn it is, their hand
       face-down with the cards they lift raised, what they played this turn (slapped down), and the latest line of the log. */
    function tableBoxHTML(v, noLog) {
      const p = v.players.find(x => x.name === v.turn);
      if (!p) return '';
      if (phHold && phHold.name !== p.name) phHold = null;
      const held = phHold ? phHold.idx : [], n = Math.min(p.count, 14);
      const evs = v.events || [];
      let k = -1; evs.forEach((e, i) => { if (e.type === 'turn') k = i; });
      // an instant card (Double Trouble…) works at once, so its turn change comes after it: keep it on the table until
      // its Not Today window closes
      const pdI = v.pending && v.pending.instant ? v.pending : null;
      if (pdI) for (let i = k; i >= 0; i--) if (evs[i].type === 'play' && evs[i].by === pdI.by && evs[i].card === pdI.card) { k = i - 1; break; }
      const plays = evs.slice(k + 1).filter(e => e.type === 'play' || e.type === 'nope');
      if (phSeenPlay === null) phSeenPlay = evs.length ? evs[evs.length - 1].seq : 0;
      const fresh = plays.filter(e => e.seq > phSeenPlay).map(e => e.seq);
      phSeenPlay = Math.max(phSeenPlay, evs.length ? evs[evs.length - 1].seq : 0);
      const away = (v.away || []).indexOf(p.name) >= 0;
      const piles = [];
      plays.forEach(e => {
        if (e.type === 'nope') { if (piles.length) piles[piles.length - 1].nopes.push(e); }
        else piles.push({ e, cards: e.cards || Array.from({ length: e.count || 1 }, () => e.card), nopes: [] });
      });
      const newest = v.pending && plays.length ? plays[plays.length - 1].seq : -1; // gold: newest card(s) while the Not Today window is open
      const shownPiles = piles.slice(-3);
      let effIdx = -1; shownPiles.forEach((pl, i) => { if (!(v.pending && i === shownPiles.length - 1) && pl.nopes.length % 2 === 0) effIdx = i; });
      const groups = shownPiles.map((pl, i, arr) => {
        const open = !!v.pending && i === arr.length - 1, e = pl.e;
        const cancel = !open && pl.nopes.length % 2 === 1; // odd: the Not Today pile goes on top; even: it tucks under the play (they cancelled each other)
        const under = !open && pl.nopes.length && !cancel, effect = !open && !cancel && i === effIdx;
        return '<div class="pt-g' + (fresh.indexOf(e.seq) >= 0 ? ' slap' : '') + (cancel ? ' cancel' : '') + (open && pl.nopes.length ? ' aimed' : '') + (under ? ' under' : '') + (effect ? ' effect' : '') + (e.seq === newest ? ' breathe' : '') + '">' +
          '<div class="pt-gc">' + pl.cards.map((t, k) => C.card(t, { noDesc: true, cls: 'pt-card', style: '--i:' + k + ';--k:' + pl.cards.length })).join('') +
          (pl.nopes.length ? '<div class="pt-nopes' + (cancel ? ' merged' : under ? ' tucked' : '') + '">' + pl.nopes.map((n, j) => C.card('nope', { noDesc: true, cls: 'pt-card pt-nope' + (fresh.indexOf(n.seq) >= 0 ? ' slap' : '') + (n.seq === newest ? ' breathe' : ''), style: '--j:' + j })).join('') + '</div>' : '') +
          (cancel ? '<b class="pt-res">' + tb('nope.cancelled') + '</b>' : '') + (under ? '<b class="pt-nres out">' + tb('nope.cancelled') + '</b>' : '') + '</div>' +
          '<small>' + (e.by !== p.name ? esc(e.by) + ' ' : '') + (e.target ? '→ ' + esc(e.target) : '') + (pl.nopes.length ? ' ✋' + pl.nopes.map(n => esc(n.by)).join(' ✋') : '') + '</small></div>';
      }).join('');
      const last = (v.log || [])[v.log.length - 1] || '';
      return '<div class="ph-turn other table-box"><div class="pt-row">' + av(p.name, 'md') + '<span>' + tb('turn.whose', { name: p.name }) + '</span>' +
        (v.turnsLeft > 1 ? ' <i class="tz-x">×' + v.turnsLeft + '</i>' : '') + (away ? ' <span class="pt-bot">' + icon('bot') + '</span>' : '') + '</div>' +
        '<div class="pt-table"><div class="pt-hand" style="--n:' + n + '">' + Array.from({ length: n }, (_, i) => '<i class="' + (held.indexOf(i) >= 0 ? 'up' : '') + '" style="--i:' + i + '">' + C.back() + '</i>').join('') + '</div>' +
        '<div class="pt-played">' + (groups || '<span class="pt-none">' + tb('turn.nothing') + '</span>') + '</div></div>' +
        (last ? '<div class="pt-log' + (noLog ? ' quiet' : '') + '">' + (noLog ? '&nbsp;' : logLine(last)) + '</div>' : '') + '</div>'; // a quiet log keeps its line: the hand never jumps
    }

    /* Cards held like a real hand: overlapping, fanned on an arc. The hand fills the space between the status strip and
       the button row (measured after each render, handH): the card size comes from that height as well as the width, so the
       screen never scrolls. Five or more cards go in two rows when two rows still get near full-size cards; over 8 always do. */
    let handH = 0, handRaf = 0;
    function fanHTML(hand) {
      if (!hand.length) return '<section class="fan-hand empty"><p class="hint center">' + tb('hand.empty') + '</p></section>';
      const cw = Math.min(document.documentElement.clientWidth || window.innerWidth, 560) - 24;
      const n = hand.length, H = handH || Math.max(180, (window.innerHeight || 760) - 330);
      const capFor = per => Math.min(150, Math.round(cw * (per <= 3 ? 0.4 : per <= 4 ? 0.36 : 0.31)));
      const fitH = r => Math.floor((H - 14 - r * 26) / (r * 1.4)); // a row is 1.4 card widths tall plus 26px for the lifted card
      const per2 = Math.ceil(n / 2), W1 = Math.min(capFor(n), fitH(1)), W2 = Math.min(capFor(per2), fitH(2));
      const two = n > 8 || (n >= 5 && W2 >= W1 * 0.92);
      const rows = two ? [hand.slice(0, per2), hand.slice(per2)] : [hand];
      const W = Math.max(48, two ? W2 : W1);
      const pad = Math.round(W * 0.22) + 8; // room for the outer cards' tilt, plus 8px from the screen edge
      const combo = sel.size > 0 && sel.size < 3 && view.hand.some(fits);
      // Picked cards and the cards that would join them open up a wider gap, so the next one stays easy to tap
      // (a pair in the middle of the hand no longer hides its partner); the other cards squeeze together.
      const wide = c => sel.has(c.id) || (combo && fits(c));
      return '<section class="fan-hand' + (combo ? ' combo' : '') + (sel.size > 1 ? ' multi' : '') + '" style="--w:' + W + 'px">' + rows.map((row, ri) => {
        const n = row.length, mid = (n - 1) / 2, avail = cw - W - 2 * pad;
        const step = n > 1 ? Math.min(W * 0.78, avail / (n - 1)) : 0;
        let gaps = row.slice(0, -1).map(() => step);
        const k = row.slice(0, -1).filter(wide).length;
        if (k && sel.size) {
          const gmin = Math.min(step, W * 0.2), P = Math.min(W * 0.8, (avail - (n - 1 - k) * gmin) / k);
          if (P > step) {
            const g = n - 1 - k ? Math.min(step, (avail - k * P) / (n - 1 - k)) : 0;
            gaps = row.slice(0, -1).map(c => wide(c) ? P : g);
          }
        }
        const total = gaps.reduce((a, b) => a + b, 0), x0 = (cw - (W + total)) / 2;
        let x = x0;
        const ang = Math.min(6, 36 / n);
        return '<div class="fan-row">' + row.map((c, i) => {
          const d = i - mid, cx = x; x += gaps[i] || 0;
          const style = '--x:' + cx.toFixed(1) + 'px;--r:' + (d * ang).toFixed(1) + 'deg;--y:' + (Math.abs(d) * Math.abs(d) * 2.2).toFixed(1) + 'px;--z:' + (ri * 40 + i + 1) + ';z-index:var(--z)';
          return C.card(c.t, { cls: 'in-fan' + (sel.has(c.id) ? ' picked' : '') + (combo && fits(c) ? ' fits' : ''), attrs: ' data-act="zoom" data-id="' + c.id + '"', style: '--w:' + W + 'px;' + style });
        }).join('') + '</div>';
      }).join('') + '</section>';
    }
    // after a render: if the hand's box changed height (a banner came or went, the window resized), size the cards again
    function remeasureHand() {
      const fh = document.querySelector('.fan-hand');
      if (!fh) return;
      const hh = fh.clientHeight;
      if (hh > 40 && Math.abs(hh - handH) > 4) { handH = hh; if (!handRaf) handRaf = requestAnimationFrame(() => { handRaf = 0; render(); }); }
    }
    addEventListener('resize', () => { if (!handRaf) handRaf = requestAnimationFrame(() => { handRaf = 0; handH = 0; render(); }); });
    function sortedHand() { return view.hand.slice().sort((a, b) => C.ORDER.indexOf(a.t) - C.ORDER.indexOf(b.t) || a.id - b.id); }

    function zoomHTML() {
      const hand = sortedHand();
      const i = hand.findIndex(c => c.id === ui.id);
      if (i < 0) { ui = null; return ''; }
      const c = hand[i], picked = sel.has(c.id);
      const myTurn = view.phase === 'play' && view.turn === view.me && !view.pending && !view.prompt;
      const solo = E.ACTIONS.indexOf(c.t) >= 0 || c.t === 'hidden';
      const keepOnly = ['defuse', 'nope', 'charm', 'bomb', 'hidden'].indexOf(c.t) >= 0;
      const ps = keepOnly ? [] : partners(c);
      let tip = '';
      if (c.t === 'hidden') tip = tb('zoom.hidden');
      else if (c.t === 'charm' || c.t === 'defuse') tip = tb('sel.keep');
      else if (c.t === 'bomb') tip = tb('zoom.bomb');
      else if (c.t === 'nope') tip = tb('zoom.nope');
      else if (isFood(c.t)) tip = ps.length ? tb('zoom.have', { n: ps.length + 1 }) : fiveOK() ? tb('zoom.five') : tb('zoom.noMatch');
      else if (ps.length) tip = tb('zoom.haveCombo', { n: ps.length + 1 });
      const canSel = !keepOnly && (!isFood(c.t) || ps.length > 0 || picked || fiveOK());
      const selLabel = picked ? '✓ ' + tb('zoom.selected') : !canSel ? tb('zoom.needs') : sel.size && !fits(c) ? tb('zoom.instead') : tb('zoom.select');
      const playBtn = solo && myTurn ? '<button class="btn" data-act="playnow" data-id="' + c.id + '">▶ ' + tb('zoom.playNow') + '</button>' : '';
      const selBtn = keepOnly || (!canSel && !picked) ? '' : '<button class="btn' + (playBtn ? ' ghost' : '') + '" data-act="pick" data-id="' + c.id + '"' + (canSel ? '' : ' disabled') + '>' + selLabel + '</button>';
      const btns = playBtn ? selBtn + playBtn : selBtn; // the ✕ closes; no second Close button
      const age = ui.at ? Date.now() - ui.at : 1e9, enter = age < 500 ? ' in-up' : '';
      const slots = [-2, -1, 0, 1, 2].filter(k => hand[i + k]).map(k => '<div class="zslot' + (k ? '' : ' zoom-lift') + '" data-k="' + k + '" style="' + zoomPose(k + zoomP) + '">' +
        C.card(hand[i + k].t, { cls: 'zoom-card' + (sel.has(hand[i + k].id) ? ' sel' : '') }) + '</div>').join('');
      return '<div class="modal-bg zoom-bg"><button class="zoom-corner" data-act="close" aria-label="' + t('close') + '"></button><div class="zoom">' +
        '<div class="zoom-nav"><button class="btn ghost sm" data-act="znav" data-d="-1"' + (i ? '' : ' disabled') + '>‹</button>' +
        '<span>' + (i + 1) + ' / ' + hand.length + '</span>' +
        '<button class="btn ghost sm" data-act="znav" data-d="1"' + (i < hand.length - 1 ? '' : ' disabled') + '>›</button>' +
        '<button class="icon-btn zoom-x" data-act="close" title="' + t('close') + '">' + icon('close') + '</button></div>' +
        '<div class="zoom-stage"><div class="zoom-hand' + enter + '" style="--d:' + (-Math.min(age, 1e4)) + 'ms">' + slots + '</div>' +
        '<p class="zoom-swipe">' + tb('zoom.swipe') + '</p></div>' +
        (tip ? '<p class="zoom-tip">' + tip + '</p>' : '') +
        '<div class="zoom-btns">' + btns + '</div></div></div>';
    }

    // the tray of reactions, opened from the 💬 slot: standard emoji, then the gamer phrases as text chips
    function trayHTML() {
      return '<div class="react-tray" role="dialog" aria-label="' + t('rx.title') + '"><div class="rt-emo">' + Object.keys(RX.EMOJI).map(k => '<button data-act="react" data-e="' + k + '"><span class="rf-e">' + RX.EMOJI[k] + '</span></button>').join('') + '</div>' +
        '<div class="rt-ph">' + RX.PHRASES.map(k => '<button class="rt-chip" data-act="react" data-e="' + k + '">' + t('rx.' + k) + '</button>').join('') + '</div></div>';
    }
    // the tray sits just above the 💬 button, its left edge on the button's
    function placeTray() {
      const tr = document.querySelector('.react-tray'), b = document.querySelector('.rx-btn');
      document.querySelectorAll('.rx-btn').forEach(x => x.classList.toggle('on', reactOpen));
      if (!tr) return;
      const r = b ? b.getBoundingClientRect() : null;
      tr.style.bottom = Math.round(r ? innerHeight - r.top + 8 : 120) + 'px';
      tr.style.left = Math.round(r ? Math.max(8, Math.min(r.left, innerWidth - tr.offsetWidth - 8)) : 8) + 'px';
    }
    // a game's pinned button row (.pk-act) gets the 💬 slot first: its own content moves into .rx-main beside it
    function rxIntoRow(html) {
      if (html.indexOf('data-act="react-open"') >= 0) return html; // the row already has it (backBtn)
      const open = '<div class="pk-act">', i = html.indexOf(open);
      if (i < 0) return html;
      let depth = 1, j = i + open.length;
      const re = /<div\b|<\/div>/g; re.lastIndex = j;
      let m;
      while ((m = re.exec(html))) { depth += m[0] === '</div>' ? -1 : 1; if (!depth) break; }
      if (!m) return html;
      return html.slice(0, i) + '<div class="pk-act rxp"><div class="rx-in">' + rxBtn() + '<div class="rx-main">' + html.slice(j, m.index) + '</div></div></div>' + html.slice(m.index + 6);
    }
    // the language setting (D13): English only for now; the long-text pseudo-locale shows while it is on
    function langHTML() {
      const L2 = Object.assign({}, I18N.LANGS, I18N.LONG ? { 'xx-long': 'Long text test' } : {});
      return '<div class="pk-opt lang-row"><span>' + t('menu.lang') + '</span><select data-lang aria-label="' + t('menu.lang') + '">' +
        Object.keys(L2).map(k => '<option value="' + k + '"' + ((I18N.LONG ? 'xx-long' : I18N.lang) === k ? ' selected' : '') + '>' + esc(L2[k]) + '</option>').join('') + '</select></div>';
    }
    document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-lang]')) I18N.setLang(e.target.value); });
    function shareHTML() {
      return '<div class="share-box"><div class="pqr" data-own></div><div class="share-txt"><div class="share-code">' + code + '</div>' +
        '<p class="share-url">' + esc((baseUrl() + '?room=' + code).replace(/^https?:\/\//, '')) + '</p>' +
        '<div class="share-btns"><button class="btn sm" data-act="copylink">' + icon('share') + ' ' + t('share.copy') + '</button>' +
        (navigator.share ? '<button class="btn sm ghost" data-act="share">' + t('share.share') + '</button>' : '') + '</div>' + notifyBtn('data-act') + '</div></div>';
    }
    function roomMenuHTML() {
      const v = view, me = v.me, others = v.players.filter(p => p.alive && p.name !== me);
      let b = shareHTML();
      if (v.phase === 'play' && v.host === me) { // the host's tools (the server checks this too); Leave room covers yourself
        b += '<h4>' + t('menu.host') + '</h4>' +
          (others.length ? '<div class="rm-kick"><span>' + t('menu.remove') + '</span>' + others.map(p => '<button class="chip-btn" data-act="kick" data-name="' + esc(p.name) + '">' + av(p.name, 'sm') + esc(p.name) + '</button>').join('') + '</div>' : '') +
          '<button class="btn ghost" data-act="abort">⏹ ' + t('menu.endAll') + '</button>';
      }
      if (v.demo) b += cheatsHTML();
      b += langHTML();
      b += '<button class="btn ghost" data-act="home">' + icon('leave') + ' ' + t('menu.leave') + '</button>';
      return wrapModal(t('menu.title'), b, true, null, t('close')).replace('<div class="modal-bg">', '<div class="modal-bg" data-act="bgclose">').replace('<div class="modal">', '<div class="modal room-modal">'); // a menu: nothing to cancel; a tap outside closes it
    }
    // DEMO room only (demo.js): hand yourself cards, rig the deck, jump the turn, sit in another seat
    function cheatsHTML() {
      const v = view, d = v.demo, play = v.phase === 'play', mode = (ui && ui.cheat) || 'give';
      if (modOf(v)) {
        const seatP = (play ? v.players.map(p => p.name) : v.claims).filter(n => n !== v.me);
        return '<h4>🛠 ' + t('cheat.title') + ' <small>' + t('cheat.demo') + '</small></h4><div class="cheats">' +
          (play ? '' : '<div class="ch-row"><span>' + t('cheat.seats') + '</span><button class="btn sm ghost" data-act="cheat" data-k="addbot"' + (v.claims.length >= (v.seatCap || 8) ? ' disabled' : '') + '>+ ' + t('lobby.bot') + '</button><button class="btn sm ghost" data-act="cheat" data-k="rmbot">− ' + t('lobby.bot') + '</button><small>' + v.claims.length + ' / ' + (v.seatCap || 8) + '</small></div>') +
          '<div class="ch-row"><span>' + t('cheat.bots') + '</span>' + ['fast', 'normal', 'slow'].map(k => '<button class="btn sm' + (d.speed === k ? '' : ' ghost') + '" data-act="cheat" data-k="speed" data-arg="' + k + '">' + t('cheat.' + k) + '</button>').join('') +
          '<button class="btn sm' + (d.paused ? '' : ' ghost') + '" data-act="cheat" data-k="pause">' + (d.paused ? '▶ ' + t('cheat.resume') : '⏸ ' + t('cheat.pause')) + '</button></div>' +
          (seatP.length ? '<div class="ch-row"><span>' + t('cheat.playAs') + '</span>' + seatP.map(n => '<button class="btn sm ghost" data-act="cheat" data-k="seat" data-arg="' + esc(n) + '">' + av(n, 'sm') + esc(n) + '</button>').join('') + '</div>' : '') +
          '<div class="ch-row"><button class="btn sm ghost" data-act="cheat" data-k="reset">↺ ' + t('cheat.reset') + '</button></div></div>';
      }
      const types = C.ORDER.concat(['bomb', 'mega']).filter((t, i, a) => a.indexOf(t) === i && C.DEFS[t]);
      const seat = (play ? v.players.map(p => p.name) : v.claims).filter(n => n !== v.me);
      return '<h4>🛠 ' + t('cheat.title') + ' <small>' + t('cheat.demo') + '</small></h4><div class="cheats">' +
        '<div class="ch-row"><button class="btn sm' + (mode === 'give' ? '' : ' ghost') + '" data-act="cheat-mode" data-arg="give">' + tb('cheat.give') + '</button>' +
        '<button class="btn sm' + (mode === 'top' ? '' : ' ghost') + '" data-act="cheat-mode" data-arg="top"' + (play ? '' : ' disabled') + '>' + tb('cheat.top') + '</button></div>' +
        '<div class="ch-cards">' + types.map(t => '<button data-act="cheat" data-k="' + mode + '" data-arg="' + t + '" title="' + esc(C.DEFS[t].name) + '">' + C.card(t, { cls: 'mini-card', noDesc: true }) + '</button>').join('') + '</div>' +
        (play ? '<div class="ch-row"><button class="btn sm ghost" data-act="cheat" data-k="myturn">▶ ' + tb('cheat.myTurn') + '</button><button class="btn sm ghost" data-act="cheat" data-k="peek">' + tb('cheat.peek') + '</button>' +
          '<button class="btn sm ghost" data-act="cheat" data-k="shortdeck">' + tb('cheat.short') + '</button><button class="btn sm ghost" data-act="cheat" data-k="clearhand">' + tb('cheat.empty') + '</button></div>' : '') +
        (play ? '' : '<div class="ch-row"><span>' + t('cheat.seats') + '</span><button class="btn sm ghost" data-act="cheat" data-k="addbot"' + (v.claims.length >= (v.seatCap || 8) ? ' disabled' : '') + '>+ ' + t('lobby.bot') + '</button><button class="btn sm ghost" data-act="cheat" data-k="rmbot">− ' + t('lobby.bot') + '</button><small>' + v.claims.length + ' / ' + (v.seatCap || 8) + '</small></div>') +
          '<div class="ch-row"><span>' + t('cheat.bots') + '</span>' + ['fast', 'normal', 'slow'].map(k => '<button class="btn sm' + (d.speed === k ? '' : ' ghost') + '" data-act="cheat" data-k="speed" data-arg="' + k + '">' + t('cheat.' + k) + '</button>').join('') +
        '<button class="btn sm' + (d.paused ? '' : ' ghost') + '" data-act="cheat" data-k="pause">' + (d.paused ? '▶ ' + t('cheat.resume') : '⏸ ' + t('cheat.pause')) + '</button></div>' +
        (seat.length ? '<div class="ch-row"><span>' + t('cheat.playAs') + '</span>' + seat.map(n => '<button class="btn sm ghost" data-act="cheat" data-k="seat" data-arg="' + esc(n) + '">' + av(n, 'sm') + esc(n) + '</button>').join('') + '</div>' : '') +
        '<div class="ch-row"><button class="btn sm ghost" data-act="cheat" data-k="reset">↺ ' + t('cheat.reset') + '</button></div></div>';
    }

    function modalHTML() {
      if (!view) return '';
      const v = view, me = v.me;
      const pr = v.prompt;
      const tm = pr ? { end: receivedAt + pr.ms, total: pr.total || 30000, zero: tb(pr.kind === 'alter' ? 'clock.keep' : 'clock.pick') } : null;
      // forced prompts from the game come first
      if (v.phase === 'play' && pr && pr.kind === 'arrange' && pr.from === me) {
        const byId = {}; v.hand.forEach(c => { byId[c.id] = c; });
        if (arrangeOrder.length !== v.hand.length || arrangeOrder.some(id => !byId[id])) arrangeOrder = v.hand.map(c => c.id);
        const an = arrangeOrder.length, aw = Math.round(Math.min(120, (Math.min(document.documentElement.clientWidth || 390, 520) - 70) / (1 + (an - 1) * 0.55)));
        return wrapModal('🫳 ' + tb('modal.arrange', { name: pr.to }), '<div class="arr-fan" style="--w:' + aw + 'px">' +
          arrangeOrder.map((id, i) => C.card(byId[id].t, { cls: 'arr-card', noDesc: true, style: '--i:' + i + ';--n:' + an })).join('') + '</div>' +
          '<div class="ab-row arr-btns"><button class="btn ghost" data-act="arr-shuffle">🔀 ' + tb('modal.shuffle') + '</button><button class="btn" data-act="arr-done">✋ ' + tb('modal.holdOut') + '</button></div>', false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'pick' && pr.to === me) {
        return wrapModal('🫳 ' + tb('modal.pickFrom', { name: pr.from }), pickFan(pr.n, pr.lifted, { click: true, big: true }), false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'pick' && pr.from === me) {
        return wrapModal('😬 ' + tb('modal.beingPicked', { name: pr.to }), pickFan(v.hand.length, pr.lifted, { cards: v.hand, big: true }), false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'garbage' && (pr.waiting || []).indexOf(me) >= 0) {
        return wrapModal('🗑️ ' + L.garbage + '!', '<p>' + tb('modal.throw') + (v.blind ? ' ' + tb('modal.blind') : '') + '</p>' +
          fitGrid(grouped(v.hand, 'junk')), false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'favor' && pr.from === me) {
        return wrapModal('🤏 ' + tb('modal.favor', { name: pr.to }), '<p>' + tb('modal.choose') + '</p>' +
          fitGrid(grouped(v.hand, 'give')), false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'dig' && pr.player === me && v.digCards) {
        const types = C.ORDER.filter(t => v.digCards[t]);
        return wrapModal('♻️ ' + tb('modal.dig'), fitGrid(types.map(t => [t, ' data-act="dig" data-t="' + t + '"', v.digCards[t] > 1 ? '×' + v.digCards[t] : ''])), false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'defuse' && pr.player === me) {
        const n = v.deckCount;
        const opts = [['0', tb('pos.top')], ['1', tb('pos.nth', { nth: ordinal(2) })], ['2', tb('pos.nth', { nth: ordinal(3) })], ['-1', tb('pos.bottom')], ['random', '🎲 ' + tb('pos.random')]]
          .filter(o => o[0] === '-1' || o[0] === 'random' || +o[0] <= n);
        return wrapModal('🍾 ' + tb('modal.corked'), C.card('defuse', { cls: 'modal-card', noDesc: true }) +
          '<p>' + tb('modal.hide', { n }) + '</p><div class="opt-list">' +
          opts.map(o => '<button class="btn" data-act="defuse" data-pos="' + o[0] + '"' + (o[0] === 'random' ? ' data-zero' : '') + '>' + o[1] + '</button>').join('') + '</div>', false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'mega' && pr.player === me) {
        const n = v.deckCount;
        const opts = [['0', tb('pos.topMega')]].concat([1, 2, 3, 4].map(i => [String(i), tb('pos.nth', { nth: ordinal(i + 1) })]), [['-1', tb('pos.bottom')], ['random', '🎲 ' + tb('pos.random')]])
          .filter(o => o[0] === '-1' || o[0] === 'random' || +o[0] <= n);
        return wrapModal('🌋 ' + tb('modal.drewMega'), C.card('mega', { cls: 'modal-card' }) +
          '<p>' + tb('modal.megaBack') + '</p><div class="opt-list">' +
          opts.map(o => '<button class="btn" data-act="defuse" data-pos="' + o[0] + '"' + (o[0] === 'random' ? ' data-zero' : '') + '>' + o[1] + '</button>').join('') + '</div>', false, tm);
      }
      if (v.phase === 'play' && pr && pr.kind === 'alter' && pr.player === me && v.alterCards) {
        const byId = {}; v.alterCards.forEach(c => { byId[c.id] = c; });
        if (alterOrder.length !== v.alterCards.length || alterOrder.some(id => !byId[id])) alterOrder = v.alterCards.map(c => c.id);
        // five cards (Rewrite Fate) go 3 + 2, so each is big enough to read; the numbered slots stay put under the cards
        const n = alterOrder.length, cols = n >= 5 ? 3 : n, W0 = Math.min(document.documentElement.clientWidth || 400, 520) - 64;
        const aw = Math.min(n >= 5 ? 110 : 120, Math.floor((W0 - (cols - 1) * 8) / cols));
        return wrapModal('🔮 ' + tb('modal.alter'), '<p>' + tb('modal.drag') + '</p>' +
          '<div class="alter-wrap" style="--w:' + aw + 'px;--cols:' + cols + '"><div class="alter-slots">' + alterOrder.map((id, i) => '<b class="as-n">#' + (i + 1) + (i ? '' : ' ' + tb('modal.next')) + '</b>').join('') + '</div>' +
          '<div class="alter-h drag">' +
          alterOrder.map((id, i) => '<div class="ah" data-ai="' + i + '">' + C.card(byId[id].t, { cls: 'alter-card', noDesc: true }) + '</div>').join('') +
          '</div></div><button class="btn big" data-act="adone">✓ ' + t('done') + '</button>', false, tm);
      }
      if (!ui) return '';
      if (ui.kind === 'zoom') return zoomHTML();
      if (ui.kind === 'ggift') {
        return wrapModal('🎁 ' + L.ghostGift, '<p>' + tb('modal.gift') + '</p><div class="opt-list">' +
          v.players.filter(p => p.alive).map(p => '<button class="btn target" data-act="ggift" data-name="' + esc(p.name) + '">' + av(p.name, 'md') + '<span class="tg-name">' + esc(p.name) + '</span>' + miniStack(p.count) + '</button>').join('') + '</div>', true);
      }
      if (ui.kind === 'room') return roomMenuHTML();
      if (ui.kind === 'rules') return wrapModal('🧪 ' + t('lobby.howTo'), rulesTilesHTML() + libraryHTML(v.packs, false), true, null, t('close')).replace('<div class="modal-bg">', '<div class="modal-bg" data-act="bgclose">').replace('<div class="modal">', '<div class="modal rules-modal">');
      if (ui.kind === 'peek') {
        return wrapModal('🔮 ' + tb('modal.future'), '<p>' + tb('modal.nextDraw') + '</p><div class="modal-hand peek">' +
          (ui.cards.length ? ui.cards.map((c, i) => '<div class="peek-slot"><span>#' + (i + 1) + '</span>' + C.card(c) + '</div>').join('') : '<p>' + tb('modal.deckEmpty') + '</p>') +
          '</div><button class="btn big" data-act="close">' + t('gotIt') + '</button>', false);
      }
      if (ui.kind === 'target') {
        const others = v.players.filter(p => p.alive && p.name !== me);
        return wrapModal(tb('modal.target'), '<div class="opt-list">' + others.map(p =>
          '<button class="btn target" data-act="target" data-name="' + p.name + '"' + (p.count || (ui.si && ui.si.anyTarget) ? '' : ' disabled') + '>' + av(p.name, 'md') + '<span class="tg-name">' + esc(p.name) + '</span>' + miniStack(p.count) + '</button>').join('') + '</div>', true);
      }
      if (ui.kind === 'named') {
        return wrapModal(tb('modal.named', { name: ui.target }), '<div class="named-grid">' +
          C.ORDER.filter(k => k !== 'bomb' && k !== 'mega' && k !== 'hidden' && C.inGame(v.packs).indexOf(k) >= 0).map(k => '<button class="named" data-act="named" data-t="' + k + '"><span>' + C.art(k) + '</span>' + L[k] + '</button>').join('') + '</div>', true);
      }
      return '';
    }
    // One card per name, in hand order, with ×N when you hold more than one (any copy is the same card to give away).
    function grouped(hand, act) {
      if (hand.some(c => c.t === 'hidden')) return hand.map(c => [c.t, ' data-act="' + act + '" data-id="' + c.id + '"']); // blind: each face-down card is its own guess
      const by = {};
      hand.forEach(c => { (by[c.t] = by[c.t] || []).push(c); });
      return C.ORDER.filter(t => by[t]).concat(Object.keys(by).filter(t => C.ORDER.indexOf(t) < 0))
        .map(t => [t, ' data-act="' + act + '" data-id="' + by[t][0].id + '"', by[t].length > 1 ? '×' + by[t].length : '']);
    }
    /* Cards to choose from, all on one screen: more cards → smaller cards and more columns, never a scroll. */
    function fitGrid(items) {
      const n = Math.max(1, items.length), W = Math.min(document.documentElement.clientWidth || 390, 520) - 56,
        H = (window.innerHeight || 760) - 210;
      let best = { w: 0, cols: 3 };
      for (let cols = 2; cols <= 6; cols++) {
        const rows = Math.ceil(n / cols), w = Math.min((W - (cols - 1) * 8) / cols, ((H - (rows - 1) * 8) / rows) * 5 / 7, 170);
        if (w > best.w + 0.5) best = { w, cols };
      }
      const w = Math.floor(best.w);
      return '<div class="fit-grid" style="--w:' + w + 'px;grid-template-columns:repeat(' + best.cols + ',' + w + 'px)">' +
        items.map(it => '<div class="fg">' + C.card(it[0], { attrs: it[1], cls: 'pick', noDesc: w < 115 }) + (it[2] ? '<b class="fg-n">' + it[2] + '</b>' : '') + '</div>').join('') + '</div>';
    }
    function wrapModal(title, body, closable, timer, closeLabel) {
      const o = timer && { end: timer.end, total: timer.total, zero: timer.zero || tb('clock.pick'), pending: true };
      // the ring + chip go on the button zero presses (D12): one marked data-zero (Random: the timeout's own choice), else Done
      const ZB = /<button class="btn([^"]*)"([^>]*\sdata-zero\b[^>]*)>/, DB = /<button class="btn( big)?" data-act="(arr-done|adone)">/;
      const confirm = o && (ZB.test(body) || DB.test(body));
      if (confirm) body = ZB.test(body) ? body.replace(ZB, (m0, cls, rest) => '<button class="btn' + cls + ' timed"' + rest + '>' + clock(Object.assign({ ring: true }, o)))
        : body.replace(DB, (m0, big, act) => '<button class="btn' + (big || '') + ' timed" data-act="' + act + '">' + clock(Object.assign({ ring: true }, o)));
      // no confirm button to ring: the chip sits in the title row, beside what you are asked to do (D12)
      return '<div class="modal-bg"><div class="modal">' + (o && !confirm ? '<div class="modal-head"><h3>' + title + '</h3>' + clock(o) + '</div>' : '<h3>' + title + '</h3>') + body +
        (closable ? '<button class="btn ghost" data-act="close">' + (closeLabel || t('cancel')) + '</button>' : '') + '</div></div>';
    }

    render();
    link = roomLink(code, 'player', clientId, onMsg, st => {
      status = st;
      if (st !== 'online' && view) view.stale = true;
      render();
    });
  }


  /* ---------------- boot ---------------- */
  // A phone that opens the TV page (e.g. a link copied from the laptop's address bar) would host its own empty room.
  if (params.has('host') && looksLikePhone && !params.has('really')) {
    document.body.className = 'landing';
    $app.innerHTML = '<div class="land"><h1>📱 ' + t('tvpage.title') + '</h1>' +
      '<p>' + t('tvpage.p') + '</p>' +
      '<h2>' + t('tvpage.join') + '</h2><p>' + t('tvpage.type') + '</p>' +
      '<form id="joinf"><input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="' + t('land.codePh') + '"> <button class="btn big">' + t('lobby.join') + '</button></form>' +
      '<p class="hint" style="margin-top:2em"><a href="?host&really" style="color:inherit">' + t('tvpage.really') + '</a></p></div>';
    document.getElementById('joinf').onsubmit = e => {
      e.preventDefault();
      const c = document.getElementById('code').value.trim().toUpperCase();
      if (c.length === 4) location.href = baseUrl() + '?room=' + c;
    };
  } else if (params.has('host')) startHost();
  else if (params.get('room')) startPlayer(params.get('room').toUpperCase().slice(0, 4));
  else if (params.has('tutorial')) { landing(); Tutorial.open({ mega: true, charms: true }, () => { history.replaceState(null, '', baseUrl()); }); }
  else landing();
})();
