/* Going Gone: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its log lines are
   { k: 'going.log.<key>', p: { … } }. A lot {lot} is a number from the catalogue (5–34; the UI draws it as a lot card).
   Placeholders: {name} is escaped, {=x} raw (markup the UI built: an avatar, a lot chip). Plurals use { one, other }. */
I18N.add('going', {
  name: 'Going Gone',
  desc: 'A grand auction of lots nobody wants. Take the lot and its coins, or drop a coin and say No bid. Lowest bill wins.',

  // the pieces
  'lot': 'Lot {lot}',
  'lot.pot': { one: '1 coin on it', other: '{n} coins on it', '=0': 'No coins on it' },
  'purse': { one: 'Your purse: 1 coin', other: 'Your purse: {n} coins', '=0': 'Your purse is empty' },
  'purse.private': 'Only you see your coins',
  'purse.only': 'only you',
  'left': { one: '1 lot left', other: '{n} lots left' },
  'hidden': { one: '1 withdrawn', other: '{n} withdrawn' },
  'unseen': { one: '1 number not shown yet', other: '{n} numbers not shown yet' },
  'set': 'Set',
  'set.how': 'A set of numbers in a row costs only its lowest lot',
  'bill': { one: 'Bill: {n}', other: 'Bill: {n}' },
  'bill.label': 'Bill',
  'pts': 'Lots so far: {n}',
  'compliments': 'Compliments',
  'compliments.how': 'Once a game: send the lot, coins and all, to someone else',
  'compliments.held': 'Still holds their Compliments',
  'compliments.used': 'Compliments sent',
  'you': 'You',
  'you.low': 'you',

  // the peek (lobby option `hints`): what taking the lot does to my bill now (pot included)
  'cost.up': 'Take it: +{n}',
  'cost.free': 'Take it: free',
  'cost.down': 'Take it: −{n}',
  'cost.fits': 'Fits your set',
  'cost.bridge': 'Joins two of your sets',
  'wants': 'Fits {name}’s set',

  // status line
  'st.deal': 'Lot {lot} is up',
  'st.turn': '{name} to bid',
  'st.yourTurn': 'Take it, or No bid?',
  'st.broke': 'Your purse is empty: you must take it',
  'st.took': '{name} takes lot {lot}',
  'st.tookMe': 'You take lot {lot}',
  'st.gift': '{name} sends lot {lot} to {to}',
  'st.giftMe': '{name} sends you lot {lot}!',
  'st.giftBy': 'You send lot {lot} to {to}',
  'st.lap': 'Round the room! {n} coins on lot {lot}',
  'st.last': 'The last lot is sold',
  'st.wait': 'Waiting for {who}',

  // the wait slot
  'wait.turn': '{name} is bidding',
  'wait.next': 'The next lot is coming up',
  'wait.youNext': 'You face the next lot',
  'wait.nameNext': '{name} faces the next lot',
  'wait.end': 'The final bill is coming',

  // buttons and the clock (D12: the label is what happens at zero)
  'btn.pass': 'No bid',
  'btn.take': 'Take it',
  'btn.gift': 'Compliments',
  'btn.send': 'Send',
  'btn.cancel': 'Keep it',
  'gift.pick': 'Send lot {lot} to…',
  'gift.adds': 'Adds {n}',
  'gift.free': 'Free for them',
  'clock.pass': 'No bid',
  'clock.take': 'Takes it',
  'clock.other': 'auto-plays at zero',
  'tv.clock.pass': '{name} · No bid at zero',
  'tv.clock.take': '{name} · takes it at zero',
  'auto': 'Played for you',

  // moments
  'mo.take': '{name} takes lot {lot}',
  'mo.takePot': { one: '{name} takes lot {lot} and 1 coin', other: '{name} takes lot {lot} and {n} coins' },
  'mo.gift': 'With compliments!',
  'mo.giftTo': '{name} sends lot {lot} to {to}',
  'mo.youGot': 'A gift for you: lot {lot}',
  'mo.lap': 'Going… going…',
  'mo.gone': 'Gone!',
  'mo.fits': 'Fits the set',
  'mo.bridge': 'Two sets join!',
  'mo.to': 'to {name}',

  // the end
  'end.title': 'The final bill',
  'end.lowest': 'Lowest bill wins',
  'end.win': { one: '{names} wins the auction', other: '{names} share the auction' },
  'end.you': 'You win the auction!',
  'end.and': '{a} and {b}',
  'end.host': 'The host ended the sale early',
  'end.empty': 'Everyone else left',
  'end.lots': 'Lots {n}',
  'end.coins': { one: '1 coin back', other: '{n} coins back' },
  'end.total': 'Bill {n}',
  'end.out': 'Withdrawn lots',
  'hl.title': 'Highlights',
  'hl.pot': { one: 'Fattest pot: {name} (1 coin with one lot)', other: 'Fattest pot: {name} ({n} coins with one lot)' },
  'hl.ouch': 'Worst buy: {name} (+{n} in one go)',
  'hl.set': 'Longest set: {name} ({n} lots in a row)',
  'hl.tight': { one: 'Tightest purse: {name} (1 No bid)', other: 'Tightest purse: {name} ({n} No bids)' },
  'hl.gift': 'Kindest compliments: {name} (+{n} to a rival)',

  // the big screen
  'tv.log': 'The sale so far',

  // the play-by-play (engine log keys)
  'log.start': { one: '🔨 Going Gone · {n} player, {c} coins each', other: '🔨 Going Gone · {n} players, {c} coins each' },
  'log.pass': { one: '{name}: No bid on lot {lot} (1 coin on it)', other: '{name}: No bid on lot {lot} ({n} coins on it)' },
  'log.autopass': { one: '⏰ {name} (auto): No bid on lot {lot} (1 coin on it)', other: '⏰ {name} (auto): No bid on lot {lot} ({n} coins on it)' },
  'log.lap': { one: '🔁 Lot {lot} went round the room (1 coin)', other: '🔁 Lot {lot} went round the room ({n} coins)' },
  'log.take': { one: '🔨 {name} takes lot {lot} and 1 coin', other: '🔨 {name} takes lot {lot} and {n} coins', '=0': '🔨 {name} takes lot {lot}' },
  'log.autotake': { one: '⏰ {name} (auto) takes lot {lot} and 1 coin', other: '⏰ {name} (auto) takes lot {lot} and {n} coins', '=0': '⏰ {name} (auto) takes lot {lot}' },
  'log.gift': { one: '💐 {name} sends lot {lot} and 1 coin to {to}, with compliments', other: '💐 {name} sends lot {lot} and {n} coins to {to}, with compliments', '=0': '💐 {name} sends lot {lot} to {to}, with compliments' },
  'log.timeup': '⏰ Time’s up for {name}',
  'log.left': '🚪 {name} left (the house bids for them)',
  'log.win': { one: '🏆 {names} wins the auction', other: '🏆 {names} share the auction' },

  // the lobby
  'opt.line': '{n} players: {c} coins each, lots {lo} to {hi}',
  'opt.needs': 'Needs 3 to 7 players',
  'opt.turn': 'Turn time',
  'opt.hints': 'Peek',
  'opt.on': 'On',
  'opt.off': 'Off',
  'opt.sec': '{n}s',

  // rules sheet
  'rules.btn': 'Rules',
  'rules.close': 'Close',
  'rules.who': '3–7 players · about 15 minutes',
  'rules.1': 'The catalogue runs from lot {lo} to lot {hi}. Before the sale, {out} lots are withdrawn unseen; the rest go under the hammer one at a time.',
  'rules.2': 'On your turn: drop a coin on the lot and say No bid, or Take it with every coin on it and face the next lot. No coins left? You must take it.',
  'rules.3': 'A lot costs its number, but a set of numbers in a row costs only its lowest. Every coin you keep takes 1 off your bill. Only you see your coins.',
  'rules.4': 'Once a game, send the lot (coins and all) to someone else with your Compliments. Lowest bill wins.',
  'rules.sets': 'Sets',
  'rules.exSet': 'Lots 20, 21 and 22 make one set: it costs 20.',
  'rules.exBridge': 'Holding 20 and 22, lot 21 joins them: 22 comes off your bill.',
  'rules.peek': 'On your turn the lot shows what taking it does to your bill, coins on it included.'
});
