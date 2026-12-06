/* High Board: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its log lines are
   { k: 'highboard.log.<key>', p: { … } }. Placeholders: {name} is escaped, {=x} raw (markup the UI built). Plurals { one, other }. */
I18N.add('highboard', {
  name: 'High Board',
  desc: 'Climb the diving tower one card at a time. Dive before you repeat a rung, or belly flop.',

  // the cards
  'card.n': '{v}',
  'card.plus3': '+3', 'card.plus5': '+5', 'card.dbl': '×2',
  'card.name.plus3': 'Style +3', 'card.name.plus5': 'Style +5', 'card.name.dbl': 'Twist',
  'card.name.ring': 'Ring', 'card.name.whistle': 'Whistle', 'card.name.splash': 'Splash',

  // lobby options
  'opt.goal': 'Goal', 'opt.goal.n': '{n}',
  'opt.turnSec': 'Each turn', 'opt.turnSec.n': '{n}s', 'opt.turnSec.0': 'Off',

  // the top strip
  'top.round': 'Round {n}',
  'top.goal': 'Goal {n}',
  'top.deck': { one: '1 card', other: '{n} cards' },

  // the status line
  'st.you': 'Your turn: climb or dive',
  'st.first': 'Your turn: climb',
  'st.climbing': '{name} is climbing',
  'st.pickMe.whistle': 'Whistle: who dives now?',
  'st.pickMe.splash': 'Splash: who flips two?',
  'st.pickMe.ring': 'A spare Ring: give it away',
  'st.pick.whistle': '{name} blows the Whistle…',
  'st.pick.splash': '{name} picks who to Splash…',
  'st.pick.ring': '{name} gives a Ring away…',
  'st.splash': '{name} flips two',
  'st.result': 'Round {n} scored',
  'st.tie': 'A tie at the top: one more round',
  'st.flop': 'Belly flop!',
  'st.top': 'Top board!',

  // rows and the tower
  'row.dove': 'Dived',
  'row.flop': 'Flop',
  'row.top': 'Top',
  'row.whistle': 'Whistled',
  'row.left': 'Left',
  'row.climbing': 'Climbing',
  'row.total': 'Total {n}',
  'you': 'You',
  'you.lc': 'you',

  // the middle band: the moment
  'mid.odds': '{p}% flop',
  'mid.oddsTitle': '{dup} of {deck} cards would be a repeat',
  'mid.safe': 'Ring on',
  'mid.flop': 'Belly flop!',
  'mid.flopSub': '{name} drew a second {v}',
  'mid.saved': 'Saved by the Ring',
  'mid.top': 'Top board! +{n}',
  'mid.whistle': 'Whistle!',
  'mid.whistleOn': '{name} must dive',
  'mid.splash': 'Splash!',
  'mid.splashOn': '{name} flips two',
  'mid.ring': 'A Ring for {name}',
  'mid.ringLost': 'Ring lost: nobody needs it',
  'mid.wait': 'It waits for the Splash',
  'mid.dive': '{name} dives: {n}',
  'mid.gold': 'Best dive: +{n}',
  'mid.reshuffle': 'Deck reshuffled',

  // my zone
  'me.top': '+{n}',
  'me.score': 'This round',
  'me.total': 'Total',
  'me.ring': 'Ring',

  // buttons and the clock (D12: the label is what happens at zero)
  'btn.climb': 'Climb',
  'btn.dive': 'Dive',
  'btn.next': 'Next round',
  'btn.give': 'Give',
  'clock.dive': 'You dive',
  'clock.climb': 'You climb',
  'clock.pick': 'Picked for you',
  'clock.next': 'Next round starts',
  'clock.pass': 'Turn passes',
  'clock.auto': 'Picked at zero',
  'tv.clock.turn': '{name} · dives at zero',
  'tv.clock.first': '{name} · climbs at zero',
  'tv.clock.pick': '{name} · picked at zero',
  'tv.clock.next': 'Next round · {done}/{of} ready',
  'wait.turn': 'Wait for your turn',
  'wait.next': 'Up next: you',
  'wait.out.dove': 'You dived: {n}',
  'wait.out.flop': 'Belly flop. Watch the rest',
  'wait.out.top': 'Top board! Round over',
  'wait.pick': 'Tap a climber',
  'wait.picked': 'Waiting for {name}',
  'wait.ready': { one: 'Waiting for {who}', other: 'Waiting for {n} more' },
  'wait.beat': 'Next round…',
  'wait.end': 'The final dives',

  // the round result
  'res.title': 'Round {n}',
  'res.gold': 'Gold',
  'res.flop': 'Flop',
  'res.left': 'Left',
  'res.goal': 'Goal',

  // the end
  'end.won': '{name} wins',
  'end.youWon': 'You win!',
  'end.host': 'The pool closed early',
  'end.empty': 'Everyone else went home',
  'end.final': 'After round {n}',
  'end.story': 'The rounds',
  'end.hostBtn': 'Close the pool',
  'end.ask': 'Tap again to end it for everyone',
  'hl.title': 'Highlights',
  'hl.best': 'Highest dive: {=name} with {n}',
  'hl.top': { one: 'Top board: {=name}, once', other: 'Top board: {=name}, {n} times' },
  'hl.gold': { one: 'Most Gold: {=name}, once', other: 'Most Gold: {=name}, {n} times' },
  'hl.flops': { one: 'Belly flop king: {=name}, 1 flop', other: 'Belly flop king: {=name}, {n} flops' },
  'hl.bigFlop': 'Biggest splash: {=name} lost {n}',
  'hl.saved': { one: 'Saved by the Ring: {=name}, once', other: 'Saved by the Ring: {=name}, {n} times' },
  'hl.whistles': { one: 'Lifeguard: {=name}, 1 Whistle', other: 'Lifeguard: {=name}, {n} Whistles' },
  'and': '{=a} and {=b}',

  // the play-by-play (engine log keys)
  'log.start': { one: 'High Board · 1 player · goal {goal}', other: 'High Board · {n} players · goal {goal}' },
  'log.round': 'Round {round}: {dealer} deals',
  'log.flop': 'Belly flop! {name} drew a second {v} and lost {n}',
  'log.saved': '{name}’s Ring caught a second {v}',
  'log.top': 'Top board! {name} reached six rungs',
  'log.dive': '{name} dived for {n}',
  'log.whistle': '{name} blew the Whistle: {to} dived for {n}',
  'log.splash': '{name} splashed {to}: two cards',
  'log.ring': '{name} gave a Ring to {to}',
  'log.gold': { one: 'Gold for {names}: best dive, {n}', other: 'Gold for {names}: best dive, {n}' },
  'log.reshuffle': 'The deck runs out: {n} cards shuffled back in',
  'log.left': '{name} left (their total stays)',
  'log.win': '{name} wins with {n}',
  'log.ended': 'The game ended early',

  // rules sheet
  'rules.1': 'On your turn, Climb (flip a card onto your ladder) or Dive (bank the rungs you have). You must climb at least once.',
  'rules.2': 'Belly flop: a rung you already hold. You score nothing this round.',
  'rules.3': 'Six different rungs: Top board, +{top}, and the round ends for everyone.',
  'rules.4': 'Best dive of the round: Gold, +{gold}. First past {goal} wins.',
  'rules.cards': 'Ring saves one flop. Whistle makes a climber dive. Splash makes a climber flip two. Twist doubles your rungs.',
  'rules.deck': 'Rungs 1 to 12: the higher, the more copies.'
});
