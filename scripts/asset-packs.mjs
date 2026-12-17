// Five dedicated motion packs, one per typography system. Every lyric scene
// plays a real 60 fps stock video clip from the pack that belongs to its type.
export const PACK_ORDER = ['brutal', 'editorial', 'outline', 'glass', 'kinetic'];

export const PACKS = {
  brutal: {
    id: 'brutal',
    label: 'FROZEN MONOLITH',
    style: 'BRUTAL_STACK',
    rule: 'Colossal ice and stone in real motion. Anton caps slam in one word at a time over 60 fps ice footage, then the camera dives into the last word.',
    palette: { ink: '#f4fbff', accent: '#7fe6ff', accent2: '#4a8dff', hot: '#ff5c7a', dark: '#020812', glow: '#8fe9ff' },
    grade: { top: '#03101f', bottom: '#01060d', tint: '#0a3a5c', tintAlpha: 0.16, vignette: 0.52, scrim: 0.42 },
    plates: [
      { file: 'glacier-wall.mp4', clipId: 'brutal-glacier-wall', label: 'Ice field flyover', meaning: 'A drone flies low over a river choked with broken ice floes.', fx: 0.5, fy: 0.5, sourceId: '26939', license: 'Mixkit Restricted License' },
      { file: 'ice-melt.mp4', clipId: 'brutal-ice-melt', label: 'Ice melt close', meaning: 'Close on melting ice and dripping water over dark stone.', fx: 0.5, fy: 0.5, sourceId: '46621', license: 'Mixkit Restricted License' },
      { file: 'ice-crystals.mp4', clipId: 'brutal-ice-crystals', label: 'Ice crystals', meaning: 'Frost crystals and ice grains glitter in dark water.', fx: 0.5, fy: 0.5, sourceId: '1612', license: 'Mixkit License' },
      { file: 'ice-shelf.mp4', clipId: 'brutal-ice-shelf', label: 'Ice shelf river', meaning: 'A shelf of ice breaks up over a fast dark river.', fx: 0.5, fy: 0.5, sourceId: '2572', license: 'Mixkit Free License' },
      { file: 'icebergs.mp4', clipId: 'brutal-icebergs', label: 'Icebergs bay', meaning: 'A drone glides past white icebergs in a cold blue bay.', fx: 0.5, fy: 0.5, sourceId: '48402', license: 'Mixkit License' },
    ],
  },
  editorial: {
    id: 'editorial',
    label: 'COLD MEMORY',
    style: 'EDITORIAL_MIX',
    rule: 'Quiet film stills in motion. Poppins Bold and Instrument Serif Italic trade the line over 60 fps rain, snow and moon footage, then the camera dives into the last word.',
    palette: { ink: '#f6fbff', accent: '#ffd9c2', accent2: '#8fe9ff', hot: '#ff8f7a', dark: '#030b14', glow: '#bfe9ff' },
    grade: { top: '#04121f', bottom: '#020810', tint: '#0d3a52', tintAlpha: 0.2, vignette: 0.52, scrim: 0.42 },
    plates: [
      { file: 'rain-lake.mp4', clipId: 'editorial-rain-lake', label: 'Rain lake', meaning: 'Rain rings spread across dark lake water in close up.', fx: 0.5, fy: 0.5, sourceId: '18312', license: 'Mixkit Free License' },
      { file: 'rain-window.mp4', clipId: 'editorial-rain-window', label: 'Rain window', meaning: 'Rain streaks a window while warm city bokeh pulses behind it.', fx: 0.5, fy: 0.5, sourceId: '2846', license: 'Mixkit Free License' },
      { file: 'snow-alps.mp4', clipId: 'editorial-snow-alps', label: 'Snow alps', meaning: 'Cloud shadows race over snow covered alpine peaks.', fx: 0.5, fy: 0.5, sourceId: '4283', license: 'Mixkit Free License' },
      { file: 'snow-forest.mp4', clipId: 'editorial-snow-forest', label: 'Snow forest', meaning: 'Snow falls through a foggy pine forest in slow motion.', fx: 0.5, fy: 0.5, sourceId: '35040', license: 'Mixkit Restricted License' },
      { file: 'moon-haze.mp4', clipId: 'editorial-moon-haze', label: 'Moon haze', meaning: 'A full moon burns through drifting haze in a black sky.', fx: 0.5, fy: 0.5, sourceId: '4433', license: 'Mixkit Free License' },
    ],
  },
  outline: {
    id: 'outline',
    label: 'NEON SIGNAL',
    style: 'OUTLINE_FILL',
    rule: 'Light in fog and glass in real motion. Archivo Black words start hollow and snap to solid over 60 fps neon footage, then the camera dives into the last word.',
    palette: { ink: '#f2fbff', accent: '#7fffe0', accent2: '#b58cff', hot: '#ff5cc8', dark: '#030716', glow: '#7fe6ff' },
    grade: { top: '#050a1c', bottom: '#02040d', tint: '#1a2a6e', tintAlpha: 0.16, vignette: 0.5, scrim: 0.38 },
    plates: [
      { file: 'neon-triangle.mp4', clipId: 'outline-neon-triangle', label: 'Neon triangle', meaning: 'A glowing triangle tunnel pulses green and magenta.', fx: 0.5, fy: 0.5, sourceId: '35327', license: 'Mixkit Restricted License' },
      { file: 'neon-tunnel.mp4', clipId: 'outline-neon-tunnel', label: 'Neon tunnel', meaning: 'Blue neon rings and bokeh lights rush past the lens.', fx: 0.5, fy: 0.5, sourceId: '38', license: 'Mixkit Free License' },
      { file: 'neon-x.mp4', clipId: 'outline-neon-x', label: 'Neon X', meaning: 'A violet neon X tunnel rotates in darkness.', fx: 0.5, fy: 0.5, sourceId: '35338', license: 'Mixkit Restricted License' },
      { file: 'crystal-shards.mp4', clipId: 'outline-crystal-shards', label: 'Crystal shards', meaning: 'Blue crystal shards tumble through dark water.', fx: 0.5, fy: 0.5, sourceId: '47282', license: 'Mixkit Restricted License' },
      { file: 'pink-sparkles.mp4', clipId: 'outline-pink-sparkles', label: 'Pink sparkles', meaning: 'Pink and violet light sparkles drift across a black field.', fx: 0.5, fy: 0.5, sourceId: '18151', license: 'Mixkit Restricted License' },
    ],
  },
  glass: {
    id: 'glass',
    label: 'LIQUID GLASS',
    style: 'UI_OVERLAY',
    rule: 'Glossy glass and liquid in real motion. Poppins Bold words carry a liquid glass fill and reflection over 60 fps glass and water footage, then the camera dives into the last word.',
    palette: { ink: '#f4fbff', accent: '#8fe9ff', accent2: '#9a8cff', hot: '#ff8fae', dark: '#020812', glow: '#a5f2ff' },
    grade: { top: '#03101e', bottom: '#01050c', tint: '#0c3a5e', tintAlpha: 0.16, vignette: 0.5, scrim: 0.38 },
    plates: [
      { file: 'glass-shatter.mp4', clipId: 'glass-glass-shatter', label: 'Glass shatter', meaning: 'A pane of glass cracks and shatters across a dark floor.', fx: 0.5, fy: 0.5, sourceId: '28860', license: 'Mixkit Restricted License' },
      { file: 'water-splash.mp4', clipId: 'glass-water-splash', label: 'Water splash', meaning: 'A crown of water splashes up from a bright blue surface.', fx: 0.5, fy: 0.5, sourceId: '51945', license: 'Mixkit Free License' },
      { file: 'waterfall.mp4', clipId: 'glass-waterfall', label: 'Waterfall', meaning: 'A waterfall pours over green cliffs in aerial view.', fx: 0.5, fy: 0.5, sourceId: '572', license: 'Mixkit License' },
      { file: 'blue-particles.mp4', clipId: 'glass-blue-particles', label: 'Blue particles', meaning: 'Blue light particles stream across a black field.', fx: 0.5, fy: 0.5, sourceId: '18140', license: 'Mixkit Free License' },
      { file: 'purple-bokeh.mp4', clipId: 'glass-purple-bokeh', label: 'Purple bokeh', meaning: 'Large violet and magenta bokeh orbs drift in and out of focus.', fx: 0.5, fy: 0.5, sourceId: '1357', license: 'Mixkit License' },
    ],
  },
  kinetic: {
    id: 'kinetic',
    label: 'NIGHT VELOCITY',
    style: 'KINETIC_GRID',
    rule: 'Speed, shards and light trails in real motion. Archivo Black letters fly in one by one over 60 fps night footage, then the camera dives into the last word.',
    palette: { ink: '#f4fbff', accent: '#7fe6ff', accent2: '#ff5c7a', hot: '#ffd166', dark: '#02060f', glow: '#8fe9ff' },
    grade: { top: '#040b18', bottom: '#01040a', tint: '#0b2a52', tintAlpha: 0.18, vignette: 0.52, scrim: 0.42 },
    plates: [
      { file: 'light-trails.mp4', clipId: 'kinetic-light-trails', label: 'Light trails', meaning: 'White and red light trails race along a city highway at night.', fx: 0.5, fy: 0.5, sourceId: '4240', license: 'Mixkit License' },
      { file: 'city-night.mp4', clipId: 'kinetic-city-night', label: 'City night', meaning: 'A night skyline glitters across dark water.', fx: 0.5, fy: 0.5, sourceId: '40640', license: 'Mixkit Free License' },
      { file: 'sparks.mp4', clipId: 'kinetic-sparks', label: 'Sparks', meaning: 'Orange sparks burst and rain down through darkness.', fx: 0.5, fy: 0.5, sourceId: '4064', license: 'Mixkit License' },
      { file: 'space-vortex.mp4', clipId: 'kinetic-space-vortex', label: 'Space vortex', meaning: 'A blue and gold vortex spins around a bright core.', fx: 0.5, fy: 0.5, sourceId: '31562', license: 'Mixkit Restricted License' },
      { file: 'fireworks.mp4', clipId: 'kinetic-fireworks', label: 'Fireworks', meaning: 'Fireworks burst over a dark beach and reflect on the water.', fx: 0.5, fy: 0.5, sourceId: '4157', license: 'Mixkit Free License' },
    ],
  },
};

export const MOTION_META = {
  snow: 'Layered snow and ice dust drifts across the moving clip in three depths.',
  fog: 'Slow fog banks roll sideways over the moving clip while a cold light shaft sweeps the frame.',
  aurora: 'Aurora ribbons ripple and stars twinkle over the moving clip.',
  embers: 'Glowing embers rise and flicker over the moving clip with a warm pulse.',
  rain: 'Rain streaks fall across the moving clip with drifting mist.',
  bokeh: 'Large soft bokeh orbs float in depth over the moving clip with a moving light sweep.',
  shards: 'Translucent ice shards tumble through the frame at three depths over the moving clip.',
  sparks: 'Bright sparks swirl around the centre over the moving clip with thin light arcs.',
  dust: 'Fine ice dust motes drift through slow light beams over the moving clip.',
  prism: 'Rotating prismatic beams fan through the frame over the moving clip with glints.',
  mist: 'Low mist bands slide across the moving clip with a breathing glow.',
  vortex: 'Particles orbit the centre over the moving clip while thin ring arcs spin.',
};

export const CAMERA_META = {
  'dive-center': 'Wide push with a slow drift over the moving clip, then a straight 10x dive into the focus word at frame centre.',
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
  'flash-cut': 'Hard strobe and exposure flash cut on the beat.',
  'mask-wipe-diagonal': 'Diagonal hard mask wipe with a bright edge.',
  'mask-wipe-circle': 'Circular iris mask wipe.',
  'mask-wipe-bars': 'Venetian blind bar mask wipe.',
  'shard-wipe': 'Ice shard polygon wipe with travelling shards.',
  'perspective-flip': '3D perspective card flip between scenes.',
  'glitch-slice': 'Horizontal slice displacement with RGB split.',
  'roll-wipe': 'Rolling sheet wipe with drop shadow.',
};

// Seconds each incoming transition holds the screen. Shared by the renderer
// and by the scene sheet picker so both agree on when a scene is clean.
export const TRANSITION_DURATION = {
  'zoom-through': 0.42, 'whip-pan-left': 0.3, 'whip-pan-right': 0.3, 'flash-cut': 0.24,
  'mask-wipe-diagonal': 0.38, 'mask-wipe-circle': 0.38, 'mask-wipe-bars': 0.36, 'shard-wipe': 0.42,
  'perspective-flip': 0.44, 'glitch-slice': 0.3, 'roll-wipe': 0.4,
};

export const ASSET_ROLES = {
  'background-plate': 'Full bleed 60 fps stock video clip from the scene typography pack.',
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
    rule: 'One word at a time in oversized Anton caps over moving ice footage. Words slam in, then the camera dives into the last word until it fills the frame.',
    variants: STYLE_VARIANTS.BRUTAL_STACK,
  },
  EDITORIAL_MIX: {
    label: 'EDITORIAL_MIX', font: 'PoppinsBold + InstrumentSerifItalic', assetPack: 'editorial',
    rule: 'One word at a time over moving rain, snow and moon footage. Poppins Bold carries the line and Instrument Serif Italic takes the key words, then the camera dives into the last word.',
    variants: STYLE_VARIANTS.EDITORIAL_MIX,
  },
  OUTLINE_FILL: {
    label: 'OUTLINE_FILL', font: 'ArchivoBlack', assetPack: 'outline',
    rule: 'One word at a time in Archivo Black over moving neon footage. Words start hollow and snap to solid on the hit, then the camera dives into the last word.',
    variants: STYLE_VARIANTS.OUTLINE_FILL,
  },
  UI_OVERLAY: {
    label: 'UI_OVERLAY', font: 'PoppinsBold', assetPack: 'glass',
    rule: 'One word at a time in Poppins Bold over moving glass and water footage, with a liquid glass fill and reflection, then the camera dives into the last word.',
    variants: STYLE_VARIANTS.UI_OVERLAY,
  },
  KINETIC_GRID: {
    label: 'KINETIC_GRID', font: 'ArchivoBlack', assetPack: 'kinetic',
    rule: 'One word at a time in Archivo Black over moving night footage. Letters fly in one by one and lock, then the camera dives into the last word.',
    variants: STYLE_VARIANTS.KINETIC_GRID,
  },
};
