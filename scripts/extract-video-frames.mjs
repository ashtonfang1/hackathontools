// Extracts every frame of every 60 fps video plate to FRAMES_DIR (default
// /tmp/ice-frames/<clipId>/f0001.jpg ... f0480.jpg) so the renderer can play
// real moving footage frame by frame.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FFMPEG = typeof ffmpegPath === 'string' ? ffmpegPath : ffmpegPath.path;
const FRAMES_DIR = process.env.ICE_FRAMES_DIR || '/tmp/ice-frames';
const QUALITY = process.env.FRAME_Q || '4';

function run(args) {
  return new Promise((resolve, reject) => {
    const p = spawn(FFMPEG, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d.toString(); if (err.length > 4000) err = err.slice(-4000); });
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}: ${err}`))));
    p.on('error', reject);
  });
}

const { clips } = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/video/clips.json'), 'utf8'));
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const list = only ? clips.filter((c) => c.clipId === only || c.pack === only) : clips;
fs.mkdirSync(FRAMES_DIR, { recursive: true });

const queue = [...list];
let done = 0;
const t0 = performance.now();
const workers = Array.from({ length: 2 }, async () => {
  while (queue.length) {
    const c = queue.shift();
    const outDir = path.join(FRAMES_DIR, c.clipId);
    fs.mkdirSync(outDir, { recursive: true });
    const existing = fs.readdirSync(outDir).filter((f) => f.endsWith('.jpg')).length;
    if (existing < 480) {
      await run(['-y', '-loglevel', 'error', '-i', path.join(ROOT, c.file), '-vf', 'fps=60', '-q:v', QUALITY, '-start_number', '1', path.join(outDir, 'f%04d.jpg')]);
    }
    // Some clips end a frame or two short of 8 seconds. Hold the last frame to fill 480.
    let count = fs.readdirSync(outDir).filter((f) => f.endsWith('.jpg')).length;
    if (count > 0 && count < 480) {
      const last = path.join(outDir, `f${String(count).padStart(4, '0')}.jpg`);
      for (let k = count + 1; k <= 480; k += 1) fs.copyFileSync(last, path.join(outDir, `f${String(k).padStart(4, '0')}.jpg`));
      count = 480;
    }
    done += 1;
    console.log(`[${done}/${list.length}] ${c.clipId} -> ${outDir}`);
  }
});
await Promise.all(workers);
console.log(`frames ready in ${FRAMES_DIR} (${((performance.now() - t0) / 1000).toFixed(1)}s)`);
