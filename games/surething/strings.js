/* Sure Thing: every player-visible string (NAM-NGU D13), English first. Drawn with the game's scoped t
   (I18N.scope('surething')). The questions themselves are content: games/surething/questions.<lang>.js.
   Placeholders: {name} is escaped, {=x} goes in raw (markup the UI built). Plurals use { one, other }. */
I18N.add('surething', {
  name: 'Sure Thing',
  short: 'Sure Thing',
  desc: 'A Saturday-night TV quiz. Everyone answers on their phone, fast right answers score more, and when you’re sure, bet on it.',

  // the ten categories (content files carry only ids and icons)
  'cat.geo': 'Geography', 'cat.hist': 'History', 'cat.sci': 'Science', 'cat.nature': 'Nature', 'cat.food': 'Food & Drink',
  'cat.sport': 'Sport & Games', 'cat.arts': 'Art & Books', 'cat.music': 'Music', 'cat.screen': 'Film & TV', 'cat.words': 'Words',

  // status line
  'st.round': 'Round {r} of {n}',
  'st.q': 'Q {i}/{n} · {=cat}',
  'st.qn': 'Q {i}/{n}',
  'st.final': 'Final ×2',
  'st.answer': 'Q {i}/{n} · the answer',
  'st.board': 'Round {r} done',
  rules: 'Rules',

  // the show card (intro) and the board
  'show.title': 'Sure Thing!',
  'show.sub': 'Live from Studio 4',
  'show.bet': '⭐ Sure Thing? Bet before the answers show: right ×2, wrong −1,000.',
  'board.title': 'After round {r}',
  'board.final': 'Next: the last round',

  // the button row
  'btn.sure': 'Sure Thing',
  'w.intro': 'The show starts',
  'w.read': 'Read the question',
  'w.pick': 'Pick an answer',
  'w.locked': 'Locked in · {done}/{of}',
  'w.allIn': 'Everyone’s in!',
  'w.reveal': 'And the answer is…',
  'w.next': 'Next round starts',
  'w.watch': 'Watching the show',

  // clock labels: what happens at zero (D12)
  'clock.open': 'Answers open',
  'clock.lock': 'Answers lock',
  'clock.round': 'Round {r} starts',

  // my zone
  'me.tokens': { one: '1 Sure Thing left', other: '{n} Sure Things left' },
  'me.noTokens': 'No Sure Things left',
  'me.armed': '×2 or −1,000',
  'me.armedF': '×2 or −2,000',
  'me.streak': '{n} in a row',

  // results
  'res.plus': '+{n}',
  'res.minus': '−{n}',
  'res.zero': '0',
  'res.right': '+{pts} · {=place}',
  'res.wrong': 'Not this time · {=place}',
  'res.none': 'Too slow · {=place}',
  'res.burnt': '{pts} · {=place}',
  // the same lines while everyone is still level (a place would mean nothing)
  'res.rightL': '+{pts}', 'res.wrongL': 'Not this time', 'res.noneL': 'Too slow', 'res.burntL': '{pts}',
  'res.up': '↑{n}',
  'res.down': '↓{n}',
  'res.fast': '{s} s',
  'splash.sure': 'Sure Thing!',
  'splash.burnt': 'Burnt!',
  'splash.final': 'The Final',
  'splash.finalSub': 'Double points',

  // the host: a voice on the banner, several lines per moment split by |, one picked per question
  'host.intro': 'Good evening, and welcome to Sure Thing!|Phones at the ready. Here we go!|Good evening, contestants!',
  'host.armed': 'Is that a sure thing?|Ooh, bold.|Somebody’s feeling lucky.|Brave. Very brave.',
  'host.final': 'Last question. Make it count!|This is it: the Final!|One more. Steady nerves, everyone.',
  'host.first': 'Sure of it? Bet a Sure Thing: ×2 if right, −1,000 if wrong.',
  'host.nobody': 'Nobody? Nobody.|Not one of you!|Well, that was a tough one.',
  'host.everyone': 'Too easy!|Everybody knew that one.|A clean sweep!',
  'host.burnt': 'Ooh. That one smarts.|Not so sure now, are we?|And that’s why we don’t bet the house.',
  'host.sure': 'Now that’s a sure thing!|Called it!|Nerves of steel.',
  // a Sure Thing landed or burnt, by name ({who}: one or two names, or "Erik, Noor and 2 more")
  'host.burntN': '{=who} bet the house… and lost it.|Ouch, {=who}. That one smarts.|Not so sure now, {=who}?',
  'host.sureN': '{=who} called it!|Nerves of steel, {=who}!|Now that’s a sure thing, {=who}!',
  'more': '{a}, {b} and {n} more',
  'host.plain': 'Let’s see the scores!|There it is!|Did you get it?',
  'host.board': 'Let’s look at the board.|Here’s how it stands.|Halfway heroes and late bloomers…',

  // the end
  'end.win': '{name} wins the show!',
  'end.you': 'You win the show!',
  'end.tie': '{=names} share the trophy!',
  'end.none': 'That’s the show!',
  'end.host': 'The host ended the show early',
  'end.empty': 'Everyone else went home',
  'end.chart': 'Question by question',
  // the moment that decided it (the end screen, under the title)
  'd.wire': '{name} led from the first question to the last.',
  'd.sureFinal': '{name}’s Sure Thing on the Final took first place.',
  'd.final': '{name} took first place on the Final.',
  'd.sure': '{name}’s Sure Thing on Q{i} took the lead for good.',
  'd.lead': '{name} took the lead for good on Q{i}.',
  'hl.right': '🎯 Most right',
  'hl.rightV': '{n}/{of}',
  'hl.fast': '⚡ Quickest',
  'hl.fastV': '{s} s avg',
  'hl.streak': '🔥 Best streak',
  'hl.streakV': { one: '1 in a row', other: '{n} in a row' },
  'hl.sure': '⭐ Best Sure Thing',
  'hl.burnt': '🔻 Burnt',
  'and': '{a} and {b}',
  'list': '{=a} and {b}',
  'comma': ', ',

  // lobby
  'opt.q': 'Questions',
  'opt.t': 'Answer time',
  'opt.secs': '{n}s',
  'lob.line': '{n} questions · about {m} min · {k} Sure Things each',
  'lob.needs': 'Needs 2–12 players',

  // rules sheet
  'r.lead': '<b>Sure Thing</b> · 2–12 players · about 8 minutes. A TV quiz show: everyone answers every question on their phone at the same time.',
  'r.read': '<b>Read:</b> the question shows first, on its own. Then the four answers appear. Tap one, once: no changing.',
  'r.speed': '<b>Fast and right:</b> a right answer is worth 1,000 at once, down to 500 at the buzzer. Wrong or no answer: 0 (unless you bet).',
  'r.streak': '<b>Streak:</b> 2 right in a row +100, 3 in a row +200, 4 or more +300.',
  'r.sure': '<b>⭐ Sure Thing:</b> you have one for every 5 questions (4 in a 20-question show) to spend whenever you like, even all at once. Arm one while you read the question, before the answers show. Right: your points double. Wrong or no answer: −1,000. Everyone sees who bet.',
  'r.final': '<b>The Final</b> (the last question) counts double, Sure Thing included: a right Sure Thing scores four times, a burnt one costs 2,000.',
  'r.win': 'Most points after the last question wins.'
});
