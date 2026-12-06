/* Boom Brew — a self-running tutorial for the big screen (works on phones too).
   Animated scenes built from the real cards; auto-advances, with pause / back / next. */
(function () {
  'use strict';
  const C = window.Cards, L = C.L, tb = C.tb; // the names and texts come from Boom Brew's string table
  const card = (t, cls) => C.card(t, { cls: 'tt-card ' + (cls || ''), noDesc: true });
  const back = cls => C.back('tt-card ' + (cls || ''));
  const pw = (k, name) => '<span class="tt-pw">' + C.power(k) + '<b>' + name + '</b></span>'; // the frog powers, painted, named as in the game
  const who = (n, c) => '<span class="tt-av" style="background:' + c + '">' + n + '</span>';

  function scenes(packs) {
    const T = (title, k, stage) => ({ title, sub: tb('tut.' + k + '.sub'), text: tb('tut.' + k + '.text'), stage });
    const list = [
      T(L.game, 's1', '<img class="tt-scene" src="art/brew/scene.webp?v=2" alt="" onerror="this.remove()">'),
      T(tb('tut.s2.title'), 's2', '<div class="tt-row"><div class="tt-hand">' + card('skip', 'tt-play') + card('toad') + card('favor') + '</div><div class="tt-arrow">→</div><div class="tt-discard"><span>' + tb('tut.played') + '</span></div></div>' +
          '<div class="tt-row"><div class="tt-deck">' + back('tt-stack') + back('tt-draw') + '</div><div class="tt-arrow">→</div><div class="tt-label">' + tb('tut.yourHand') + '</div></div>'),
      T(tb('tut.s3.title'), 's3', '<div class="tt-row">' + card('bomb', 'tt-shake') + '<div class="tt-plus">+</div>' + card('defuse', 'tt-splash') + '<div class="tt-arrow">=</div><div class="tt-big">😮‍💨</div></div>' +
          '<div class="tt-row tt-late"><div class="tt-deck">' + back('tt-stack') + back('tt-stack s2') + '</div><div class="tt-label">' + tb('tut.hidden') + '</div></div>'),
      T(tb('tut.s4.title'), 's4', '<div class="tt-row">' + card('skip', 'tt-pop') + card('attack', 'tt-pop d2') + '</div>'),
      T(tb('tut.s5.title'), 's5', '<div class="tt-row">' + card('future', 'tt-pop') + '<div class="tt-peek">' + card('garlic', 'tt-flip') + card('bomb', 'tt-flip d2') + card('nope', 'tt-flip d3') + '</div>' + card('shuffle', 'tt-pop d3') + '</div>'),
      T(tb('tut.s6.title'), 's6', '<div class="tt-row">' + card('favor', 'tt-pop') + '<div class="tt-gap"></div>' + card('batwing', 'tt-pop d2') + card('batwing', 'tt-pop d2') + '<div class="tt-arrow">→</div><div class="tt-fan">' + back() + back('tt-lift') + back() + '</div></div>'),
      T(L.nope, 's7', '<div class="tt-row">' + card('attack') + '<div class="tt-stamp">' + L.nopeStamp + '</div>' + card('nope', 'tt-slam') + '</div>'),
      T(tb('tut.s8.title'), 's8', '<div class="tt-row"><div class="tt-phone"><div class="tt-ph-top">' + tb('tut.phTurn') + '</div><div class="tt-ph-hand">' + card('skip') + card('cheese') + card('defuse') + '</div><div class="tt-ph-btn">' + tb('draw') + '</div></div>' +
          '<div class="tt-tv"><div class="tt-risk"><i></i></div>' + tb('tut.tvOdds') + '</div></div>'),
      T(tb('tut.s9.title'), 's9', '<div class="tt-row"><div class="tt-big tt-float">' + C.frog() + '</div><div class="tt-powers">' + pw('peek', tb('power.peek')) + pw('bomb', L.ghostBomb) + pw('shuffle', tb('power.stir')) + pw('gift', L.ghostGift) + '</div></div>')
    ];
    if (packs && (packs.mega || packs.charms)) {
      if (packs.mega) list.push({ title: L.packMega + ' 🌋', sub: tb('tut.pack'), text: tb('tut.mega.text'),
        stage: '<div class="tt-row tt-wrap">' + C.EXP_ORDER.map((t, i) => card(t, 'tt-pop d' + (i % 4))).join('') + '</div>' });
      if (packs.charms) list.push({ title: L.packCharms + ' 🍀', sub: tb('tut.pack'), text: tb('tut.charms.text'),
        stage: '<div class="tt-row tt-wrap">' + C.CHARMS_ORDER.map((t, i) => card(t, 'tt-pop d' + (i % 4))).join('') + '</div>' });
    }
    list.push(T(tb('tut.s10.title'), 's10', '<div class="tt-big tt-boom">💥</div>'));
    return list;
  }

  let el = null, i = 0, timer = null, paused = false, list = [], onDone = null, started = 0, left = 0;
  const dur = s => Math.max(7500, s.text.replace(/<[^>]*>/g, '').split(/\s+/).length * 360);

  function show(k) {
    clearTimeout(timer);
    i = Math.max(0, Math.min(list.length - 1, k));
    const s = list[i];
    el.innerHTML = '<div class="tt-in">' +
      '<div class="tt-top"><div class="tt-step">' + (i + 1) + ' / ' + list.length + '</div><h1>' + s.title + '</h1><div class="tt-sub">' + s.sub + '</div></div>' +
      '<div class="tt-stage">' + s.stage + '</div>' +
      '<p class="tt-text">' + s.text + '</p>' +
      '<div class="tt-progress"><i style="animation-duration:' + dur(s) + 'ms' + (paused ? ';animation-play-state:paused' : '') + '"></i></div>' +
      '<div class="tt-ctrl"><button data-tt="prev"' + (i ? '' : ' disabled') + '>◀</button>' +
      '<button data-tt="pause">' + (paused ? '▶ ' + tb('tut.play') : '❚❚ ' + tb('tut.pause')) + '</button>' +
      '<button data-tt="next">' + (i < list.length - 1 ? '▶▶' : '✓ ' + tb('tut.done')) + '</button>' +
      '<button data-tt="close">✕ ' + tb('tut.close') + '</button></div>' +
      '<div class="tt-dots">' + list.map((_, j) => '<i class="' + (j === i ? 'on' : j < i ? 'done' : '') + '" data-tt="go" data-i="' + j + '"></i>').join('') + '</div></div>';
    started = Date.now(); left = dur(s);
    if (!paused) timer = setTimeout(next, left);
  }
  function next() { if (i < list.length - 1) show(i + 1); else close(); }
  function close() {
    clearTimeout(timer);
    if (el) el.remove();
    el = null;
    document.removeEventListener('keydown', key);
    if (onDone) onDone();
  }
  function key(e) {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') next();
    else if (e.key === 'ArrowLeft') show(i - 1);
    else if (e.key === ' ') { e.preventDefault(); togglePause(); }
  }
  function togglePause() { paused = !paused; show(i); }

  function open(packs, done) {
    if (el) close();
    list = scenes(packs); i = 0; paused = false; onDone = done || null;
    el = document.createElement('div');
    el.className = 'tutorial';
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-tt]');
      if (!b) return;
      const a = b.dataset.tt;
      if (a === 'next') next();
      else if (a === 'prev') show(i - 1);
      else if (a === 'pause') togglePause();
      else if (a === 'close') close();
      else if (a === 'go') show(+b.dataset.i);
    });
    document.body.appendChild(el);
    document.addEventListener('keydown', key);
    show(0);
  }
  window.Tutorial = { open, close };
})();
