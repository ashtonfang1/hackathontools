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

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FFMPEG = typeof ffmpegPath === 'string' ? ffmpegPath : ffmpegPath.path;
const SRC = process.env.SRC_DIR || '/tmp/final_src';
const DUR = 8;
const CALM_FILTER = 'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,minterpolate=fps=60:mi_mode=blend,eq=saturation=0.45:brightness=-0.06:contrast=0.97,gblur=sigma=1.8,setsar=1,format=yuv420p';

export const VIDEO_CLIPS = [
  // BRUTAL: ice, storm and night power.
  { id: '26939', pack: 'brutal', name: 'glacier-wall', start: 1.0, loop: false, q: '720', label: 'Ice field flyover', meaning: 'A drone flies low over a river choked with broken ice floes.', license: 'Mixkit Restricted License' },
  { id: '48402', pack: 'brutal', name: 'icebergs', start: 8.0, loop: false, q: '720', label: 'Icebergs bay', meaning: 'A drone glides past white icebergs in a cold blue bay.', license: 'Mixkit License' },
  { id: '46621', pack: 'brutal', name: 'ice-melt', start: 4.0, loop: false, q: '1080', label: 'Ice melt close', meaning: 'Close on melting ice and dripping water over dark stone.', license: 'Mixkit Restricted License' },
  { id: '4059', pack: 'brutal', name: 'storm-sea', start: 2.0, loop: false, q: '1080', label: 'Electric storm over the sea', meaning: 'A dark storm cell rolls over the open sea at dusk.', license: 'Mixkit License' },
  { id: '11', pack: 'brutal', name: 'city-traffic', start: 1.5, loop: false, q: '1080', label: 'City traffic at night', meaning: 'An aerial night view of city traffic streaming between dark towers.', license: 'Mixkit License' },

  // EDITORIAL: quiet rain, snow, storm and stars.
  { id: '18312', pack: 'editorial', name: 'rain-lake', start: 2.0, loop: false, q: '1080', label: 'Rain lake', meaning: 'Rain ripples spread across dark lake water in close up.', license: 'Mixkit Free License' },
  { id: '4283', pack: 'editorial', name: 'snow-alps', start: 2.0, loop: false, q: '1080', label: 'Snow alps', meaning: 'Cloud shadows race over snow covered alpine peaks.', license: 'Mixkit Free License' },
  { id: '4148', pack: 'editorial', name: 'starry-night', start: 2.0, loop: false, q: '1080', label: 'Starry night', meaning: 'The Milky Way arcs over dark mountain silhouettes.', license: 'Mixkit License' },
  { id: '9704', pack: 'editorial', name: 'storm-sky', start: 2.0, loop: false, q: '720', label: 'Storm sky', meaning: 'Thick dark storm clouds churn across a gray sky.', license: 'Mixkit License' },
  { id: '2846', pack: 'editorial', name: 'rain-window', start: 4.0, loop: false, q: '1080', label: 'Rain window', meaning: 'Rain streaks a window while warm city bokeh pulses behind it.', license: 'Mixkit Free License' },
  { id: '35040', pack: 'editorial', name: 'snow-forest', start: 6.0, loop: false, q: '720', label: 'Snow forest', meaning: 'Snow falls through a foggy pine forest in slow motion.', license: 'Mixkit Restricted License' },

  // OUTLINE: calm water, ice, mist, road and city.
  { id: '1954', pack: 'outline', name: 'ocean-bay', start: 1.5, loop: false, q: '1080', label: 'Ocean bay', meaning: 'Gentle turquoise waves roll into a small rocky bay.', license: 'Mixkit License' },
  { id: '3404', pack: 'outline', name: 'frozen-lake', start: 2.0, loop: false, q: '1080', label: 'Frozen lake', meaning: 'A half frozen lake sits under cold fog and falling snow.', license: 'Mixkit License' },
  { id: '47655', pack: 'outline', name: 'cold-forest', start: 1.5, loop: false, q: '720', label: 'Cold forest', meaning: 'Tall dark pines stand in a cold misty forest.', license: 'Mixkit License' },
  { id: '52452', pack: 'outline', name: 'road-dawn', start: 2.0, loop: false, q: '1080', label: 'Road at dawn', meaning: 'An empty asphalt road runs straight toward distant mountains at cold dawn.', license: 'Mixkit License' },
  { id: '49878', pack: 'outline', name: 'city-night-aerial', start: 2.0, loop: false, q: '1080', label: 'City at night', meaning: 'A dark city skyline glows from an aerial night view.', license: 'Mixkit License' },
  { id: '4308', pack: 'outline', name: 'city-dusk', start: 1.5, loop: false, q: '1080', label: 'City at dusk', meaning: 'A wide city stretches to the horizon under a cold dusk sky.', license: 'Mixkit License' },
  { id: '47282', pack: 'outline', name: 'crystal-shards', start: 4.0, loop: false, q: '720', label: 'Crystal shards', meaning: 'Blue crystal shards tumble through dark water.', license: 'Mixkit Restricted License' },

  // GLASS: water, glass and drink.
  { id: '572', pack: 'glass', name: 'waterfall', start: 6.0, loop: false, q: '1080', label: 'Waterfall', meaning: 'A waterfall pours over green cliffs in aerial view.', license: 'Mixkit License' },
  { id: '43964', pack: 'glass', name: 'cocktail', start: 2.0, loop: false, q: '1080', label: 'Cocktail at the bar', meaning: 'A bartender pours a red cocktail through a strainer into a glass on a dark bar.', license: 'Mixkit License' },
  { id: '28860', pack: 'glass', name: 'glass-shatter', start: 1.5, loop: false, q: '720', label: 'Glass shatter', meaning: 'A pane of glass cracks and shatters across a dark floor.', license: 'Mixkit Restricted License' },
  { id: '26247', pack: 'glass', name: 'gin-ice', start: 2.0, loop: false, q: '720', label: 'Gin over ice', meaning: 'Tonic is poured over ice and lime in a wine glass against a dark background.', license: 'Mixkit License' },
  { id: '51945', pack: 'glass', name: 'water-splash', start: 4.0, loop: false, q: '1080', label: 'Water splash', meaning: 'A crown of water splashes up from a blue surface.', license: 'Mixkit Free License' },
  { id: '4374', pack: 'glass', name: 'river', start: 2.0, loop: false, q: '1080', label: 'Forest river', meaning: 'A clear river runs over mossy rocks in a green forest.', license: 'Mixkit License' },

  // KINETIC: night city, road, sparks and fire.
  { id: '40640', pack: 'kinetic', name: 'city-night', start: 4.0, loop: false, q: '1080', label: 'City night', meaning: 'A night skyline glitters across dark water.', license: 'Mixkit Free License' },
  { id: '4240', pack: 'kinetic', name: 'light-trails', start: 0.0, loop: true, q: '1080', label: 'Light trails', meaning: 'White and red light trails race along a city highway at night.', license: 'Mixkit License' },
  { id: '4064', pack: 'kinetic', name: 'sparks', start: 4.0, loop: false, q: '1080', label: 'Sparks', meaning: 'Orange sparks burst and rain down through darkness.', license: 'Mixkit License' },
  { id: '52312', pack: 'kinetic', name: 'fire-flames', start: 2.0, loop: false, q: '1080', label: 'Flames on black', meaning: 'Close flames twist and rise against pure black.', license: 'Mixkit License' },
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
