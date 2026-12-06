/* Hidden-roles kit: the shared English strings, in the 'hk' table. A game overrides any key by defining it in its own table
   (the kit's UI looks for '<game>.<key>' first, then 'hk.<key>'). Placeholders as in i18n.js: {name} escaped, {=x} raw. */
I18N.add('hk', {
  'you': 'You',
  'you.lc': 'you',
  'and': '{=a} and {=b}',
  // the held card (hold to see it)
  'my.peek': 'Hold to see your card',
  'my.peekBig': 'Hold the card to look',
  'my.close': 'Let go to hide it',
  // waiting
  'wait.names': 'Waiting for {who}',
  'wait.n': { one: 'Waiting for 1 more', other: 'Waiting for {n} more' },
  'wait.voted': { one: 'You said {v} · 1 to go', other: 'You said {v} · {n} to go' },
  'wait.all': 'All in',
  // leavers
  'seat.left': 'left',
  // the end
  'end.won': 'You won',
  'end.lost': 'You lost'
});
