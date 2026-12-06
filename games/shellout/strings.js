/* Shell Out: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its log lines are
   { k: 'shellout.log.<key>', p: { … } } and snails travel as ids (r, b, y, g; x is the slug), drawn here as snail.<id>.
   Placeholders: {name} is escaped, {=x} raw (markup the UI built). Plurals use { one, other }. */
I18N.add('shellout', {
  name: 'Shell Out',
  desc: 'A snail derby you bet on. Snails ride piggyback, the slug goes the wrong way, and you pick which die runs.',

  // the racers (short for the 40% growth rule)
  'snail.r': 'Ruby', 'snail.b': 'Sky', 'snail.y': 'Sunny', 'snail.g': 'Moss', 'snail.x': 'Slug',

  // lobby options
  'opt.turnSec': 'Turn time',
  'opt.turnSec.n': '{n}s',
  'opt.turnSec.0': 'Off',
  'opt.slug': 'The slug',
  'opt.on': 'On', 'opt.off': 'Off',
  'opt.line': 'Four snails, 15 stones to the lettuce. Bet on who leads each heat, and who wins and loses the race.',

  // the top strip and the status line
  'leg': 'Heat {leg}',
  'pot.left': { one: '1 die to go', other: '{n} dice to go' },
  'st.mine': 'Your turn',
  'st.mineFirst': 'Roll, or tap a ticket or a card',
  'st.turn': '{name}’s turn',
  'st.pickMe': 'Your pick: which die runs?',
  'st.pick': '{name} picks a die',
  'st.run': '{snail} +{n}',
  'st.runSlug': 'The slug slides back {n}',
  'st.leg': 'Heat {leg} over',
  'st.final': '{snail} reaches the lettuce!',
  'st.over': 'The race is over',

  // the board
  'path.start': 'Start',
  'pot': 'Pot',
  'tickets': 'Tickets',
  'piles.win': 'To win',
  'piles.lose': 'To lose',
  'piles.n': { one: '1 card', other: '{n} cards' },
  'slug.name': 'Slug',

  // buttons, picks and the wait slot
  'btn.roll': 'Roll',
  'btn.ticket': 'Take ticket',
  'btn.win': 'To win',
  'btn.lose': 'To lose',
  'hint.pick': 'Your roll pays +1',
  'pick.to': 'to {k}',
  'pick.finish': 'to the lettuce',
  'hint.pickOther': '{name} is choosing',
  'hint.cards': 'Race cards',
  'wait.turn': '{name} is up',
  'wait.next': 'You’re next',
  'wait.turnNext': '{name} is up · you’re next',
  'wait.run': 'And they’re off…',
  'wait.hop': 'On the move…',
  'wait.slide': 'Sliding back…',
  'wait.inN': { one: 'You’re next', other: 'You’re up in {n} turns' },
  'wait.leg': 'Paying out',
  'wait.end': 'Race bets turn over',
  'sel.ticket': 'Ticket on {snail}',
  'sel.card': '{snail}: to win or to lose?',
  'me.coins': { one: '1 coin', other: '{n} coins' },
  'me.used': 'played',
  'you': 'You', 'you.lc': 'you',
  'clock.turn': 'Rolls for you',
  'clock.pick': 'First die runs',
  'tv.clock.turn': '{name} · rolls at zero',
  'tv.clock.pick': '{name} · first die runs at zero',

  // the moment (stickers on the path)
  'pop.piggy': 'Piggyback!',
  'pop.stack': { one: 'Piggyback!', other: '{n} high!' },
  'pop.leap': 'From the back!',
  'pop.slimed': 'Slimed!',
  'pop.lettuce': 'Lettuce!',
  'pop.ticket': '{snail} {v}',
  'pop.final': 'Race bet',
  'pop.roll': '+1',

  // the leg board
  'legb.title': 'Heat {leg}',
  'legb.first': '1st',
  'legb.second': '2nd',
  'legb.none': 'No tickets this heat',
  'legb.pay': '{n}',

  // the end
  'end.win': '{snail} wins the derby',
  'end.host': 'The race was called off',
  'end.empty': 'Too few punters left',
  'end.youWin': 'You take the purse!',
  'end.purse1': '{name} takes the purse',
  'end.purse2': '{name} and {name2} share the purse',
  'end.derby': '{snail} wins the derby',
  'end.stand': 'Standing when it stopped',
  'end.youPlace': 'You finish {nth}',
  'end.finish': 'The finish',
  'end.bets': 'Race bets',
  'end.toWin': 'To win: {snail}',
  'end.toLose': 'To lose: {snail}',
  'end.noBets': 'Nobody bet on the race',
  'end.purse': 'The purse',
  'end.legs': 'Heat winners',
  'hl.title': 'Highlights',
  'hl.leap': { one: '{name} launched a snail from last to first', other: '{name} launched snails from last to first {n} times' },
  'hl.ride': '{snail} carried {n} snails at once',
  'hl.slug': { one: '{name} set the slug loose once', other: '{name} set the slug loose {n} times' },
  'hl.leg': 'Best heat: {name} +{n}',
  'hl.final': 'Best race bet: {name} +{n}',
  'hl.dark': '{snail} came from last place to win',

  // the play-by-play (engine log keys)
  'log.start': { one: '🐌 Shell Out · 1 player', other: '🐌 Shell Out · {n} players' },
  'log.roll': '🎲 {name} rolled {a} {an} and {b} {bn}',
  'log.run': '🐌 {name}: {c} +{n}',
  'log.piggy': { one: '🐌 {name}: {c} +{n}, piggyback', other: '🐌 {name}: {c} +{n}, carrying {k}' },
  'log.slug': '🐌 {name}: the slug slides back {n}',
  'log.slime': { one: '💧 {name}: the slug slimes 1 snail back', other: '💧 {name}: the slug slimes {s} snails back' },
  'log.ticket': '🎟️ {name} took {c} {v}',
  'log.final': '🏁 {name} laid a race card',
  'log.leg': '🏆 Heat {leg}: {c} first, {c2} second',
  'log.newLeg': '🌱 Heat {leg}',
  'log.timeup': '⏱️ The clock rolled for {name}',
  'log.left': '🚪 {name} left',
  'log.win': '🥬 {c} reaches the lettuce',
  'log.ended': '🏁 The race was called off',

  // rules sheet
  'rules.btn': 'Rules',
  'rules.close': 'Close',
  'rules.1': 'Four snails race 15 stones to the lettuce. Nobody owns a snail: you bet. Most coins at the end wins.',
  'rules.2': 'On your turn, do one thing:',
  'rules.roll': 'Roll: two dice come out of the pot. Pick the one that runs. +1 coin.',
  'rules.ticket': 'Ticket: bet on who leads this heat. 1st pays the ticket, 2nd pays half, any other costs 1.',
  'rules.final': 'Race bet: lay a card face down, to win or to lose. Early right cards pay most: 10, 6, 4, 2, 1. Wrong costs 1.',
  'rules.3': 'A snail carries everyone on its back, and lands on top. On top is ahead.',
  'rules.4': 'The slug crawls the wrong way. Where it stops, the stack slips back a stone.',
  'rules.5': 'A heat ends when all but one die has run.',
  'end.ask': 'Tap again to end the race',
  'end.hostBtn': 'End the race'
});
// log lines carry snails as ids ({c}, {c2}, {a}, {b}): any reader (the shell's log, the TV) gets the snail's name
if (I18N.vars) I18N.vars('shellout', p => {
  const o = Object.assign({}, p);
  ['c', 'c2', 'a', 'b'].forEach(k => { if (typeof o[k] === 'string' && /^[rbygx]$/.test(o[k])) o[k] = I18N.t('shellout.snail.' + o[k]); });
  return o;
});
