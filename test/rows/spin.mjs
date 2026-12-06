// Spin Cycle shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO', LONG = '&lang=xx-long';
const G = 'Spin Cycle — phone', GT = 'Spin Cycle — big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
const card = c => click(`[data-act=sc-card][data-c="${c}"]`);
export default [
  ['sc01-lobby', G, 'Waiting room set to Spin Cycle', 'Hands, the turn clock and Pile on; the minutes line follows the options.', 'sclobby', P, ME, [opts]],
  ['sc02-lobby-8', G, 'Waiting room: 8 players, 5 hands, pile on off', '', 'sclobby8', P, ME, [opts]],
  ['sc03-rules', G, 'Rules', 'The rules sheet from the Rules pill, with real cards on their own rows.', 'scturn', P, ME, [click('[data-act=sc-guide]'), 'WAIT:300']],
  ['sc04-turn', G, 'My turn (5 players)', 'Orange sock on top: the orange cards, the other sock and the Bleach fit, the rest dim. The clock rides on Draw (D12).', 'scturn', P, ME, []],
  ['sc05-turn-sel', G, 'My turn: a card lifted', 'Tapped the orange hoodie: it lifts, Put down wakes up.', 'scturn', P, ME, [card('o-hoodie-1'), 'WAIT:300']],
  ['sc06-pick', G, 'Bleach: pick a load', 'Tapped the Bleach: five load swatches round the door.', 'scpick', P, ME, [card('x-bleach-1'), 'WAIT:400']],
  ['sc07-turn-2', G, 'My turn: 2 players', '', 'scturn2', P, ME, []],
  ['sc08-turn-3', G, 'My turn: 3 players', '', 'scturn3', P, ME, []],
  ['sc09-turn-8', G, 'My turn: 8 players', 'Erik is on his last card.', 'scturn8', P, ME, []],
  ['sc10-long', G, 'A long basket (16 cards)', 'The hand overlaps tighter and swipes sideways.', 'sclong', P, ME, []],
  ['sc11-wait', G, 'Lukas’s turn', 'Erik shows Last card!', 'scwait', P, ME, []],
  ['sc12-wait-8', G, 'Maximilian’s turn: 8 players, reversed', '', 'scwait8', P, ME, []],
  ['sc13-wild', G, 'A Bleach set violet', 'The load behind the door glass is violet; the Bleach on top.', 'scwild', P, ME, []],
  ['sc14-drew', G, 'I drew a card that fits', 'Put it down or Keep (the clock keeps it).', 'scdrew', P, ME, []],
  ['sc15-pile-me', G, 'A pile on me: take 6 or pile on', 'My teal Heap fits the pile; Take 6 wears the clock.', 'scpileme', P, ME, []],
  ['sc16-pile', G, 'A pile on Lukas', '+8 badge on the pile.', 'scpile', P, ME, []],
  ['sc17-spin', G, 'Spin: pass a card', 'Lukas spun. My least useful card is lifted for me; Pass wears the clock.', 'scspin', P, ME, []],
  ['sc18-spun', G, 'Spin: passed, waiting', '', 'scspun', P, ME, []],
  ['sc19-spin-8', G, 'Spin: 8 players', '', 'scspin8', P, ME, []],
  ['sc20-tumble', G, 'Round it goes', 'My card leaves for the next seat; the one passed to me lands.', 'sctumble', P, ME, ['WAIT:200']],
  ['sc21-out', G, 'Lukas is out', 'The winning card lands; Empty! on his seat.', 'scout', P, ME, ['WAIT:300']],
  ['sc22-board', G, 'Hand 1 done', 'What everyone was left holding, +n to Lukas, the totals; Next hand wears the clock.', 'scboard', P, ME, ['WAIT:900']],
  ['sc23-board-wait', G, 'Hand done: waiting for the others', '', 'scboardwait', P, ME, []],
  ['sc24-board-8', G, 'Hand done: 8 players', '', 'scboard8', P, ME, ['WAIT:900']],
  ['sc25-end', G, 'The end', 'Winner, the story line, the chart by hand and highlights.', 'scend', P, ME, ['WAIT:300']],
  ['sc26-end-8', G, 'The end: 8 players, 5 hands', '', 'scend8', P, ME, ['WAIT:300']],
  ['sc27-end-2', G, 'The end: 2 players', '', 'scend2', P, ME, ['WAIT:300']],
  // the long locale (every string about 40 % longer)
  ['sc30-long-lobby', G, 'Long locale: waiting room', '', 'sclobby', P, ME + LONG, [opts]],
  ['sc31-long-turn', G, 'Long locale: my turn', '', 'scturn', P, ME + LONG, []],
  ['sc32-long-pile', G, 'Long locale: a pile on me', '', 'scpileme', P, ME + LONG, []],
  ['sc33-long-spin', G, 'Long locale: Spin', '', 'scspin', P, ME + LONG, []],
  ['sc34-long-board', G, 'Long locale: hand done', '', 'scboard', P, ME + LONG, ['WAIT:900']],
  ['sc35-long-end', G, 'Long locale: the end', '', 'scend', P, ME + LONG, ['WAIT:300']],
  ['sc36-long-rules', G, 'Long locale: rules', '', 'scturn', P, ME + LONG, [click('[data-act=sc-guide]'), 'WAIT:300']],
  // the big screen
  ['sc50-tv-turn', GT, 'Sofia’s turn', 'The seats round the oval, the door and the deck in the middle, the log on the right, the clock plate.', 'scturn', T, TV, []],
  ['sc51-tv-turn-8', GT, '8 players', '', 'scturn8', T, TV, []],
  ['sc52-tv-turn-2', GT, '2 players', '', 'scturn2', T, TV, []],
  ['sc53-tv-pile', GT, 'A pile on Lukas', '', 'scpile', T, TV, []],
  ['sc54-tv-spin', GT, 'Spin', 'Who has passed so far; the clock counts the passes in.', 'scspin', T, TV, []],
  ['sc55-tv-tumble', GT, 'Round it goes', '', 'sctumble', T, TV, ['WAIT:200']],
  ['sc56-tv-out', GT, 'Lukas is out', '', 'scout', T, TV, ['WAIT:300']],
  ['sc57-tv-board', GT, 'Hand 1 done', '', 'scboard', T, TV, ['WAIT:900']],
  ['sc58-tv-end', GT, 'The end', '', 'scend', T, TV, ['WAIT:300']],
  ['sc59-tv-end-8', GT, 'The end: 8 players', '', 'scend8', T, TV, ['WAIT:300']],
  ['sc60-tv-long', GT, 'Long locale: Spin', '', 'scspin', T, TV + LONG, []]
];
