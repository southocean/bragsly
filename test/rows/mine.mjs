// Mine! shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'Mine! — phone', GT = 'Mine! — big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
// tap a symbol the way a finger does (pointerdown on the symbol)
const tapSym = right => `(() => { const S = window.__fake.S, g = S.mn, M = window.Mine, me = 'Sofia', tg = g.show ? g.show.card : g.hand[me], m = M.SYMS[M.matchOf(g, tg, g.centre)];
  const k = ${right ? 'm' : 'M.SYMS[g.cards[tg].find(x => M.SYMS[x] !== m)]'}; const e = document.querySelector('.pk-ph.mn .mn-slot.m [data-mn="' + k + '"]'); if (!e) throw new Error('no symbol ' + k);
  e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); })()`;
export default [
  ['mn01-lobby', G, 'Waiting room set to Mine!', 'Rounds, discs (8 a disc or the easy 6), the disc clock and the head start; the minutes line follows the options.', 'mnlobby', P, ME, [opts]],
  ['mn02b-lobby-quick', G, 'Waiting room: the quick deck', '5 a disc (quick): the minutes line follows (about 4 minutes).', 'mnlobbyq', P, ME, [opts]],
  ['mn02-lobby-10', G, 'Waiting room: 10 players, easy deck', '', 'mnlobby10', P, ME, [opts]],
  ['mn03-rules', G, 'Rules', 'The rules sheet from the Rules pill: a real pair of discs with the match ringed, then a Showdown pair.', 'mnrace', P, ME, [click('[data-act=mn-guide]'), 'WAIT:300']],
  ['mn04-intro', G, 'Round 1: 3·2·1', 'Both discs face down; the count on the counter disc.', 'mnintro', P, ME, []],
  ['mn05-race', G, 'The race (5 players)', 'Counter disc top left, my disc bottom right; the others in the free corners, me first by my disc. The disc clock rides on the wait slot (D12).', 'mnrace', P, ME, []],
  ['mn06-race-2', G, 'The race: 2 players', 'One seat a corner: the discs grow past the seat column (about 265 px at 760).', 'mnrace2', P, ME, []],
  ['mn06b-race-3', G, 'The race: 3 players', 'Still one seat a corner: the bigger discs.', 'mnrace3', P, ME, []],
  ['mn06c-race-4', G, 'The race: 4 players', 'Two seats in one corner: the discs keep the seat column.', 'mnrace4', P, ME, []],
  ['mn07-race-10', G, 'The race: 10 players', 'Five seats in each corner.', 'mnrace10', P, ME, []],
  ['mn08-tap-right', G, 'My right tap', 'Tapped on my disc: the symbol pops, ringed green on both discs, my ✓; the wait slot says "Got it! Checking the photo finish" while the settle runs.', 'mnrace', P, ME, [tapSym(true), 'WAIT:150']],
  ['mn09-got', G, 'In, waiting for the settle', 'Erik is in too: seats tick the moment someone taps right (CHOICE.tickGot).', 'mngot', P, ME, []],
  ['mn10-miss', G, 'A wrong tap', 'Both my discs grey out, the bar drains for 1.2 s. No points lost.', 'mnmiss', P, ME, []],
  ['mn11-head', G, 'Head start: my disc comes later', 'I am well ahead: a chalk veil covers my counter disc until my head start runs out.', 'mnhead', P, ME, []],
  ['mn12-headtag', G, 'Head start on someone else', 'Lukas leads: "+0.x s" on his seat.', 'mnheadtag', P, ME, []],
  ['mn13-won', G, 'Lukas spotted it', 'The match ringed saffron and ink on the counter disc; my own match dashed on both of my discs (you learn).', 'mnwon', P, ME, []],
  ['mn14-won-fly', G, 'The counter disc flies to Lukas', 'Mid-flight to his seat; the next disc lies face down underneath.', 'mnwonfly', P, ME, ['WAIT:250']],
  ['mn15-won-me', G, 'Mine!', 'My win: the match ringed on both discs before the counter disc lands on mine.', 'mnwonme', P, ME, []],
  ['mn16-photo', G, 'Photo finish', 'Lukas beats Erik by 40 ms: the sticker on the counter disc.', 'mnphoto', P, ME, ['window.__mnWin()', 'WAIT:350']],
  ['mn17-show', G, 'Showdown: match Lukas’s disc', 'Lukas holds the crown: everyone matches his disc (a plate with his face, name and crown on its rim); my own disc is hidden till the next flip. The status pill takes the whole line.', 'mnshow', P, ME, []],
  ['mn18-show-me', G, 'Showdown: defend your disc', 'I hold the crown: the room races on my own disc.', 'mnshowme', P, ME, []],
  ['mn19-steal', G, 'I win the Showdown', 'A steal: "Mine! +2" by my disc, −1 over Lukas’s seat, the centre splash "You took a point off Lukas!"; the crown flies to me.', 'mnsteal', P, ME, ['window.__mnWin()', 'WAIT:350']],
  ['mn20-show-10', G, 'Showdown: 10 players', '', 'mnshow10', P, ME, []],
  ['mn21-skip', G, 'Nobody found it', 'The disc clock ran out: everyone’s match shows dashed on both discs; the counter disc stays till 1.45 s, then slides off.', 'mnskip', P, ME, []],
  ['mn22-wild', G, 'Round 3: wild', 'Any angle, the small things smaller.', 'mnwild', P, ME, []],
  ['mn23-easy', G, 'The easy deck (6 a disc)', '', 'mneasy', P, ME, []],
  ['mn24-easy-10', G, 'Easy deck, 10 players, round 3', '', 'mneasy10', P, ME, []],
  ['mn24b-quick', G, 'The quick deck (5 a disc)', '21 discs: bigger symbols, a round of 20 discs at any table size.', 'mnquick', P, ME, []],
  ['mn24c-quick-10', G, 'Quick deck, 10 players, disc 15 of 20', 'Discs set aside come back into the pile, so a 10-player round is as long as a 2-player one.', 'mnquick10', P, ME, []],
  ['mn25-board', G, 'Round 1 done', 'Rows slide into the new order, +n pops for the round (hidden when it equals the score), ✓ on ready rows, one line of the round’s story; Next round wears the clock.', 'mnboard', P, ME, ['WAIT:900']],
  ['mn26-board-wait', G, 'Round done: waiting for the others', '', 'mnboardwait', P, ME, []],
  ['mn27-board-10', G, 'Round done: 10 players', '', 'mnboard10', P, ME, []],
  ['mn28-end', G, 'The end', 'The winners’ faces and title, the ranking, the highlights, then who claimed each disc filling the rest (a cell per disc with the initial, a crown on Showdowns, a red corner on steals); Back to room + Play again.', 'mnend', P, ME, ['WAIT:300']],
  ['mn29-end-10', G, 'The end: 10 players', '', 'mnend10', P, ME, ['WAIT:300']],
  ['mn30-end-2', G, 'The end: 2 players', '', 'mnend2', P, ME, ['WAIT:300']],
  // the big screen
  ['mn50-tv-intro', GT, 'Round 1: 3·2·1', '', 'mnintro', T, TV, []],
  ['mn51-tv-race', GT, 'The race', 'The counter disc huge on the saffron field with its claim tag; every player’s own disc as a mini on the sides.', 'mnrace', T, TV, []],
  ['mn51b-tv-quick', GT, 'The race: quick deck', 'Five big symbols a disc on the TV.', 'mnquick', T, TV, []],
  ['mn52-tv-race-10', GT, 'The race: 10 players', '', 'mnrace10', T, TV, []],
  ['mn53-tv-race-2', GT, 'The race: 2 players', '', 'mnrace2', T, TV, []],
  ['mn54-tv-won', GT, 'Lukas spotted it', 'The match ringed on the counter disc and on Lukas’s mini.', 'mnwon', T, TV, []],
  ['mn55-tv-photo', GT, 'Photo finish', '', 'mnphoto', T, TV, ['window.__mnWin()', 'WAIT:350']],
  ['mn56-tv-show', GT, 'Showdown', 'Lukas’s disc slides in beside the counter disc, both big, with plates Counter and Lukas 👑: the room races on the same two discs.', 'mnshow', T, TV, []],
  ['mn57-tv-show-10', GT, 'Showdown: 10 players', '', 'mnshow10', T, TV, []],
  ['mn58-tv-skip', GT, 'Nobody found it', '', 'mnskip', T, TV, []],
  ['mn59-tv-board', GT, 'Round 1 done', '', 'mnboard', T, TV, ['WAIT:900']],
  ['mn60-tv-board-10', GT, 'Round done: 10 players', '', 'mnboard10', T, TV, []],
  ['mn61-tv-end', GT, 'The end', '', 'mnend', T, TV, ['WAIT:300']],
  ['mn62-tv-end-10', GT, 'The end: 10 players', '', 'mnend10', T, TV, ['WAIT:300']]
];
