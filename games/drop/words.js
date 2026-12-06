/* Fox & Owl: the word list (content, D13: per language). Our own English list, UK spelling: short, concrete nouns, many with
   two meanings (bank, bat, palm, seal, trunk, pitch), nothing regional and nothing East-Asian coded (docs/games/drop.md).
   THEMES doubles as the bots' head: a bot handler gives a theme's key as its clue (SEA · 3), and bot agents open the tiles
   that theme lists. A word may sit in several themes. Board words are every themed word, minus the theme keys themselves
   and the game's own vocabulary (so a bot clue is never a board word). Words are at most 10 letters (a tile is ~80 px). */
(function (root) {
  const THEMES = {
    SEA: ['Anchor', 'Whale', 'Shell', 'Wave', 'Ship', 'Octopus', 'Island', 'Harbour', 'Lighthouse', 'Crab', 'Mermaid', 'Deck', 'Seal', 'Net'],
    SPACE: ['Rocket', 'Moon', 'Star', 'Planet', 'Comet', 'Alien', 'Astronaut', 'Orbit', 'Telescope', 'Satellite'],
    KITCHEN: ['Knife', 'Spoon', 'Oven', 'Kettle', 'Fork', 'Pan', 'Apron', 'Fridge', 'Plate', 'Recipe', 'Jam'],
    MUSIC: ['Piano', 'Drum', 'Guitar', 'Violin', 'Trumpet', 'Choir', 'Opera', 'Concert', 'Organ', 'Record', 'Note', 'Band'],
    FOREST: ['Deer', 'Mushroom', 'Pine', 'Cabin', 'Axe', 'Moss', 'Acorn', 'Hunter', 'Path', 'Bear', 'Wolf'],
    WINTER: ['Snowman', 'Scarf', 'Sledge', 'Ice', 'Glove', 'Skate', 'Frost', 'Fireplace', 'Penguin', 'Igloo'],
    FARM: ['Cow', 'Tractor', 'Barn', 'Pig', 'Sheep', 'Hay', 'Egg', 'Goat', 'Fence', 'Scarecrow'],
    CIRCUS: ['Clown', 'Tent', 'Juggler', 'Lion', 'Ring', 'Acrobat', 'Elephant', 'Ticket', 'Cannon'],
    SCHOOL: ['Teacher', 'Pencil', 'Chalk', 'Desk', 'Bell', 'Exam', 'Ruler', 'Lesson', 'Library', 'Pupil'],
    HOSPITAL: ['Doctor', 'Nurse', 'Needle', 'Bandage', 'Pill', 'Ambulance', 'Bed', 'Heart', 'Mask'],
    TRAIN: ['Station', 'Ticket', 'Track', 'Tunnel', 'Engine', 'Whistle', 'Platform', 'Carriage', 'Steam'],
    AIRPORT: ['Pilot', 'Plane', 'Passport', 'Suitcase', 'Gate', 'Runway', 'Cloud', 'Wing'],
    GARDEN: ['Rose', 'Worm', 'Spade', 'Bee', 'Hose', 'Flower', 'Gnome', 'Seed', 'Snail', 'Bench'],
    CASTLE: ['King', 'Queen', 'Knight', 'Crown', 'Tower', 'Moat', 'Sword', 'Shield', 'Throne', 'Prince', 'Ghost', 'Armour'],
    DESERT: ['Camel', 'Cactus', 'Sand', 'Sun', 'Oasis', 'Pyramid', 'Snake', 'Scorpion', 'Mirage'],
    BEACH: ['Sand', 'Towel', 'Bucket', 'Umbrella', 'Wave', 'Shell', 'Kite', 'Parasol', 'Surfboard', 'Crab'],
    OFFICE: ['Printer', 'Stapler', 'Boss', 'Meeting', 'Coffee', 'Email', 'Desk', 'Computer', 'Lift', 'File'],
    FOOTBALL: ['Goal', 'Ball', 'Referee', 'Whistle', 'Stadium', 'Boot', 'Kick', 'Card', 'Net', 'Captain', 'Pitch'],
    THEATRE: ['Stage', 'Curtain', 'Actor', 'Mask', 'Ticket', 'Script', 'Spotlight', 'Ballet', 'Costume'],
    MAGIC: ['Wand', 'Rabbit', 'Hat', 'Card', 'Cape', 'Wizard', 'Potion', 'Witch', 'Crystal'],
    WEDDING: ['Ring', 'Cake', 'Dress', 'Veil', 'Bride', 'Flower', 'Church', 'Dance', 'Kiss', 'Toast'],
    BIRTHDAY: ['Cake', 'Candle', 'Balloon', 'Present', 'Party', 'Card', 'Crown', 'Hat', 'Clown', 'Game'],
    CAMPING: ['Tent', 'Torch', 'Fire', 'Map', 'Compass', 'Boot', 'Rope', 'Stove', 'Canoe'],
    BAKERY: ['Bread', 'Flour', 'Oven', 'Cake', 'Cookie', 'Pie', 'Baker', 'Roll', 'Crumb'],
    MONEY: ['Bank', 'Coin', 'Wallet', 'Gold', 'Safe', 'Purse', 'Tax', 'Cheque', 'Pound'],
    TIME: ['Clock', 'Watch', 'Calendar', 'Hour', 'Alarm', 'History', 'Spring'],
    LIGHT: ['Lamp', 'Candle', 'Torch', 'Star', 'Sun', 'Bulb', 'Laser', 'Mirror', 'Window'],
    FIRE: ['Match', 'Smoke', 'Candle', 'Fireplace', 'Chimney', 'Ash', 'Flame'],
    WATER: ['River', 'Rain', 'Fountain', 'Bath', 'Ice', 'Lake', 'Bottle', 'Glass', 'Well'],
    NIGHT: ['Moon', 'Bat', 'Dream', 'Pillow', 'Star', 'Ghost', 'Vampire', 'Pyjamas'],
    TREASURE: ['Crown', 'Ring', 'Coin', 'Medal', 'Gold', 'Map', 'Chest', 'Key', 'Island'],
    GLASS: ['Window', 'Mirror', 'Bottle', 'Lens', 'Vase', 'Glasses'],
    PAPER: ['Book', 'Letter', 'Map', 'Newspaper', 'Kite', 'Envelope', 'Stamp', 'Ticket', 'Note'],
    METAL: ['Sword', 'Coin', 'Robot', 'Key', 'Nail', 'Magnet', 'Anchor', 'Chain', 'Bell', 'Armour'],
    WOOD: ['Table', 'Chair', 'Axe', 'Boat', 'Pencil', 'Violin', 'Fence', 'Cabin', 'Log'],
    BIRD: ['Eagle', 'Feather', 'Nest', 'Egg', 'Parrot', 'Penguin', 'Swan', 'Wing', 'Robin', 'Crow', 'Duck'],
    INSECT: ['Bee', 'Ant', 'Spider', 'Fly', 'Moth', 'Butterfly', 'Beetle', 'Honey', 'Web'],
    DOG: ['Bone', 'Collar', 'Puppy', 'Lead', 'Bark', 'Kennel', 'Wolf', 'Poodle'],
    CAT: ['Lion', 'Mouse', 'Milk', 'Kitten', 'Whisker'],
    ROYAL: ['King', 'Queen', 'Crown', 'Palace', 'Throne', 'Prince', 'Castle'],
    CINEMA: ['Popcorn', 'Screen', 'Camera', 'Star', 'Director', 'Actor', 'Ticket', 'Hero'],
    MOUNTAIN: ['Rock', 'Goat', 'Cliff', 'Climber', 'Cave', 'Avalanche', 'Glacier', 'Eagle', 'Rope'],
    RIVER: ['Bridge', 'Boat', 'Fish', 'Frog', 'Beaver', 'Mill', 'Otter', 'Bank', 'Stream'],
    CITY: ['Taxi', 'Tower', 'Bus', 'Street', 'Park', 'Bridge', 'Traffic', 'Museum', 'Square'],
    CAR: ['Wheel', 'Engine', 'Tyre', 'Key', 'Road', 'Driver', 'Horn', 'Garage', 'Petrol', 'Boot'],
    ROBOT: ['Computer', 'Laser', 'Battery', 'Alien', 'Machine', 'Wire', 'Screen'],
    POLICE: ['Badge', 'Siren', 'Prison', 'Thief', 'Handcuffs', 'Officer', 'Whistle', 'Chase', 'Suspect'],
    HALLOWEEN: ['Pumpkin', 'Witch', 'Ghost', 'Bat', 'Skeleton', 'Vampire', 'Mask', 'Spider'],
    PIRATE: ['Treasure', 'Ship', 'Parrot', 'Map', 'Sword', 'Island', 'Anchor', 'Captain', 'Cannon', 'Flag'],
    ART: ['Brush', 'Paint', 'Canvas', 'Museum', 'Statue', 'Frame', 'Pencil'],
    FRUIT: ['Apple', 'Banana', 'Cherry', 'Lemon', 'Orange', 'Grape', 'Pear', 'Peach'],
    BATHROOM: ['Soap', 'Towel', 'Mirror', 'Bath', 'Brush', 'Sponge', 'Duck'],
    BABY: ['Bottle', 'Nappy', 'Pram', 'Rattle', 'Teddy', 'Cradle'],
    TOY: ['Teddy', 'Doll', 'Kite', 'Puzzle', 'Ball', 'Robot', 'Marble', 'Yo-yo'],
    ZOO: ['Lion', 'Elephant', 'Giraffe', 'Monkey', 'Penguin', 'Zebra', 'Keeper', 'Cage', 'Parrot'],
    JUNGLE: ['Monkey', 'Snake', 'Parrot', 'Vine', 'River', 'Jaguar', 'Gorilla'],
    SKY: ['Cloud', 'Kite', 'Plane', 'Rainbow', 'Balloon', 'Star', 'Sun', 'Storm'],
    WEATHER: ['Thunder', 'Lightning', 'Rain', 'Wind', 'Umbrella', 'Cloud', 'Storm', 'Frost'],
    TREE: ['Palm', 'Trunk', 'Bark', 'Branch', 'Leaf', 'Root', 'Apple', 'Pine', 'Nest'],
    TOOLS: ['Drill', 'Nail', 'File', 'Saw', 'Hammer', 'Bolt', 'Screw', 'Spade'],
    CLOTHES: ['Tie', 'Cap', 'Button', 'Scarf', 'Glove', 'Boot', 'Coat', 'Belt', 'Sock', 'Dress'],
    BODY: ['Hand', 'Heart', 'Eye', 'Nose', 'Tooth', 'Bone', 'Chest', 'Palm', 'Pupil', 'Foot'],
    ELEPHANT: ['Trunk', 'Tusk', 'Ear', 'Peanut', 'Circus', 'Memory'],
    TENNIS: ['Racket', 'Ball', 'Court', 'Net', 'Serve', 'Match'],
    DETECTIVE: ['Pipe', 'Suspect', 'Mystery', 'Footprint', 'Hat', 'Coat', 'Witness', 'Lens']
  };
  // the game's own vocabulary never lies on the board (a clue could not say it; a tile could not be told from a team)
  const BAN = ['FOX', 'OWL', 'CLUE', 'DROP', 'BURN', 'BLANK', 'HANDLER'];
  const KEYS = Object.keys(THEMES);
  const set = {};
  KEYS.forEach(k => THEMES[k].forEach(w => { set[w.toUpperCase()] = 1; }));
  const WORDS = Object.keys(set).filter(w => KEYS.indexOf(w) < 0 && BAN.indexOf(w) < 0 && w.length <= 10).sort();
  // the themes each word belongs to (bots read it)
  const TAGS = {};
  KEYS.forEach(k => THEMES[k].forEach(w => { const u = w.toUpperCase(); (TAGS[u] = TAGS[u] || []).push(k); }));
  const api = { THEMES, KEYS, WORDS, TAGS, BAN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DeadDropWords = api;
})(typeof self !== 'undefined' ? self : this);
