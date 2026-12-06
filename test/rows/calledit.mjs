// Called It! shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'Called It! — phone', GT = 'Called It! — big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
// lift the first bright card that is not already lifted
const lift = `(() => { const e = document.querySelector('.ci-hand [data-act=ci-card]:not(.up)'); if (!e) throw new Error('no legal card'); e.click(); })()`;
export default [
  ['ci01-lobby', G, 'Waiting room set to Called It!', 'The table line (rounds and peak cards for this many players), length and the two clocks.', 'cilobby', P, ME, [opts]],
  ['ci02-lobby-7', G, 'Waiting room: 7 players, long game', '', 'cilobby7', P, ME, [opts]],
  ['ci03-rules', G, 'Rules', 'The rules sheet from the Rules pill: the deck, a trick example on its own row.', 'cicall', P, ME, [click('[data-act=ci-guide]'), 'WAIT:300']],
  ['ci04-deal', G, 'Deal: round 4, 4 cards', 'The trump card in the status line; the hand arrives.', 'cideal', P, ME, []],
  ['ci05-call', G, 'Call: the picker', 'Number chips 0..n above the hand; Call wears the clock (at zero the engine calls for you). Seats show ✓ / ?.', 'cicall', P, ME, []],
  ['ci06-call-pick', G, 'Call: a number picked', 'The chip shows the pick (sent as a lean: the clock uses it at zero); Call lights up.', 'cicallpick', P, ME, []],
  ['ci07-called', G, 'Called, waiting', 'My call on my seat, the chips locked; the wait slot names who is left, with the chip.', 'cicalled', P, ME, []],
  ['ci08-call-beat', G, 'Every call is in', 'The engine beat: every ✓ on screen before the flip.', 'cicallbeat', P, ME, []],
  ['ci09-reveal', G, 'Reveal: too many called', 'The calls flip together; the plate says someone will miss.', 'cireveal', P, ME, ['WAIT:200']],
  ['ci10-reveal-under', G, 'Reveal: tricks nobody wants', '', 'cirevealunder', P, ME, ['WAIT:200']],
  ['ci11-lead', G, 'My lead', 'Every card bright; the help line says any card; Play waits for a lift.', 'cilead', P, ME, []],
  ['ci12-follow', G, 'Follow suit', 'Only the led suit is bright; the help line names the suit.', 'cifollow', P, ME, []],
  ['ci13-follow-lift', G, 'Follow suit: a card lifted', 'The lifted card rises with a ring; Play lights up (tap the card again to play it).', 'cifollow', P, ME, [lift, 'WAIT:250']],
  ['ci14-free', G, 'Void: play anything, a trump wins it', '', 'cifree', P, ME, []],
  ['ci15-wait', G, 'Someone else is playing', 'The seat on turn is ringed; the wait slot names them and wears the chip.', 'ciwait', P, ME, []],
  ['ci16-trick', G, 'A trick is won', 'The engine beat: the winning card ringed, the winner named in the wait slot.', 'citrick', P, ME, []],
  ['ci17b-over', G, 'Over! on the seat', 'The last card of a trick puts its winner one past the call: the sticker pops on their seat.', 'ciover', P, ME, ['window.__fake.act(window.__ciNext.name, window.__ciNext.move)', 'WAIT:420']],
  ['ci18-last', G, 'The last trick, one card left', 'A forced play is lifted for you: Play is ready.', 'cilast', P, ME, []],
  ['ci19-score', G, 'Round result', 'CALLED IT! stamps land, points pop, a snapped streak cracks; Next wears the clock.', 'ciscore', P, ME, ['WAIT:1200']],
  ['ci20-score-end', G, 'Round result, settled', 'Rows slid into the new ranking; totals ticked.', 'ciscoreend', P, ME, ['WAIT:300']],
  ['ci21-score-wait', G, 'Round result: waiting for the others', '', 'ciscorewait', P, ME, ['WAIT:300']],
  ['ci22-end', G, 'The end', 'The winner, the ranking with hits, the per-round chart, the story; Back to room + Play again.', 'ciend', P, ME, ['WAIT:300']],
  ['ci23-7-call', G, '7 players: the call', 'Long names; the oval at its fullest.', 'ci7call', P, ME, []],
  ['ci24-7-play', G, '7 players: follow suit', '', 'ci7play', P, ME, []],
  ['ci25-7-wait', G, '7 players: six cards on the table', '', 'ci7wait', P, ME, []],
  ['ci26-7-score', G, '7 players: round result', '', 'ci7score', P, ME, ['WAIT:300']],
  ['ci27-7-end', G, '7 players: the end', '', 'ci7end', P, ME, ['WAIT:300']],
  ['ci28-peak-call', G, 'Long game peak: 7 cards, call', '', 'cipeakcall', P, ME, []],
  ['ci29-peak-play', G, 'Long game peak: 7 cards in hand', '', 'cipeak', P, ME, []],
  ['ci30-3-call', G, '3 players: the call', '', 'ci3call', P, ME, []],
  ['ci31-3-play', G, '3 players: play', '', 'ci3play', P, ME, []],
  ['ci32-noclock', G, 'Clocks off', 'No chip anywhere; Play without a ring.', 'cioffclock', P, ME, []],
  // the big screen
  ['ci50-tv-deal', GT, 'Deal', '', 'cideal', T, TV, []],
  ['ci51-tv-call', GT, 'Call', 'Seats tick as calls come in; the plate: Calls lock · n/m in.', 'cicall', T, TV, []],
  ['ci52-tv-reveal', GT, 'Reveal', 'The calls flip; the gauge: calls against tricks.', 'cireveal', T, TV, ['WAIT:200']],
  ['ci53-tv-play', GT, 'Play', 'The trick in the middle, the live meter and gauge, the plate names who is playing.', 'ciwait', T, TV, []],
  ['ci54-tv-trick', GT, 'A trick is won', '', 'citrick', T, TV, []],
  ['ci54b-tv-over', GT, 'Over! on the seat', '', 'ciover', T, TV, ['window.__fake.act(window.__ciNext.name, window.__ciNext.move)', 'WAIT:420']],
  ['ci55-tv-score', GT, 'Round result', '', 'ciscore', T, TV, ['WAIT:1200']],
  ['ci56-tv-score-end', GT, 'Round result, settled', '', 'ciscoreend', T, TV, ['WAIT:300']],
  ['ci57-tv-end', GT, 'The end', '', 'ciend', T, TV, ['WAIT:300']],
  ['ci58-tv-7-play', GT, '7 players: six cards on the table', '', 'ci7wait', T, TV, []],
  ['ci59-tv-7-score', GT, '7 players: round result', '', 'ci7score', T, TV, ['WAIT:300']],
  ['ci60-tv-7-end', GT, '7 players: the end', '', 'ci7end', T, TV, ['WAIT:300']],
  ['ci61-tv-3-play', GT, '3 players: play', '', 'ci3play', T, TV, []]
];
