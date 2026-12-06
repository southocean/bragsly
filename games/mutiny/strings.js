/* Mutiny: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its log lines are
   { k: 'mutiny.log.<key>', p: { … } }; roles ('crew', 'mut'), cards ('hold', 'cut') and stages are keys drawn from here.
   Placeholders: {name} is escaped, {=x} raw (markup the UI built: a face, a row of faces). Plurals use { one, other }. */
I18N.add('mutiny', {
  name: 'Mutiny',
  desc: 'A night crossing with a few mutineers aboard. Pick the watch, vote Aye or Nay, and find out who cut the rope.',

  // roles and the deal card
  'role.crew': 'Crew',
  'role.mut': 'Mutineer',
  'roles.crew': 'Crew',
  'roles.mut': 'Mutineers',
  'deal.crew': 'You are crew. Bring the ship home.',
  'deal.mut': 'You are a mutineer. Cut the rope three times.',
  'deal.mates': { one: 'Your fellow mutineer: {=faces}', other: 'Your fellow mutineers: {=faces}' },
  'deal.count': { one: '{n} mutineer aboard', other: '{n} mutineers aboard' },
  'whisper.title': 'A whisper',
  'whisper.line': 'One of {a} and {b} is a mutineer. The other is crew.',
  'whisper.none': 'No whisper reached you.',
  'whisper.count': { one: '{n} whisper aboard', other: '{n} whispers aboard' },
  'cover.title': 'Your cover',
  'cover.line': 'If you need a whisper, claim: one of {a} and {b} is a mutineer.',

  // the cards
  'card.hold': 'Hold',
  'card.cut': 'Cut',
  'card.crewOnly': 'Crew can only hold',

  // status line
  'st.deal': 'Look at your card',
  'st.pick': '{name} picks the watch',
  'st.pickMe': 'Pick {n} for the watch',
  'st.pickForced': 'Third call: this watch sails, no vote',
  'st.vote': 'Aye or Nay?',
  'st.votesOk': 'The watch sails',
  'st.votesNo': 'Turned down',
  'st.sail': 'The watch is on deck',
  'st.sailMe': 'Hold the rope, or cut it',
  'st.flipMade': 'Leg {leg} made',
  'st.flipLost': 'Leg {leg} lost',
  'st.wait': 'Waiting for {who}',
  'leg': 'Leg {leg} of 5',
  'leg.size': { one: '{n} on watch', other: '{n} on watch' },
  'leg.two': 'Needs 2 cuts',
  'tries': 'Call {n} of 3',

  // buttons and the clock (D12: the label is what happens at zero)
  'btn.seen': 'Got it',
  'btn.propose': 'Send the watch',
  'btn.aye': 'Aye',
  'btn.nay': 'Nay',
  'btn.hold': 'Hold',
  'btn.cut': 'Cut',
  'clock.deal': 'Voyage starts',
  'clock.pick': 'Watch picked for you',
  'clock.vote': 'Votes lock',
  'clock.sail': 'Cards lock',
  'tv.clock.pick': '{name} · watch picked at zero',
  'tv.clock.vote': 'Votes lock · {done}/{of} in',
  'tv.clock.sail': 'Cards lock · {done}/{of} in',

  // the reveals
  'votes.tally': '{ayes} Aye · {nays} Nay',
  'flip.made': 'The rope held',
  'flip.lost': { one: 'Someone cut the rope', other: '{n} cuts in the rope' },
  'flip.short': '1 cut · needs 2',
  'auto.pick': 'Picked for you',

  // the end
  'end.crew': 'Home port! The crew brought her in',
  'end.mut': 'The ship is taken. Mutiny!',
  'end.host': 'The voyage was called off',
  'end.empty': 'Everyone else left the ship',
  'end.whispers': 'The whispers',
  'hl.trusted': { one: 'Most trusted: {name} (on 1 watch)', other: 'Most trusted: {name} (on {n} watches)' },
  'hl.cuts': { one: 'Sharpest knife: {name} (1 cut)', other: 'Sharpest knife: {name} ({n} cuts)' },
  'hl.sharp': { one: 'Sharp eye: {name} (1 Nay on a bad watch)', other: 'Sharp eye: {name} ({n} Nays on bad watches)' },
  'hl.fooled': { one: 'Easy to fool: {name} (1 Aye for a mutineer)', other: 'Easy to fool: {name} ({n} Ayes for mutineers)' },
  'hl.hidden': 'Never caught: {name} sailed {n} legs and cut none',

  // the play-by-play (engine log keys)
  'log.start': { one: '⚓ Mutiny · {n} players, {m} mutineer', other: '⚓ Mutiny · {n} players, {m} mutineers' },
  'log.leg': '🧭 Leg {leg}',
  'log.propose': '🎩 {captain} calls a watch: {team}',
  'log.forced': '🎩 Third call: {captain}’s watch sails without a vote: {team}',
  'log.sails': { one: '✅ The watch sails (1 Nay of {of})', other: '✅ The watch sails ({n} Nays of {of})' },
  'log.rejected': { one: '❌ Turned down (1 Nay of {of})', other: '❌ Turned down ({n} Nays of {of})' },
  'log.made': '⚓ Leg {leg} made: the rope held',
  'log.lost': { one: '🔪 Leg {leg} lost: 1 cut', other: '🔪 Leg {leg} lost: {n} cuts' },
  'log.timeup': { one: '⏰ Time’s up: 1 choice made by the clock', other: '⏰ Time’s up: {n} choices made by the clock' },
  'log.left': '🚪 {name} left the ship (the bots play their seat)',
  'log.win.crew': '🏆 Home port: the crew win',
  'log.win.mut': '🏴 Mutiny: the mutineers win',
  'log.ended': '🛑 The voyage was called off',

  // lobby options
  'opt.talkSec': 'Talk clock',
  'opt.talkSec.0': 'Off',
  'opt.talkSec.n': '{n}s',
  'opt.whispers': 'Whispers',
  'opt.on': 'On',
  'opt.off': 'Off',

  // rules sheet
  'rules.1': 'A few of you are mutineers, and they know each other. Everyone else is crew. Three legs made, the crew win; three legs lost, the mutineers win.',
  'rules.2': 'Each leg, the captain picks the watch. Everyone votes Aye or Nay at once; more Ayes and it sails. If not, the hat moves on. The third call of a leg sails without a vote.',
  'rules.3': 'On the watch, each player secretly plays Hold or Cut. Crew can only hold. One cut loses the leg (at 7 or more players, leg 4 needs two).',
  'rules.4': 'Whispers: some of the crew heard two names. One of them is a mutineer, the other is crew. Mutineers may claim a whisper too.'
});
