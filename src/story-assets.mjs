import { loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';

export const CLIP_FPS = 60;
export const CLIP_FRAMES = 480;

// Loads the manifest, the 60 fps video frame reader, the custom word art theme
// images and the frost assets for the intro loading bar. Frames live outside
// the repo in FRAMES_DIR.
export async function loadStoryAssets(root, opts = {}) {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'assets/manifest.json'), 'utf8'));
  const framesDir = opts.framesDir || process.env.ICE_FRAMES_DIR || '/tmp/ice-frames';
  const clips = new Map();
  for (const pack of Object.values(manifest.packs || {})) {
    for (const p of pack.plates) clips.set(p.clipId, p);
  }
  const themes = new Map();
  for (const t of manifest.wordart || []) {
    const file = path.join(root, t.file);
    if (fs.existsSync(file)) themes.set(t.theme, await loadImage(file));
  }
  const dockAssets = new Map();
  for (const rel of opts.dockAssets || []) {
    const file = path.join(root, rel);
    if (!fs.existsSync(file)) throw new Error(`missing dock asset ${rel}`);
    dockAssets.set(rel, await loadImage(file));
  }
  const cache = new Map();
  const MAX = opts.cacheSize || 24;
  async function getFrame(clipId, frameIdx) {
    const f = ((Math.round(frameIdx) % CLIP_FRAMES) + CLIP_FRAMES) % CLIP_FRAMES;
    const key = `${clipId}:${f}`;
    const hit = cache.get(key);
    if (hit) {
      cache.delete(key);
      cache.set(key, hit);
      return hit;
    }
    let file = path.join(framesDir, clipId, `f${String(f + 1).padStart(4, '0')}.jpg`);
    if (!fs.existsSync(file)) {
      // Hold the last available frame if a clip ends a frame or two short.
      for (let k = f - 1; k >= Math.max(0, f - 6); k -= 1) {
        const alt = path.join(framesDir, clipId, `f${String(k + 1).padStart(4, '0')}.jpg`);
        if (fs.existsSync(alt)) { file = alt; break; }
      }
    }
    if (!fs.existsSync(file)) {
      throw new Error(`missing video frame ${file}. Run: node scripts/extract-video-frames.mjs`);
    }
    const img = await loadImage(file);
    cache.set(key, img);
    if (cache.size > MAX) cache.delete(cache.keys().next().value);
    return img;
  }
  return { manifest, clips, framesDir, getFrame, themes, dockAssets };
}
