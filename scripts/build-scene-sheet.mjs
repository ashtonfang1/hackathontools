// Builds media/scene-sheet.jpg: one focus phrase frame per lyric scene taken
// from the rendered master, so all 41 scenes can be reviewed at a glance.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import { registerStoryFonts, W as FW, H as FH } from '../src/story-util.mjs';
import { settleTime } from '../src/story-type.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
registerStoryFonts(ROOT);
const FFMPEG = typeof ffmpegPath === 'string' ? ffmpegPath : ffmpegPath.path;
const masterArg = process.argv.indexOf('--master');
let masterRel = 'ice-in-my-veins-lyric-video.mp4';
if (masterArg >= 0) {
  masterRel = process.argv[masterArg + 1];
  if (!masterRel || masterRel.startsWith('--')) {
    console.error('--master needs a file path.');
    process.exit(1);
  }
}
const MASTER = path.resolve(ROOT, masterRel);
if (!fs.existsSync(MASTER)) {
  console.error(`missing master ${MASTER}. Render it first with npm run render:chunk.`);
  process.exit(1);
}

const sb = JSON.parse(fs.readFileSync(path.join(ROOT, 'storyboard.json'), 'utf8'));
const lyric = sb.scenes.filter((s) => s.kind === 'lyric');

const ENTER = { BRUTAL_STACK: 0.22, EDITORIAL_MIX: 0.30, OUTLINE_FILL: 0.26, UI_OVERLAY: 0.28, KINETIC_GRID: 0.26 };
const easeP = (curve, z) => {
  const x = Math.max(0, Math.min(1, z));
  return curve === 'settle' ? 1 - Math.pow(1 - x, 3) : (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
};

// Pick the latest frame of the focus phrase where the phrase block still sits
// inside the frame. This shows every word that has landed, as far into the
// phrase build as the frame allows.
const picks = [];
for (const s of lyric) {
  const focus = s.phrases.find((p) => p.kind === 'focus') || s.phrases[s.phrases.length - 1];
  const zoomEnd = s.camera.zoomStart + s.camera.zoomDur;
  const fw = focus.words.find((w) => w.role === 'focus');
  const lo0 = Math.max(s.camera.zoomStart + 0.05, focus.startHit + 0.25, s.start + 0.08);
  const tFull = focus.endHit + (ENTER[s.typography.style] || 0.26) + 0.05;
  const hi0 = Math.min(tFull, zoomEnd - 0.06, s.end - 0.05);
  // Time when the focus word itself has fully landed, from the same helper the
  // renderer uses for wave, style and compressed swipe timings.
  const settle = fw ? settleTime(fw, s.typography.style, s.end) : (ENTER[s.typography.style] || 0.26);
  const tShown = Math.min(Math.max(fw ? fw.hit + settle + 0.02 : focus.endHit + settle, lo0), s.end - 0.03);
  const fits = (tt) => {
    const pe = easeP(s.camera.curve, (tt - s.camera.zoomStart) / s.camera.zoomDur);
    const camS = (1 + (s.camera.zoom - 1) * pe) * (1 + 0.07 * (1 - pe));
    const b = focus.block || { left: -400, right: 400, top: -200, bottom: 200 };
    // Wave focus words scale letters up to 1.28x, so leave room for the peak.
    const wv = fw && fw.fx === 'wave' ? 1.14 : 1;
    return Math.max(Math.abs(b.left), Math.abs(b.right)) * camS * wv <= FW / 2 - 70
      && Math.max(Math.abs(b.top), Math.abs(b.bottom)) * camS * wv <= FH / 2 - 60;
  };
  let t = hi0;
  if (!fits(hi0)) {
    let lo = lo0; let hi = hi0;
    for (let k = 0; k < 18; k += 1) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) lo = mid; else hi = mid;
    }
    t = lo;
  }
  // Never take the sheet frame before the focus word has landed, even if the
  // rest of the phrase spills past the zoomed frame at that moment.
  if (t < tShown) t = tShown;
  picks.push({ s, t, focus });
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scene-sheet-'));
const cols = 7; const fw = 480; const fh = 270; const pad = 10; const labelH = 30; const head = 78;
const rows = Math.ceil(picks.length / cols);
const sheet = createCanvas(cols * (fw + pad) + pad, head + rows * (fh + labelH + pad) + pad);
const sx = sheet.getContext('2d');
sx.fillStyle = '#06101c';
sx.fillRect(0, 0, sheet.width, sheet.height);
sx.fillStyle = '#eaf9ff';
sx.font = '400 34px PoppinsBold';
sx.fillText('ARTAN - Ice in My Veins  /  41 lyric scenes  /  60 fps', pad + 4, 44);
sx.fillStyle = '#9fe8ff';
sx.font = '400 18px PoppinsMedium';
sx.fillText('One focus phrase frame per scene from the rendered master. Multi word phrases, per-word shape finishes, swipe and letter wave effects, calm lyric matched clips.', pad + 4, 68);

try {
  for (let i = 0; i < picks.length; i += 1) {
    const { s, t, focus } = picks[i];
    const out = path.join(tmp, `s${String(s.index).padStart(2, '0')}.jpg`);
    const grab = spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-ss', t.toFixed(3), '-i', MASTER, '-frames:v', '1', '-vf', `scale=${fw}:${fh}`, out]);
    if (grab.status !== 0) {
      console.error(`ffmpeg frame grab failed for scene ${s.index}: ${String(grab.stderr || '').trim()}`);
      process.exit(1);
    }
    const img = await loadImage(out);
    const col = i % cols; const row = Math.floor(i / cols);
    const x = pad + col * (fw + pad); const y = head + row * (fh + labelH + pad);
    sx.drawImage(img, x, y, fw, fh);
    sx.fillStyle = '#9fe8ff';
    sx.font = '400 13px PoppinsSemiBold';
    sx.fillText(`${String(s.index).padStart(2, '0')}  ${s.typography.style} / ${s.typography.variant}  ${s.background.plate.replace('.mp4', '')}  [${focus.theme}]`, x + 2, y + fh + 19);
  }

  const outPath = path.join(ROOT, 'media/scene-sheet.jpg');
  fs.writeFileSync(outPath, sheet.toBuffer('image/jpeg', 84));
  console.log(`scene sheet: ${path.relative(ROOT, outPath)} (${sheet.width}x${sheet.height}, ${picks.length} scenes)`);
  console.log(`picked times: ${picks.map((p) => p.t.toFixed(2)).join(', ')}`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
