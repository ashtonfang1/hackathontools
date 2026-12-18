// Normalizes the downloaded Mixkit motion clips into 8 second, 1920x1080,
// 60 fps video plates. Every plate is graded calm: desaturated, darkened and
// slightly softened so the words stay the focus. Each typography pack owns its
// own clips, all chosen to match the lyrics of the scenes that use them.
// Source clips are read from SRC_DIR (default /tmp/final_src).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import { PACKS, PACK_ORDER } from './asset-packs.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FFMPEG = typeof ffmpegPath === 'string' ? ffmpegPath : ffmpegPath.path;
const SRC = process.env.SRC_DIR || '/tmp/final_src';
const DUR = 8;
const CALM_FILTER = 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,minterpolate=fps=60:mi_mode=blend,eq=saturation=0.45:brightness=-0.06:contrast=0.97,gblur=sigma=1.8,setsar=1,format=yuv420p';

// One owner for the clip list: the clip plates in asset-packs.mjs.
export const VIDEO_CLIPS = PACK_ORDER.flatMap((packId) => PACKS[packId].plates.map((p) => ({
  id: p.sourceId,
  pack: packId,
  name: p.file.replace(/\.mp4$/, ''),
  start: p.start ?? 0,
  loop: !!p.loop,
  q: p.quality || '1080',
  label: p.label,
  meaning: p.meaning,
  license: p.license,
})));

function run(args) {
  return new Promise((resolve, reject) => {
    const p = spawn(FFMPEG, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d.toString(); if (err.length > 4000) err = err.slice(-4000); });
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}: ${err}`))));
    p.on('error', reject);
  });
}

async function buildOne(c) {
  const outDir = path.join(ROOT, 'assets/video', c.pack);
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, `${c.name}.mp4`);
  const src = path.join(SRC, `${c.id}.mp4`);
  if (!fs.existsSync(src)) throw new Error(`missing source clip ${src}`);
  const args = ['-y', '-loglevel', 'error'];
  if (c.loop) args.push('-stream_loop', '-1');
  if (!c.loop && c.start > 0) args.push('-ss', String(c.start));
  args.push('-i', src, '-t', String(DUR), '-an',
    '-vf', CALM_FILTER,
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-g', '120', '-movflags', '+faststart', out);
  await run(args);
  const size = fs.statSync(out).size;
  console.log(`${c.pack}/${c.name}.mp4  <- mixkit ${c.id}  ${(size / 1048576).toFixed(2)} MB`);
}

const metaOnly = process.argv.includes('--meta-only');
const fetchSources = process.argv.includes('--fetch');
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const list = only ? VIDEO_CLIPS.filter((c) => c.pack === only || c.name === only) : VIDEO_CLIPS;

async function fetchSource(c) {
  const dest = path.join(SRC, `${c.id}.mp4`);
  if (fs.existsSync(dest)) return;
  const url = `https://assets.mixkit.co/videos/${c.id}/${c.id}-${c.q || '1080'}.mp4`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed (${res.status}) for ${url}`);
  fs.mkdirSync(SRC, { recursive: true });
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  console.log(`fetched mixkit ${c.id} (${(buf.length / 1048576).toFixed(1)} MB)`);
}

if (fetchSources && !metaOnly) {
  for (const c of list) await fetchSource(c);
}
if (!metaOnly) {
  const queue = [...list];
  const workers = Array.from({ length: 2 }, async () => {
    while (queue.length) {
      const c = queue.shift();
      await buildOne(c);
    }
  });
  await Promise.all(workers);
}

const clips = VIDEO_CLIPS.map((c) => ({
  clipId: `${c.pack}-${c.name}`,
  pack: c.pack,
  name: c.name,
  file: `assets/video/${c.pack}/${c.name}.mp4`,
  label: c.label,
  meaning: c.meaning,
  source: 'Mixkit',
  sourceId: c.id,
  sourceUrl: `https://assets.mixkit.co/videos/${c.id}/${c.id}-${c.q || '1080'}.mp4`,
  sourceQuality: c.q || '1080',
  license: c.license,
  duration: DUR,
  fps: 60,
  width: 1920,
  height: 1080,
}));
fs.writeFileSync(path.join(ROOT, 'assets/video/clips.json'), `${JSON.stringify({ clips }, null, 2)}\n`);
console.log(`wrote assets/video/clips.json (${clips.length} clips)`);
