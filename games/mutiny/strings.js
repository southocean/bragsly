/* Mutiny: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its log lines are
   { k: 'mutiny.log.<key>', p: { … } }; roles ('crew', 'mut'), cards ('hold', 'cut') and stages are keys drawn from here.
   Shared strings (you, and, my.peek, wait.names, wait.n, wait.voted, wait.all, seat.left, end.won, end.lost) are the kit's: games/kits/hidden/strings.js;
   define a key here to override it. Placeholders: {name} is escaped, {=x} raw (markup the UI built: a face, a row of faces). Plurals use { one, other }. */
I18N.add('mutiny', {
  name: 'Mutiny',
  desc: 'A night crossing with a few mutineers aboard. Pick the watch, vote Aye or Nay, and find out who cut the rope.',

  // roles and the deal card
  'role.crew': 'Crew',
  'role.mut': 'Mutineer',
  'deal.crew': 'You are crew. Bring the ship home.',
  'deal.mut': 'You are a mutineer. Cut the rope three times.',
  'deal.mates': { one: 'Your fellow mutineer: {=faces}', other: 'Your fellow mutineers: {=faces}' },
  'deal.count': { one: '{n} mutineer aboard', other: '{n} mutineers aboard' },
  'whisper.title': 'A whisper',
  'whisper.line': '{=a} or {=b} is a mutineer. Not both.',
  'whisper.none': 'No whisper reached you.',
  'whisper.count': { one: '{n} whisper aboard', other: '{n} whispers aboard' },
  'cover.title': 'Your cover',
  'cover.line': 'Fake whisper, if you need one: {=a} or {=b}',

  // the cards
  'card.hold': 'Hold',
  'card.cut': 'Cut',

  // status line
  'st.deal': 'Look at your card',
  'st.pick': '{name} picks the watch',
  'st.pickMe': 'Pick {n} for the watch',
  'st.pickForced': 'Third call: this watch sails, no vote',
  'st.vote': 'Aye or Nay?',
  'st.votes': 'The votes turn over',
  'st.votesOk': 'The watch sails',
  'st.votesNo': 'Turned down',
  'st.sail': 'The watch is on deck',
  'st.sailMe': 'Hold the rope, or cut it',
  'st.flipMade': 'Leg {leg} made',
  'st.flipLost': 'Leg {leg} lost',
  'leg.two': 'Needs 2 cuts',
  'tries': 'Call {n} of 3',

  // buttons and the clock (D12: the label is what happens at zero)
  'btn.seen': 'Got it',
  'btn.propose': 'Send the watch',
  'btn.aye': 'Aye',
  'cross.all': 'All Aye',
  'btn.nay': 'Nay',
  'btn.hold': 'Hold',
  'btn.cut': 'Cut',
  'clock.deal': 'Voyage starts',
  'clock.pick': 'Watch picked for you',
  'clock.vote': 'Votes lock',
  'clock.sail': 'Cards lock',
  'tv.clock.pick': '{name} · watch picked at zero',
  'tv.clock.vote': 'Votes lock · {done}/{of} in',

  // the reveals
  'flip.made': 'The rope held',
  'flip.lost': { one: 'Someone cut the rope', other: '{n} cuts in the rope' },
  'flip.short': '1 cut · needs 2',
  'auto.pick': 'Picked for you',

  // the end
  'end.crew': 'Home port! The crew brought her in',
  'end.mut': 'The ship is taken. Mutiny!',
  'end.host': 'The voyage was called off',
  'end.empty': 'Everyone else left the ship',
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

  // the UI (phase 2)
  'wait.talk': 'Talk it over: who goes?',
  'wait.played': 'Card played',
  'wait.sail': 'The cards go in face down',
  'wait.next': 'Leg {leg} next',
  'wait.end': 'The voyage is decided',
  'wait.deck': 'The watch goes on deck',
  'wait.hat': 'The hat moves to {name}',
  'wait.third': 'Next: the third call sails',
  'wait.need': { one: 'One cut loses the leg', other: 'Two cuts lose the leg' },
  'st.flipping': 'Leg {leg}: the cards turn',
  'st.marking': '{name} picks {n} for the watch',
  'plate.third': 'Third call',
  'plate.tally': '{ayes} Aye · {nays} Nay',
  'hist.sailed': 'sailed',
  'hist.down': 'turned down',
  'hist.noVote': 'no vote',
  'tv.log': 'The log',
  'tv.logEmpty': 'No watch called yet',
  'end.roles': 'Who was who',
  'end.crossing': 'The crossing',
  'end.heard': 'heard {a} or {b}',
  'end.stamp.mut': 'Mutineer',
  'end.dec.mut': { one: 'Decided on leg {leg}: 1 Aye put {=names} on the watch', other: 'Decided on leg {leg}: {n} Ayes put {=names} on the watch' },
  'end.dec.mutThird': 'Decided on leg {leg}: the third call put {=names} on the watch',
  'end.dec.crew': { one: 'Decided on leg {leg}: 1 Aye, and the rope held', other: 'Decided on leg {leg}: {n} Ayes, and the rope held' },
  'end.dec.crewThird': 'Decided on leg {leg}: the third call, and the rope held',
  'end.hostBtn': 'End the voyage',
  'end.ask': 'Tap again to end it for everyone',

  // rules sheet
  'rules.1': 'A few of you are mutineers, and they know each other. Everyone else is crew. Three legs made, the crew win; three legs lost, the mutineers win.',
  'rules.2': 'Each leg, the captain picks the watch. Everyone votes Aye or Nay at once: more Ayes than Nays and it sails; a tie is a Nay, and the hat moves on. The third call of a leg sails without a vote.',
  'rules.3': 'On the watch, each player secretly plays Hold or Cut. Crew can only hold. One cut loses the leg (at 7 or more players, leg 4 needs two).',
  'rules.4': 'Whispers: some of the crew heard two names: one is a mutineer, not both. Mutineers may claim a whisper too.'
});
