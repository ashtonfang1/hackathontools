// Normalizes the 25 downloaded Mixkit motion clips into 8 second, 1920x1080,
// 60 fps video plates. Each typography pack owns five clips.
// Source clips are read from SRC_DIR (default /tmp/final_src).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FFMPEG = typeof ffmpegPath === 'string' ? ffmpegPath : ffmpegPath.path;
const SRC = process.env.SRC_DIR || '/tmp/final_src';
const DUR = 8;

export const VIDEO_CLIPS = [
  // BRUTAL: colossal ice and stone.
  { id: '26939', pack: 'brutal', name: 'glacier-wall', start: 1.0, loop: false, q: '720', label: 'Ice field flyover', meaning: 'A drone flies low over a river choked with broken ice floes.', license: 'Mixkit Restricted License' },
  { id: '46621', pack: 'brutal', name: 'ice-melt', start: 4.0, loop: false, q: '720', label: 'Ice melt close', meaning: 'Close on melting ice and dripping water over dark stone.', license: 'Mixkit Restricted License' },
  { id: '1612', pack: 'brutal', name: 'ice-crystals', start: 4.0, loop: false, label: 'Ice crystals', meaning: 'Frost crystals and ice grains glitter in dark water.', license: 'Mixkit License' },
  { id: '2572', pack: 'brutal', name: 'ice-shelf', start: 0.0, loop: false, label: 'Ice shelf river', meaning: 'A shelf of ice breaks up over a fast dark river.', license: 'Mixkit Free License' },
  { id: '48402', pack: 'brutal', name: 'icebergs', start: 8.0, loop: false, q: '720', label: 'Icebergs bay', meaning: 'A drone glides past white icebergs in a cold blue bay.', license: 'Mixkit License' },

  // EDITORIAL: quiet film stills.
  { id: '2846', pack: 'editorial', name: 'rain-window', start: 4.0, loop: false, label: 'Rain window', meaning: 'Rain streaks a window while warm city bokeh pulses behind it.', license: 'Mixkit Free License' },
  { id: '18312', pack: 'editorial', name: 'rain-lake', start: 2.0, loop: false, label: 'Rain lake', meaning: 'Rain rings spread across dark lake water in close up.', license: 'Mixkit Free License' },
  { id: '4283', pack: 'editorial', name: 'snow-alps', start: 2.0, loop: false, label: 'Snow alps', meaning: 'Cloud shadows race over snow covered alpine peaks.', license: 'Mixkit Free License' },
  { id: '35040', pack: 'editorial', name: 'snow-forest', start: 6.0, loop: false, q: '720', label: 'Snow forest', meaning: 'Snow falls through a foggy pine forest in slow motion.', license: 'Mixkit Restricted License' },
  { id: '4433', pack: 'editorial', name: 'moon-haze', start: 10.0, loop: false, label: 'Moon haze', meaning: 'A full moon burns through drifting haze in a black sky.', license: 'Mixkit Free License' },

  // OUTLINE: light in fog and glass.
  { id: '35327', pack: 'outline', name: 'neon-triangle', start: 0.0, loop: true, q: '720', label: 'Neon triangle', meaning: 'A glowing triangle tunnel pulses green and magenta.', license: 'Mixkit Restricted License' },
  { id: '38', pack: 'outline', name: 'neon-tunnel', start: 1.0, loop: false, label: 'Neon tunnel', meaning: 'Blue neon rings and bokeh lights rush past the lens.', license: 'Mixkit Free License' },
  { id: '35338', pack: 'outline', name: 'neon-x', start: 0.0, loop: true, q: '720', label: 'Neon X', meaning: 'A violet neon X tunnel rotates in darkness.', license: 'Mixkit Restricted License' },
  { id: '47282', pack: 'outline', name: 'crystal-shards', start: 4.0, loop: false, q: '720', label: 'Crystal shards', meaning: 'Blue crystal shards tumble through dark water.', license: 'Mixkit Restricted License' },
  { id: '18151', pack: 'outline', name: 'pink-sparkles', start: 1.0, loop: false, q: '720', label: 'Pink sparkles', meaning: 'Pink and violet light sparkles drift across a black field.', license: 'Mixkit Restricted License' },

  // GLASS: glossy glass and liquid.
  { id: '28860', pack: 'glass', name: 'glass-shatter', start: 1.5, loop: false, q: '720', label: 'Glass shatter', meaning: 'A pane of glass cracks and shatters across a dark floor.', license: 'Mixkit Restricted License' },
  { id: '51945', pack: 'glass', name: 'water-splash', start: 4.0, loop: false, label: 'Water splash', meaning: 'A crown of water splashes up from a bright blue surface.', license: 'Mixkit Free License' },
  { id: '572', pack: 'glass', name: 'waterfall', start: 6.0, loop: false, label: 'Waterfall', meaning: 'A waterfall pours over green cliffs in aerial view.', license: 'Mixkit License' },
  { id: '18140', pack: 'glass', name: 'blue-particles', start: 1.0, loop: false, q: '720', label: 'Blue particles', meaning: 'Blue light particles stream across a black field.', license: 'Mixkit Free License' },
  { id: '1357', pack: 'glass', name: 'purple-bokeh', start: 2.0, loop: false, label: 'Purple bokeh', meaning: 'Large violet and magenta bokeh orbs drift in and out of focus.', license: 'Mixkit License' },

  // KINETIC: night velocity.
  { id: '4240', pack: 'kinetic', name: 'light-trails', start: 0.0, loop: true, label: 'Light trails', meaning: 'White and red light trails race along a city highway at night.', license: 'Mixkit License' },
  { id: '40640', pack: 'kinetic', name: 'city-night', start: 4.0, loop: false, label: 'City night', meaning: 'A night skyline glitters across dark water.', license: 'Mixkit Free License' },
  { id: '4064', pack: 'kinetic', name: 'sparks', start: 4.0, loop: false, label: 'Sparks', meaning: 'Orange sparks burst and rain down through darkness.', license: 'Mixkit License' },
  { id: '31562', pack: 'kinetic', name: 'space-vortex', start: 3.0, loop: false, q: '720', label: 'Space vortex', meaning: 'A blue and gold vortex spins around a bright core.', license: 'Mixkit Restricted License' },
  { id: '4157', pack: 'kinetic', name: 'fireworks', start: 4.0, loop: false, label: 'Fireworks', meaning: 'Fireworks burst over a dark beach and reflect on the water.', license: 'Mixkit Free License' },
];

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
    '-vf', 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,minterpolate=fps=60:mi_mode=blend,format=yuv420p',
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
