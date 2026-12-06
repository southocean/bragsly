// Pass the Pencil shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
// Run once at 390 × 760 (default) and again with PHW=390 PHH=650 (the short phone).
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO', LONG = ME + '&lang=xx-long';
const G = 'Pass the Pencil — phone', GR = 'Pass the Pencil — the reveal', GE = 'Pass the Pencil — the end', GT = 'Pass the Pencil — big screen', GL = 'Pass the Pencil — long language';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
const type = txt => `(() => { const t = document.getElementById('pn-txt'); if (!t) throw new Error('missing #pn-txt'); t.value = ${JSON.stringify(txt)}; t.dispatchEvent(new Event('input', { bubbles: true })); })()`;
const idea = click('[data-act=pn-idea][data-i="1"]');
const guide = click('[data-act=pn-guide]');
export default [
  ['pen01-lobby', G, 'Waiting room set to Pass the Pencil', 'Dares (off / some / all), draw and guess clocks, book length.', 'pnlobby', P, ME, [opts]],
  ['pen02-lobby-10', G, 'Waiting room: 10 players, all dares, short books', '', 'pnlobby10', P, ME, [opts]],
  ['pen03-rules', G, 'Rules', 'The cover, the chain, the eight dares, stars.', 'pndraw', P, ME, [guide, 'WAIT:300']],
  ['pen04-write', G, 'Page 1: write something to draw', 'My own sketchbook, lined; three ideas under it.', 'pnwrite', P, ME, []],
  ['pen05-write-idea', G, 'Page 1: an idea picked', 'The chip fills the page; it can still be edited.', 'pnwrite', P, ME, [idea, 'WAIT:200']],
  ['pen06-write-sent', G, 'Page 1: sent, waiting', 'My page, sent; faces tick as pages come in.', 'pnwritesent', P, ME, []],
  ['pen07-draw', G, 'Page 2: draw it', 'The slip I was handed taped above a square pad; seven colours, the eraser, the brush.', 'pndraw', P, ME, []],
  ['pen08-draw-drawn', G, 'Page 2: part drawn', 'The draft comes back after a reload.', 'pndrawn', P, ME, ['WAIT:300']],
  ['pen09-draw-sent', G, 'Page 2: sent', '', 'pndrawsent', P, ME, ['WAIT:300']],
  ['pen10-guess', G, 'Page 3: what is this?', 'The drawing I was handed; my guess under it.', 'pnguess', P, ME, ['WAIT:300']],
  ['pen11-guess-typed', G, 'Page 3: a guess typed', '', 'pnguess', P, ME, [type('A snowman melting on a beach'), 'WAIT:300']],
  ['pen15-guess-rerender', G, 'Page 3: the drawing stays through a re-render', 'Someone else sends: the screen re-renders, the drawing must stay.', 'pnguess', P, ME, [type('A snowman'), 'window.__fake.broadcast()', 'WAIT:400']],
  ['pen12-guess-sent', G, 'Page 3: sent, one left', '', 'pnguesssent', P, ME, []],
  ['pen13-beat', G, 'The pass', 'Everyone is in: the books slide on.', 'pnbeat', P, ME, []],
  ['pen14-left', G, 'A player left', 'Mateo’s face greys out; the pencil fairy does his pages.', 'pnleft', P, ME, ['WAIT:300']],
  ['pen20-dare-oneline', G, 'Dare: one line', '', 'pndareoneline', P, ME, []],
  ['pen21-dare-five', G, 'Dare: five strokes (3 used)', 'The counter on the stamp.', 'pndarefive', P, ME, ['WAIT:300']],
  ['pen22-dare-mono', G, 'Dare: one colour', 'The colours grey out.', 'pndaremono', P, ME, []],
  ['pen23-dare-fat', G, 'Dare: the fat brush', 'The brush button greys out.', 'pndarefat', P, ME, []],
  ['pen24-dare-tiny', G, 'Dare: tiny', 'The dashed box in the middle.', 'pndaretiny', P, ME, []],
  ['pen25-dare-upside', G, 'Dare: upside down', 'The slip is upside down.', 'pndareupside', P, ME, []],
  ['pen26-dare-blind', G, 'Dare: blind', 'Each stroke fades as it is drawn.', 'pndareblind', P, ME, []],
  ['pen27-dare-lefty', G, 'Dare: wrong hand', '', 'pndarelefty', P, ME, []],
  // the reveal
  ['pen30-rv-cover', GR, 'Lukas’s sketchbook: the cover', '', 'pnrvcover', P, ME, []],
  ['pen31-rv-text', GR, 'Page 1: Lukas wrote', 'The strip of pages above; Star / Lukas presents.', 'pnrvtext', P, ME, []],
  ['pen32-rv-draw', GR, 'Page 2: the drawing', '', 'pnrvdraw', P, ME, ['WAIT:400']],
  ['pen33-rv-guess-starred', GR, 'Page 3, I starred page 2', 'The starred thumb in the strip.', 'pnrvguess', P, ME, ['WAIT:400']],
  ['pen34-rv-dare', GR, 'Page 4: a drawing with its dare stamp', '', 'pnrvdare', P, ME, ['WAIT:400']],
  ['pen35-rv-replay', GR, 'Page 4: the drawing replaying', '', 'pnrvreplay', P, ME, ['WAIT:100']],
  ['pen36-rv-sum', GR, 'The summary', 'First and last page; star counts on the thumbs.', 'pnrvsum', P, ME, ['WAIT:400']],
  ['pen37-rv-full', GR, 'Full circle!', '', 'pnrvfull', P, ME, ['WAIT:400']],
  ['pen38-rv-me', GR, 'My book: I present', 'Next wears the clock; Star.', 'pnrvme', P, ME, ['WAIT:400']],
  ['pen39-rv-me-sum', GR, 'My book: the summary (full circle)', '', 'pnrvmesum', P, ME, ['WAIT:400']],
  ['pen3a-rv-auto', GR, 'A page the pencil fairy filled', '', 'pnrvauto', P, ME, ['WAIT:400']],
  ['pen3b-rv-rerender', GR, 'A star from someone else re-renders the page', 'The drawing stays.', 'pnrvdraw', P, ME, ['WAIT:300', "window.__fake.act('Chloé', { type: 'star', k: 0 })", 'WAIT:400']],
  // the end
  ['pen40-end', GE, 'The end', 'The winner, best drawing and best guess, full circles, the ranking, the album.', 'pnend', P, ME, ['WAIT:500']],
  ['pen41-end-book', GE, 'The album: one book leafed through', '', 'pnend', P, ME, [click('[data-act=pn-book][data-i="0"]'), 'WAIT:500']],
  ['pen42-end-3', GE, 'The end: 3 players', '', 'pnend3', P, ME, ['WAIT:500']],
  ['pen43-end-10', GE, 'The end: 10 players', '', 'pnend10', P, ME, ['WAIT:500']],
  ['pen44-end-rerender', GE, 'The end after a re-render', 'Highlights and album drawings stay.', 'pnend', P, ME, ['WAIT:300', 'window.__fake.broadcast()', 'WAIT:400']],
  // the big screen
  ['pen50-tv-write', GT, 'Page 1: the table from above', 'A sketchbook in front of every player; ✓ when the page is in.', 'pnwrite', T, TV, []],
  ['pen51-tv-draw', GT, 'Page 2: drawing', '', 'pndrawsent', T, TV, []],
  ['pen52-tv-draw-3', GT, '3 players', '', 'pndraw3', T, TV, []],
  ['pen53-tv-draw-10', GT, '10 players', '', 'pndraw10', T, TV, []],
  ['pen54-tv-beat', GT, 'The pass', '', 'pnbeat', T, TV, []],
  ['pen55-tv-cover', GT, 'The reveal: Lukas’s sketchbook', '', 'pnrvcover', T, TV, []],
  ['pen56-tv-text', GT, 'Page 1', '', 'pnrvtext', T, TV, ['WAIT:300']],
  ['pen57-tv-draw', GT, 'Page 2: the drawing on the spread', '', 'pnrvdraw', T, TV, ['WAIT:400']],
  ['pen58-tv-dare', GT, 'Page 4: the dare stamp', '', 'pnrvdare', T, TV, ['WAIT:400']],
  ['pen59-tv-replay', GT, 'Page 4: replaying', '', 'pnrvreplay', T, TV, ['WAIT:100']],
  ['pen5a-tv-sum', GT, 'The summary', '', 'pnrvsum', T, TV, ['WAIT:400']],
  ['pen5b-tv-full', GT, 'Full circle!', '', 'pnrvfull', T, TV, ['WAIT:400']],
  ['pen5c-tv-end', GT, 'The end', '', 'pnend', T, TV, ['WAIT:500']],
  ['pen5d-tv-end-10', GT, 'The end: 10 players', '', 'pnend10', T, TV, ['WAIT:500']],
  // the long language (every string stretched)
  ['pen60-long-write', GL, 'Page 1', '', 'pnwrite', P, LONG, [idea, 'WAIT:200']],
  ['pen61-long-draw', GL, 'Draw, with a dare', '', 'pndarefive', P, LONG, ['WAIT:300']],
  ['pen62-long-guess', GL, 'Guess', '', 'pnguess', P, LONG, ['WAIT:300']],
  ['pen63-long-wait', GL, 'Sent, waiting', '', 'pnguesssent', P, LONG, []],
  ['pen64-long-rv', GL, 'The reveal', '', 'pnrvguess', P, LONG, ['WAIT:400']],
  ['pen65-long-sum', GL, 'Full circle', '', 'pnrvfull', P, LONG, ['WAIT:400']],
  ['pen66-long-end', GL, 'The end', '', 'pnend', P, LONG, ['WAIT:500']],
  ['pen67-long-rules', GL, 'Rules', '', 'pndraw', P, LONG, [guide, 'WAIT:300']],
  ['pen68-long-tv', GL, 'Big screen: the reveal', '', 'pnrvdare', T, TV + '&lang=xx-long', ['WAIT:400']]
];
