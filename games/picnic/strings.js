/* Picnic Pass: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its log lines are
   { k: 'picnic.log.<key>', p: { … } } and card kinds are keys (straw, bag, …), drawn here as card.<kind> and how.<kind>.
   Placeholders: {name} is escaped, {=x} raw (markup the UI built: an avatar, a card chip). Plurals use { one, other }. */
I18N.add('picnic', {
  name: 'Picnic Pass',
  desc: 'Pick one treat, pass the rest. Fill your basket at the harbour market in three quick rounds, and watch out for the gull.',

  // the cards: name and the one-line scoring rule printed on the card
  'card.straw': 'Strawberries', 'how.straw': '1·3·5·8·12',
  'card.bag': 'Baguette', 'how.bag': '2 = 4',
  'card.cheese': 'Cheese', 'how.cheese': '3 = 9',
  'card.olive1': 'Olives', 'card.olive2': 'Olives', 'card.olive3': 'Olives', 'how.olive': 'Most 5 · 2nd 2',
  'card.sardine': 'Sardine', 'how.sardine': '1',
  'card.mackerel': 'Mackerel', 'how.mackerel': '2',
  'card.lobster': 'Lobster', 'how.lobster': '4',
  'card.lemon': 'Lemon', 'how.lemon': '+1 per fish',
  'card.choc': 'Chocolate', 'how.choc': 'Most +5\nleast −5',
  'card.gull': 'Gull', 'how.gull': 'Snatch {name}’s pick',
  'how.gullAny': 'Snatch a pick',
  'olives': { one: '1 olive', other: '{n} olives' },
  // the badge on a card in my hand: a set in progress ("1/2"), a lemon with no fish yet
  'hint.set': '{have} of {need}: a full set scores {pays}',
  'hint.per': '+1 for each fish in your basket at the tally',
  // a card's name inside a sentence (the log, the highlights)
  'lc.straw': 'strawberries', 'lc.bag': 'baguette', 'lc.cheese': 'cheese', 'lc.olive1': 'olive', 'lc.olive2': 'olives', 'lc.olive3': 'olives',
  'lc.sardine': 'sardine', 'lc.mackerel': 'mackerel', 'lc.lobster': 'lobster', 'lc.lemon': 'lemon', 'lc.choc': 'chocolate', 'lc.gull': 'gull',

  // score lines (tally rows)
  'fam.straw': 'Strawberries', 'fam.bag': 'Baguettes', 'fam.cheese': 'Cheese', 'fam.olive': 'Olives', 'fam.fish': 'Fish', 'fam.choc': 'Chocolate',
  'fam.lemon': 'Lemons',
  'col.pts': 'Pts',

  // status line
  'st.pick': 'Pick one, pass the rest',
  'st.pickLeft': 'Pick one, pass {dir}',
  'st.last': 'The last card drops in',
  'st.dealing': 'Dealing the hands…',
  'st.wait': { one: 'Waiting for {who}', other: 'Waiting for {who}' },
  'st.waitN': { one: 'Waiting for 1 player', other: 'Waiting for {n} players' },
  'st.allIn': 'All picked!',
  'st.flipping': 'Flipping…',
  'tv.scores': 'Scores',
  'st.reveal': 'Into the baskets!',
  'st.tally': 'Round {r} scores',
  'st.final': 'The chocolate count',
  'dir.left': 'left', 'dir.right': 'right',
  'passTo': 'Your hand goes to {name}',
  'gullOn': 'Your gull snatches {name}’s pick',
  'picksFrom': '{name} picks from',
  'round': 'Round {r}',
  'roundSub': 'Pass {dir}',
  'handsMove': 'Hands move {dir}',

  // buttons and the clock (D12: the label is what happens at zero)
  'btn.pick': 'Pick',
  'btn.picked': 'Change',
  'btn.next': 'Next',
  'clock.pick': 'Auto-pick',
  'clock.lock': 'Picks lock',
  'clock.next': 'Next pick',
  'clock.round': 'Next round starts',
  'clock.end': 'Final scores',
  'tv.clock.pick': 'Picks lock · {done}/{of} in',
  'tv.picking': 'Everyone picks one',
  'tv.log': 'At the market',

  // the reveal
  'squawk': 'Squawk! Two gulls, no lunch',
  'robbed': 'The gull got your {=card}!',
  'stoleMe': 'Your gull got {name}’s {=card}!',
  'gotIt': 'Got it!',
  'snatched': 'Snatched!',
  'squawkShort': 'Squawk!',
  'squawkN': 'Squawk! ×{n}',
  'auto': 'Picked for you',

  // tally and the chocolate count
  'tal.total': 'Round',
  'tal.most': 'Most chocolate',
  'tal.fewest': 'Least chocolate',
  'tal.shared': ', shared by {n}',
  'tal.level': 'Everyone level: no chocolate prize',

  // lobby
  'opt.pick': 'Picking time',
  'opt.off': 'Off',
  'opt.sec': '{n}s',
  'lob.line': '{n} players · {h} cards a hand · 3 rounds',
  'lob.needs': 'Needs 2–8 players',

  // the end
  'end.title': 'Best basket',
  'end.win': { one: '{names} wins the picnic', other: '{names} share the picnic' },
  'end.you': 'Your picnic wins!',
  'end.host': 'The host packed up early',
  'end.empty': 'Everyone else went home',
  'end.chart': 'Round by round',
  'end.and': '{a} and {b}',
  'end.two': '{a} & {b}',
  'end.others': { one: '{name} and 1 other', other: '{name} and {n} others' },
  'end.r': 'R{r}',
  'hl.title': 'Highlights',
  'hl.steals': { one: 'Gull boss: {=name} (1 snatch)', other: 'Gull boss: {=name} ({n} snatches)' },
  'hl.robbed': { one: 'Most robbed: {=name} (1 card)', other: 'Most robbed: {=name} ({n} cards)' },
  'hl.lemon': 'Best squeeze: {=name}, lemons worth +{n}',
  'hl.round': 'Best round: {=name}, {n} points',

  // the play-by-play (engine log keys)
  'log.start': { one: '🧺 Picnic Pass · {n} player', other: '🧺 Picnic Pass · {n} players' },
  'log.round': '🧺 Round {r}',
  'log.steal': '🐦 {by} snatched {from}’s {card}',
  'log.squawk': '🐦 Squawk! {by} and {from} both sent a gull',
  // the same two lines on the TV log, which draws the gull itself in front of them
  'logx.steal': '{by} snatched {from}’s {card}',
  'logx.squawk': 'Squawk! {by} and {from} both sent a gull',
  'log.timeup': { one: '⏰ Time’s up: 1 pick made for a player', other: '⏰ Time’s up: {n} picks made for players' },
  'log.tally': '🏅 Round {r}: best basket {names} (+{pts})',
  'log.choc': '🍫 The chocolate count',
  'log.left': '🚪 {name} left (picked for them from now on)',
  'log.win': '🏆 Best picnic: {names}',

  // rules sheet
  'rules.who': '2–8 players · about 15 minutes',
  'rules.cards': 'The market',
  'rules.gull': 'The Gull',
  'rules.swoop': 'You play it', 'rules.grab': 'It snatches', 'rules.fly': 'Into your basket',
  'rules.1': 'Everyone picks one card from their hand at the same time, then passes the rest on. Left in rounds 1 and 3, right in round 2.',
  'rules.2': 'Your cards go into your basket. Score at the end of each round; chocolate waits until the end of the game. Each lemon adds 1 for every fish in your basket. Chocolate ties share the prize; no penalty at 2 players.',
  'rules.3': 'The Gull snatches the card picked by the player you pass to. If the player you pass to played a Gull too, yours just squawks.',
  'rules.4': 'Three rounds. The most points wins.',
  'rules.hint': 'The +number on a card in your hand is what it adds to your basket right now.',
  'rules.close': 'Close',
  'rules.btn': 'Rules'
});
