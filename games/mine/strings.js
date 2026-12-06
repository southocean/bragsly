/* Mine!: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its log lines are
   { k: 'mine.log.<key>', p: { … } } and symbols travel as keys (umbrella, key, …), drawn here as sym.<key>.
   Placeholders: {name} is escaped, {=x} raw (markup the UI built: an avatar, a symbol chip). Plurals use { one, other }. */
I18N.add('mine', {
  name: 'Mine!',
  desc: 'The Lost & Found race. Any two discs share exactly one thing: spot yours first and shout Mine!',

  // the 57 lost things (alt text, the end screen, the rules sheet); short, for the 40% growth rule
  'sym.umbrella': 'Umbrella', 'sym.key': 'Key', 'sym.duck': 'Duck', 'sym.passport': 'Passport', 'sym.apple': 'Apple', 'sym.bowtie': 'Bow tie',
  'sym.cat': 'Cat', 'sym.dog': 'Dog', 'sym.hat': 'Hat', 'sym.boot': 'Boot', 'sym.glasses': 'Glasses', 'sym.teapot': 'Teapot',
  'sym.bicycle': 'Bicycle', 'sym.guitar': 'Guitar', 'sym.handbag': 'Handbag', 'sym.balloon': 'Balloon', 'sym.ball': 'Ball',
  'sym.teeth': 'False teeth', 'sym.headphones': 'Headphones', 'sym.sandal': 'Flip-flop', 'sym.backpack': 'Backpack', 'sym.phone': 'Phone',
  'sym.car': 'Toy car', 'sym.sailboat': 'Toy boat', 'sym.bell': 'Bell', 'sym.scissors': 'Scissors', 'sym.trumpet': 'Trumpet',
  'sym.wallet': 'Wallet', 'sym.watch': 'Watch', 'sym.lipstick': 'Lipstick', 'sym.scarf': 'Scarf',
  'sym.glove': 'Glove', 'sym.sock': 'Sock', 'sym.suitcase': 'Suitcase', 'sym.book': 'Book', 'sym.camera': 'Camera',
  'sym.teddy': 'Teddy bear', 'sym.kite': 'Kite', 'sym.drum': 'Drum', 'sym.clock': 'Alarm clock', 'sym.mug': 'Mug',
  'sym.bottle': 'Bottle', 'sym.pear': 'Pear', 'sym.banana': 'Banana', 'sym.ticket': 'Ticket', 'sym.cap': 'Cap',
  'sym.dummy': 'Dummy', 'sym.ring': 'Ring', 'sym.wig': 'Wig', 'sym.rocket': 'Toy rocket', 'sym.plane': 'Toy plane',
  'sym.hammer': 'Hammer', 'sym.pencil': 'Pencil', 'sym.toothbrush': 'Toothbrush', 'sym.cherries': 'Cherries', 'sym.padlock': 'Padlock',
  'sym.comb': 'Comb',

  // lobby options
  'opt.rounds': 'Rounds',
  'opt.deck': 'Discs',
  'opt.deck.8': '8 a disc', 'opt.deck.6': '6 a disc (easy)', 'opt.deck.5': '5 a disc (quick)',
  'opt.cardSec': 'Disc clock',
  'opt.head': 'Head start',
  'opt.on': 'On', 'opt.off': 'Off',

  // status line
  'st.intro': 'Round {r} of {n}',
  'st.race': 'Find the match',
  'st.show': 'Showdown: {name}’s disc',
  'st.showMe': 'Showdown: defend your disc',
  'st.left': { one: '1 disc left', other: '{n} discs left' },
  'st.won': '{name} spotted it',
  'st.wonMe': 'Mine!',
  'st.skip': 'Nobody found it',
  'st.board': 'Round {r} done',

  // my zone and the wait slot
  'me.head': 'Head start for the others',
  'me.frozen': 'Wrong one!',
  'me.got': 'Got it! Checking the photo finish',
  'wait.race': 'Tap the match on either disc',
  'wait.board': { one: 'Waiting for {who}', other: 'Waiting for {who}' },

  // buttons and the clock (D12: the label is what happens at zero)
  'btn.next': 'Next round',
  'clock.card': 'Disc set aside',
  'clock.round': 'Round {r} starts',
  'tv.clock.card': 'Disc set aside at zero',
  'tv.clock.round': 'Round {r} starts',

  // the moment (stickers and pops)
  'pop.mine': 'Mine!',
  'pop.time': '{s} s',
  'pop.photo': 'Photo finish! {gap} ms ahead of {name}',
  'pop.photoTie': 'Photo finish! A whisker ahead of {name}',
  'pop.stole': '{by} took a point off {from}!',
  'pop.defend': '{name} defends the crown',
  'pop.crown': '{name} takes the crown',
  'pop.last': 'Last disc!',
  'pop.showdown': 'Showdown!',

  // the end
  'end.win': { one: '{names} found the most', other: '{names} found the most' },
  'end.winMe': 'You found the most!',
  // the end's one story line: the decisive moment, else the best run, else the margin
  'end.story.steal': 'Decided in the last Showdown: {by} took the crown from {from}',
  'end.story.defend': 'Decided in the last Showdown: {name} kept the crown',
  'end.story.streak': '{name}: {n} in a row in round {r}',
  'end.story.tie2': 'Dead heat at {s}',
  'end.story.tie': 'Dead heat: {n} tied at {s}',
  'end.listSep': ', ', 'end.listLast': ' & ',
  'end.story.close': { one: 'Won by a single disc', other: 'Won by {n} discs' },
  'end.strip': 'Who claimed each disc',
  'hl.fastest': 'Sharpest eyes: {name}, {s} s',
  'hl.streak': 'On a roll: {name}, {n} in a row',
  'hl.steals': { one: 'Crown raider: {name} (1 steal)', other: 'Crown raider: {name} ({n} steals)' },
  'hl.defends': { one: 'Kept the crown: {name} (1 defence)', other: 'Kept the crown: {name} ({n} defences)' },
  'hl.misses': { one: 'Trigger-happy: {name} (1 wrong tap)', other: 'Trigger-happy: {name} ({n} wrong taps)' },

  // the play-by-play (engine log keys)
  'log.start': { one: '🔎 Mine! · {n} player', other: '🔎 Mine! · {n} players' },
  'log.round': { one: '🔎 Round {r} · 1 disc', other: '🔎 Round {r} · {n} discs' },
  'log.show': '👑 Showdown on {crown}’s disc',
  'log.stole': '👑 {by} won the Showdown against {from}',
  'log.defend': '👑 {name} defended the crown',
  'log.crown': '👑 {name} takes the crown',
  'log.skip': '⏰ Nobody found it: disc set aside',
  'log.left': '🚪 {name} left (a bot plays their seat)',
  'log.roundEnd': { one: '🏅 Round {r}: most found {names} (1)', other: '🏅 Round {r}: most found {names} ({pts})' },
  'log.win': '🏆 Most found: {names}',

  // added with the UI
  'you': 'You',
  'you.obj': 'you',
  'seat.head': '+{s}s',
  'wait.intro': 'Get ready to spot',
  'wait.next': 'Next disc coming',
  'pop.plus': '+{n}',
  'pop.minus': '−1',
  'opt.line': { one: '1 player · about {m} minutes', other: '{n} players · about {m} minutes' },
  'tag.no': 'No. {n}',
  'tv.counter': 'Counter',
  'bd.story': 'Round {r}: {=sd}, {=st}',
  'bd.sd': { one: '1 Showdown', other: '{n} Showdowns' },
  'bd.steals': { one: '1 steal', other: '{n} steals' },
  'opt.needs': 'For 2 to 10 players',
  'opt.sec': '{n}s',
  'end.early': 'The host ended the game early',
  'end.empty': 'Everyone else left',

  // rules sheet
  'rules.1': 'Any two discs share exactly one thing. Find the thing your disc shares with the counter disc and tap it, on either disc.',
  'rules.2': 'Fastest right tap wins the counter disc: it becomes your disc, +1. A wrong tap freezes you for a moment.',
  'rules.3': 'Showdown: every tenth disc (every seventh on the quick deck) and the last of each round, everyone matches the crown holder’s disc instead. Beat the crown and you take a point from them too.',
  'rules.4': 'Head start: whoever is well ahead sees each new disc a moment later.',
  'rules.5': 'Most points after the last round wins.'
});
