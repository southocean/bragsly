/* Odd One Out: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its errors and log
   lines are { k: 'oddone.err.<key>' | 'oddone.log.<key>', p: { … } }, drawn with I18N.msg. The word pairs and pack names
   (words.js) are game content, kept per language apart from this table.
   Placeholders: {name} is escaped, {=x} raw (markup the UI built: an avatar, a list of names in <b>, the topic with its
   icon). Plurals use { one, other } (vars.n). */
I18N.add('oddone', {
  name: 'Odd One Out',
  desc: 'Everyone gets the same secret word, except the odd one out. Describe yours, then vote out the guest behind the wrong mask.',

  // roles
  'role.civ': 'Guest', 'role.oddone': 'Odd One Out', 'role.blank': 'Blank Mask',
  // "Erik is an Odd One Out" / "You are a Guest" (the reveal)
  'is.civ': '{name} is <b>a Guest</b>', 'is.oddone': '{name} is <b>an Odd One Out</b>', 'is.blank': '{name} is <b>the Blank Mask</b>',
  'isMe.civ': 'You are <b>a Guest</b>', 'isMe.oddone': 'You are <b>an Odd One Out</b>', 'isMe.blank': 'You are <b>the Blank Mask</b>',
  // the line on top of the phone once you are out
  'dead.civ': 'You are out (a Guest) · watching the rest', 'dead.oddone': 'You are out (an Odd One Out) · watching the rest',
  'dead.blank': 'You are out (the Blank Mask) · watching the rest',
  you: 'You',
  and: '{=a} and {=b}', // a list of names: "Erik and Sofia" (folded: "A and B and C")
  watching: '👀 You are watching this game',

  // the strip on top of the phone
  'strip.word': 'Your word', round: 'Round <b>{n}</b>', rules: 'Rules',
  'step.desc': 'Describe', 'step.vote': 'Vote', 'step.out': 'Unmask',

  // your word: the sealed invitation
  'sec.hold': '🔒 Hold to read', 'sec.holdTopic': '🔒 Hold to read · {=topic}',
  'sec.word': 'Your word: <b class="sp-w">{word}</b>',
  'sec.blankSlim': '<b class="sp-w blank">Blank Mask</b> · no word, bluff along',
  'sec.holdBig': 'Hold to read your word', 'sec.noWord': 'You have no word. Listen, then bluff along!',
  hint: { one: 'Keep it secret! One guest has a slightly different word: the <b>Odd One Out</b>. It could be you.',
    '=2': 'Keep it secret! Two guests have a slightly different word: the <b>Odd Ones Out</b>. It could be you.',
    other: 'Keep it secret! {n} guests have a slightly different word: the <b>Odd Ones Out</b>. It could be you.' },
  hintBlank: { one: 'Keep it secret! One guest has a slightly different word: the <b>Odd One Out</b>, and one has no word at all: the <b>Blank Mask</b>. It could be you.',
    '=2': 'Keep it secret! Two guests have a slightly different word: the <b>Odd Ones Out</b>, and one has no word at all: the <b>Blank Mask</b>. It could be you.',
    other: 'Keep it secret! {n} guests have a slightly different word: the <b>Odd Ones Out</b>, and one has no word at all: the <b>Blank Mask</b>. It could be you.' },
  ready: 'Ready <b>{n}/{of}</b>',

  // the table (speaking order)
  yourTurn: '🎙️ <b>Your turn!</b> One short sentence',
  'st.speaking': 'Speaking', 'st.done': 'Done', 'st.num': '#{n}',
  voted: 'Voted', // the stamp on a seat

  // the vote
  'vote.q': 'Who is the Odd One Out? Tap a face', 'vote.tie': 'Tie! Revote between {=names}',

  // the reveal
  'out.tie': 'Another tie', 'out.noVotes': 'No votes', 'out.nobody': 'Nobody is unmasked. Next round!',
  'out.wrong': 'Wrong mask!', 'out.unmasked': 'Unmasked!',
  'g.mine': 'One guess left: the Guests’ word?', 'g.tv': '{name} gets one guess at the Guests’ word…', 'g.left': 'One guess left…',
  'g.none': 'Time’s up, no guess',
  'g.right': '{=who} guessed <q>{text}</q>: <b>Right!</b>', 'g.wrong': '{=who} guessed <q>{text}</q>: <b class="no">Wrong!</b>',

  // the bottom slot: buttons and waits
  'w.allRead': '✓ Everyone has read their word',
  'w.reading': { one: 'Waiting for 1 guest to read their word', other: 'Waiting for {n} guests to read their word' },
  seen: '👀 Seen it',
  'w.allSpoke': '✓ Everyone has spoken · the vote opens',
  'btn.done': '✓ Done',
  'w.describing': '{=av}<b>{name}</b> is describing',
  'w.votesIn': '🗳️ The votes are in…',
  'w.count': '<small>{n}/{of}</small>',
  'w.allVoting': 'Everyone is voting {=cnt}', 'w.tapVote': 'Tap a face to vote {=cnt}',
  'w.voted': '✓ Voted · tap another face to change', 'w.votedNobody': '✓ You voted for nobody',
  'g.ph': 'The Guests’ word is…', 'g.go': 'Guess',
  'w.guessing': '{=av}<b>{name}</b> is guessing the word',
  'w.waitFor': 'Waiting for {=names}', 'w.waitN': 'Waiting for {n} guests',
  nextRound: '▶ Next round',
  // clocks (D12): what happens at zero ('Next round starts' is the shell's clock.round)
  'clock.see': 'Describing starts', 'clock.next': 'Next speaker', 'clock.votes': 'Votes counted', 'clock.guess': 'Guess lost',
  timeout: '⏰ {name} ran out of time',
  typeGuess: 'Type your guess',

  // the waiting room's options
  topic: 'Topic', mixed: 'Mixed (secret)',
  'opt.caught': 'If caught', 'opt.lastGuess': 'Last guess', 'opt.outNow': 'Out at once',
  'opt.spies': 'Odd Ones Out', 'opt.auto': 'Auto',
  'opt.blank': 'Blank Mask', 'opt.no': 'No', 'opt.yes6': 'Yes (6+)',
  'opt.descSec': 'Describe time', 'opt.voteSec': 'Vote time', 'opt.off': 'Off', 'opt.sec': '{n}s',

  // the rules sheet
  'end.ask': 'Tap again to end the game', 'end.host': 'End the game (host)',
  'rules.p1': '<b>Odd One Out</b>. 4–12 players. Welcome to the masked ball: every guest gets a secret word on their phone. Most are <b>Guests</b> and share the same word (say, <q>Croissant</q>). The <b>Odd One Out</b> (one player, or two with 7+) gets a close but different word (<q>Pain au chocolat</q>). Nobody is told which they are!',
  'rules.p2': '<b>Blank Mask</b> (optional, 6+ players): gets no word at all. Listen, then bluff.',
  'rules.p3': '<b>Describe:</b> in turn, everyone says one short sentence about their word, out loud. Too clear and the Odd One Out catches on; too vague and you look suspicious.',
  'rules.p4': '<b>Topic:</b> the host picks a topic (Animals, Food…). Everyone knows it, so the Odd One Out only has to bluff inside it. <q>Mixed</q> keeps the topic secret too.',
  'rules.p5': '<b>Vote:</b> once everyone has spoken, vote for the guest you suspect. Whoever gets the most votes is unmasked: their <b>role</b> is shown, never their word (the same pair stays all game). A tie: revote between the tied; another tie: nobody is unmasked.',
  'rules.p6': '<b>Last chance:</b> an unmasked Odd One Out may guess the Guests’ word: right, and their side wins at once. An unmasked Blank Mask may guess too: right, and they win alone.',
  'rules.p7': '<b>Winning:</b> the Guests win once every Odd One Out and the Blank Mask are unmasked. The Odd One Out (with the Blank Mask) wins when only one Guest is left.',

  // the big screen
  'tv.reading': 'Reading',
  'tv.allRead': 'Everyone has read their word', 'tv.read': 'Everyone reads their secret word',
  'tv.hiding': { one: '1 Odd One Out hiding among the guests…', other: '{n} Odd Ones Out hiding among the guests…' },
  'tv.hidingBlank': { one: '1 Odd One Out and 1 Blank Mask hiding among the guests…', other: '{n} Odd Ones Out and 1 Blank Mask hiding among the guests…' },
  'tv.allSpoke': 'Everyone has spoken', 'tv.voteOpens': 'The vote opens…',
  'tv.describing': '{name} is describing', 'tv.oneSentence': 'One short sentence about their word',
  'tv.votesIn': 'The votes are in!', 'tv.tie': 'Tie! Revote', 'tv.vote': 'Vote!',
  'tv.only': 'Only between {=names}', 'tv.q': 'Who is the Odd One Out?', 'tv.voted': '{n} / {of} voted',

  // the end
  'end.civ': 'The Guests win!', 'end.oddone': { one: 'The Odd One Out wins!', other: 'The Odd Ones Out win!' },
  'end.blank': 'The Blank Mask wins!', 'end.over': 'Game over',
  'sub.host': 'The host ended the game early',
  'sub.guess': '{=who} guessed <q>{text}</q>!',
  'sub.lastMask': '{=who}, the last mask, fell in round {round}',
  'sub.allCaught': { one: 'The Odd One Out was unmasked', other: 'Every Odd One Out was unmasked' },
  'sub.fooled': 'Fooled everyone: only one Guest was left',
  'sub.blank': '{=who} bluffed to the end: only one Guest was left',
  'sub.blankAnon': 'The Blank Mask bluffed to the end: only one Guest was left',
  'mine.won': '🎉 You win!', 'mine.lost': 'You lost this time',
  'pair.civ': 'Guests', 'pair.oddone': 'Odd One Out',
  story: 'The story', whoWho: 'Who was who', noWord: 'no word',
  // the story of the game, one line a round
  'tl.ties': 'Two ties: nobody unmasked', 'tl.noVotes': 'No votes: nobody unmasked', 'tl.noGuess': 'no guess',
  'tl.votes': { one: '{n} vote', other: '{n} votes' }, 'tl.votesOf': '{n}/{of} votes',
  'tl.run': '{n} Guests unmasked: {=names}',

  // the engine's errors
  'err.running': 'Game already running', 'err.min': 'Odd One Out needs at least {n} players', 'err.max': 'Odd One Out is for {min} to {max} players',
  'err.still': 'Game still running', 'err.noGame': 'No game running', 'err.notIn': 'You are not in this game',
  'err.hostOnly': 'Only the host ({name}) can end the game', 'err.out': 'You have been unmasked',
  'err.notDesc': 'Not time to describe yet', 'err.notTurn': 'Not your turn yet', 'err.notVote': 'Not time to vote yet',
  'err.self': 'You cannot vote for yourself', 'err.revote': 'Revote only between {names}', 'err.them': 'You cannot vote for them',
  'err.move': 'Not a move', 'err.notGuess': 'Not your guess', 'err.typeGuess': 'Type your guess', 'err.remove': 'Cannot remove',

  // the engine's log
  'log.start': { one: '🎭 Odd One Out · {guests} guests · 1 odd one out', other: '🎭 Odd One Out · {guests} guests · {n} odd ones out' },
  'log.startBlank': { one: '🎭 Odd One Out · {guests} guests · 1 odd one out · 1 Blank Mask', other: '🎭 Odd One Out · {guests} guests · {n} odd ones out · 1 Blank Mask' },
  'log.tie': '⚖️ Tie: {names} (revote)',
  'log.none': '🤷 Nobody unmasked',
  'log.out.civ': '🎭 {name} unmasked: Guest', 'log.out.oddone': '🎭 {name} unmasked: Odd One Out', 'log.out.blank': '🎭 {name} unmasked: Blank Mask',
  'log.guessOk': '🔍 {name} guesses "{text}": right!', 'log.guessNo': '🔍 {name} guesses "{text}": wrong',
  'log.win.civ': '🥂 The Guests win', 'log.win.oddone': '🎭 The Odd One Out wins', 'log.win.blank': '⚪ The Blank Mask wins', 'log.win.none': '🏁 Game ended',
  'log.left': '🚪 {name} left the ball'
});
