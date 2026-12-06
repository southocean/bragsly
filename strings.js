/* Bragsly: the shell's string table (NAM-NGU D13), English. Every player-visible string of the platform: landing, rooms,
   waiting room, room menu, end screens, reactions, the TV's head and controls. Drawn with I18N.t('key', vars) (i18n.js):
   {name} is escaped, {=name} goes in raw, { one, other } are plural forms picked by vars.n.
   Each game's own strings are in games/<id>/strings.js. */
I18N.add('', {
  // general
  close: 'Close', cancel: 'Cancel', done: 'Done', gotIt: 'Got it', hide: 'Hide', sending: 'Sending…', tutorial: 'Tutorial',
  players: '{range} players',
  watching: 'Watching. You’re in next round.',
  'ord.one': '{n}st', 'ord.two': '{n}nd', 'ord.few': '{n}rd', 'ord.other': '{n}th',

  // connection
  'net.connecting': 'Connecting…', 'net.reconnecting': 'Reconnecting…', 'net.lost': 'Lost connection. Reconnecting…',
  'net.notConnected': 'Not connected. Reconnecting…', 'net.live': 'live', 'net.changeCode': 'Change code',

  // landing
  'land.create': 'Create room', 'land.h1': 'Game night, <span>one link.</span>',
  'land.lead': 'Pick a game, make a room, everyone joins with their phone. Got a TV or laptop? Make it the big screen.',
  'land.codePh': 'CODE', 'land.codeLabel': 'Room code', 'land.join': 'Join room', 'land.games': 'The games',
  'land.foot': '{brand} · party games for phones and a big screen',
  'land.modes': 'phones', 'land.modesTv': 'or big screen + phones',
  'land.play': 'Play', 'land.rules': 'Rules', 'land.howTo': '{game}: how to play', 'land.playGame': 'Play {game}',
  'land.backTo': 'Back to room {code}', 'land.bigScreen': 'big screen',
  'ago.now': 'just now', 'ago.min': '{n} min ago', 'ago.h': '{n} h ago',
  'create.title': 'Create a room', 'create.which': 'Which game?', 'create.decide': 'Decide in the room', 'create.device': 'What is this device?',
  'create.player': 'I’m a player', 'create.playerSub': 'This phone plays. Others join with the code.',
  'create.screen': 'I’m the big screen', 'create.screenSub': 'This TV or laptop shows the table; everyone plays on their phone.',
  'tvpage.title': 'This is the TV page',
  'tvpage.p': 'It looks like you’re on a phone. The TV page makes its <b>own new room</b>, which is why it would be empty.',
  'tvpage.join': 'Joining as a player?', 'tvpage.type': 'Type the 4-letter code shown on the TV:', 'tvpage.really': 'No, I really want to host on this device',

  // the room's header and the logo
  'brand.home': '{brand}: all games', 'brand.again': 'Tap the logo again to leave the game',
  'head.room': 'Room: share code, controls', 'head.sound': 'Sound', 'head.roomCode': 'room {code}', 'head.spectator': 'Spectator',
  'sound.on': 'Sound on', 'sound.off': 'Sound off', 'sound.enabled': 'Sound enabled',

  // waiting room
  'lobby.who': 'Who are you?', 'lobby.namePh': 'Your name', 'lobby.join': 'Join', 'lobby.newName': 'New name: tap Join to start a profile.',
  'lobby.youAre': 'You are {=name}', 'lobby.game': 'Game', 'lobby.change': 'Change', 'lobby.changeDone': 'Close', 'lobby.inRoom': 'In this room',
  'lobby.you': 'you', 'lobby.bot': 'bot', 'lobby.here': 'here', 'lobby.offline': 'offline', 'lobby.takeover': 'offline · tap to take over', 'lobby.host': 'host',
  'lobby.nobody': 'Nobody yet. Check the code: <b>{code}</b>', 'lobby.addBot': 'Add a bot', 'lobby.notMe': 'Not me · pick again',
  'lobby.start': 'Start game', 'lobby.waitHost': 'Waiting for {=crown} <b>{name}</b> to start',
  'lobby.settings': 'Table settings', 'lobby.howTo': 'How to play',
  'fit.needs': 'needs {n}+', 'fit.max': 'max {n}',
  'seats.title': 'Seating order', 'seats.hint': 'Match how you sit. Who starts is random.', 'seats.up': 'Move up', 'seats.down': 'Move down', 'seats.random': 'Random seats',
  'notify.on': 'Joins: on', 'notify.ask': 'Notify me when someone joins', 'notify.ok': 'You will hear when someone joins your room.',
  'notify.joined': '{names} joined room {room}', 'notify.count': '{n} in the room now',

  // sharing and the room menu
  'share.copy': 'Copy link', 'share.share': 'Share…', 'share.copied': 'Link copied', 'share.copiedUrl': 'Link copied: {url}', 'share.text': 'Join my {brand} room {code}',
  'menu.title': 'Room', 'menu.host': 'Host controls', 'menu.remove': 'Remove', 'menu.endAll': 'End game for everyone', 'menu.leave': 'Leave room', 'menu.lang': 'Language',
  'confirm.kick': 'Remove {name} from this game?', 'confirm.abort': 'End this game for everyone and go back to the room?',
  'confirm.abortTv': 'End this game and go back to the room?', 'confirm.newCode': 'Make a brand new room code? Everyone will need to re-join.',
  'confirm.takeover': '{name} looks offline. Take over this seat?',
  'cheat.title': 'Cheats', 'cheat.demo': 'demo room only', 'cheat.seats': 'Seats', 'cheat.bots': 'Bots', 'cheat.fast': 'fast', 'cheat.normal': 'normal', 'cheat.slow': 'slow',
  'cheat.pause': 'pause', 'cheat.resume': 'resume', 'cheat.playAs': 'Play as', 'cheat.reset': 'Reset the room',

  // away, bots, turns
  'away.title': 'You’re away', 'away.sub': 'A bot is playing for you.', 'away.back': 'I’m back',
  'bot.takesOver': 'a bot takes over in', 'seat.bot': 'bot is playing', 'seat.next': 'next', 'seat.remove': 'Remove player',
  'wait.playing': '{=av}<b>{name}</b> is playing',

  // end of a game
  'end.wins': '{name} wins!', 'end.back': 'Back to room', 'end.again': 'Play again', 'end.starting': 'New game starting', 'end.newGame': 'New game',
  // clocks (D12): the label says what happens at zero
  'clock.turn': '{who} · {zero}', 'clock.all': '{zero} · {done}/{of} in', 'clock.round': 'Next round starts', 'clock.newGame': 'New game starts', 'clock.toRoom': 'Everyone back to the room',
  'hl.tape': 'Highlight of the game', 'hl.seeBig': 'See it big',
  'fx.left': '{name} left the game', 'fx.wins': '{name} WINS!',

  // the big screen
  'tv.joinAt': 'Join: <b>{url}</b> · code <b class="code">{code}</b>', 'tv.clickSound': 'Click to enable sound', 'tv.soundTitle': 'Sound on/off',
  'tv.fullscreen': 'Fullscreen', 'tv.endGame': 'End game', 'tv.newCode': 'New code', 'tv.clickClose': 'Click anywhere to close',
  'tv.scan': 'Scan to join', 'tv.free': 'Free this seat', 'tv.onPhone': 'on your phone',

  // errors from the room, the server and the shared engine (D13: they travel as { k, p })
  'err.typeName': 'Type a name', 'err.full': 'The table is full ({n} players)', 'err.taken': '{name} is already taken',
  'err.running': 'A game is running. You can watch until the next round', 'err.playingAs': 'You are already playing as {name}',
  'err.inProgress': 'Game in progress', 'err.seatsBetween': 'Change seats between games', 'err.changeBetween': 'Change this between games',
  'err.unknownPack': 'Unknown pack', 'err.alreadyRunning': 'Game already running', 'err.stillRunning': 'Game still running',
  'err.notRunning': 'The game is not running', 'err.notInGame': 'You are not in this game', 'err.unknownAction': 'Unknown action',
  'err.cannotRemove': 'Cannot remove', 'err.notYourTurn': 'It’s not your turn',
  'err.pickName': 'Pick your name first', 'err.stillOn': 'The game is still on', 'err.hostKick': 'Only the host can remove players',
  'err.hostEnd': 'Only the host can end the game', 'err.hostBots': 'Only the host can add bots', 'err.betweenGames': 'Between games',
  'err.noBots': 'No more bots', 'err.hostStart': 'Only {name} (the host) can start the game', 'err.botPlaying': 'A bot is playing for you — tap “I’m back” first',
  'err.unknownGame': 'Unknown game', 'err.finishFirst': 'Finish this game first', 'err.tooMany': 'Too many at the table for this game ({n} at most)',
  'err.noSettings': 'This game has no settings',

  // reactions (D14): the tray's phrase chips, drawn as text so they translate
  'rx.title': 'React',
  'rx.gg': 'GG', 'rx.nice': 'Nice!', 'rx.oops': 'Oops', 'rx.wp': 'Well played', 'rx.hurry': 'Hurry up!', 'rx.rematch': 'Rematch?', 'rx.noway': 'No way!'
});
