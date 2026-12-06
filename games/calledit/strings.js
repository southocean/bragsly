/* Called It!: every player-visible string (NAM-NGU D13), English first. Drawn with I18N.t('calledit.<key>', vars) or
   the game's scoped t. Phase 1 (engine) fills the platform text, the engine's log keys (view.log entries are { k, ...vars }),
   the follow-suit help (view.help.k), the clock labels (D12) and the act errors (engine ERR, same keys under err.*).
   The UI phase adds its screen strings here. Suits come in as keys (sun, moon, wave, leaf): draw them with suit.<key>. */
I18N.add('calledit', {
  name: 'Called It!',
  desc: 'Call exactly how many tricks you will take, then try to land it. Hand sizes rise and fall; hit your call round after round and your streak heats up. The table will try to snap it.',

  // the deck
  'suit.sun': { one: 'Sun', other: 'Suns' }, 'suit.moon': { one: 'Moon', other: 'Moons' },
  'suit.wave': { one: 'Wave', other: 'Waves' }, 'suit.leaf': { one: 'Leaf', other: 'Leaves' },
  trumps: '{=suit} are trumps',
  noTrumps: 'No trumps this round',

  // stages and the status line
  'st.deal': 'Round {r} of {of} · {n} cards',
  'st.call': { one: 'Call your tricks · 1 card', other: 'Call your tricks · {n} cards' },
  'st.callWait': 'Waiting for {names}',
  'st.reveal': 'The calls',
  'st.turn': 'Your turn',
  'st.turnOf': '{name} is playing',
  'st.score': 'Round {r} result',

  // the call picker
  call: 'Call {n}',
  called: 'You called {n}',

  // the follow-suit help (view.help)
  'help.lead': 'You lead: play any card',
  'help.follow': 'Follow suit: play a {=suit}',
  'help.free': 'No {=suit}: play any card',
  'help.freeTrump': 'No {=suit}: play any card. A {=trump} wins it',

  // the tension meter (view.meter)
  'meter.even': '{sum} called · {n} to win',
  'meter.over': { one: '1 trick too many called: someone misses', other: '{n} tricks too many called: someone misses' },
  'meter.under': { one: '1 trick nobody wants', other: '{n} tricks nobody wants' },
  'meter.live': '{want} wanted · {left} left',

  // the round result and the twist
  hit: 'Called it!',
  miss: 'Missed',
  streak: { one: 'Hot streak ×1', other: 'Hot streak ×{n}' },
  snapped: 'Streak snapped!',
  'pts.hit': '+{pts}',
  'pts.bonus': '+{n} streak',
  next: 'Next',

  // the clock labels: what happens at zero (D12)
  'clock.call': 'Calls lock',
  'clock.play': 'Auto-play',
  'clock.playWho': '{name} · auto-play at zero',
  'clock.next': 'Next round starts',

  // the log (view.log entries: { k, ...vars })
  'log.start': '🃏 Called It! · {n} players',
  'log.round': 'Round {r} of {of}: {n} cards',
  'log.reveal': '{sum} called for {n} tricks',
  'log.hit': '🎯 {name} called {bid} and made it (+{pts})',
  'log.miss': '{name} called {bid}, took {won}',
  'log.autoCall': '⏰ {name} ran out of time: called for them',
  'log.autoPlay': '⏰ {name} ran out of time: a card was played for them',
  'log.left': '🚪 {name} left',
  'log.win': '🏆 {names} called it best',

  // errors (engine ERR)
  'err.noGame': 'No game running', 'err.notIn': 'You are not in this game', 'err.wait': 'One moment',
  'err.notCall': 'Not time to call', 'err.called': 'Already called', 'err.badCall': 'Call a number from 0 to {n}',
  'err.notPlay': 'Not time to play', 'err.notTurn': 'Not your turn', 'err.noCard': 'That card is not in your hand',
  'err.follow': 'Follow suit: play a {suit}', 'err.notReady': 'Nothing to wait for', 'err.host': 'Only the host can end the game',
  'err.move': 'Not a move', 'err.full': 'Called It! is for 3–7 players', 'err.few': 'Called It! needs at least 3 players',
  'err.running': 'Game already running', 'err.still': 'Game still running', 'err.remove': 'Cannot remove'
});
