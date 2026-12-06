// Going Gone shots (ONLY='^gg'): [file, group, title, note, scene, 'phone'|'tv', extra, steps]. Scenes: test/scenes/going.js.
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'Going Gone — phone', G7 = 'Going Gone — phone, 3 to 7 players', GT = 'Going Gone — big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
const GO = 'window.__ggGo()';
export default [
  ['gg01-lobby', G, 'Waiting room set to Going Gone', 'The table line (players, coins each, the catalogue), the turn clock and the peek.', 'gglobby', P, ME, [opts]],
  ['gg02-rules', G, 'Rules', 'Four rule lines, a set folded (20 21 22 = 20), a bridge (20 + 22, then 21), the peek, Compliments.', 'ggmine', P, ME, [click('[data-act=gg-guide]'), 'WAIT:300']],
  ['gg03-deal', G, 'The first lot comes up', 'The lot rises onto the plinth; the wait slot says who opens the bidding.', 'ggdeal', P, ME, ['WAIT:200']],
  ['gg04-wait', G, 'Someone else’s turn', 'Erik is bidding: his seat is lit; the status says the lot and its coins; every seat has its colour edge, matching its lots in the catalogue strip.', 'ggwait', P, ME, []],
  ['gg05-mine', G, 'My turn: a costly lot', 'The peek on the lot’s foot (its points less the two coins on it); No bid wears the clock ring; Compliments is the third slot.', 'ggmine', P, ME, []],
  ['gg06-fits', G, 'My turn: the lot fits my set', 'A ghost card shows where the lot joins my two-card set; the peek says free.', 'ggfits', P, ME, []],
  ['gg07-bridge', G, 'My turn: the lot joins two sets', 'The lot fills the gap between two of my sets: the peek is green (the two sets fold into one).', 'ggbridge', P, ME, []],
  ['gg08-broke', G, 'My purse is empty', 'No bid dims; Take it wears the ring (the clock takes it at zero); my spent Compliments keeps its slot.', 'ggbroke', P, ME, []],
  ['gg09-urgent', G, 'The last 5 seconds', 'The chip turns red and says what zero does.', 'ggurgent', P, ME, ['WAIT:300']],
  ['gg10-pick', G, 'Compliments: pick a seat', 'Each seat shows what the lot (coins counted) would do to them; Back (with the clock, labelled) / Send.', 'ggmine', P, ME, [click('[data-act=gg-gift]'), 'WAIT:200']],
  ['gg11-picked', G, 'Compliments: Erik picked', 'The seat lights; the confirm says Send to Erik.', 'ggmine', P, ME, [click('[data-act=gg-gift]'), 'WAIT:150', click('[data-act=gg-to][data-to="Erik"]'), 'WAIT:200']],
  ['gg12-lap', G, 'Round the room', 'The pot went all the way round: a fat heap of coins.', 'gglap', P, ME, []],
  ['gg13-take', G, 'Lukas takes it', 'Gone! The lot and its coins fly to Lukas.', 'ggtake', P, ME, [GO, 'WAIT:300']],
  ['gg14-took', G, 'After a take', 'The block is empty for a beat; the wait slot says Amara faces the next lot; the new lot lands in her sets.', 'ggtook', P, ME, []],
  ['gg15-gift', G, 'With compliments, to me', 'Lukas sends me lot 33: the big banner (stamp, Lukas → 33 → You), the lot flies to my zone, the red edge.', 'gggift', P, ME, [GO, 'WAIT:450']],
  ['gg16-giftland', G, 'The gift has landed', '33 sits in my sets; the next lot is mine to face.', 'gggift', P, ME, [GO, 'WAIT:2600']],
  ['gg17-noclock', G, 'No clock', 'Turn time off: no ring.', 'ggnoclock', P, ME, []],
  ['gg18-nohint', G, 'Peek off', 'No peek on the lot.', 'ggnohint', P, ME, []],
  ['gg19-left', G, 'A player left', 'Mateo’s seat greys out with a Left · house bids pill.', 'ggleft', P, ME, []],
  ['gg20-end', G, 'The end', 'The final bill: the story line, each row folds its sets, then the purse opens, then the bill; the whole catalogue with the withdrawn lots struck; the highlights.', 'ggend', P, ME, ['WAIT:3600']],
  // 3 to 7 players
  ['gg30-lobby7', G7, 'Waiting room: 7 players', '', 'gglobby7', P, ME, [opts]],
  ['gg31-7-wait', G7, '7 players: someone else’s turn', 'Six seats in three rows of two.', 'gg7wait', P, ME, []],
  ['gg32-7-mine', G7, '7 players: my turn', '', 'gg7mine', P, ME, []],
  ['gg33-7-pick', G7, '7 players: Compliments', '', 'gg7mine', P, ME, [click('[data-act=gg-gift]'), 'WAIT:200']],
  ['gg34-7-end', G7, '7 players: the end', '', 'ggend7', P, ME, ['WAIT:4000']],
  ['gg35-3-mine', G7, '3 players: my turn', 'Two seats, full width.', 'gg3mine', P, ME, []],
  ['gg36-3-wait', G7, '3 players: late in the sale', '', 'gg3wait', P, ME, []],
  ['gg37-3-end', G7, '3 players: the end', '', 'ggend3', P, ME, ['WAIT:3000']],
  ['gg38-4-late', G7, '4 players: late, many lots', 'My zone with a long row of sets.', 'gg4late', P, ME, []],
  // the big screen
  ['gg50-tv-deal', GT, 'The first lot comes up', '', 'ggdeal', T, TV, ['WAIT:200']],
  ['gg51-tv-wait', GT, 'Erik to bid', 'The salon: the lot big on the plinth with its pot, seats top and bottom, the catalogue strip, the clock plate.', 'ggwait', T, TV, []],
  ['gg52-tv-lap', GT, 'Round the room', '', 'gglap', T, TV, []],
  ['gg53-tv-take', GT, 'Lukas takes it', '', 'ggtake', T, TV, [GO, 'WAIT:300']],
  ['gg54-tv-gift', GT, 'With compliments', 'Lukas sends lot 33 to Sofia: the stamp, the flight, the jolt.', 'gggift', T, TV, [GO, 'WAIT:450']],
  ['gg55-tv-giftbeat', GT, 'After the compliments', '', 'gggiftbeat', T, TV, []],
  ['gg56-tv-7', GT, '7 players', '', 'gg7wait', T, TV, []],
  ['gg57-tv-3', GT, '3 players', '', 'gg3wait', T, TV, []],
  ['gg58-tv-left', GT, 'A player left', '', 'ggleft', T, TV, []],
  ['gg60-tv-end', GT, 'The end', '', 'ggend', T, TV, ['WAIT:4200']],
  ['gg61-tv-end7', GT, 'The end: 7 players', '', 'ggend7', T, TV, ['WAIT:5000']],
  ['gg62-tv-lobby', GT, 'Waiting room on the big screen', '', 'gglobby', T, TV, []]
];
