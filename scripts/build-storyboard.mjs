import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';
import { registerStoryFonts, metrics, W, H, CX, CY } from '../src/story-util.mjs';
import {
  PACKS, PACK_ORDER, STYLE_CYCLE, STYLE_PACK, STYLE_VARIANTS, TYPOGRAPHY_META, CAMERA_META,
  TRANSITION_META, MOTION_META, ASSET_ROLES, CAMERAS, TRANSITIONS, PACK_MOTIONS, LYRIC_PLAN,
  STOPWORDS, INTRO_TRANSITION_OUT, OUTRO_TRANSITION_IN, WORD_THEMES,
  WORD_FINISHES, THEME_FINISHES, FINISH_OVERRIDES, WORD_EFFECTS,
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

const STYLE_FONTS = {
  BRUTAL_STACK: { hero: 'Anton', focus: 'Anton', companion: 'Anton' },
  EDITORIAL_MIX: { hero: 'PoppinsBold', focus: 'InstrumentSerifItalic', companion: 'PoppinsBold' },
  OUTLINE_FILL: { hero: 'ArchivoBlack', focus: 'ArchivoBlack', companion: 'ArchivoBlack' },
  UI_OVERLAY: { hero: 'PoppinsBold', focus: 'PoppinsBold', companion: 'PoppinsBold' },
  KINETIC_GRID: { hero: 'ArchivoBlack', focus: 'ArchivoBlack', companion: 'ArchivoBlack' },
};
const MAX_HERO_SIZE = { BRUTAL_STACK: 320, EDITORIAL_MIX: 230, OUTLINE_FILL: 185, UI_OVERLAY: 180, KINETIC_GRID: 185 };
const COMP_RATIO = { BRUTAL_STACK: 0.66, EDITORIAL_MIX: 0.68, OUTLINE_FILL: 0.78, UI_OVERLAY: 0.64, KINETIC_GRID: 0.74 };

// Camera dive end positions and rolls. All stay inside the frame.
const DIVE_POSE = {
  'dive-center': { dx: 0, dy: 0, rot: 0 },
  'dive-low': { dx: 0, dy: 44, rot: 0 },
  'dive-left': { dx: -48, dy: 0, rot: 0 },
  'dive-right': { dx: 48, dy: 0, rot: 0 },
  'dive-orbit-left': { dx: -28, dy: 8, rot: -0.022 },
  'dive-orbit-right': { dx: 28, dy: 8, rot: 0.022 },
  'dive-crash': { dx: 0, dy: 0, rot: 0.010 },
  'dive-rise': { dx: 0, dy: -40, rot: 0 },
  'dive-fall': { dx: 0, dy: 40, rot: 0 },
  'dive-roll-left': { dx: -22, dy: 0, rot: -0.024 },
  'dive-roll-right': { dx: 22, dy: 0, rot: 0.024 },
  'dive-pull': { dx: 0, dy: 0, rot: 0 },
  'dive-arc-left': { dx: -38, dy: -20, rot: -0.014 },
  'dive-arc-right': { dx: 38, dy: -20, rot: 0.014 },
  'dive-snap': { dx: 0, dy: 0, rot: 0 },
};

const normTok = (t) => t.toLowerCase().replace(/[^a-z]/g, '');
const cleanDisplay = (t) => t.replace(/^\(+/, '').replace(/\)+$/, '').replace(/[,.;:!?]+$/, '');
const isAdlib = (t) => /^\(/.test(t);
const seedOf = (s) => {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % 9973;
  return (h % 1000) / 1000;
};

// Picks a letter shape finish for one word. Overrides give key lyric words
// their signature shape (ICE = icicle, VEINS = cracked, TRYING = flame).
// Other words rotate through the theme pool and avoid repeats in the phrase.
// Long words keep their letter legs readable: slice and splinter cuts are
// held to short and medium words only.
const finishAllowed = (f, word) => !((f === 'glitch' || f === 'splinter') && word.norm.length > 9);

function pickFinish(theme, word, index, used, prev) {
  const pool = (THEME_FINISHES[theme] || ['clean']).filter((f) => finishAllowed(f, word));
  const ov = FINISH_OVERRIDES[word.norm];
  if (ov && WORD_FINISHES[ov] && pool.includes(ov) && !used.has(ov)) return ov;
  const start = Math.floor(seedOf(word.norm) * 997) + index * 3;
  for (let k = 0; k < pool.length; k += 1) {
    const f = pool[(start + k) % pool.length];
    if (!used.has(f) && f !== prev) return f;
  }
  for (let k = 0; k < pool.length; k += 1) {
    const f = pool[(start + k) % pool.length];
    if (f !== prev) return f;
  }
  return pool[start % pool.length];
}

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

const themeAsset = (themeId) => {
  const th = WORD_THEMES[themeId];
  if (!th) { fail(`unknown word theme ${themeId}`); return null; }
  if (!fs.existsSync(path.join(ROOT, th.file))) fail(`word art file missing: ${th.file}`);
  return { file: th.file, role: 'word-art', theme: themeId, label: th.label, meaning: th.meaning };
};

function wordStyle(style, word, isFocus) {
  const adlib = isAdlib(word.text);
  const content = !STOPWORDS.has(word.norm) && !adlib;
  if (style === 'EDITORIAL_MIX') {
    if (isFocus) return { font: 'InstrumentSerifItalic', display: cleanDisplay(word.text) };
    if (adlib) return { font: 'PoppinsSemiBold', display: cleanDisplay(word.text).toUpperCase() };
    if (content) return { font: 'InstrumentSerifItalic', display: cleanDisplay(word.text) };
    return { font: 'PoppinsBold', display: cleanDisplay(word.text).toUpperCase() };
  }
  return { font: STYLE_FONTS[style].hero, display: cleanDisplay(word.text).toUpperCase() };
}

function charLayout(text, family, size, tracking = 0.004) {
  const chars = [...text];
  const tr = tracking * size;
  const widths = chars.map((ch) => (metrics(mctx, family, ch).w * size) / 100);
  const total = widths.reduce((a, b) => a + b, 0) + tr * Math.max(0, chars.length - 1);
  let x = -total / 2;
  const out = [];
  for (let i = 0; i < chars.length; i += 1) {
    out.push({ ch: chars[i], x: r2(x + widths[i] / 2), w: r2(widths[i]) });
    x += widths[i] + tr;
  }
  return { chars: out, total };
}

function makeWordObj(w, font, display, size, x, baseline, width, asc, desc, isFocus, style, start) {
  // Every word carries per-letter layout so the renderer can animate letters
  // individually for the wave effect and the kinetic snap-in.
  const cl = charLayout(display, font, size, style === 'KINETIC_GRID' ? 0.004 : 0);
  const chars = cl.chars;
  width = cl.total;
  return {
    id: w.id, text: w.text, display, norm: w.norm, hit: w.hit, local: r2(w.hit - start),
    adlib: isAdlib(w.text), role: isFocus ? 'focus' : 'word', font, size: r2(size),
    x: r2(x), baseline: r2(baseline), width: r2(width), asc: r2(asc), desc: r2(desc), chars,
    finish: 'clean', fx: 'style',
  };
}

function layoutHeroPhrase(style, variant, rowsWords, n, pi, start) {
  const items = rowsWords.map((row) => row.map((w) => {
    const st = wordStyle(style, w, false);
    return { w, ...st, m: metrics(mctx, st.font, st.display) };
  }));
  const gapEm = 0.20;
  const lineGapEm = 0.10;
  const rowW = items.map((row) => row.reduce((a, it) => a + it.m.w / 100, 0) + gapEm * (row.length - 1));
  const rowH = items.map((row) => Math.max(...row.map((it) => (it.m.asc + it.m.desc) / 100)));
  const totalH = rowH.reduce((a, b) => a + b, 0) + lineGapEm * (items.length - 1);
  const suffix = variant.split('-').pop();
  const maxW = W * (suffix === 'left' || suffix === 'right' || suffix === 'split' ? 0.62 : 0.70);
  const maxH = H * 0.42;
  let size = Math.min(MAX_HERO_SIZE[style], maxW / Math.max(...rowW), maxH / totalH);
  size = Math.floor(size * 10) / 10;
  const off = {
    center: { x: 0, y: -4, tilt: 0 },
    low: { x: 0, y: 70, tilt: 0 },
    left: { x: -58, y: 0, tilt: -0.010 },
    right: { x: 58, y: 0, tilt: 0.010 },
    split: { x: 0, y: 0, tilt: 0 },
  }[suffix] || { x: 0, y: 0, tilt: 0 };
  let y = (-totalH * size) / 2;
  const rows = [];
  let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity;
  for (let r = 0; r < items.length; r += 1) {
    const rh = rowH[r] * size;
    const cy = y + rh / 2;
    const rowShift = suffix === 'split' ? (r % 2 === 0 ? -40 : 40) : 0;
    let x = (-rowW[r] * size) / 2 + rowShift;
    const rowOut = [];
    for (const it of items[r]) {
      const width = (it.m.w / 100) * size;
      const asc = (it.m.asc / 100) * size;
      const desc = (it.m.desc / 100) * size;
      const baseline = cy + ((it.m.asc - it.m.desc) / 2) * (size / 100);
      const obj = makeWordObj(it.w, it.font, it.display, size, x + width / 2, baseline, width, asc, desc, false, style, start);
      rowOut.push(obj);
      minX = Math.min(minX, obj.x - obj.width / 2); maxX = Math.max(maxX, obj.x + obj.width / 2);
      minY = Math.min(minY, obj.baseline - obj.asc); maxY = Math.max(maxY, obj.baseline + obj.desc);
      x += width + gapEm * size;
    }
    rows.push({ words: rowOut });
    y += rh + lineGapEm * size;
  }
  const block = { left: r2(minX), right: r2(maxX), top: r2(minY), bottom: r2(maxY), width: r2(maxX - minX), height: r2(maxY - minY) };
  if (Math.abs(off.x) + Math.max(Math.abs(block.left), Math.abs(block.right)) > W / 2 - 50) fail(`scene ${n} hero phrase ${pi + 1} is too wide`);
  if (Math.abs(off.y) + Math.max(Math.abs(block.top), Math.abs(block.bottom)) > H / 2 - 50) fail(`scene ${n} hero phrase ${pi + 1} is too tall`);
  return { rows, offset: off, block, size: r2(size) };
}

function layoutFocusPhrase(style, rowsWords, focusWord, n, pi, start, targetFrac, zoom, pose) {
  const fst = wordStyle(style, focusWord, true);
  const fm = metrics(mctx, fst.font, fst.display);
  const finalW = W * targetFrac;
  const maxFinalH = H * 0.70;
  const finalSize = Math.min(finalW / (fm.w / 100), maxFinalH / ((fm.asc + fm.desc) / 100));
  const finalWidth = (fm.w / 100) * finalSize;
  const finalHeight = ((fm.asc + fm.desc) / 100) * finalSize;
  let stageSize = finalSize / zoom;
  const items = rowsWords.map((row) => row.map((w) => {
    const isF = w.id === focusWord.id;
    const st = wordStyle(style, w, isF);
    const adlib = isAdlib(w.text);
    let size = stageSize;
    if (!isF) {
      if (style === 'EDITORIAL_MIX') {
        size = stageSize * (adlib ? 0.34 : (st.font === 'InstrumentSerifItalic' ? 0.68 : 0.46));
      } else {
        size = stageSize * COMP_RATIO[style] * (adlib ? 0.55 : 1);
      }
    }
    return { w, ...st, isF, adlib, size, m: metrics(mctx, st.font, st.display) };
  }));
  const gapEm = 0.16;
  const lineGapEm = 0.12;
  const measureRows = () => {
    const rowW = items.map((row) => row.reduce((a, it) => a + (it.m.w / 100) * it.size, 0) + gapEm * stageSize * (row.length - 1));
    const rowH = items.map((row) => Math.max(...row.map((it) => ((it.m.asc + it.m.desc) / 100) * it.size)));
    return { rowW, rowH };
  };
  let { rowW, rowH } = measureRows();
  let guard = 0;
  while ((Math.max(...rowW) > W * 0.80 || rowH.reduce((a, b) => a + b, 0) + lineGapEm * stageSize * (items.length - 1) > H * 0.80) && guard < 14) {
    for (const row of items) for (const it of row) if (!it.isF) it.size *= 0.9;
    ({ rowW, rowH } = measureRows());
    guard += 1;
  }
  const fr = items.findIndex((row) => row.some((it) => it.isF));
  const rowCenter = new Array(items.length).fill(0);
  for (let r = fr - 1; r >= 0; r -= 1) rowCenter[r] = rowCenter[r + 1] - rowH[r + 1] / 2 - lineGapEm * stageSize - rowH[r] / 2;
  for (let r = fr + 1; r < items.length; r += 1) rowCenter[r] = rowCenter[r - 1] + rowH[r - 1] / 2 + lineGapEm * stageSize + rowH[r] / 2;
  const rows = [];
  let focusX = 0;
  for (let r = 0; r < items.length; r += 1) {
    let x = -rowW[r] / 2;
    const rowOut = [];
    for (const it of items[r]) {
      const width = (it.m.w / 100) * it.size;
      const asc = (it.m.asc / 100) * it.size;
      const desc = (it.m.desc / 100) * it.size;
      const baseline = rowCenter[r] + ((it.m.asc - it.m.desc) / 2) * (it.size / 100);
      const obj = makeWordObj(it.w, it.font, it.display, it.size, x + width / 2, baseline, width, asc, desc, it.isF, style, start);
      if (it.isF) focusX = x + width / 2;
      rowOut.push(obj);
      x += width + gapEm * stageSize;
    }
    rows.push({ words: rowOut });
  }
  let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity;
  for (const row of rows) {
    for (const w of row.words) {
      w.x = r2(w.x - focusX);
      minX = Math.min(minX, w.x - w.width / 2); maxX = Math.max(maxX, w.x + w.width / 2);
      minY = Math.min(minY, w.baseline - w.asc); maxY = Math.max(maxY, w.baseline + w.desc);
    }
  }
  // If the phrase block reaches past the frame around the focus word, scale the
  // whole stage down and let the camera dive a little further to reach finalSize.
  const fitFor = (b) => Math.min(1, (W / 2 - 40 - 0.34 * stageSize) / Math.max(Math.abs(b.left), Math.abs(b.right), 1), (H / 2 - 40 - 0.34 * stageSize) / Math.max(Math.abs(b.top), Math.abs(b.bottom), 1));
  let block = { left: r2(minX), right: r2(maxX), top: r2(minY), bottom: r2(maxY), width: r2(maxX - minX), height: r2(maxY - minY) };
  let fit = fitFor(block);
  if (fit < 0.999) {
    for (const row of rows) {
      for (const w of row.words) {
        w.x = r2(w.x * fit); w.baseline = r2(w.baseline * fit); w.size = r2(w.size * fit);
        w.width = r2(w.width * fit); w.asc = r2(w.asc * fit); w.desc = r2(w.desc * fit);
        if (w.chars) w.chars = w.chars.map((c) => ({ ch: c.ch, x: r2(c.x * fit), w: r2(c.w * fit) }));
      }
    }
    minX = Infinity; maxX = -Infinity; minY = Infinity; maxY = -Infinity;
    for (const row of rows) {
      for (const w of row.words) {
        minX = Math.min(minX, w.x - w.width / 2); maxX = Math.max(maxX, w.x + w.width / 2);
        minY = Math.min(minY, w.baseline - w.asc); maxY = Math.max(maxY, w.baseline + w.desc);
      }
    }
    block = { left: r2(minX), right: r2(maxX), top: r2(minY), bottom: r2(maxY), width: r2(maxX - minX), height: r2(maxY - minY) };
    fit = fitFor(block);
    stageSize *= fit;
  }
  if (Math.max(Math.abs(block.left), Math.abs(block.right)) > W / 2 - 30) fail(`scene ${n} focus phrase is too wide at stage size (${block.width}px)`);
  if (Math.max(Math.abs(block.top), Math.abs(block.bottom)) > H / 2 - 30) fail(`scene ${n} focus phrase is too tall at stage size (${block.height}px)`);
  if (finalWidth / 2 + Math.abs(pose.dx) > W / 2 - 14) fail(`scene ${n} focus word leaves the frame horizontally at the dive end`);
  if (finalHeight / 2 + Math.abs(pose.dy) > H / 2 - 14) fail(`scene ${n} focus word leaves the frame vertically at the dive end`);
  return {
    rows, offset: { x: 0, y: 0, tilt: 0 }, block, focusWordId: focusWord.id, fit,
    finalSize: r2(finalSize), stageSize: r2(stageSize), finalWidth: r2(finalWidth), finalHeight: r2(finalHeight),
    widthFrac: r3(finalWidth / W), heightFrac: r3(finalHeight / H),
  };
}

// Intro: three calm moving clips and an image filled title dive. A raised
// frosted loading bar uses frost assets and fades out when the title arrives.
// No cards, no portraits, no corner labels.
const intro = {
  id: 'intro', index: 0, kind: 'intro', section: 'intro', start: 0, end: INTRO_END, duration: r2(INTRO_END),
  lyric: null, lines: [], words: [], phrases: [], focusWord: null, wordCount: 0,
  typography: {
    style: 'UI_OVERLAY', variant: 'intro-cinema', font: 'Anton + InstrumentSerifItalic', assetPack: 'mixed',
    rule: 'Cold open montage of calm moving clips. A raised frosted loading bar with frost ferns, a snow rim and ice crystals fills to 100 percent and fades out when the title ICE IN MY VEINS comes up, filled with ice vein art, then dives from a seed to fill the frame.',
  },
  background: {
    kind: 'intro-montage', pack: 'mixed', plate: null, source: null, label: 'Intro montage',
    meaning: 'Snow forest, glass shatter and icebergs play in sequence, graded dark and soft, behind a raised frosted loading bar with snow and ice crystal assets.',
    palette: PACKS.glass.palette, grade: PACKS.glass.grade,
    phases: [
      { id: 'a', clipId: 'editorial-snow-forest', file: 'assets/video/editorial/snow-forest.mp4', inA: 0, inB: 0.01, outA: 3.6, outB: 4.4, offsetFrames: 0 },
      { id: 'b', clipId: 'glass-glass-shatter', file: 'assets/video/glass/glass-shatter.mp4', inA: 3.6, inB: 4.4, outA: 7.2, outB: 8.0, offsetFrames: 0 },
      { id: 'c', clipId: 'brutal-icebergs', file: 'assets/video/brutal/icebergs.mp4', inA: 7.2, inB: 8.0, outA: 99, outB: 100, offsetFrames: 0 },
    ],
  },
  camera: { move: 'push-in', description: 'Slow push through three calm moving clips, then an image filled title dive and zoom through into scene 1.' },
  transitionIn: null, transitionOut: INTRO_TRANSITION_OUT,
  assets: [packAsset('editorial', 'snow-forest.mp4'), packAsset('glass', 'glass-shatter.mp4'), packAsset('brutal', 'icebergs.mp4'), themeAsset('ice-veins')],
  assetPrimary: 'assets/video/brutal/icebergs.mp4', layout: 'INTRO:cinema', keyWords: [], serifWords: [],
  titleIn: 8.35,
  dock: {
    label: 'LOADING', inStart: 0.25, inEnd: 1.05,
    progressStart: 0.6, progressEnd: 7.75, outStart: 7.9, outEnd: 8.35,
    layout: { width: 740, height: 112, bottomMargin: 178, pad: 40, radius: 30 },
    assets: {
      frost: 'assets/dock/frost-ferns.png',
      snow: 'assets/dock/snow-drift.png',
      crystal: 'assets/dock/ice-crystal.png',
    },
  },
  beatCues: beatCues(0, INTRO_END, []),
  note: 'Cold open. Snow forest, glass shatter and icebergs play in sequence with light snow. A raised frosted loading bar above the bottom edge uses three frost assets: frost ferns creeping in from the edges, a snow drift resting on the top rim and ice crystals on the glass rim and corners. It shows LOADING and a percent readout, fills from 0 to 100 percent with the frost thickening as it loads, then fades out when the title ICE IN MY VEINS comes up at 8.35s. Nothing hangs below the bar. ARTAN appears under the title, and the title dives from a seed to fill the frame and zooms through into scene 1. No cards, no extra text, no corner labels.',
};

const scenes = [intro];
const used = new Set();
const styleCounts = {};
const bgCounts = {};
const camCounts = {};
const transCounts = {};
const motionCounts = {};
const assetCounts = {};
const themeCounts = {};
const finishCounts = {};
const fxCounts = {};
let lastEnd = LYRIC_START;

for (const [n, start, end, clipFile, focusHint, planPhrases] of LYRIC_PLAN) {
  const style = STYLE_CYCLE[(n - 1) % STYLE_CYCLE.length];
  const packId = STYLE_PACK[style];
  const pack = PACKS[packId];
  const k = Math.floor((n - 1) / STYLE_CYCLE.length);
  const variant = STYLE_VARIANTS[style][k % STYLE_VARIANTS[style].length];
  const clipOffset = r2(0.2 + ((n * 1.37) % 2.8));
  const cameraMove = CAMERAS[(n * 4) % CAMERAS.length];
  let transitionIn = n === 1 ? 'zoom-through' : TRANSITIONS[(n * 3 + 1) % TRANSITIONS.length];
  if (n > 1 && transitionIn === scenes[scenes.length - 1].transitionIn) {
    transitionIn = TRANSITIONS[(TRANSITIONS.indexOf(transitionIn) + 1) % TRANSITIONS.length];
  }
  let motion = PACK_MOTIONS[packId][k % PACK_MOTIONS[packId].length];
  if (scenes[scenes.length - 1].motion && scenes[scenes.length - 1].motion.kind === motion) {
    const list = PACK_MOTIONS[packId];
    motion = list[(list.indexOf(motion) + 1) % list.length];
  }
  const targetFrac = r2(0.72 + ((n * 7) % 13) / 100);
  const zoom = r2(2.2 + ((n * 5) % 9) / 10);
  const dur = r2(end - start);
  if (Math.abs(start - lastEnd) > 0.011) fail(`scene ${n} gap/overlap: starts ${start}, previous ends ${lastEnd}`);
  if (dur < 1.7 || dur > 4.5) fail(`scene ${n} duration ${dur} outside 1.7 to 4.5 seconds`);
  if (!CAMERA_META[cameraMove]) fail(`scene ${n} unknown camera ${cameraMove}`);
  if (!TRANSITION_META[transitionIn]) fail(`scene ${n} unknown transition ${transitionIn}`);
  if (!MOTION_META[motion]) fail(`scene ${n} unknown motion ${motion}`);
  if (!STYLE_VARIANTS[style].includes(variant)) fail(`scene ${n} bad variant ${variant}`);
  if (!planPhrases || !planPhrases.length) fail(`scene ${n} has no phrases`);

  const words = allWords.filter((w) => w.hit >= start - 1e-6 && w.hit < end - 1e-6);
  if (!words.length) fail(`scene ${n} has no words`);
  for (const w of words) {
    if (used.has(w.id)) fail(`word used twice: ${w.id}`);
    used.add(w.id);
  }

  // Parse the phrase plan and check it matches the lyric words in order.
  let wi = 0;
  const parsed = [];
  for (let pi = 0; pi < (planPhrases || []).length; pi += 1) {
    const pp = planPhrases[pi];
    if (!WORD_THEMES[pp.theme]) fail(`scene ${n} phrase ${pi + 1} unknown theme ${pp.theme}`);
    const rowsWords = [];
    for (const rowStr of pp.rows) {
      const toks = rowStr.trim().split(/\s+/);
      const row = [];
      for (const tok of toks) {
        if (wi >= words.length) { fail(`scene ${n} phrase token "${tok}" has no lyric word left`); break; }
        const w = words[wi];
        if (normTok(tok) !== w.norm) fail(`scene ${n} phrase token "${tok}" does not match lyric word "${w.text}"`);
        row.push(w);
        wi += 1;
      }
      rowsWords.push(row);
    }
    parsed.push({ theme: pp.theme, rowsWords });
  }
  if (wi !== words.length) fail(`scene ${n} phrases cover ${wi}/${words.length} words`);

  const focusNorm = normTok(focusHint);
  const lastPhrase = parsed[parsed.length - 1];
  const lastPhraseWords = lastPhrase ? lastPhrase.rowsWords.flat() : [];
  let focusWord = null;
  for (let i = lastPhraseWords.length - 1; i >= 0; i -= 1) {
    if (lastPhraseWords[i].norm === focusNorm) { focusWord = lastPhraseWords[i]; break; }
  }
  if (!focusWord) fail(`scene ${n} focus word ${focusHint} is not in the last phrase`);
  if (!focusWord) continue;

  const pose = DIVE_POSE[cameraMove];
  const phrases = [];
  let focusLayout = null;
  for (let pi = 0; pi < parsed.length; pi += 1) {
    const isFocus = pi === parsed.length - 1;
    const pp = parsed[pi];
    const th = WORD_THEMES[pp.theme];
    const layout = isFocus
      ? layoutFocusPhrase(style, pp.rowsWords, focusWord, n, pi, start, targetFrac, zoom, pose)
      : layoutHeroPhrase(style, variant, pp.rowsWords, n, pi, start);
    if (isFocus) focusLayout = layout;
    const flat = layout.rows.flatMap((r) => r.words);
    const phrase = {
      id: `s${String(n).padStart(2, '0')}-p${pi + 1}`,
      kind: isFocus ? 'focus' : 'hero',
      theme: pp.theme, themeLabel: th.label, themeMeaning: th.meaning, themeFile: th.file,
      offset: layout.offset, rows: layout.rows, words: flat,
      startHit: r2(flat[0].hit), endHit: r2(flat[flat.length - 1].hit),
      focusWordId: isFocus ? focusWord.id : null,
      block: layout.block,
    };
    phrases.push(phrase);
    themeCounts[pp.theme] = (themeCounts[pp.theme] || 0) + 1;
  }

  // Per-word shape finishes: every word gets its own letter silhouette.
  // Signature overrides are placed first so an earlier word cannot take the
  // finish reserved for ICE, VEINS, TRYING, SWEAR, MONEY and friends.
  for (const ph of phrases) {
    const pool = THEME_FINISHES[ph.theme] || ['clean'];
    const usedF = new Set();
    for (const w of ph.words) w.finish = null;
    // The focus word claims its signature finish first (CIRCLES drips, VEINS
    // cracks, TRYING burns), then every other override word claims its own.
    const ordered = [...ph.words].sort((a, b) => (b.role === 'focus' ? 1 : 0) - (a.role === 'focus' ? 1 : 0));
    for (const w of ordered) {
      const ov = FINISH_OVERRIDES[w.norm];
      if (ov && WORD_FINISHES[ov] && pool.includes(ov) && finishAllowed(ov, w) && !usedF.has(ov)) {
        w.finish = ov;
        usedF.add(ov);
      }
    }
    // The focus word then takes the boldest remaining finish in its theme pool
    // so the word the camera dives into always carries the strongest shape.
    const focusW = ph.words.find((w) => w.role === 'focus');
    if (focusW && !focusW.finish) {
      for (const f of pool) {
        if (!usedF.has(f) && finishAllowed(f, focusW)) { focusW.finish = f; usedF.add(f); break; }
      }
    }
    let prevF = null;
    for (let wi = 0; wi < ph.words.length; wi += 1) {
      const w = ph.words[wi];
      if (w.finish) { prevF = w.finish; continue; }
      const fin = pickFinish(ph.theme, w, wi, usedF, prevF);
      w.finish = fin;
      usedF.add(fin);
      prevF = fin;
    }
  }

  // Per-word motion effects: the focus word swipes or waves, hero words mix
  // the typography entrance with swipes and letter waves. Every scene gets at
  // least one wave word and at least one swipe word.
  {
    const focusW = phrases.flatMap((p) => p.words).find((w) => w.role === 'focus');
    const focusFx = (n % 5 === 0) ? 'wave' : (n % 2 === 0 ? 'swipe-lr' : 'swipe-rl');
    for (let pi = 0; pi < phrases.length; pi += 1) {
      const ph = phrases[pi];
      for (let wi = 0; wi < ph.words.length; wi += 1) {
        const w = ph.words[wi];
        if (w.role === 'focus') { w.fx = focusFx; continue; }
        if (style === 'KINETIC_GRID') {
          w.fx = (wi > 0 && (wi + pi + n) % 3 === 0) ? 'wave' : 'style';
        } else {
          const cycle = ['style', 'wave', 'swipe-lr', 'style', 'swipe-rl', 'wave'];
          w.fx = wi === 0 ? 'style' : cycle[(wi + pi * 2 + n) % cycle.length];
        }
      }
    }
    const allW = phrases.flatMap((p) => p.words);
    const heroW = allW.filter((w) => w.role !== 'focus');
    if (!allW.some((w) => w.fx === 'wave')) {
      const target = heroW.length ? heroW[heroW.length - 1] : focusW;
      target.fx = 'wave';
    }
    if (!allW.some((w) => w.fx === 'swipe-lr' || w.fx === 'swipe-rl')) {
      const target = heroW.find((w) => w.fx === 'style') || heroW[0] || focusW;
      target.fx = (n % 2 === 0) ? 'swipe-lr' : 'swipe-rl';
    }
  }

  // Recompute phrase blocks with the finish extents (icicles, flames, shards)
  // included, so the scene sheet picker knows the true footprint.
  for (const ph of phrases) {
    let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity;
    for (const w of ph.words) {
      const ext = WORD_FINISHES[w.finish].ext;
      minX = Math.min(minX, w.x - w.width / 2 - ext.l * w.size);
      maxX = Math.max(maxX, w.x + w.width / 2 + ext.r * w.size);
      minY = Math.min(minY, w.baseline - w.asc - ext.t * w.size);
      maxY = Math.max(maxY, w.baseline + w.desc + ext.b * w.size);
    }
    ph.block = { left: r2(minX), right: r2(maxX), top: r2(minY), bottom: r2(maxY), width: r2(maxX - minX), height: r2(maxY - minY) };
    if (Math.max(Math.abs(ph.block.left), Math.abs(ph.block.right)) > W / 2 - 20) fail(`scene ${n} phrase ${ph.id} block too wide after finishes (${ph.block.width}px)`);
    if (Math.max(Math.abs(ph.block.top), Math.abs(ph.block.bottom)) > H / 2 - 20) fail(`scene ${n} phrase ${ph.id} block too tall after finishes (${ph.block.height}px)`);
  }

  const focusPhrase = phrases[phrases.length - 1];
  const focusPhraseWords = focusPhrase.words;
  const focusObj = focusPhraseWords.find((w) => w.id === focusWord.id);

  // Camera dive timing.
  const zoomEnd = r2(end + 0.08);
  const lastHit = words[words.length - 1].hit;
  const focusHit = focusWord.hit;
  let zoomStart = Math.min(Math.max(focusHit + 0.18, lastHit - 0.22), zoomEnd - 0.48);
  zoomStart = Math.max(zoomStart, focusPhraseWords[0].hit + 0.30);
  if (zoomStart > zoomEnd - 0.40) zoomStart = zoomEnd - 0.40;
  zoomStart = r2(zoomStart);
  const zoomDur = r2(zoomEnd - zoomStart);
  if (zoomDur < 0.39 || zoomDur > 3.6) fail(`scene ${n} zoom duration ${zoomDur}s outside 0.40 to 3.6s`);
  const curve = zoomDur > 1.25 ? 'settle' : 'dive';
  const zoomEff = r2(zoom / (focusLayout.fit || 1));
  const camera = {
    move: cameraMove,
    description: CAMERA_META[cameraMove],
    zoom: zoomEff,
    stageSize: focusLayout.stageSize,
    finalSize: focusLayout.finalSize,
    finalWidth: focusLayout.finalWidth,
    finalHeight: focusLayout.finalHeight,
    widthFrac: focusLayout.widthFrac,
    heightFrac: focusLayout.heightFrac,
    zoomStart, zoomDur, zoomEnd, curve,
    anchor: { x: CX, y: CY },
    endDx: pose.dx, endDy: pose.dy, rotation: pose.rot,
  };
  if (camera.widthFrac < 0.70) fail(`scene ${n} focus word covers only ${(camera.widthFrac * 100).toFixed(1)}% of frame width`);
  if (camera.widthFrac > 0.86) fail(`scene ${n} focus word covers ${(camera.widthFrac * 100).toFixed(1)}% of frame width, above 86%`);
  if (camera.zoom < 2.0 || camera.zoom > 3.6) fail(`scene ${n} zoom ${camera.zoom}x outside 2.0 to 3.6x`);
  if (camera.finalHeight > H * 0.72) fail(`scene ${n} focus word too tall: ${camera.finalHeight.toFixed(0)}px`);

  const asset = packAsset(packId, clipFile, 'background-plate');
  const assets = asset ? [asset] : [];
  for (const ph of phrases) {
    const ta = themeAsset(ph.theme);
    if (ta && !assets.some((a) => a.file === ta.file)) assets.push(ta);
  }
  if (!assets.length) fail(`scene ${n} has no visual asset`);
  if (clipOffset + dur + 0.6 > 8.0) fail(`scene ${n} clip window ${clipOffset.toFixed(2)} + ${dur} + 0.6 exceeds 8s clip`);

  const sceneWords = words.map((w) => {
    const inFocus = w.id === focusWord.id;
    return { id: w.id, text: w.text, norm: w.norm, hit: w.hit, local: r2(w.hit - start), role: inFocus ? 'focus' : 'word' };
  });
  const keyHits = [{ word: focusWord.norm, local: r2(focusWord.hit - start), strength: 1 }];
  const phraseText = phrases.map((p) => p.rows.map((r) => r.words.map((w) => w.display).join(' ')).join(' / ')).join(' then ');
  const finishList = [...new Set(phrases.flatMap((p) => p.words.map((w) => w.finish)))].join(', ');
  const fxList = [...new Set(phrases.flatMap((p) => p.words.map((w) => w.fx)))].join(', ');
  const note = `Phrases ${phraseText} fill with ${phrases.map((p) => p.themeLabel.toLowerCase()).join(' then ')} art over the ${asset ? asset.label.toLowerCase() : 'clip'} clip. Word shapes vary per word (${finishList}) and word effects mix ${fxList}; the camera dives into ${focusObj.display}.`;

  const scene = {
    id: `s${String(n).padStart(2, '0')}`, index: n, kind: 'lyric', section: words[0].section, start, end, duration: dur,
    lyric: words.map((w) => w.text).join(' '),
    lines: [{ number: words[0].line, section: words[0].section, text: words.map((w) => w.text).join(' '), words: sceneWords }],
    words: sceneWords, phrases, focusWord: {
      id: focusObj.id, text: focusObj.text, display: focusObj.display, norm: focusObj.norm, hit: focusObj.hit,
      local: focusObj.local, font: focusObj.font, finish: focusObj.finish, fx: focusObj.fx,
      stageSize: camera.stageSize, finalSize: camera.finalSize,
      zoom: camera.zoom, widthFrac: camera.widthFrac, heightFrac: camera.heightFrac,
    }, wordCount: words.length,
    typography: {
      style, variant, font: TYPOGRAPHY_META[style].font, rule: TYPOGRAPHY_META[style].rule,
      assetPack: packId, heroFont: STYLE_FONTS[style].hero, focusFont: STYLE_FONTS[style].focus, companionFont: STYLE_FONTS[style].companion,
    },
    background: {
      kind: `${packId}/${clipFile.replace('.mp4', '')}`, pack: packId, plate: clipFile,
      clipId: asset ? asset.clipId : null, source: `assets/video/${packId}/${clipFile}`, label: asset ? asset.label : '', meaning: asset ? asset.meaning : '',
      offset: clipOffset, offsetFrames: Math.round(clipOffset * 60), clipDuration: 8, clipFps: 60,
      palette: pack.palette, grade: pack.grade, fx: 0.5, fy: 0.5,
    },
    camera,
    transitionIn, transitionOut: null,
    motion: { kind: motion, description: MOTION_META[motion] },
    assets, assetPrimary: asset ? asset.file : null, layout: `${style}:${variant}`,
    keyWords: [focusWord.norm], serifWords: [], beatCues: beatCues(start, end, keyHits), note,
  };
  scenes.push(scene);
  lastEnd = end;
  styleCounts[style] = (styleCounts[style] || 0) + 1;
  bgCounts[scene.background.kind] = (bgCounts[scene.background.kind] || 0) + 1;
  camCounts[cameraMove] = (camCounts[cameraMove] || 0) + 1;
  transCounts[transitionIn] = (transCounts[transitionIn] || 0) + 1;
  motionCounts[motion] = (motionCounts[motion] || 0) + 1;
  for (const a of assets) assetCounts[a.file] = (assetCounts[a.file] || 0) + 1;
  for (const ph of phrases) {
    for (const w of ph.words) {
      finishCounts[w.finish] = (finishCounts[w.finish] || 0) + 1;
      fxCounts[w.fx] = (fxCounts[w.fx] || 0) + 1;
    }
  }
}
if (Math.abs(lastEnd - LYRIC_END) > 0.011) fail(`lyric scenes end at ${lastEnd}, expected ${LYRIC_END}`);
if (used.size !== allWords.length) fail(`word coverage ${used.size}/${allWords.length}`);

const outro = {
  id: 'outro', index: scenes.length, kind: 'outro', section: 'outro', start: LYRIC_END, end: SONG_END, duration: r2(SONG_END - LYRIC_END),
  lyric: null, lines: [], words: [], phrases: [], focusWord: null, wordCount: 0,
  typography: {
    style: 'UI_OVERLAY', variant: 'outro-cinema', font: 'Anton + InstrumentSerifItalic', assetPack: 'mixed',
    rule: 'Closing montage of calm moving plates. The title ICE IN MY VEINS, filled with ice vein art, dives to fill the frame, ARTAN sits below, then fade to black.',
  },
  background: {
    kind: 'outro-montage', pack: 'mixed', plate: null, source: null, label: 'Outro montage',
    meaning: 'Glass shatter, icebergs, starry night and gin over ice play in sequence, graded dark and soft.',
    palette: PACKS.glass.palette, grade: PACKS.glass.grade,
    phases: [
      { id: 'a', clipId: 'glass-glass-shatter', file: 'assets/video/glass/glass-shatter.mp4', inA: 0, inB: 0.01, outA: 4.4, outB: 5.2, offsetFrames: 60 },
      { id: 'b', clipId: 'brutal-icebergs', file: 'assets/video/brutal/icebergs.mp4', inA: 4.4, inB: 5.2, outA: 9.8, outB: 10.6, offsetFrames: 0 },
      { id: 'c', clipId: 'editorial-starry-night', file: 'assets/video/editorial/starry-night.mp4', inA: 9.8, inB: 10.6, outA: 15.4, outB: 16.2, offsetFrames: 0 },
      { id: 'd', clipId: 'glass-gin-ice', file: 'assets/video/glass/gin-ice.mp4', inA: 15.4, inB: 16.2, outA: 99, outB: 100, offsetFrames: 0 },
    ],
  },
  camera: { move: 'pull-back', description: 'Slow drift and image filled title dive across four calm moving clips, then fade to black.' },
  transitionIn: OUTRO_TRANSITION_IN, transitionOut: 'fade-to-black',
  assets: [packAsset('glass', 'glass-shatter.mp4'), packAsset('brutal', 'icebergs.mp4'), packAsset('editorial', 'starry-night.mp4'), packAsset('glass', 'gin-ice.mp4'), themeAsset('ice-veins')],
  assetPrimary: 'assets/video/glass/glass-shatter.mp4', layout: 'OUTRO:cinema', keyWords: [], serifWords: [],
  beatCues: beatCues(LYRIC_END, SONG_END, []),
  note: 'Closing montage. Glass shatter, icebergs, starry night and gin over ice play in sequence. ICE IN MY VEINS, filled with ice vein art, dives from a seed to fill the frame, ARTAN sits below, then fade to black. No credits wall, no corner text.',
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
{
  const dock = intro.dock;
  if (!dock) fail('intro missing dock config');
  if (typeof dock.label !== 'string' || !dock.label.trim() || dock.label.length > 12) fail('intro dock label must be 1 to 12 characters');
  for (const key of ['inStart', 'inEnd', 'progressStart', 'progressEnd', 'outStart', 'outEnd']) {
    if (!Number.isFinite(dock[key])) fail(`intro dock ${key} must be a number`);
  }
  if (!(0 <= dock.inStart && dock.inStart < dock.inEnd && dock.inEnd <= INTRO_END)) fail('intro dock fade in window is invalid');
  if (!(dock.inStart <= dock.progressStart && dock.progressStart < dock.progressEnd)) fail('intro dock progress window is invalid');
  if (!(dock.progressEnd <= dock.outStart && dock.outStart < dock.outEnd)) fail('intro dock fade out must follow the progress fill');
  if (!(intro.titleIn > 0 && intro.titleIn < INTRO_END)) fail('intro titleIn must sit inside the intro');
  if (!(intro.titleIn + 0.15 < 11.35)) fail('intro title must come up before the title dive window');
  if (!(dock.outEnd <= intro.titleIn)) fail('intro dock must fade out before the title comes up');
  const layout = dock.layout || {};
  for (const key of ['width', 'height', 'bottomMargin', 'pad', 'radius']) {
    if (!Number.isFinite(layout[key])) fail(`intro dock layout ${key} must be a number`);
  }
  if (!(layout.width >= 480 && layout.width <= W - 120)) fail('intro dock width must leave at least 60 px on each side');
  if (!(layout.height >= 80 && layout.height <= 160)) fail('intro dock height must be 80 to 160 px');
  // Keep the bar clear of the bottom edge so it can never be cut off.
  if (layout.bottomMargin < 150) fail('intro dock bottomMargin must be at least 150 px');
  const dockTop = H - layout.bottomMargin - layout.height;
  if (dockTop < 400) fail('intro dock must stay in the lower part of the frame');
  if (!(layout.pad >= 24 && layout.pad <= layout.width / 4)) fail('intro dock pad is out of range');
  if (!(layout.radius >= 12 && layout.radius <= layout.height / 2)) fail('intro dock radius is out of range');
  const roles = ['frost', 'snow', 'crystal'];
  const assetsCfg = dock.assets || {};
  if (Object.keys(assetsCfg).length !== roles.length) fail('intro dock needs exactly 3 frost assets');
  for (const role of roles) {
    const rel = assetsCfg[role];
    if (typeof rel !== 'string' || !rel.startsWith('assets/dock/')) fail(`intro dock asset ${role} must live in assets/dock/`);
    if (!fs.existsSync(path.join(ROOT, rel))) fail(`missing intro dock asset ${role}: ${rel}`);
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
    if (!s.assets.every((a) => a.role === 'word-art' || a.pack === s.typography.assetPack)) fail(`${s.id} uses a clip outside its typography pack`);
    if (!s.transitionIn || !TRANSITION_META[s.transitionIn]) fail(`${s.id} bad transitionIn`);
    if (!s.focusWord) fail(`${s.id} has no focus word`);
    if (s.phrases.length > 3) fail(`${s.id} has too many phrases`);
    for (const ph of s.phrases) {
      if (ph.words.length < 2 && s.phrases.length === 1) fail(`${s.id} single phrase has only one word`);
      if (ph.words.length > 10) fail(`${s.id} phrase ${ph.id} has too many words`);
      for (const w of ph.words) {
        if (!WORD_FINISHES[w.finish]) fail(`${s.id} word ${w.display} has unknown finish ${w.finish}`);
        if (!WORD_EFFECTS[w.fx]) fail(`${s.id} word ${w.display} has unknown effect ${w.fx}`);
      }
    }
    if (!s.phrases.some((p) => p.words.some((w) => w.fx === 'wave'))) fail(`${s.id} has no wave word`);
    if (!s.phrases.some((p) => p.words.some((w) => w.fx === 'swipe-lr' || w.fx === 'swipe-rl'))) fail(`${s.id} has no swipe word`);
    const noteUpper = s.note.toUpperCase();
    const focusLetters = s.focusWord.display.toUpperCase().replace(/[^A-Z']/g, '');
    if (!new RegExp(`(^|[^A-Z])${focusLetters.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Z]|$)`).test(noteUpper)) fail(`scene ${s.index} note does not mention its focus word ${s.focusWord.display}`);
  }
}
for (const st of STYLE_CYCLE) if (!styleCounts[st]) fail(`style missing: ${st}`);
for (const f of Object.keys(WORD_FINISHES)) if (!finishCounts[f]) fail(`word finish missing: ${f}`);
if (!fxCounts.wave) fail('word effect missing: wave');
if (!fxCounts['swipe-lr']) fail('word effect missing: swipe-lr');
if (!fxCounts['swipe-rl']) fail('word effect missing: swipe-rl');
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
  version: 'storyboard-v5',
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
    sceneLength: 'Lyric scenes are 1.7 to 4.5 seconds. Intro is a cold open montage with a raised frosted loading bar that fades when the title arrives; outro is the title end scene.',
    noAdjacentRepeats: ['typographyStyle', 'layoutVariant', 'cameraMove', 'primaryAsset', 'backgroundPlate', 'transitionIn', 'motion'],
    uniqueSceneCombination: 'style + variant + plate + camera + transitionIn + motion is unique for every lyric scene.',
    everyLyricSceneHasVisualAsset: true,
    separateAssetsPerFont: 'Each typography system owns a dedicated clip pack. Every lyric scene uses only clips from its own pack, and each clip is chosen to match the lyric.',
    calmBackgrounds: 'Every background is a real 60 fps stock video clip, graded dark, desaturated and soft. No neon, no bokeh circles, no fireworks and no vortex rings.',
    multiWordPhrases: 'Every scene shows multi word phrases. Words land one by one on their lyric hits and stay on screen together. No single word scenes, no corner labels, no HUD.',
    customWordImages: 'Every phrase fills its letter shapes with a custom image chosen to match the lyric (ice veins, frost, flames, cash engraving, telephone, velvet, storm, stars and more). The image drifts, zooms and sweeps a sheen inside the letters while the phrase is on screen.',
    perWordFinishes: 'Every word gets its own letter shape finish chosen for its theme and varied across the phrase: icicle, chipped, cracked, dripping, snow capped, flame edged, splintered, glitch cut or clean. ICE is an icicle word, VEINS is cracked, TRYING burns with flame tongues, SWEAR drips gold and MONEY is chipped.',
    wordEffects: 'Beyond the camera dive, words swipe in from the left or right with ghost trails, a speed streak and a left to right fill wipe, or pulse in a letter scale wave (small, small, big, big, small, small). Other words use their typography entrance. Every scene has at least one wave word and one swipe word.',
    wordAnimation: 'Words slam, rise, snap from outline to image fill, pop with a glass sheen, swipe across the frame or wave letter by letter. Each word keeps drifting, breathing and pulsing with the beat while it is on screen.',
    focusZoom: 'Every lyric scene ends with a camera dive into the focus word inside its phrase. The focus word grows 2.2x to 3.0x and fills 70% to 84% of the frame width.',
    beatReactive: 'Renderer adds a small scale punch and a faint cool split on strong hits and bar downbeats.',
    lyricScenesCount: lyricScenes.length,
    totalScenesCount: scenes.length,
    totalWords: allWords.length,
    totalPhrases: lyricScenes.reduce((a, s) => a + s.phrases.length, 0),
  },
  distribution: { typography: styleCounts, background: bgCounts, camera: camCounts, transitionIn: transCounts, motion: motionCounts, assets: assetCounts, wordThemes: themeCounts, wordFinishes: finishCounts, wordEffects: fxCounts },
  typographyStyles: TYPOGRAPHY_META,
  wordThemes: Object.fromEntries(Object.entries(WORD_THEMES).map(([id, t]) => [id, { label: t.label, file: t.file, meaning: t.meaning }])),
  wordFinishes: Object.fromEntries(Object.entries(WORD_FINISHES).map(([id, f]) => [id, { label: f.label, meaning: f.meaning, ext: f.ext || null }])),
  wordEffects: WORD_EFFECTS,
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
lines.push(`${storyboard.project} | STORYBOARD v5 | ${lyricScenes.length} lyric scenes + intro + outro | ${allWords.length} words | ${storyboard.rules.totalPhrases} phrases`);
lines.push(`Timeline ${LYRIC_START.toFixed(2)}s to ${LYRIC_END.toFixed(2)}s | ${BPM} BPM | 60 fps | 1920x1080`);
lines.push('Text rule: multi word phrases build word by word. Every phrase is filled with a custom lyric matched image. Every word has its own shape finish and motion effect. The intro adds only a raised frosted loading bar with frost assets that fades when the title comes up. No corner labels, no HUD, no icons.');
lines.push('');
lines.push(`${pad('#', 4)} ${pad('TIME', 13)} ${pad('DUR', 5)} ${pad('TYPE / VARIANT', 34)} ${pad('PACK / PLATE', 30)} ${pad('CAMERA', 17)} ${pad('TRANSITION IN', 19)} ${pad('MOTION', 8)} ${pad('FOCUS WORD', 16)} ZOOM / COVER`);
lines.push('-'.repeat(196));
for (const s of scenes) {
  if (s.kind === 'lyric') {
    const typo = `${s.typography.style}/${s.typography.variant}`;
    const bg = `${s.typography.assetPack}/${s.background.plate.replace('.mp4', '')}`;
    const fw = `${s.focusWord.display.toUpperCase()} @${s.focusWord.hit.toFixed(2)}`;
    const zoom = `${s.camera.zoom.toFixed(1)}x / ${(s.camera.widthFrac * 100).toFixed(0)}%W ${(s.camera.heightFrac * 100).toFixed(0)}%H`;
    lines.push(`${pad(s.index, 4)} ${pad(`${s.start.toFixed(2)}-${s.end.toFixed(2)}`, 13)} ${pad(s.duration.toFixed(2), 5)} ${pad(typo, 34)} ${pad(bg, 30)} ${pad(s.camera.move, 17)} ${pad(s.transitionIn, 19)} ${pad(s.motion.kind, 8)} ${pad(fw, 16)} ${zoom}`);
    for (const ph of s.phrases) {
      lines.push(`     ${ph.kind === 'focus' ? 'FOCUS' : 'HERO '} [${ph.theme}] ${ph.rows.map((r) => r.words.map((w) => w.display).join(' ')).join(' / ')}`);
      lines.push(`           shapes: ${ph.words.map((w) => `${w.display}=${w.finish}`).join(', ')}`);
      lines.push(`           effects: ${ph.words.map((w) => `${w.display}=${w.fx}`).join(', ')}`);
    }
    lines.push(`     note: ${s.note}`);
  } else {
    lines.push(`${pad(s.id, 4)} ${pad(`${s.start.toFixed(2)}-${s.end.toFixed(2)}`, 13)} ${pad(s.duration.toFixed(2), 5)} ${pad(`${s.typography.style}/${s.typography.variant}`, 34)} ${pad(s.background.kind, 30)} ${pad(s.camera.move, 17)} ${pad(s.transitionIn || 'START', 19)} ${pad('-', 8)} ${pad('-', 16)} -`);
    lines.push(`     note: ${s.note}`);
  }
}
lines.push('');
lines.push(`VALIDATION PASS: ${lyricScenes.length} lyric scenes, ${allWords.length} words covered once, ${storyboard.rules.totalPhrases} phrases, durations ${Math.min(...lyricScenes.map((s) => s.duration)).toFixed(2)}-${Math.max(...lyricScenes.map((s) => s.duration)).toFixed(2)}s.`);
lines.push(`Focus dives: zoom ${Math.min(...lyricScenes.map((s) => s.camera.zoom)).toFixed(1)}x to ${Math.max(...lyricScenes.map((s) => s.camera.zoom)).toFixed(1)}x, final word width ${(Math.min(...lyricScenes.map((s) => s.camera.widthFrac)) * 100).toFixed(0)}% to ${(Math.max(...lyricScenes.map((s) => s.camera.widthFrac)) * 100).toFixed(0)}% of frame.`);
lines.push(`Styles: ${Object.entries(styleCounts).map(([k, v]) => `${k} ${v}`).join(', ')}`);
lines.push(`Word art themes: ${Object.entries(themeCounts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
lines.push(`Word finishes: ${Object.entries(finishCounts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
lines.push(`Word effects: ${Object.entries(fxCounts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
lines.push(`Video plates: ${Object.keys(assetCounts).filter((k) => k.endsWith('.mp4')).length} distinct 60 fps clips across ${Object.values(assetCounts).reduce((a, b) => a + b, 0)} placements.`);
lines.push(`Cameras: ${Object.entries(camCounts).map(([k, v]) => `${k} ${v}`).join(', ')}`);
lines.push(`Transitions in: ${Object.entries(transCounts).sort().map(([k, v]) => `${k} ${v}`).join(', ')}`);
lines.push(`Motion: ${Object.entries(motionCounts).sort().map(([k, v]) => `${k} ${v}`).join(', ')}`);
const print = lines.join('\n');
fs.mkdirSync(path.join(ROOT, 'media'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'media/storyboard-table.txt'), `${print}\n`);
console.log(print);
console.log(`\nWrote storyboard.json (${fs.statSync(path.join(ROOT, 'storyboard.json')).size} bytes)`);
