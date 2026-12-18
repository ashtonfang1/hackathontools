// Custom word art library. Every lyric phrase fills its letters with one of
// these bespoke images, chosen to match the meaning of that lyric.
// Each theme: label, meaning, file, rim (edge light color), lift (brightness
// lift inside the letters so the picture reads clearly), seed.
export const WORD_THEMES = {
  'ice-veins': {
    label: 'Ice veins', file: 'assets/wordart/ice-veins.jpg', rim: '#e8fbff', lift: 0.10,
    meaning: 'Deep blue glacier ice crossed by bright white fracture veins.',
  },
  frost: {
    label: 'Frost crystals', file: 'assets/wordart/frost.jpg', rim: '#f4fcff', lift: 0.14,
    meaning: 'White fern frost growing across dark glass.',
  },
  melt: {
    label: 'Melting ice', file: 'assets/wordart/melt.jpg', rim: '#dff6ff', lift: 0.12,
    meaning: 'A melting block of ice with water running over dark slate.',
  },
  shatter: {
    label: 'Shattered glass', file: 'assets/wordart/shatter.jpg', rim: '#eefaff', lift: 0.18,
    meaning: 'Shattered glass with sharp shards and cyan reflections.',
  },
  stormclouds: {
    label: 'Storm clouds', file: 'assets/wordart/stormclouds.jpg', rim: '#e4edff', lift: 0.12,
    meaning: 'Dark storm clouds split by a white lightning bolt.',
  },
  snowpines: {
    label: 'Snow pines', file: 'assets/wordart/snowpines.jpg', rim: '#eaf6ff', lift: 0.20,
    meaning: 'A snow covered pine forest under falling snow at blue hour.',
  },
  nightcity: {
    label: 'Night city', file: 'assets/wordart/nightcity.jpg', rim: '#ffe4c2', lift: 0.16,
    meaning: 'A dark city skyline at night with lights on wet asphalt.',
  },
  nightroad: {
    label: 'Night highway', file: 'assets/wordart/nightroad.jpg', rim: '#e9f2ff', lift: 0.22,
    meaning: 'A wet night highway with long white and red light trails.',
  },
  flames: {
    label: 'Flames', file: 'assets/wordart/flames.jpg', rim: '#ffedc9', lift: 0.07, tint: '#ff6a10', tintAlpha: 0.36, zoom: 1.85,
    meaning: 'Bright orange flames and drifting embers on black.',
  },
  ocean: {
    label: 'Ocean swell', file: 'assets/wordart/ocean.jpg', rim: '#dcf5f3', lift: 0.10,
    meaning: 'Dark teal ocean swells with white foam crests.',
  },
  cash: {
    label: 'Banknote engraving', file: 'assets/wordart/cash.jpg', rim: '#dcf6e1', lift: 0.0,
    meaning: 'Green engraved banknote scrollwork and guilloche lines.',
  },
  phone: {
    label: 'Telephone', file: 'assets/wordart/phone.jpg', rim: '#ffe4c2', lift: 0.24, tint: '#ffb070', tintAlpha: 0.16, zoom: 1.30,
    meaning: 'A black vintage telephone handset and coiled cord under warm light.',
  },
  gold: {
    label: 'Liquid gold', file: 'assets/wordart/gold.jpg', rim: '#fff3cf', lift: 0.04,
    meaning: 'Flowing liquid gold on black velvet.',
  },
  velvet: {
    label: 'Crimson velvet', file: 'assets/wordart/velvet.jpg', rim: '#ffdada', lift: 0.06,
    meaning: 'Glossy crimson silk velvet folds.',
  },
  smoke: {
    label: 'Drifting smoke', file: 'assets/wordart/smoke.jpg', rim: '#e9f4ff', lift: 0.26,
    meaning: 'White and steel blue smoke tendrils on black.',
  },
  stardust: {
    label: 'Nebula and stars', file: 'assets/wordart/stardust.jpg', rim: '#e7e0ff', lift: 0.24,
    meaning: 'A blue and violet nebula inside a dense star field.',
  },
  tangled: {
    label: 'Tangled wires', file: 'assets/wordart/tangled.jpg', rim: '#e2eaf5', lift: 0.26, tint: '#9fc4e8', tintAlpha: 0.14, zoom: 1.22,
    meaning: 'Tangled black cables crossing in a knot.',
  },
  ripples: {
    label: 'Rain ripples', file: 'assets/wordart/ripples.jpg', rim: '#dceeff', lift: 0.18,
    meaning: 'Concentric rain ripples on dark water catching moonlight.',
  },
  horizon: {
    label: 'Dawn road', file: 'assets/wordart/horizon.jpg', rim: '#e6f1ff', lift: 0.08,
    meaning: 'An empty wet road leading toward dark mountains at dawn.',
  },
  mic: {
    label: 'Studio microphone', file: 'assets/wordart/mic.jpg', rim: '#ffe9c4', lift: 0.32, tint: '#ffb45a', tintAlpha: 0.18, zoom: 1.60,
    meaning: 'A vintage studio microphone in a single warm spotlight.',
  },
};

// Per-word letter shape finishes. The same image fill can sit inside different
// letter silhouettes, so each word in a phrase can look like its own object:
// an icicle word, a chipped word, a cracked word, a dripping word and more.
// ext = extra canvas room around the glyph in em (left, right, top, bottom).
export const WORD_FINISHES = {
  clean: {
    label: 'Clean cut', meaning: 'Clean letterforms with no extra edge treatment.',
    ext: { l: 0.24, r: 0.24, t: 0.24, b: 0.24 },
  },
  chipped: {
    label: 'Chipped', meaning: 'Angular chips are cut out of the letter edges like worn ice or stone.',
    ext: { l: 0.28, r: 0.28, t: 0.28, b: 0.28 },
  },
  cracked: {
    label: 'Cracked', meaning: 'Thin jagged cracks cut through the letter bodies.',
    ext: { l: 0.26, r: 0.26, t: 0.26, b: 0.26 },
  },
  icicle: {
    label: 'Icicle', meaning: 'Tapered icicles hang from the bottom edge of every letter.',
    ext: { l: 0.28, r: 0.28, t: 0.26, b: 0.62 },
  },
  dripping: {
    label: 'Dripping', meaning: 'Rounded liquid drips hang from the lower edge of the letters.',
    ext: { l: 0.28, r: 0.28, t: 0.26, b: 0.58 },
  },
  snowcap: {
    label: 'Snow capped', meaning: 'Soft snow caps rest on the top edge of the letters.',
    ext: { l: 0.28, r: 0.28, t: 0.50, b: 0.28 },
  },
  flame: {
    label: 'Flame edged', meaning: 'Curved flame tongues rise from the top edge of the letters.',
    ext: { l: 0.28, r: 0.28, t: 0.54, b: 0.26 },
  },
  splinter: {
    label: 'Splintered', meaning: 'Sharp shards and splinters jut out from the edges of the letters.',
    ext: { l: 0.36, r: 0.36, t: 0.36, b: 0.38 },
  },
  glitch: {
    label: 'Glitch cut', meaning: 'Thin horizontal slices are shifted and cut out like a broken signal.',
    ext: { l: 0.24, r: 0.24, t: 0.26, b: 0.26 },
  },
};

// Which finishes suit each image theme. The first entry is the boldest and is
// preferred for the focus word. Words in one phrase avoid repeating a finish
// while the pool has unused options.
export const THEME_FINISHES = {
  'ice-veins': ['icicle', 'cracked', 'chipped', 'clean'],
  frost: ['snowcap', 'icicle', 'cracked', 'chipped'],
  melt: ['dripping', 'icicle', 'chipped', 'clean'],
  shatter: ['splinter', 'cracked', 'chipped', 'clean'],
  stormclouds: ['snowcap', 'cracked', 'splinter', 'chipped'],
  snowpines: ['snowcap', 'icicle', 'clean', 'chipped'],
  nightcity: ['glitch', 'chipped', 'clean', 'cracked'],
  nightroad: ['glitch', 'chipped', 'clean', 'cracked'],
  flames: ['flame', 'chipped', 'cracked', 'clean'],
  ocean: ['dripping', 'chipped', 'clean', 'cracked'],
  cash: ['chipped', 'cracked', 'glitch', 'clean'],
  phone: ['glitch', 'chipped', 'clean', 'cracked'],
  gold: ['dripping', 'chipped', 'clean', 'cracked'],
  velvet: ['dripping', 'chipped', 'clean', 'cracked'],
  smoke: ['chipped', 'cracked', 'glitch', 'clean'],
  stardust: ['snowcap', 'clean', 'cracked', 'chipped'],
  tangled: ['splinter', 'cracked', 'chipped', 'clean'],
  ripples: ['dripping', 'clean', 'chipped', 'cracked'],
  horizon: ['chipped', 'clean', 'cracked', 'glitch'],
  mic: ['clean', 'chipped', 'glitch', 'cracked'],
};

// Lyric words that should always wear a specific finish when their theme
// allows it. This is how ICE becomes an icicle word, VEINS cracks, TRYING
// burns, SWEAR drips gold and MONEY looks chipped.
export const FINISH_OVERRIDES = {
  ice: 'icicle', icy: 'icicle', veins: 'cracked', cold: 'icicle', heart: 'cracked', hearted: 'cracked',
  trying: 'flame', fire: 'flame', flames: 'flame',
  swear: 'dripping', gold: 'dripping', me: 'dripping', round: 'dripping', circles: 'dripping',
  change: 'dripping', purpose: 'dripping', money: 'chipped', cash: 'chipped',
  telephone: 'glitch', phone: 'glitch', song: 'clean', lying: 'splinter', wrong: 'splinter',
  alone: 'snowcap', fine: 'cracked',
};
