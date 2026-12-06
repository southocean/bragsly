// High Board shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'High Board — phone', GE = 'High Board — the end', GT = 'High Board — big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
export default [
  ['hb01-lobby', G, 'Waiting room set to High Board', 'Goal (100 / 150 / 180) and the turn clock (10 / 15 / 20 s / off).', 'hblobby', P, ME, [opts]],
  ['hb02-rules', G, 'Rules', 'The cover, four lines, a flop as the cards look in play, the four specials.', 'hbturn', P, ME, [click('[data-act=hb-guide]'), 'WAIT:300']],
  ['hb03-first', G, 'Round 1: my turn, nothing yet', 'Climb wears the clock (you must climb once); Dive is off.', 'hbfirst', P, ME, []],
  ['hb04-turn', G, 'Round 3: climb or dive?', 'Three rungs on my ladder; the flop odds; Dive wears the clock. Lukas dived, Erik flopped (his repeat 10 in coral), Amara holds a Ring, Mateo has the Twist.', 'hbturn', P, ME, []],
  ['hb05-turn-3', G, 'Three players', '', 'hbturn3', P, ME, []],
  ['hb06-turn-8', G, 'Eight players', 'Seven towers across.', 'hbturn8', P, ME, []],
  ['hb07-flip-air', G, 'The flip, in the air', 'The ladder does not change until the card lands.', 'hbflipair', P, ME, []],
  ['hb08-flip', G, 'The flip lands: a 4', '', 'hbflip', P, ME, []],
  ['hb09-flop', G, 'Belly flop: a second 11', 'The repeat in coral, the ladder greys, "Flop" for this round.', 'hbflop', P, ME, []],
  ['hb10-other', G, 'Amara climbing; I dived', '', 'hbother', P, ME, []],
  ['hb11-other-8', G, 'Mateo climbing, eight players', '', 'hbother8', P, ME, []],
  ['hb12-saved', G, 'Amara’s Ring catches a second 6', '', 'hbsaved', P, ME, []],
  ['hb13-top', G, 'Mateo reaches the top board', 'Six rungs: +12, the round ends for everyone.', 'hbtop', P, ME, []],
  ['hb14-pickme', G, 'I flipped a Whistle: who dives?', 'Climbers pulse; tap one, then the Whistle button (it wears the clock).', 'hbpickme', P, ME, []],
  ['hb15-pickme-sel', G, 'Whistle: Amara picked', '', 'hbpickme', P, ME, [click('[data-act=hb-tap][data-n="Amara"]'), 'WAIT:200']],
  ['hb16-pickme-8', G, 'Splash: who flips two? (eight players)', '', 'hbpickme8', P, ME, []],
  ['hb17-pick', G, 'Mateo blows the Whistle', '', 'hbpick', P, ME, []],
  ['hb18-whistle', G, 'The Whistle lands on Amara', '', 'hbwhistle', P, ME, []],
  ['hb19-splash', G, 'Mateo splashes me', 'Two cards in a row; my ladder outlined in blue.', 'hbsplash', P, ME, []],
  ['hb20-result', G, 'Round 3 scored', 'Rows by total, the round’s gain growing on the bar, Gold for the best dive, the goal line. Next round wears the clock.', 'hbresult', P, ME, ['WAIT:900']],
  ['hb21-result-ready', G, 'Ready: waiting for the rest', '', 'hbresultready', P, ME, ['WAIT:900']],
  ['hb22-result-tuck', G, 'The result tucked away (tap)', 'The towers as the round ended.', 'hbresult', P, ME, [click('.hb-res'), 'WAIT:200']],
  ['hb23-result-8', G, 'Round scored, eight players', '', 'hbresult8', P, ME, ['WAIT:900']],
  ['hb24-tie', G, 'A tie at the top', 'Both past the goal: one more round.', 'hbtie', P, ME, ['WAIT:900']],
  ['hb25-left', G, 'A player left', 'Erik’s tower stays, "Left".', 'hbleft', P, ME, []],
  ['hb40-end', GE, 'I win', 'The swan, every round on the bars, highlights.', 'hbend', P, ME, ['WAIT:600']],
  ['hb41-end-lost', GE, 'Mateo wins', '', 'hbendlost', P, ME, ['WAIT:600']],
  ['hb42-end-8', GE, 'Eight players', '', 'hbend8', P, ME, ['WAIT:600']],
  ['hb43-end-2', GE, 'Two players', '', 'hbend2', P, ME, ['WAIT:600']],
  // the big screen
  ['hb50-tv-first', GT, 'Round 1', '', 'hbfirst', T, TV, []],
  ['hb51-tv-turn', GT, 'Round 3: Sofia climbs', '', 'hbturn', T, TV, []],
  ['hb52-tv-turn-8', GT, 'Eight players', '', 'hbturn8', T, TV, []],
  ['hb53-tv-flop', GT, 'Belly flop', '', 'hbflop', T, TV, []],
  ['hb54-tv-top', GT, 'Top board', '', 'hbtop', T, TV, []],
  ['hb55-tv-pick', GT, 'Mateo blows the Whistle', '', 'hbpick', T, TV, []],
  ['hb56-tv-splash', GT, 'Splash', '', 'hbsplash', T, TV, []],
  ['hb57-tv-result', GT, 'Round scored', '', 'hbresult', T, TV, ['WAIT:900']],
  ['hb58-tv-result-8', GT, 'Round scored, eight players', '', 'hbresult8', T, TV, ['WAIT:900']],
  ['hb59-tv-end', GT, 'The end', '', 'hbend', T, TV, ['WAIT:600']],
  ['hb60-tv-end-8', GT, 'The end, eight players', '', 'hbend8', T, TV, ['WAIT:600']]
];
