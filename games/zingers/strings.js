/* Zingers: every player-visible string (NAM-NGU D13), English first. Drawn with I18N.t('zingers.<key>') or the game's
   scoped t (I18N.scope('zingers'), which falls back to the shell's keys: close, land.rules, end.back). The engine never
   writes text: its errors and log lines are { k: 'zingers.err.<key>' | 'zingers.log.<key>', p: { … } }.
   Game content (the prompt deck, the bot and canned answers) is not here: it is per-language content of its own.
   Placeholders: {name} is escaped, {=x} raw (markup the UI built). Plurals use { one, other }; '=0' is an exact form. */
I18N.add('zingers', {
  name: 'Zingers',
  desc: 'Everyone answers silly prompts on their phone. Answers go head to head on stage; the room throws roses at the one it loves. Most roses wins.',

  // the top bar, rounds
  'round': 'Round {n}', 'round.finale': 'Finale', 'round.grand': 'Grand Finale', 'score': 'Your score', 'you': 'You',
  'intro.1': 'Two prompts each. The funnier, the better!', 'intro.2': 'Double points. Go big!', 'intro.3': 'One prompt for everyone. Roses for the best!',

  // writing
  'write.finaleChip': 'Finale · one prompt for everyone', 'write.prompt': 'Prompt {k}/{n}', 'write.ph': 'Your funniest answer…',
  'write.stuck': 'Stuck?', 'write.mine': 'Your answers', 'write.whoDone': 'Who’s done?', 'write.sent': 'Sent',

  // the head-to-head and the final
  'duel': 'Duel {k}/{n}', 'duel.noVoters': 'No voters', 'tag.timeUp': 'time’s up', 'tag.yours': 'Yours',
  'banner.jinx': 'Jinx!', 'banner.bravo': 'Bravo!', 'banner.tie': 'Tie!', 'banner.noPoints': 'no points',
  'board.beforeFinale': 'Before the finale', 'board.after': 'After round {n}',
  'roses.left': { '=0': 'all placed', one: '{n} left', other: '{n} left' },

  // the bar: waits, buttons and what the clock does at zero (D12)
  'bar.finaleSoon': 'The finale is coming', 'bar.getReady': 'Get ready to write…', 'bar.send': 'Send', 'bar.autoSend': 'Auto-send',
  'bar.doneDuels': 'Done! On with the duels…', 'bar.waitOne': 'Waiting for <b>{name}</b>', 'bar.waitMany': 'Waiting for <b>{n} players</b>',
  'bar.weAnswer': 'We answer for them', 'bar.allVotes': 'All votes are in!', 'bar.onStage': 'Yours is on stage 🤫', 'bar.roomVoting': 'The room is voting',
  'bar.tapFav': 'Tap your favourite!', 'bar.voted': 'Voted · tap to switch', 'bar.votesLock': 'Votes lock',
  'bar.nextDuel': 'Next: duel {k}/{n}', 'bar.nextScores': 'Next: the scores', 'bar.nextRound2': 'Next: round 2, double points', 'bar.nextFinale': 'Next: the Grand Finale',
  'bar.allRoses': 'All roses are in!', 'bar.throw': 'Throw roses', 'bar.rosesLock': 'Roses lock', 'bar.nextResults': 'Next: the results',
  'bar.thrown': { one: 'Thrown · waiting for <b>{n} player</b>', other: 'Thrown · waiting for <b>{n} players</b>' },

  // the big screen
  'tv.weAnswer': 'We answer for the rest', 'tv.writing': 'Everyone is writing', 'tv.check': 'Check your phone: 2 prompts each', 'tv.allDone': 'All done!',

  // the end
  'end.curtain': 'Curtain!', 'end.youWin': 'You steal the show!', 'end.steals': '{name} steals the show!',
  'end.share': '{=list} and {=last} share the spotlight!', 'end.sep': ', ',
  'end.early': 'The host closed the show early', 'end.empty': 'Everyone else went home',
  'end.best': 'Zinger of the night', 'end.bravo': 'Bravo',
  'end.votes': { one: '{n} vote', other: '{n} votes' }, 'end.roses': { one: '{n} rose', other: '{n} roses' },
  'end.hl': 'Tonight’s highlights', 'end.mostBravos': 'Most bravos', 'end.bravos': { one: '{n} bravo', other: '{n} bravos' },
  'end.mostTomatoes': 'Most tomatoes', 'end.tomatoes': { one: '{n} tomato', other: '{n} tomatoes' }, 'end.finaleRoses': 'Finale roses',

  // the waiting room's options
  'opt.line': { one: '{n} player: <b>{n} prompt</b> a round, 2 answers each', other: '{n} players: <b>{n} prompts</b> a round, 2 answers each' },
  'opt.needs': 'Needs 3–10 players', 'opt.write': 'Writing time', 'opt.vote': 'Voting time', 'opt.sec': '{n}s', 'opt.min': '{n} min',

  // the rules sheet
  'rules.intro': '<b>Zingers</b>. 3–10 players. Make the room laugh the most and you win. There are no right answers, only funny ones.',
  'rules.write': '<b>Write:</b> each round you get <b>2 prompts</b> on your phone. Type your funniest answer (60 characters max). One other player gets the same prompt. Stuck? Tap 🎲.',
  'rules.duel': '<b>Duel:</b> each prompt goes on stage with its two answers, no names. Everyone except the two authors taps the one they like. Then the authors are revealed.',
  'rules.vote': 'Each vote +100', 'rules.win': 'Win +100', 'rules.bravo': 'Bravo +250', 'rules.bravoSub': 'every single vote',
  'rules.r2': '<b>Round 2</b> doubles every score. Two players with the <b>same answer</b> jinx it: no points for either.',
  'rules.finale': '<b>Grand Finale:</b> everyone answers <b>the same prompt</b>. Throw <b>3 roses</b> at answers that aren’t yours (2 at 4 players, 1 at 3). Each rose +200, the most roses +300.',
  'rules.late': '<b>Out of time?</b> We fill in a stock answer for you, marked ⏰ so the room knows.',

  // the engine's log lines
  'log.start': { one: '🎤 Zingers · {n} player', other: '🎤 Zingers · {n} players' },
  'log.round': '🎤 Round {n}', 'log.finale': '👑 Grand Finale',
  'log.jinx': '🤝 Jinx: {a} & {b}', 'log.tie': '⚖️ Tie {x}–{y}',
  'log.win': '🌹 {name} wins {x}–{y}', 'log.bravo': '💐 Bravo! {name} wins {x}–{y}',
  'log.fwin': '👑 Grand Finale: most roses to {names}', 'log.star': '🏆 Star of the night: {names}',
  'log.timeUp': '⏰ Time’s up', 'log.left': '🚪 {name} left',

  // the engine's errors (a toast)
  'err.running': 'Game already running', 'err.stillRunning': 'Game still running',
  'err.few': 'Zingers needs at least {n} players', 'err.many': 'Zingers is for 3–10 players',
  'err.noGame': 'No game running', 'err.notIn': 'You are not in this game', 'err.hostOnly': 'Only the host ({name}) can end the game',
  'err.wait': 'One moment', 'err.notWrite': 'Not time to write', 'err.empty': 'Write something first', 'err.sent': 'Already sent',
  'err.notYours': 'Not your prompt', 'err.answered': 'Already answered', 'err.notVote': 'Not time to vote',
  'err.onStage': 'Your answer is on stage: no voting', 'err.pick': 'Pick an answer', 'err.notRoses': 'Not time for roses',
  'err.thrown': 'Roses already thrown', 'err.noSuch': 'No such answer', 'err.self': 'No roses for yourself', 'err.noneLeft': 'No roses left',
  'err.notSend': 'Not time to send', 'err.throwAll': { one: 'Throw all {n} rose first', other: 'Throw all {n} roses first' },
  'err.notMove': 'Not a move', 'err.cantRemove': 'Cannot remove'
});
