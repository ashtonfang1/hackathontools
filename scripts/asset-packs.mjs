// Five dedicated motion packs, one per typography system. Every clip is calm,
// dark and chosen to match the lyrics of the scenes that use it. No neon, no
// bokeh circles, no fireworks, no vortex rings.
export const PACK_ORDER = ['brutal', 'editorial', 'outline', 'glass', 'kinetic'];

export const PACKS = {
  brutal: {
    id: 'brutal',
    label: 'FROZEN MONOLITH',
    style: 'BRUTAL_STACK',
    rule: 'Colossal Anton caps stacked word by word. Every phrase is filled with a custom image that matches the lyric, over calm ice, storm and night footage.',
    palette: { ink: '#f4fbff', accent: '#a9d8ef', accent2: '#6f93b8', hot: '#e8c9a8', dark: '#020812', glow: '#bfe4f5' },
    grade: { top: '#020a13', bottom: '#01050b', tint: '#0a2a44', tintAlpha: 0.14, vignette: 0.62, scrim: 0.5 },
    plates: [
      { file: 'glacier-wall.mp4', clipId: 'brutal-glacier-wall', label: 'Ice field flyover', meaning: 'A drone flies low over a river choked with broken ice floes.', fx: 0.5, fy: 0.5, sourceId: '26939', quality: '720', start: 1.0, loop: false, license: 'Mixkit Restricted License' },
      { file: 'icebergs.mp4', clipId: 'brutal-icebergs', label: 'Icebergs bay', meaning: 'A drone glides past white icebergs in a cold blue bay.', fx: 0.5, fy: 0.5, sourceId: '48402', quality: '720', start: 8.0, loop: false, license: 'Mixkit License' },
      { file: 'ice-melt.mp4', clipId: 'brutal-ice-melt', label: 'Ice melt close', meaning: 'Close on melting ice and dripping water over dark stone.', fx: 0.5, fy: 0.5, sourceId: '46621', quality: '1080', start: 4.0, loop: false, license: 'Mixkit Restricted License' },
      { file: 'storm-sea.mp4', clipId: 'brutal-storm-sea', label: 'Electric storm over the sea', meaning: 'A dark storm cell rolls over the open sea at dusk.', fx: 0.5, fy: 0.45, sourceId: '4059', quality: '1080', start: 2.0, loop: false, license: 'Mixkit License' },
      { file: 'city-traffic.mp4', clipId: 'brutal-city-traffic', label: 'City traffic at night', meaning: 'An aerial night view of city traffic streaming between dark towers.', fx: 0.5, fy: 0.5, sourceId: '11', quality: '1080', start: 1.5, loop: false, license: 'Mixkit License' },
    ],
  },
  editorial: {
    id: 'editorial',
    label: 'COLD MEMORY',
    style: 'EDITORIAL_MIX',
    rule: 'Quiet film frames in motion. Poppins Bold and Instrument Serif Italic build each phrase over calm rain, snow, storm and star footage, and every word is filled with its own matching image.',
    palette: { ink: '#f6fbff', accent: '#f0d8c2', accent2: '#a9d8ef', hot: '#e8b39a', dark: '#030b14', glow: '#cfe6f7' },
    grade: { top: '#020b14', bottom: '#01060c', tint: '#0b2a3c', tintAlpha: 0.16, vignette: 0.62, scrim: 0.5 },
    plates: [
      { file: 'rain-lake.mp4', clipId: 'editorial-rain-lake', label: 'Rain lake', meaning: 'Rain ripples spread across dark lake water in close up.', fx: 0.5, fy: 0.5, sourceId: '18312', quality: '1080', start: 2.0, loop: false, license: 'Mixkit Free License' },
      { file: 'snow-alps.mp4', clipId: 'editorial-snow-alps', label: 'Snow alps', meaning: 'Cloud shadows race over snow covered alpine peaks.', fx: 0.5, fy: 0.5, sourceId: '4283', quality: '1080', start: 2.0, loop: false, license: 'Mixkit Free License' },
      { file: 'starry-night.mp4', clipId: 'editorial-starry-night', label: 'Starry night', meaning: 'The Milky Way arcs over dark mountain silhouettes.', fx: 0.5, fy: 0.45, sourceId: '4148', quality: '1080', start: 2.0, loop: false, license: 'Mixkit License' },
      { file: 'storm-sky.mp4', clipId: 'editorial-storm-sky', label: 'Storm sky', meaning: 'Thick dark storm clouds churn across a gray sky.', fx: 0.5, fy: 0.45, sourceId: '9704', quality: '720', start: 2.0, loop: false, license: 'Mixkit License' },
      { file: 'rain-window.mp4', clipId: 'editorial-rain-window', label: 'Rain window', meaning: 'Rain streaks a window while warm city bokeh pulses behind it.', fx: 0.5, fy: 0.5, sourceId: '2846', quality: '1080', start: 4.0, loop: false, license: 'Mixkit Free License' },
      { file: 'snow-forest.mp4', clipId: 'editorial-snow-forest', label: 'Snow forest', meaning: 'Snow falls through a foggy pine forest in slow motion.', fx: 0.5, fy: 0.5, sourceId: '35040', quality: '720', start: 6.0, loop: false, license: 'Mixkit Restricted License' },
    ],
  },
  outline: {
    id: 'outline',
    label: 'OPEN WATER',
    style: 'OUTLINE_FILL',
    rule: 'Archivo Black phrases start as a bold outline, then a custom image floods into the letters. Calm water, ice, mist and city footage stay soft behind the words.',
    palette: { ink: '#f2fbff', accent: '#bfe7f5', accent2: '#8fb3c9', hot: '#e9d3b8', dark: '#030716', glow: '#a9d8ea' },
    grade: { top: '#020912', bottom: '#01050b', tint: '#10283c', tintAlpha: 0.14, vignette: 0.64, scrim: 0.5 },
    plates: [
      { file: 'ocean-bay.mp4', clipId: 'outline-ocean-bay', label: 'Ocean bay', meaning: 'Gentle turquoise waves roll into a small rocky bay.', fx: 0.5, fy: 0.5, sourceId: '1954', quality: '1080', start: 1.5, loop: false, license: 'Mixkit License' },
      { file: 'frozen-lake.mp4', clipId: 'outline-frozen-lake', label: 'Frozen lake', meaning: 'A half frozen lake sits under cold fog and falling snow.', fx: 0.5, fy: 0.5, sourceId: '3404', quality: '1080', start: 2.0, loop: false, license: 'Mixkit License' },
      { file: 'cold-forest.mp4', clipId: 'outline-cold-forest', label: 'Cold forest', meaning: 'Tall dark pines stand in a cold misty forest.', fx: 0.5, fy: 0.5, sourceId: '47655', quality: '720', start: 1.5, loop: false, license: 'Mixkit License' },
      { file: 'road-dawn.mp4', clipId: 'outline-road-dawn', label: 'Road at dawn', meaning: 'An empty asphalt road runs straight toward distant mountains at cold dawn.', fx: 0.5, fy: 0.5, sourceId: '52452', quality: '1080', start: 2.0, loop: false, license: 'Mixkit License' },
      { file: 'city-night-aerial.mp4', clipId: 'outline-city-night-aerial', label: 'City at night', meaning: 'A dark city skyline glows from an aerial night view.', fx: 0.5, fy: 0.5, sourceId: '49878', quality: '1080', start: 2.0, loop: false, license: 'Mixkit License' },
      { file: 'city-dusk.mp4', clipId: 'outline-city-dusk', label: 'City at dusk', meaning: 'A wide city stretches to the horizon under a cold dusk sky.', fx: 0.5, fy: 0.5, sourceId: '4308', quality: '1080', start: 1.5, loop: false, license: 'Mixkit License' },
      { file: 'crystal-shards.mp4', clipId: 'outline-crystal-shards', label: 'Crystal shards', meaning: 'Blue crystal shards tumble through dark water.', fx: 0.5, fy: 0.5, sourceId: '47282', quality: '720', start: 4.0, loop: false, license: 'Mixkit Restricted License' },
    ],
  },
  glass: {
    id: 'glass',
    label: 'LIQUID GLASS',
    style: 'UI_OVERLAY',
    rule: 'Poppins Bold phrases carry thick glossy image filled letters with a glass sheen that sweeps across them, over calm water, glass and drink footage.',
    palette: { ink: '#f4fbff', accent: '#c7e6f2', accent2: '#9fb8d8', hot: '#e9c7b8', dark: '#020812', glow: '#bfe4f5' },
    grade: { top: '#020a13', bottom: '#01050b', tint: '#0b2a40', tintAlpha: 0.14, vignette: 0.62, scrim: 0.5 },
    plates: [
      { file: 'waterfall.mp4', clipId: 'glass-waterfall', label: 'Waterfall', meaning: 'A waterfall pours over green cliffs in aerial view.', fx: 0.5, fy: 0.5, sourceId: '572', quality: '1080', start: 6.0, loop: false, license: 'Mixkit License' },
      { file: 'cocktail.mp4', clipId: 'glass-cocktail', label: 'Cocktail at the bar', meaning: 'A bartender pours a red cocktail through a strainer into a glass on a dark bar.', fx: 0.5, fy: 0.5, sourceId: '43964', quality: '1080', start: 2.0, loop: false, license: 'Mixkit License' },
      { file: 'glass-shatter.mp4', clipId: 'glass-glass-shatter', label: 'Glass shatter', meaning: 'A pane of glass cracks and shatters across a dark floor.', fx: 0.5, fy: 0.5, sourceId: '28860', quality: '720', start: 1.5, loop: false, license: 'Mixkit Restricted License' },
      { file: 'gin-ice.mp4', clipId: 'glass-gin-ice', label: 'Gin over ice', meaning: 'Tonic is poured over ice and lime in a wine glass against a dark background.', fx: 0.5, fy: 0.5, sourceId: '26247', quality: '720', start: 2.0, loop: false, license: 'Mixkit License' },
      { file: 'river.mp4', clipId: 'glass-river', label: 'Forest river', meaning: 'A clear river runs over mossy rocks in a green forest.', fx: 0.5, fy: 0.5, sourceId: '4374', quality: '1080', start: 2.0, loop: false, license: 'Mixkit License' },
    ],
  },
  kinetic: {
    id: 'kinetic',
    label: 'NIGHT VELOCITY',
    style: 'KINETIC_GRID',
    rule: 'Archivo Black phrases snap in letter by letter. Warm fire and cold city light move slowly behind words filled with images that match the lyric.',
    palette: { ink: '#f4fbff', accent: '#e8d2b8', accent2: '#a9c4dd', hot: '#e8a37a', dark: '#02060f', glow: '#d8e4f2' },
    grade: { top: '#020810', bottom: '#010409', tint: '#14253a', tintAlpha: 0.14, vignette: 0.64, scrim: 0.5 },
    plates: [
      { file: 'city-night.mp4', clipId: 'kinetic-city-night', label: 'City night', meaning: 'A night skyline glitters across dark water.', fx: 0.5, fy: 0.5, sourceId: '40640', quality: '1080', start: 4.0, loop: false, license: 'Mixkit Free License' },
      { file: 'light-trails.mp4', clipId: 'kinetic-light-trails', label: 'Light trails', meaning: 'White and red light trails race along a city highway at night.', fx: 0.5, fy: 0.5, sourceId: '4240', quality: '1080', start: 0.0, loop: true, license: 'Mixkit License' },
      { file: 'fire-flames.mp4', clipId: 'kinetic-fire-flames', label: 'Flames on black', meaning: 'Close flames twist and rise against pure black.', fx: 0.5, fy: 0.5, sourceId: '52312', quality: '1080', start: 2.0, loop: false, license: 'Mixkit License' },
    ],
  },
};

// Calm, lyric-matched atmosphere layers. No bokeh orbs, no vortex rings, no fireworks.
export const MOTION_META = {
  snow: 'Small slow snowflakes drift across the graded clip at three depths.',
  rain: 'Thin rain streaks fall across the graded clip with light mist.',
  dust: 'Fine dust motes and soft slow light beams move over the graded clip.',
  embers: 'Tiny warm embers rise and fade over the graded clip.',
  shards: 'A few angular ice shards tumble past the lens over the graded clip.',
  mist: 'Low mist bands slide sideways across the graded clip with a faint breathing light.',
  ash: 'Small gray ash flakes fall slowly through the dark frame.',
  glints: 'Tiny sharp star glints blink on and off across the graded clip.',
};

export const CAMERA_META = {
  'dive-center': 'Wide push with a slow drift over the moving clip, then a straight dive into the focus word at frame centre.',
  'dive-low': 'Wide crane drift over the moving clip, then a dive that lands the focus word in the lower third.',
  'dive-left': 'Wide truck left over the moving clip, then a dive that lands the focus word left of centre.',
  'dive-right': 'Wide truck right over the moving clip, then a dive that lands the focus word right of centre.',
  'dive-orbit-left': 'Wide orbit from the right over the moving clip, then a rolling dive into the focus word.',
  'dive-orbit-right': 'Wide orbit from the left over the moving clip, then a rolling dive into the focus word.',
  'dive-crash': 'Wide snap push over the moving clip, then a fast crash dive into the focus word.',
  'dive-rise': 'Wide crane down over the moving clip, then a rising dive into the focus word.',
  'dive-fall': 'Wide crane up over the moving clip, then a falling dive into the focus word.',
  'dive-roll-left': 'Wide counter roll over the moving clip, then a left rolling dive into the focus word.',
  'dive-roll-right': 'Wide roll over the moving clip, then a right rolling dive into the focus word.',
  'dive-pull': 'Wide pull back that reveals the moving clip, then a dive into the focus word.',
  'dive-arc-left': 'Wide arc from the left over the moving clip, then a curved dive into the focus word.',
  'dive-arc-right': 'Wide arc from the right over the moving clip, then a curved dive into the focus word.',
  'dive-snap': 'Wide beat snap drift over the moving clip, then a hard dive into the focus word.',
};

export const TRANSITION_META = {
  'zoom-through': 'Z depth fly through: the outgoing frame rushes past camera while the next scene resolves from depth.',
  'whip-pan-left': 'Fast whip pan left with directional motion blur.',
  'whip-pan-right': 'Fast whip pan right with directional motion blur.',
  'flash-cut': 'Short soft exposure pulse on the beat between the two moving clips.',
  'mask-wipe-diagonal': 'Diagonal hard mask wipe with a pale edge.',
  'mask-wipe-bars': 'Horizontal bar mask wipe.',
  'shard-wipe': 'Ice shard polygon wipe with a few travelling shards.',
  'perspective-flip': '3D perspective card flip between scenes.',
  'glitch-slice': 'Horizontal slice displacement with a faint cool split.',
  'roll-wipe': 'Rolling sheet wipe with drop shadow.',
};

// Seconds each incoming transition holds the screen. Shared by the renderer
// and by the scene sheet picker so both agree on when a scene is clean.
export const TRANSITION_DURATION = {
  'zoom-through': 0.42, 'whip-pan-left': 0.3, 'whip-pan-right': 0.3, 'flash-cut': 0.24,
  'mask-wipe-diagonal': 0.38, 'mask-wipe-bars': 0.36, 'shard-wipe': 0.42,
  'perspective-flip': 0.44, 'glitch-slice': 0.3, 'roll-wipe': 0.4,
};

export const ASSET_ROLES = {
  'background-plate': 'Full bleed 60 fps stock video clip from the scene typography pack, graded dark and soft.',
  'word-art': 'Custom lyric-matched image used as the fill inside the letters of a phrase.',
};

export const STYLE_CYCLE = ['BRUTAL_STACK', 'EDITORIAL_MIX', 'OUTLINE_FILL', 'UI_OVERLAY', 'KINETIC_GRID'];

export const STYLE_PACK = {
  BRUTAL_STACK: 'brutal',
  EDITORIAL_MIX: 'editorial',
  OUTLINE_FILL: 'outline',
  UI_OVERLAY: 'glass',
  KINETIC_GRID: 'kinetic',
};

export const STYLE_VARIANTS = {
  BRUTAL_STACK: ['slam-center', 'slam-low', 'slam-left', 'slam-right', 'slam-split'],
  EDITORIAL_MIX: ['serif-center', 'serif-left', 'serif-low', 'serif-right', 'serif-split'],
  OUTLINE_FILL: ['hollow-center', 'hollow-left', 'hollow-low', 'hollow-right', 'hollow-split'],
  UI_OVERLAY: ['glass-center', 'glass-left', 'glass-low', 'glass-right', 'glass-split'],
  KINETIC_GRID: ['kinetic-center', 'kinetic-left', 'kinetic-low', 'kinetic-right', 'kinetic-split'],
};

export const TYPOGRAPHY_META = {
  BRUTAL_STACK: {
    label: 'BRUTAL_STACK', font: 'Anton', assetPack: 'brutal',
    rule: 'Multi word phrases in oversized Anton caps. Every word has its own shape finish (icicle, chipped, cracked, dripping and more) and a custom lyric matched image fill. Words mix slams, swipes and letter waves, then the camera dives into the focus word at the end.',
    variants: STYLE_VARIANTS.BRUTAL_STACK,
  },
  EDITORIAL_MIX: {
    label: 'EDITORIAL_MIX', font: 'PoppinsBold + InstrumentSerifItalic', assetPack: 'editorial',
    rule: 'Multi word phrases over calm rain, snow, storm and star footage. Poppins Bold caps and Instrument Serif Italic carry the line. Every word is image filled with its own shape finish and mixes rises, swipes and letter waves, then the camera dives into the focus word.',
    variants: STYLE_VARIANTS.EDITORIAL_MIX,
  },
  OUTLINE_FILL: {
    label: 'OUTLINE_FILL', font: 'ArchivoBlack', assetPack: 'outline',
    rule: 'Multi word phrases in Archivo Black. Each word starts as a bold outline and a custom image floods into the letters left to right. Words carry individual shape finishes and swipe or wave effects, then the camera dives into the focus word.',
    variants: STYLE_VARIANTS.OUTLINE_FILL,
  },
  UI_OVERLAY: {
    label: 'UI_OVERLAY', font: 'PoppinsBold', assetPack: 'glass',
    rule: 'Multi word phrases in Poppins Bold. Letters hold custom images behind a glassy rim and a sweeping sheen, with per-word shape finishes and swipe or wave effects, then the camera dives into the focus word.',
    variants: STYLE_VARIANTS.UI_OVERLAY,
  },
  KINETIC_GRID: {
    label: 'KINETIC_GRID', font: 'ArchivoBlack', assetPack: 'kinetic',
    rule: 'Multi word phrases in Archivo Black. Letters snap in one by one or wave up and down, images drift inside per-word shape finishes, and the camera dives into the focus word.',
    variants: STYLE_VARIANTS.KINETIC_GRID,
  },
};
