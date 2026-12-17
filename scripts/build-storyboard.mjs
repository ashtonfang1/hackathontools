import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';
import { registerStoryFonts, metrics, W, H, CX, CY } from '../src/story-util.mjs';
import {
  PACKS, PACK_ORDER, STYLE_CYCLE, STYLE_PACK, STYLE_VARIANTS, TYPOGRAPHY_META, CAMERA_META,
  TRANSITION_META, MOTION_META, ASSET_ROLES, CAMERAS, TRANSITIONS, PACK_MOTIONS, LYRIC_PLAN,
  STOPWORDS, INTRO_TRANSITION_OUT, OUTRO_TRANSITION_IN,
} from './storyboard-plan.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/lyrics.json'), 'utf8'));
const BPM = 94;
const BEAT = 60 / BPM;
const BEAT_OFFSET = 0.453;
const INTRO_END = 12.56;
const LYRIC_START = 12.56;
const LYRIC_END = 135.41;
const SONG_END = data.song.duration;
const r2 = (v) => Math.round(v * 100) / 100;
const r3 = (v) => Math.round(v * 1000) / 1000;

const errors = [];
const fail = (msg) => errors.push(msg);

registerStoryFonts(ROOT);
const mctx = createCanvas(16, 16).getContext('2d');
function measure(family, text) {
  mctx.save();
  mctx.font = `400 100px ${family}`;
  const m = mctx.measureText(text);
  mctx.restore();
  return { w: m.width, asc: m.actualBoundingBoxAscent || 72, desc: m.actualBoundingBoxDescent || 0 };
}

const FOCUS_FONT = {
  BRUTAL_STACK: 'Anton',
  EDITORIAL_MIX: 'InstrumentSerifItalic',
  OUTLINE_FILL: 'ArchivoBlack',
  UI_OVERLAY: 'PoppinsBold',
  KINETIC_GRID: 'ArchivoBlack',
};
const HERO_FONT = {
  BRUTAL_STACK: 'Anton',
  EDITORIAL_MIX: 'PoppinsBold',
  OUTLINE_FILL: 'ArchivoBlack',
  UI_OVERLAY: 'PoppinsBold',
  KINETIC_GRID: 'ArchivoBlack',
};
const WHISPER_FONT = {
  BRUTAL_STACK: 'Anton',
  EDITORIAL_MIX: 'InstrumentSerifItalic',
  OUTLINE_FILL: 'ArchivoBlack',
  UI_OVERLAY: 'PoppinsSemiBold',
  KINETIC_GRID: 'DMMono',
};

// Camera dive end positions and rolls. All stay inside the frame.
const DIVE_POSE = {
  'dive-center': { dx: 0, dy: 0, rot: 0 },
  'dive-low': { dx: 0, dy: 58, rot: 0 },
  'dive-left': { dx: -68, dy: 0, rot: 0 },
  'dive-right': { dx: 68, dy: 0, rot: 0 },
  'dive-orbit-left': { dx: -36, dy: 10, rot: -0.028 },
  'dive-orbit-right': { dx: 36, dy: 10, rot: 0.028 },
  'dive-crash': { dx: 0, dy: 0, rot: 0.012 },
  'dive-rise': { dx: 0, dy: -54, rot: 0 },
  'dive-fall': { dx: 0, dy: 54, rot: 0 },
  'dive-roll-left': { dx: -28, dy: 0, rot: -0.03 },
  'dive-roll-right': { dx: 28, dy: 0, rot: 0.03 },
  'dive-pull': { dx: 0, dy: 0, rot: 0 },
  'dive-arc-left': { dx: -52, dy: -26, rot: -0.018 },
  'dive-arc-right': { dx: 52, dy: -26, rot: 0.018 },
  'dive-snap': { dx: 0, dy: 0, rot: 0 },
};

const normWord = (t) => t.toLowerCase().replace(/[^a-z']/g, '');

const beatCues = (start, end, keyHits) => {
  const beats = [];
  const downbeats = [];
  for (let k = 0; ; k += 1) {
    const t = BEAT_OFFSET + k * BEAT;
    if (t >= end) break;
    if (t >= start) {
      beats.push(r2(t - start));
      if (k % 4 === 0) downbeats.push(r2(t - start));
    }
  }
  return { bpm: BPM, beatOffset: BEAT_OFFSET, beats, downbeats, keyHits };
};

const allWords = [];
for (const line of data.lines) for (const w of line.words) allWords.push({ ...w, line: line.number, section: line.section });

const packAsset = (packId, file, role = 'background-plate') => {
  const pack = PACKS[packId];
  if (!pack) { fail(`unknown pack ${packId}`); return null; }
  const plate = pack.plates.find((p) => p.file === file);
  if (!plate) { fail(`clip ${file} not in pack ${packId}`); return null; }
  const rel = `assets/video/${packId}/${file}`;
  if (!fs.existsSync(path.join(ROOT, rel))) fail(`asset file missing: ${rel}`);
  return {
    file: rel, role, pack: packId, clipId: plate.clipId, label: plate.label, meaning: plate.meaning,
    motion: 'video-60fps', sourceId: plate.sourceId, license: plate.license,
  };
};
// Intro: three moving clips and a title dive. No cards, no corner labels.
const intro = {
  id: 'intro', index: 0, kind: 'intro', section: 'intro', start: 0, end: INTRO_END, duration: r2(INTRO_END),
  lyric: null, lines: [], words: [], heroWords: [], whisperWords: [], focusWord: null, wordCount: 0,
  typography: {
    style: 'UI_OVERLAY', variant: 'intro-cinema', font: 'Anton + InstrumentSerifItalic', assetPack: 'mixed',
    rule: 'Cold open montage of moving clips. ARTAN appears small, then the title ICE IN MY VEINS dives from a seed to fill the frame.',
  },
  background: {
    kind: 'intro-montage', pack: 'mixed', plate: null, source: null, label: 'Intro montage',
    meaning: 'Snow forest, glass shatter and icebergs play in sequence.',
    palette: PACKS.glass.palette, grade: PACKS.glass.grade,
    phases: [
      { id: 'a', clipId: 'editorial-snow-forest', file: 'assets/video/editorial/snow-forest.mp4', inA: 0, inB: 0.01, outA: 3.6, outB: 4.4, offsetFrames: 0 },
      { id: 'b', clipId: 'glass-glass-shatter', file: 'assets/video/glass/glass-shatter.mp4', inA: 3.6, inB: 4.4, outA: 7.2, outB: 8.0, offsetFrames: 0 },
      { id: 'c', clipId: 'brutal-icebergs', file: 'assets/video/brutal/icebergs.mp4', inA: 7.2, inB: 8.0, outA: 99, outB: 100, offsetFrames: 0 },
    ],
  },
  camera: { move: 'push-in', description: 'Slow push through three moving clips, then a title dive and zoom through into scene 1.' },
  transitionIn: null, transitionOut: INTRO_TRANSITION_OUT,
  assets: [packAsset('editorial', 'snow-forest.mp4'), packAsset('glass', 'glass-shatter.mp4'), packAsset('brutal', 'icebergs.mp4')],
  assetPrimary: 'assets/video/brutal/icebergs.mp4', layout: 'INTRO:cinema', keyWords: [], serifWords: [],
  beatCues: beatCues(0, INTRO_END, []),
  note: 'Cold open. Snow forest, glass shatter and icebergs play in sequence with snow and bokeh. ARTAN appears small, then ICE IN MY VEINS dives from a seed to fill the frame and zooms through into scene 1. No cards, no corner text.',
};

const scenes = [intro];
const used = new Set();
const styleCounts = {};
const bgCounts = {};
const camCounts = {};
const transCounts = {};
const motionCounts = {};
const assetCounts = {};
let lastEnd = LYRIC_START;

for (const [n, start, end, focusHint, note] of LYRIC_PLAN) {
  const style = STYLE_CYCLE[(n - 1) % STYLE_CYCLE.length];
  const packId = STYLE_PACK[style];
  const pack = PACKS[packId];
  const packIndex = PACK_ORDER.indexOf(packId);
  const k = Math.floor((n - 1) / STYLE_CYCLE.length);
  const variant = STYLE_VARIANTS[style][k % STYLE_VARIANTS[style].length];
  const sideVariant = /-(left|right|split)$/.test(variant);
  const plate = pack.plates[(k + packIndex) % pack.plates.length];
  const clipOffset = r2(0.2 + ((n * 1.37) % 2.8));
  const cameraMove = CAMERAS[(n * 4) % CAMERAS.length];
  const transitionIn = n === 1 ? 'zoom-through' : TRANSITIONS[(n * 3 + 1) % TRANSITIONS.length];
  const motion = PACK_MOTIONS[packId][k % PACK_MOTIONS[packId].length];
  const targetFrac = r2(0.70 + ((n * 7) % 17) / 100);
  const dur = r2(end - start);
  if (Math.abs(start - lastEnd) > 0.011) fail(`scene ${n} gap/overlap: starts ${start}, previous ends ${lastEnd}`);
  if (dur < 1.995 || dur > 4.005) fail(`scene ${n} duration ${dur} outside 2 to 4 seconds`);
  if (!CAMERA_META[cameraMove]) fail(`scene ${n} unknown camera ${cameraMove}`);
  if (!TRANSITION_META[transitionIn]) fail(`scene ${n} unknown transition ${transitionIn}`);
  if (!MOTION_META[motion]) fail(`scene ${n} unknown motion ${motion}`);
  if (!STYLE_VARIANTS[style].includes(variant)) fail(`scene ${n} bad variant ${variant}`);

  const words = allWords.filter((w) => w.hit >= start - 1e-6 && w.hit < end - 1e-6);
  if (!words.length) fail(`scene ${n} has no words`);
  for (const w of words) {
    if (used.has(w.id)) fail(`word used twice: ${w.id}`);
    used.add(w.id);
  }
  const focusNorm = focusHint ? normWord(focusHint) : null;
  let focusIdx = -1;
  if (focusNorm) {
    focusIdx = words.findIndex((w) => normWord(w.text) === focusNorm);
    if (focusIdx < 0) fail(`scene ${n} focusHint ${focusHint} not in scene words`);
  } else {
    for (let i = words.length - 1; i >= 0; i -= 1) {
      const nw = normWord(words[i].text);
      if (nw.length >= 2 && !STOPWORDS.has(nw)) { focusIdx = i; break; }
    }
  }
  if (focusIdx < 0) { fail(`scene ${n} has no focus word`); focusIdx = words.length - 1; }

  const planRow = LYRIC_PLAN.find((r) => r[0] === n);
  const keyWords = [];
  const sceneWords = words.map((w, i) => {
    const nw = normWord(w.text);
    let role = 'whisper';
    if (i === focusIdx) role = 'focus';
    else if (i < focusIdx && nw.length >= 2 && !STOPWORDS.has(nw)) role = 'hero';
    return { id: w.id, text: w.text, norm: nw, hit: w.hit, local: r2(w.hit - start), role, key: false };
  });
  // Accent words: the old hand picked key words, kept when they are hero or focus words.
  const legacyKeys = {
    1: ['going'], 2: ['round'], 3: ['circles'], 4: ['wonder', 'change'], 5: ['sure'], 6: ['purpose'],
    7: ['ice', 'veins'], 8: ['cold', 'trying'], 9: ['swear'], 10: ['fine'], 11: ['lying'], 12: ['wonder'],
    13: ['care'], 14: ['ice', 'veins'], 15: ['ice', 'veins'], 16: ['better', 'strange'], 17: ['uninviting'],
    18: ['alone'], 19: ['lips', 'shift'], 20: ['ritz', 'ages'], 21: ['complicated', 'money'], 22: ['crazy', 'telephone'],
    23: ['alone'], 24: ['decisions', 'ahead'], 25: ['better'], 26: ['everybody', 'wrong'], 27: ['cold', 'song'],
    28: ['alone'], 29: ['going', 'round'], 30: ['circles'], 31: ['change'], 32: ['sure'], 33: ['purpose'],
    34: ['ice', 'veins'], 35: ['cold', 'trying'], 36: ['swear'], 37: ['fine'], 38: ['lying'], 39: ['wonder'],
    40: ['care'], 41: ['ice', 'veins'],
  }[n] || [];
  for (const w of sceneWords) {
    if (legacyKeys.includes(w.norm) && (w.role === 'hero' || w.role === 'focus')) { w.key = true; keyWords.push(w.norm); }
  }
  const focus = sceneWords[focusIdx];
  if (!focus || focus.role !== 'focus') fail(`scene ${n} focus word missing`);

  // Focus word metrics: base size is small, the camera dives until the word fills targetFrac of the frame width.
  const focusFont = FOCUS_FONT[style];
  const fm = measure(focusFont, focus.text.toUpperCase());
  const targetW = W * targetFrac;
  const maxH = H * 0.72;
  let finalSize = targetW / (fm.w / 100);
  if ((finalSize * (fm.asc + fm.desc)) / 100 > maxH) finalSize = maxH / ((fm.asc + fm.desc) / 100);
  const baseSize = Math.max(26, Math.min(120, finalSize / 10));
  const zoom = finalSize / baseSize;
  const finalWidth = (fm.w * finalSize) / 100;
  const finalHeight = ((fm.asc + fm.desc) * finalSize) / 100;
  const widthFrac = finalWidth / W;
  const heightFrac = finalHeight / H;
  if (widthFrac < 0.699) fail(`scene ${n} focus word covers only ${(widthFrac * 100).toFixed(1)}% of frame width`);
  if (zoom < 7.9) fail(`scene ${n} focus zoom ${zoom.toFixed(2)}x is below 8x`);
  if (finalHeight > H * 0.73) fail(`scene ${n} focus word too tall: ${finalHeight.toFixed(0)}px`);
  const zoomEnd = end + 0.08;
  let zoomStart = focus.hit;
  if (zoomEnd - zoomStart < 0.62) zoomStart = Math.max(start + 0.1, zoomEnd - 0.62);
  const zoomDur = r2(zoomEnd - zoomStart);
  if (zoomDur < 0.45) fail(`scene ${n} zoom duration ${zoomDur}s too short`);
  const curve = zoomDur > 1.6 ? 'settle' : 'dive';
  const pose = DIVE_POSE[cameraMove];
  const camera = {
    move: cameraMove,
    description: CAMERA_META[cameraMove],
    zoom: r3(zoom),
    baseSize: r2(baseSize),
    finalSize: r2(finalSize),
    finalWidth: r2(finalWidth),
    finalHeight: r2(finalHeight),
    widthFrac: r3(widthFrac),
    heightFrac: r3(heightFrac),
    zoomStart: r2(zoomStart),
    zoomDur,
    zoomEnd: r2(zoomEnd),
    curve,
    anchor: { x: CX, y: CY },
    endDx: pose.dx,
    endDy: pose.dy,
    rotation: pose.rot,
  };

  // Hero word sizes (fit inside the central safe area).
  const heroFont = HERO_FONT[style];
  const heroWords = sceneWords.filter((w) => w.role === 'hero').map((w) => {
    const family = style === 'EDITORIAL_MIX' && w.key ? 'InstrumentSerifItalic' : heroFont;
    const hm = measure(family, w.text.toUpperCase());
    // Side variants sit off center and the wide camera adds about 10% scale, so keep them narrower.
    const maxW = W * (sideVariant ? 0.48 : 0.72);
    const maxHeroH = H * 0.34;
    let size = Math.min(style === 'BRUTAL_STACK' ? 360 : 280, maxW / (hm.w / 100));
    if ((size * (hm.asc + hm.desc)) / 100 > maxHeroH) size = maxHeroH / ((hm.asc + hm.desc) / 100);
    return { ...w, font: family, size: r2(size) };
  });
  const whisperWords = sceneWords.filter((w) => w.role === 'whisper').map((w) => ({ ...w, font: WHISPER_FONT[style] }));
  const focusWord = {
    ...focus,
    font: focusFont,
    baseSize: camera.baseSize,
    finalSize: camera.finalSize,
    zoom: camera.zoom,
    widthFrac: camera.widthFrac,
    heightFrac: camera.heightFrac,
  };

  // The hand written note must name the focus word the camera dives into.
  const noteLetters = note.toUpperCase().replace(/[^A-Z' ]/g, '');
  const focusLetters = focusWord.text.toUpperCase().replace(/[^A-Z']/g, '');
  if (!noteLetters.includes(focusLetters)) fail(`scene ${n} note does not mention its focus word ${focusWord.text}`);
  const asset = packAsset(packId, plate.file, 'background-plate');
  const assets = asset ? [asset] : [];
  if (!assets.length) fail(`scene ${n} has no visual asset`);
  if (clipOffset + dur + 0.6 > 8.0) fail(`scene ${n} clip window ${clipOffset.toFixed(2)} + ${dur} + 0.6 exceeds 8s clip`);
  const keyHits = keyWords.map((kw) => {
    const w = sceneWords.find((x) => x.norm === kw);
    return w ? { word: kw, local: w.local, strength: 1 } : null;
  }).filter(Boolean);

  const scene = {
    id: `s${String(n).padStart(2, '0')}`, index: n, kind: 'lyric', section: words[0].section, start, end, duration: dur,
    lyric: words.map((w) => w.text).join(' '),
    lines: [{ number: words[0].line, section: words[0].section, text: words.map((w) => w.text).join(' '), words: sceneWords }],
    words: sceneWords, heroWords, whisperWords, focusWord, wordCount: words.length,
    typography: {
      style, variant, font: TYPOGRAPHY_META[style].font, rule: TYPOGRAPHY_META[style].rule,
      assetPack: packId, heroFont, focusFont, whisperFont: WHISPER_FONT[style],
    },
    background: {
      kind: `${packId}/${plate.file.replace('.mp4', '')}`, pack: packId, plate: plate.file,
      clipId: plate.clipId, source: `assets/video/${packId}/${plate.file}`, label: plate.label, meaning: plate.meaning,
      offset: clipOffset, offsetFrames: Math.round(clipOffset * 60), clipDuration: 8, clipFps: 60,
      palette: pack.palette, grade: pack.grade, fx: plate.fx, fy: plate.fy,
    },
    camera,
    transitionIn, transitionOut: null,
    motion: { kind: motion, description: MOTION_META[motion] },
    assets, assetPrimary: asset ? asset.file : null, layout: `${style}:${variant}`,
    keyWords, serifWords: [], beatCues: beatCues(start, end, keyHits), note,
  };
  scenes.push(scene);
  lastEnd = end;
  styleCounts[style] = (styleCounts[style] || 0) + 1;
  bgCounts[scene.background.kind] = (bgCounts[scene.background.kind] || 0) + 1;
  camCounts[cameraMove] = (camCounts[cameraMove] || 0) + 1;
  transCounts[transitionIn] = (transCounts[transitionIn] || 0) + 1;
  motionCounts[motion] = (motionCounts[motion] || 0) + 1;
  for (const a of assets) assetCounts[a.file] = (assetCounts[a.file] || 0) + 1;
}
if (Math.abs(lastEnd - LYRIC_END) > 0.011) fail(`lyric scenes end at ${lastEnd}, expected ${LYRIC_END}`);
if (used.size !== allWords.length) fail(`word coverage ${used.size}/${allWords.length}`);

const outro = {
  id: 'outro', index: 42, kind: 'outro', section: 'outro', start: LYRIC_END, end: SONG_END, duration: r2(SONG_END - LYRIC_END),
  lyric: null, lines: [], words: [], heroWords: [], whisperWords: [], focusWord: null, wordCount: 0,
  typography: {
    style: 'UI_OVERLAY', variant: 'outro-cinema', font: 'Anton + InstrumentSerifItalic', assetPack: 'mixed',
    rule: 'Closing montage of moving plates. The title ICE IN MY VEINS dives to fill the frame, ARTAN sits below, then fade to black.',
  },
  background: {
    kind: 'outro-montage', pack: 'mixed', plate: null, source: null, label: 'Outro montage',
    meaning: 'Glass shatter, icebergs, moon haze and water splash play in sequence.',
    palette: PACKS.glass.palette, grade: PACKS.glass.grade,
    phases: [
      { id: 'a', clipId: 'glass-glass-shatter', file: 'assets/video/glass/glass-shatter.mp4', inA: 0, inB: 0.01, outA: 4.4, outB: 5.2, offsetFrames: 60 },
      { id: 'b', clipId: 'brutal-icebergs', file: 'assets/video/brutal/icebergs.mp4', inA: 4.4, inB: 5.2, outA: 9.8, outB: 10.6, offsetFrames: 0 },
      { id: 'c', clipId: 'editorial-moon-haze', file: 'assets/video/editorial/moon-haze.mp4', inA: 9.8, inB: 10.6, outA: 15.4, outB: 16.2, offsetFrames: 0 },
      { id: 'd', clipId: 'glass-water-splash', file: 'assets/video/glass/water-splash.mp4', inA: 15.4, inB: 16.2, outA: 99, outB: 100, offsetFrames: 0 },
    ],
  },
  camera: { move: 'pull-back', description: 'Slow drift and title dive across four moving clips, then fade to black.' },
  transitionIn: OUTRO_TRANSITION_IN, transitionOut: 'fade-to-black',
  assets: [packAsset('glass', 'glass-shatter.mp4'), packAsset('brutal', 'icebergs.mp4'), packAsset('editorial', 'moon-haze.mp4'), packAsset('glass', 'water-splash.mp4')],
  assetPrimary: 'assets/video/glass/glass-shatter.mp4', layout: 'OUTRO:cinema', keyWords: [], serifWords: [],
  beatCues: beatCues(LYRIC_END, SONG_END, []),
  note: 'Closing montage. Glass shatter, icebergs, moon haze and water splash play in sequence. ICE IN MY VEINS dives from a seed to fill the frame, ARTAN sits below, then fade to black. No credits wall, no corner text.',
};
scenes.push(outro);

for (const s of [intro, outro]) {
  for (let i = 0; i < s.background.phases.length; i += 1) {
    const ph = s.background.phases[i];
    if (!fs.existsSync(path.join(ROOT, ph.file))) fail(`missing phase clip ${ph.file}`);
    const span = Math.min(ph.outB, s.duration) - ph.inA;
    const maxFrames = (ph.offsetFrames || 0) + Math.ceil(span * 60);
    if (maxFrames > 480) fail(`${s.id} phase ${ph.id} needs ${maxFrames} frames, clip has 480`);
    if (i > 0 && s.background.phases[i - 1].clipId === ph.clipId) fail(`${s.id} repeats clip ${ph.clipId} in adjacent phases`);
  }
}
const firstClip = (sc) => (sc.kind === 'lyric' ? sc.background.clipId : sc.background.phases[0].clipId);
const lastClip = (sc) => (sc.kind === 'lyric' ? sc.background.clipId : sc.background.phases[sc.background.phases.length - 1].clipId);

for (let i = 0; i < scenes.length - 1; i += 1) {
  scenes[i].transitionOut = scenes[i + 1].transitionIn;
  if (!scenes[i].transitionOut) fail(`scene ${scenes[i].id} missing transitionOut`);
}

const comboSeen = new Map();
for (let i = 0; i < scenes.length; i += 1) {
  const s = scenes[i];
  const p = scenes[i - 1];
  if (p) {
    if (s.kind === 'lyric' && p.kind === 'lyric' && p.typography.style === s.typography.style) fail(`adjacent typography repeat ${p.id}->${s.id}`);
    if (p.layout === s.layout) fail(`adjacent layout repeat ${p.id}->${s.id}`);
    if (p.camera.move === s.camera.move) fail(`adjacent camera repeat ${p.id}->${s.id}`);
    if (p.assetPrimary === s.assetPrimary) fail(`adjacent primary asset repeat ${p.id}->${s.id}: ${s.assetPrimary}`);
    if (p.background.kind === s.background.kind) fail(`adjacent background repeat ${p.id}->${s.id}: ${s.background.kind}`);
    if (lastClip(p) === firstClip(s)) fail(`adjacent clip repeat ${p.id}->${s.id}: ${firstClip(s)}`);
    if (p.motion && s.motion && p.motion.kind === s.motion.kind) fail(`adjacent motion repeat ${p.id}->${s.id}: ${s.motion.kind}`);
    if (p.transitionOut && s.transitionIn && p.transitionOut !== s.transitionIn) fail(`transition mismatch ${p.id}->${s.id}`);
    if (p.transitionIn && p.transitionIn === s.transitionIn) fail(`adjacent transition repeat ${p.id}->${s.id}: ${s.transitionIn}`);
  }
  if (s.kind === 'lyric') {
    const combo = [s.typography.style, s.typography.variant, s.background.kind, s.camera.move, s.transitionIn, s.assetPrimary, s.motion.kind].join('|');
    if (comboSeen.has(combo)) fail(`duplicate scene combination: ${s.id} and ${comboSeen.get(combo)}`);
    comboSeen.set(combo, s.id);
    if (!s.assets.length) fail(`${s.id} has no asset`);
    if (!s.assets.every((a) => a.pack === s.typography.assetPack)) fail(`${s.id} uses an asset outside its typography pack`);
    if (!s.transitionIn || !TRANSITION_META[s.transitionIn]) fail(`${s.id} bad transitionIn`);
    if (!s.focusWord) fail(`${s.id} has no focus word`);
    if (s.heroWords.length + 1 > 12) fail(`${s.id} has too many hero words`);
  }
}
for (const st of STYLE_CYCLE) if (!styleCounts[st]) fail(`style missing: ${st}`);
const missingWords = allWords.filter((w) => !used.has(w.id)).map((w) => w.id);
if (missingWords.length) fail(`uncovered words: ${missingWords.slice(0, 8).join(', ')}`);

if (errors.length) {
  console.error('STORYBOARD VALIDATION FAILED');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

const lyricScenes = scenes.filter((s) => s.kind === 'lyric');
const storyboard = {
  project: 'ARTAN - Ice in My Veins',
  title: 'Ice in My Veins lyric video storyboard',
  version: 'storyboard-v3',
  generatedBy: 'scripts/build-storyboard.mjs',
  source: 'src/lyrics.json',
  assetLibrary: 'assets/manifest.json',
  format: { width: W, height: H, fps: 60 },
  audio: { bpm: BPM, beatOffset: BEAT_OFFSET, duration: r2(SONG_END) },
  timeline: {
    intro: { start: 0, end: INTRO_END },
    lyrics: { start: LYRIC_START, end: LYRIC_END },
    outro: { start: LYRIC_END, end: r2(SONG_END) },
  },
  rules: {
    sceneLength: 'Lyric scenes are 2.00 to 4.00 seconds. Intro and outro are special title and end scenes.',
    noAdjacentRepeats: ['typographyStyle', 'layoutVariant', 'cameraMove', 'primaryAsset', 'backgroundPlate', 'transitionIn', 'motion'],
    uniqueSceneCombination: 'style + variant + plate + camera + transitionIn + motion is unique for every lyric scene.',
    everyLyricSceneHasVisualAsset: true,
    separateAssetsPerFont: 'Each typography system owns a dedicated five clip motion pack. Every lyric scene uses only clips from its own pack.',
    movingBackgrounds: 'Every background is a real 60 fps stock video clip that plays in real time. Camera drift, atmosphere layers and the dive move over the moving footage.',
    sparseText: 'At most two words are on screen at once: one hero word and one small whisper word. No lyric lines, no headers, no counters.',
    noCornerElements: 'No corner labels, HUD, counters, logos, watermarks, frame marks or crop marks. Text stays inside the central safe area.',
    focusZoom: 'Every lyric scene ends with a camera dive into its focus word. The word grows 10x and fills 70% to 86% of the frame width.',
    beatReactive: 'Renderer adds scale punch, glow and chromatic aberration on beats and strong word hits.',
    lyricScenesCount: lyricScenes.length,
    totalScenesCount: scenes.length,
    totalWords: allWords.length,
  },
  distribution: { typography: styleCounts, background: bgCounts, camera: camCounts, transitionIn: transCounts, motion: motionCounts, assets: assetCounts },
  typographyStyles: TYPOGRAPHY_META,
  assetPacks: Object.fromEntries(PACK_ORDER.map((id) => [id, { label: PACKS[id].label, style: PACKS[id].style, rule: PACKS[id].rule, plates: PACKS[id].plates.map((p) => `assets/video/${id}/${p.file}`) }])),
  videoPlates: PACK_ORDER.flatMap((id) => PACKS[id].plates.map((p) => ({ clipId: p.clipId, pack: id, file: `assets/video/${id}/${p.file}`, label: p.label, meaning: p.meaning, source: 'Mixkit', sourceId: p.sourceId, license: p.license, duration: 8, fps: 60, width: 1920, height: 1080 }))),
  cameraMoves: CAMERA_META,
  transitions: TRANSITION_META,
  motions: MOTION_META,
  assetRoles: ASSET_ROLES,
  scenes,
};

fs.writeFileSync(path.join(ROOT, 'storyboard.json'), `${JSON.stringify(storyboard, null, 2)}\n`);

const pad = (v, n) => String(v).padEnd(n);
const lines = [];
lines.push(`${storyboard.project} | STORYBOARD v3 | ${lyricScenes.length} lyric scenes + intro + outro | ${allWords.length} words`);
lines.push(`Timeline ${LYRIC_START.toFixed(2)}s to ${LYRIC_END.toFixed(2)}s | ${BPM} BPM | 60 fps | 1920x1080`);
lines.push('Text rule: one hero word + one small whisper word at most. No corner labels, no HUD, no icons.');
lines.push('');
lines.push(`${pad('#', 4)} ${pad('TIME', 13)} ${pad('DUR', 5)} ${pad('TYPE / VARIANT', 34)} ${pad('PACK / PLATE', 30)} ${pad('CAMERA', 17)} ${pad('TRANSITION IN', 19)} ${pad('MOTION', 8)} ${pad('FOCUS WORD', 16)} ZOOM / COVER`);
lines.push('-'.repeat(190));
for (const s of scenes) {
  if (s.kind === 'lyric') {
    const typo = `${s.typography.style}/${s.typography.variant}`;
    const bg = `${s.typography.assetPack}/${s.background.plate.replace('.mp4', '')}`;
    const fw = `${s.focusWord.text.toUpperCase()} @${s.focusWord.hit.toFixed(2)}`;
    const zoom = `${s.camera.zoom.toFixed(1)}x / ${(s.camera.widthFrac * 100).toFixed(0)}%W ${(s.camera.heightFrac * 100).toFixed(0)}%H`;
    lines.push(`${pad(s.index, 4)} ${pad(`${s.start.toFixed(2)}-${s.end.toFixed(2)}`, 13)} ${pad(s.duration.toFixed(2), 5)} ${pad(typo, 34)} ${pad(bg, 30)} ${pad(s.camera.move, 17)} ${pad(s.transitionIn, 19)} ${pad(s.motion.kind, 8)} ${pad(fw, 16)} ${zoom}`);
    lines.push(`     heroes: ${s.heroWords.map((w) => w.text.toUpperCase()).join(', ') || '-'} | whispers: ${s.whisperWords.map((w) => w.text).join(' ') || '-'} | lyric: ${s.lyric}`);
    lines.push(`     note: ${s.note}`);
  } else {
    lines.push(`${pad(s.id, 4)} ${pad(`${s.start.toFixed(2)}-${s.end.toFixed(2)}`, 13)} ${pad(s.duration.toFixed(2), 5)} ${pad(`${s.typography.style}/${s.typography.variant}`, 34)} ${pad(s.background.kind, 30)} ${pad(s.camera.move, 17)} ${pad(s.transitionIn || 'START', 19)} ${pad('-', 8)} ${pad('-', 16)} -`);
    lines.push(`     note: ${s.note}`);
  }
}
lines.push('');
lines.push(`VALIDATION PASS: ${lyricScenes.length} lyric scenes, ${allWords.length} words covered once, durations ${Math.min(...lyricScenes.map((s) => s.duration)).toFixed(2)}-${Math.max(...lyricScenes.map((s) => s.duration)).toFixed(2)}s.`);
lines.push(`Focus dives: zoom ${Math.min(...lyricScenes.map((s) => s.camera.zoom)).toFixed(1)}x to ${Math.max(...lyricScenes.map((s) => s.camera.zoom)).toFixed(1)}x, final word width ${(Math.min(...lyricScenes.map((s) => s.camera.widthFrac)) * 100).toFixed(0)}% to ${(Math.max(...lyricScenes.map((s) => s.camera.widthFrac)) * 100).toFixed(0)}% of frame.`);
lines.push(`Styles: ${Object.entries(styleCounts).map(([k, v]) => `${k} ${v}`).join(', ')}`);
lines.push(`Video plates: ${Object.keys(assetCounts).filter((k) => k.endsWith('.mp4')).length} distinct 60 fps clips across ${Object.values(assetCounts).reduce((a, b) => a + b, 0)} placements (5 packs x 5 clips).`);
lines.push(`Cameras: ${Object.entries(camCounts).map(([k, v]) => `${k} ${v}`).join(', ')}`);
lines.push(`Transitions in: ${Object.entries(transCounts).sort().map(([k, v]) => `${k} ${v}`).join(', ')}`);
lines.push(`Motion: ${Object.entries(motionCounts).sort().map(([k, v]) => `${k} ${v}`).join(', ')}`);
const print = lines.join('\n');
fs.mkdirSync(path.join(ROOT, 'media'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'media/storyboard-table.txt'), `${print}\n`);
console.log(print);
console.log(`\nWrote storyboard.json (${fs.statSync(path.join(ROOT, 'storyboard.json')).size} bytes)`);
