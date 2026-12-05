/* Palette: a colour-cue party game (the Hues and Cues genre, our own grid, scoring and rules text). Pure state machine on the room (s.bm).
   The board: 30 columns of hue (red → pink) × 16 rows of light → dark (A–P, 1–30), drawn in OKLCH so every step reads.
   A round (each player gives cues once or twice):
     cue1    the cue giver privately picks one of 4 colour cards (its square is the target) and types ONE word (≤ 2 tokens, so "fire engine" fits).
             No colour names, no numbers or coordinates, no cue the table already used. Clock: a bot word from the table.
     guess1  everyone else places a first pawn, hidden. All in (or the clock) → a beat with every ✓ on screen (§5b).
     cue2    the first pawns are revealed (they drop onto the board); the cue giver adds a cue of up to TWO words (≤ 4 tokens).
     guess2  everyone places a second pawn (not on their own first square), hidden. All in → the beat.
     reveal  the second pawns drop, the scoring frame drops onto the target, points pop far → near.
             Pawn on the target 3 · inside the frame (1 square away) 2 · touching the frame (2 away) 1.
             The cue giver: 1 per pawn inside the frame (2 at a 3-player table), at most 9.
   Pawns may share a square (everyone places at once, so there is no "taken"). Highest total wins; ties share the place.
   Browser: window.Palette = make(window.Engine). Node: require(...)(E). */
(function (root) {
  'use strict';

  function make(E) {
    const COLS = 30, ROWS = 16, N = COLS * ROWS;
    const LETTERS = 'ABCDEFGHIJKLMNOP';
    const DEFAULTS = { turns: 0, cueSec: 60, guessSec: 45 };
    const OPTS_OK = { turns: [0, 1, 2], cueSec: [0, 45, 60, 90], guessSec: [0, 30, 45, 60] };
    const DONE_MS = 900;                                   // the last ✓ shows before the reveal (NAM-NGU §5b)
    const DROP_MS = 1400;                                  // the first pawns drop at the start of cue2
    const FRAME_AT = 1500, POP_AT = 2500, HOLD_MS = 2900;  // reveal: pawns drop, the frame drops, points pop, hold
    const PAWNS = ['beret', 'bowler', 'crown', 'feather', 'viking', 'wizard', 'tophat', 'cap', 'bobble', 'boater']; // the studio hats (art/palette/pawn-<id>.webp; 'party' is a spare)
    const rnd = n => Math.floor(Math.random() * n);
    const byName = (s, n) => s.players.find(p => p.name === n);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.bmOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const live = s => s.players.filter(p => !p.gone);
    const colOf = i => i % COLS, rowOf = i => Math.floor(i / COLS);
    const at = (c, r) => Math.max(0, Math.min(ROWS - 1, r)) * COLS + Math.max(0, Math.min(COLS - 1, c));
    const dist = (a, b) => Math.max(Math.abs(colOf(a) - colOf(b)), Math.abs(rowOf(a) - rowOf(b)));
    const coord = i => LETTERS[rowOf(i)] + (colOf(i) + 1);
    const ptsFor = d => (d === 0 ? 3 : d === 1 ? 2 : d === 2 ? 1 : 0);

    /* ---------- the colours: OKLCH → sRGB, chroma clipped into gamut ---------- */
    const HUES = [[0, 24], [2, 40], [4, 57], [6, 74], [8, 96], [10, 116], [12, 136], [14, 156], [16, 176], [18, 196], [20, 224], [22, 252], [24, 274], [26, 298], [28, 326], [29, 352]];
    function hueOf(c) { for (let k = 1; k < HUES.length; k++) if (c <= HUES[k][0]) { const a = HUES[k - 1], b = HUES[k]; return a[1] + (b[1] - a[1]) * (c - a[0]) / (b[0] - a[0]); } return HUES[HUES.length - 1][1]; }
    function oklabToRgb(L, a, b) {
      const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
      return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
    }
    const inGamut = c => c.every(x => x >= -0.0005 && x <= 1.0005);
    const enc = x => { x = Math.max(0, Math.min(1, x)); return x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; };
    const dec = x => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
    function cell(c, r) {
      const L = 0.95 - r * (0.64 / (ROWS - 1)), h = hueOf(c) * Math.PI / 180;
      const want = 0.215 * Math.min(1, 0.35 + 1.3 * Math.sin(Math.PI * Math.min(1, Math.max(0, (L - 0.12) / 0.86))));
      let lo = 0, hi = want, rgb = oklabToRgb(L, hi * Math.cos(h), hi * Math.sin(h));
      if (!inGamut(rgb)) { for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (inGamut(oklabToRgb(L, m * Math.cos(h), m * Math.sin(h)))) lo = m; else hi = m; } rgb = oklabToRgb(L, lo * Math.cos(h), lo * Math.sin(h)); }
      return rgb.map(x => Math.round(enc(x) * 255));
    }
    const hex = rgb => '#' + rgb.map(x => (x < 16 ? '0' : '') + x.toString(16)).join('');
    const RGB = []; for (let i = 0; i < N; i++) RGB.push(cell(colOf(i), rowOf(i)));
    const COLORS = RGB.map(hex);
    function labOf(rgb) {
      const [r, g, b] = rgb.map(x => dec(x / 255));
      const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
      return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
    }
    const LAB = RGB.map(labOf);
    function nearest(hx) {
      const t = labOf([1, 3, 5].map(k => parseInt(hx.slice(k, k + 2), 16))); let best = 0, bd = 9;
      for (let i = 0; i < N; i++) { const q = LAB[i], d = (q[0] - t[0]) ** 2 * 1.4 + (q[1] - t[1]) ** 2 + (q[2] - t[2]) ** 2; if (d < bd) { bd = d; best = i; } }
      return best;
    }
    // light text on dark squares, dark on light (labels on the board)
    const darkCell = i => LAB[i][0] < 0.62;

    /* ---------- words: what the table (and the bots) picture for each colour ---------- */
    // A word sits on the square closest to its picture. Bots give the word nearest the target; bots guess where a word sits.
    const WORDS = [
      ['blood', '#7d0a0a'], ['chilli', '#d42a1c'], ['tomato', '#e8412e'], ['strawberry', '#d62f43'], ['lipstick', '#c21e45'], ['ketchup', '#c8231a'], ['fire engine', '#d92b2b'],
      ['wine', '#5c1326'], ['beetroot', '#7c1d45'], ['brick', '#b3502f'], ['coral', '#ff7a66'], ['salmon', '#f6866e'], ['lobster', '#f26b45'], ['watermelon', '#ef4e5a'],
      ['carrot', '#ee7a22'], ['pumpkin', '#e5801c'], ['apricot', '#f7a05a'], ['flame', '#f2600c'], ['sunset', '#f58256'], ['saffron', '#e6a118'], ['tangerine', '#f39b1f'], ['fox', '#df8429'],
      ['rust', '#9d4a1e'], ['copper', '#b8743e'], ['honey', '#dfa52a'], ['mango', '#f7b733'], ['banana', '#f3d64e'], ['sunflower', '#f6d018'], ['sunshine', '#ffe46e'], ['sweetcorn', '#f1c84a'],
      ['mustard', '#cfa21a'], ['straw', '#d9b85e'], ['wheat', '#d5a12c'], ['sand', '#e6cc95'], ['milk', '#f6f0dc'], ['custard', '#f2cf7a'], ['latte', '#a77b5a'], ['coffee', '#4d2f1e'],
      ['chocolate', '#5b3420'], ['mud', '#7d5333'], ['oak', '#8a5a33'], ['lime', '#a6d143'], ['pistachio', '#b8d36a'], ['frog', '#7fb844'], ['grass', '#5db83c'], ['leaf', '#3f9b3f'],
      ['basil', '#3c8f30'], ['peas', '#7aa23c'], ['moss', '#68802b'], ['olive', '#727c2b'], ['matcha', '#8fae4f'], ['pine', '#2f8c40'], ['clover', '#43a047'], ['forest', '#1e5c2e'],
      ['army', '#4c5e2c'], ['mint', '#9fe3bf'], ['jade', '#2ea57f'], ['emerald', '#26a69a'], ['lagoon', '#2a8e88'], ['peacock', '#17707c'], ['swimming pool', '#45c6df'], ['ice', '#c8f0f5'],
      ['sea', '#1f88aa'], ['sky', '#72c2ef'], ['summer sky', '#7cc6ee'], ['Smurf', '#1e9ce0'], ['denim', '#3c5c8e'], ['ocean', '#1b4d8e'], ['police', '#2a4fa0'], ['ink', '#1b2050'],
      ['midnight', '#151f48'], ['abyss', '#0f3262'], ['sapphire', '#3b40b2'], ['heather', '#b49ad3'], ['lavender', '#b597d8'], ['grape', '#5c2a70'], ['aubergine', '#9b4e98'], ['crocus', '#9a6fca'],
      ['amethyst', '#9a66cc'], ['royal', '#563d9a'], ['blossom', '#f7a3b7'], ['candyfloss', '#f8bad2'], ['flamingo', '#ef6596'], ['raspberry', '#df367c'], ['cherry', '#c8204f'], ['Barbie', '#e0238c'],
      ['piglet', '#f5a9bb'], ['peach', '#ffb68c'], ['blush', '#f4b6b0'], ['plum', '#8c2a4f'], ['avocado', '#a8b85a'], ['caramel', '#c9a27e'], ['marshmallow', '#f7c6cf'], ['frost', '#e8eef4'],
      ['Riviera', '#3aa5c8'], ['spring', '#a9d65a'], ['chestnut', '#7a3f22'], ['pepper', '#3a2a22'], ['cucumber', '#7aa58a'], ['coconut', '#eef3df'], ['seaweed', '#2f5a3a'], ['poppy', '#e8452c'],
      ['cloud', '#d8e6f7'], ['lilac', '#c9a3cf'], ['wisteria', '#b8a2e3'], ['glacier', '#cfeaf7'], ['Elsa', '#9fd6ef'], ['kingfisher', '#4aa7e8'], ['biro', '#2b3f9e'], ['iris', '#8e7cc3'], ['cornflower', '#8fa8e8']
    ].map(w => ({ w: w[0], home: nearest(w[1]), n: w[0].split(' ').length }));
    // describing words for the second hint (not comparisons: "lighter" and "than" are banned): they move a word lighter or darker.
    // The bots only put one in front of things that read right with it ("pale lime", "deep sea", "dark chocolate"), never "ripe glacier".
    const MODS = { soft: -3, pale: -4, faded: -4, deep: 4, dark: 5 };
    // which things each describing word suits, the way people talk: soft / pale / faded with light, natural things; deep / dark with liquids, woods, jewels and leaves
    const MODOK = {
      soft: ['peach', 'lilac', 'lavender', 'mint', 'blush', 'apricot', 'coral', 'cloud', 'sand', 'honey', 'heather', 'pistachio', 'salmon', 'caramel'],
      pale: ['sky', 'lime', 'mint', 'peach', 'lavender', 'lilac', 'sand', 'straw', 'wheat', 'honey', 'jade', 'emerald', 'pistachio', 'olive', 'iris', 'crocus', 'cornflower',
        'grass', 'clover', 'matcha', 'coral', 'salmon', 'apricot'],
      faded: ['denim', 'lavender', 'lilac', 'coral', 'peach', 'olive', 'sunset', 'heather', 'mint'],
      deep: ['sea', 'ocean', 'forest', 'sapphire', 'emerald', 'jade', 'wine', 'plum', 'lagoon', 'raspberry', 'grape'],
      dark: ['chocolate', 'coffee', 'forest', 'oak', 'pine', 'wine', 'plum', 'grape', 'moss', 'olive', 'leaf', 'basil', 'sea', 'ocean', 'denim', 'honey', 'caramel', 'rust',
        'copper', 'avocado', 'strawberry', 'emerald', 'jade', 'sapphire']
    };
    // what a guess reads as lighter / darker (the bots' guessing also understands a few words the bots never give)
    const SHIFT = Object.assign({ light: -3, baby: -3, bright: -1, ripe: 2, rich: 3 }, MODS);
    // what a hint may not say (strict, so a mixed European table has nothing to argue about, but never an ordinary English word):
    // basic English colour names: the word, its plural and anything built on it (blueberry, Greenland); "red" only in its colour forms and red+ things
    const BAN = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'violet', 'pink', 'brown', 'black', 'white', 'grey', 'gray', 'cyan', 'teal', 'magenta', 'indigo',
      'beige', 'turquoise', 'maroon', 'colour', 'color'];
    const RED = ['red', 'reds', 'reddish', 'redder', 'reddest', 'reddy', 'bluish', 'blueish', 'whitish', 'greyish', 'grayish'];
    const REDX = ['redhead', 'redheads', 'redheaded', 'redwood', 'redwoods', 'redcurrant', 'redcurrants', 'redbreast', 'redcoat', 'redcoats', 'redneck', 'rednecks',
      'redbrick', 'redfish', 'redstart', 'redshift', 'redskin', 'redskins', 'redcap', 'redcaps'];
    // the common English colour names that are mostly colour words (the word and its -s/-y/-ish/-ed/-en forms; "goldfish" is a thing, so it passes)
    const NAMED = ['crimson', 'scarlet', 'vermilion', 'vermillion', 'carmine', 'cerise', 'fuchsia', 'navy', 'azure', 'cerulean', 'ultramarine', 'aqua', 'aquamarine', 'cobalt',
      'gold', 'golden', 'silver', 'silvery', 'bronze', 'cream', 'ivory', 'khaki', 'amber', 'mauve', 'ochre', 'ocher', 'sepia', 'taupe', 'tan', 'umber', 'sienna', 'burgundy',
      'puce', 'chartreuse', 'rose'];
    // the basic colour words of the table's other languages (FR DE ES IT NL SV DA NO PL PT), whole words only, matched without accents
    // (grün = grun = gruen, blå = bla = blaa, rød = rod = roed, żółty = zolty). Left out because they are everyday English words: rot, wit, sort, viola, nero, lila.
    const FOREIGN = ['rouge', 'bleu', 'bleue', 'vert', 'verte', 'jaune', 'noir', 'noire', 'blanc', 'blanche', 'gris', 'grise', 'marron', 'brun', 'brune',
      'blau', 'grün', 'gelb', 'schwarz', 'weiß', 'rosa', 'grau', 'braun',
      'rojo', 'roja', 'azul', 'verde', 'amarillo', 'amarilla', 'negro', 'negra', 'blanco', 'blanca', 'morado', 'morada', 'marrón', 'naranja',
      'rosso', 'rossa', 'blu', 'azzurro', 'giallo', 'gialla', 'nera', 'bianco', 'bianca', 'grigio', 'grigia', 'marrone', 'arancione',
      'rood', 'blauw', 'groen', 'geel', 'zwart', 'roze', 'grijs', 'paars', 'bruin', 'oranje',
      'röd', 'blå', 'grön', 'gul', 'svart', 'vit', 'grå', 'rød', 'grøn', 'grønn', 'hvid', 'hvit', 'lilla', 'lyserød',
      'czerwony', 'niebieski', 'zielony', 'żółty', 'czarny', 'biały', 'różowy', 'szary', 'fioletowy', 'brązowy', 'pomarańczowy',
      'vermelho', 'vermelha', 'amarelo', 'amarela', 'preto', 'preta', 'branco', 'branca', 'cinza', 'roxo', 'roxa', 'castanho', 'laranja'];
    // accents folded: NFD marks dropped, plus the letters NFD keeps (ß ø æ ł)
    const fold = x => String(x).toLowerCase().replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '');
    const FOREIGN_F = (() => {
      const out = new Set();
      FOREIGN.forEach(x => {
        out.add(fold(x));   // grün → grun, blå → bla
        out.add(fold(x.replace(/ü/g, 'ue').replace(/[öø]/g, 'oe').replace(/ä/g, 'ae').replace(/å/g, 'aa')));   // gruen, roed, blaa
      });
      return out;
    })();
    // comparisons and superlatives (the second hint is a new hint, not a correction)
    const COMPARE = ['lighter', 'darker', 'brighter', 'paler', 'deeper', 'duller', 'softer', 'richer', 'stronger', 'weaker', 'warmer', 'cooler', 'colder', 'hotter', 'than', 'more', 'less',
      'lightest', 'darkest', 'brightest', 'palest', 'deepest', 'dullest', 'softest', 'richest', 'strongest', 'weakest', 'warmest', 'coolest', 'coldest', 'hottest', 'most', 'least'];
    // places and directions on the board, and numbers in words (a hint is never a coordinate)
    const PLACE = ['top', 'bottom', 'left', 'right', 'corner', 'corners', 'middle', 'centre', 'center', 'edge', 'edges', 'row', 'rows', 'column', 'columns', 'side', 'upper', 'lower',
      'above', 'below', 'up', 'down', 'north', 'south', 'east', 'west', 'under', 'beneath', 'near', 'nearby', 'close', 'closer', 'far', 'farther', 'further', 'next',
      'neighbour', 'neighbor', 'neighbours', 'neighbors', 'opposite', 'beside', 'around', 'here', 'there',
      'high', 'higher', 'highest', 'low', 'lowest', 'nearer', 'nearest', 'closest', 'furthest', 'farthest', 'uppermost', 'lowermost', 'topmost', 'bottommost', 'leftmost', 'rightmost',
      'inside', 'outside', 'between', 'behind', 'beyond', 'toward', 'towards', 'across', 'diagonal', 'diagonally', 'mid', 'halfway', 'upward', 'upwards', 'downward', 'downwards'];
    // feedback on the first pawns (the Painter sees them: no hot and cold)
    const FEEDBACK = ['yes', 'yeah', 'yep', 'no', 'nope', 'not', 'nah', 'same', 'again', 'wrong', 'correct', 'exactly', 'almost', 'nearly', 'oops', 'miss', 'missed',
      'ja', 'nein', 'oui', 'non', 'nej', 'si', 'sí'];
    const POINT = ['pawn', 'pawns'];   // hint 2 may not point at anyone's pawn (nor name a seated player)
    const NUMS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
      'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth',
      'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth', 'thirtieth'];
    const ROMAN = x => x.length > 1 && /^(x{0,3})(ix|iv|v?i{0,3})$/.test(x);   // XIV, XV: a column number
    // the honest word count: one word or one compound. A compound is two plain words ("fire engine"), a describing or place word in second place ("traffic light", "tank top"), capitals never count ("Dark Sea" is still two); a leading a/an/the is dropped ("the sea"),
    // "X and Y" ("salt and pepper"), or a common one that starts with a describing word or holds a colour name ("ice cream", "hot chocolate")
    const DESCR = ['very', 'dark', 'light', 'pale', 'deep', 'bright', 'soft', 'faded', 'dull', 'warm', 'cool', 'cold', 'hot', 'wet', 'dry', 'old', 'new', 'young', 'fresh',
      'dirty', 'rich', 'ripe', 'raw', 'burnt', 'rotten', 'little', 'big', 'small', 'tiny', 'huge', 'dusty', 'misty', 'muddy', 'rusty', 'sunny', 'stormy', 'really', 'quite', 'super', 'so', 'too'];
    const SMALL = ['a', 'an', 'the', 'at', 'in', 'of', 'on', 'with', 'by', 'for', 'from', 'after', 'before', 'like', 'and', 'or', 'to', 'my', 'your', 'our', 'its', 'this', 'that'];
    const COMPOUNDS = ['ice cream', 'sour cream', 'whipped cream', 'clotted cream', 'cream cheese', 'cream soda', 'cream tea', 'sun cream', 'shaving cream', 'cream puff',
      'hot chocolate', 'hot sauce', 'hot dog', 'hot water', 'hot tub', 'dry ice', 'new moon', 'wet paint', 'new york', 'new zealand', 'new jersey', 'little mermaid', 'big ben',
      'old trafford', 'big bird', 'old man', 'light bulb', 'top hat', 'middle east', 'far east', 'left bank', 'high tide', 'low tide', 'deep fryer', 'big wheel'];
    const TAIL = ['top', 'tops', 'bottom', 'bottoms'];   // place words that are things in second place (tank top, bell bottoms)
    const isD = x => DESCR.indexOf(fold(x)) >= 0, isS = x => SMALL.indexOf(fold(x)) >= 0, plainW = x => !isD(x) && !isS(x);
    const colourHit = x => {
      if (RED.indexOf(x) >= 0 || FOREIGN_F.has(x)) return 'name';
      if (REDX.indexOf(x) >= 0) return 'red';
      if (NAMED.some(b => x === b || ['s', 'y', 'ish', 'ed', 'en'].some(e => x === b + e))) return 'name';
      const b = BAN.find(b => x === b || x === b + 's' || (b.length >= 4 && x.indexOf(b) === 0));
      return b ? (x === b || x === b + 's' ? 'name' : b) : null;
    };
    const norm = w => String(w || '').normalize('NFC').replace(/\s*&\s*/g, ' and ').trim().replace(/\s+/g, ' ');
    // tokens: lower case, apostrophes dropped ("Smurf's" → smurfs), hyphens split ("sky-blue" → sky, blue)
    const raws = w => norm(w).replace(/['’]/g, '').split(/[\s,.;:!?"()\-–—/]+/).filter(Boolean);
    const toks = w => raws(w).map(x => x.toLowerCase());
    // a repeat is the same hint, give or take a plural (tomato = tomatoes)
    const sameTok = (a, b) => a === b || a === b + 's' || b === a + 's' || a === b + 'es' || b === a + 'es' ||
      (/y$/.test(b) && a === b.slice(0, -1) + 'ies') || (/y$/.test(a) && b === a.slice(0, -1) + 'ies');   // cherry = cherries
    const usedBefore = (used, t) => (used || []).some(u => { const v = String(u).split(' ').map(fold); return v.length === t.length && v.every((x, i) => sameTok(x, t[i])); });
    // the units of a hint: words, with compounds merged (a hyphenated word counts once); `skip` marks words inside a known compound (no colour check: ice cream)
    function units(w) {
      const ws = w.split(' ').filter(x => /\p{L}/u.test(x)), out = [], skip = new Set();
      if (ws.length > 1 && ['a', 'an', 'the'].indexOf(fold(ws[0])) >= 0) ws.shift();   // "the sea", "a lemon" are one thing
      for (let i = 0; i < ws.length;) {
        const a = ws[i], b = ws[i + 1], c = ws[i + 2];
        if (b && COMPOUNDS.indexOf(fold(a + ' ' + b)) >= 0) { out.push(a + ' ' + b); skip.add(fold(a)); skip.add(fold(b)); i += 2; continue; }
        if (b && c && fold(b) === 'and' && plainW(a) && plainW(c)) { out.push(a + ' and ' + c); i += 3; continue; }
        if (b && plainW(a) && (plainW(b) || (PLACE.indexOf(fold(a)) < 0 && (isD(b) || TAIL.indexOf(fold(b)) >= 0)))) { // traffic light, night light, tank top
          if (isD(b) || TAIL.indexOf(fold(b)) >= 0) skip.add(fold(b));
          out.push(a + ' ' + b); i += 2; continue;
        }
        out.push(a); i += 1;
      }
      return { list: out, skip };
    }
    const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{20E3}]/u;
    function checkCue(s, word, k) {
      const w = norm(word), r = raws(w), t = r.map(fold);
      if (!w) return 'Type a hint';
      if (EMOJI.test(w)) return 'No emoji: words only';
      if (!t.length) return 'Type a hint';
      if (w.length > 24) return 'That hint is too long';
      const u = units(w);
      if (!k && u.list.length > 1) return 'Hint 1 is one thing: “sea”, not “dark sea”';
      if (k && u.list.length > 2) return 'Hint 2 is up to two words';
      const i0 = t.findIndex(x => /\d/.test(x) || (x.length === 1 && (t.length === 1 || x !== 'a')) || NUMS.indexOf(x) >= 0 || ROMAN(x));
      if (i0 >= 0) return 'No letters or numbers (“' + r[i0] + '”)';
      const ip = t.findIndex(x => PLACE.indexOf(x) >= 0 && !u.skip.has(x));
      if (ip >= 0) return 'No places or directions (“' + r[ip] + '”)';
      const ic = t.findIndex(x => COMPARE.indexOf(x) >= 0);
      if (ic >= 0) return 'No comparisons (“' + r[ic] + '”)';
      const ifb = t.findIndex(x => FEEDBACK.indexOf(x) >= 0);
      if (ifb >= 0) return 'A new hint, not feedback (“' + r[ifb] + '”)';
      const seated = k && s.players ? s.players.map(p => fold(p.name).split(/\s+/)).filter(x => x[0]) : [];
      const ipt = t.findIndex((x, i) => POINT.indexOf(x) >= 0 || seated.some(nm => nm.every((y, j) => t[i + j] === y)));
      if (ipt >= 0) return 'No pointing at pawns (“' + r[ipt] + '”)';
      for (let i = 0; i < t.length; i++) {
        if (u.skip.has(t[i])) continue;
        const h = colourHit(t[i]); if (!h) continue;
        return h === 'name' ? 'No colour names (“' + r[i] + '”)' : 'Built on a colour name (“' + r[i].slice(0, h.length) + '…”)';
      }
      if (k && t.every(x => DESCR.indexOf(x) >= 0 || SMALL.indexOf(x) >= 0)) return 'Add a thing: ' + r.join(' ') + ' what?';
      if (s.bm && usedBefore(s.bm.used, t)) return 'That hint was already used';
      return null;
    }

    /* ---------- the game ---------- */
    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 3) return 'Palette needs at least 3 players';
      if (names.length > 10) return 'Palette is for 3–10 players';
      const n = names.length, o = opts(s), times = o.turns || (n <= 6 ? 2 : 1);
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map((nm, i) => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [], pawn: PAWNS[i % PAWNS.length] }));
      const first = rnd(n);
      s.bm = { stage: 'cue1', n, times, rounds: n * times, round: 0, first, giver: null, cards: [], pick: null, target: null, cues: [], auto: [false, false],
        pawns: {}, beatEnd: null, deadline: null, stageAt: Date.now(), revealMs: 0, last: null, hist: [], used: [], why: null, winners: [] };
      log(s, '🎨 Palette · ' + n + ' players · ' + s.bm.rounds + ' rounds');
      newRound(s, Date.now());
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.bm = null; return E.again(s); }

    // four colour cards, spread over the board (never two near each other)
    function deal() {
      const out = [];
      for (let guard = 0; out.length < 4 && guard < 500; guard++) { const i = rnd(N); if (out.every(j => dist(i, j) >= 6 && Math.abs(colOf(i) - colOf(j)) >= 4)) out.push(i); }
      while (out.length < 4) out.push(rnd(N));
      return out;
    }
    function newRound(s, now) {
      const g = s.bm;
      while (g.round < g.rounds) { const p = s.players[(g.first + g.round) % s.players.length]; if (!p.gone) break; g.round++; }
      if (g.round >= g.rounds || live(s).length < 2) { finish(s, g.round >= g.rounds ? 'done' : 'empty'); return; }
      g.giver = s.players[(g.first + g.round) % s.players.length].name;
      g.cards = deal(); g.pick = null; g.target = null; g.cues = []; g.auto = [false, false]; g.pawns = {}; g.beatEnd = null; g.last = null;
      s.players.forEach(p => { if (p.name !== g.giver) g.pawns[p.name] = [null, null]; });
      ev(s, { type: 'round', round: g.round, giver: g.giver });
      toCue(s, 0, now);
    }
    function toCue(s, k, now) {
      const g = s.bm; g.stage = k ? 'cue2' : 'cue1'; g.stageAt = now; g.beatEnd = null;
      g.deadline = opts(s).cueSec ? now + opts(s).cueSec * 1000 + (k ? DROP_MS : 0) : null;
      if (k) ev(s, { type: 'show1' });
      const gp = byName(s, g.giver); if (gp && gp.gone) autoCue(s, now);
    }
    function guessers(s) { return live(s).map(p => p.name).filter(n => n !== s.bm.giver); }
    function setCue(s, k, word, card, now, auto) {
      const g = s.bm;
      if (!k) { g.pick = card; g.target = g.cards[card]; }
      g.cues[k] = norm(word); g.auto[k] = !!auto; g.used.push(toks(word).join(' '));
      g.stage = k ? 'guess2' : 'guess1'; g.stageAt = now; g.deadline = opts(s).guessSec ? now + opts(s).guessSec * 1000 : null;
      log(s, '💬 ' + g.giver + ': “' + g.cues[k] + '”');
      ev(s, { type: 'cue', k, word: g.cues[k], by: g.giver, auto: !!auto });
      if (allIn(s, k)) beat(s, now);
    }
    function autoCue(s, now) {
      const g = s.bm, k = g.stage === 'cue2' ? 1 : 0;
      const card = k ? g.pick : bestCard(s, g.cards);
      setCue(s, k, botWord(s, g.cards[card], k), card, now, true);
    }
    function beat(s, now) { const g = s.bm; g.beatEnd = now + DONE_MS; g.deadline = null; ev(s, { type: 'allin', k: g.stage === 'guess2' ? 1 : 0 }); }
    const allIn = (s, k) => guessers(s).every(n => s.bm.pawns[n] && s.bm.pawns[n][k] != null);

    function reveal(s, now) {
      const g = s.bm, t = g.target, pts = {}, per = {}; let inFrame = 0;
      Object.keys(g.pawns).forEach(n => { per[n] = g.pawns[n].map(i => (i == null ? null : ptsFor(dist(i, t)))); pts[n] = per[n].reduce((a, x) => a + (x || 0), 0);
        g.pawns[n].forEach(i => { if (i != null && dist(i, t) <= 1) inFrame++; }); });
      const gain = Math.min(9, inFrame * (g.n === 3 ? 2 : 1));
      s.players.forEach(p => { p.score += p.name === g.giver ? gain : pts[p.name] || 0; p.chips = p.score; });
      // the pops go far → near: ones, then twos, then the bull's-eye last (§5c)
      const pops = [];
      Object.keys(g.pawns).forEach(n => g.pawns[n].forEach((i, k) => { if (i != null && per[n][k]) pops.push({ n, k, p: per[n][k] }); }));
      pops.sort((a, b) => a.p - b.p || (a.k - b.k));
      const step = pops.length ? Math.min(380, Math.round(3000 / pops.length)) : 0;
      g.revealMs = POP_AT + pops.length * step + 500 + HOLD_MS;
      g.last = { per, pts, gain, inFrame, pops, step };
      g.hist.push({ round: g.round, giver: g.giver, target: t, cues: g.cues.slice(), auto: g.auto.slice(), pawns: JSON.parse(JSON.stringify(g.pawns)), per, pts, gain });
      g.stage = 'reveal'; g.stageAt = now; g.beatEnd = null; g.deadline = now + g.revealMs;
      log(s, '🎯 ' + coord(t) + ' · ' + g.giver + ' +' + gain);
      ev(s, { type: 'reveal', target: t, gain, giver: g.giver, pops: pops.map(x => ({ n: x.n, k: x.k, p: x.p })), step, exact: pops.filter(x => x.p === 3).map(x => x.n) });
    }
    function finish(s, why) {
      const g = s.bm; g.stage = 'end'; g.deadline = null; g.beatEnd = null; g.why = why || null;
      const ranked = s.players.slice().sort((a, b) => b.score - a.score);
      let place = 0, last = null;
      ranked.forEach((p, i) => { if (p.score !== last) { place = i + 1; last = p.score; } p.place = place; });
      g.winners = ranked.filter(p => p.place === 1).map(p => p.name);
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, '🏆 ' + g.winners.join(' & ') + (g.winners.length > 1 ? ' win' : ' wins'));
      ev(s, { type: 'gameover', winners: g.winners.slice(), why: g.why });
    }

    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.bm, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, 'host'); return null; }
      if (g.beatEnd) return 'One moment';
      if (msg.type === 'cue') {
        if (g.stage !== 'cue1' && g.stage !== 'cue2') return 'Not time for a hint';
        if (name !== g.giver) return 'Only the Painter (' + g.giver + ') gives hints';
        const k = g.stage === 'cue2' ? 1 : 0, card = k ? g.pick : Math.floor(+msg.card);
        if (!k && !(card >= 0 && card < 4)) return 'Pick a colour card';
        const err = checkCue(s, msg.word, k); if (err) return err;
        setCue(s, k, msg.word, card, now, false); return null;
      }
      if (msg.type === 'place') {
        if (g.stage !== 'guess1' && g.stage !== 'guess2') return 'Not time to place';
        if (name === g.giver) return 'The Painter does not place';
        const k = g.stage === 'guess2' ? 1 : 0, i = Math.floor(+msg.i), mine = g.pawns[name];
        if (!mine) return 'You are not guessing this round';
        if (mine[k] != null) return 'Pawn already placed';
        if (!(i >= 0 && i < N)) return 'Pick a square';
        if (k && mine[0] === i) return 'Put your second pawn on another square';
        mine[k] = i; ev(s, { type: 'placed', who: name, k });
        if (allIn(s, k)) beat(s, now);
        return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks ---------- */
    function tick(s, now) {
      const g = s.bm;
      if (s.phase !== 'play' || !g) return false;
      if (g.beatEnd) { if (now < g.beatEnd) return false; if (g.stage === 'guess1') toCue(s, 1, now); else reveal(s, now); return true; }
      if (!g.deadline || now < g.deadline) return false;
      if (g.stage === 'cue1' || g.stage === 'cue2') { autoCue(s, now); return true; }
      if (g.stage === 'guess1' || g.stage === 'guess2') { beat(s, now); return true; }
      if (g.stage === 'reveal') { g.round++; newRound(s, now); return true; }
      return false;
    }
    const due = s => { const g = s.bm; if (s.phase !== 'play' || !g) return []; return [g.beatEnd || g.deadline].filter(Boolean); };
    function needed(s) {
      const g = s.bm; if (!g || s.phase !== 'play' || g.beatEnd) return [];
      if (g.stage === 'cue1' || g.stage === 'cue2') { const p = byName(s, g.giver); return p && !p.gone ? [g.giver] : []; }
      if (g.stage === 'guess1' || g.stage === 'guess2') { const k = g.stage === 'guess2' ? 1 : 0; return guessers(s).filter(n => g.pawns[n] && g.pawns[n][k] == null); }
      return [];
    }

    /* ---------- bots ---------- */
    const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const gd = (a, b) => Math.hypot(colOf(a) - colOf(b), 1.25 * (rowOf(a) - rowOf(b)));
    const shift = (i, dr) => at(colOf(i), rowOf(i) + dr);
    // every cue the bot could give for a target, best first (cue 2 may add a describing word)
    function cueOptions(s, t, k) {
      const used = (s.bm && s.bm.used) || [], list = [];
      WORDS.forEach(w => {
        if (w.n <= (k ? 3 : 2) && used.indexOf(w.w.toLowerCase()) < 0) list.push({ w: w.w, d: gd(w.home, t) });
        if (k && used.indexOf(w.w.toLowerCase()) < 0) Object.keys(MODS).forEach(m => { if (MODOK[m].indexOf(w.w.toLowerCase()) < 0) return; const ph = m + ' ' + w.w; if (w.n + 1 <= 4 && used.indexOf(ph.toLowerCase()) < 0) list.push({ w: ph, d: gd(shift(w.home, MODS[m]), t) + 0.35 }); });
      });
      return list.sort((a, b) => a.d - b.d);
    }
    function botWord(s, t, k) {
      const l = cueOptions(s, t, k), top = l.slice(0, 3);
      if (!top.length) return 'mystery ' + 'abcdefghij'.split('').sort(() => Math.random() - 0.5).slice(0, 4).join('');
      const r = Math.random(); return (r < 0.6 ? top[0] : r < 0.85 ? top[1] || top[0] : top[2] || top[0]).w;
    }
    function bestCard(s, cards) {
      let best = 0, bd = 1e9; cards.forEach((t, c) => { const d = (cueOptions(s, t, 0)[0] || { d: 9 }).d + Math.random() * 0.8; if (d < bd) { bd = d; best = c; } });
      return best;
    }
    // where a cue points: the longest known word in it, moved by a describing word
    function readCue(cue, base) {
      const t = toks(cue).join(' ');
      let hit = null;
      WORDS.forEach(w => { const ww = w.w.toLowerCase(); if ((' ' + t + ' ').indexOf(' ' + ww + ' ') >= 0 && (!hit || ww.length > hit.w.length)) hit = w; });
      let dr = 0; toks(cue).forEach(x => { if (SHIFT[x] != null) dr += SHIFT[x]; });
      if (hit) return shift(hit.home, dr);
      if (base != null && dr) return shift(base, dr);
      return null;
    }
    function botGuess(s, name) {
      const g = s.bm, k = g.stage === 'guess2' ? 1 : 0, mine = g.pawns[name];
      const h = [...String(name)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7), skill = 0.8 + (h % 5) * 0.15;
      const e1 = readCue(g.cues[0]);
      let est = e1;
      if (k) { const e2 = readCue(g.cues[1], e1 != null ? e1 : mine[0]);
        if (e2 != null && e1 != null && readCue(g.cues[1]) != null) est = at(Math.round(colOf(e2) * 0.75 + colOf(e1) * 0.25), Math.round(rowOf(e2) * 0.75 + rowOf(e1) * 0.25));
        else if (e2 != null) est = e2; }
      if (est == null) est = k && mine[0] != null ? mine[0] : rnd(N);
      const sd = (k ? 1.0 : 1.5) * skill;
      for (let tries = 0; tries < 20; tries++) {
        const i = at(Math.round(colOf(est) + gauss() * sd), Math.round(rowOf(est) + gauss() * sd * 0.8));
        if (!(k && i === mine[0])) return i;
      }
      return mine[0] === 0 ? 1 : 0;
    }
    function botMove(s, name) {
      const g = s.bm; if (!g || s.phase !== 'play' || g.beatEnd) return null;
      if ((g.stage === 'cue1' || g.stage === 'cue2') && name === g.giver) {
        if (g.stage === 'cue2') return { type: 'cue', word: botWord(s, g.target, 1) };
        const card = bestCard(s, g.cards); return { type: 'cue', card, word: botWord(s, g.cards[card], 0) };
      }
      if (g.stage === 'guess1' || g.stage === 'guess2') { const k = g.stage === 'guess2' ? 1 : 0; if (!g.pawns[name] || g.pawns[name][k] != null) return null; return { type: 'place', i: botGuess(s, name) }; }
      return null;
    }
    // a player who leaves keeps the seat and the score; their pawns are skipped, their cue turn is given by the table's words
    function kick(s, name) {
      const g = s.bm, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, '🚪 ' + name + ' left the game');
      const now = Date.now();
      if (live(s).length < 2) { finish(s, 'empty'); return null; }
      if (g.beatEnd) return null;
      if ((g.stage === 'cue1' || g.stage === 'cue2') && g.giver === name) autoCue(s, now);
      else if (g.stage === 'guess1' || g.stage === 'guess2') { const k = g.stage === 'guess2' ? 1 : 0; if (allIn(s, k)) beat(s, now); }
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.bm || { cards: [], cues: [], auto: [], pawns: {}, hist: [] };
      const me = name ? byName(s, name) : null, o = opts(s), over = s.phase === 'over', st = g.stage;
      const giverMe = !!(me && me.name === g.giver) && !over;
      const show1 = st === 'cue2' || st === 'guess2' || st === 'reveal', show2 = st === 'reveal';
      const pawns = {};
      Object.keys(g.pawns || {}).forEach(n => { const a = g.pawns[n], mine = me && me.name === n; pawns[n] = [a[0] != null && (show1 || mine) ? a[0] : null, a[1] != null && (show2 || mine) ? a[1] : null]; });
      const placed = {}; Object.keys(g.pawns || {}).forEach(n => { placed[n] = [g.pawns[n][0] != null, g.pawns[n][1] != null]; });
      const msTotal = st === 'cue1' ? o.cueSec * 1000 : st === 'cue2' ? o.cueSec * 1000 + DROP_MS : st === 'guess1' || st === 'guess2' ? o.guessSec * 1000 : st === 'reveal' ? g.revealMs : 0;
      return {
        gameId: 'palette', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        cols: COLS, rows: ROWS,
        players: s.players.map((p, i) => ({ name: p.name, score: p.score || 0, chips: p.score || 0, place: p.place, alive: !p.gone, gone: !!p.gone, seat: i, pawn: p.pawn,
          placed: placed[p.name] || [false, false], gain: st === 'reveal' && g.last ? (p.name === g.giver ? g.last.gain : g.last.pts[p.name] || 0) : 0 })),
        stage: st || null, round: g.round || 0, rounds: g.rounds || 0, giver: g.giver || null, giverMe,
        cards: giverMe && st === 'cue1' ? g.cards.slice() : [], pick: giverMe || show2 ? g.pick : null,
        target: (giverMe && g.target != null) || show2 ? g.target : null,
        cues: (g.cues || []).slice(), used: (g.used || []).slice(), auto: (g.auto || []).slice(), pawns, beat: !!g.beatEnd, beatK: st === 'guess2' ? 1 : 0,
        last: show2 && g.last ? { per: g.last.per, pts: g.last.pts, gain: g.last.gain, inFrame: g.last.inFrame, pops: g.last.pops, step: g.last.step } : null,
        hist: over ? g.hist.map(h => ({ round: h.round, giver: h.giver, target: h.target, cues: h.cues.slice(), auto: h.auto.slice(), pawns: h.pawns, per: h.per, pts: h.pts, gain: h.gain })) : [],
        histN: (g.hist || []).length,
        ms: g.beatEnd ? Math.max(0, g.beatEnd - now) : g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.beatEnd ? DONE_MS : msTotal, beatMs: g.beatEnd ? Math.max(0, g.beatEnd - now) : 0,
        stageAgo: g.stageAt ? now - g.stageAt : 0,
        winners: g.winners || [], why: g.why || null,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, COLS, ROWS, N, LETTERS, COLORS, PAWNS, WORDS, MODS, MODOK, BAN, NAMED, FOREIGN, COMPARE, PLACE, FEEDBACK, COMPOUNDS, fold, DONE_MS, DROP_MS, FRAME_AT, POP_AT, HOLD_MS,
      coord, dist, ptsFor, darkCell, checkCue, readCue, nearest,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Palette = make(root.Engine);
})(this);
