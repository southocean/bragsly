/* Pass the Pencil: the English starter prompts, plus what the bots and the reveal need to read English.
   - prompts: things to draw. Each is concrete and drawable in a minute with a finger (a thing, someone doing something,
     one twist), short enough to read at a glance (max 60 characters), and funny to see go wrong. Everyday European and
     international life; nothing about nationalities, nothing sexual or cruel; no brand names; no famous people. Original
     lines, not taken from any published deck. A player is offered 3 of these as ideas when writing (or writes their own);
     a bot or the clock picks one.
   - drift: the bots' "mishearing" when they guess a human drawing: a word in the earlier text swapped for a neighbour.
   - nouns: what a bot drops in when no drift word fits ("A wizard losing his umbrella").
   - stop: little words ignored when the reveal compares the first prompt with the last guess ("Full circle!").
   Another language adds prompts.<lang>.js with the same shape. */
(function (root) {
  const prompts = [
    // animals up to something
    'A cat stuck in a tree', 'A dog walking its owner', 'A fish in a bowl on a bus', 'A penguin on holiday', 'A goose chasing a postman',
    'A snail winning a race', 'A pigeon stealing a chip', 'A cow on a trampoline', 'A spider knitting a jumper', 'A horse in a lift',
    'An owl doing homework', 'A duck wearing wellies', 'A shark at the dentist', 'A hedgehog hugging a balloon', 'A bear in a sauna',
    'A giraffe in a tiny car', 'A crab directing traffic', 'A frog proposing to a frog', 'A bee with a briefcase', 'A tortoise on a skateboard',
    'A snake tied in a knot', 'A rabbit pulling a magician out of a hat', 'A seagull on a lifeguard chair', 'A squirrel hiding a coin', 'A dog on the phone',
    // home and everyday
    'A sofa floating down a river', 'A toaster launching toast into space', 'A fridge full of socks', 'A washing machine eating a sock', 'Too many candles on a cake',
    'A bed on the roof', 'A lamp afraid of the dark', 'A plant taller than the house', 'An umbrella turned inside out', 'A cup of tea in a storm',
    'A flat-pack wardrobe with one screw left', 'A ghost doing the washing up', 'A shower with only cold water', 'A doorbell nobody answers', 'A broom that flies on its own',
    'A sandwich too tall to eat', 'A key under the doormat', 'A clock running away', 'A tap that drips forever', 'Grandma on a motorbike',
    // people and jobs
    'A chef juggling eggs', 'A pilot asleep at the wheel', 'A teacher with eyes in the back of her head', 'A firefighter rescuing a cat', 'A dentist afraid of teeth',
    'A detective with a giant magnifying glass', 'A barber with no hair', 'A waiter dropping a tray', 'A lifeguard who cannot swim', 'A knight afraid of a mouse',
    'A wizard losing his hat', 'A king doing his own laundry', 'A robot falling in love', 'A vampire at the beach', 'A zombie at a job interview',
    'A superhero stuck in traffic', 'A pirate with a parrot on each shoulder', 'An astronaut eating soup', 'A cowboy riding a vacuum cleaner', 'A mermaid on dry land',
    'A ninja tripping over a cat', 'A baby driving a car', 'A dancer with two left feet', 'A grandpa doing a backflip', 'A queen at the supermarket',
    // parties, holidays, weather
    'A snowman at the beach', 'A sunburnt tourist', 'A tent blowing away', 'A suitcase that will not close', 'A plane full of dogs',
    'A beach with one umbrella and a hundred people', 'Skiing down a staircase', 'A sandcastle in the rain', 'A birthday party for a goldfish', 'A disco ball at a funeral',
    'A wedding cake falling over', 'Fireworks scaring a cat', 'A rainbow made of spaghetti', 'A cloud raining on just one person', 'A volcano making pancakes',
    'A lighthouse on top of a mountain', 'A boat in a bathtub', 'A hot air balloon tied to a dog', 'A train going through a house', 'A taxi on the moon',
    'Camping in the living room', 'A queue for the toilet at a festival', 'A sauna in the snow', 'A Christmas tree upside down', 'A kite stuck on a church',
    // food
    'A pizza with every topping', 'A banana slipping on a person', 'A sad potato', 'A carrot on a diet', 'A burger with legs',
    'An egg hatching a chick wearing sunglasses', 'Soup with a fly in it', 'A cheese moon', 'Spaghetti trying to escape', 'An ice cream melting on a dog',
    'A cake that is a hamburger', 'A doughnut used as a lifebuoy', 'A coffee that is far too strong', 'A lemon being squeezed into a hug', 'A watermelon wearing a helmet',
    // phones, work, school
    'A phone at one percent', 'A selfie with a bear', 'A laptop on fire', 'A video call with a cat on the keyboard', 'A robot vacuum chasing a dog',
    'A homework-eating dog', 'An exam that is just a drawing of a duck', 'A meeting that should have been an email', 'A printer that hates everyone', 'A boss hiding under the desk',
    'A school bus full of grannies', 'A library where the books read people', 'A stapler biting a finger', 'A traffic light with feelings', 'A lift stopping at every floor',
    // sport and games
    'A football bigger than the goal', 'A tennis match with one racket', 'A marathon runner carrying a sofa', 'A goalkeeper made of jelly', 'Chess played by two cats',
    'A swimmer in a bathtub race', 'A bowling ball in a china shop', 'A golf ball in a soup bowl', 'A cyclist with square wheels', 'A referee giving a red card to a dog',
    // the weird and the wonderful
    'A monster under the bed afraid of the kid', 'A dragon with a cold', 'An alien asking for directions', 'A haunted bouncy castle', 'A treasure map that leads home',
    'A rocket made of cardboard', 'A unicorn stuck in a car wash', 'A tooth fairy with a bag of money', 'A mummy unravelling', 'A sock puppet with a moustache',
    'A crown on a pigeon', 'A tiny door in a tree', 'A heart wearing a bandage', 'A ghost wearing sunglasses', 'An eye on a stick',
    'A shadow that does its own thing', 'A sun that needs sunglasses', 'The moon eating a cookie', 'A star falling into a teacup', 'A time machine made from a fridge'
  ];
  const drift = {
    cat: 'dog', dog: 'wolf', fish: 'boat', bird: 'plane', goose: 'swan', snail: 'slug', pigeon: 'parrot', cow: 'horse', horse: 'donkey', spider: 'octopus',
    owl: 'cat', duck: 'chicken', shark: 'dolphin', hedgehog: 'cactus', bear: 'dog', giraffe: 'lamp post', crab: 'lobster', frog: 'toad', bee: 'fly',
    tortoise: 'rock', snake: 'worm', rabbit: 'mouse', seagull: 'pigeon', squirrel: 'rat', penguin: 'waiter', sofa: 'bed', toaster: 'printer', fridge: 'wardrobe',
    sock: 'glove', cake: 'hat', candle: 'pencil', bed: 'boat', lamp: 'mushroom', plant: 'tree', umbrella: 'mushroom', tea: 'soup', ghost: 'sheet',
    shower: 'waterfall', clock: 'pizza', grandma: 'witch', chef: 'doctor', pilot: 'bird', teacher: 'robot', firefighter: 'plumber', dentist: 'vampire',
    detective: 'spy', barber: 'gardener', waiter: 'penguin', knight: 'robot', wizard: 'witch', king: 'clown', robot: 'fridge', vampire: 'bat', zombie: 'mummy',
    superhero: 'bird', pirate: 'sailor', astronaut: 'diver', cowboy: 'farmer', mermaid: 'fish', ninja: 'burglar', baby: 'grandpa', queen: 'bride',
    snowman: 'ghost', tourist: 'lobster', tent: 'kite', suitcase: 'box', plane: 'bird', beach: 'desert', sandcastle: 'cake', rainbow: 'bridge',
    volcano: 'chimney', lighthouse: 'candle', train: 'snake', taxi: 'rocket', moon: 'cookie', sun: 'orange', pizza: 'clock', banana: 'moon', potato: 'rock',
    carrot: 'nose', burger: 'face', egg: 'ball', soup: 'pond', cheese: 'moon', spaghetti: 'hair', doughnut: 'tyre', coffee: 'oil', lemon: 'sun',
    watermelon: 'football', phone: 'brick', laptop: 'sandwich', printer: 'oven', boss: 'baby', library: 'shop', football: 'planet', chess: 'draughts',
    dragon: 'dinosaur', alien: 'frog', crown: 'birthday cake', unicorn: 'horse', mummy: 'toilet roll', heart: 'tomato', eye: 'egg', star: 'starfish', tree: 'broccoli',
    car: 'bath', boat: 'shoe', house: 'tent', mountain: 'pyramid', rocket: 'carrot', flower: 'sun', money: 'leaves', key: 'spoon', book: 'sandwich'
  };
  const nouns = ['an umbrella', 'a goose', 'a trombone', 'a sock', 'a cactus', 'a pineapple', 'a lobster', 'a wheelbarrow', 'a hedgehog', 'a toaster',
    'a moustache', 'a jellyfish', 'a bicycle', 'a teapot', 'a snowman', 'a volcano', 'a mermaid', 'a sausage', 'a dinosaur', 'a ladder'];
  const stop = ['a', 'an', 'the', 'of', 'in', 'on', 'at', 'to', 'with', 'and', 'or', 'is', 'are', 'its', 'it', 'his', 'her', 'their', 'my', 'your',
    'for', 'from', 'by', 'into', 'up', 'down', 'that', 'this', 'who', 'one', 'some', 'very', 'too', 'just', 'no', 'not', 'be', 'being', 'doing', 'out', 'over'];
  const api = { prompts, drift, nouns, stop };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PencilPrompts = api;
})(typeof self !== 'undefined' ? self : this);
