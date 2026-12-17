// Scene direction for the v3 film. Timings are global seconds.
// Each lyric scene shows one hero word at a time plus one small whisper word,
// then the camera dives into the last hero word until it fills the frame.
import { PACKS, PACK_ORDER, STYLE_CYCLE, STYLE_PACK, STYLE_VARIANTS, TYPOGRAPHY_META, CAMERA_META, TRANSITION_META, MOTION_META, ASSET_ROLES } from './asset-packs.mjs';

export { PACKS, PACK_ORDER, STYLE_CYCLE, STYLE_PACK, STYLE_VARIANTS, TYPOGRAPHY_META, CAMERA_META, TRANSITION_META, MOTION_META, ASSET_ROLES };

export const CAMERAS = [
  'dive-center', 'dive-low', 'dive-left', 'dive-right', 'dive-orbit-left',
  'dive-orbit-right', 'dive-crash', 'dive-rise', 'dive-fall', 'dive-roll-left',
  'dive-roll-right', 'dive-pull', 'dive-arc-left', 'dive-arc-right', 'dive-snap',
];

export const TRANSITIONS = [
  'zoom-through', 'whip-pan-left', 'whip-pan-right', 'flash-cut', 'mask-wipe-diagonal',
  'mask-wipe-circle', 'mask-wipe-bars', 'shard-wipe', 'perspective-flip', 'glitch-slice', 'roll-wipe',
];

// Atmosphere sets chosen per pack so the motion fits the image.
export const PACK_MOTIONS = {
  brutal: ['snow', 'fog', 'dust', 'shards', 'mist'],
  editorial: ['rain', 'snow', 'fog', 'bokeh', 'dust'],
  outline: ['aurora', 'prism', 'sparks', 'dust', 'bokeh'],
  glass: ['bokeh', 'dust', 'prism', 'mist', 'sparks'],
  kinetic: ['embers', 'shards', 'sparks', 'vortex', 'embers'],
};

// [n, start, end, focusHint, note]
// Style, variant, pack, plate, camera, transition, motion and target coverage
// are assigned deterministically in build-storyboard.mjs.
export const LYRIC_PLAN = [
  [1, 12.56, 14.56, null, 'Ice field flyover. Snow rushes past while KEEP and GOING slam in, then the camera dives into GOING.'],
  [2, 14.56, 16.56, null, 'Rain streaks a window over warm city bokeh. ROUND lands twice in editorial type, then the camera dives into the second ROUND.'],
  [3, 16.56, 18.70, null, 'Violet neon X tunnel rotates. CIRCLES starts hollow and snaps solid as the camera dives into it.'],
  [4, 18.70, 22.70, null, 'Blue light particles stream through darkness. WONDER holds the frame, then CHANGE dives in on the last hit.'],
  [5, 22.70, 26.36, null, 'Fireworks burst over a dark beach. SOMETIMES and SURE fly in letter by letter, then the camera dives into SURE.'],
  [6, 26.36, 29.52, null, 'Melting ice drips over dark stone. PURPOSE slams in and the camera dives into it.'],
  [7, 29.52, 32.78, null, 'Cloud shadows race over snow covered peaks. FEEL, ICE and VEINS trade the frame, then the camera dives into VEINS.'],
  [8, 32.78, 35.55, null, 'Blue crystal shards tumble through dark water. COLD, HEARTED and TRYING snap from hollow to solid, then the camera dives into TRYING.'],
  [9, 35.55, 37.82, null, 'Violet bokeh orbs drift in and out of focus. SWEAR lands on the beat and the camera dives into it.'],
  [10, 37.82, 40.62, null, 'Highway light trails race through the night. TOLD and FINE fly in letter by letter, then the camera dives into FINE.'],
  [11, 40.62, 42.72, null, 'Frost crystals glitter in dark water. LYING slams in and the camera dives into it.'],
  [12, 42.72, 46.30, null, 'Snow falls through a foggy pine forest. WONDER lands as the focus word, then the camera dives into WONDER.'],
  [13, 46.30, 49.94, null, 'Pink and violet sparkles drift across black. CARE snaps solid and the camera dives into it.'],
  [14, 49.94, 53.20, null, 'A glass pane cracks and shatters across the floor. FEEL, ICE and VEINS carry the chorus, then the camera dives into VEINS.'],
  [15, 53.20, 55.42, null, 'A night skyline glitters across dark water. FEEL, ICE and VEINS fly in letter by letter, then the camera dives into VEINS.'],
  [16, 55.42, 58.56, null, 'An ice shelf breaks up over a fast dark river. COMPLAIN, LIVING, BETTER and STRANGE slam in, then the camera dives into STRANGE.'],
  [17, 58.56, 60.56, 'uninviting', 'A full moon burns through drifting haze. WORLD and UNINVITING land in editorial type, then the camera dives into UNINVITING.'],
  [18, 60.56, 63.42, null, 'A glowing triangle tunnel pulses green and magenta. TIME, RIDING and ALONE snap from hollow to solid, then the camera dives into ALONE.'],
  [19, 63.42, 65.58, null, 'A crown of water splashes up from a blue surface. ZOOBIE, LIPS, PUTTING and SHIFT carry the verse, then the camera dives into SHIFT.'],
  [20, 65.58, 69.58, null, 'Orange sparks burst and rain down through darkness. GAVE, WOODIE, RITZ, CHECK, FEELINGS, EXIST, FELT and AGES fly in letter by letter, then the camera dives into AGES.'],
  [21, 69.58, 73.22, null, 'A drone glides past white icebergs in a cold bay. ASK, WHY, COMPLICATED, MONEY and CONVERSATIONS slam in, then the camera dives into CONVERSATIONS.'],
  [22, 73.22, 76.04, null, 'Rain rings spread on dark lake water. TALKING, CRAZY and TELEPHONE land in editorial type, then the camera dives into TELEPHONE.'],
  [23, 76.04, 79.04, null, 'Blue neon rings and bokeh rush past the lens. KNOW, LEFT and ALONE snap solid, then the camera dives into ALONE.'],
  [24, 79.04, 81.24, null, 'A waterfall pours over green cliffs from the air. DECISIONS and AHEAD carry the line, then the camera dives into AHEAD.'],
  [25, 81.24, 83.84, null, 'A blue and gold vortex spins around a bright core. TRYING flies in letter by letter, then the camera dives into BETTER.'],
  [26, 83.84, 87.66, null, 'Ice field flyover. FEEL, EVERYBODY, WORLD, TRY and WRONG slam in, then the camera dives into WRONG.'],
  [27, 87.66, 90.24, null, 'Rain streaks a window over warm city bokeh. FEELING, COLD, WROTE and SONG land in editorial type, then the camera dives into SONG.'],
  [28, 90.24, 94.18, null, 'Violet neon X tunnel rotates. EVERYBODY, FEEL and ALONE snap solid, then the camera dives into ALONE.'],
  [29, 94.18, 97.54, null, 'Blue light particles stream through darkness. KEEP, GOING and ROUND carry the chorus, then the camera dives into ROUND.'],
  [30, 97.54, 100.94, null, 'Fireworks burst over a dark beach. ROUND and CIRCLES fly in letter by letter, then the camera dives into CIRCLES.'],
  [31, 100.94, 104.74, null, 'Melting ice drips over dark stone. WONDER and CHANGE slam in, then the camera dives into CHANGE.'],
  [32, 104.74, 108.30, null, 'Cloud shadows race over snow covered peaks. SOMETIMES and SURE land in editorial type, then the camera dives into SURE.'],
  [33, 108.30, 111.10, null, 'Blue crystal shards tumble through dark water. PURPOSE snaps solid and the camera dives into it.'],
  [34, 111.10, 114.94, null, 'Violet bokeh orbs drift in and out of focus. FEEL, ICE and VEINS carry the line, then the camera dives into VEINS.'],
  [35, 114.94, 117.40, null, 'Highway light trails race through the night. COLD, HEARTED and TRYING fly in letter by letter, then the camera dives into TRYING.'],
  [36, 117.40, 119.42, null, 'Frost crystals glitter in dark water. SWEAR slams in and the camera dives into it.'],
  [37, 119.42, 122.20, null, 'Snow falls through a foggy pine forest. TOLD and FINE land in editorial type, then the camera dives into FINE.'],
  [38, 122.20, 124.54, null, 'Pink and violet sparkles drift across black. LYING snaps solid and the camera dives into it.'],
  [39, 124.54, 128.00, null, 'A glass pane cracks and shatters across the floor. WONDER lands as the focus word, then the camera dives into WONDER.'],
  [40, 128.00, 131.52, null, 'A night skyline glitters across dark water. CARE flies in letter by letter and the camera dives into it.'],
  [41, 131.52, 135.41, null, 'An ice shelf breaks up over a fast dark river. FEEL, ICE and VEINS close the track, then the camera dives into VEINS.'],
];

export const INTRO_TRANSITION_OUT = 'zoom-through';
export const OUTRO_TRANSITION_IN = 'zoom-through';

// Words that stay small and fast. Everything else is a hero word.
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
// ROUND and LEFT are kept as hero words in the lines where they carry meaning.
STOPWORDS.delete('round');
STOPWORDS.delete('left');
