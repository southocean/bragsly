/* Palette: every player-visible string (NAM-NGU D13), English first. The engine's errors and log lines come as
   { k: 'palette.err.…' / 'palette.log.…', p } and are drawn with I18N.msg. The table words the bots give (engine WORDS)
   and the banned-word lists are game content, kept per language in the engine. */
I18N.add('palette', {
  name: 'Palette',
  desc: 'One player, the Painter, sees a secret colour and gives a one-word hint. Everyone places a pawn on the colour board; the closest guesses score.',

  // the phone
  rules: 'Rules', painter: 'The Painter', you: 'You',
  'card.tip': 'Pick a colour · only you see these', 'card.type': 'Type a one-word hint',
  thinking: '<b>{name}</b> is picking a colour and thinking of a hint…',
  'cue.auto': 'Time ran out: an auto hint', 'cue.youPaint': 'You are the Painter: give a hint',
  'in.ph1': 'One word, no colour names', 'in.ph2': 'Up to two words', send: 'Send',
  // D12: what happens when the clock hits zero
  'zero.hint': 'Auto hint', 'zero.show': 'Pawns show', 'zero.none': 'No pawn this time', 'zero.placed': 'Pawn placed',
  'beat.up': 'Time’s up!', 'beat.in': 'All in!', 'beat.none': 'No pawn this round', 'beat.frame': 'Here comes the frame…', 'beat.show': 'Showing the pawns…',
  'wait.second': '<b>{name}</b> is adding a second hint', 'wait.first': 'You guess as soon as the Painter’s hint is in',
  'wait.placing': 'Everyone is placing',
  'tap.first': '👆 Tap the board to pick a square', 'tap.second': '👆 Tap the board to pick your second square',
  place: 'Place on {coord}',
  'wait.one': 'Placed · waiting for <b>{name}</b>', 'wait.many': { one: 'Placed · waiting for {n} player', other: 'Placed · waiting for {n} players' },
  'rev.drops': 'The frame drops…', 'rev.next': 'Next round coming up', 'rev.last': 'That’s the game',
  bullseye: 'Bullseye!',

  // the rules sheet
  'rules.title': '🎨 Palette',
  'rules.three': '<b>3</b> on the colour', 'rules.two': '<b>2</b> inside the frame', 'rules.one': '<b>1</b> touching it',
  'rules.p1': '<b>Palette</b> · 3–10 players. 480 colours: hues run across, light to dark runs down.',
  'rules.p2': '<b>The Painter</b> (everyone takes turns) secretly picks one of 4 colours and gives a hint of <b>one thing</b>: one word, or a compound like ice cream or traffic light.',
  'rules.p3': 'No colour names in any language (not even rose, gold or cream), no letters, numbers or places on the board, no emoji, no hint used before.',
  'rules.p4': 'Everyone places a pawn. Then the Painter’s second hint, <b>up to two words</b>: a new hint, so no “lighter”, “darkest”, “up” or “close”, and no pointing at anyone’s pawn, and a second pawn.',
  'rules.p5': 'The Painter scores <b>1</b> per pawn inside the frame (2 with 3 players), 9 at most.',
  'rules.p6': 'Everyone is the Painter twice (3–6 players) or once (7–10). Most points wins.',

  // the big screen
  'tv.picking': '{name} is picking a colour…', 'tv.adding': '{name} is adding a hint…', 'tv.place': 'Place your pawn on your phone!',
  'tv.colour': 'The colour', 'tv.bull': '🎯 Bullseye: {names}', 'tv.painter': 'The Painter, {name}, scores +{n}',

  // the end ('end.wins' is the shell's)
  'end.you': 'You win!', 'end.many': '{=names} and {=last} win!', 'end.over': 'Game over',
  'end.host': 'The host ended the game early', 'end.rounds': { one: '{n} round', other: '{n} rounds' },
  'hl.eye': 'Eagle eye', 'hl.eyeN': { one: '{n} bullseye', other: '{n} bullseyes' },
  'hl.best': 'Best hint', 'hl.bestN': '“{cue}” · +{n}',
  'hl.far': 'Lost at sea', 'hl.farN': '{n} squares off · “{cue}”',
  'hist.title': 'The rounds', 'hist.sum': 'Rounds 1–{n}: {list}', 'hist.less': '▴ Show less', 'hist.more': { one: '▾ {n} more round', other: '▾ {n} more rounds' },

  // table settings
  'opt.turns': 'Painter turns', 'opt.auto': 'Auto', 'opt.once': 'Once', 'opt.twice': 'Twice',
  'opt.cue': 'Hint time', 'opt.guess': 'Guess time', 'opt.off': 'Off', 'opt.sec': '{n}s',

  // the engine's errors
  'err.running': 'Game already running', 'err.still': 'Game still running',
  'err.few': 'Palette needs at least 3 players', 'err.many': 'Palette is for 3–10 players',
  'err.noGame': 'No game running', 'err.notIn': 'You are not in this game', 'err.hostOnly': 'Only the host ({host}) can end the game',
  'err.moment': 'One moment', 'err.notCue': 'Not time for a hint', 'err.painterOnly': 'Only the Painter ({name}) gives hints',
  'err.pickCard': 'Pick a colour card', 'err.notPlace': 'Not time to place', 'err.painterNo': 'The Painter does not place',
  'err.notGuessing': 'You are not guessing this round', 'err.placed': 'Pawn already placed', 'err.square': 'Pick a square',
  'err.another': 'Put your second pawn on another square', 'err.move': 'Not a move', 'err.kick': 'Cannot remove',
  // the hint rules (checkCue; {w} is what was typed)
  'err.empty': 'Type a hint', 'err.emoji': 'No emoji: words only', 'err.long': 'That hint is too long',
  'err.one': 'Hint 1 is one thing: “sea”, not “dark sea”', 'err.two': 'Hint 2 is up to two words',
  'err.num': 'No letters or numbers (“{w}”)', 'err.place': 'No places or directions (“{w}”)', 'err.compare': 'No comparisons (“{w}”)',
  'err.feedback': 'A new hint, not feedback (“{w}”)', 'err.point': 'No pointing at pawns (“{w}”)',
  'err.colour': 'No colour names (“{w}”)', 'err.built': 'Built on a colour name (“{w}…”)',
  'err.thing': 'Add a thing: {w} what?', 'err.used': 'That hint was already used',

  // the play-by-play
  'log.start': '🎨 Palette · {n} players · {rounds} rounds',
  'log.cue': '💬 {name}: “{cue}”',
  'log.reveal': '🎯 {coord} · {name} +{n}',
  'log.win': { one: '🏆 {names} wins', other: '🏆 {names} win' },
  'log.left': '🚪 {name} left the game'
});
