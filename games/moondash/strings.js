/* Moon Dash: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its log lines are
   { k: 'moondash.log.<key>', p: { … } }. Placeholders: {name} is escaped, {=x} raw (markup the UI built). Plurals { one, other }. */
I18N.add('moondash', {
  name: 'Moon Dash',
  desc: 'Every rocket launches at once. Burn another fuel cell or coast home, but a repeat number fizzles you. Fizzle, and you turn Gremlin.',

  // the cards
  'card.boost': '+{n}',
  'card.name.boost': 'Booster', 'card.name.sling': 'Slingshot', 'card.name.chute': 'Parachute',

  // lobby options
  'opt.goal': 'The Moon', 'opt.goal.n': '{n}',
  'opt.countSec': 'Each count', 'opt.countSec.n': '{n}s', 'opt.countSec.0': 'Off',

  // the top strip
  'top.round': 'Launch {n}',
  'top.goal': 'Moon {n}',

  // the status line
  'st.lift': 'Liftoff!',
  'st.pickMe': 'Count {c}: burn, or coast home?',
  'st.gremlin': 'Gremlin! Jinx a rocket, or wait',
  'st.count': { one: 'Count {c} · 1 rocket flying', other: 'Count {c} · {n} rockets flying' },
  'st.lock': 'Count {c}: everyone’s in',
  'st.reveal': 'Count {c}',
  'st.result': 'Launch {n} scored',
  'st.tie': 'A tie past the Moon: one more launch',
  'st.fizzMe': 'Fizzle! You turn Gremlin',
  'st.gotMe': 'Gotcha! {=by} jinxed you',

  // lanes (every rocket this launch)
  'row.fly': 'Flying',
  'row.coast': 'Coasted',
  'row.fizz': 'Fizzle',
  'row.left': 'Left',
  'row.gremlin': 'Gremlin',
  'row.ready': 'Jinx ready',
  'row.spent': 'Jinx spent',
  'you': 'You',

  // the moment over a lane
  'tag.fizz': 'Fizzle!',
  'tag.chute': 'Parachute: keeps {n}',
  'tag.got': 'Gotcha!',
  'tag.gain': '+{n}',
  'tag.jinx': 'Jinxed!',
  'tag.whiff': 'Missed',
  'tag.coast': 'Coast {n}',
  'tv.gotcha': 'Gotcha! {=by} got {=name}',

  // my zone
  'me.odds': '{p}% fizzle',
  'me.oddsTitle': '{dup} of the {left} cards left would repeat a number',
  'me.score': 'This launch',
  'me.total': 'Total',
  'me.chute': 'Parachute on',
  'me.sling': 'Slingshot',
  'me.kept': 'Kept {n}',
  'me.gremlin': 'Gremlin',
  'me.gotcha': 'Gotcha +{n}',

  // buttons and the clock (D12: the label is what happens at zero)
  'btn.burn': 'Burn',
  'btn.coast': 'Coast',
  'btn.jinx': 'Jinx',
  'btn.wait': 'Wait',
  'btn.next': 'Next launch',
  'clock.coast': 'You coast',
  'clock.wait': 'You wait',
  'clock.lock': 'Count locks',
  'clock.next': 'Next launch starts',
  'tv.clock.count': 'Count {c} locks',
  'tv.clock.next': 'Next launch · {done}/{of} ready',
  'wait.burn': { one: 'Burn locked · waiting for {who}', other: 'Burn locked · waiting for {n}' },
  'wait.coast': { one: 'Coast locked · waiting for {who}', other: 'Coast locked · waiting for {n}' },
  'wait.jinx': { one: 'Jinx locked · waiting for {who}', other: 'Jinx locked · waiting for {n}' },
  'wait.hold': { one: 'Jinx held · waiting for {who}', other: 'Jinx held · waiting for {n}' },
  'wait.coasted': 'Home safe · watch the rest',
  'wait.spent': 'Watch the rest',
  'wait.fizz': 'Your jinx is ready next count',
  'wait.lift': 'Here we go…',
  'wait.lock': 'Revealing…',
  'wait.pickRocket': 'Tap a rocket',
  'wait.ready': { one: 'Waiting for {who}', other: 'Waiting for {n} more' },
  'wait.beat': 'Next launch…',

  // the launch result
  'res.title': 'Launch {n}',
  'res.fizz': 'Fizzle',
  'res.left': 'Left',
  'res.moon': 'Moon',
  'res.show': 'Scores',
  'res.bestLine': 'Best coast: {=names}, {n}',
  'res.gotchaLine': { one: 'Gotcha: {=names}, +{g}', other: 'Gotchas: {=names}, +{g} each' },
  'res.fizzLine': { one: 'Fizzle: {=names}', other: 'Fizzles: {=names}' },

  // the end
  'end.won': '{name} reaches the Moon',
  'end.youWon': 'You reach the Moon!',
  'end.host': 'The launch was scrubbed',
  'end.empty': 'Everyone else went home',
  'end.final': 'After launch {n}',
  'end.hostBtn': 'Scrub the launch',
  'end.ask': 'Tap again to end it for everyone',
  'hl.title': 'Highlights',
  'hl.best': 'Best launch: {=name} with {n}',
  'hl.gotchas': { one: 'Top gremlin: {=name}, 1 Gotcha', other: 'Top gremlin: {=name}, {n} Gotchas' },
  'hl.fizzles': { one: 'Most fizzles: {=name}, 1', other: 'Most fizzles: {=name}, {n}' },
  'hl.bigFizz': 'Hardest fizzle: {=name} lost {n}',
  'hl.jinxed': { one: 'Most jinxed: {=name}, once', other: 'Most jinxed: {=name}, {n} times' },
  'hl.coasts': { one: 'Safest pilot: {=name}, 1 coast', other: 'Safest pilot: {=name}, {n} coasts' },
  'and': '{=a} and {=b}',

  // the play-by-play (engine log keys)
  'log.start': { one: 'Moon Dash · 1 player · the Moon at {goal}', other: 'Moon Dash · {n} players · the Moon at {goal}' },
  'log.round': 'Launch {round}: liftoff',
  'log.fizz': 'Fizzle! {name} burned a second {v} and lost {n}',
  'log.chute': 'Fizzle! {name} burned a second {v}; the Parachute keeps {kept}',
  'log.fizzJinx': 'Gotcha! A gremlin made {name} burn a second {v}',
  'log.coast': '{name} coasted with {n}',
  'log.coastJinx': '{name} survived a jinx and coasted with {n}',
  'log.left': '{name} left (their total stays)',
  'log.win': '{name} reaches the Moon with {n}',
  'log.ended': 'The game ended early',

  // rules sheet
  'rules.1': 'Every launch, all rockets fly at once. Each count, pick in secret: Burn (flip a fuel cell) or Coast (bank this launch).',
  'rules.2': 'A second cell with the same number: Fizzle. Nothing this launch.',
  'rules.3': 'Fizzled? You’re a Gremlin, with one jinx a launch. A jinxed rocket that coasts must burn one more cell first. Fizzle it: Gotcha, +{g}.',
  'rules.4': 'First past the Moon ({goal}) wins. A tie flies one more launch.',
  'rules.face': 'On a lane, this face means a jinx is ready.',
  'rules.cards': 'Booster +{b}. Slingshot: your biggest cell counts twice. Parachute: a fizzle keeps half.',
  'rules.crate': 'Every rocket has its own crate with the same {n} cards. Cells 1 to 13: the middle numbers come most often (the warmer the colour, the more copies).'
});
