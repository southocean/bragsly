// Shell Out shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO', LONG = ME + '&lang=xx-long';
const G = 'Shell Out — phone', GE = 'Shell Out — the end', GT = 'Shell Out — big screen', GL = 'Shell Out — long locale';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
const selTk = click('[data-act=sh-sel][data-kind=ticket][data-c=r]'), selCard = click('[data-act=sh-sel][data-kind=card][data-c=b]');
export default [
  ['sh01-lobby', G, 'Waiting room set to Shell Out', 'Turn time (20 / 30 / 45 s / off) and the slug (on / off).', 'shlobby', P, ME, [opts]],
  ['sh02-lobby-8', G, 'Waiting room: 8 players', '', 'shlobby8', P, ME, [opts]],
  ['sh03-rules', G, 'Rules', 'The cover, the three things you can do, a stack, the slug.', 'shturnme', P, ME, [click('[data-act=sh-guide]'), 'WAIT:300']],
  ['sh04-first', G, 'The first turn (mine)', 'Four snails on stones 1 and 2, the slug at 15; the lettuce at the top.', 'shfirst', P, ME, []],
  ['sh05-turn-me', G, 'Heat 2: my turn', 'Roll wears the clock. Tap a ticket stack or one of my race cards to see its buttons.', 'shturnme', P, ME, []],
  ['sh06-sel-ticket', G, 'A ticket chosen', 'Roll stays first; Take ticket beside it.', 'shturnme', P, ME, [selTk, 'WAIT:200']],
  ['sh07-sel-card', G, 'A race card chosen', 'To win / To lose.', 'shturnme', P, ME, [selCard, 'WAIT:200']],
  ['sh08-turn-me-8', G, 'Heat 2: my turn, 8 players', '', 'shturnme8', P, ME, []],
  ['sh09-turn-other', G, 'Amara’s turn', '', 'shturnother', P, ME, []],
  ['sh10-turn-next', G, 'Erik’s turn, mine next', '', 'shturnnext', P, ME, []],
  ['sh11-pick-me', G, 'Two dice: I pick', 'The two dice take the deck; a ring marks where each would land. The wait slot carries the pick clock.', 'shpickme', P, ME, []],
  ['sh12-pick-other', G, 'Two dice: Amara picks', '', 'shpickother', P, ME, []],
  ['sh13-run', G, 'Landed: Sky from the back', 'Rank badges once the snails land.', 'shrun', P, ME, []],
  ['sh14-slug', G, 'The slug slimes a stack', '', 'shslug', P, ME, []],
  ['sh15-leg', G, 'The heat board', 'Docked below the path. Losses first, the biggest win last.', 'shleg', P, ME, []],
  ['sh16-leg-8', G, 'The heat board, 8 players', '', 'shleg8', P, ME, []],
  ['sh18-stack4', G, 'Four high', 'Moss from the back onto a three-stack: every shell must still show.', 'shstack4', P, ME, []],
  ['sh17-left', G, 'A player left', '', 'shleft', P, ME, []],
  ['sh40-end', GE, 'The finish', 'The winner, the finish order, race bets turning over (wrong first, best last), the purse, highlights.', 'shend', P, ME, ['WAIT:400']],
  ['sh41-end-8', GE, 'The finish, 8 players', '', 'shend8', P, ME, ['WAIT:400']],
  ['sh42-end-host', GE, 'Called off', '', 'shendhost', P, ME, ['WAIT:400']],
  // the big screen
  ['sh50-tv-first', GT, 'The start', '', 'shfirst', T, TV, []],
  ['sh51-tv-turn', GT, 'Heat 2', '', 'shturnother', T, TV, []],
  ['sh52-tv-turn-8', GT, 'Heat 2, 8 players', '', 'shturnme8', T, TV, []],
  ['sh53-tv-pick', GT, 'Two dice', '', 'shpickother', T, TV, []],
  ['sh54-tv-run', GT, 'Landed', '', 'shrun', T, TV, []],
  ['sh55-tv-slug', GT, 'The slug', '', 'shslug', T, TV, []],
  ['sh59-tv-stack4', GT, 'Four high', '', 'shstack4', T, TV, []],
  ['sh56-tv-leg', GT, 'The heat board', '', 'shleg8', T, TV, []],
  ['sh57-tv-end', GT, 'The finish', '', 'shend', T, TV, ['WAIT:400']],
  ['sh58-tv-end-8', GT, 'The finish, 8 players', '', 'shend8', T, TV, ['WAIT:400']],
  // the long locale (D13: 40% longer strings)
  ['sh60-long-lobby', GL, 'Waiting room', '', 'shlobby', P, LONG, [opts]],
  ['sh61-long-turn', GL, 'My turn, a card chosen', '', 'shturnme', P, LONG, [selCard, 'WAIT:200']],
  ['sh62-long-turn-8', GL, 'My turn, 8 players', '', 'shturnme8', P, LONG, []],
  ['sh63-long-pick', GL, 'Two dice: I pick', '', 'shpickme', P, LONG, []],
  ['sh64-long-leg', GL, 'The heat board', '', 'shleg8', P, LONG, []],
  ['sh65-long-end', GL, 'The finish', '', 'shend8', P, LONG, ['WAIT:400']],
  ['sh66-long-rules', GL, 'Rules', '', 'shturnme', P, LONG, [click('[data-act=sh-guide]'), 'WAIT:300']]
];
