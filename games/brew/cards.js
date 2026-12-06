/* Boom Brew — card definitions and the card face.
   Every card is drawn by art(t): the painted picture art/brewcards/new/<key>.webp once it is listed in NEW_ART,
   otherwise a clean placeholder (a big emoji in a glass flask, tinted by the card's family). */
(function () {
  'use strict';
  // the names a player sees come from Boom Brew's string table (label.<id>, games/brew/strings.js); the engine keeps its
  // own English copy for the log. Card texts take the names as placeholders: {bomb}, {defuse}, …
  const tbs = I18N.scope('brew'), LABEL = window.Engine.LABEL, L = {};
  Object.keys(LABEL).concat('hidden').forEach(k => { L[k] = I18N.has('brew.label.' + k) ? tbs('label.' + k) : LABEL[k]; });
  const tb = (k, v) => tbs(k, v ? Object.assign({}, L, v) : L);

  // One colour per family of cards: the title strip, the corner and the placeholder glass. Steps of the art's five flat
  // inks (bottle green, copper, poison lime, black, cream): no purple, no blue (docs/GAME-MOTIFS.md).
  const FAM = {
    danger: '#1d1d1b',     // Boom Potion, Big Cauldron: black
    save: '#2d5e3e',       // Cork, Lucky Charm: bottle green
    block: '#a13c1c',      // Not Today: rust copper
    dodge: '#c8692a',      // cards that end or move turns: copper
    take: '#7a5426',       // cards aimed at another player: dark copper
    fate: '#1e3d30',       // peeking and rearranging: deep bottle green
    stir: '#3d7a4a',       // cards that move the deck around: light bottle green
    ingredient: '#6f8f1c', // the five ingredients and Dragon Pepper: dark lime
    hidden: '#555555'
  };

  const DEFS = {
    bomb:      { emo: '🧪', fam: 'danger', sub: 'Danger!', desc: 'Draw this and your cauldron blows: you turn into a frog! Unless you have a ' + L.defuse + '.' },
    defuse:    { emo: '🍾', fam: 'save', sub: 'Saves you', desc: 'Saves you from a ' + L.bomb + ' you drew. Then secretly hide it back in the deck.' },
    nope:      { emo: '✋', fam: 'block', sub: 'Blocks a card', desc: 'Block any card someone plays (not a ' + L.bomb + ' or a ' + L.defuse + '). Play it any time, even on another ' + L.nope + '.' },
    attack:    { emo: '⚡', fam: 'dodge', sub: 'Next player takes 2', desc: 'End your turn without drawing. The next player takes 2 turns.' },
    skip:      { emo: '👣', fam: 'dodge', sub: 'End turn, no draw', desc: 'End your turn without drawing a card.' },
    favor:     { emo: '🤏', fam: 'take', sub: 'They give you one', desc: 'Pick a player. They must give you a card of their choice.' },
    shuffle:   { emo: '🥄', fam: 'stir', sub: 'Shuffle the deck', desc: 'Shuffle the deck. Nobody knows where the ' + L.bombs + ' are now!' },
    future:    { emo: '🔮', fam: 'fate', sub: 'Peek at 3', desc: 'Secretly peek at the top 3 cards of the deck.' },
    toad: { emo: '🐸', fam: 'ingredient', sub: 'Ingredient', combo: true },
    mandrake:  { emo: '🌱', fam: 'ingredient', sub: 'Ingredient', combo: true },
    batwing:   { emo: '🦇', fam: 'ingredient', sub: 'Ingredient', combo: true },
    garlic:    { emo: '🧄', fam: 'ingredient', sub: 'Ingredient', combo: true },
    cheese:    { emo: '🧀', fam: 'ingredient', sub: 'Ingredient', combo: true },
    mega:      { emo: '🌋', fam: 'danger', exp: true, sub: 'The face-up boom', desc: '1st draw: put it back FACE-UP anywhere (everyone sees). Draw it face-up and you’re a frog. No ' + L.defuse + ' saves you!' },
    reverse:   { emo: '🔄', fam: 'dodge', exp: true, sub: 'Turn order flips', desc: 'Reverse the turn order and end your turn without drawing.' },
    bottom:    { emo: '⏬', fam: 'dodge', exp: true, sub: 'Draw from the bottom', desc: 'End your turn by drawing from the BOTTOM of the deck.' },
    pepper:    { emo: '🌶️', fam: 'ingredient', exp: true, sub: 'Wild ingredient', desc: 'Counts as ANY ingredient in a pair or three of a kind. No power alone.' },
    alter:     { emo: '✨', fam: 'fate', exp: true, sub: 'Rearrange 3', desc: 'Look at the top 3 cards and put them back in any order you like.' },
    targeted:  { emo: '👉', fam: 'dodge', exp: true, sub: '2 turns for anyone', desc: 'End your turn without drawing. Pick ANY player: they take 2 turns.' },
    charm:     { emo: '🍀', fam: 'save', charms: true, sub: 'Holds a ' + L.bomb, desc: 'Keep it in your hand. Draw a ' + L.bomb + ' and it stays safely in your hand instead of blowing up. Lose the charm and it goes off!' },
    superskip: { emo: '💨', fam: 'dodge', charms: true, sub: 'Skip all you owe', desc: 'End your turn without drawing, and cancel EVERY turn you still owe from ' + L.attack + ' or ' + L.targeted + '.' },
    future5:   { emo: '🦉', fam: 'fate', charms: true, sub: 'Peek at 5', desc: 'Secretly peek at the top 5 cards of the deck.' },
    alter5:    { emo: '📜', fam: 'fate', charms: true, sub: 'Rearrange 5', desc: 'Look at the top 5 cards and put them back in any order you like.' },
    swap:      { emo: '🙃', fam: 'stir', charms: true, sub: 'Top and bottom swap', desc: 'Swap the top card of the deck with the bottom card. Doesn’t end your turn.' },
    garbage:   { emo: '🧹', fam: 'take', charms: true, sub: 'Everyone throws one in', desc: 'Every player picks a card from their hand to throw into the deck. Then it is shuffled.' },
    catomic:   { emo: '♨️', fam: 'stir', charms: true, sub: 'Potions to the top', desc: 'Every ' + L.bomb + ' rises to the TOP of the deck (everyone knows how many). The rest is shuffled. Your turn ends without drawing.' },
    mark:      { emo: '👁️', fam: 'take', charms: true, sub: 'Shows one card', desc: 'Pick a player: one random card in their hand is shown to everyone until it leaves their hand.' },
    blind:     { emo: '🙈', fam: 'take', charms: true, sub: 'They play blind', desc: 'Pick a player: on their next turn they can’t see their own cards (shuffled, face-down).' },
    hidden:    { emo: '❓', fam: 'hidden', sub: 'You can’t see it', desc: 'You are blindfolded: tap a card to try playing it.' }
  };
  // the strip line and the text come from the table too (card.<id>.sub / .desc); the English above is the fallback
  Object.keys(DEFS).forEach(k => {
    const d = DEFS[k];
    d.name = L[k] || '???';
    d.color = FAM[d.fam];
    if (d.combo) { d.sub = tb('card.ingredient'); d.desc = tb('card.combo'); return; }
    if (I18N.has('brew.card.' + k + '.sub')) d.sub = tb('card.' + k + '.sub');
    if (I18N.has('brew.card.' + k + '.desc')) d.desc = tb('card.' + k + '.desc');
  });

  const ORDER = ['defuse', 'charm', 'nope', 'attack', 'targeted', 'skip', 'superskip', 'reverse', 'bottom', 'catomic', 'favor', 'shuffle', 'swap', 'garbage',
    'future', 'future5', 'alter', 'alter5', 'mark', 'blind', 'pepper', 'toad', 'mandrake', 'batwing', 'garlic', 'cheese', 'bomb', 'mega', 'hidden'];
  const BASE_ORDER = ['bomb', 'defuse', 'nope', 'attack', 'skip', 'favor', 'shuffle', 'future', 'toad', 'mandrake', 'batwing', 'garlic', 'cheese'];
  const EXP_ORDER = ['mega', 'targeted', 'reverse', 'bottom', 'alter', 'pepper'];
  const CHARMS_ORDER = ['charm', 'catomic', 'superskip', 'future5', 'alter5', 'swap', 'garbage', 'mark', 'blind'];
  const COMBOS = ['toad', 'mandrake', 'batwing', 'garlic', 'cheese'];
  // Which cards are in a game with these packs switched on.
  const inGame = packs => BASE_ORDER.concat(packs && packs.mega ? EXP_ORDER : [], packs && packs.charms ? CHARMS_ORDER : []);

  /* Painted art: list a key here once art/brewcards/new/<key>.webp exists (card keys, plus 'back' and 'frog').
     Everything not listed gets the placeholder face. The wishlist is art/brewcards/WISHLIST.md. */
  const NEW_ART = ['bomb', 'defuse', 'nope', 'attack', 'skip', 'favor', 'shuffle', 'future', 'toad', 'mandrake', 'batwing', 'garlic', 'cheese',
    'mega', 'reverse', 'bottom', 'pepper', 'alter', 'targeted', 'charm', 'superskip', 'future5', 'alter5', 'swap', 'garbage', 'catomic', 'mark', 'blind',
    'back', 'frog',
    // not cards: frog powers (frogpeek, frogtrap, frogstir, gift), the TV's boom meter (cauldron) and the boom effect (boom)
    'frogpeek', 'frogtrap', 'frogstir', 'gift', 'cauldron', 'boom'];
  const V = '?v=3';
  const has = t => NEW_ART.indexOf(t) >= 0;
  const img = t => '<img class="art-img" src="art/brewcards/new/' + t + '.webp' + V + '" alt="" draggable="false" loading="lazy">';
  const ph = (emo, color) => '<span class="bb-ph" style="--fc:' + color + '"><span class="bb-glass"><i>' + emo + '</i></span></span>';
  function art(t) {
    if (has(t)) return img(t);
    const d = DEFS[t] || DEFS.hidden;
    return ph(d.emo, d.color);
  }
  // The frog a player turns into (their "you're out" screen and the boom effect).
  const frog = () => has('frog') ? img('frog') : '<span class="bb-frog" aria-hidden="true">🐸</span>';
  // Other painted pieces (frog powers, cauldron, boom burst), each with an emoji stand-in if its picture is missing.
  const extra = (k, emo, cls) => has(k) ? '<img class="art-img ' + (cls || '') + '" src="art/brewcards/new/' + k + '.webp' + V + '" alt="" draggable="false">' : '<span class="bb-emo ' + (cls || '') + '" aria-hidden="true">' + emo + '</span>';
  const POWER_ART = { peek: ['frogpeek', '🔮'], bomb: ['frogtrap', '🧪'], shuffle: ['frogstir', '🥄'], gift: ['gift', '🎁'] };
  const power = k => extra(POWER_ART[k][0], POWER_ART[k][1], 'pw-img');

  /* opts: id, sel, cls, noDesc, style, attrs */
  function card(t, opts) {
    opts = opts || {};
    const d = DEFS[t] || DEFS.hidden;
    return '<div class="card bb-card fam-' + d.fam + ' ' + (opts.cls || '') + (opts.sel ? ' sel' : '') + '" style="--c:' + d.color + ';' + (opts.style || '') + '"' +
      (opts.id != null ? ' data-act="sel" data-id="' + opts.id + '"' : '') + (opts.attrs || '') + '>' +
      '<div class="corner"><span class="ci">' + art(t) + '</span><span class="cv">' + d.name + '</span></div>' +
      '<div class="ct">' + d.name + '<small>' + d.sub + '</small></div>' +
      '<div class="ca">' + art(t) + '</div>' +
      (opts.noDesc ? '' : '<div class="cd">' + d.desc + '</div>') +
      '</div>';
  }

  // The back: never hints at what the card is.
  function back(cls) {
    return '<div class="card back bb-back ' + (cls || '') + '"><div class="bk">' + (has('back') ? '<img class="bk-img" src="art/brewcards/new/back.webp' + V + '" alt="" draggable="false">'
      : '<span class="bk-emb" aria-hidden="true"><i>🧪</i></span>') + '<b>' + tb('card.back') + '</b></div></div>';
  }

  /* Compact always-on reference for the TV (the ingredients grouped into one tile). */
  function reference(expOnly) {
    const tile = (arts, name, sub, desc, color) => '<div class="ref" style="--c:' + color + '"><div class="ref-art">' + arts + '</div>' +
      '<div class="ref-txt"><b>' + name + '</b><small>' + sub + '</small><span>' + desc + '</span></div></div>';
    if (expOnly) {
      const list = Array.isArray(expOnly) ? expOnly : EXP_ORDER;
      return list.map(t => tile(art(t), DEFS[t].name, DEFS[t].sub, DEFS[t].desc, DEFS[t].color)).join('');
    }
    const singles = ['bomb', 'defuse', 'nope', 'attack', 'skip', 'favor', 'shuffle', 'future']
      .map(t => tile(art(t), DEFS[t].name, DEFS[t].sub, DEFS[t].desc, DEFS[t].color)).join('');
    return singles + tile('<div class="ref-combo">' + COMBOS.map(art).join('') + '</div>', tb('ref.ingredients'),
      COMBOS.map(t => DEFS[t].name).join(' · '), tb('ref.combo'), FAM.ingredient);
  }

  window.Cards = { L, tb, DEFS, FAM, ORDER, BASE_ORDER, EXP_ORDER, CHARMS_ORDER, COMBOS, NEW_ART, inGame, art, img, frog, extra, power, card, back, reference };
})();
