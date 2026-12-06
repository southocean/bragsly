/* Hush: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its log lines are
   { k: 'hush.log.<key>', p: { … } } and places travel as keys (birch, pines, …), drawn here as place.<key>.
   Placeholders: {name} is escaped, {=x} raw (markup the UI built: an avatar, a card). Plurals use { one, other }. */
I18N.add('hush', {
  name: 'Hush',
  desc: 'A silent flight. Lay your secret numbers in rising order, together, without a word.',

  // the route south: one place a leg (short for the 40% growth rule; the last is always the Winter Lake)
  'place.birch': 'Birch Lake', 'place.reeds': 'Reed Beds', 'place.pines': 'Pine Ridge', 'place.ferry': 'Old Ferry',
  'place.terraces': 'Rice Terraces', 'place.salt': 'Salt Pans', 'place.bridge': 'Stone Bridge', 'place.bamboo': 'Bamboo Vale',
  'place.gorge': 'Misty Gorge', 'place.tea': 'Tea Hills', 'place.delta': 'The Delta', 'place.lake': 'Winter Lake',

  // lobby options
  'opt.legs': 'Journey',
  'opt.legs.8': 'Short (8 legs)', 'opt.legs.12': 'Long (12 legs)',
  'opt.lift': 'Show lifts',
  'opt.on': 'On', 'opt.off': 'Off',

  // status line
  'st.ready': 'Leg {leg} of {legs} · {place}',
  'st.count': 'Hush…',
  'st.play': { one: 'Leg {leg} · 1 card in the air', other: 'Leg {leg} · {n} cards in the air' },
  'st.squawk': 'Squawk!',
  'st.wind': 'Tailwind!',
  'st.clear': '{place} reached',
  'st.perfect': '{place} reached, not a sound',

  // the counters (seat strip and TV)
  'ct.feathers': { one: '1 feather', other: '{n} feathers' },
  'ct.winds': { one: '1 tailwind', other: '{n} tailwinds' },
  'ct.cards': { one: '1 card', other: '{n} cards' },

  // my zone and the wait slot
  'me.lowest': 'Your lowest',
  'me.hold': 'Hold to lift, release to fly',
  'me.lifted': 'Wings up',
  'me.empty': 'All yours are flying',
  'me.under': 'Too late for this one',
  'wait.ready': { one: 'Waiting for {who}', other: 'Waiting for {who}' },
  'wait.play': 'No words. Feel the moment.',
  'wait.done': 'Watch the others fly',

  // buttons and the clock (D12: the label is what happens at zero)
  'btn.ready': 'Ready',
  'btn.wind': 'Tailwind',
  'btn.windOn': 'Raised',
  'clock.ready': 'Leg starts',
  'clock.drift': 'Lowest card drifts in',
  'tv.clock.ready': 'Leg {leg} starts',
  'tv.clock.drift': 'The lowest card drifts in at zero',
  'tv.raise': { one: 'Tailwind · {n} of {of} raised', other: 'Tailwind · {n} of {of} raised' },

  // the moment (stickers and pops)
  'pop.squawk': 'Squawk!',
  'pop.fell': '{c} fell',
  'pop.crossed': 'Crossed wings! {c} slipped under {under}',
  'pop.drift': '{c} drifted in',
  'pop.wind': 'Tailwind!',
  'pop.feather': '+1 feather',
  'pop.tailwind': '+1 tailwind',
  'pop.perfect': 'Not a sound',
  'pop.lastFeather': 'Last feather',

  // the end
  'end.won': 'The flock reached the Winter Lake',
  'end.lost': 'The flock landed at {place}',
  'end.host': 'The flight was called off at {place}',
  'end.far': 'Leg {leg} of {legs}, {pct}% of the way',
  'end.record': 'New room record',
  'end.best': 'Room record: {pct}%',
  'end.held': 'Still holding',
  'end.track': 'The journey',
  'hl.close': 'Closest call: {name} laid {c} with {next} still out',
  'hl.big': 'Loudest squawk: {name} laid {c} over {low}',
  'hl.wait': 'Coolest nerve: {name} waited {s} s, then laid {c}',
  'hl.crossed': { one: 'Crossed wings: 1 time', other: 'Crossed wings: {n} times' },
  'hl.perfect': { one: '1 silent leg', other: '{n} silent legs' },

  // the play-by-play (engine log keys)
  'log.start': { one: '🕊️ Hush · 1 player · {legs} legs', other: '🕊️ Hush · {n} players · {legs} legs' },
  'log.leg': { one: '🕊️ Leg {leg} · 1 card', other: '🕊️ Leg {leg} · {n} cards' },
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
  'rules.1': 'Everyone holds secret numbers from 1 to 100. Together, lay them all in rising order. No talking, no turns.',
  'rules.2': 'Lay your lowest card whenever it feels right. If someone still held a lower one: Squawk! You lose a feather and every lower card falls.',
  'rules.3': 'Hold your card to lift your wings: everyone sees you are about to fly (not your number). Release to lay it.',
  'rules.4': 'Tailwind: when everyone still holding cards raises for it, each drops their lowest card.',
  'rules.5': 'Some legs give back a feather or a tailwind. Reach the Winter Lake to win; how far you get is your score.'
});
