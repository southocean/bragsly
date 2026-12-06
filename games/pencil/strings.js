/* Pass the Pencil: every player-visible string (NAM-NGU D13), English first. Drawn with I18N.t('pencil.<key>') or the game's
   scoped t (I18N.scope('pencil')). Planned in phase 1 (engine and sim) for the UI phase: whole sentences with placeholders,
   plurals as { one, other } picked by vars.n. Content (prompts, the bots' doodle names) lives in prompts.en.js / doodles.js.
   The engine's error and log lines are English, like the other games' engines; err.* and log.* mirror them so the shell can
   switch to keys later. */
I18N.add('pencil', {
  name: 'Pass the Pencil',
  desc: 'Everyone writes something to draw. The sketchbooks go round: draw what you read, guess what you see. Then each book comes home, page by page.',

  // the status line: the step and what to do
  'page': 'Page {k} of {L}',
  'do.write': 'Write something to draw',
  'do.draw': 'Draw it',
  'do.guess': 'What is this?',
  'do.wait': { one: 'Waiting for {name}', other: 'Waiting for {n} players' },
  'do.passing': 'Passing the books…',
  'tv.do.write': 'Everyone writes something to draw',
  'tv.do.draw': 'Everyone draws',
  'tv.do.guess': 'Everyone guesses',
  'you': 'You',
  'you.lc': 'you',
  'and': '{=a} and {=b}',

  // the table (phone)
  'write.hint': 'A thing, or someone doing something',
  'write.ideas': 'Or pick one:',
  'write.mine': 'Page 1 of your sketchbook',
  'draw.hint': 'Draw with your finger',
  'draw.from': 'Draw this',
  'guess.hint': 'Write what you see',
  'sent': 'Sent',

  // the button row
  'btn.send': 'Send',
  'btn.done': 'Done',
  'btn.undo': 'Undo',
  'btn.next': 'Next',
  'btn.nextBook': 'Next book',
  'btn.results': 'Results',
  'btn.star': 'Star',
  'btn.starred': 'Starred',

  // the drawing tools (names are for screen readers and long-press tips)
  'tool.eraser': 'Eraser',
  'tool.brush.0': 'Fine', 'tool.brush.1': 'Medium', 'tool.brush.2': 'Bold', 'tool.brush.3': 'Fat',
  'col.1': 'Graphite', 'col.2': 'Blue', 'col.3': 'Red', 'col.4': 'Green', 'col.5': 'Yellow', 'col.6': 'Orange', 'col.7': 'Brown',
  'ink.full': 'Page full: simplify or undo',

  // the clock: what happens at zero (D12)
  'clock.write': 'Prompts go in',
  'clock.draw': 'Pencils down',
  'clock.guess': 'Guesses go in',
  'clock.page': 'Next page',
  'clock.book': 'Next book',
  'clock.results': 'The results',
  'tv.clock.all': '{label} · {done}/{of} in',
  'tv.clock.present': '{name} · {label}',

  // dares (our twist): the drawer's card, and the stamp the room sees at the reveal
  'dare': 'Dare!',
  'dare.count': '{n}/{of}',
  'dare.oneline': 'One line: your finger never lifts',
  'dare.five': 'Five strokes, no more',
  'dare.mono': 'Graphite only',
  'dare.fat': 'Fattest brush only',
  'dare.tiny': 'Tiny: stay inside the box',
  'dare.upside': 'Draw it upside down',
  'dare.blind': 'Blind: the ink fades as you draw',
  'dare.lefty': 'Use your other hand',
  'stamp.oneline': 'One line', 'stamp.five': 'Five strokes', 'stamp.mono': 'Graphite only', 'stamp.fat': 'Fat brush',
  'stamp.tiny': 'Tiny', 'stamp.upside': 'Upside down', 'stamp.blind': 'Blind', 'stamp.lefty': 'Other hand',

  // pages nobody finished
  'auto': 'The pencil fairy did this one',
  'clock.sent': 'Pencils down: sent as it was',

  // the reveal
  'rv.book': '{name}’s sketchbook',
  'rv.bookMe': 'Your sketchbook',
  'rv.of': 'Book {i} of {n}',
  'rv.youPresent': 'Your book: tap Next to turn the page',
  'rv.presents': '{name} presents',
  'rv.wrote': '{name} wrote',
  'rv.drew': '{name} drew',
  'rv.guessed': '{name} guessed',
  'rv.from': 'From “{a}”',
  'rv.to': 'to “{b}”',
  'rv.started': 'It started as',
  'rv.ended': 'It ended as',
  'rv.full': 'Full circle!',
  'rv.fairy': 'The pencil fairy, for {name}',
  'end.ownerBook': '{name}’s book',
  'rv.more': { one: '▾ {n} more', other: '▾ {n} more' },
  'rv.less': '▴ Less',
  'rv.starHint': 'Give one ⭐ to the best page',
  'rv.stars': { one: '{n} star', other: '{n} stars' },

  // the end
  'end.win': { one: '{name} wins with {n} star', other: '{name} wins with {n} stars' },
  'end.winMe': { one: 'You win with {n} star', other: 'You win with {n} stars' },
  'end.share': '{names} share first place',
  'end.none': 'No stars tonight: the books speak for themselves',
  'end.bestDraw': 'Best drawing',
  'end.bestGuess': 'Best guess',
  'end.fullCircles': { one: 'Full circle: {=names} book', other: 'Full circle: {=names} books' },
  'end.whose': '{name}’s',
  'end.your': 'your',
  'end.album': 'The album',
  'end.early': 'The host ended the game early',
  'end.empty': 'Too few players left',
  'end.hostBtn': 'End the game',
  'end.ask': 'Tap again to end it for everyone',

  // lobby options (host)
  'opt.drawSec': 'Drawing time',
  'opt.guessSec': 'Guessing time',
  'opt.dares': 'Dares',
  'opt.dares.off': 'Off', 'opt.dares.some': 'Some', 'opt.dares.all': 'Every drawing',
  'opt.length': 'Book length',
  'opt.length.short': 'Short', 'opt.length.full': 'Full',
  'opt.sec': '{n}s',

  // the rules sheet
  'rules.1': 'Everyone writes something to draw on page 1 of their own sketchbook.',
  'rules.2': 'The books pass round. Draw what you read; guess what you see. You only ever see the page just before yours.',
  'rules.3': 'Some drawings come with a dare: one line only, five strokes, upside down… The room sees the dare at the end.',
  'rules.4': 'When the clock runs out, your page goes in as it is.',
  'rules.5': 'Then each book comes home and its owner shows it, page by page.',
  'rules.6': 'Give one ⭐ per book to the best page. Most stars wins.',
  'rules.7': 'No letters or numbers in your drawings. The room is watching.',

  // engine messages (mirrors of the engine's English text)
  'err.notNow': 'Not now',
  'err.moment': 'One moment',
  'err.sent': 'Already sent',
  'err.drawFirst': 'Draw something first',
  'err.writeFirst': 'Write something first',
  'err.guessFirst': 'Write a guess first',
  'err.notYourBook': 'It’s {name}’s book',
  'err.notRevealed': 'Not revealed yet',
  'err.ownPage': 'Not your own page',
  'err.fairy': 'The pencil fairy did that one',
  'err.min': 'Pass the Pencil needs at least 3 players',
  'err.max': 'Pass the Pencil is for 3–10 players',

  // the big screen's log
  'log.start': '✏️ Pass the Pencil · {n} players · {L} pages',
  'log.draw': '✏️ Page {k}: draw',
  'log.guess': '💭 Page {k}: guess',
  'log.timeUp': '⏰ Pencils down',
  'log.home': '📖 The books come home',
  'log.book': '📕 {name}’s book',
  'log.full': '🔁 Full circle: {name}’s book',
  'log.fullMe': '🔁 Full circle: your book',
  'log.left': '🚪 {name} left',
  'log.win': '🏆 Most stars: {names}'
});
