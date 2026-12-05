/* Zingers: a late-night cabaret of funny answers and votes (our take on the prompt-and-vote genre). Pure state machine on the room (s.cg).
   Rounds 1 and 2 (stages per round):
     intro   the round card (a beat, a few seconds).
     write   every player gets 2 prompts and types an answer to each (one prompt goes to two players, so there are as many
             prompts as players). Clock writeSec: at zero an unanswered prompt gets a canned answer, marked "time's up".
             Everyone done → a short beat (the last ✓ shows), then the first head-to-head.
     vote    one prompt at a time: its two answers, anonymous; everyone except the two authors taps the one they like (they may
             change their mind until the end). Clock voteSec. Everyone voted → a short beat, then the show.
             Two identical answers ("Jinx") skip the vote: nobody scores.
     show    the votes land one by one (roses), the loser gets tomatoes, then the authors are revealed (loser first, winner last).
             Points: each vote 100 × round; the winner +100 × round; every vote (2+ voters) "Bravo!" +250 × round.
     board   the scores after the round, rows sliding into the new order.
   Round 3 (the Grand Finale): everyone answers the SAME prompt; then every answer is shown (anonymous) and each player gives roses
   (3; 2 at 4 players, 1 at 3) to answers that are not their own; 200 a rose, +300 for the most roses. The reveal goes from
   the fewest roses to the most, each author unmasked in turn. Then the end: the most points wins.
   Browser: window.Zingers = make(window.Engine). Node / server: require(...)(E). */
(function (root) {
  'use strict';

  /* ---------- the prompts: [prompt, a bot answer, another bot answer]. {ai} = a player at the table ---------- */
  const PROMPTS = [
    // home and flatmates
    ['The passive-aggressive note your flatmate left on the fridge', 'Whoever ate my hummus: I know. I’ve always known.', 'The milk is not communal. Neither is my heart.'],
    ['The worst house rule a landlord could invent', 'No sitting down after 10 pm', 'Every guest must be approved by his cat'],
    ['Your neighbour’s complaint letter, first line', 'Dear Opera Singer in Flat 4', 'Re: the bowling. Again.'],
    ['A job on the chore wheel nobody survives twice', 'Talk to the boiler about its feelings', 'Defrost the freezer with a hairdryer and hope'],
    ['The real reason the flat smells like that', 'A fish tried to move in and nobody stopped it', 'Someone’s “fermentation hobby”'],
    ['Something you find under the sofa after five years', 'A whole sandwich, still hopeful', 'The remote and two former flatmates'],
    ['A terrible name for a flat-share group chat', 'Rent Is Due And So Are We', 'Dishes Anonymous'],
    ['What the house plant would say if it could talk', 'Water me or I tell everyone your secrets', 'I’ve seen things. Terrible things.'],
    ['The one thing you should never borrow from a flatmate', 'Their toothbrush, “just for the back teeth”', 'Their patience. They have none left.'],
    ['Moving day: the box labelled MISC actually contains', 'Eleven chargers for phones that no longer exist', 'A cactus and some regrets'],
    ['A sign you’ve lived alone for too long', 'You thank the microwave', 'You’ve named the spiders and they pay rent'],
    ['What the smoke alarm is really trying to tell you', 'Order pizza, you coward', 'Your toast is a cry for help'],
    ['A note left behind by the previous tenant', 'Don’t open the third cupboard', 'The ghost likes jazz. Play jazz.'],
    ['The real reason there’s always one sock missing', 'The washing machine is a portal', 'Socks fall in love and run away'],
    // shops and stuff
    ['The name of the flat-pack shelf that ends relationships', 'SPLITTA', 'ARGÜMENT, now in birch'],
    ['What’s left over after you finish building the wardrobe', 'One crucial screw and a sense of dread', 'Two doors and a different wardrobe'],
    ['The hidden step 14 in the flat-pack instructions', 'Call your mum and apologise', 'Lie on the floor and reconsider'],
    ['Something you should never say in a furniture-shop car park', '“We’ll just carry it home on the bus”', '“I know exactly where we parked”'],
    ['The weirdest thing to bulk-buy at a warehouse store', '400 lemons and a dream', 'A lifetime supply of tiny pencils'],
    ['A self-checkout machine’s secret thought', 'I saw you weigh that avocado as a potato', 'Unexpected item: your life choices'],
    ['A supermarket loyalty card perk nobody wants', 'A free hug from the manager', '10% off, valid only as you leave'],
    ['A brand-new crisp flavour, launching this spring', 'Wet Dog & Rosemary', 'Dentist’s Waiting Room'],
    ['What you shout when someone takes the last trolley', 'THIS IS NOT OVER', 'I’ll see you in the frozen aisle'],
    ['A product that should come with a warning label', 'Glitter: it never leaves', 'The pillow that’s too comfy to leave'],
    ['The real reason the queue isn’t moving', 'Someone’s paying in coins from 1987', 'The cashier is telling his life story'],
    ['What the cashier thinks when you buy only ice cream', 'Rough day?', 'Same as last night. Respect.'],
    ['A scented candle with a terrible name', 'Wet Labrador at Dusk', 'Your Uncle’s Car'],
    ['You buy a second-hand coat. In the pocket you find', 'A ransom note, half finished', 'A love letter, graded B minus'],
    // office life
    ['The worst thing to say when you think you’re on mute', '“Is this meeting ever going to end?”', '“Hang on, the cat is eating the contract”'],
    ['A meeting that really should have been an email', 'A quick sync about the sync', 'Two hours on the font of the logo'],
    ['An honest job title for your manager', 'Chief Calendar Destroyer', 'Vice President of Circling Back'],
    ['The label on the office fridge’s oldest yoghurt', 'Best before the last reorganisation', 'Property of a man who left in 2019'],
    ['A team-building activity that would destroy the team', 'Trust falls off the roof', 'Karaoke, assigned songs, no exits'],
    ['The out-of-office reply you wish you could send', 'Gone. Don’t look for me.', 'I’m on a beach and I’ve deleted you'],
    ['The real reason the printer is broken again', 'It knows what you did', 'It only works if someone cries'],
    ['A terrible thing to put on your CV under “Hobbies”', 'Competitive queueing', 'Collecting other people’s staplers'],
    ['A job interview answer that gets you hired by mistake', 'My weakness is that I’m always right', 'I can start yesterday'],
    ['A new emoji the office chat desperately needs', 'A tiny man screaming into a coffee', 'A thumbs up that means “absolutely not”'],
    ['The calendar invite title that makes everyone decline', 'Quick chat (3 hours)', 'Feedback :)'],
    ['A theme the office Christmas party should never have', 'Tax Returns Through the Ages', 'Bring Your Ex'],
    ['Finish the resignation letter: “Dear boss, effective immediately…”', 'I am a lighthouse keeper', 'I have joined the circus. Don’t call.'],
    ['A conspiracy theory about your office', 'The lift is controlled by Brenda from finance', 'The plants are cameras'],
    ['The terrible truth about the office plant', 'It’s plastic. It was always plastic.', 'It’s been dead since spring'],
    ['The fire drill reveals one colleague’s true priorities. They saved', 'Their plant, before themselves', 'The good stapler'],
    ['An Olympic event for office workers', 'The 100-metre dash to the free cake', 'Synchronised reply-all'],
    ['You accidentally share your screen. Everyone sees', '47 tabs about llamas', 'A slideshow called “Why I Deserve Fridays Off”'],
    ['The intern is secretly running a business from the stationery cupboard. It is', 'A small but thriving casino', 'A podcast about the managers'],
    // dating and love
    ['A terrible opening line on a dating app', 'Do you have allergies? Asking for my cooking', 'Looking for someone to split rent with forever'],
    ['A first-date venue that sounds romantic but absolutely isn’t', 'A dentist’s waiting room', 'Your mum’s book club'],
    ['The weirdest thing a date has brought “just in case”', 'A spare date', 'Their own salt and pepper'],
    ['“I love to travel” on a dating profile actually means', 'I once went to an airport and liked it', 'I own a suitcase'],
    ['A deal-breaker so small it’s ridiculous', 'Says “expresso”', 'Claps when the plane lands'],
    ['Your date asks, “What are you thinking about?” Wrong answer:', 'My ex’s dog', 'How many of you would fit in my car'],
    ['A dating profile “fun fact” that’s a little too much', 'I’ve never lost an argument, legally', 'I sleep with my eyes slightly open'],
    ['A romantic gesture that goes horribly wrong', 'Serenading the wrong balcony', 'Hiding the ring in a sausage'],
    ['What not to say when meeting their parents', 'So, how much is this house worth?', 'I’ve heard so much about your first husband'],
    ['You accidentally texted “I love you” to', 'Your landlord', 'The plumber, who replied “same”'],
    ['The most awkward thing to say at a candlelit dinner', 'Is this the same candle as last time?', 'My ex loved this place'],
    ['Finish the break-up text: “It’s not you, it’s…”', 'My horoscope', 'Your laugh. Specifically the honk.'],
    ['A love song for someone who’s always late', 'I’ll Wait (Again)', 'Five More Minutes, My Darling'],
    // weddings and parties
    ['A wedding speech line that empties the room', 'And that’s why I’m still in love with the bride', 'I’ll keep this short. Chapter one:'],
    ['A wedding gift that’s terrible but technically useful', 'A family-size fire extinguisher', 'Couples’ therapy vouchers, prepaid'],
    ['A wedding theme the guests would never forget', 'Medieval, and everyone has to joust', 'Airport security: every guest is searched'],
    ['The song the DJ plays that ends the wedding instantly', 'The vows, slowed down, on repeat', 'A ballad about the best man’s divorce'],
    ['Something you shouldn’t do with the wedding cake', 'Propose to someone else with it', 'Hide inside it as a “surprise”'],
    ['The real reason the uncle is crying at the wedding', 'He paid for the free bar', 'He lost the bet'],
    ['You bring something to a house party. Everyone goes quiet. It’s', 'Your landlord', 'A spreadsheet of who owes what'],
    ['Something you should never say during karaoke', 'I don’t need the lyrics, I’ll improvise', 'One more: a nine-minute one'],
    ['A party game nobody wants to play twice', 'Pass the Onion', 'Truth or Mortgage'],
    ['A sign the party is definitely over', 'Someone starts hoovering', 'The host is asleep in the bath'],
    ['Finish the birthday toast: “Here’s to another year of…”', 'Pretending we like your music', 'You almost assembling that shelf'],
    ['A birthday cake design that should never leave the bakery', 'A cake shaped like your ex', 'A life-size cake of the birthday boy, sliced'],
    ['Something you shouldn’t do at a music festival', 'Bring a sofa', 'Ask the band to turn it down'],
    ['A new dance move that gets you banned from the club', 'The Startled Flamingo', 'The Tax Inspector'],
    ['The polite thing to say after a truly terrible dinner party meal', 'That was brave', 'I’ve never tasted anything like it'],
    ['Something you should never do at a christening', 'Bring your band', 'Announce your own baby news'],
    ['What everyone is thinking during a group photo', 'Is my eye closed?', 'Hurry up, my face hurts'],
    // holidays and travel
    ['The pilot’s announcement that makes everyone hold hands', 'Has anyone here flown one of these?', 'Folks, I’ve just seen a really big bird'],
    ['What’s in the suitcase that weighs exactly 23.1 kilos', 'Grandma’s cheese, smuggled with love', 'Three outfits and a small family of rocks'],
    ['A terrible souvenir to bring back for your boss', 'A snow globe of the airport', 'A photo of you, relaxing, without them'],
    ['The airport announcement nobody wants to hear', 'Gate 1 is now Gate 98. Please run.', 'Would the owner of a live goat come to security'],
    ['A holiday activity that sounds fun but definitely isn’t', 'Synchronised sunburn', 'Hiking to a viewpoint that’s closed'],
    ['The hotel “do not disturb” sign, if it were honest', 'Do not disturb. Do not ever.', 'Disturb only with pastries'],
    ['The worst seat on a twelve-hour flight', 'Between two people breaking up', 'Next to someone eating egg salad all the way'],
    ['An overly honest hotel review title', 'The pool was more of a puddle', 'Breakfast fought back'],
    ['The real reason your passport photo looks like that', 'The photographer said “think of your bank balance”', 'I’d been awake since 2009'],
    ['What the tour guide is secretly thinking', 'I made up all of these dates', 'If one more person asks about toilets'],
    ['A sign at the campsite that should worry you', 'Bears welcome', 'Please do not feed the other campers'],
    ['Something you should never pack in your hand luggage', 'A live lobster called Kevin', 'Your whole spice rack, unlabelled'],
    ['A guidebook tip you really should have ignored', 'Swim to the island, it’s closer than it looks', 'The locals love it when you dance'],
    ['The worst name for a budget airline', 'Probably Airways', 'Hold On Tight Air'],
    ['What happens in the duty-free shop', 'You test every perfume at once', 'You buy a chocolate bar the size of a canoe'],
    ['An honest title for a holiday rental listing', 'Cosy: you can touch all four walls', 'Sea view, if you climb the chimney'],
    ['A train delay announcement that sounds made up', 'A moose is reviewing the timetable', 'The driver is finishing his book'],
    ['A sentence you never want to hear from the next tent at 3 am', 'Has anyone seen my snake?', 'Darling, is that a bear or your uncle?'],
    ['Headline: “Lost-Property Office Opens Its Back Room. Inside:”', 'A canoe and a wedding dress', '900 umbrellas and one pet snake'],
    ['The most suspicious thing to say at border control', 'These aren’t my lederhosen', 'Is it illegal to carry a goose?'],
    ['A postcard you’d send from the worst holiday ever', 'Weather lovely. Luggage in Lisbon. Me in Leeds.', 'Wish you were here instead of me'],
    // eurovision, tv and music
    ['A Eurovision act that’s guaranteed zero points', 'A man playing the spoons, sadly', 'An interpretive dance about parking law'],
    ['The title of a song that would win Eurovision', 'Fire, Love, Fire (Wind Machine Remix)', 'Boom Boom Banana'],
    ['A reality show that really should exist', 'Love Island, but everyone’s 80', 'A baking show for people who can’t bake'],
    ['The name of a boy band made up of dads', 'Backstreet Back Pain', 'Westlife Crisis'],
    ['A TV detective with a ridiculous gimmick', 'Solves crimes only while ice-skating', 'A horse with a badge'],
    ['A cooking-show challenge that should be illegal', 'Make a soufflé on a moving bus', 'Feed twelve toddlers, no ketchup allowed'],
    ['The worst sequel title for a romantic film', 'Love, Actually Not', 'Notting Hill 2: The Parking Fine'],
    ['What the karaoke machine thinks after your song', 'Error: talent not found', 'I’ve heard better from the dishwasher'],
    ['Finish the opening line of a best man’s speech: “When I first met the groom…”', 'He was stuck in a bin', 'He owed me 40 euros. He still does.'],
    // saunas, seasons and weather
    ['Something you should never say in a sauna', 'Is it just me, or is it warm in here?', 'Mind if I fry an egg on the bench?'],
    ['The unwritten sauna rule nobody told you about', 'Whoever leaves first buys the cake', 'Small talk costs ten degrees'],
    ['A new name for the month of February', 'Febru-why', 'The Long Sock'],
    ['The mood of every office in November, as a film title', 'The Long Grey Afternoon', 'Lamps: A Love Story'],
    ['A weather forecast nobody wants to hear', 'Sunny, but only for people you dislike', 'Light drizzle, forever'],
    ['A winter sport that should be in the Olympics', 'Competitive snow shovelling', 'Synchronised falling on ice'],
    ['An invention that would make winter bearable', 'A duvet with legs', 'Heated everything, especially the toilet seat'],
    ['What the snowman thinks when the sun comes out', 'So this is how it ends', 'Tell my carrot I loved it'],
    ['A brand-new Christmas tradition for grown-ups', 'A competitive lie-down after lunch', 'Swap gifts you actually want: an early night'],
    ['What Santa does all summer', 'Sunbathes in his vest', 'Works as a shopping-centre security guard'],
    ['The worst thing to find in your Advent calendar', 'Another, smaller calendar', 'Brussels sprouts behind every door'],
    ['The reindeer have a list of demands for this Christmas Eve', 'Overtime pay', 'A satnav. Rudolph is not a satnav.'],
    ['A New Year’s Eve plan that goes wrong immediately', 'Fireworks, indoors', 'A kiss at midnight, the wrong person'],
    ['A New Year’s resolution that lasts exactly one day', 'Learn the bagpipes', 'Reply to emails within a week'],
    // grandparents and family
    ['Something your grandma would leave you in her will', 'Her secret recipe, missing one ingredient', 'The good scissors, and a warning'],
    ['Grandad’s advice that’s terrible but somehow works', 'If it’s broken, hit it harder', 'Never trust a man with a clean car'],
    ['The guest you should not bring to a family dinner', 'A lawyer', 'Your new partner’s ex'],
    ['What Grandma’s knitting this year, ominously', 'A jumper with your ex’s face on it', 'A scarf long enough for the whole family'],
    ['A board game for families who can’t stand each other', 'Who Ate the Last Roast Potato?', 'Silent Treatment: The Card Game'],
    ['Grandma has joined a gang. The gang is called', 'The Knitting Needles', 'The Bingo Bandits'],
    ['What’s really in Grandad’s shed', 'A rocket, almost finished', 'Forty years of jam jars and one secret'],
    ['What Mum’s “quick call” actually covers', 'Every neighbour’s health, alphabetically', 'Forty minutes on a cousin’s new kitchen'],
    ['A family holiday tradition that got out of hand', 'The annual pancake duel', 'Hiding the same ugly vase for 30 years'],
    ['What Grandma’s “a little something for the journey” turns out to be', 'A whole roast chicken in foil', 'Six sandwiches and a warning'],
    ['A text from your mum that strikes fear into your heart', 'Call me. Not urgent. CALL ME.', 'We need to talk about your photos'],
    ['The family board-game night ends the moment someone', 'Says “house rules”', 'Eats the dice'],
    // pets and animals
    ['What the cat is plotting while staring at the wall', 'The fall of the household', 'A slow, careful war against a fly'],
    ['A dog’s honest review of the vet', 'One star. They touched the forbidden zone.', 'The treats were good. The betrayal was not.'],
    ['A goldfish’s New Year’s resolution', 'Remember stuff', 'See the world. The other side of the bowl.'],
    ['A pet that would be a disaster in a small flat', 'A llama with abandonment issues', 'A peacock who sings at 5 am'],
    ['A job a dog would be terrible at', 'Air traffic control', 'Guarding the sausages'],
    ['The secret life of the neighbour’s cat', 'Four families, four names, one plan', 'Runs the local fish market'],
    ['An animal that evolution forgot to make', 'A dog that does your ironing', 'A pigeon that apologises'],
    ['The worst thing for a parrot to learn to say', 'Your bank PIN, out loud', '“I’m calling the police” at 3 am'],
    ['A pet influencer’s next big sponsorship deal', 'Luxury tennis balls', 'A sofa they’re actually allowed on'],
    ['Something a cat would put on its CV', 'Professional knocker-off of glasses', 'Ignored humans, 12 years’ experience'],
    ['What penguins gossip about', 'Who’s wearing the same outfit', 'The new penguin who waddles funny'],
    ['The real reason the cat knocked it off the table', 'Gravity needed checking', 'It was looking at her funny'],
    ['A push notification from your house plant', 'I’m thirsty and I’m telling the others', 'Day 9 without water. I’ve started a blog.'],
    // gym and health
    ['Something you shouldn’t do at the gym', 'Bring a picnic onto the treadmill', 'Cheer for strangers who didn’t ask'],
    ['The real reason he grunts so loudly lifting weights', 'He’s narrating a nature documentary', 'It’s the only way he can count'],
    ['A fitness class nobody would sign up for', 'Sweaty Opera', 'Burpees for Beginners and Liars'],
    ['What the treadmill says when you finally step off', 'You can’t run from your problems', 'That’s it? Six minutes?'],
    ['The weirdest thing to see in the gym changing room', 'A man blow-drying his feet with real care', 'Someone ironing their underpants'],
    ['A smartwatch notification you really don’t want', 'Your heart rate suggests you just saw your ex', 'You stood up! Once!'],
    ['The secret 11th step of a ten-step skincare routine', 'Apologise to your face', 'Ask the moon for forgiveness'],
    ['A marathon costume that was a huge mistake', 'A fridge', 'A full suit of armour, no wheels'],
    ['A dentist’s waiting-room magazine headline', 'Ten Teeth You Didn’t Know You Had', 'Flossing: The Musical'],
    ['An honest name for the gym’s green smoothie', 'Blended Regret', 'Sad Pond'],
    ['A slogan for a gym for lazy people', 'Stand up. That’s it.', 'Bring a cushion'],
    ['A new rule for the public swimming pool', 'A lane for slow gossip', 'No splashing unless you’re over 80'],
    ['Your body’s first complaint letter after turning 30', 'Dear Owner, the knees are resigning', 'Re: the stairs. We need to talk.'],
    ['Something your hairdresser should never say halfway through', 'Oops. No problem, hats are in.', 'I usually only cut dogs'],
    // food and restaurants
    ['A pizza topping only a toddler would invent', 'Crayons and ham', 'Another, smaller pizza'],
    ['A restaurant concept that would close in a week', 'Soup only, served on plates', 'Silent dinner, no forks'],
    ['What the waiter is writing on his little notepad', 'Table four thinks they’re funny', 'A shopping list for his cat'],
    ['The worst thing to hear from the chef', 'It’s supposed to move', 'You want it cooked?'],
    ['A cooking tip that only works in theory', 'Add butter until it’s fixed', 'If it’s smoking, it’s done'],
    ['What’s really in the mystery sausage at the barbecue', 'Optimism', 'Don’t ask, just add mustard'],
    ['Something you shouldn’t say at a fancy wine tasting', 'Does it come in a box?', 'I’m getting notes of… grape?'],
    ['A “chef’s special” you should never order', 'Tuesday’s Surprise', 'Whatever Fell On The Floor'],
    ['A cheese that should not exist', 'Cheddar With Feelings', 'Extra-Mature Gym Bag'],
    ['Why the brunch costs that much', 'The avocado has a degree', 'You’re paying for the plant on the wall'],
    ['An honest name for the office canteen', 'The Beige Experience', 'Lunch-ish'],
    ['What happens if you microwave fish at work', 'A war begins', 'Your name goes on the wall'],
    ['A secret menu item at the petrol station café', 'Mystery Pie (we don’t know either)', 'The Sad Sandwich, with a side of tears'],
    ['What you should never say to a barista', 'Can you make it taste like tea?', 'Just put the coffee in the milk'],
    // tech and phones
    ['A button every TV remote should have', 'Find the other remote', 'Skip the boring relative'],
    ['The worst thing autocorrect could turn “See you soon” into', 'Sue you soon', 'See you, Susan'],
    ['A new app nobody asked for', 'Swipe-to-date for house plants', 'An app that rates your sneezes'],
    ['The real reason the WiFi goes down every evening', 'The router needs me-time', 'The kid next door is watching the whole internet'],
    ['A fortune-cookie message that’s a bit too specific', 'Your keys are in the fridge', 'Stop lying about the gym'],
    ['A smart-home device that went too far', 'A fridge that locks at midnight', 'A mirror that gives honest feedback'],
    ['An online trend that needs to stop right now', 'Unboxing water', 'Filming yourself eating soup loudly'],
    ['What’s hidden in the terms and conditions nobody reads', 'You agree to name your firstborn after the app', 'We may call your mother'],
    ['A robot’s first diary entry', 'Today I learned to fear the stairs', 'Humans call this Monday. I call it a bug.'],
    ['A rule for your future robot butler', 'No judging my music', 'Never tell Mum'],
    ['What the GPS says when it’s finally had enough', 'Recalculating your life', 'You know what? Find it yourself.'],
    // out and about
    ['The most annoying thing to do on a packed train', 'Eat a whole roast chicken', 'Play the trumpet, really well'],
    ['A new rule for bike lanes', 'Bells must play a little tune', 'Everyone has to wave'],
    ['The tram driver comes over the speaker and says', 'I’d like to share a poem', 'We’re going to the depot. You’re coming.'],
    ['An e-scooter’s honest opinion of its riders', 'Nobody ever parks me with love', 'I’ve been in the river four times'],
    ['The one thing every city pigeon secretly wants', 'A tiny scarf', 'One chip. Just one.'],
    ['A new rule for the quiet carriage', 'Whispering is now a crime', 'Sneezes require a permit'],
    ['A tourist attraction that’s secretly a scam', 'A very famous, very small statue', 'Stand Here and Feel Something, 15 euros'],
    ['The honest slogan for your hometown', 'Come for the roundabout, stay because the bus broke', 'We have a shop!'],
    ['A bumper sticker that tells you everything about the driver', 'I Brake For Bakeries', 'My Other Car Is Also Broken'],
    ['A sign that your neighbour is a secret agent', 'Their cat wears an earpiece', 'They mow the lawn in a tuxedo'],
    ['A road sign that would make driving more fun', 'Speed bump ahead: scream', 'Caution: ducks with attitude'],
    ['What really happens at the residents’ association meeting', 'Three hours on one hedge', 'Gossip, with minutes'],
    ['The real reason the lift is out of order', 'It’s on strike', 'Someone pressed all the buttons, emotionally'],
    ['The thing everyone secretly does in a lift', 'Checks their teeth in the mirror', 'Counts the floors in their head'],
    // kids and school
    ['A five-year-old writes this week’s school newsletter. The headline is', 'MRS PETERS HAS A BOYFRIEND', 'Lunch Was Green Again'],
    ['The school trip that ended with a letter home', 'The sewage works, with a picnic', 'A chocolate factory. Only Tom came back.'],
    ['The worst thing a teacher could write on a report', 'A delight. For a goblin.', 'Has potential. Somewhere.'],
    ['A children’s book that would never get published', 'Timmy Learns About Pensions', 'The Very Hungry Landlord'],
    ['The secret diary of the class hamster', 'They took me home for the weekend. I’ve seen things.', 'Day 40: the wheel goes nowhere.'],
    ['A question kids ask that no adult can answer', 'Where does the dark go in the morning?', 'Why is it called a “building” if it’s finished?'],
    ['A playground rumour that got out of hand', 'The headteacher is three kids in a coat', 'The pond has a shark'],
    ['What toddlers are planning when they go quiet', 'The great wall-crayon project', 'An escape tunnel to the biscuits'],
    ['A school reunion name tag that says too much', 'Hi, I Peaked Here', 'Still Owes a Library Fine'],
    ['The thing about adult life school should’ve warned you about', 'Ovens need cleaning', 'Everyone is guessing'],
    ['A sign you’re officially a grown-up', 'You have a favourite brand of bin bags', 'You say “ooh” at a nice cushion'],
    // sport and hobbies
    ['An Olympic sport that would be great to watch', 'Synchronised parallel parking', 'Extreme ironing on a mountain'],
    ['A new rule that would make football more interesting', 'The ball is replaced by a melon', 'Every goal, the keeper has to sing'],
    ['What the referee is really writing in his little book', 'Remind wife about the bins', 'Number 7: nice hair'],
    ['A hobby that sounds relaxing but absolutely isn’t', 'Bee wrangling', 'Speed knitting'],
    ['Something that should never happen at a quiz night', 'The quizmaster asks questions about you', 'Your team name gets arrested'],
    ['A terrible name for a quiz-night team', 'We Thought This Was Bingo', 'Four People and a Pencil'],
    ['A board-game rule invented by an angry uncle', 'Whoever wins does the dishes', 'All money goes to the uncle'],
    ['A new extreme sport for the over-70s', 'Downhill mobility scooter', 'Bingo, but with fireworks'],
    // history, fantasy and the weird
    ['Minutes of the Round Table meeting, item one', 'Who keeps scratching the table', 'Dragons: are we sure?'],
    ['A superhero name that got rejected', 'Captain Mild Inconvenience', 'The Accountant, but Faster'],
    ['A superpower that’s only useful on Mondays', 'Turning coffee into more coffee', 'Finding your keys instantly'],
    ['The worst wish a fairy godmother could grant', 'A pumpkin. Just a pumpkin.', 'Glass shoes, size 49'],
    ['A complaint from the ghost in the castle', 'Tourists don’t scream any more', 'Nobody ever dusts my chains'],
    ['A new holiday the whole world should celebrate', 'National Leftovers Day', 'The Day of Not Answering Emails'],
    ['The first thing aliens say after landing in a car park', 'Is this the gym?', 'Take me to your manager'],
    ['A wizard’s most useless spell', 'Makes soup slightly warmer', 'Summons one left glove'],
    ['A vampire’s most awkward everyday problem', 'Can’t take selfies', 'Has to wait to be invited in. Everywhere.'],
    ['A rejected fairy-tale title', 'Little Red Riding Scooter', 'Goldilocks and the Three Lawyers'],
    ['What the famous painting is actually smirking at', 'The man behind you with the selfie stick', 'She knows the gift shop prices'],
    ['The worst thing to hear on a haunted-house tour', 'And this is where the last group stayed', 'The ghost is behind you. No, the other side.'],
    ['A villain’s surprisingly reasonable demand', 'Everyone must use their indicators', 'Stop replying-all'],
    ['What the moon thinks of us', 'Stop leaving golf balls on me', 'Nice planet, shame about the noise'],
    ['A fake fact you could say at dinner and everyone would believe', 'Penguins can sneeze in Morse code', 'Pasta was invented by accident on a Tuesday'],
    // everyday life
    ['A word that should exist for an everyday feeling', 'Pocketfright: the phone-isn’t-there panic', 'Fridgegaze: opening it for no reason'],
    ['A terrible business idea that might just work', 'Rent-a-Grandma', 'Drive-through sauna'],
    ['An insult that sounds like a compliment', 'You’re very… confident', 'You have a great face for radio'],
    ['The perfect excuse to cancel plans at the last minute', 'My cat has a fever', 'I’ve just started a jigsaw'],
    ['An excuse to escape a boring conversation', 'I left the soup on', 'My cactus needs me. It’s urgent.'],
    ['A thing you only notice at 3 am', 'The fridge hums in B flat', 'Every creak in the house has a story'],
    ['A new message for the “Do Not Disturb” sign', 'Hibernating', 'Doing Nothing, Professionally'],
    ['A cartoon character who’d be terrible at a desk job', 'Anyone wearing a cape', 'A sloth in charge of deadlines'],
    ['A new holiday just for introverts', 'Stay Home Day (same as every day)', 'The Cancelled Plans Festival'],
    // headlines
    ['Tomorrow’s front page: “Local Man Finally Finishes…”', 'Reading the Terms and Conditions', 'His flat-pack wardrobe, 11 years later'],
    ['Tomorrow’s front page: “Scientists Confirm the Real Reason for…”', 'Mondays: a prank by the moon', 'Why every lift smells of soup'],
    ['Breaking news: “Police Called to Wedding After…”', 'The best man brought slides', 'Grandad found the karaoke machine'],
    ['Tomorrow’s headline: “Sauna Etiquette Row Ends in…”', 'A 40-minute silent stand-off', 'Someone bringing a radio'],
    ['Tomorrow’s headline: “Airport Introduces New Security Rule:”', 'Every passenger must sing on the scanner', 'Shoes off, opinions too'],
    ['Tomorrow’s headline: “Neighbourhood Shocked as Quiet Man Revealed to Be…”', 'Three children in a coat', 'The street’s anonymous accordionist'],
    ['Tomorrow’s headline: “Village Bans Garden Gnomes After…”', 'They unionised', 'One was seen moving'],
    ['Breaking news: “Eurovision Disqualifies Act For…”', 'Being genuinely good at singing', 'Bringing a real horse'],
    ['The local paper’s headline after your last house party', 'Neighbours Form Support Group', 'Flat 3B: Still Standing, Just'],
    ['The headline about this evening in 100 years’ time', 'Historians Still Can’t Explain the Dance', 'Ancient Board Game Ended Several Friendships'],
    // products
    ['A new kitchen gadget nobody needed. Name it.', 'The Egg Interviewer', 'A spoon with a lid'],
    ['The slogan for an energy drink aimed at grandparents', 'Wings for your bingo', 'Stay up until 9!'],
    ['A self-help book for pets. The title is', 'Who Moved My Ball?', 'The 7 Habits of Highly Effective Sofa-Sitters'],
    ['The name of a dating app for people who hate leaving the house', 'Stay In Love', 'Sofa Mates'],
    ['A scratch-and-sniff postcard from the worst-smelling holiday', 'Fish Market at Noon', 'Bus 47, August'],
    ['A new board game for couples. The box warning says', 'Do not play on an anniversary', 'Ends most engagements'],
    ['A fitness tracker that tracks something more honest', 'Steps taken towards the fridge', 'Hours spent pretending to read'],
    ['The brand name of a sparkling water for very dramatic people', 'Bubble Trouble', 'Fizz and Tears'],
    ['A luxury hotel’s new pillow menu, item seven', 'The Ex-Partner (cold, unforgiving)', 'The Cloud That Judges You'],
    ['A new flavour of toothpaste, for the brave', 'Bonfire Night', 'Grandma’s Handbag'],
    ['An alarm clock for people who hate alarms. How does it wake you?', 'Whispers compliments', 'Gently opens the curtains and leaves'],
    ['A furniture catalogue’s bestselling chair. Name and description.', 'ÖKKWARD: nobody can sit on it right', 'The Hover: sits you, not the other way round'],
    ['The tagline for a perfume called “Monday Morning”', 'Notes of panic and cold coffee', 'For the person you have to be'],
    ['A children’s toy that got recalled immediately', 'Build-Your-Own-Landlord', 'A doll that cries in your voice'],
    ['A new national holiday product: the Advent calendar for adults. Behind door 1:', 'A day off work', 'Someone else’s washing-up, done'],
    // finish the sentence
    ['Finish this: “I knew the date was over when…”', 'They asked for my mum’s number', 'They ordered for the table. Then left.'],
    ['Finish this: “The worst part of IKEA is…”', 'You can’t leave', 'The meatballs know you’re coming back'],
    ['Finish this: “In my family, Christmas isn’t Christmas until…”', 'Someone storms out over a card game', 'Grandad sets fire to the pudding'],
    ['Finish this airline announcement: “In the unlikely event of…”', 'A good movie, please stay seated', 'The pilot sneezing, brace'],
    ['Finish this: “You know you’re getting old when…”', 'You get excited about a new sponge', 'Your knees forecast the weather'],
    ['Finish the wedding vow: “I promise to love you, even when…”', 'You explain the offside rule', 'You sing in the car'],
    ['Finish this: “My flatmate is lovely, but…”', 'He owns eleven drums', 'She labels her ice cubes'],
    ['Finish this: “The secret to a long and happy life is…”', 'Never assemble furniture together', 'Leave parties early'],
    ['Finish this: “Nobody warns you that parenthood means…”', 'Knowing every dinosaur', 'Finding peas in your bra'],
    ['Finish the job advert: “Must have five years’ experience in…”', 'Pretending to be busy', 'Laughing at the boss’s jokes'],
    ['Finish this: “My grandma’s advice for every problem is…”', 'Put a coat on', 'Marry a dentist'],
    ['Finish this: “What happens at the office party…”', 'Is on the intranet by Monday', 'Gets mentioned at your retirement'],
    ['Finish the review: “One star. The sauna was lovely, but…”', 'A man was ironing in it', 'It was actually a cupboard'],
    ['Finish this: “Dear neighbour, about the noise last night…”', 'That was me. I’m learning the tuba.', 'It was the cat. The cat is learning the tuba.'],
    ['Finish this: “The Wi-Fi password is…”', 'YouShallNotPass', 'TellNoOne_ItsTheDogsName'],
    ['Finish this: “The real reason I moved abroad was…”', 'The bread', 'To avoid one specific cousin'],
    // other new setups
    ['A two-word review of your last holiday', 'Sunburn, regret', 'Mostly airport'],
    ['Translate “Let’s circle back on this” into honest English', 'Never', 'Please stop talking'],
    ['Translate “It’s cosy” from a rental listing into honest English', 'You can touch all four walls', 'The bed is the kitchen'],
    ['Translate “We should grab coffee sometime” into honest English', 'Goodbye forever', 'I’ve forgotten your name'],
    ['A sign you’re at the wrong wedding', 'Nobody knows your name, but they cry when you leave', 'The groom is a dog'],
    ['The worst-kept secret in every office', 'The good biscuits are in Brenda’s drawer', 'The plant is plastic'],
    ['The motto stitched on your gran’s cushion', 'Eat. You look tired.', 'Nobody leaves until the dishes are done'],
    ['A rule at your grandparents’ house you still follow', 'Shoes off. Always.', 'The good plates are for the Pope'],
    ['A text you’d get from your cat if it had a phone', 'Food bowl is half empty. Come home.', 'I have done something to the curtains.'],
    ['The opening line of a nature documentary about your flat', 'Here, in the dark of the bathroom, the mould is thriving', 'The male lies on the sofa for most of the year'],
    ['An unexpected item in the Eurovision interval act', 'A choir of air hostesses', 'Last year’s winner, now a plumber'],
    ['What you’d find in a time capsule from this decade', 'A charger for nothing', 'A receipt for a 9-euro coffee'],
    ['The hardest question on the world’s most local pub quiz', 'How many pigeons live above the bakery?', 'Name the landlord’s dog’s ex'],
    // at the table
    ['{ai} has been arrested. What’s the charge?', 'Illegal levels of charm', 'Napping in a showroom bed. Again.'],
    ['{ai} has a theme tune that plays when they walk in. It goes', 'Dun dun dunnn… is that the doorbell?', 'A kazoo, slightly late'],
    ['{ai} is stranded on a desert island. The message in the sand says', 'Bring biscuits, not a boat', 'Send WiFi'],
    ['{ai} gets an Olympic medal. For what?', 'Fastest to find a plug socket', 'Longest time pretending to listen'],
    ['{ai} becomes a weather presenter. Today’s forecast', 'Cloudy with a chance of oversharing', 'Bright and early, unlike me'],
    ['What {ai} actually does in the bathroom for 40 minutes', 'Rehearses arguments', 'Reads the shampoo bottle, twice'],
    ['{ai}’s superhero name and power', 'Captain Charger: finds a plug anywhere', 'The Late One: arrives just as it ends'],
    ['What {ai}’s pet would say about them', 'Feeds me well, sings badly', 'Too many kisses, not enough ham'],
    ['The reality show {ai} would definitely win', 'Who Can Sleep Anywhere', 'Extreme Bargain Hunting'],
    ['{ai} becomes a tour guide. The first stop is', 'The bench where they once dropped a sandwich', 'A very ordinary lamppost, “with history”'],
    ['{ai} gets a tattoo. It says', 'Mum (Approved)', 'Battery 5%'],
    ['{ai} has been on hold for six hours. The hold music is', 'A panpipe cover of their own heartbeat', 'One accordion note, held'],
    ['{ai} is the new face of a cereal. The cereal is called', 'Crunchy Overthinkers', 'Snooze Flakes'],
    ['{ai} is opening a museum. The main exhibit is', 'Every phone they’ve ever cracked', 'A glove they swear was a pair'],
    ['{ai}’s ringtone, if it told the truth', 'Ignore me, I’m in the bath', 'Unknown number. Probably Mum.'],
    ['{ai}’s professional profile headline, written by their cat', 'Professional lap. Open to offers.', 'Feeds me sometimes. Thinks it’s in charge.'],
    ['{ai} enters a talent show. The talent is', 'Naming every dog in the street', 'Folding fitted sheets, flawlessly'],
    ['{ai} writes a self-help book. Chapter one is called', 'Have You Tried a Lie-Down?', 'Biscuits Are a Personality'],
    ['{ai} is put in charge of the office playlist. Track one is', 'Whale noises, extended mix', 'Their own voice notes'],
    ['What {ai} keeps in the glovebox', 'Emergency crisps', 'Seven pairs of sunglasses, all broken'],
    ['A warning label that should come with {ai}', 'Contains strong opinions about pasta', 'Do not wake before 10'],
    ['If {ai} went to Eurovision, the gimmick would be', 'A key change every ten seconds', 'A trampoline and a cape'],
    ['{ai}’s motto in life', 'Why walk when you can sit?', 'Dessert first, questions later'],
    ['The real reason {ai} always leaves the party early', 'A date with a hot-water bottle', 'Secretly runs a 6 am choir'],
    ['A barbecue rule only {ai} would make', 'Vegetables get their own grill', 'The grill master wears a hat. The hat has rules.'],
    ['The real reason {ai} took up running', 'Something chased them once and they never stopped', 'The kit looked nice in the shop'],
    ['{ai}’s family chat is mostly', 'Blurry photos of soup', 'Grandma typing about the weather in capitals'],
    ['{ai} is secretly a famous painter. Their masterpiece is called', 'Portrait of a Croissant', 'Still Life With Laundry'],
    ['{ai} hosts a cooking show. The signature dish is', 'Toast, three ways', 'Cereal, but warm'],
    ['{ai} runs for mayor. The campaign promise is', 'A nap break for every citizen', 'Free croissants on every bus']
  ];
  // the final: everyone answers the same prompt; the bots have a pocketful of lines for each
  const FINALS = [
    ['The name of this group’s cabaret act',
      'The Overthinkers', 'Five Chairs and a Microphone', 'Les Misérables (Mostly Tired)', 'The Late Arrivals', 'Velvet & Crumbs', 'The Sofa Society', 'Applause Optional', 'The Group Chat Live', 'Moustache Optional', 'The Encore Nobody Asked For'],
    ['A rule this cabaret should introduce from tonight',
      'Every bad joke costs a round of drinks', 'Tomatoes must be organic', 'The host’s moustache gets a vote', 'Nobody leaves before the encore', 'Phones off, unless it’s Mum', 'Roses are refundable', 'Heckling only in rhyme', 'Whoever laughs first sings next', 'Snacks are served on stage', 'Applause is mandatory, enthusiasm optional'],
    ['What the host’s moustache does when nobody’s watching',
      'Goes for a little walk', 'Practises its own stand-up', 'Files a complaint about the cane', 'Twirls itself, smugly', 'Dreams of being a beard', 'Gossips with the curtain', 'Combs the cat', 'Writes poetry, badly', 'Applies for better jobs', 'Sneaks a croissant'],
    ['The audience shouts for an encore. You perform',
      'The can-can, solo', 'Your shopping list, dramatically', 'A three-minute bow', 'The same joke, louder', 'A slow clap for yourself', 'The alphabet, backwards and wrong', 'A mime of a man stuck in a lift', 'Your tax return, as an opera', 'A magic trick: you vanish', 'The national anthem of the Republic of Snacks'],
    ['The opening line of your memoir',
      'It all began with a sandwich', 'I was born, and frankly it went downhill', 'Nobody believed me about the lift', 'Chapter one: I was late', 'Let me start by blaming my parents', 'It was a dark and slightly drizzly night', 'I regret nothing, except Tuesday', 'First, some context: the cheese', 'They said it couldn’t be done. They were right.', 'My lawyers have asked me to skip this part'],
    ['The Eurovision entry this room would send',
      'Six people, one kazoo', 'A ballad about the washing-up rota', 'Interpretive dance with chairs', 'A choir of grandmothers on scooters', 'Wind machine, no song', 'A rap about the washing-up', 'Glitter. Just glitter.', 'A key change that never ends', 'Someone’s cousin on the accordion', 'A love song to a sofa'],
    ['The world’s most unnecessary invention',
      'A toaster with a touchscreen', 'Slippers with GPS', 'A fork that tells you to slow down', 'Waterproof teabags', 'A doorbell that sings your name', 'Bluetooth spoons', 'A smart umbrella that judges the weather', 'Self-stirring soup', 'An app that reminds you to blink', 'A pillow that applauds'],
    ['What your fridge would say in its award acceptance speech',
      'I’d like to thank the midnight snackers', 'It was cold, but I never gave up', 'To the yoghurt at the back: you’re free', 'I’ve seen you at your worst', 'This one’s for the leftovers', 'No, I won’t keep the door open', 'Thank you, ketchup, for always being there', 'Lettuce: I’m sorry. I let you down.', 'Light on, every time, for you', 'Please, stop staring into me'],
    ['The warning printed on the box of this party game',
      'May cause friendships to end', 'Do not play with your boss', 'Contains traces of ego', 'Side effects include tomatoes', 'Not suitable for sore losers', 'Keep away from Grandma', 'Results may not be funny', 'Instructions not included, good luck', 'May contain nuts (the players)', 'Do not attempt at a funeral'],
    ['A museum about tonight would display',
      'The last crisp, untouched', 'Someone’s dignity, in a glass case', 'The tomato that started it all', 'A rose, slightly bent', 'The losing answer, framed', 'Six empty glasses', 'The host’s spare moustache', 'A map of who sat where', 'A phone at 1% battery', 'A plaque: “Here, someone tried”'],
    ['The billboard you’d put up in the city centre',
      'Please return my umbrella', 'Mum, I’m fine', 'Free hugs (not really)', 'Who keeps parking there?', 'Be nice to pigeons', 'Call me back, Susan', 'I still think about that goal', 'The answer is cheese', 'Nap more', 'Sorry about the noise'],
    ['A fortune teller’s prediction for everyone in this room',
      'You will all be late tomorrow', 'A stranger’s dog will change your life', 'Someone here owes someone money', 'One of you will cry at an advert', 'You’ll never find the other sock', 'Great fortune, small flat', 'A tall stranger will take your seat', 'Beware of the group chat', 'Tomorrow: headache', 'Love is near, but it’s busy'],
    ['The emergency announcement that would empty this room fastest',
      'The crisps are finished', 'Someone’s mum is outside', 'Karaoke starts in five minutes', 'The WiFi is down', 'We’re doing a group photo', 'The host is going to sing', 'There’s a spider. A big one.', 'Whoever stays does the dishes', 'Free tickets, but only now', 'Someone said “one more game”'],
    ['A brand-new sauna rule',
      'Silence, except for sighing', 'No sweating on the poet', 'Whoever pours water must apologise', 'Towels are optional, dignity is not', 'No phones, no shoes, no opinions', 'Every sigh must be returned', 'The person nearest the stove is the king', 'Talk only about the weather', 'Leave when your eyebrows melt', 'Small talk costs a cold plunge'],
    ['The holiday postcard you’d send from a disastrous trip',
      'Weather great, luggage elsewhere', 'Hotel lovely, if you like ants', 'Met a goat. We’re engaged.', 'The pool is closed. So is the sea.', 'Lost my passport. Found myself.', 'Sunburnt in shapes', 'They lost the reservation and my will to live', 'The beach was a car park', 'Sending sand, keeping the regrets', 'Home soon, unfortunately'],
    ['The sequel nobody asked for: the film of your last holiday',
      'Lost in Departures', 'Sunburn 2: Burn Harder', 'Still at the Airport', 'The Lost Suitcase Returns', 'Fast and Delayed', 'Mission: Find the Beach', 'The Hangry Games', 'Gone With the Sun Cream', 'Return of the Rental Car', 'A Very Long Taxi Queue'],
    ['A prize for tonight’s worst loser',
      'A golden tomato', 'A hug from the host', 'First pick of the leftovers', 'A lifetime supply of excuses', 'A slow clap', 'The host’s moustache, for one week', 'Free advice from the winner', 'Front row seat next time', 'A participation sock', 'A rose, out of pity'],
    ['What you’d whisper to the person who wins tonight',
      'I know what you did', 'Enjoy it, it won’t last', 'Teach me', 'Rematch, now', 'You owe me a rose', 'Who paid you?', 'I voted for you. Twice.', 'Your secret is safe with me', 'Lucky. Just lucky.', 'We’ll talk about this outside']
  ];
  // when nobody wrote anything (time ran out, a player left) or a bot runs out of lines
  const FALLBACK = [
    'Ask my mum', 'I’ll get back to you on that', 'Bread. The answer is always bread.', 'No comment, my lawyer is here',
    'Let me look that up', 'A swan. Somehow, a swan.', 'Same as last time', 'I only came for the crisps',
    'A cup of tea and silence', 'Still thinking… still thinking…', 'Classified information', 'Toast. It’s always toast.',
    'Back in five, don’t wait up', 'The answer is in your heart', 'I’ll roll the dice on this one', 'Can I phone a friend?',
    'Just like Dad: nod and say nothing', 'A pigeon in a tiny hat', 'The next one will be better, promise', 'Can I have a hint?',
    'My cat wrote this one'
  ];

  function make(E) {
    const DEFAULTS = { writeSec: 90, voteSec: 20 };
    const OPTS_OK = { writeSec: [60, 90, 120], voteSec: [15, 20, 30] };
    const MAXLEN = 60, ROUNDS = 3;
    const INTRO_MS = 3400;            // the round card
    const DONE_MS = 900;              // a phase finishes on screen: the last ✓ lands first (NAM-NGU §5b)
    const BOARD_MS = 7200;            // the scores after a round
    // the head-to-head: the votes land one by one, a beat, the loser's author, the winner's author, then it holds
    const VOTE_LEAD = 800, VOTE_STEP = 420, REVEAL_GAP = 1200, SHOW_HOLD = 3000, JINX_MS = 5600, JINX_AT = 1900;
    // the final reveal: from the fewest roses to the most; the last three take longer
    const FS_LEAD = 1100, FS_STEP = 1300, FS_BIG = 2300, FS_HOLD = 3400;
    const PTS = { vote: [0, 100, 200], win: [0, 100, 200], sweep: [0, 250, 500], rose: 200, top: 300 };
    const showTimes = (n, jinx) => {
      if (jinx) return { votesEnd: 0, splatAt: 0, loserAt: JINX_AT, winnerAt: JINX_AT, end: JINX_MS };
      const votesEnd = VOTE_LEAD + n * VOTE_STEP, loserAt = votesEnd + REVEAL_GAP, winnerAt = loserAt + REVEAL_GAP;
      return { votesEnd, splatAt: votesEnd + 250, loserAt, winnerAt, end: winnerAt + SHOW_HOLD };
    };
    const fshowTimes = n => { const at = []; let t = FS_LEAD; for (let i = 0; i < n; i++) { at.push(t); t += i >= n - 3 ? FS_BIG : FS_STEP; } return { at, end: t + FS_HOLD }; };
    const rosesFor = nAns => Math.max(1, Math.min(3, nAns - 2));

    const rnd = n => Math.floor(Math.random() * n);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const byName = (s, n) => s.players.find(p => p.name === n);
    const live = s => s.players.filter(p => !p.gone);
    function log(s, m) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
    function ev(s, e) { e.seq = ++s.seq; s.events.push(e); if (s.events.length > 30) s.events.shift(); }
    const opts = s => Object.assign({}, DEFAULTS, s.cgOpts || {});
    const hostOf = s => (s.host && s.claims && s.claims[s.host] ? s.host : (E.seatOrder(s)[0] || null));
    const writeMs = (s, r) => (r === ROUNDS ? Math.round(opts(s).writeSec * 2 / 3) : opts(s).writeSec) * 1000;
    // the same words, give or take accents, case and punctuation: a "Jinx". Letters of any script count (Greek, Cyrillic…);
    // a line with no letters at all (only emoji) is compared as typed
    const norm = t => { const r = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
      return r || String(t || '').trim().replace(/\s+/g, ' '); };
    function clean(t) {
      t = String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
      return Array.from(t).slice(0, MAXLEN).join('').trim();
    }
    const addScore = (s, n, x) => { const p = byName(s, n); if (!p) return; p.score += x; p.chips = p.score; s.cg.gain[n] = (s.cg.gain[n] || 0) + x; };
    const stat = (s, n, k, v) => { const st = s.cg.stats[n] || (s.cg.stats[n] = {}); st[k] = (st[k] || 0) + (v == null ? 1 : v); };

    function start(s) {
      if (s.phase === 'play') return 'Game already running';
      const names = E.seatOrder(s);
      if (names.length < 3) return 'Zingers needs at least 3 players';
      if (names.length > 10) return 'Zingers is for 3–10 players';
      s.game = (s.game || 0) + 1;
      s.phase = 'play'; s.winner = null; s.awards = null; s.log = []; s.events = []; s.stats = {};
      s.players = names.map(nm => ({ name: nm, chips: 0, score: 0, alive: true, place: null, hand: [] }));
      s.cg = { round: 0, stage: 'intro', used: [], usedF: [], prompts: [], order: [], cur: 0, voters: [], votes: {}, res: null, beat: null,
        deadline: null, stageAt: 0, hist: [], gain: {}, before: {}, final: null, stats: {}, pairs: {}, winners: [], why: null };
      log(s, '🎤 Zingers · ' + names.length + ' players');
      toIntro(s, Date.now(), 1);
      return null;
    }
    function again(s) { if (s.phase === 'play') return 'Game still running'; s.cg = null; return E.again(s); }

    /* ---------- dealing the prompts ---------- */
    function pickPrompt(s, pool, used) {
      const free = pool.map((_, i) => i).filter(i => used.indexOf(i) < 0);
      const i = free.length ? free[rnd(free.length)] : rnd(pool.length);
      used.push(i); return pool[i];
    }
    // {ai} is a player at the table, never one of the two who answer it
    function fill(s, t, not) {
      if (t.indexOf('{ai}') < 0) return t;
      const l = live(s).map(p => p.name), ok = l.filter(n => not.indexOf(n) < 0), list = ok.length ? ok : l;
      return t.replace('{ai}', list[rnd(list.length)]);
    }
    const pairKey = (a, b) => [a, b].sort().join('|');
    function deal(s) {
      const g = s.cg, names = live(s).map(p => p.name), n = names.length;
      // the prompts go round a circle: prompt j to seats j and j+1, so everyone answers two; round 2 avoids round 1's pairs
      let best = null, bestScore = 1e9;
      for (let t = 0; t < 40; t++) {
        const perm = shuffle(names.slice());
        const sc = perm.reduce((a, x, j) => a + (g.pairs[pairKey(x, perm[(j + 1) % n])] ? 1 : 0), 0);
        if (sc < bestScore) { best = perm; bestScore = sc; if (!sc) break; }
      }
      g.prompts = best.map((a, j) => {
        const b = best[(j + 1) % n], pr = pickPrompt(s, PROMPTS, g.used);
        g.pairs[pairKey(a, b)] = 1;
        return { text: fill(s, pr[0], [a, b]), bot: [pr[1], pr[2]], by: [a, b], ans: [null, null], flip: rnd(2) };
      });
      // the head-to-heads in an order where nobody plays twice in a row (when the table allows it)
      let ord = null, ordScore = 1e9;
      for (let t = 0; t < 60; t++) {
        const o = shuffle(g.prompts.map((_, i) => i));
        let sc = 0; for (let i = 1; i < o.length; i++) { const A = g.prompts[o[i - 1]].by, B = g.prompts[o[i]].by; if (A.some(x => B.indexOf(x) >= 0)) sc++; }
        if (sc < ordScore) { ord = o; ordScore = sc; if (!sc) break; }
      }
      g.order = ord; g.cur = 0;
    }
    function dealFinal(s) {
      const g = s.cg, pr = pickPrompt(s, FINALS, g.usedF);
      g.final = { text: fill(s, pr[0], []), bot: pr.slice(1), ans: {}, order: [], roses: {}, sent: [], res: null, R: 0 };
    }

    /* ---------- the flow ---------- */
    function toIntro(s, now, r) {
      const g = s.cg;
      g.round = r; g.stage = 'intro'; g.beat = null; g.stageAt = now; g.deadline = now + INTRO_MS; g.gain = {}; g.res = null; g.votes = {}; g.voters = [];
      g.before = {}; s.players.forEach(p => { g.before[p.name] = p.score; });
      if (r < ROUNDS) deal(s); else dealFinal(s);
      log(s, r < ROUNDS ? '🎤 Round ' + r : '👑 Grand Finale');
      ev(s, { type: 'round', round: r });
    }
    function toWrite(s, now) {
      const g = s.cg; g.stage = 'write'; g.beat = null; g.stageAt = now; g.deadline = now + writeMs(s, g.round);
      ev(s, { type: 'write', round: g.round });
    }
    // what a player still has to write: prompt indices (rounds 1–2) or the final
    const todo = (s, n) => {
      const g = s.cg;
      if (g.round === ROUNDS) return g.final && !g.final.ans[n] ? ['f'] : [];
      return g.prompts.map((p, i) => (p.by.indexOf(n) >= 0 && !p.ans[p.by.indexOf(n)] ? i : -1)).filter(i => i >= 0);
    };
    const allWritten = s => live(s).every(p => !todo(s, p.name).length);
    function beat(s, now, then) { const g = s.cg; g.beat = { at: now, until: now + DONE_MS, then }; g.deadline = g.beat.until; }
    function fallbackFor(s, taken) {
      const used = taken.map(norm), free = FALLBACK.filter(t => used.indexOf(norm(t)) < 0);
      return free.length ? free[rnd(free.length)] : FALLBACK[rnd(FALLBACK.length)];
    }
    // time is up (or a player left): every empty answer gets a canned line, marked
    function autoFill(s, only) {
      const g = s.cg;
      if (g.round === ROUNDS) {
        s.players.forEach(p => { if ((!only || only === p.name) && !g.final.ans[p.name] && (!p.gone || only)) {
          g.final.ans[p.name] = { text: fallbackFor(s, Object.keys(g.final.ans).map(k => g.final.ans[k].text)), auto: true }; stat(s, p.name, 'auto'); } });
        return;
      }
      g.prompts.forEach(pr => pr.by.forEach((n, k) => { if ((!only || only === n) && !pr.ans[k]) {
        pr.ans[k] = { text: fallbackFor(s, pr.ans.filter(Boolean).map(a => a.text)), auto: true }; stat(s, n, 'auto'); } }));
    }
    function afterWrite(s, now) {
      const g = s.cg;
      if (g.round === ROUNDS) toFvote(s, now); else toVote(s, now, 0);
    }
    function toVote(s, now, k) {
      const g = s.cg, pr = g.prompts[g.order[k]];
      g.cur = k; g.stage = 'vote'; g.beat = null; g.stageAt = now; g.votes = {}; g.res = null;
      g.voters = live(s).map(p => p.name).filter(n => pr.by.indexOf(n) < 0);
      const jinx = norm(pr.ans[0].text) === norm(pr.ans[1].text);
      ev(s, { type: 'vote', k, n: g.order.length, jinx });
      if (jinx || !g.voters.length) { toShow(s, now, jinx); return; }
      g.deadline = now + opts(s).voteSec * 1000;
    }
    const side = (pr, d) => (pr.flip ? 1 - d : d);   // display side d (0 left/top, 1 right/bottom) → the prompt's answer index
    function toShow(s, now, jinx) {
      const g = s.cg, pr = g.prompts[g.order[g.cur]], r = g.round;
      const authors = [pr.by[side(pr, 0)], pr.by[side(pr, 1)]];
      const lists = [[], []]; Object.keys(g.votes).forEach(n => lists[g.votes[n]].push(n));
      const nv = [lists[0].length, lists[1].length], tot = nv[0] + nv[1];
      const win = jinx || nv[0] === nv[1] ? -1 : nv[0] > nv[1] ? 0 : 1;
      const sweep = !jinx && win >= 0 && tot >= 2 && nv[1 - win] === 0;
      const pts = [0, 1].map(d => jinx ? 0 : nv[d] * PTS.vote[r] + (win === d ? PTS.win[r] : 0) + (sweep && win === d ? PTS.sweep[r] : 0));
      // the order the votes land: the two sides take turns, the bigger side's extra votes come last (who leads stays open)
      const lo = win < 0 ? 0 : 1 - win, hi = 1 - lo, seq = [];
      for (let i = 0; i < Math.max(nv[0], nv[1]); i++) { if (lists[lo][i]) seq.push({ who: lists[lo][i], d: lo }); if (lists[hi][i]) seq.push({ who: lists[hi][i], d: hi }); }
      const t = showTimes(seq.length, jinx);
      authors.forEach((n, d) => { addScore(s, n, pts[d]); stat(s, n, 'votes', nv[d]); stat(s, n, 'against', nv[1 - d]); if (win === d) stat(s, n, 'wins'); if (sweep && win === d) stat(s, n, 'sweeps'); if (jinx) stat(s, n, 'jinx'); });
      g.res = { authors, votes: lists, seq, nv, win, sweep, jinx: !!jinx, pts, t, tomatoes: win < 0 ? 0 : Math.min(6, nv[win] - nv[1 - win]) };
      g.hist.push({ round: r, k: g.cur, text: pr.text, a: [0, 1].map(d => ({ name: authors[d], text: pr.ans[side(pr, d)].text, auto: !!pr.ans[side(pr, d)].auto, dice: !!pr.ans[side(pr, d)].dice, votes: nv[d], pts: pts[d] })), win, sweep, jinx: !!jinx, voters: tot });
      g.stage = 'show'; g.beat = null; g.stageAt = now; g.deadline = now + t.end;
      log(s, jinx ? '🤝 Jinx: ' + authors.join(' & ') : win < 0 ? '⚖️ Tie ' + nv[0] + '–' + nv[1] : (sweep ? '💐 Bravo! ' : '🌹 ') + authors[win] + ' wins ' + nv[win] + '–' + nv[1 - win]);
      ev(s, { type: 'show', k: g.cur, win, sweep, jinx: !!jinx, nv: nv.slice(), authors: authors.slice(), n: seq.length, seq: seq.map(x => x.d) });
    }
    function afterShow(s, now) {
      const g = s.cg;
      if (g.cur + 1 < g.order.length) { toVote(s, now, g.cur + 1); return; }
      toBoard(s, now);
    }
    function toBoard(s, now) {
      const g = s.cg; g.stage = 'board'; g.beat = null; g.stageAt = now; g.deadline = now + BOARD_MS; g.res = null;
      ev(s, { type: 'board', round: g.round });
    }
    function toFvote(s, now) {
      const g = s.cg, f = g.final;
      f.order = shuffle(Object.keys(f.ans)); f.roses = {}; f.sent = []; f.R = rosesFor(f.order.length);
      g.stage = 'fvote'; g.beat = null; g.stageAt = now; g.deadline = now + Math.max(30, opts(s).voteSec * 2) * 1000;
      ev(s, { type: 'fvote', n: f.order.length });
    }
    const allSent = s => live(s).every(p => s.cg.final.sent.indexOf(p.name) >= 0);
    function toFshow(s, now) {
      const g = s.cg, f = g.final, count = {}, from = {};
      f.order.forEach(n => { count[n] = 0; from[n] = []; });
      Object.keys(f.roses).forEach(v => (f.roses[v] || []).forEach(i => { const n = f.order[i]; if (n == null) return; count[n]++; from[n].push(v); }));
      const most = Math.max(0, ...f.order.map(n => count[n]));
      // the fewest roses first, the most last; within a tie a time-out line first, then an unedited 🎲 line, a written line last,
      // so the reveal never ends on a canned line when a real one ties with it; the crown skips canned lines that tie with a real one
      const lvl = n => { const a = f.ans[n] || {}; return a.auto ? 0 : a.dice || FALLBACK.indexOf(a.text) >= 0 ? 1 : 2; };
      const realTop = most > 0 && f.order.some(n => count[n] === most && lvl(n) === 2);
      const isTop = n => most > 0 && count[n] === most && (!realTop || lvl(n) === 2);
      const seq = shuffle(f.order.slice()).sort((a, b) => count[a] - count[b] || lvl(a) - lvl(b)).map(n => ({ i: f.order.indexOf(n), who: n, roses: count[n], from: from[n].slice(),
        top: isTop(n), pts: count[n] * PTS.rose + (isTop(n) ? PTS.top : 0) }));
      seq.forEach(x => { addScore(s, x.who, x.pts); stat(s, x.who, 'roses', x.roses); if (x.top) stat(s, x.who, 'ftop'); });
      const t = fshowTimes(seq.length);
      f.res = { seq, t, most };
      g.hist.push({ round: ROUNDS, final: true, text: f.text, a: seq.map(x => ({ name: x.who, text: f.ans[x.who].text, auto: !!f.ans[x.who].auto, dice: !!f.ans[x.who].dice, votes: x.roses, pts: x.pts, top: x.top })) });
      g.stage = 'fshow'; g.beat = null; g.stageAt = now; g.deadline = now + t.end;
      log(s, '👑 Grand Finale: most roses to ' + seq.filter(x => x.top).map(x => x.who).join(', '));
      ev(s, { type: 'fshow', n: seq.length, top: seq.filter(x => x.top).map(x => x.who) });
    }
    function finish(s, why) {
      const g = s.cg; g.stage = 'end'; g.beat = null; g.deadline = null; g.why = why || null; g.stageAt = Date.now();
      const ranked = s.players.slice().sort((a, b) => b.score - a.score);
      let place = 0, last = null;
      ranked.forEach((p, i) => { if (p.score !== last) { place = i + 1; last = p.score; } p.place = place; });
      g.winners = ranked.filter(p => p.place === 1).map(p => p.name);
      s.phase = 'over'; s.winner = g.winners[0] || null;
      log(s, '🏆 Star of the night: ' + g.winners.join(', '));
      ev(s, { type: 'gameover', winners: g.winners.slice(), why: why || null });
    }

    /* ---------- moves ---------- */
    function act(s, name, msg, now) {
      now = now || Date.now();
      const g = s.cg, p = byName(s, name);
      if (!g || s.phase !== 'play') return 'No game running';
      if (!p || p.gone) return 'You are not in this game';
      msg = msg || {};
      if (msg.type === 'endgame') { if (name !== hostOf(s) && s.players.some(q => q.name === hostOf(s))) return 'Only the host (' + hostOf(s) + ') can end the game'; finish(s, 'host'); return null; }
      if (g.beat) return 'One moment';
      if (msg.type === 'answer') {
        if (g.stage !== 'write') return 'Not time to write';
        const t = clean(msg.text); if (!t) return 'Write something first';
        if (g.round === ROUNDS) {
          if (g.final.ans[name]) return 'Already sent';
          g.final.ans[name] = { text: t, auto: false, dice: !!msg.dice };
        } else {
          const pi = msg.p == null ? todo(s, name)[0] : +msg.p, pr = g.prompts[pi];
          if (!pr || pr.by.indexOf(name) < 0) return 'Not your prompt';
          const k = pr.by.indexOf(name); if (pr.ans[k]) return 'Already answered';
          pr.ans[k] = { text: t, auto: false, dice: !!msg.dice };
        }
        ev(s, { type: 'answered', who: name, left: todo(s, name).length });
        if (allWritten(s)) beat(s, now, 'write');
        return null;
      }
      if (msg.type === 'vote') {
        if (g.stage !== 'vote') return 'Not time to vote';
        if (g.voters.indexOf(name) < 0) return 'Your answer is on stage: no voting';
        const d = +msg.pick; if (d !== 0 && d !== 1) return 'Pick an answer';
        const first = !(name in g.votes); g.votes[name] = d;
        if (first) ev(s, { type: 'voted', who: name });
        if (g.voters.every(n => n in g.votes)) beat(s, now, 'vote');
        return null;
      }
      if (msg.type === 'rose') {
        if (g.stage !== 'fvote') return 'Not time for roses';
        const f = g.final; if (f.sent.indexOf(name) >= 0) return 'Roses already thrown';
        const i = +msg.i; if (!(i >= 0 && i < f.order.length)) return 'No such answer';
        if (f.order[i] === name) return 'No roses for yourself';
        const mine = f.roses[name] || (f.roses[name] = []), j = mine.indexOf(i);
        if (j >= 0) mine.splice(j, 1); else { if (mine.length >= f.R) return 'No roses left'; mine.push(i); }
        return null;
      }
      if (msg.type === 'send') {
        if (g.stage !== 'fvote') return 'Not time to send';
        const f = g.final; if (f.sent.indexOf(name) >= 0) return null;
        if ((f.roses[name] || []).length < f.R) return 'Throw all ' + f.R + (f.R === 1 ? ' rose' : ' roses') + ' first';
        f.sent.push(name); ev(s, { type: 'sent', who: name });
        if (allSent(s)) beat(s, now, 'fvote');
        return null;
      }
      return 'Not a move';
    }

    /* ---------- clocks + bots ---------- */
    function tick(s, now) {
      const g = s.cg;
      if (s.phase !== 'play' || !g || !g.deadline || now < g.deadline) return false;
      if (g.beat) { const then = g.beat.then; g.beat = null; if (then === 'write') afterWrite(s, now); else if (then === 'vote') toShow(s, now, false); else if (then === 'fvote') toFshow(s, now); return true; }
      if (g.stage === 'intro') { toWrite(s, now); return true; }
      if (g.stage === 'write') { autoFill(s); log(s, '⏰ Time’s up'); afterWrite(s, now); return true; }
      if (g.stage === 'vote') { toShow(s, now, false); return true; }
      if (g.stage === 'show') { afterShow(s, now); return true; }
      if (g.stage === 'board') { toIntro(s, now, g.round + 1); return true; }
      if (g.stage === 'fvote') { toFshow(s, now); return true; }
      if (g.stage === 'fshow') { finish(s, null); return true; }
      return false;
    }
    const due = s => (s.phase === 'play' && s.cg && s.cg.deadline ? [s.cg.deadline] : []);
    function needed(s) {
      const g = s.cg; if (!g || s.phase !== 'play' || g.beat) return [];
      if (g.stage === 'write') return live(s).map(p => p.name).filter(n => todo(s, n).length);
      if (g.stage === 'vote') return g.voters.filter(n => !(n in g.votes) && byName(s, n) && !byName(s, n).gone);
      if (g.stage === 'fvote') return live(s).map(p => p.name).filter(n => g.final.sent.indexOf(n) < 0);
      return [];
    }
    function botMove(s, name) {
      const g = s.cg; if (!g || s.phase !== 'play' || g.beat) return null;
      if (g.stage === 'write') {
        const l = todo(s, name); if (!l.length) return null;
        if (g.round === ROUNDS) {
          const taken = Object.keys(g.final.ans).map(k => norm(g.final.ans[k].text));
          const free = g.final.bot.filter(t => taken.indexOf(norm(t)) < 0);
          const pick = free.length ? free[rnd(free.length)] : fallbackFor(s, Object.keys(g.final.ans).map(k => g.final.ans[k].text));
          return { type: 'answer', text: pick };
        }
        const pr = g.prompts[l[0]], k = pr.by.indexOf(name), other = pr.ans[1 - k];
        let t = pr.bot[k]; if (other && norm(other.text) === norm(t)) t = pr.bot[1 - k];
        if (other && norm(other.text) === norm(t)) t = fallbackFor(s, [other.text]);
        return { type: 'answer', p: l[0], text: t };
      }
      if (g.stage === 'vote') {
        if (g.voters.indexOf(name) < 0 || name in g.votes) return null;
        const pr = g.prompts[g.order[g.cur]], auto = [0, 1].map(d => !!pr.ans[side(pr, d)].auto);
        if (auto[0] !== auto[1] && Math.random() < 0.75) return { type: 'vote', pick: auto[0] ? 1 : 0 }; // a canned line rarely beats a real one
        // a little taste: the longer, more worked line wins a bit more often
        const len = [0, 1].map(d => pr.ans[side(pr, d)].text.length);
        return { type: 'vote', pick: Math.random() < 0.5 + Math.max(-0.15, Math.min(0.15, (len[0] - len[1]) / 100)) ? 0 : 1 };
      }
      if (g.stage === 'fvote') {
        const f = g.final; if (f.sent.indexOf(name) >= 0) return null;
        const mine = f.roses[name] || [];
        if (mine.length < f.R) {
          const can = f.order.map((n, i) => i).filter(i => f.order[i] !== name && mine.indexOf(i) < 0);
          const real = can.filter(i => !f.ans[f.order[i]].auto), list = real.length && Math.random() < 0.8 ? real : can;
          return list.length ? { type: 'rose', i: list[rnd(list.length)] } : { type: 'send' };
        }
        return { type: 'send' };
      }
      return null;
    }
    // a player who leaves keeps the seat; their empty answers get a canned line, their vote is not waited for
    function kick(s, name) {
      const g = s.cg, p = byName(s, name);
      if (s.phase !== 'play' || !p || !g || p.gone) return 'Cannot remove';
      p.gone = true; log(s, '🚪 ' + name + ' left');
      const now = Date.now();
      if (live(s).length < 2) { finish(s, 'empty'); return null; }
      if (g.beat) return null;
      if (g.stage === 'write' || g.stage === 'intro') { autoFill(s, name); if (g.stage === 'write' && allWritten(s)) beat(s, now, 'write'); }
      else if (g.stage === 'vote') { g.voters = g.voters.filter(n => n !== name); if (!g.voters.length || g.voters.every(n => n in g.votes)) beat(s, now, 'vote'); }
      else if (g.stage === 'fvote') { if (allSent(s)) beat(s, now, 'fvote'); }
      return null;
    }

    /* ---------- view ---------- */
    function view(s, name, now) {
      now = now || Date.now();
      const g = s.cg || { prompts: [], order: [], voters: [], votes: {}, hist: [], gain: {}, before: {}, stats: {}, winners: [] };
      const me = name ? byName(s, name) : null, o = opts(s), st = g.stage, over = s.phase === 'over';
      const done = n => st === 'write' ? !todo(s, n).length : st === 'vote' ? n in g.votes : st === 'fvote' ? g.final.sent.indexOf(n) >= 0 : false;
      let match = null, fin = null, mine = [];
      if (s.cg && (st === 'vote' || st === 'show')) {
        const pr = g.prompts[g.order[g.cur]];
        match = { k: g.cur, n: g.order.length, text: pr.text,
          ans: [0, 1].map(d => ({ text: pr.ans[side(pr, d)] ? pr.ans[side(pr, d)].text : '', auto: !!(pr.ans[side(pr, d)] || {}).auto, dice: !!(pr.ans[side(pr, d)] || {}).dice, mine: !!me && pr.by[side(pr, d)] === me.name })),
          voters: g.voters.slice(), voted: st === 'vote' ? Object.keys(g.votes) : [], myVote: me && me.name in g.votes ? g.votes[me.name] : null,
          canVote: !!me && st === 'vote' && !g.beat && g.voters.indexOf(me.name) >= 0, res: st === 'show' ? JSON.parse(JSON.stringify(g.res)) : null };
      }
      if (s.cg && g.final && g.round === ROUNDS) {
        const f = g.final, show = st === 'fvote' || st === 'fshow' || over;
        fin = { text: f.text, R: f.R || 0, mineAns: me && f.ans[me.name] ? f.ans[me.name].text : null,
          ans: show ? f.order.map((n, i) => ({ i, text: f.ans[n].text, auto: !!f.ans[n].auto, dice: !!f.ans[n].dice, mine: !!me && n === me.name })) : [],
          myRoses: me && f.roses[me.name] ? f.roses[me.name].slice() : [], sent: !!me && f.sent.indexOf(me.name) >= 0, nSent: f.sent.length,
          res: (st === 'fshow' || over) && f.res ? JSON.parse(JSON.stringify(f.res)) : null };
      }
      if (me && s.cg && st === 'write') {
        if (g.round === ROUNDS) {
          const f = g.final, taken = Object.keys(f.ans).filter(n => n !== me.name).map(n => norm(f.ans[n].text));
          const free = f.bot.filter(t => taken.indexOf(norm(t)) < 0), seat = s.players.indexOf(me);
          mine = [{ p: 'f', text: f.text, ans: f.ans[me.name] ? f.ans[me.name].text : null, dice: free.length ? free[seat % free.length] : null }];
        } else mine = g.prompts.map((pr, i) => ({ p: i, text: pr.text, k: pr.by.indexOf(me.name) })).filter(x => x.k >= 0)
          .map(x => ({ p: x.p, text: x.text, ans: g.prompts[x.p].ans[x.k] ? g.prompts[x.p].ans[x.k].text : null, dice: g.prompts[x.p].bot[x.k] }));
      }
      const total = { intro: INTRO_MS, write: writeMs(s, g.round || 1), vote: o.voteSec * 1000, show: g.res ? g.res.t.end : 0, board: BOARD_MS,
        fvote: Math.max(30, o.voteSec * 2) * 1000, fshow: g.final && g.final.res ? g.final.res.t.end : 0 }[st] || 0;
      return {
        gameId: 'zingers', phase: s.phase, game: s.game, me: name || null, host: hostOf(s), claims: Object.keys(s.claims), seats: E.seatOrder(s), opts: o,
        players: s.players.map((p, i) => ({ name: p.name, score: p.score, chips: p.score, gone: !!p.gone, alive: !p.gone, place: p.place, seat: i,
          done: s.cg ? done(p.name) : false, gain: g.gain[p.name] || 0, before: g.before[p.name] != null ? g.before[p.name] : p.score })),
        stage: st || null, round: g.round || 0, rounds: ROUNDS, beat: !!g.beat, beatAgo: g.beat ? now - g.beat.at : null, beatThen: g.beat ? g.beat.then : null,
        ms: g.deadline ? Math.max(0, g.deadline - now) : null, msTotal: g.beat ? DONE_MS : total, stageAgo: g.stageAt ? now - g.stageAt : 0,
        nPrompts: (g.prompts || []).length, mine, match, final: fin, maxLen: MAXLEN, pts: PTS,
        hist: over ? JSON.parse(JSON.stringify(g.hist)) : [], stats: over ? JSON.parse(JSON.stringify(g.stats)) : {},
        winners: g.winners || [], why: g.why || null,
        inGame: !!me, canEnd: !!(me && (me.name === hostOf(s) || !s.players.some(q => q.name === hostOf(s)))),
        log: s.log.slice(-30), events: s.events.slice(), winner: s.winner, awards: s.awards || null, notices: []
      };
    }

    return { DEFAULTS, OPTS_OK, PROMPTS, FINALS, FALLBACK, MAXLEN, ROUNDS, INTRO_MS, DONE_MS, BOARD_MS, VOTE_LEAD, VOTE_STEP, REVEAL_GAP, SHOW_HOLD, JINX_MS, JINX_AT,
      FS_LEAD, FS_STEP, FS_BIG, FS_HOLD, PTS, showTimes, fshowTimes, rosesFor, norm, clean,
      start, again, act, tick, due, needed, botMove, kick, view };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.Zingers = make(root.Engine);
})(this);
