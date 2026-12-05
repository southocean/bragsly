// Palette shots (ONLY='^pal'): [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'Palette — phone', GT = 'Palette — big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const scrollOpts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
// pick a square in the lens: the 4th column, 3rd row of the 9 × 6 window
const PICK = `(() => { const c = document.querySelectorAll('[data-act=bm-pick]'); if (!c.length) throw new Error('no lens'); c[2 * 9 + 3].click(); })()`;
export default [
  ['pal01-lobby', G, 'Waiting room set to Palette', 'Painter turns (Auto = twice at 3–6, once at 7–10), Hint time, Guess time.', 'pallobby', P, ME, [scrollOpts]],
  ['pal02-lobby-10', G, 'Waiting room: 10 players', '', 'pallobby10', P, ME, [scrollOpts]],
  ['pal03-cue-me', G, 'You are the Painter: four colour cards', 'Only you see the cards; their squares show as numbered dots on the board.', 'palcueme', P, ME, []],
  ['pal04-cue-picked', G, 'You are the Painter: card picked, typing', 'The card rises and the board marks its square; one word, no colour names.', 'palcueme', P, ME, [click('[data-act=bm-card][data-n="1"]'), `(() => { const i = document.getElementById('bm-word'); i.value = 'lime'; i.dispatchEvent(new Event('input', { bubbles: true })); i.blur(); })()`, 'WAIT:200']],
  ['pal05-cue-wait', G, 'Someone else is thinking', 'The mascot thinks with Chiara; the clock badge says an auto hint comes at zero.', 'palcuewait', P, ME, []],
  ['pal06-guess', G, 'Your guess: the board and the lens', 'Tap the board to move the lens (white box); the lens squares are big enough for a thumb.', 'palguess', P, ME, []],
  ['pal07-guess-picked', G, 'Your guess: a square picked', 'The ghost pawn bobs on the square in the lens and on the board; Place on … wears the clock (it places for you at zero).', 'palguess', P, ME, [PICK, 'WAIT:300']],
  ['pal07b-guess-board-tap', G, 'Your guess: a tap on the board picks too', 'The first natural tap (on the big board) already picks a square and the lens jumps there; the lens is for fine-tuning.', 'palguess', P, ME, [`(() => { const c = document.querySelector('[data-act=bm-ov][data-i="' + (6 * 30 + 13) + '"]'); if (!c) throw new Error('no board'); c.click(); })()`, 'WAIT:300']],
  ['pal08-placed', G, 'Pawn placed, waiting', 'Only you see your pawn until everyone is in; ✓ on the seats.', 'palplaced', P, ME, []],
  ['pal09-giver-wait', G, 'You gave the hint: the target framed for you', '', 'palgiverwait', P, ME, []],
  ['pal10-beat', G, 'All pawns in: every ✓ shows first', 'The beat (§5b) before the pawns are revealed.', 'palbeat', P, ME, []],
  ['pal10b-timeout', G, 'The guess clock ran out: Time’s up!', 'Not everyone placed, so the beat says Time’s up! instead of All in!', 'paltimeout', P, ME, []],
  ['pal11-cue2', G, 'Hint 2: the first pawns drop', '', 'palcue2', P, ME, ['WAIT:1700']],
  ['pal12-cue2-me', G, 'You give the second hint', 'Up to two words; you see where everyone went.', 'palcue2me', P, ME, ['WAIT:1700']],
  ['pal13-guess2', G, 'Second guess', 'Your first square is hatched (the second pawn goes elsewhere); everyone’s first pawns are visible.', 'palguess2', P, ME, [PICK, 'WAIT:300']],
  ['pal14-reveal-mid', G, 'Reveal: the frame drops', '', 'palrevealmid', P, ME, ['WAIT:300']],
  ['pal15-reveal-end', G, 'Reveal: points popped', 'Ones first, then twos, the bull’s-eye last; the seats tick to the new scores.', 'palrevealend', P, ME, ['WAIT:300']],
  ['pal16-reveal-giver', G, 'Reveal on the Painter’s phone', '', 'palrevealgiver', P, ME, ['WAIT:300']],
  ['pal17-mid', G, 'Mid-game, scores on the seats', '', 'palmid', P, ME, []],
  ['pal18-max', G, '10 players: hint 2', '', 'palmax', P, ME, ['WAIT:1700']],
  ['pal19-max-guess2', G, '10 players: second guess', '', 'palmaxguess2', P, ME, [PICK, 'WAIT:300']],
  ['pal20-max-reveal', G, '10 players: reveal', '', 'palmaxreveal', P, ME, ['WAIT:300']],
  ['pal21-min', G, '3 players: guessing', '', 'palmin', P, ME, []],
  ['pal22-rules', G, 'Rules', '', 'palcuewait', P, ME, [click('[data-act=bm-guide]'), 'WAIT:300']],
  ['pal23-end', G, 'The end', 'The ranking rolls in bottom-up, the title stamps; every round’s colour and hints; highlights; Back to room + Play again.', 'palend', P, ME, ['WAIT:4500']],
  ['pal24-end-10', G, 'The end at 10 (rounds folded)', '', 'palend10', P, ME, ['WAIT:5000']],
  ['pal25-end-10-open', G, 'The end at 10, rounds unfolded', '', 'palend10', P, ME, ['WAIT:5000', click('[data-act=bm-hist]'), 'WAIT:300']],
  ['pal26-end-3', G, 'The end at 3', '', 'palend3', P, ME, ['WAIT:4000']],
  ['pal50-tv-cue', GT, 'Big screen: thinking', '', 'palcuewait', T, TV, []],
  ['pal51-tv-guess', GT, 'Big screen: guessing', '', 'palplaced', T, TV, []],
  ['pal52-tv-cue2', GT, 'Big screen: first pawns', '', 'palcue2', T, TV, ['WAIT:1700']],
  ['pal53-tv-reveal-mid', GT, 'Big screen: the frame drops', '', 'palrevealmid', T, TV, ['WAIT:300']],
  ['pal54-tv-reveal', GT, 'Big screen: points', '', 'palrevealend', T, TV, ['WAIT:300']],
  ['pal54b-tv-zoom', GT, 'Big screen: the board zoomed into the frame', 'The TV stages the reveal: it zooms into the frame while the points pop, then zooms back out.', 'palrevealmid', T, TV, ['WAIT:1500']],
  ['pal55-tv-max', GT, 'Big screen: 10 players reveal', '', 'palmaxreveal', T, TV, ['WAIT:300']],
  ['pal56-tv-min', GT, 'Big screen: 3 players', '', 'palmin', T, TV, []],
  ['pal57-tv-end', GT, 'Big screen: the end', '', 'palend', T, TV, ['WAIT:4500']],
  ['pal58-tv-end-10', GT, 'Big screen: the end at 10', '', 'palend10', T, TV, ['WAIT:5000']]
];
