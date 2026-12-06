// Moon Dash shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO';
const G = 'Moon Dash — phone', GE = 'Moon Dash — the end', GT = 'Moon Dash — big screen';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const splash = `window.MoonDashUI.tvEvents([{ type: 'flip', seq: 99999, count: 3, flips: [{ who: 'Amara', k: 'n', v: 6, res: 'fizz', forced: true, by: ['Erik'] }], coasts: [], jinx: { Erik: 'Amara' } }], { players: [] }, false)`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
export default [
  ['md01-lobby', G, 'Waiting room set to Moon Dash', 'The Moon (250 / 400 / 550) and the count clock (6 / 10 / 15 s / off).', 'mdlobby', P, ME, [opts]],
  ['md02-lobby-8', G, 'Eight seated, the Moon at 550, no clock', '', 'mdlobby8', P, ME, [opts]],
  ['md03-rules', G, 'Rules', 'The cover, four lines, a fizzle as the cells look in play, the gremlin, the three specials, the crate.', 'mdcount', P, ME, [click('[data-act=md-guide]'), 'WAIT:300']],
  ['md04-lift', G, 'Liftoff: every rocket’s first cell', '', 'mdlift', P, ME, ['WAIT:300']],
  ['md05-lift-air', G, 'Liftoff, the cells in the air', '', 'mdliftair', P, ME, []],
  ['md06-count', G, 'Count 3: burn or coast?', 'Three cells; my fizzle odds; Coast wears the clock. Lukas coasted, Erik fizzled (a gremlin), Amara holds a Parachute, Mateo a Slingshot.', 'mdcount', P, ME, []],
  ['md07-count-3', G, 'Three players', '', 'mdcount3', P, ME, []],
  ['md08-count-8', G, 'Eight players', 'Seven lanes.', 'mdcount8', P, ME, []],
  ['md09-count-2', G, 'Two players', '', 'mdcount2', P, ME, []],
  ['md10-locked', G, 'Burn locked: waiting for the rest', 'Amara’s tick shows; nobody sees what she picked.', 'mdlocked', P, ME, []],
  ['md11-lock', G, 'Everyone’s in', 'The lock beat: every tick, then the reveal.', 'mdlock', P, ME, []],
  ['md12-air', G, 'The reveal: cells in the air', 'Amara’s forced cell outlined.', 'mdair', P, ME, []],
  ['md13-reveal', G, 'The reveal: a 4 for me, Gotcha on Amara', 'Erik jinxed Amara as she coasted; her forced cell was a second 6.', 'mdreveal', P, ME, ['WAIT:300']],
  ['md14-fizz', G, 'My fizzle: a second 11', '', 'mdfizz', P, ME, ['WAIT:300']],
  ['md15-gotme', G, 'Jinxed as I coast: Gotcha on me', '', 'mdgotme', P, ME, ['WAIT:300']],
  ['md16-whiff', G, 'Erik’s jinx misses: Mateo burned anyway', '', 'mdwhiff', P, ME, ['WAIT:300']],
  ['md17-chute', G, 'My Parachute keeps half', '', 'mdchute', P, ME, ['WAIT:300']],
  ['md18-boost', G, 'A Booster for me, a Slingshot for Mateo', '', 'mdboost', P, ME, ['WAIT:300']],
  ['md19-coasted', G, 'I coasted: watch the rest', '', 'mdcoasted', P, ME, []],
  ['md20-grem', G, 'Gremlin: jinx a rocket, or wait', 'Flying lanes pulse; Jinx is off until one is picked; Wait wears the clock.', 'mdgrem', P, ME, []],
  ['md21-grem-sel', G, 'Gremlin: Amara picked', '', 'mdgrem', P, ME, [click('[data-act=md-tap][data-n="Amara"]'), 'WAIT:200']],
  ['md22-grem-8', G, 'Gremlin, eight players', '', 'mdgrem8', P, ME, []],
  ['md23-grem-locked', G, 'Jinx on Amara: waiting', '', 'mdgremjx', P, ME, []],
  ['md24-spent', G, 'Jinx spent (a Gotcha earned)', '', 'mdspent', P, ME, []],
  ['md25-left', G, 'A player left', 'Mateo’s lane stays, "Left".', 'mdleft', P, ME, []],
  ['md30-result', G, 'Launch 3 scored', 'Rows by total, the launch’s gain growing on the bar, the Moon line, the story: best coast, Gotcha, fizzles.', 'mdresult', P, ME, ['WAIT:900']],
  ['md31-result-ready', G, 'Ready: waiting for the rest', '', 'mdresultready', P, ME, ['WAIT:900']],
  ['md32-result-tuck', G, 'The result tucked away (tap)', 'The lanes as the launch ended.', 'mdresult', P, ME, [click('.md-res'), 'WAIT:200']],
  ['md33-result-8', G, 'Launch scored, eight players', '', 'mdresult8', P, ME, ['WAIT:900']],
  ['md34-tie', G, 'A tie past the Moon', 'One more launch.', 'mdtie', P, ME, ['WAIT:900']],
  ['md40-end', GE, 'I reach the Moon', '', 'mdend', P, ME, ['WAIT:600']],
  ['md41-end-lost', GE, 'Mateo wins', '', 'mdendlost', P, ME, ['WAIT:600']],
  ['md42-end-8', GE, 'Eight players', '', 'mdend8', P, ME, ['WAIT:600']],
  ['md43-end-2', GE, 'Two players', '', 'mdend2', P, ME, ['WAIT:600']],
  // the big screen
  ['md50-tv-lift', GT, 'Liftoff', '', 'mdlift', T, TV, ['WAIT:300']],
  ['md51-tv-count', GT, 'Count 3', 'The clock plate counts who is in.', 'mdcount', T, TV, []],
  ['md52-tv-count-8', GT, 'Eight players', '', 'mdcount8', T, TV, []],
  ['md53-tv-count-2', GT, 'Two players', '', 'mdcount2', T, TV, []],
  ['md54-tv-count-3', GT, 'Three players', '', 'mdcount3', T, TV, []],
  ['md55-tv-locked', GT, 'Ticks', '', 'mdlocked', T, TV, []],
  ['md56-tv-reveal', GT, 'Gotcha on Amara', '', 'mdreveal', T, TV, ['WAIT:300']],
  ['md57-tv-fizz', GT, 'A fizzle', '', 'mdfizz', T, TV, ['WAIT:300']],
  ['md58-tv-result', GT, 'Launch scored', '', 'mdresult', T, TV, ['WAIT:900']],
  ['md59-tv-result-8', GT, 'Launch scored, eight players', '', 'mdresult8', T, TV, ['WAIT:900']],
  ['md60-tv-end', GT, 'The end', '', 'mdend', T, TV, ['WAIT:600']],
  ['md61-tv-end-8', GT, 'The end, eight players', '', 'mdend8', T, TV, ['WAIT:600']],
  // the Gotcha splash fires on a live event only: the step hands the TV a forced fizzle (Erik jinxed Amara) after the scene loads
  ['md62-tv-splash', GT, 'The Gotcha splash', 'The rare brag moment: a splash over the whole screen, one line per victim.', 'mdreveal', T, TV, [splash, 'WAIT:900']]
];
