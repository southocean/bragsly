/* Spin Cycle: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its log lines are
   { k: 'spin.log.<key>', p: { … } }; loads ('w', 'o', 't', 'v', 'k') and card kinds travel as keys and are named here.
   Placeholders: {name} is escaped, {=x} raw (markup the UI built). Plurals use { one, other }.
   Card ids in a log line ({card}) become names through the I18N.vars hook at the bottom. */
I18N.add('spin', {
  name: 'Spin Cycle',
  desc: 'Laundry day. Match the load or the garment, pile the washing on your neighbour, and be the first with an empty basket.',
  minutes: 'About {n} minutes',

  // the five loads and the cards
  'load.w': 'Whites', 'load.o': 'Orange', 'load.t': 'Teal', 'load.v': 'Violet', 'load.k': 'Darks',
  'adj.w': 'White', 'adj.o': 'Orange', 'adj.t': 'Teal', 'adj.v': 'Violet', 'adj.k': 'Dark',
  'kind.sock': 'Sock', 'kind.undies': 'Undies', 'kind.tee': 'Tee', 'kind.jeans': 'Jeans', 'kind.dress': 'Dress', 'kind.hoodie': 'Hoodie',
  'kind.out': 'Out of Order', 'kind.spin': 'Spin', 'kind.heap': 'Heap', 'kind.bleach': 'Bleach', 'kind.over': 'Overflow',
  'card': '{adj} {kind}',
  'card.wild': '{kind}, {load}',

  // the top strip and the status line
  'hand.of': 'Hand {n} of {of}',
  'st.me': 'Your turn',
  'st.other': '{name}’s turn',
  'st.drew': 'It fits. Put it down or keep it',
  'st.pileMe': 'Take {n}, or pile on',
  'st.pile': '{name}: take {n} or pile on',
  'st.pick': 'Pick a load',
  'st.spin': 'Spin! Pass a card to {name}',
  'st.spinWait': 'Spin! Everyone passes a card',
  'st.tumble': 'Round it goes',
  'st.out': '{name} is out!',
  'st.outMe': 'You’re out!',
  'st.board': 'Hand {n} done',

  // the table
  'deck': 'Deck',
  'seat.last': 'Last card!',
  'seat.left': 'Left',
  'pile.n': '+{n}',
  'match': 'Match',

  // buttons and clocks (D12: the label is what happens at zero)
  'btn.draw': 'Draw',
  'btn.take': 'Take {n}',
  'btn.keep': 'Keep',
  'btn.play': 'Put down',
  'btn.pass': 'Pass',
  'btn.next': 'Next hand',
  'clock.turn': 'Draws for you',
  'clock.take': 'You take it',
  'clock.keep': 'You keep it',
  'clock.pass': 'Passes for you',
  'clock.next': 'Next hand starts',
  'tv.clock.turn': '{name} · draws at zero',
  'tv.clock.take': '{name} · takes {n} at zero',
  'tv.clock.keep': '{name} · keeps it at zero',
  'tv.clock.pass': 'Cards pass · {done}/{of} in',

  // the wait slot
  'wait.other': '{name} is up',
  'wait.pile': '{name} takes {n} or piles on',
  'wait.passed': { one: 'Passed. Waiting for {n} more', other: 'Passed. Waiting for {n} more' },
  'wait.tumble': 'Round it goes',
  'wait.out': '{name} empties the basket',
  'wait.ready': 'Waiting for {who}',
  'wait.readyN': { one: 'Waiting for {n} player', other: 'Waiting for {n} players' },
  'wait.pickHint': 'Tap a load on the table',

  // stickers on the table
  'stk.skip': 'Out of order!',
  'stk.take': '+{n}',
  'stk.pile': 'Pile on! +{n}',
  'stk.spin': 'Spin!',
  'stk.last': 'Last card!',
  'stk.draw': 'Draws',
  'stk.slow': 'Too slow',
  'stk.out': 'Empty!',
  'splash.pile': '{name} takes {n}!',
  'splash.pileMe': 'You take {n}!',

  // the hand's board
  'board.won': '{name} empties the basket',
  'board.wonMe': 'You empty your basket!',
  'board.gain': '+{n}',
  'board.left': { one: '{n} card', other: '{n} cards' },
  'board.empty': 'Empty',
  'board.totals': 'Points',

  // the end
  'end.win': '{name} wins!',
  'end.winMe': 'You win!',
  'end.tie': 'Shared win!',
  'end.none': 'Game ended',
  'end.chart': 'Hand by hand',
  'end.hand': 'H{n}',
  'end.story': 'Decided in hand {hand}: {name} went out for +{n}',
  'end.storyMe': 'Decided in hand {hand}: you went out for +{n}',
  'end.ask': 'Tap again to end',
  'end.hostBtn': 'End the game',
  'hl.pile': 'Biggest pile taken: {name}, {n} cards',
  'hl.over': { one: '{name} made it overflow once', other: '{name} made it overflow {n} times' },
  'hl.spins': { one: '{name} spun the drum once', other: '{name} spun the drum {n} times' },
  'hl.best': 'Best hand: {name}, +{n}',
  'hl.outs': { one: '{name} put a machine out of order once', other: '{name} put {n} machines out of order' },
  'hl.drew': 'Most cards drawn: {name}, {n}',
  'and': '{a} and {b}',
  'you': 'You',

  // lobby options
  'opt.hands': 'Hands',
  'opt.turnSec': 'Each turn',
  'opt.sec': '{n}s',
  'opt.off': 'Off',
  'opt.pileOn': 'Pile on',
  'opt.on': 'On',

  // the rules sheet (NAM-NGU §6: examples as the real cards, on their own row)
  'rules.1': 'Be the first to empty your basket. On your turn, put down a card that matches the <b>load</b> in play (its colour and pattern) or the <b>garment</b> on top: sock on sock.',
  'rules.2': 'Can’t, or won’t? <b>Draw</b> one. If it fits, you may put it down straight away.',
  'rules.3': '<b>Out of Order</b>: the next player misses a go. <b>Heap</b>: the next player takes 3. <b>Bleach</b>: pick the load. <b>Overflow</b>: pick the load, and the next player takes 5.',
  'rules.4': '<b>Pile on</b>: answer a Heap or an Overflow with another one, and the pile moves on, bigger. Or take the lot.',
  'rules.5': '<b>Spin</b>: the direction turns round, and everyone passes one card to the next player that way.',
  'rules.6': 'Out first? You score a point for every card left in the other baskets. Most points after the last hand wins.',
  'rules.off': 'Pile on is off: a Heap or an Overflow lands on the next player at once, and they miss their go.',

  // the big screen
  'tv.log': 'Just now',
  'tv.logEmpty': 'The first card is down',

  // log lines (the engine's keys)
  'log.start': { one: '{n} players, {hands} hand', other: '{n} players, {hands} hands' },
  'log.deal': 'Hand {hand} of {of}',
  'log.play': '{name}: {card}',
  'log.last': '{name} is down to one card',
  'log.skip': '{name} misses a go',
  'log.spin': '{name} spins the drum',
  'log.tumble': 'Everyone passes a card',
  'log.take': { one: '{name} takes {n} card', other: '{name} takes {n} cards' },
  'log.drew': '{name} draws',
  'log.timeup': '{name} ran out of time',
  'log.out': '{name} empties the basket: +{n}',
  'log.left': '{name} left',
  'log.win': { one: '{names} wins', other: '{names} share the win' },
  'log.ended': 'The game ended'
});
// card ids and lists in the engine's log lines become words
(function () {
  if (!I18N.vars) return;
  const nm = c => {
    if (!c || typeof c !== 'string') return c;
    const kind = c.slice(2, c.lastIndexOf('-'));
    return c[0] === 'x' ? I18N.t('spin.kind.' + kind) : I18N.t('spin.card', { adj: I18N.t('spin.adj.' + c[0]), kind: I18N.t('spin.kind.' + kind) });
  };
  I18N.vars('spin', v => {
    if (!v || (v.card == null && !Array.isArray(v.names))) return v;
    const o = Object.assign({}, v);
    if (typeof o.card === 'string' && /^[wotvkx]-[a-z]+-\d$/.test(o.card)) o.card = o.color ? I18N.t('spin.card.wild', { kind: nm(o.card), load: I18N.t('spin.load.' + o.color) }) : nm(o.card);
    if (Array.isArray(o.names)) o.names = o.names.length < 2 ? o.names.join('') : I18N.t('spin.and', { a: o.names.slice(0, -1).join(', '), b: o.names[o.names.length - 1] });
    return o;
  });
})();
