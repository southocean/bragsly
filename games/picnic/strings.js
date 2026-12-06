/* Picnic Pass: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its log lines are
   { k: 'picnic.log.<key>', p: { … } } and card kinds are keys (straw, bag, …), drawn here as card.<kind> and how.<kind>.
   Placeholders: {name} is escaped, {=x} raw (markup the UI built: an avatar, a card chip). Plurals use { one, other }. */
I18N.add('picnic', {
  name: 'Picnic Pass',
  desc: 'Pick one treat, pass the rest. Fill your basket at the harbour market in three quick rounds, and watch out for the gull.',

  // the cards: name and the one-line scoring rule printed on the card
  'card.straw': 'Strawberries', 'how.straw': '1 · 3 · 6 · 10 · 15',
  'card.bag': 'Baguette', 'how.bag': '2 = 5',
  'card.cheese': 'Cheese', 'how.cheese': '3 = 10',
  'card.olive1': 'Olives', 'card.olive2': 'Olives', 'card.olive3': 'Olives', 'how.olive': 'Most 6 · 2nd 3',
  'card.sardine': 'Sardine', 'how.sardine': '1',
  'card.salmon': 'Salmon', 'how.salmon': '2',
  'card.lobster': 'Lobster', 'how.lobster': '3',
  'card.lemon': 'Lemon', 'how.lemon': 'Next fish ×3',
  'card.choc': 'Chocolate', 'how.choc': 'End: most +6 · fewest −6',
  'card.gull': 'Gull', 'how.gull': 'Snatch {name}’s pick',
  'how.gullAny': 'Snatch the pick of the player you pass to',

  // score lines (tally rows)
  'fam.straw': 'Strawberries', 'fam.bag': 'Baguettes', 'fam.cheese': 'Cheese', 'fam.olive': 'Olives', 'fam.fish': 'Fish', 'fam.choc': 'Chocolate',

  // status line
  'st.intro': 'Round {r} of 3',
  'st.pick': 'Pick one, pass the rest',
  'st.pickLeft': 'Pick one, pass {dir}',
  'st.wait': { one: 'Waiting for {who}', other: 'Waiting for {who}' },
  'st.reveal': 'Into the baskets!',
  'st.tally': 'Round {r} scores',
  'st.final': 'The chocolate count',
  'dir.left': 'left', 'dir.right': 'right',
  'passTo': 'Your hand goes to {name}',

  // buttons and the clock (D12: the label is what happens at zero)
  'btn.pick': 'Pick',
  'btn.picked': 'Change',
  'clock.pick': 'Auto-pick',
  'clock.next': 'Next pick',
  'clock.round': 'Next round starts',
  'clock.end': 'Final scores',
  'tv.clock.pick': 'Picks lock · {done}/{of} in',

  // the reveal
  'steal': '{=gull} {by} snatched {name}’s {=card}!',
  'squawk': 'Squawk! Two gulls, no lunch',
  'robbed': 'The gull got your {=card}!',
  'auto': 'Picked for you',

  // the end
  'end.title': 'Best basket',
  'end.win': { one: '{names} wins the picnic', other: '{names} share the picnic' },
  'hl.steals': { one: 'Gull boss: {name} (1 snatch)', other: 'Gull boss: {name} ({n} snatches)' },
  'hl.robbed': { one: 'Most robbed: {name} (1 card)', other: 'Most robbed: {name} ({n} cards)' },
  'hl.lemon': 'Best squeeze: {name}, a lemon {=card} for {n}',
  'hl.round': 'Best round: {name}, {n} points',

  // the play-by-play (engine log keys)
  'log.start': { one: '🧺 Picnic Pass · {n} player', other: '🧺 Picnic Pass · {n} players' },
  'log.round': '🧺 Round {r}',
  'log.steal': '🐦 {by} snatched {from}’s {card}',
  'log.squawk': '🐦 Squawk! {by} and {from} both sent a gull',
  'log.timeup': { one: '⏰ Time’s up: 1 pick made for a player', other: '⏰ Time’s up: {n} picks made for players' },
  'log.tally': '🏅 Round {r}: best basket {names} (+{pts})',
  'log.choc': '🍫 The chocolate count',
  'log.left': '🚪 {name} left (the gulls pick for them)',
  'log.win': '🏆 Best picnic: {names}',

  // rules sheet
  'rules.1': 'Everyone picks one card from their hand at the same time, then passes the rest on. Left in rounds 1 and 3, right in round 2.',
  'rules.2': 'Your cards go into your basket. Score at the end of each round; chocolate waits until the end of the game.',
  'rules.3': 'The Gull snatches the card picked by the player you pass to. Two gulls on one card just squawk.',
  'rules.4': 'Three rounds. The most points wins.'
});
