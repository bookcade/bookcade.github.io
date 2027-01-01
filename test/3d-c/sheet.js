// The game sheet: Treasure Island, chapter 1, "The Old Sea-dog at the Admiral Benbow", in the nine dimensions.
// The engine reads its months, tables, patience and story lines from here. Change the game here, not in the engine.
(function (G) {
  const SHEET = {
    book: { title: 'Treasure Island', author: 'Robert Louis Stevenson', chapter: 1, chapterName: 'The Old Sea-dog at the Admiral Benbow', read: 'https://www.gutenberg.org/ebooks/120' },
    game: { id: 'benbow', title: 'Rum for the Captain', kind: 'act', familiar: 'serving rush (Tapper, Diner Dash)' },
    // Pace (framework v2): level 1 within 45 s for a beginner, every level under 60 s for a good player, a beginner's session at least 60 s
    pace: { firstLevelMax: 45, levelMax: 60, sessionMin: 60 },
    // when you win, the next game in the book
    nextGame: { title: 'The Sea-chest', chapter: 'Act 2, Chapters 4 to 6', path: '../seachest/' },

    // 1. Protagonist
    protagonist: {
      identity: 'Jim Hawkins',
      // Look as avatar fields (labs/common/avatar.js). Book: Jim is a boy at his parents' inn.
      look: { age: 'child', build: 'slight', skin: '#f0c9a4', hair: { style: 'tied', color: '#7a4a26' }, facialHair: 'none', hat: { type: 'none' },
        coat: { type: 'waistcoat', color: '#6a4a2a' }, shirt: { color: '#efe8d8' }, trousers: '#5a4630', stockings: '#e8e2d4', shoes: '#2a1c12', apron: '#f4efe2', expression: 'neutral' },
      want: 'Keep the inn open for his sick father, and earn his own silver fourpenny',
      abilities: [
        { id: 'walk', what: 'Walk across the parlour' },
        { id: 'fetch', what: 'Fill mugs at the rum cask, two at a time' },
        { id: 'serve', what: 'Serve a drink at a table' },
      ],
    },

    // 2. Objective: keep going (no destination); measured by money and months the inn stays open
    objective: { type: 'keep', measure: 'months the Admiral Benbow stays open, and pennies earned', prize: 'The inn survives the winter' },

    // 3. Environment
    environment: {
      place: 'The parlour of the Admiral Benbow, an inn on a lonely cove',
      timeAndLight: 'Winter; firelight and grey daylight through the window',
      objects: ['the fire', 'the bar and rum cask', 'the captain\'s locked sea chest', 'a window onto the cove', 'tables and stools'],
      // Set pieces: what the room is built from, so it can be drawn (each object above maps to at least one piece)
      set: ['timber-framed walls and ceiling beams', 'stone fireplace with mantel, kettle and fire', 'bar counter with shelves of bottles and pewter mugs', 'casks on a rack, one with a tap',
        'hanging lanterns', 'leaded window onto the cove', 'worn wide floorboards with a rug by the fire', 'round tables with stools', 'the captain\'s sea chest, iron-bound and locked', 'the inn sign'],
      sounds: ['wind', 'the fire', 'mugs on wood', 'the captain\'s old sea song'],
    },

    // 4. Obstacles. Thirst is the obstacle: every drinker's patience runs down while they wait.
    obstacles: [
      // Book, chapter 1: "a tall, strong, heavy, nut-brown man; his tarry pigtail falling over the shoulder of his soiled blue coat;
      // his hands ragged and scarred; and the sabre cut across one cheek, a dirty, livid white."
      { id: 'captain', look: { age: 'old', build: 'big', height: 1.12, skin: '#b07a50', hair: { style: 'pigtail', color: '#3a2e26' }, facialHair: 'stubble', hat: { type: 'tricorn', color: '#241c16' },
          coat: { type: 'long', color: '#2e4a78', trim: '#c9a24a' }, shirt: { color: '#cfc4a8' }, trousers: '#3a3028', marks: ['scar', 'nose-red'], expression: 'grim' },
        source: 'antagonist', what: 'The captain (Billy Bones): scarred, tarry pigtail, soiled blue coat', behaviour: 'demands', frequency: 'all game', rank: 'boss', effect: 'ends the game (he draws his knife)', points: -5 },
      { id: 'guests', look: 'generated: 1700s coastal village (AVATAR.ERA_1700_COAST), no two alike in one scene', source: 'environment', what: 'Paying guests: fishermen, farmers, travellers', behaviour: 'demands', frequency: 'recurring, more each month', rank: 'minion', effect: 'costs the penny (they leave without paying)', points: 10 },
      { id: 'blackDog', look: { age: 'adult', build: 'slight', skin: '#e6dcc2', hair: { style: 'short', color: '#2e2620' }, facialHair: 'stubble', hat: { type: 'none' }, coat: { type: 'short', color: '#4a4036' }, shirt: { color: '#cfc4a8' }, trousers: '#3e3428', marks: ['missing-fingers'], items: ['dirk'], expression: 'sly' },
        source: 'antagonist', what: 'Black Dog: "a pale, tallowy creature, wanting two fingers of the left hand"; wears a cutlass', behaviour: 'demands (seated), then throws knives at the captain across the room', frequency: 'chapter 2', rank: 'boss', effect: 'seated: ends the game if kept waiting; a knife that hits Jim costs 1 of 3 hearts', points: 10 },
      { id: 'pew', look: { age: 'old', build: 'average', height: 0.92, skin: '#d8b896', hair: { style: 'short', color: '#6a6a62' }, facialHair: 'stubble', hat: { type: 'hood', color: '#3a3430' }, coat: { type: 'long', color: '#3a3430' }, shirt: { color: '#5a524a' }, trousers: '#2e2a26', marks: ['eye-shade'], expression: 'grim' },
        source: 'antagonist', what: 'Blind Pew: "a great green shade over his eyes and nose", "a huge old tattered sea-cloak with a hood"; grips "like a vise"', behaviour: 'seizes', frequency: 'chapter 3', rank: 'boss', effect: 'changes how fast Jim walks (hurries or holds him back); he cannot be ignored, only worked with', points: 0 },
      { id: 'bills', source: 'environment', what: 'The month\'s bills (Jim\'s father is ill)', behaviour: 'demands', frequency: 'once per level', effect: 'ends the game if the pennies do not cover them', points: 0 },
    ],

    // 5. Scoring
    scoring: {
      perGuestDrink: { points: 10, pennies: 1 },
      perCaptainDrink: { points: -5, pennies: 0 }, // free rum: he stopped paying his bill
      monthSurvived: 50,
    },

    // 6. Camera (worked out: keep going, no fight, several things to watch at once -> the whole room from above)
    camera: { angle: 'top-down room', wholeSceneVisible: true },

    // 7. Levels: one month each. reaction window = shortest time from a demand appearing to it failing.
    room: { W: 360, H: 560, walk: 170, tray: 2, serveTime: 0.3, fillTime: 0.5, drinkTime: 5 },
    // level length: a level ends once Jim has served this many drinks (a guest who gives up does not count)
    encountersPerLevel: 22,
    // Act 1 (experiment). A level changes only when something changes for the player (change: says what).
    // Within a level, difficulty rises: patience shrinks from its start value to start x ramp as the level's orders are dealt with.
    // captain: 'present' | 'throwing'; blackDog: 'none' | 'seated' | 'throwing'
    // knives: the captain and Black Dog throw at each other across the room; every = seconds between throws (start, end); warn = wind-up seconds
    levels: [
      { chapter: 1, name: 'The captain', change: 'one demanding boss: the captain must be kept served', line: 'Chapter 1. A scarred old sailor takes the best room.', captain: 'present', blackDog: 'none', tables: 2, guestPatience: 16, captainPatience: 15, ramp: 0.75, arrival: 3, maxDrinks: 2, bills: 9, mult: 1, beat: 'A scarred old seaman at the door, a sea chest dragged across the floor.' },
      { chapter: 1, name: 'The song', change: 'every table fills at once while the captain sings', line: 'The captain sings. Every table fills, and nobody dares leave.', captain: 'present', blackDog: 'none', tables: 5, guestPatience: 16, captainPatience: 14.5, ramp: 0.88, arrival: 2, maxDrinks: 3, bills: 11, mult: 1.7, beat: 'He calls for rum, he pays no bill, and watches from the windy hill.' },
      { chapter: 2, name: 'Black Dog', change: 'a second demanding boss: Black Dog must be kept served too', line: 'Chapter 2. A pale stranger asks for his mate Bill.', captain: 'present', blackDog: 'seated', tables: 4, guestPatience: 15, captainPatience: 13.5, blackDogPatience: 13, ramp: 0.75, arrival: 2, maxDrinks: 3, bills: 11, mult: 2.9, beat: 'The stranger watches the door like a cat waiting for a mouse.' },
      { chapter: 2, name: 'Knives', change: 'the bosses stop drinking and throw knives across the room; Jim must cross between throws', line: '"Black Dog!" Knives fly across the parlour. Keep serving, keep clear!', captain: 'throwing', blackDog: 'throwing', tables: 5, guestPatience: 8.6, ramp: 0.8, arrival: 2, maxDrinks: 3, bills: 9, mult: 4.9, knives: { every: [3.0, 2.2], warn: 1.05, speed: 300, width: 28 }, beat: 'Some debts are paid in steel.' },
      { chapter: 3, name: 'The sickbed', change: 'the captain is bedridden at the far end of the room: every trip to him is long', line: 'Chapter 3. The captain lies sick, begging for rum.', captain: 'bed', blackDog: 'none', tables: 3, guestPatience: 9.4, captainPatience: 8.4, ramp: 0.8, arrival: 2, maxDrinks: 3, bills: 14, mult: 8.2, beat: 'The doctor said one more glass would kill him. The captain wants one more glass.' },
      { chapter: 3, name: 'Blind Pew', change: 'Blind Pew grips Jim: he hurries him or holds him back, so every trip takes a different time', line: 'A blind man taps up the road and seizes Jim\'s hand.', captain: 'bed', blackDog: 'none', tables: 3, guestPatience: 9.2, captainPatience: 7.9, ramp: 0.8, arrival: 2, maxDrinks: 3, bills: 14, mult: 13.5, pew: { every: [2.6, 1.6], hurry: 1.45, hold: 0.5 }, beat: 'He has something for the captain. Something small, and black.' },
    ],
    hearts: 3, // Jim can take three knife hits
    // the act's chapters, so players always know the next one they are playing toward
    chapters: { 1: { title: 'The Old Sea-dog', teaser: 'The old sea-dog' }, 2: { title: 'Black Dog Appears and Disappears', teaser: 'Black Dog' }, 3: { title: 'The Black Spot', teaser: 'The Black Spot' } },
    // shown the first time each obstacle appears, pointing at it: who it is and what happens if you ignore it (its Effect)
    // level cards: at most three rules of about 10 words each; [text, new?]. Nothing is written over play.
    cards: {
      serve: { phone: 'Tap the cask, then a table, to serve.', keyboard: 'Arrows walk Jim: the cask, then a table.' },
      captain: 'Keep the captain\'s mug full, or he draws his knife.',
      bills: 'Guests pay a penny each. Cover the bills.',
      levels: [
        [['serve'], ['captain'], ['bills']],
        [['captain'], ['bills'], ['Every table is full tonight.', true]],
        [['captain'], ['Black Dog wants rum too. Keep him served.', true], ['bills']],
        [['Knives fly when the red line shows. Step clear.', true], ['A hit costs one of your three hearts.'], ['bills']],
        [['The captain\'s in bed in the corner. Keep him served.', true], ['bills']],
        [['Pew grips your arm: he hurries you or slows you.', true], ['The captain\'s in bed. Keep him served.'], ['bills']],
      ],
    },
    // style: the book palette and this scene's value plan (see the style framework doc)
    style: { palette: 'treasure-island-inn', value: 'bright warm room by day, vivid characters' },
    // art: every character and prop is a named image from an open library (tools/art.mjs). No hand-drawn people.
    art: {
      // people are drawn by the figure renderer from their Look; only things come from the libraries
      mug: 'noto:beer-mug', coin: 'noto:coin', knife: 'noto:dagger', heart: 'noto:red-heart', chest: 'noto:treasure-chest', fire: 'noto:fire', sparkle: 'noto:sparkles',
    },
    intros: {
      captain: 'The captain. Keep his mug full, or he draws his knife.',
      guests: 'Guests pay a penny a drink. Keep them waiting and they leave.',
      bills: 'The bills come at the end of every level. Earn enough pennies.',
      blackDog: 'Black Dog. Keep him waiting and he turns ugly.',
      knives: 'Knives! Cross the room only between throws.',
      bed: 'The captain is bedridden at the far end. Every trip to him takes longer.',
      pew: 'Blind Pew has your arm. Sometimes he hurries you, sometimes he holds you back.',
    },
    beats: { calmAbove: 0.2, minGap: 15, afterStart: 4, show: 6, maxWords: 16 }, // calm = every waiting drinker above 45% patience

    // 8. Controls (one per ability)
    controls: {
      walk: { phone: 'Tap a table or the cask: Jim walks there', keyboard: 'Arrow keys: Jim keeps walking that way until a wall or a table stops him (Pac-Man style)' },
      fetch: { phone: 'Tap the cask', keyboard: 'Walk into the cask' },
      serve: { phone: 'Tap the table', keyboard: 'Walk up to the table' },
    },
    phoneZones: { walk: 'the room itself', fetch: 'the cask', serve: 'each table' },
    thumbs: { walk: 'either', fetch: 'either', serve: 'either' },
    keyboardOnly: true,

    // 9. Storytelling. Source: a pitch for the chapter in the style of Stevenson's verse preface: ingredients and a dare, no plot.
    storytelling: {
      verse: [
        'A scarred old seaman at the door,', 'A sea chest dragged across the floor;', 'He calls for rum, he pays no bill,', 'And watches from the windy hill.',
        'If that still makes you want to stay,', 'Then fill his mug and earn your pay,', 'And never ask what\'s in the chest,', 'Or who he fears, or why he\'s dressed', 'For a voyage he never takes.',
      ],
      prologue: ['A scarred old sailor has taken the best room at the Admiral Benbow.', 'He drinks hard, pays when he likes, and watches the sea all day.', 'Keep the inn open, whoever comes through the door.'],
      pitch: 'A scarred old sailor takes the best room at the Admiral Benbow. He drinks hard, pays when he likes, and never lets his sea chest out of his sight. Keep his mug full and the paying guests happy, and keep the inn open through the winter.',
    },
    endPrompt: { lost: 'You lost. Want to know how Jim dealt with the captain in the book?', won: 'You made it through Act 1. Want to know what the black spot means?', link: 'Read Chapters 1 to 3' },
  };
  // the room: where things are (logical 360 x 560)
  SHEET.layout = {
    bed: { x: 64, y: 528 }, // the captain's sickbed, the far corner from the cask (chapter 3)
    cask: { x: 326, y: 146 }, // the tapped cask at the end of the bar
    captain: { x: 92, y: 262 }, // his table, by the fire
    tables: [{ x: 268, y: 300 }, { x: 92, y: 396 }, { x: 268, y: 420 }, { x: 92, y: 520 }, { x: 268, y: 538 }],
    jimStart: { x: 286, y: 210 },
  };
  G.BENBOW_SHEET = SHEET;
})(typeof window !== 'undefined' ? window : globalThis);
