/* Boom Brew — a self-running tutorial for the big screen (works on phones too).
   Animated scenes built from the real cards; auto-advances, with pause / back / next. */
(function () {
  'use strict';
  const C = window.Cards, L = window.Engine.LABEL;
  const card = (t, cls) => C.card(t, { cls: 'tt-card ' + (cls || ''), noDesc: true });
  const back = cls => C.back('tt-card ' + (cls || ''));
  const pw = (k, name) => '<span class="tt-pw">' + C.power(k) + '<b>' + name + '</b></span>'; // the frog powers, painted, named as in the game
  const who = (n, c) => '<span class="tt-av" style="background:' + c + '">' + n + '</span>';

  function scenes(packs) {
    const list = [
      { title: L.game, sub: 'Don’t blow up your cauldron!', text: 'You are apprentice alchemists brewing from one shared deck of cards. Hidden inside are ' + L.bombs + '. Draw one and your cauldron blows… unless you can cork it. The last alchemist standing wins.',
        stage: '<img class="tt-scene" src="art/brew/scene.webp?v=1" alt="" onerror="this.remove()">' },
      { title: 'Your turn', sub: 'Play, then draw', text: 'On your turn, play as many cards as you like, or none. Then you must DRAW one card from the deck. That ends your turn. Drawing is the scary part.',
        stage: '<div class="tt-row"><div class="tt-hand">' + card('skip', 'tt-play') + card('toad') + card('favor') + '</div><div class="tt-arrow">→</div><div class="tt-discard"><span>played</span></div></div>' +
          '<div class="tt-row"><div class="tt-deck">' + back('tt-stack') + back('tt-draw') + '</div><div class="tt-arrow">→</div><div class="tt-label">your hand</div></div>' },
      { title: L.bomb + ' & ' + L.defuse, sub: 'Boom or pop', text: 'Drew a ' + L.bomb + '? If you hold a ' + L.defuse + ' it is used automatically and you survive. Then you secretly hide the ' + L.bomb + ' back in the deck, anywhere you like, even right on top for the next player. No ' + L.defuse + '? Boom: you turn into a frog. Everyone starts with one.',
        stage: '<div class="tt-row">' + card('bomb', 'tt-shake') + '<div class="tt-plus">+</div>' + card('defuse', 'tt-splash') + '<div class="tt-arrow">=</div><div class="tt-big">😮‍💨</div></div>' +
          '<div class="tt-row tt-late"><div class="tt-deck">' + back('tt-stack') + back('tt-stack s2') + '</div><div class="tt-label">🤫 hidden back… but where?</div></div>' },
      { title: 'Dodge the draw', sub: 'Don’t draw', text: L.skip + ' ends your turn without drawing. ' + L.attack + ' ends your turn too, and the next player has to take two turns in a row.',
        stage: '<div class="tt-row">' + card('skip', 'tt-pop') + card('attack', 'tt-pop d2') + '</div>' },
      { title: 'Peek ahead', sub: L.future + ' & ' + L.shuffle, text: L.future + ' lets you secretly peek at the top three cards. Spotted a ' + L.bomb + ' coming? ' + L.shuffle + ' shuffles the whole deck: now nobody knows where they are.',
        stage: '<div class="tt-row">' + card('future', 'tt-pop') + '<div class="tt-peek">' + card('garlic', 'tt-flip') + card('bomb', 'tt-flip d2') + card('nope', 'tt-flip d3') + '</div>' + card('shuffle', 'tt-pop d3') + '</div>' },
      { title: 'Take from others', sub: L.favor + ' & ingredients', text: L.favor + ': pick a player and they must choose a card to give you. Ingredients do nothing alone: play a matching pair to pick a face-down card from someone’s hand, or three of a kind to name exactly the card you want.',
        stage: '<div class="tt-row">' + card('favor', 'tt-pop') + '<div class="tt-gap"></div>' + card('batwing', 'tt-pop d2') + card('batwing', 'tt-pop d2') + '<div class="tt-arrow">→</div><div class="tt-fan">' + back() + back('tt-lift') + back() + '</div></div>' },
      { title: L.nope, sub: 'Block anything', text: 'When anyone plays a card, everyone else gets four seconds to slam ' + L.nope + ' and block it. A ' + L.nope + ' can be blocked by another ' + L.nope + '. Cards like ' + L.skip + ' work instantly: a ' + L.nope + ' rewinds them. You can’t block a ' + L.bomb + ' or a ' + L.defuse + '.',
        stage: '<div class="tt-row">' + card('attack') + '<div class="tt-stamp">' + L.nopeStamp + '</div>' + card('nope', 'tt-slam') + '</div>' },
      { title: 'Phones & the big screen', sub: 'Phone & TV', text: 'Your cards live on your phone: tap one to see it big, select, then play. The big screen shows whose turn it is, how many ' + L.bombs + ' are left, and how hard the cauldron is bubbling. The harder it bubbles, the closer the boom.',
        stage: '<div class="tt-row"><div class="tt-phone"><div class="tt-ph-top">👉 YOUR TURN</div><div class="tt-ph-hand">' + card('skip') + card('cheese') + card('defuse') + '</div><div class="tt-ph-btn">DRAW</div></div>' +
          '<div class="tt-tv"><div class="tt-risk"><i></i></div>🧪 3 ' + L.bombs + ' · <b>18%</b> boom odds</div></div>' },
      { title: 'Out? You’re a frog', sub: 'Croak from the sidelines 🐸', text: 'Blew up? You are not done. As a frog you get four one-time powers: peek at the top card, set a ' + L.ghostBomb + ' (a ' + L.bomb + ' to the top), stir the deck (all secret) and ' + L.ghostGift + ': hand a living player an ingredient, in public.',
        stage: '<div class="tt-row"><div class="tt-big tt-float">' + C.frog() + '</div><div class="tt-powers">' + pw('peek', 'Peek') + pw('bomb', L.ghostBomb) + pw('shuffle', 'Stir') + pw('gift', L.ghostGift) + '</div></div>' }
    ];
    if (packs && (packs.mega || packs.charms)) {
      if (packs.mega) list.push({ title: L.packMega + ' 🌋', sub: 'Expansion pack', text: 'The ' + L.mega + ' is the boom of all booms: the first time it’s drawn it goes back face-up, and the next person to draw it is a frog. No ' + L.defuse + ' can help. Plus ' + L.reverse + ' reverses the turn order, ' + L.bottom + ' draws from the bottom, ' + L.targeted + ' gives two turns to anyone, ' + L.alter + ' rearranges the future, and ' + L.pepper + ' is a wild ingredient.',
        stage: '<div class="tt-row tt-wrap">' + C.EXP_ORDER.map((t, i) => card(t, 'tt-pop d' + (i % 4))).join('') + '</div>' });
      if (packs.charms) list.push({ title: L.packCharms + ' 🍀', sub: 'Expansion pack', text: L.charm + ' lets you hold a drawn ' + L.bomb + ' safely in your hand, but lose the charm and it goes off. ' + L.catomic + ' brings every ' + L.bomb + ' to the top. ' + L.blind + ' blindfolds a player for a turn, ' + L.mark + ' reveals one of their cards, ' + L.garbage + ' makes everyone throw a card into the deck. ' + L.future5 + ' and ' + L.alter5 + ' work on five cards, ' + L.swap + ' swaps the top and bottom, and ' + L.superskip + ' skips every turn you owe.',
        stage: '<div class="tt-row tt-wrap">' + C.CHARMS_ORDER.map((t, i) => card(t, 'tt-pop d' + (i % 4))).join('') + '</div>' });
    }
    list.push({ title: 'Ready?', sub: 'Let’s brew!', text: 'Grab your phone, scan the code, pick your name. And whatever you do… don’t be the one who goes boom.',
      stage: '<div class="tt-big tt-boom">💥</div>' });
    return list;
  }

  let el = null, i = 0, timer = null, paused = false, list = [], onDone = null, started = 0, left = 0;
  const dur = s => Math.max(7500, s.text.split(/\s+/).length * 360);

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
      '<button data-tt="pause">' + (paused ? '▶ Play' : '❚❚ Pause') + '</button>' +
      '<button data-tt="next">' + (i < list.length - 1 ? '▶▶' : '✓ Done') + '</button>' +
      '<button data-tt="close">✕ Close</button></div>' +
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
