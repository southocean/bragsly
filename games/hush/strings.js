/* Hush: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its log lines are
   { k: 'hush.log.<key>', p: { … } } and places travel as keys (birch, heath, …), drawn here as place.<key>.
   Placeholders: {name} is escaped, {=x} raw (markup the UI built: an avatar, a card). Plurals use { one, other }. */
I18N.add('hush', {
  name: 'Hush',
  desc: 'A silent flight. Lay your secret numbers in rising order, together, without a word.',

  // the route south over Europe: one place a leg (short for the 40% growth rule; the last is always the Winter Lake)
  'place.birch': 'Birch Lake', 'place.reeds': 'Reed Beds', 'place.heath': 'Heather Moor', 'place.ferry': 'Old Ferry',
  'place.mill': 'Windmills', 'place.salt': 'Salt Marsh', 'place.bridge': 'Stone Bridge', 'place.gorge': 'Misty Gorge',
  'place.vines': 'Vineyards', 'place.delta': 'The Delta', 'place.lake': 'Winter Lake', 'place.home': 'The north',
  // the same places inside a sentence ("we landed short of the Windmills"): the article where English needs one
  'in.birch': 'Birch Lake', 'in.reeds': 'the Reed Beds', 'in.heath': 'Heather Moor', 'in.ferry': 'the Old Ferry',
  'in.mill': 'the Windmills', 'in.salt': 'the Salt Marsh', 'in.bridge': 'the Stone Bridge', 'in.gorge': 'the Misty Gorge',
  'in.vines': 'the Vineyards', 'in.delta': 'the Delta', 'in.lake': 'the Winter Lake',

  // lobby options
  'opt.legs': 'Journey',
  'opt.legs.7': 'Short (7 legs)', 'opt.legs.11': 'Long (11 legs) · hard',
  'opt.lift': 'Show lifts',
  'opt.on': 'On', 'opt.off': 'Off',
  'opt.line': { one: '1 player · {f} feathers to start, tailwinds earned on the way', other: '{n} players · {f} feathers to start, tailwinds earned on the way' },
  'opt.needs': 'For 2 to 8 players',

  // status line
  'st.ready': 'Leg {leg} of {legs} · {place}',
  'st.count': 'Hush…',
  'st.play': { one: 'Leg {leg} · 1 card to go', other: 'Leg {leg} · {n} cards to go' },
  'st.squawk': 'Squawk!',
  'st.wind': 'Tailwind!',
  'st.clear': 'Reached {place}',
  'st.perfect': 'Reached {place}, not a sound',
  'st.over': 'The flight is over',

  // the counters (status and TV)
  'ct.feathers': { one: '1 feather', other: '{n} feathers' },
  'ct.winds': { one: '1 tailwind', other: '{n} tailwinds' },
  'ct.cards': { one: '1 card', other: '{n} cards' },
  'ct.route': 'Leg {leg} of {legs}',

  // the sky
  'sky.leg': { one: '1 card flies this leg', other: '{n} cards fly this leg' },
  'sky.empty': 'The sky is clear',
  'sky.fell': 'Fell',
  'sky.blew': 'Blew away',
  'sky.next': 'Next: {place}',

  // my zone and the wait slot
  'me.lowest': 'Your lowest',
  'me.hold': 'Hold to lift, swipe up to lay',
  'me.lifted': 'Wings up · swipe up to lay',
  'me.ready': 'Your numbers this leg',
  'me.empty': 'All yours have flown',
  'me.swipe': 'Swipe up to lay',
  'me.further': 'Swipe a little further',
  'me.flown': 'Leg flown. Rest your wings.',
  'wait.ready': 'Waiting for {who}',
  'wait.readyN': 'Waiting for {who} and {n} more',
  'wait.count': 'Get ready',
  'wait.play': 'Not a word…',
  'wait.done': 'Watch the others fly',
  'wait.beat': 'Catch your breath',
  'wait.clear': 'Next leg coming',
  'you': 'You',

  // buttons and the clock (D12: the label is what happens at zero)
  'btn.ready': 'Ready',
  'btn.wind': 'Tailwind',
  'btn.windOn': 'Raised',
  'clock.ready': 'Leg starts',
  'clock.drift': 'Lowest card drifts in',
  'tv.clock.ready': 'Leg {leg} starts',
  'tv.clock.drift': 'The lowest card drifts in at zero',
  'tv.raise': 'Tailwind · {n} of {of} raised',
  'tv.log': 'The flight',
  'tv.leg': 'This leg',
  'tv.silent': 'Not a sound so far',
  'tv.sq': { one: '1 squawk this leg', other: '{n} squawks this leg' },

  // the moment (stickers and pops)
  'pop.squawk': 'Squawk!',
  'pop.fell': '{c} fell',
  'pop.crossed': 'Crossed wings!',
  'pop.drift': '{c} drifted in',
  'pop.wind': 'Tailwind!',
  'pop.feather': '+1 feather',
  'pop.tailwind': '+1 tailwind',
  'pop.perfect': 'Not a sound',
  'pop.lastFeather': 'Last feather',

  // the end
  'end.won': 'We reached the Winter Lake',
  'end.lost': 'We landed short of {place}',
  'end.host': 'The flight was called off on the way to {place}',
  'end.empty': 'Too few of us left to fly on to {place}',
  'end.far': 'Leg {leg} of {legs}, {pct}% of the way',
  'end.record': 'New room record',
  'end.best': 'Room record: {pct}%',
  'end.held': 'Still holding',
  'end.none': 'Every card flew',
  'end.track': 'The journey',
  'end.last': 'The last feather: {name} laid {c} while {who} still held {low}',
  'you.l': 'you',
  'hl.title': 'Highlights',
  'hl.close': 'Closest call: {name} laid {c} while {who} held {next}',
  'hl.big': 'Loudest squawk: {name} laid {c} while {who} held {low}',
  'hl.wait': 'Coolest nerve: {name} waited {s} s, then laid {c}',
  'hl.crossed': { one: 'Crossed wings: 1 time', other: 'Crossed wings: {n} times' },
  'hl.perfect': { one: '1 silent leg', other: '{n} silent legs' },

  // the play-by-play (engine log keys)
  'log.start': { one: '🪶 Hush · 1 player · {legs} legs', other: '🪶 Hush · {n} players · {legs} legs' },
  'log.leg': { one: '🪶 Leg {leg} · 1 card', other: '🪶 Leg {leg} · {n} cards' },
  'log.squawk': { one: '💥 Squawk! {name} laid {c}, 1 card fell', other: '💥 Squawk! {name} laid {c}, {n} cards fell' },
  'log.crossed': '🪽 Crossed wings: {name}’s {c} slipped under {under}',
  'log.drift': '🍃 {name}’s {c} drifted in',
  'log.raise': '🌬️ {name} raised for the tailwind',
  'log.wind': { one: '🌬️ Tailwind! 1 card blew away', other: '🌬️ Tailwind! {n} cards blew away' },
  'log.clear': '✅ Leg {leg} flown',
  'log.perfect': '✅ Leg {leg} flown without a sound',
  'log.gotFeather': '🪶 +1 feather',
  'log.gotWind': '🌬️ +1 tailwind',
  'log.left': '🚪 {name} left (a bot flies their seat)',
  'log.win': '🏞️ The flock reached the Winter Lake',
  'log.lose': '🍂 The flock landed on leg {leg}',

  // rules sheet
  'rules.btn': 'Rules',
  'rules.close': 'Close',
  'rules.1': 'Everyone holds secret numbers from 1 to {top}. Together, lay them all in rising order. No talking, no turns.',
  'rules.2': 'Lay your lowest card whenever it feels right. If someone still held a lower one: Squawk! You lose a feather and every lower card falls.',
  'rules.3': 'Hold your card to lift your wings: everyone sees you are about to fly (never your number). Swipe up to lay it; let go to settle.',
  'rules.4': 'Tailwind: when everyone still holding cards raises for it, each drops their lowest card.',
  'rules.5': 'Some legs give back a feather or a tailwind. Reach the Winter Lake to win; how far you get is your score.',
  'rules.ex': 'One sky, rising: 12, then 31, then 58'
});
