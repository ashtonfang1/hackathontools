// Validates the five calm motion packs, the custom word art themes and the
// intro dock frost assets, writes assets/manifest.json, and builds two overview sheets:
//   media/story-assets-sheet.jpg  three frames per clip, one row per pack
//   media/wordart-sheet.jpg       every custom word art image with its name
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import { PACKS, PACK_ORDER } from './asset-packs.mjs';
import { WORD_THEMES, WORD_FINISHES } from './word-themes.mjs';
import { registerStoryFonts, metrics } from '../src/story-util.mjs';
import { setCanvasFactory, drawTitleArt } from '../src/story-type.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
registerStoryFonts(ROOT);
const FFMPEG = typeof ffmpegPath === 'string' ? ffmpegPath : ffmpegPath.path;
const missing = [];
const manifest = { packs: {}, video: { fps: 60, width: 1920, height: 1080, clipDuration: 8, clips: [] }, wordart: [], wordFinishes: [], dock: [] };
const DOCK_ASSETS = [
  { id: 'dock-frost', file: 'assets/dock/frost-ferns.png', label: 'Dock frost ferns', meaning: 'Feathery frost dendrites that creep in from the top and side edges of the loading bar, with nothing hanging below.' },
  { id: 'dock-snow', file: 'assets/dock/snow-drift.png', label: 'Dock snow drift', meaning: 'Soft snow drift that rests along the top rim of the loading bar.' },
  { id: 'dock-crystal', file: 'assets/dock/ice-crystal.png', label: 'Dock ice crystal', meaning: 'High detail six fold ice crystal that sits on the glass rim and corners of the loading bar.' },
];

for (const id of PACK_ORDER) {
  const pack = PACKS[id];
  const plates = [];
  for (const p of pack.plates) {
    const rel = `assets/video/${id}/${p.file}`;
    if (!fs.existsSync(path.join(ROOT, rel))) { missing.push(rel); continue; }
    const entry = {
      file: rel, clipId: p.clipId, label: p.label, meaning: p.meaning,
      source: 'Mixkit', sourceId: p.sourceId, license: p.license,
      duration: 8, fps: 60, width: 1920, height: 1080,
    };
    plates.push(entry);
    manifest.video.clips.push({ ...entry, pack: id });
  }
  manifest.packs[id] = { label: pack.label, style: pack.style, rule: pack.rule, plates };
}
for (const [theme, t] of Object.entries(WORD_THEMES)) {
  if (!fs.existsSync(path.join(ROOT, t.file))) { missing.push(t.file); continue; }
  manifest.wordart.push({ theme, file: t.file, label: t.label, meaning: t.meaning });
}
for (const [id, f] of Object.entries(WORD_FINISHES)) {
  manifest.wordFinishes.push({ finish: id, label: f.label, meaning: f.meaning, ext: f.ext || null });
}
for (const a of DOCK_ASSETS) {
  if (!fs.existsSync(path.join(ROOT, a.file))) { missing.push(a.file); continue; }
  manifest.dock.push(a);
}
if (missing.length) {
  console.error('MISSING ASSETS:');
  for (const m of missing) console.error(' -', m);
  process.exit(1);
}
fs.writeFileSync(path.join(ROOT, 'assets/manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`manifest: ${PACK_ORDER.length} packs, ${manifest.video.clips.length} 60 fps clips, ${manifest.wordart.length} word art themes, ${manifest.wordFinishes.length} word finishes, ${manifest.dock.length} dock assets`);

// Overview sheet: one row per typography pack, three frames per clip.
// Column count comes from the largest pack so no clip is cut off.
const cols = Math.max(...PACK_ORDER.map((id) => PACKS[id].plates.length));
const fw = 240; const fh = 135; const fgap = 4; const cellW = fw * 3 + fgap * 2;
const pad = 12; const titleH = 48; const cap = 30; const rowGap = 10;
const rowW = cols * (cellW + pad) + pad;
const rowH = titleH + fh + cap + rowGap;
const sheet = createCanvas(rowW, PACK_ORDER.length * rowH + pad);
const sx = sheet.getContext('2d');
sx.fillStyle = '#06101c';
sx.fillRect(0, 0, sheet.width, sheet.height);
const frameDir = '/tmp/sheetframes';
fs.mkdirSync(frameDir, { recursive: true });
for (let r = 0; r < PACK_ORDER.length; r += 1) {
  const id = PACK_ORDER[r];
  const pack = PACKS[id];
  const y0 = pad + r * rowH;
  sx.fillStyle = '#9fe8ff';
  sx.font = '400 27px PoppinsBold';
  sx.fillText(`${pack.label}  /  ${pack.style}  /  calm 60 fps motion pack  /  assets/video/${id}/`, pad + 4, y0 + 33);
  for (let c = 0; c < pack.plates.length; c += 1) {
    const p = pack.plates[c];
    const x = pad + c * (cellW + pad);
    const y = y0 + titleH;
    for (let k = 0; k < 3; k += 1) {
      const t = [1.0, 4.0, 7.0][k];
      const out = path.join(frameDir, `${p.clipId}-${k}.jpg`);
      if (!fs.existsSync(out)) {
        spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-ss', String(t), '-i', path.join(ROOT, `assets/video/${id}/${p.file}`), '-frames:v', '1', '-vf', `scale=${fw}:${fh}:force_original_aspect_ratio=increase,crop=${fw}:${fh}`, out]);
      }
      try {
        const img = await loadImage(out);
        sx.drawImage(img, x + k * (fw + fgap), y, fw, fh);
      } catch {
        sx.fillStyle = '#223'; sx.fillRect(x + k * (fw + fgap), y, fw, fh);
      }
    }
    sx.fillStyle = '#06101c';
    sx.fillRect(x, y + fh, cellW, cap);
    sx.fillStyle = '#dff6ff';
    sx.font = '400 17px PoppinsMedium';
    sx.fillText(`${p.file}  -  ${p.label}  -  Mixkit ${p.sourceId}`, x + 4, y + fh + 21);
  }
}
const sheetPath = path.join(ROOT, 'media/story-assets-sheet.jpg');
fs.mkdirSync(path.dirname(sheetPath), { recursive: true });
fs.writeFileSync(sheetPath, sheet.toBuffer('image/jpeg', 84));
console.log(`sheet: ${path.relative(ROOT, sheetPath)} (${sheet.width}x${sheet.height})`);

// Word art sheet: every custom image with its theme name.
const themes = Object.entries(WORD_THEMES);
const tw = 384; const th = 256; const tcols = 4; const trows = Math.ceil(themes.length / tcols);
const wsheet = createCanvas(tcols * (tw + 10) + 10, 70 + trows * (th + 34) + 10);
const wx = wsheet.getContext('2d');
wx.fillStyle = '#06101c';
wx.fillRect(0, 0, wsheet.width, wsheet.height);
wx.fillStyle = '#eaf9ff';
  wx.font = '400 29px PoppinsBold';
  wx.fillText('Custom word art library  /  each lyric phrase fills its letters with one of these 20 images', 16, 42);
for (let i = 0; i < themes.length; i += 1) {
  const [id, t] = themes[i];
  const img = await loadImage(path.join(ROOT, t.file));
  const col = i % tcols; const row = Math.floor(i / tcols);
  const x = 10 + col * (tw + 10); const y = 70 + row * (th + 34);
  wx.drawImage(img, x, y, tw, th);
  wx.fillStyle = '#dff6ff';
  wx.font = '400 18px PoppinsBold';
  wx.fillText(`${id}  -  ${t.label}`, x + 2, y + th + 23);
}
const wsheetPath = path.join(ROOT, 'media/wordart-sheet.jpg');
fs.writeFileSync(wsheetPath, wsheet.toBuffer('image/jpeg', 84));
console.log(`sheet: ${path.relative(ROOT, wsheetPath)} (${wsheet.width}x${wsheet.height})`);

// Word finishes sheet: each letter shape finish rendered with the real lyric
// art engine so the icicle word, chipped word, cracked word and friends can be
// compared at a glance.
setCanvasFactory(createCanvas);
const themeImages = new Map();
for (const [id, t] of Object.entries(WORD_THEMES)) {
  themeImages.set(id, await loadImage(path.join(ROOT, t.file)));
}
const finishSamples = [
  { finish: 'icicle', text: 'ICE', theme: 'ice-veins' },
  { finish: 'chipped', text: 'GOT', theme: 'ice-veins' },
  { finish: 'cracked', text: 'VEINS', theme: 'ice-veins' },
  { finish: 'dripping', text: 'CIRCLES', theme: 'ripples' },
  { finish: 'snowcap', text: 'COLD', theme: 'snowpines' },
  { finish: 'flame', text: 'TRYING', theme: 'flames' },
  { finish: 'splinter', text: 'LYING', theme: 'shatter' },
  { finish: 'glitch', text: 'TELEPHONE', theme: 'phone' },
  { finish: 'clean', text: 'FINE', theme: 'frost' },
];
const finCols = 3; const finRows = Math.ceil(finishSamples.length / finCols);
const finCellW = 600; const finCellH = 300; const finHead = 82; const finGap = 12;
const fsheet = createCanvas(finCols * (finCellW + finGap) + finGap, finHead + finRows * (finCellH + finGap) + finGap);
const fx = fsheet.getContext('2d');
fx.fillStyle = '#06101c';
fx.fillRect(0, 0, fsheet.width, fsheet.height);
fx.fillStyle = '#eaf9ff';
fx.font = '400 30px PoppinsBold';
fx.fillText('Word shape finishes  /  each word gets its own letter silhouette', 18, 42);
fx.fillStyle = '#9fe8ff';
fx.font = '400 17px PoppinsMedium';
fx.fillText('Rendered with the real lyric word art engine. Icons here show one example word per finish.', 18, 68);
const fenv = { assets: { themes: themeImages }, artCache: new Map(), t: 0 };
for (let i = 0; i < finishSamples.length; i += 1) {
  const s = finishSamples[i];
  const col = i % finCols; const row = Math.floor(i / finCols);
  const x = finGap + col * (finCellW + finGap); const y = finHead + row * (finCellH + finGap);
  const g = fx.createLinearGradient(x, y, x, y + finCellH);
  g.addColorStop(0, '#0b1b2c');
  g.addColorStop(1, '#050c16');
  fx.fillStyle = g;
  fx.fillRect(x, y, finCellW, finCellH);
  fx.strokeStyle = 'rgba(159,232,255,0.22)';
  fx.lineWidth = 2;
  fx.strokeRect(x + 1, y + 1, finCellW - 2, finCellH - 2);
  const mm = metrics(fx, 'Anton', s.text);
  const size = Math.min(104, (finCellW - 80) / (mm.w / 100));
  fenv.t = 0.9 + i * 0.55;
  drawTitleArt(fx, fenv, {
    text: s.text, font: 'Anton', size, x: x + finCellW / 2, y: y + 148, theme: s.theme,
    finish: s.finish, artScale: 1.7, pulse: 0.2, strong: 0,
  });
  fx.fillStyle = '#eaf9ff';
  fx.font = '400 22px PoppinsBold';
  fx.fillText(`${s.finish}  /  ${WORD_FINISHES[s.finish].label}`, x + 16, y + finCellH - 42);
  fx.fillStyle = '#a9c8dc';
  fx.font = '400 14px PoppinsRegular';
  fx.fillText(WORD_FINISHES[s.finish].meaning, x + 16, y + finCellH - 18);
}
const fsheetPath = path.join(ROOT, 'media/word-finishes-sheet.jpg');
fs.writeFileSync(fsheetPath, fsheet.toBuffer('image/jpeg', 86));
console.log(`sheet: ${path.relative(ROOT, fsheetPath)} (${fsheet.width}x${fsheet.height})`);
