// Builds media/scene-sheet.jpg: one key word frame per lyric scene taken from
// the rendered master, so all 41 scenes can be reviewed at a glance.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import { TRANSITION_DURATION } from './asset-packs.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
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
const MASTER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', masterRel);
if (!fs.existsSync(MASTER)) {
  console.error(`missing master ${MASTER}. Render it first with npm run render:chunk.`);
  process.exit(1);
}

const sb = JSON.parse(fs.readFileSync(path.join(ROOT, 'storyboard.json'), 'utf8'));
const lyric = sb.scenes.filter((s) => s.kind === 'lyric');

// Pick the hero word with the longest clean window after the transition and
// before the dive. If no hero word has a clean window, show the focus word
// during its dive instead.
const picks = [];
for (const s of lyric) {
  const transEnd = s.start + (TRANSITION_DURATION[s.transitionIn] ?? 0.42);
  let best = null;
  for (let i = 0; i < s.heroWords.length; i += 1) {
    const h = s.heroWords[i];
    const next = s.heroWords[i + 1] ? s.heroWords[i + 1].hit : s.focusWord.hit;
    const letters = h.text.replace(/[^A-Za-z]/g, '').length;
    const settle = s.typography.style === 'KINETIC_GRID' ? 0.3 + 0.025 * letters : 0.28;
    const a = Math.max(h.hit + settle, transEnd + 0.06);
    const b = Math.min(next - 0.08, s.camera.zoomStart - 0.02, s.end - 0.06);
    if (b - a >= 0.03 && (!best || b - a > best.span)) best = { t: a + Math.min(0.06, (b - a) * 0.3), span: b - a };
  }
  let t;
  if (best) t = best.t;
  else if (s.camera.curve === 'settle') t = Math.min(s.camera.zoomStart + 0.6, s.end - 0.1);
  else t = Math.min(s.camera.zoomEnd - 0.12, s.end - 0.04);
  t = Math.max(t, s.start + 0.06);
  picks.push({ s, t });
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scene-sheet-'));
const cols = 7; const fw = 480; const fh = 270; const pad = 10; const labelH = 30; const head = 76;
const rows = Math.ceil(picks.length / cols);
const sheet = createCanvas(cols * (fw + pad) + pad, head + rows * (fh + labelH + pad) + pad);
const sx = sheet.getContext('2d');
sx.fillStyle = '#06101c';
sx.fillRect(0, 0, sheet.width, sheet.height);
sx.fillStyle = '#eaf9ff';
sx.font = '700 34px sans-serif';
sx.fillText('ARTAN - Ice in My Veins  /  41 lyric scenes  /  60 fps', pad + 4, 44);
sx.fillStyle = '#9fe8ff';
sx.font = '18px sans-serif';
sx.fillText('One key word frame per scene from the rendered master. Typography, clip, camera and transition rotate on every scene.', pad + 4, 68);

try {
  for (let i = 0; i < picks.length; i += 1) {
    const { s, t } = picks[i];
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
    sx.font = '700 16px sans-serif';
    sx.fillText(`${String(s.index).padStart(2, '0')}  ${s.typography.style} / ${s.typography.variant}  ${s.background.plate.replace('.mp4', '')}`, x + 2, y + fh + 20);
  }

  const outPath = path.join(ROOT, 'media/scene-sheet.jpg');
  fs.writeFileSync(outPath, sheet.toBuffer('image/jpeg', 84));
  console.log(`scene sheet: ${path.relative(ROOT, outPath)} (${sheet.width}x${sheet.height}, ${picks.length} scenes)`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
