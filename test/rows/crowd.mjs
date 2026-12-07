// Crowd Pleaser shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
// Run the phone rows at PHH=650 and PHH=760 (both are the worst-case phones); the TV rows at the default 1600 × 900.
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO', LONG = ME + '&lang=xx-long';
const G = 'Crowd Pleaser — phone', GE = 'Crowd Pleaser — the end', GT = 'Crowd Pleaser — big screen', GL = 'Crowd Pleaser — long locale', GN = 'Crowd Pleaser — no big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
const chip = n => click(`[data-act=cp-chip][data-n="${n}"]`);
export default [
  ['cp01-lobby', G, 'Waiting room set to Crowd Pleaser', 'Turn time (15 / 20 / 30 s / off) and Length (Full / Short show).', 'cplobby', P, ME, [opts]],
  ['cp02-lobby-8', G, 'Waiting room: 8 players', '', 'cplobby8', P, ME, [opts]],
  ['cp03-rules', G, 'Rules', 'The cover, Stroll and Dash, claiming and tipping, drowning out, the Station and the Fountain.', 'cpturnme', P, ME, [click('[data-act=cp-guide]'), 'WAIT:300']],
  ['cp04-first', G, 'The first turn (mine)', 'Everyone leaves the Station. Both reaches lit: brass dots (Stroll), green rings (Dash).', 'cpfirst', P, ME, []],
  ['cp05-turn-me', G, 'Mid-game: my turn', 'The two dice sit in the centre stage; the buttons are Stroll and Dash with the clock on Stroll.', 'cpturnme', P, ME, []],
  ['cp06-turn-me-8', G, 'Mid-game: my turn, 8 players', 'Every rival is on the one row; all eight tokens on the ring.', 'cpturnme8', P, ME, []],
  ['cp07-turn-other', G, 'Amara’s turn', '', 'cpturnother', P, ME, []],
  ['cp08-turn-next', G, 'Erik’s turn, mine next', '', 'cpturnnext', P, ME, []],
  ['cp09-hop', G, 'The busker is hopping', 'The card has not read yet; the chosen die shows its number.', 'cphop', P, ME, []],
  ['cp10-claim', G, 'A free pitch: Claim or Walk on', 'The price is on the landing card, not in the button.', 'cpclaim', P, ME, []],
  ['cp11-claim-8', G, 'A free pitch, 8 players', '', 'cpclaim8', P, ME, []],
  ['cp12-crowd', G, 'My own pitch: draw a crowd', '', 'cpcrowd', P, ME, []],
  ['cp13-tip', G, 'A rival’s pitch: I tip', '', 'cptip', P, ME, []],
  ['cp14-bump', G, 'Drowned out', 'Landed right on Lukas: he steps back 3.', 'cpbump', P, ME, []],
  ['cp15-card', G, 'Word on the street', '', 'cpcard', P, ME, []],
  ['cp16-fountain', G, 'The Fountain', '', 'cpfountain', P, ME, []],
  ['cp17-swap', G, 'Swap spots: tap a rival', 'The rivals’ chips are lit.', 'cpswap', P, ME, []],
  ['cp18-swap-sel', G, 'Swap spots: a rival chosen', '', 'cpswapsel', P, ME, [chip('Amara'), 'WAIT:200']],
  ['cp19-lit', G, 'A busker’s pitches lit', 'Tap a chip and their pitches ring on the board.', 'cpturnme', P, ME, [chip('Lukas'), 'WAIT:200']],
  ['cp20-last', G, 'Last call', 'The track turns brick.', 'cplast', P, ME, []],
  ['cp21-left', G, 'A player left', '', 'cpleft', P, ME, []],
  ['cp40-end', GE, 'Sundown or last call', 'The winner, the hats filling from the smallest to the biggest, highlights.', 'cpend', P, ME, ['WAIT:400']],
  ['cp41-end-8', GE, 'The end, 8 players', '', 'cpend8', P, ME, ['WAIT:400']],
  ['cp42-end-host', GE, 'Called off', '', 'cpendhost', P, ME, ['WAIT:400']],
  // real taps through the fake server: the events play (the hop, the stickers, the flights)
  ['cp22-act-stroll', G, 'After tapping Stroll', 'The die tumbles, the busker hops, the card flips.', 'cpturnme', P, ME, [click('[data-act=cp-pace][data-mode=stroll]'), 'WAIT:1100']],
  ['cp23-act-dash', G, 'After tapping Dash, mid-hop', '', 'cpturnme', P, ME, [click('[data-act=cp-pace][data-mode=dash]'), 'WAIT:700']],
  ['cp24-act-claim', G, 'After tapping Claim', 'A cap thumps onto the pitch.', 'cpclaim', P, ME, [click('[data-act=cp-claim]'), 'WAIT:900']],
  // the big screen
  ['cp50-tv-first', GT, 'The start', '', 'cpfirst', T, TV, []],
  ['cp51-tv-turn', GT, 'Mid-game', '', 'cpturnother', T, TV, []],
  ['cp52-tv-turn-8', GT, 'Mid-game, 8 players', '', 'cpturnme8', T, TV, []],
  ['cp53-tv-claim', GT, 'A free pitch', '', 'cpclaim', T, TV, []],
  ['cp54-tv-bump', GT, 'Drowned out', '', 'cpbump', T, TV, []],
  ['cp55-tv-card', GT, 'Word on the street', '', 'cpcard', T, TV, []],
  ['cp56-tv-end', GT, 'The end', '', 'cpend', T, TV, ['WAIT:400']],
  ['cp57-tv-end-8', GT, 'The end, 8 players', '', 'cpend8', T, TV, ['WAIT:400']],
  // the board is the table: no big screen in the room (a phone with the tv=1 flag off is the default here), the worst case
  ['cp60-notv-8', GN, 'No big screen: my turn, 8 players', 'The whole table on one phone.', 'cpturnme8', P, ME, []],
  ['cp61-notv-claim-8', GN, 'No big screen: a claim, 8 players', '', 'cpclaim8', P, ME, []],
  // the long locale (D13: 40% longer strings)
  ['cp70-long-lobby', GL, 'Waiting room', '', 'cplobby', P, LONG, [opts]],
  ['cp71-long-turn', GL, 'My turn', '', 'cpturnme', P, LONG, []],
  ['cp72-long-turn-8', GL, 'My turn, 8 players', '', 'cpturnme8', P, LONG, []],
  ['cp73-long-claim', GL, 'A free pitch', '', 'cpclaim', P, LONG, []],
  ['cp74-long-swap', GL, 'Swap spots', '', 'cpswapsel', P, LONG, [chip('Amara'), 'WAIT:200']],
  ['cp75-long-card', GL, 'Word on the street', '', 'cpcard', P, LONG, []],
  ['cp76-long-end', GL, 'The end, 8 players', '', 'cpend8', P, LONG, ['WAIT:400']],
  ['cp77-long-rules', GL, 'Rules', '', 'cpturnme', P, LONG, [click('[data-act=cp-guide]'), 'WAIT:300']]
];
