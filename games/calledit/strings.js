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
  'st.callShort': 'Call your tricks',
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
  'meter.even': '{sum} called · {n} tricks',
  'meter.over': { one: '1 trick too many called: someone misses', other: '{n} tricks too many called: someone misses' },
  'meter.under': { one: '1 trick nobody wants', other: '{n} tricks nobody wants' },
  'meter.live': '{want} needed · {left} left',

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

  // the screens (UI phase): top strip, seats, buttons, wait slots
  rules: 'Rules',
  'round.chip': 'Round {r}/{of}',
  'round.short': '{r}/{of}',
  'round.cards': { one: '1 card', other: '{n} cards' },
  'st.trick': 'Trick {k} of {n}',
  'st.dealing': 'Dealing · {n} cards',
  'btn.call': 'Call',
  'btn.play': 'Play',
  'btn.next': 'Next',
  'wait.deal': 'Shuffling and dealing',
  'wait.called': { one: 'Waiting for {names}', other: 'Waiting for {n} players' },
  'st.callsIn': 'Calls: {k}/{n} in',
  'wait.allCalled': 'All calls are in',
  'wait.lead': '{name} leads',
  'wait.leadMe': 'You lead',
  'wait.trick': '{name} takes the trick',
  'wait.trickMe': 'You take the trick',
  'wait.ready': { one: 'Waiting for {names}', other: 'Waiting for {n} players' },
  'wait.allReady': 'Next round coming up',
  pick: 'How many tricks will you take?',
  over: 'Over!',
  you: 'You',
  trumpTag: 'Trump',
  'res.called': 'Called {bid} · took {won}',
  'res.total': 'Total',
  'res.snap': '×{n}',
  'stamp.snap': 'Snapped',
  'res.over': 'Over',
  'res.short': 'Short',
  'res.auto': 'auto',
  'meter.sum': '{sum} called',
  'meter.toWin': { one: '1 trick to win', other: '{n} tricks to win' },

  // the end
  'end.me': 'You called it best!',
  'end.one': '{name} called it best!',
  'end.tie': '{names} share the win!',
  'end.host': 'The host ended the game early',
  'end.empty': 'Everyone else left',
  'end.hits': '{hits}/{of} called',
  'end.chart': 'Points, round by round',
  'end.streak': 'Longest streak',
  'end.zeros': 'Zero heroes',
  'end.sweeps': 'Clean sweeps',
  'end.sharp': 'Sharpest caller',
  'end.streakN': { one: '1 hit in a row', other: '{n} in a row' },
  'end.zerosN': { one: '1 zero call made', other: '{n} zero calls made' },
  'end.sweepsN': { one: 'took every trick once', other: 'took every trick {n}×' },
  'end.sharpN': '{pct}% of calls hit',
  'end.snap': 'Biggest snap',
  'end.snapN': 'lost a ×{n} streak',

  // lobby options (D8)
  'opt.line': '{n} players: {r} rounds, up to {peak} cards',
  'opt.needs': 'Needs 3 to 7 players',
  'opt.length': 'Length', 'opt.short': 'Short', 'opt.classic': 'Classic', 'opt.long': 'Long',
  'opt.callSec': 'Call time', 'opt.playSec': 'Turn time', 'opt.off': 'Off', 'opt.sec': '{n}s',

  // the rules sheet
  'r.intro': '3 to 7 players. Say how many tricks you will take, then take exactly that many.',
  'r.trick': '<b>A trick:</b> everyone plays one card; the best card takes them all.',
  'r.deck': '<b>The deck:</b> four suits, each numbered from 1 (low) to 13 (high).',
  'r.round': '<b>Each round</b> everyone gets a few cards (1 card, then more each round, then back down). The next card is turned: its suit is <b>trumps</b> for the round.',
  'r.call': '<b>Call:</b> everyone secretly picks how many tricks they will take. The calls flip together.',
  'r.play': '<b>Play:</b> the leader plays any card; everyone else <b>follows suit</b> if they can (your phone only lets you play what is allowed). The highest trump wins the trick, otherwise the highest card of the suit that was led. The winner leads next.',
  'r.score': '<b>Called it:</b> take exactly your call and score <b>10 + your call</b>. Anything else scores 0.',
  'r.streak': '<b>Hot streak:</b> hit your call round after round and each hit is worth <b>+5 more</b> (up to +15). A miss snaps the streak.',
  'r.seat': '<b>On each seat:</b> the call, with a dot for every trick taken. Gold: on target. Red: over.',
  'r.meter': '<b>The meter</b> at the top: tricks still needed against tricks left. More needed than left: someone will miss.',
  'r.example': 'Moons led, Leaves are trumps: the Leaf 2 wins the trick.',

  // errors (engine ERR)
  'err.noGame': 'No game running', 'err.notIn': 'You are not in this game', 'err.wait': 'One moment',
  'err.notCall': 'Not time to call', 'err.called': 'Already called', 'err.badCall': 'Call a number from 0 to {n}',
  'err.notPlay': 'Not time to play', 'err.notTurn': 'Not your turn', 'err.noCard': 'That card is not in your hand',
  'err.follow': 'Follow suit: play a {suit}', 'err.notReady': 'Nothing to wait for', 'err.host': 'Only the host can end the game',
  'err.move': 'Not a move', 'err.full': 'Called It! is for 3–7 players', 'err.few': 'Called It! needs at least 3 players',
  'err.running': 'Game already running', 'err.still': 'Game still running', 'err.remove': 'Cannot remove'
});
