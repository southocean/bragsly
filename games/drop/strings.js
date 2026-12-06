/* Fox & Owl: every player-visible string (NAM-NGU D13), English first, UK spelling. The engine never writes text: its log
   lines are { k: 'drop.log.<key>', p: { … } }; rings ('fox', 'owl'), card kinds and stages are keys drawn from here.
   Placeholders: {name} is escaped, {=x} raw (markup the UI built: a face, a stamp). Plurals use { one, other }.
   The board's words are content, not strings: games/drop/words.js. */
I18N.add('drop', {
  name: 'Fox & Owl',
  desc: 'Two spy rings, twenty typed cards, one-word clues. Both handlers write at once, then race to find their drops.',

  // the rings and the cards
  'team.fox': 'Fox',
  'team.owl': 'Owl',
  'ring.fox': 'Fox ring',
  'ring.owl': 'Owl ring',
  'kind.fox': 'Fox drop',
  'kind.owl': 'Owl drop',
  'kind.blank': 'Blank',
  'kind.burn': 'Burn',
  'role.lead': 'Handler',
  'role.agent': 'Agent',
  'you': 'You',
  'you.lc': 'you',
  'and': '{=a} and {=b}',

  // status line
  'st.brief': 'Rings are set. Ready?',
  'st.write': 'Both handlers write at once',
  'st.writeMe': 'Write a clue for your ring',
  'st.writeSent': 'Your clue is sealed',
  'st.reveal': 'The clues are in',
  'st.guessMe': 'Your ring guesses',
  'st.guessLead': 'Your agents guess',
  'st.burned': 'Burned! {=ring} is blown',
  'st.allSeven': '{=ring} has all seven',
  'st.guessOther': '{=ring} guesses',
  'st.own': 'A drop! Keep going',

  // the wire: the two clues
  'wire.writing': 'writing',
  'wire.sealed': 'sealed',
  'wire.first': 'first',
  'wire.waits': 'next',
  'wire.done': 'done',
  'wire.auto': 'Written by the clock',

  // the brief
  'brief.handler': 'Handler',
  'brief.take': 'Tap to be handler',
  'brief.yours': 'You are the handler: you see the key',
  'brief.agent': 'You are an agent: listen to your handler',

  // buttons and the clock (D12: the label is what happens at zero)
  'btn.ready': 'Got it',
  'btn.switch': 'Switch ring',
  'btn.send': 'Send',
  'btn.open': 'Open',
  'btn.stop': 'Stop',
  'clock.brief': 'Game starts',
  'clock.write': 'Clue written for you',
  'clock.writeWait': 'Clues lock',
  'clock.guess': 'Turn ends',
  'tv.clock.write': 'Clues lock · {done}/2 sealed',
  'tv.clock.guess': '{=ring} · turn ends at zero',
  'in.ph': 'One word',
  'in.n': 'How many?',

  // the clue check (the handler sees why before sending)
  'err.empty': 'Type one word',
  'err.one': 'One word only',
  'err.letters': 'Letters only',
  'err.long': 'Too long',
  'err.board': 'That word is on the table',
  'err.close': 'Too close to {word}',
  'err.n': 'Pick a number',

  // the wait slot
  'wait.ready': { one: 'Waiting for 1 more', other: 'Waiting for {n} more' },
  'wait.names': 'Waiting for {who}',
  'wait.write': 'Your handler is writing',
  'wait.sealed': 'Waiting for the other handler',
  'wait.reveal': '{=ring} guesses first',
  'wait.leadGuess': 'Stay poker-faced',
  'wait.other': 'Your ring is next',
  'wait.thenWrite': 'Then both handlers write',
  'wait.all': 'All in',
  'wait.left': { one: '1 more card allowed', other: '{n} more cards allowed' },
  'wait.miss': 'Turn over',
  'wait.end': 'That decides it',
  'pick.hint': 'Tap a card to pin it',

  // opened cards (stamps and labels; no text inside the art)
  'open.own': 'Drop!',
  'open.blank': 'Blank',
  'open.gift': 'Wrong ring!',
  'open.burn': 'Burned!',

  // the end
  'end.fox': 'The Fox ring wins',
  'end.owl': 'The Owl ring wins',
  'end.why.drops': 'All seven drops found',
  'end.why.gift': 'The other ring opened their last drop',
  'end.why.burn': { one: '{=who} opened the burn', other: '{=who} opened the burn' },
  'end.why.gone': 'The other ring left',
  'end.host': 'The game was called off',
  'end.empty': 'Everyone else left',
  'end.won': 'You won',
  'end.lost': 'You lost',
  'end.board': 'The key',
  'end.story': 'Every clue',
  'end.noClue': 'No clue was sent',
  'end.more': { one: '1 earlier clue', other: '{n} earlier clues' },
  'end.fewer': 'Fewer clues',
  'hl.best': { one: 'Best clue: {=clue} by {name} (1 drop)', other: 'Best clue: {=clue} by {name} ({n} drops)' },
  'hl.sharp': { one: 'Sharpest agent: {name} (1 drop)', other: 'Sharpest agent: {name} ({n} drops)' },
  'hl.gift': { one: 'Most generous: {name} (1 drop for the other ring)', other: 'Most generous: {name} ({n} drops for the other ring)' },
  'hl.burn': 'The burn: {name} opened {word}',

  // the play-by-play (engine log keys)
  'log.start': { one: '🗂️ Fox & Owl · {n} player', other: '🗂️ Fox & Owl · {n} players' },
  'log.round': '📨 Round {n}: both handlers write',
  'log.clue': '📨 {name}: {word} · {n}',
  'log.open.own': '✅ {name} opens {word}: a drop',
  'log.open.blank': '⬛ {name} opens {word}: blank',
  'log.open.gift': '❌ {name} opens {word}: the other ring’s drop',
  'log.open.burn': '🔥 {name} opens {word}: the burn',
  'log.timeup': { one: '⏰ Time’s up: 1 choice made by the clock', other: '⏰ Time’s up: {n} choices made by the clock' },
  'log.left': '🚪 {name} left (the bots cover for them)',
  'log.win.fox': '🏆 The Fox ring wins',
  'log.win.owl': '🏆 The Owl ring wins',
  'log.ended': '🛑 The game was called off',

  // lobby options
  'opt.clueSec': 'Clue clock',
  'opt.clueSec.0': 'Off',
  'opt.clueSec.n': '{n}s',
  'opt.lite': 'Turns: {n}s to guess',

  // rules and the host
  'tv.board': 'The table',
  'tv.clues': 'Clues',
  'tv.noClues': 'No clues yet',
  'end.hostBtn': 'End the game',
  'end.ask': 'Tap again to end it for everyone',
  'rules.1': 'Two rings, Fox and Owl. Each has a handler who sees which of the 20 cards are its 7 drops, the 5 blanks and the 1 burn.',
  'rules.2': 'Both handlers write a clue at the same time: one word and a number. It can’t be a word on the table.',
  'rules.3': 'One ring at a time, the agents talk, pin a card, then open it. A drop of yours: go on, up to the number plus one. A blank or the other ring’s drop ends the turn. The burn loses the game.',
  'rules.4': 'Then both handlers write again, and the other ring guesses first. Open all seven of your drops to win.'
});
