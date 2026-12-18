// Scene direction for the v4 film. Timings are global seconds.
// Every lyric scene shows multi word phrases that build word by word on the
// lyric hits. Each phrase is filled with a custom image chosen to match its
// meaning. The last phrase is the focus phrase: the camera dives into its
// focus word until that word fills the frame.
import { PACKS, PACK_ORDER, STYLE_CYCLE, STYLE_PACK, STYLE_VARIANTS, TYPOGRAPHY_META, CAMERA_META, TRANSITION_META, MOTION_META, ASSET_ROLES } from './asset-packs.mjs';
import { WORD_THEMES, WORD_FINISHES, THEME_FINISHES, FINISH_OVERRIDES } from './word-themes.mjs';

export { PACKS, PACK_ORDER, STYLE_CYCLE, STYLE_PACK, STYLE_VARIANTS, TYPOGRAPHY_META, CAMERA_META, TRANSITION_META, MOTION_META, ASSET_ROLES, WORD_THEMES, WORD_FINISHES, THEME_FINISHES, FINISH_OVERRIDES };

// Word level motion effects. These run on the words themselves, separate from
// the camera dive. style = the typography entrance, wave = letters scale up and
// down in a travelling wave, swipe-lr / swipe-rl = the word slides in across the
// frame from the left or right with ghost trails and a streak.
export const WORD_EFFECTS = {
  style: 'Typography entrance: slam, rise, outline flood, glass pop or letter snap.',
  wave: 'Letters pulse in a travelling scale wave: small, small, big, big, small, small, while the word is on screen.',
  'swipe-lr': 'Word swipes in from the left and lands with trailing ghosts and a speed streak.',
  'swipe-rl': 'Word swipes in from the right and lands with trailing ghosts and a speed streak.',
};

export const CAMERAS = [
  'dive-center', 'dive-low', 'dive-left', 'dive-right', 'dive-orbit-left',
  'dive-orbit-right', 'dive-crash', 'dive-rise', 'dive-fall', 'dive-roll-left',
  'dive-roll-right', 'dive-pull', 'dive-arc-left', 'dive-arc-right', 'dive-snap',
];

// No circular mask wipe. Every transition blends two moving clips.
export const TRANSITIONS = [
  'zoom-through', 'whip-pan-left', 'whip-pan-right', 'flash-cut', 'mask-wipe-diagonal',
  'mask-wipe-bars', 'shard-wipe', 'perspective-flip', 'glitch-slice', 'roll-wipe',
];

// Calm atmosphere sets chosen per pack. No bokeh, no vortex, no fireworks.
export const PACK_MOTIONS = {
  brutal: ['snow', 'shards', 'ash', 'dust', 'mist'],
  editorial: ['rain', 'snow', 'mist', 'dust', 'glints'],
  outline: ['mist', 'snow', 'rain', 'ash', 'dust'],
  glass: ['rain', 'glints', 'mist', 'shards', 'dust'],
  kinetic: ['embers', 'ash', 'glints', 'dust', 'rain'],
};

// [n, start, end, clipFile, focusWord, phrases]
// phrases: [{ theme, rows: ['ROW ONE', 'ROW TWO'] }]
// The last phrase is the focus phrase. Rows list the exact lyric words in
// order; the builder checks every word against src/lyrics.json.
export const LYRIC_PLAN = [
  [1, 12.56, 14.56, 'glacier-wall.mp4', 'going', [
    { theme: 'ice-veins', rows: ['I KEEP', 'GOING'] },
  ]],
  [2, 14.56, 16.36, 'rain-lake.mp4', 'round', [
    { theme: 'ripples', rows: ['ROUND AND', 'ROUND'] },
  ]],
  [3, 16.36, 18.70, 'ocean-bay.mp4', 'circles', [
    { theme: 'ripples', rows: ['IN THESE', 'CIRCLES'] },
  ]],
  [4, 18.70, 22.70, 'waterfall.mp4', 'change', [
    { theme: 'stardust', rows: ['AND I WONDER'] },
    { theme: 'melt', rows: ["WHEN I'M EVER", "GON' CHANGE"] },
  ]],
  [5, 22.70, 26.36, 'city-night.mp4', 'sure', [
    { theme: 'smoke', rows: ['SOMETIMES I JUST'] },
    { theme: 'horizon', rows: ["CAN'T BE SURE"] },
  ]],
  [6, 26.36, 29.52, 'icebergs.mp4', 'purpose', [
    { theme: 'ocean', rows: ['OF MY', 'PURPOSE'] },
  ]],
  [7, 29.52, 32.78, 'snow-alps.mp4', 'veins', [
    { theme: 'smoke', rows: ['AND I FEEL LIKE'] },
    { theme: 'ice-veins', rows: ['I GOT ICE', 'IN MY VEINS'] },
  ]],
  [8, 32.78, 35.55, 'frozen-lake.mp4', 'trying', [
    { theme: 'frost', rows: ["I'M COLD", 'HEARTED'] },
    { theme: 'flames', rows: ["I'M TRYING"] },
  ]],
  [9, 35.55, 37.82, 'cocktail.mp4', 'swear', [
    { theme: 'gold', rows: ['I SWEAR'] },
  ]],
  [10, 37.82, 40.62, 'light-trails.mp4', 'fine', [
    { theme: 'nightroad', rows: ['IF I TOLD YOU THAT'] },
    { theme: 'frost', rows: ["I'M FINE"] },
  ]],
  [11, 40.62, 42.72, 'ice-melt.mp4', 'lying', [
    { theme: 'shatter', rows: ['I WAS', 'LYING (OH)'] },
  ]],
  [12, 42.72, 46.30, 'starry-night.mp4', 'really', [
    { theme: 'stardust', rows: ['AND I WONDER'] },
    { theme: 'smoke', rows: ['IF THEY REALLY'] },
  ]],
  [13, 46.30, 49.94, 'cold-forest.mp4', 'me', [
    { theme: 'velvet', rows: ['CARE ABOUT', 'ME'] },
  ]],
  [14, 49.94, 53.20, 'glass-shatter.mp4', 'veins', [
    { theme: 'smoke', rows: ['COS I FEEL LIKE'] },
    { theme: 'ice-veins', rows: ['I GOT ICE', 'IN MY VEINS'] },
  ]],
  [15, 53.20, 55.42, 'city-night.mp4', 'veins', [
    { theme: 'nightcity', rows: ['FEEL LIKE I GOT'] },
    { theme: 'ice-veins', rows: ['ICE IN MY', 'VEINS'] },
  ]],
  [16, 55.42, 58.56, 'storm-sea.mp4', 'strange', [
    { theme: 'smoke', rows: ["I CAN'T EVEN", 'COMPLAIN'] },
    { theme: 'stormclouds', rows: ["I'VE BEEN LIVING", 'BETTER STILL,', "THO' IT'S STRANGE"] },
  ]],
  [17, 58.56, 60.56, 'storm-sky.mp4', 'uninviting', [
    { theme: 'stormclouds', rows: ['THE WORLD IS SO', 'UNINVITING', 'I KNOW'] },
  ]],
  [18, 60.56, 63.42, 'road-dawn.mp4', 'alone', [
    { theme: 'nightroad', rows: ['COS MOST THE TIME', 'YOUR RIDING', 'ALONE (OOH)'] },
  ]],
  [19, 63.42, 65.58, 'gin-ice.mp4', 'shift', [
    { theme: 'velvet', rows: ['ZOOBIE TO MY LIPS'] },
    { theme: 'melt', rows: ["I'VE BEEN PUTTING", 'IN A SHIFT'] },
  ]],
  [20, 65.58, 69.58, 'city-night.mp4', 'ages', [
    { theme: 'gold', rows: ['GAVE HER WOODIE', 'IN THE RITZ'] },
    { theme: 'smoke', rows: ['TO CHECK MY FEELINGS', 'STILL EXIST'] },
    { theme: 'frost', rows: ["COS I AIN'T FELT", 'MYSELF IN AGES'] },
  ]],
  [21, 69.58, 73.22, 'city-traffic.mp4', 'conversations', [
    { theme: 'tangled', rows: ['YOU ASK ME WHY', "IT'S COMPLICATED"] },
    { theme: 'cash', rows: ['STILL HAVING THESE', 'MONEY CONVERSATIONS'] },
  ]],
  [22, 73.22, 76.04, 'rain-window.mp4', 'telephone', [
    { theme: 'smoke', rows: ['AND SHE BEEN', 'TALKING CRAZY'] },
    { theme: 'phone', rows: ['ON THE TELEPHONE'] },
  ]],
  [23, 76.04, 79.04, 'city-night-aerial.mp4', 'alone', [
    { theme: 'nightcity', rows: ['BUT I KNOW SHE WOULD', 'RATHER BE HERE'] },
    { theme: 'frost', rows: ['THAN BE LEFT ALONE'] },
  ]],
  [24, 79.04, 81.24, 'waterfall.mp4', 'ahead', [
    { theme: 'tangled', rows: ['GOT SO MANY DECISIONS'] },
    { theme: 'horizon', rows: ['THAT ARE AHEAD OF ME'] },
  ]],
  [25, 81.24, 83.84, 'light-trails.mp4', 'better', [
    { theme: 'smoke', rows: ["BUT, I'M HONESTLY", 'REALLY JUST TRYING'] },
    { theme: 'horizon', rows: ['TO BETTER ME'] },
  ]],
  [26, 83.84, 87.66, 'storm-sea.mp4', 'wrong', [
    { theme: 'smoke', rows: ['AND I FEEL LIKE'] },
    { theme: 'stormclouds', rows: ['THAT EVERYBODY IN', 'THIS WORLD TRY TO', 'DO ME WRONG'] },
  ]],
  [27, 87.66, 90.24, 'snow-forest.mp4', 'song', [
    { theme: 'snowpines', rows: ['AND I FEELING', 'REALLY COLD'] },
    { theme: 'mic', rows: ['SO I WROTE', 'THIS SONG'] },
  ]],
  [28, 90.24, 94.18, 'city-dusk.mp4', 'alone', [
    { theme: 'nightcity', rows: ['I GOT EVERYBODY', 'WITH ME'] },
    { theme: 'frost', rows: ['BUT I FEEL ALONE'] },
  ]],
  [29, 94.18, 96.55, 'river.mp4', 'going', [
    { theme: 'melt', rows: ['I KEEP', 'GOING'] },
  ]],
  [30, 96.55, 100.94, 'light-trails.mp4', 'circles', [
    { theme: 'ripples', rows: ['ROUND AND ROUND', 'IN THESE CIRCLES'] },
  ]],
  [31, 100.94, 104.74, 'ice-melt.mp4', 'change', [
    { theme: 'stardust', rows: ['AND I WONDER'] },
    { theme: 'melt', rows: ["WHEN I'M EVER", "GON' CHANGE"] },
  ]],
  [32, 104.74, 108.30, 'snow-alps.mp4', 'sure', [
    { theme: 'smoke', rows: ['SOMETIMES I JUST'] },
    { theme: 'horizon', rows: ["CAN'T BE SURE"] },
  ]],
  [33, 108.30, 111.10, 'road-dawn.mp4', 'purpose', [
    { theme: 'horizon', rows: ['OF MY', 'PURPOSE'] },
  ]],
  [34, 111.10, 114.94, 'glass-shatter.mp4', 'veins', [
    { theme: 'smoke', rows: ['AND I FEEL LIKE'] },
    { theme: 'ice-veins', rows: ['I GOT ICE', 'IN MY VEINS'] },
  ]],
  [35, 114.94, 117.40, 'fire-flames.mp4', 'trying', [
    { theme: 'frost', rows: ["I'M COLD", 'HEARTED'] },
    { theme: 'flames', rows: ["I'M TRYING"] },
  ]],
  [36, 117.40, 119.42, 'icebergs.mp4', 'swear', [
    { theme: 'frost', rows: ['I SWEAR'] },
  ]],
  [37, 119.42, 122.20, 'rain-window.mp4', 'fine', [
    { theme: 'smoke', rows: ['IF I TOLD YOU THAT'] },
    { theme: 'shatter', rows: ["I'M FINE"] },
  ]],
  [38, 122.20, 124.54, 'crystal-shards.mp4', 'lying', [
    { theme: 'shatter', rows: ['I WAS', 'LYING (OH)'] },
  ]],
  [39, 124.54, 128.00, 'waterfall.mp4', 'really', [
    { theme: 'stardust', rows: ['AND I WONDER', 'IF THEY REALLY'] },
  ]],
  [40, 128.00, 131.52, 'city-night.mp4', 'me', [
    { theme: 'velvet', rows: ['CARE ABOUT', 'ME'] },
  ]],
  [41, 131.52, 135.41, 'glacier-wall.mp4', 'veins', [
    { theme: 'smoke', rows: ['COS I FEEL LIKE'] },
    { theme: 'ice-veins', rows: ['I GOT ICE', 'IN MY VEINS'] },
  ]],
];

export const INTRO_TRANSITION_OUT = 'zoom-through';
export const OUTRO_TRANSITION_IN = 'zoom-through';

// Words that stay small. Everything else is a content word.
export const STOPWORDS = new Set([
  'i', 'im', "i'm", 'ive', "i've", 'me', 'my', 'myself', 'you', 'your', 'yourself', 'we', 'us', 'our',
  'she', 'her', 'hers', 'he', 'him', 'his', 'they', 'them', 'their', 'it', 'its', "it's", 'this', 'that',
  'these', 'those', 'the', 'a', 'an', 'and', 'but', 'or', 'so', 'cos', 'cause', 'if', 'when', 'what',
  'who', 'how', 'than', 'then', 'there', 'here', 'where', 'while', 'because', 'in', 'on', 'at', 'to',
  'of', 'for', 'with', 'from', 'by', 'as', 'about', 'over', 'into', 'out', 'up', 'down', 'off', 'through',
  'around', 'away', 'back', 'be', 'am', 'is', 'are', 'was', 'were', 'been', 'being', 'have', 'has', 'had',
  'do', 'does', 'did', 'will', 'would', 'could', 'should', 'can', 'cant', "can't", 'aint', "ain't",
  'not', 'no', 'never', 'always', 'just', 'even', 'still', 'ever', 'only', 'really', 'very', 'too', 'also',
  'got', 'like', 'most', 'many', 'some', 'any', 'all', 'more', 'less', 'one', 'two', 'now', 'maybe', 'rather',
  'gon', "gon'", 'tho', "tho'", 'oh', 'ooh', 'yeah', 'honestly', 'ain', 'round', 'left',
]);
STOPWORDS.delete('round');
STOPWORDS.delete('left');
