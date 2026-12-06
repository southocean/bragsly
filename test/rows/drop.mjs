// Fox & Owl shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO', LONG = ME + '&lang=xx-long';
const G = 'Fox & Owl — phone', GE = 'Fox & Owl — the end', GT = 'Fox & Owl — big screen', GL = 'Fox & Owl — long locale';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
const type = w => `(() => { const i = document.querySelector('#dd-word'); i.value = ${JSON.stringify(w)}; i.dispatchEvent(new Event('input', { bubbles: true })); })()`;
export default [
  ['dd01-lobby', G, 'Waiting room set to Fox & Owl', 'The clue clock: 60 / 90 / 120 s / off.', 'ddlobby', P, ME, [opts]],
  ['dd02-lobby-10', G, 'Waiting room: 10 players, clock off', '', 'ddlobby10', P, ME, [opts]],
  ['dd03-rules', G, 'Rules', 'The cover, four lines, the four kinds of card as they look opened.', 'ddguess', P, ME, [click('[data-act=dd-guide]'), 'WAIT:300']],
  ['dd04-brief', G, 'The brief: the two rings', 'Tap your own name to take the handler seat; Switch ring moves you over. Got it wears the clock.', 'ddbrief', P, ME, []],
  ['dd05-brief-lead', G, 'The brief: I am the handler', '', 'ddbrieflead', P, ME, []],
  ['dd06-brief-4', G, 'The brief: 4 players (Switch ring off)', '', 'ddbrief4', P, ME, []],
  ['dd07-brief-10', G, 'The brief: 10 players', '', 'ddbrief10', P, ME, []],
  ['dd08-write', G, 'The dispatch: an agent waits', 'Both handlers write at once; Owl has sealed, Erik is writing. No key on an agent’s cards.', 'ddwrite', P, ME, []],
  ['dd09-write-me', G, 'The dispatch: I am the handler', 'The key as corner tabs (ring ink, hatched blank, umber burn). Word, then a number; Send wears the clock.', 'ddwriteme', P, ME, []],
  ['dd10-write-typed', G, 'Handler: clue typed, number picked', '', 'ddwriteme', P, ME, [type('ocean'), click('[data-act=dd-n][data-n="3"]'), 'WAIT:200']],
  ['dd11-write-refused', G, 'Handler: a board word is refused', 'WHALES is WHALE on the table: the line says why and Send stays off.', 'ddwriteme', P, ME, [type('whales'), click('[data-act=dd-n][data-n="2"]'), 'WAIT:200']],
  ['dd12-write-sent', G, 'Handler: sealed, waiting for Owl', '', 'ddwritesent', P, ME, []],
  ['dd13-reveal', G, 'The reveal: both clues turn over', 'Fox goes first this round (the order swaps every round).', 'ddreveal', P, ME, ['WAIT:900']],
  ['dd14-guess', G, 'Fox on turn: pick, then Open', 'ANCHOR stamped; Noah and Mateo pin WHALE and SHELL. Stop wears the clock.', 'ddguess', P, ME, []],
  ['dd15-guess-pick', G, 'Fox on turn: my pick', '', 'ddguess', P, ME, [click('[data-act=dd-card][data-i="12"]'), 'WAIT:200']],
  ['dd16-guess-lead', G, 'Fox on turn: the handler watches', 'The handler keeps the key and can’t open.', 'ddguesslead', P, ME, []],
  ['dd17-guess-other', G, 'Owl on turn', '', 'ddguessother', P, ME, []],
  ['dd18-miss', G, 'A blank: the bar lands', 'The turn passes after a beat.', 'ddmiss', P, ME, ['WAIT:600']],
  ['dd19-burn', G, 'The burn', 'Fox opens ISLAND: the scorch, the jolt, the edge.', 'ddburn', P, ME, ['WAIT:900']],
  ['dd20-mid', G, 'Round 3: the log', 'Two clues a ring in the log, the wire waits.', 'ddmid', P, ME, []],
  ['dd21-mid-lead', G, 'Round 3: the handler writes', '', 'ddwriteme2', P, ME, []],
  ['dd22-10', G, 'Round 3, 10 players, pins', '', 'dd10', P, ME, []],
  ['dd23-left', G, 'A player left', '', 'ddleft', P, ME, []],
  ['dd40-end-fox', GE, 'Fox finds all seven', 'The stamp, the key on the cards nobody opened, every clue, the highlights.', 'ddendfox', P, ME, ['WAIT:2400']],
  ['dd41-end-burn', GE, 'Owl wins on the burn', '', 'ddendburn', P, ME, ['WAIT:2400']],
  ['dd42-end-long', GE, 'A long game, 10 players', 'The best clue stays in the list; the toggle row opens the rest.', 'ddendlong', P, ME, ['WAIT:2400']],
  ['dd43-end-long-open', GE, 'A long game: every clue', '', 'ddendlong', P, ME, ['WAIT:2400', click('[data-act=dd-story]'), 'WAIT:300']],
  // the long locale
  ['dd60-long-brief', GL, 'Brief', '', 'ddbrief', P, LONG, []],
  ['dd61-long-write-me', GL, 'Handler writing', '', 'ddwriteme', P, LONG, [type('ocean'), click('[data-act=dd-n][data-n="3"]'), 'WAIT:200']],
  ['dd62-long-guess', GL, 'Fox on turn', '', 'ddguess', P, LONG, []],
  ['dd63-long-other', GL, 'Owl on turn', '', 'ddguessother', P, LONG, []],
  ['dd64-long-end', GL, 'The end', '', 'ddendburn', P, LONG, ['WAIT:2400']],
  // the big screen
  ['dd50-tv-brief', GT, 'The brief', '', 'ddbrief10', T, TV, []],
  ['dd51-tv-write', GT, 'The dispatch', '', 'ddwrite', T, TV, []],
  ['dd52-tv-reveal', GT, 'The reveal: both clues lifted over the table', '', 'ddrevealtv', T, TV, []],
  ['dd53-tv-guess', GT, 'Fox on turn, pins', '', 'ddguess', T, TV, []],
  ['dd54-tv-miss', GT, 'A blank', '', 'ddmiss', T, TV, ['WAIT:600']],
  ['dd55-tv-10', GT, 'Round 3, 10 players', '', 'dd10', T, TV, []],
  ['dd56-tv-burn', GT, 'The burn', '', 'ddburn', T, TV, ['WAIT:900']],
  ['dd57-tv-end-fox', GT, 'Fox wins', '', 'ddendfox', T, TV, ['WAIT:2400']],
  ['dd58-tv-end-long', GT, 'A long game', '', 'ddendlong', T, TV, ['WAIT:2400']]
];
