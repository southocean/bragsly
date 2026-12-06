// Who Goes Boo? shots: [file, group, title, note, scene, 'phone'|'tv', extra, steps]
const P = 'phone', T = 'tv', ME = '&room=DEMO&cid=c0', TV = '&host&code=DEMO', LONG = '&lang=xx-long';
const G = 'Who Goes Boo? — phone', GN = 'Who Goes Boo? — the night', GE = 'Who Goes Boo? — the end', GT = 'Who Goes Boo? — big screen', GL = 'Who Goes Boo? — long text';
const click = sel => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('missing ${sel}'); e.click(); })()`;
const opts = `document.querySelector('.pk-opts') && document.querySelector('.pk-opts').scrollIntoView({ block: 'center' })`;
const peek = click('[data-act=wb-peek]');
const room = i => click(`[data-act=wb-room][data-i="${i}"]`);
export default [
  ['wb01-lobby', G, 'Waiting room set to Who Goes Boo?', 'The move clock (20 / 30 / 45 s / off).', 'wblobby', P, ME, [opts]],
  ['wb02-rules', G, 'Rules', 'The cover, four lines, the four cursed objects, BOO, Salt and the Camera.', 'wbstart', P, ME, [click('[data-act=wb-guide]'), 'WAIT:300']],
  ['wb03-start', G, 'Round 1: everyone in the Hall', 'The rooms I can reach are ringed (dashed yellow); my own room dotted (stay). Go reads Stay until I pick; it wears the clock.', 'wbstart', P, ME, []],
  ['wb04-pick', G, 'I pick the Library', 'Picked room ringed solid; the status line says where; Go.', 'wbstart', P, ME, [room(6), 'WAIT:200']],
  ['wb05-start-8', G, 'Round 1: 8 players', 'Eight tokens in the Hall (two rows); two have locked in (✓).', 'wbstart8', P, ME, []],
  ['wb06-mid', G, 'A few rounds in', 'Six rooms open (cream, the candle pool), things in pockets (omens yellow), 9 o’clock: three hours to midnight.', 'wbmid', P, ME, []],
  ['wb07-mid-8', G, 'A few rounds in: 8 players', 'The pockets wrap to two rows.', 'wbmid8', P, ME, []],
  ['wb08-mid-3', G, 'A few rounds in: 3 players', '', 'wbmid3', P, ME, []],
  ['wb09-locked', G, 'Locked in: waiting', 'My pick stays ringed; the wait slot carries the clock.', 'wblocked', P, ME, []],
  ['wb10-move', G, 'The round plays out: everyone moves', 'Tokens slide at once.', 'wbmove', P, ME, []],
  ['wb11-found', G, 'I open the Wine Cellar: the Teeth', 'The caption: who opened what, what it is, and that the clock moves.', 'wbfound', P, ME, []],
  ['wb12-event', G, 'An event: the lights flicker', '', 'wbevent', P, ME, []],
  ['wb13-midnight', G, 'Midnight!', 'The midnight object names the haunt.', 'wbmidnight', P, ME, []],
  ['wb14-left', G, 'A player left', 'Chloé’s token fades; her pocket says “left”.', 'wbleft', P, ME, []],
  ['wb20-haunt', GN, 'The haunt card (the Long Night)', 'The plate is public: the haunt, the heroes’ goal, dawn. My card glows: hold to see it. Got it wears the clock.', 'wbhaunt', P, ME, []],
  ['wb21-haunt-hero', GN, 'My card held: a hero', '', 'wbhaunt', P, ME, [peek, 'WAIT:200']],
  ['wb22-haunt-ghost', GN, 'My card held: possessed!', 'Same card, same colours: from across the table it says nothing.', 'wbhauntme', P, ME, [peek, 'WAIT:200']],
  ['wb23-haunt-seance', GN, 'The haunt card (the Séance)', '', 'wbhauntseance', P, ME, []],
  ['wb24-night', GN, 'The Séance: round 1 of the night', 'The strip: the haunt, rounds to dawn, the circle (one object down). BOO! on every phone.', 'wbnight', P, ME, []],
  ['wb25-night-me', GN, 'The Séance: I am the ghost', 'Exactly the same screen as a hero’s.', 'wbnightme', P, ME, []],
  ['wb26-boo-sure', GN, 'BOO! asks “Sure?”', 'On every phone; a hero’s second tap shakes with no words.', 'wbnightme', P, ME, [click('[data-act=wb-boo]'), 'WAIT:200']],
  ['wb27-night-8', GN, 'The Séance: 8 players', '', 'wbnight8', P, ME, []],
  ['wb28-fizzle', GN, 'The candles sputter', 'A hidden ghost sat in the circle: the clue.', 'wbfizzle', P, ME, []],
  ['wb29-place', GN, 'An object goes into the circle', '', 'wbplace', P, ME, []],
  ['wb38-call', GN, 'The circle calls an object', 'Nothing was carried in: the nearest cursed object flies out of a pocket.', 'wbcall', P, ME, []],
  ['wb30-boo', GN, 'BOO!', 'Erik was the ghost: the splash, the scared run to the Hall.', 'wbboo', P, ME, []],
  ['wb31-out', GN, 'The ghost is out', 'Erik’s token is a mint sheet; the status line names him.', 'wbout', P, ME, []],
  ['wb32-out-me', GN, 'I am out: go scare someone', 'Two rooms through walls: more rooms ringed.', 'wboutme', P, ME, []],
  ['wb33-scare', GN, 'A lone hero is scared', '', 'wbscare', P, ME, []],
  ['wb34-shoo', GN, 'Shoo! Two heroes chase it off', '', 'wbshoo', P, ME, []],
  ['wb35-camera', GN, 'The Camera: tap someone in my room', 'Snap replaces Go.', 'wbcamera', P, ME, [click('[data-act=wb-photo][data-n="Erik"]'), 'WAIT:200']],
  ['wb36-photo', GN, 'Caught on film!', '', 'wbphoto', P, ME, []],
  ['wb37-photo-clear', GN, 'Cleared', '', 'wbphotoclear', P, ME, []],
  ['wb40-end-heroes', GE, 'The séance worked', 'Who was who (the ghost last, stamped), the night, highlights.', 'wbendheroes', P, ME, ['WAIT:400']],
  ['wb41-end-ghost-8', GE, 'Scared silly! (8 players)', '', 'wbendghost', P, ME, ['WAIT:400']],
  ['wb42-end-me', GE, 'I was the ghost, and won', '', 'wbendme', P, ME, ['WAIT:400']],
  // the big screen
  ['wb50-tv-start', GT, 'Round 1', '', 'wbstart', T, TV, []],
  ['wb51-tv-mid-8', GT, 'A few rounds in: 8 players', '', 'wbmid8', T, TV, []],
  ['wb52-tv-found', GT, 'A room opens', '', 'wbfound', T, TV, []],
  ['wb53-tv-midnight', GT, 'Midnight!', '', 'wbmidnight', T, TV, []],
  ['wb54-tv-haunt', GT, 'The haunt card', 'Public: nothing about who.', 'wbhauntseance', T, TV, []],
  ['wb55-tv-night', GT, 'The Séance', '', 'wbnight8', T, TV, []],
  ['wb56-tv-boo', GT, 'BOO!', '', 'wbboo', T, TV, []],
  ['wb57-tv-out', GT, 'The ghost is out', '', 'wbout', T, TV, []],
  ['wb58-tv-end-heroes', GT, 'The séance worked', '', 'wbendheroes', T, TV, ['WAIT:400']],
  ['wb59-tv-end-ghost', GT, 'Scared silly! (8 players)', '', 'wbendghost', T, TV, ['WAIT:400']],
  // the long locale (every string stretched)
  ['wb70-long-mid', GL, 'A few rounds in', '', 'wbmid8', P, ME + LONG, []],
  ['wb71-long-found', GL, 'A room opens', '', 'wbfound', P, ME + LONG, []],
  ['wb72-long-haunt', GL, 'The haunt card, held', '', 'wbhauntme', P, ME + LONG, [peek, 'WAIT:200']],
  ['wb73-long-night', GL, 'The Séance', '', 'wbnight', P, ME + LONG, []],
  ['wb74-long-end', GL, 'The end', '', 'wbendghost', P, ME + LONG, ['WAIT:400']],
  ['wb75-long-tv', GT, 'Big screen, long text', '', 'wbnight8', T, TV + LONG, []]
];
