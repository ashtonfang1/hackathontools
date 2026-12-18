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
    label: 'Flames', file: 'assets/wordart/flames.jpg', rim: '#ffedc9', lift: 0.04,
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
    label: 'Telephone', file: 'assets/wordart/phone.jpg', rim: '#ffe4c2', lift: 0.24,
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
    label: 'Tangled wires', file: 'assets/wordart/tangled.jpg', rim: '#e2eaf5', lift: 0.26,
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
    label: 'Studio microphone', file: 'assets/wordart/mic.jpg', rim: '#ffe9c4', lift: 0.28,
    meaning: 'A vintage studio microphone in a single warm spotlight.',
  },
};
