/* Crowd Pleaser: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its log lines are
   { k: 'crowd.log.<key>', p: { … } }; spaces are keys (space.<name>), cards are keys (card.<id>), dice are die.<id>.
   Placeholders: {name} is escaped, {=x} raw (markup the UI built). Plurals use { one, other }.
   Casts swap this whole table, never the engine. */
I18N.add('crowd', {
  name: 'Crowd Pleaser',
  desc: 'Busk the old-town square. Stroll or Dash, claim the best pitches, and drown out a rival by landing right on them.',

  // the two dice
  'die.stroll': 'Stroll', 'die.dash': 'Dash',

  // lobby options
  'opt.turnSec': 'Turn time',
  'opt.turnSec.n': '{n}s',
  'opt.turnSec.0': 'Off',
  'opt.length': 'Length',
  'opt.length.full': 'Full', 'opt.length.short': 'Short show',
  'opt.line': 'Walk the square, claim pitches, and fill your hat before sundown.',

  // the spaces
  'space.station': 'Station', 'space.fountain': 'Fountain', 'space.permit': 'Permit check', 'space.bandstand': 'Bandstand',
  'space.word': 'Word on the street',
  'space.busStop': 'Bus Stop', 'space.bakery': 'Bakery', 'space.flowerStall': 'Flower Stall', 'space.libraryS': 'Library Steps',
  'space.clockTower': 'Clock Tower', 'space.oldBridge': 'Old Bridge', 'space.marketHall': 'Market Hall', 'space.cafeTerrace': 'Café Terrace',
  'space.museumS': 'Museum Steps', 'space.operaS': 'Opera Steps', 'space.arcade': 'Arcade', 'space.townHall': 'Town Hall',

  // the cards
  'card.coach': 'Tourist coach', 'card.coach.text': 'Take 3 coins.',
  'card.party': 'Street party', 'card.party.text': 'Each rival pays you 1.',
  'card.rain': 'Rain', 'card.rain.text': 'Everyone pays 1 into the Fountain.',
  'card.string': 'Snapped string', 'card.string.text': 'Pay 2 into the Fountain.',
  'card.shortcut': 'Shortcut', 'card.shortcut.text': 'Go to the Fountain and take the pot.',
  'card.encore': 'Encore', 'card.encore.text': 'Take another turn.',
  'card.movedOn': 'Moved on', 'card.movedOn.text': 'Step back 2 spaces.',
  'card.freeSpot': 'Free spot', 'card.freeSpot.text': 'Claim the next free pitch ahead, free.',
  'card.swapSpots': 'Swap spots', 'card.swapSpots.text': 'Swap places with a busker of your choice.',
  'card.busyMorning': 'Busy morning', 'card.busyMorning.text': 'Go to the Station.',
  'card.lostHat': 'Lost hat', 'card.lostHat.text': 'Pay 1 to each busker poorer than you.',
  'card.fanMail': 'Fan mail', 'card.fanMail.text': 'Take 1 coin for each pitch you own.',

  // the top strip and the status line
  'round': 'Round {n} of {of}',
  'pot': 'Fountain {n}',
  'st.mine': 'Your turn: Stroll or Dash?',
  'st.turn': '{name}’s turn',
  'st.pickMe': 'Which busker moves?',
  'st.pick': '{name} picks a busker',
  'st.decide': '{name} decides',
  'st.claim': 'Claim it?', 'st.crowd': 'Draw a crowd?', 'st.swap': 'Swap with whom?',

  // buttons
  'btn.stroll': 'Stroll', 'btn.dash': 'Dash', 'btn.claim': 'Claim', 'btn.crowd': 'Draw a crowd', 'btn.walk': 'Walk on', 'btn.swap': 'Swap',
  'btn.end': 'End game',
  'timeup.pace': 'Strolls for you', 'timeup.walk': 'Walks on',
  'wait.you': 'You’re up in {n}',

  // the log
  'log.start': { one: 'One busker takes the square.', other: '{n} buskers take the square.' },
  'log.roll': '{name} {mode} {n}',
  'log.stuck': '{name} rolled {n} and cannot move',
  'log.enter': '{name} steps onto the square',
  'log.home': '{name} gets home',
  'log.payday': '{name} gets {n} from the commuter rush',
  'log.bump': '{name} drowns out {who} at {space}',
  'log.tip': '{name} tips {owner} {n} at {space}',
  'log.claim': '{name} claims {space} for {n}',
  'log.crowd': '{name} draws a crowd at {space} for {n}',
  'log.full': '{name} completes pair {group}',
  'log.free': '{name} gets {space} for free',
  'log.pot': '{name} fishes {n} out of the Fountain',
  'log.fine': '{name} pays {n} at the permit check',
  'log.bonus': '{name} plays a free gig: {n}',
  'log.jump': '{name} takes a {up}',
  'log.card': '{name} draws {card}',
  'log.swap': '{name} swaps spots with {who}',
  'log.walk': '{name} walks on',
  'log.broke': '{name} can’t pay: last call',
  'log.timeup': '{name} runs out of time',
  'log.left': '{name} left the square',
  'log.sundown': 'Sundown! {names} tops the bill',
  'log.last': 'Last call! {names} tops the bill',
  'log.win': '{names} wins',
  'log.ended': 'The host ended the game',

  // the end
  'end.sundown': 'Sundown', 'end.last': 'Last call', 'end.home': 'Home first', 'end.host': 'Ended by the host', 'end.empty': 'Everyone left the square',
  'end.top': '{name} tops the bill',
  'end.youTop': 'You top the bill',
  'end.tie': '{name} and {name2} share the bill',
  'end.hats': 'The hats',
  'end.coins': 'Coins', 'end.pitches': 'Pitches', 'end.crowds': 'Crowds',
  'end.bigTip': 'Biggest tip', 'end.drowned': 'Most drowned out', 'end.jackpot': 'Fountain jackpot', 'end.dash': 'Best dash',
  'hl.title': 'Highlights',
  'hl.bigTip': '{name}: biggest tip, {n}',
  'hl.drowned': '{name} drowned out {n} times',
  'hl.jackpot': '{name} fished {n} out of the Fountain',
  'hl.dash': '{name} dashed {n} spaces in one go',

  // the screens
  'you': 'You',
  'sun.last': 'Last call!', 'sun.down': 'Sundown',
  'die.range': '{a}–{b}',
  'wait.hop': 'On the move…', 'wait.card': 'Reading the card…', 'wait.swap': 'Tap a busker to swap with', 'wait.over': 'The day is done',
  'clock.pace': 'Strolls for you', 'clock.walk': 'Walks on',
  'tv.clock.pace': '{name} · strolls at zero', 'tv.clock.walk': '{name} · walks on at zero',
  'btn.swapWith': 'Swap with {name}',
  'st.moves': '{name}: {mode} {n}',
  'st.claimed': '{name} claims {space}', 'st.crowded': '{name} draws a crowd at {space}', 'st.tipped': '{name} tips {owner} {n}', 'st.drowned': '{name} drowns out {who}',
  'st.card': '{name} draws {card}', 'st.pot': '{name} fishes {n} out of the Fountain', 'st.fine': '{name} pays {n} at the permit check', 'st.bonus': '{name} plays a free gig: {n}',
  'st.pay': '{name} gets {n} from the commuter rush', 'st.walked': '{name} walks on', 'st.cant': '{name} can’t afford it', 'st.stuck': '{name} can’t move',
  'st.over': 'The day is done',

  // the landing card
  'land.free': 'Free pitch', 'land.mine': 'Your pitch', 'land.tip': 'Tip {n}', 'land.claim': 'Claim it for {n}', 'land.crowdFor': 'Draw a crowd for {n}',
  'land.crowded': 'Crowd in', 'land.price': 'Price {n}',
  'land.pairHint': 'Own both pitches of a pair and tips double',
  'fx.pay': '+{n} commuter rush', 'fx.bump': 'Drowned out {name}', 'fx.free': 'Free pitch: {space}', 'fx.full': 'Full house!', 'fx.cant': 'Not enough coins',
  'fx.pot': 'The Fountain: {n}', 'fx.fine': 'Permit check: pay {n}', 'fx.bonus': 'A free gig: +{n}', 'fx.station': 'Commuter rush: +{n}', 'fx.walk': 'Walked on',
  'fx.swap': 'Swapped with {name}',

  // moments
  'pop.drowned': 'Drowned out!', 'pop.bigTip': 'Big tip!', 'pop.jackpot': 'Jackpot!', 'pop.full': 'Full house!', 'pop.last': 'Last call!', 'pop.crowd': 'A crowd!', 'pop.claim': 'Claimed!',
  'chip.pitches': '{name}’s pitches',

  // rules
  'rules.btn': 'Rules',
  'rules.close': 'Close',
  'rules.1': 'You are a street busker working the old-town square. Walk the promenade, claim pitches, and finish the day with the fullest hat.',
  'rules.2': 'Before each roll, choose your pace.',
  'rules.stroll': 'Stroll: a short step, 1 to 4. Easy to aim at your own pitch or a free one.',
  'rules.dash': 'Dash: a long hop, 3 to 8. Laps faster and can leap a rival’s crowd.',
  'rules.3': 'Land on a free pitch to claim it. Land on a rival’s pitch and you tip them. Land on your own to draw a crowd: tips double.',
  'rules.4': 'Land right on another busker and you drown them out: they step back 3.',
  'rules.5': 'Pass the Station for the commuter rush. The Fountain keeps every fine: land there to fish it out. Sundown comes after a set number of rounds, or at last call when someone can’t pay.',
  'end.ask': 'Tap again to end the game', 'end.hostBtn': 'End game for everyone'
});
