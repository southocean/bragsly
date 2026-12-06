// Mutiny shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'Mutiny — phone', GE = 'Mutiny — the end', GT = 'Mutiny — big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
const peek = click('[data-act=mu-peek]');
export default [
  ['mu01-lobby', G, 'Waiting room set to Mutiny', 'Talk clock (60 / 90 / 120 s / off) and the whispers (on / off).', 'mulobby', P, ME, [opts]],
  ['mu02-lobby-10', G, 'Waiting room: 10 players', '', 'mulobby10', P, ME, [opts]],
  ['mu03-rules', G, 'Rules', 'The cover, four lines, Hold and Cut as the cards look in play.', 'mupick', P, ME, [click('[data-act=mu-guide]'), 'WAIT:300']],
  ['mu04-deal', G, 'The deal: your card, closed', 'Nothing private shows until the card is held. The plate says how many mutineers and whispers are aboard; ✓ on who has looked.', 'mudeal', P, ME, []],
  ['mu05-deal-crew', G, 'The deal: held open (crew, a whisper)', '', 'mudeal', P, ME, [peek, 'WAIT:200']],
  ['mu06-deal-mut', G, 'The deal: held open (mutineer, mates, cover)', '', 'mudealmut', P, ME, [peek, 'WAIT:200']],
  ['mu07-deal-none', G, 'The deal: crew with no whisper', '', 'mudealnone', P, ME, [peek, 'WAIT:200']],
  ['mu08-deal-10', G, 'The deal: 10 players', '', 'mudeal10', P, ME, []],
  ['mu09-pick', G, 'Erik picks the watch', 'His marks show live: on the seats (slate ring) and in the plate. Wait slot carries the talk clock.', 'mupick', P, ME, []],
  ['mu10-pick-me', G, 'I am captain', 'Tap faces to mark them, then Send the watch (it wears the clock: at zero the watch is filled for me).', 'mupickme', P, ME, []],
  ['mu11-pick-me-full', G, 'I am captain: watch full', '', 'mupickme', P, ME, [click('[data-act=mu-mark][data-n="Amara"]'), 'WAIT:200']],
  ['mu12-pick-me-10', G, 'I am captain: 10 players', '', 'mupickme10', P, ME, []],
  ['mu13-vote', G, 'Aye or Nay?', 'Aye wears the clock (a missing vote is Aye).', 'muvote', P, ME, []],
  ['mu14-voted', G, 'Voted: waiting', '', 'muvoted', P, ME, []],
  ['mu15-votes', G, 'The votes turn over: the watch sails', 'Aye / Nay on every face; the tally in the plate.', 'muvotes', P, ME, []],
  ['mu16-votes-no', G, 'Turned down', 'The wait slot says where the hat goes.', 'muvotesno', P, ME, []],
  ['mu17-sail-me', G, 'On the watch: Hold or Cut', 'Both cards on every phone; Hold wears the clock. No ✓ and no names while the watch decides: every card back looks the same.', 'musailme', P, ME, []],
  ['mu18-sail-crew-cut', G, 'Crew taps Cut', 'The button shakes, no words.', 'musailme', P, ME, [click('[data-act=mu-card][data-cut="1"]'), 'WAIT:120']],
  ['mu19-sail-other', G, 'Not on the watch', '', 'musailother', P, ME, []],
  ['mu20-flip', G, 'The flip: two cards turned', 'Holds first, the cut last.', 'muflip', P, ME, []],
  ['mu21-flip-done', G, 'Leg lost: the cut', 'The stamp; the leg turns oxblood on the track.', 'muflipdone', P, ME, []],
  ['mu22-mid', G, 'Leg 3: the record so far', 'Track: leg 1 made, leg 2 lost, call 2 of leg 3. Leg dots under each name; the log keeps every sailed leg (with who said Nay) and the leg in hand.', 'mumid', P, ME, []],
  ['mu23-mid-10', G, 'Leg 3: 10 players', '', 'mumid10', P, ME, []],
  ['mu24-third', G, 'The third call', 'Two watches turned down: Noah’s sails without a vote (brass).', 'muthird', P, ME, []],
  ['mu25-third-me', G, 'The third call: I am captain', '', 'muthirdme', P, ME, []],
  ['mu26-mid-open', G, 'Mid-game: my card held', '', 'mumid', P, ME, [peek, 'WAIT:200']],
  ['mu27-log-all', G, 'Every call (tap the log)', 'The log keeps one row per sailed leg plus the leg in hand; a tap shows every call over the table.', 'mumid', P, ME, [click('[data-act=mu-log]'), 'WAIT:200']],
  ['mu29-leg5-10', G, 'Leg 5, 10 players: five log rows', 'Four sailed legs and a turned-down call: the log goes dense and keeps them all; the table keeps its size.', 'muleg5', P, ME, []],
  ['mu28-left', G, 'A player left', 'Noah’s seat stays, struck, with “left”.', 'muleft', P, ME, []],
  ['mu40-end-crew', GE, 'Home port', 'Roles turn over one by one, mutineers last with a stamp; whispers on the rows; the crossing (who sailed, who said Aye, mutineers ringed); the deciding leg; highlights. The harbour lights come on one by one.', 'muendcrew', P, ME, ['WAIT:400']],
  ['mu41-end-mut-10', GE, 'Mutiny! (10 players)', 'The flag runs up the mast.', 'muendmut', P, ME, ['WAIT:400']],
  ['mu42-end-5', GE, 'Mutiny! (5 players)', '', 'muend5', P, ME, ['WAIT:400']],
  // the big screen
  ['mu50-tv-deal', GT, 'The deal', '', 'mudeal', T, TV, []],
  ['mu51-tv-pick', GT, 'Erik picks the watch', '', 'mupick', T, TV, []],
  ['mu52-tv-vote', GT, 'The vote', '', 'muvote', T, TV, []],
  ['mu53-tv-votes', GT, 'The votes turn over', '', 'muvotes', T, TV, []],
  ['mu54-tv-sail', GT, 'The watch on deck', '', 'musailother', T, TV, []],
  ['mu55-tv-flip', GT, 'The flip', '', 'muflip', T, TV, []],
  ['mu56-tv-flip-done', GT, 'Leg lost', '', 'muflipdone', T, TV, []],
  ['mu57-tv-mid-10', GT, 'Leg 3, 10 players', '', 'mumid10', T, TV, []],
  ['mu59-tv-leg5-10', GT, 'Leg 5, 10 players', '', 'muleg5', T, TV, []],
  ['mu58-tv-third', GT, 'The third call', '', 'muthird', T, TV, []],
  ['mu60-tv-end-crew', GT, 'Home port', '', 'muendcrew', T, TV, ['WAIT:400']],
  ['mu61-tv-end-mut-10', GT, 'Mutiny! (10 players)', '', 'muendmut', T, TV, ['WAIT:400']]
];
