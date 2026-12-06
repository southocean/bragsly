/* Big Fib: every player-visible string (NAM-NGU D13), English first. The engine never writes text: its log lines are
   { k: 'bigfib.log.<key>', p: { … } }. A face {f} is a number 2–6 (the UI may draw it as a die chip); the moon is face 1.
   Placeholders: {name} is escaped, {=x} raw (markup the UI built: an avatar, a die chip). Plurals use { one, other }. */
I18N.add('bigfib', {
  name: 'Big Fib',
  desc: 'Raccoons, bin lids and big talk. Claim what’s hidden under every lid in the alley, or call Liar! The crowd picks a side.',

  // the dice and the claim
  'moon': 'Moon',
  'moon.how': 'A moon counts as any face',
  'claim': { one: 'At least {n} {=die}', other: 'At least {n} {=die}' },
  'claim.long': { one: '{name} says at least 1 die in the alley shows {=die}', other: '{name} says at least {n} dice in the alley show {=die}' },
  'claim.none': 'No claim yet',
  'alley': { one: '{n} die in the alley', other: '{n} dice in the alley' },
  'stash': { one: 'Your lid: 1 die', other: 'Your lid: {n} dice' },

  // the odds hint (lobby option; P1: a word, not a sum)
  'odds.sure': 'Sure thing',
  'odds.likely': 'Likely',
  'odds.coin': 'Coin flip',
  'odds.risky': 'Risky',
  'odds.long': 'Long shot',
  'odds.pct': '{n}%',

  // status line
  'st.roll': 'Round {r}: shake your lid',
  'st.open': '{name} opens',
  'st.yourOpen': 'Your opening claim',
  'st.turn': '{name} to raise or call',
  'st.yourTurn': 'Raise the claim, or call Liar!',
  'st.side': '{name} called Liar! on {by}',
  'st.pickSide': 'Pick a side',
  'st.wait': 'Waiting for {who}',
  'st.reveal': 'Lids off!',
  'st.true': 'It was true!',
  'st.false': 'Big fib!',

  // buttons and the clock (D12: the label is what happens at zero)
  'btn.raise': 'Raise',
  'btn.claim': 'Claim',
  'btn.liar': 'Liar!',
  'btn.back': 'Back it',
  'btn.doubt': 'Doubt it',
  'clock.turn': 'Auto-raise',
  'clock.side': 'Sides close',
  'tv.clock.turn': '{name} · auto-raise at zero',
  'tv.clock.side': 'Sides close · {done}/{of} in',

  // the reveal
  'rev.count': { one: '1 {=die} in the alley', other: '{n} {=die} in the alley' },
  'rev.loseCaller': '{name} called it wrong and loses a die',
  'rev.loseBidder': '{name} got caught and loses a die',
  'rev.youLose': 'You lose a die',
  'rev.lastDie': '{name} is down to the last die',
  'rev.out': '{name} has no dice left. That’s the game!',
  'rev.shiny': { one: '{names} picked the right side: +1 shiny', other: '{names} picked the right side: +1 shiny each' },
  'rev.youShiny': 'Right side! +1 shiny',
  'rev.winShiny': '{name} wins the showdown: +1 shiny',
  'auto': 'Played for you',

  // the end
  'end.title': 'Last raccoon standing',
  'end.win': { one: '{names} wins the alley', other: '{names} share the alley' },
  'end.dice': { one: '1 die left', other: '{n} dice left' },
  'end.shinies': { one: '1 shiny', other: '{n} shinies' },
  'hl.liar': { one: 'Smoothest liar: {name} (1 fib got past)', other: 'Smoothest liar: {name} ({n} fibs got past)' },
  'hl.caller': { one: 'Sharpest ears: {name} (1 good call)', other: 'Sharpest ears: {name} ({n} good calls)' },
  'hl.crowd': { one: 'Crowd favourite: {name} (1 right side)', other: 'Crowd favourite: {name} ({n} right sides)' },
  'hl.bold': { one: 'Boldest claim: {name}, at least 1 die', other: 'Boldest claim: {name}, at least {n} dice' },

  // the play-by-play (engine log keys)
  'log.start': { one: '🦝 Big Fib · {n} player, {d} dice', other: '🦝 Big Fib · {n} players, {d} dice each' },
  'log.round': '🦝 Round {r}: {name} opens',
  'log.bid': { one: '{name}: at least 1 × {f}', other: '{name}: at least {n} × {f}' },
  'log.autobid': { one: '⏰ {name} (auto): at least 1 × {f}', other: '⏰ {name} (auto): at least {n} × {f}' },
  'log.call': '📣 {name} calls Liar! on {by}',
  'log.held': { one: '✅ True: there was 1 × {f}', other: '✅ True: there were {n} × {f}' },
  'log.caught': { one: '❌ Big fib: only 1 × {f}', other: '❌ Big fib: only {n} × {f}', '=0': '❌ Big fib: not a single {f}' },
  'log.lose': { one: '🎲 {name} loses a die (1 left)', other: '🎲 {name} loses a die ({n} left)', '=0': '🎲 {name} loses the last die' },
  'log.side': { one: '✨ Right side: {names}', other: '✨ Right side: {names}' },
  'log.timeup': '⏰ Time’s up for {name}',
  'log.left': '🚪 {name} left (the raccoons play for them)',
  'log.win': { one: '🏆 {names} wins the alley', other: '🏆 {names} share the alley' },

  // rules sheet
  'rules.1': 'Everyone hides a few dice under a lid. Only you see yours.',
  'rules.2': 'Take turns raising the claim about all the dice in the alley: more dice, or the same number of a higher face. A moon counts as any face.',
  'rules.3': 'Don’t believe the claim? Call Liar! Everyone else picks a side, then the lids come off. Wrong claim: the claimer loses a die. True claim: the caller does. The winner of the showdown and everyone on the right side grab a shiny.',
  'rules.4': 'The game ends when someone loses their last die. Most dice left wins; shinies break ties.'
});
