import { createCanvas, loadImage } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import { createStoryRenderer } from '../src/story-renderer.mjs';
import { FPS, W, H, drawTracked, formatTime } from '../src/story-util.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ffmpeg = typeof ffmpegPath === 'string' ? ffmpegPath : ffmpegPath.path;

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) args[key] = true;
      else { args[key] = next; i += 1; }
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const renderer = await createStoryRenderer(ROOT);
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  if (args.stills) {
    const times = String(args.stills).split(',').map((s) => Number(s.trim())).filter(Number.isFinite);
    const outDir = path.resolve(ROOT, args.outdir || 'media/story-stills');
    fs.mkdirSync(outDir, { recursive: true });
    const fmt = args.format === 'jpg' ? 'jpg' : 'png';
    const quality = args.quality !== undefined ? Number(args.quality) : 88;
    if (args.clean) {
      for (const f of fs.readdirSync(outDir)) {
        if (/^still-.*\.(png|jpg)$/.test(f)) fs.rmSync(path.join(outDir, f));
      }
    }
    for (const t of times) {
      const t0 = performance.now();
      const frames = await renderer.prepare(t);
      renderer.render(ctx, t, frames);
      const ms = performance.now() - t0;
      const file = path.join(outDir, `still-${t.toFixed(2).padStart(6, '0')}s.${fmt}`);
      fs.writeFileSync(file, fmt === 'jpg' ? canvas.toBuffer('image/jpeg', quality) : canvas.toBuffer('image/png'));
      console.log(`still t=${t.toFixed(2)}s  render ${ms.toFixed(1)}ms  -> ${path.relative(ROOT, file)}`);
    }
    return;
  }

  if (args['contact-sheet']) {
    const from = args.from !== undefined ? Number(args.from) : 12.56;
    const to = args.to !== undefined ? Number(args.to) : 18.70;
    const outDir = path.resolve(ROOT, args.outdir || 'media/test-clip');
    fs.mkdirSync(outDir, { recursive: true });
    const times = [];
    for (let k = 0; k < 40; k += 1) {
      const t = from + 0.5 + k * 1.0;
      if (t >= to) break;
      times.push(Math.round(t * 100) / 100);
    }
    const frames = [];
    for (let i = 0; i < times.length; i += 1) {
      const t = times[i];
      const t0 = performance.now();
      const frameMap = await renderer.prepare(t);
      renderer.render(ctx, t, frameMap);
      const ms = performance.now() - t0;
      const file = path.join(outDir, `frame-${String(i + 1).padStart(2, '0')}-${t.toFixed(2)}s.png`);
      fs.writeFileSync(file, canvas.toBuffer('image/png'));
      frames.push({ t, file, shot: canvas.toBuffer('image/png'), ms });
      console.log(`sheet frame ${i + 1}/${times.length} t=${t.toFixed(2)}s  render ${ms.toFixed(1)}ms`);
    }
    // Compose labeled contact sheet PNG.
    const cw = 960; const ch = 540; const cap = 56; const cols = 3; const rows = Math.ceil(frames.length / cols);
    const sheet = createCanvas(cols * cw, rows * (ch + cap));
    const sx = sheet.getContext('2d');
    sx.fillStyle = '#07131f'; sx.fillRect(0, 0, sheet.width, sheet.height);
    for (let i = 0; i < frames.length; i += 1) {
      const f = frames[i];
      const col = i % cols; const row = Math.floor(i / cols);
      const px = col * cw; const py = row * (ch + cap);
      const img = await loadImage(f.file);
      sx.drawImage(img, px, py, cw, ch);
      const sc = renderer.scenes.find((s) => f.t >= s.start && f.t < s.end) || renderer.scenes[renderer.scenes.length - 1];
      sx.fillStyle = '#07131f'; sx.fillRect(px, py + ch, cw, cap);
      sx.fillStyle = '#7fe6ff'; sx.fillRect(px, py + ch, 6, cap);
      drawTracked(sx, `${formatTime(f.t)} / T+${f.t.toFixed(2)}s`, px + 22, py + ch + 35, 20, 'DMMono', 0.08, { fill: '#e9fbff' });
      const focus = sc.phrases ? sc.phrases.find((p) => p.kind === 'focus') : null;
      const fw = focus ? focus.words.find((w) => w.role === 'focus') : null;
      const label = sc.kind === 'lyric' ? `SCENE ${String(sc.index).padStart(2, '0')} / ${sc.typography.style} / ${sc.typography.variant} / ${sc.background.plate.replace('.mp4', '')} / ${focus ? focus.theme : ''} / ${fw ? `${fw.finish} + ${fw.fx}` : ''}` : `${sc.kind.toUpperCase()} / ${sc.typography.style} / ${sc.background.kind}`;
      drawTracked(sx, label.toUpperCase(), px + 240, py + ch + 35, 12, 'DMMono', 0.03, { fill: 'rgba(233,251,255,0.72)' });
    }
    const sheetPng = path.join(outDir, 'contact-sheet.png');
    fs.writeFileSync(sheetPng, sheet.toBuffer('image/png'));
    fs.writeFileSync(path.join(outDir, 'contact-sheet.jpg'), sheet.toBuffer('image/jpeg', 90));
    console.log(`contact sheet: ${frames.length} frames at 1 fps -> ${path.relative(ROOT, sheetPng)}`);
    return;
  }

  // Video mode.
  const duration = renderer.songDuration;
  const from = args.from !== undefined ? Number(args.from) : 0;
  const to = args.to !== undefined ? Number(args.to) : duration;
  const fps = args.fps !== undefined ? Number(args.fps) : FPS;
  const crf = args.crf !== undefined ? String(args.crf) : '24';
  const preset = args.preset !== undefined ? String(args.preset) : 'medium';
  const out = path.resolve(ROOT, args.out || 'media/story-render.mp4');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const totalFrames = Math.max(1, Math.round((to - from) * fps));
  const audio = !args.noaudio;
  const ffArgs = ['-y', '-loglevel', 'warning', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(fps), '-i', '-'];
  if (audio) ffArgs.push('-ss', String(from), '-t', String(to - from), '-i', path.join(ROOT, 'public/ice-in-my-veins.mp3'));
  ffArgs.push('-c:v', 'libx264', '-preset', preset, '-crf', crf, '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-g', String(fps * 2), '-movflags', '+faststart');
  if (audio) ffArgs.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-shortest');
  ffArgs.push(out);
  console.log(`Rendering ${totalFrames} frames (${from.toFixed(2)}s -> ${to.toFixed(2)}s) at ${W}x${H} ${fps}fps crf ${crf} preset ${preset}${audio ? ' with audio' : ''}`);
  const ff = spawn(ffmpeg, ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
  let ffErr = '';
  ff.stderr.on('data', (d) => { ffErr += d.toString(); if (ffErr.length > 6000) ffErr = ffErr.slice(-6000); });
  const ffDone = new Promise((resolve, reject) => {
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}\n${ffErr}`))));
    ff.on('error', reject);
  });
  ff.stdin.on('error', (err) => { if (err.code !== 'EPIPE') console.error('ffmpeg stdin error', err.message); });
  const start = performance.now();
  let lastLog = start;
  for (let i = 0; i < totalFrames; i += 1) {
    const t = from + i / fps;
    const frames = await renderer.prepare(t);
    renderer.render(ctx, t, frames);
    if (!ff.stdin.write(canvas.data())) await once(ff.stdin, 'drain');
    if (i % 30 === 0 || i === totalFrames - 1) {
      const now = performance.now();
      if (now - lastLog > 5000 || i === totalFrames - 1) {
        lastLog = now;
        const elapsed = (now - start) / 1000;
        const rate = (i + 1) / elapsed;
        const eta = (totalFrames - i - 1) / Math.max(rate, 0.01);
        console.log(`  frame ${i + 1}/${totalFrames}  ${rate.toFixed(2)} fps  elapsed ${elapsed.toFixed(0)}s  eta ${eta.toFixed(0)}s`);
      }
    }
  }
  ff.stdin.end();
  await ffDone;
  const size = fs.statSync(out).size;
  console.log(`Done: ${path.relative(ROOT, out)} (${(size / 1048576).toFixed(2)} MB) in ${((performance.now() - start) / 1000).toFixed(1)}s`);
}

main().catch((err) => { console.error(err); process.exit(1); });
