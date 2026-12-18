// Moving video plates, calm atmosphere layers and film grain.
// The 60 fps stock clip supplies the real motion; the camera transform in
// story-scene.mjs adds drift and the dive, and the layers here add small
// snow, rain, dust, embers, shards, mist, ash or star glints. No bokeh orbs,
// no vortex rings, no fireworks.
import { createCanvas } from '@napi-rs/canvas';
import { W, H, rgba, mulberry32, drawCover } from './story-util.mjs';

export const OVER = 150;

const spriteCache = new Map();
function glowSprite(color) {
  if (spriteCache.has(color)) return spriteCache.get(color);
  const c = createCanvas(128, 128);
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, rgba(color, 1));
  g.addColorStop(0.35, rgba(color, 0.55));
  g.addColorStop(0.7, rgba(color, 0.14));
  g.addColorStop(1, rgba(color, 0));
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  spriteCache.set(color, c);
  return c;
}

function softDot(ctx, color, x, y, r, a) {
  if (a <= 0.004) return;
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
}

// Draws the current frame of the scene's 60 fps video clip, cover fit into the
// camera overscan rect. The clip itself supplies the real motion; the camera
// transform on top supplies the drift and the dive into the focus word.
export function drawVideoPlate(ctx, frame, env) {
  const rect = { x: -OVER, y: -OVER, w: W + OVER * 2, h: H + OVER * 2 };
  const fx = env.scene.background.fx ?? 0.5;
  const fy = env.scene.background.fy ?? 0.5;
  if (frame) drawCover(ctx, frame, rect.x, rect.y, rect.w, rect.h, fx, fy);
  else { ctx.fillStyle = '#020812'; ctx.fillRect(rect.x, rect.y, rect.w, rect.h); }
}

// ---------- calm atmosphere ----------
function atmoSnow(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 7 + 3);
  const n = front ? 10 : 90;
  ctx.save();
  for (let i = 0; i < n; i += 1) {
    const depth = 0.35 + rng() * 0.65;
    const sp = 0.5 + depth * 0.8;
    const x = rect.x + (((rng() * rect.w + t * 34 * sp + Math.sin(t * 0.6 + i) * 22) % rect.w) + rect.w) % rect.w;
    const y = rect.y + (((rng() * rect.h + t * 92 * sp) % rect.h) + rect.h) % rect.h;
    const r = (front ? 2.4 : 0.9) + depth * (front ? 2.6 : 1.9);
    const a = ((front ? 0.16 : 0.22) + depth * (front ? 0.16 : 0.34)) * 0.8;
    ctx.globalAlpha = a;
    ctx.fillStyle = '#eaf6ff';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();
}

function atmoRain(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 11 + 5);
  const n = front ? 14 : 110;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i += 1) {
    const depth = 0.4 + rng() * 0.6;
    const x = rect.x + (((rng() * rect.w + t * 110 * depth) % rect.w) + rect.w) % rect.w;
    const y = rect.y + (((rng() * rect.h + t * 1350 * depth) % rect.h) + rect.h) % rect.h;
    const len = 22 + depth * 58;
    ctx.strokeStyle = rgba('#cfe6f7', ((front ? 0.10 : 0.14) + depth * 0.20));
    ctx.lineWidth = 0.9 + depth * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - len * 0.16, y + len);
    ctx.stroke();
  }
  ctx.restore();
}

function atmoMist(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 13 + 7);
  const n = front ? 1 : 4;
  ctx.save();
  for (let i = 0; i < n; i += 1) {
    const bx = rng(); const by = 0.35 + rng() * 0.5; const sp = 0.10 + rng() * 0.16; const ph = rng() * 6.283;
    const x = rect.x + (((bx + t * sp * 0.10) % 1.2) - 0.1) * rect.w + Math.sin(t * 0.25 + ph) * 70;
    const y = rect.y + by * rect.h + Math.cos(t * 0.22 + ph) * 26;
    const r = (0.30 + rng() * 0.22) * rect.w;
    softDot(ctx, i % 2 ? '#b9d6e8' : '#8fb8d4', x, y, r, (front ? 0.045 : 0.075) + 0.03 * Math.sin(t * 0.5 + i));
  }
  ctx.restore();
}

function atmoDust(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 17 + 9);
  const n = front ? 16 : 100;
  ctx.save();
  for (let i = 0; i < n; i += 1) {
    const depth = 0.3 + rng() * 0.7;
    const x = rect.x + (((rng() * rect.w + t * 18 * depth + Math.sin(t * 0.45 + i * 1.3) * 30) % rect.w) + rect.w) % rect.w;
    const y = rect.y + (((rng() * rect.h - t * 12 * depth + Math.cos(t * 0.35 + i) * 22) % rect.h) + rect.h) % rect.h;
    const r = (front ? 1.8 : 0.8) + depth * (front ? 2.2 : 1.5);
    const a = (0.12 + 0.30 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.7 + rng() * 1.4) + rng() * 6.283), 2)) * (front ? 0.55 : 0.8);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dff2ff';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.283);
    ctx.fill();
  }
  if (!front) {
    for (let i = 0; i < 2; i += 1) {
      const p = ((t * (0.08 + i * 0.03) + i * 0.4) % 1.4) - 0.2;
      ctx.save();
      ctx.translate(rect.x + p * rect.w, rect.y + rect.h * 0.5);
      ctx.rotate(0.5 + i * 0.2);
      const g = ctx.createLinearGradient(-rect.w * 0.08, 0, rect.w * 0.08, 0);
      g.addColorStop(0, 'rgba(190,230,250,0)');
      g.addColorStop(0.5, 'rgba(190,230,250,0.06)');
      g.addColorStop(1, 'rgba(190,230,250,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-rect.w * 0.08, -rect.h, rect.w * 0.16, rect.h * 2);
      ctx.restore();
    }
  }
  ctx.restore();
}

function atmoEmbers(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 29 + 17);
  const n = front ? 12 : 60;
  ctx.save();
  for (let i = 0; i < n; i += 1) {
    const depth = 0.3 + rng() * 0.7;
    const x = rect.x + (((rng() * rect.w + Math.sin(t * (0.5 + depth) + i) * 54) % rect.w) + rect.w) % rect.w;
    const y = rect.y + rect.h - (((rng() * rect.h + t * (60 + depth * 100)) % rect.h) + rect.h) % rect.h;
    const r = (front ? 1.8 : 0.8) + depth * (front ? 2.2 : 1.5);
    const a = (0.22 + 0.42 * Math.pow(0.5 + 0.5 * Math.sin(t * (2.4 + rng() * 3) + rng() * 6.283), 2)) * (front ? 0.55 : 0.85);
    ctx.globalAlpha = a;
    ctx.fillStyle = i % 3 === 0 ? '#ffd28a' : '#ff9a5c';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();
}

function atmoAsh(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 31 + 19);
  const n = front ? 10 : 70;
  ctx.save();
  for (let i = 0; i < n; i += 1) {
    const depth = 0.3 + rng() * 0.7;
    const x = rect.x + (((rng() * rect.w + t * 22 * depth + Math.sin(t * 0.5 + i * 1.7) * 40) % rect.w) + rect.w) % rect.w;
    const y = rect.y + (((rng() * rect.h + t * 46 * depth) % rect.h) + rect.h) % rect.h;
    const r = (front ? 1.6 : 0.8) + depth * (front ? 2.0 : 1.6);
    const a = (0.14 + depth * 0.22) * (front ? 0.6 : 0.85);
    ctx.globalAlpha = a;
    ctx.fillStyle = i % 4 === 0 ? '#c9d4de' : '#8b98a6';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();
}

function atmoGlints(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 37 + 23);
  const n = front ? 6 : 26;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i += 1) {
    const depth = 0.3 + rng() * 0.7;
    const x = rect.x + rng() * rect.w;
    const y = rect.y + rng() * rect.h;
    const tw = Math.pow(0.5 + 0.5 * Math.sin(t * (1.2 + rng() * 1.8) + rng() * 6.283), 3);
    const a = tw * (0.35 + depth * 0.45) * (front ? 0.7 : 1);
    if (a < 0.03) continue;
    const s = (front ? 7 : 4) + depth * (front ? 9 : 7);
    ctx.strokeStyle = rgba('#eaf6ff', a);
    ctx.lineWidth = 1.1 + depth * 0.8;
    ctx.beginPath();
    ctx.moveTo(x - s, y); ctx.lineTo(x + s, y);
    ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
    ctx.stroke();
  }
  ctx.restore();
}

function atmoShards(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 41 + 29);
  const n = front ? 5 : 14;
  ctx.save();
  for (let i = 0; i < n; i += 1) {
    const depth = 0.35 + rng() * 0.65;
    const sp = 0.4 + depth * 0.7;
    const x = rect.x + (((rng() * rect.w + t * 70 * sp) % rect.w) + rect.w) % rect.w;
    const y = rect.y + (((rng() * rect.h + t * 150 * sp) % rect.h) + rect.h) % rect.h;
    const s = (front ? 12 : 7) + depth * (front ? 20 : 16);
    const rot = rng() * 6.283 + t * (0.5 + rng() * 0.9) * (i % 2 ? 1 : -1);
    const a = (0.10 + depth * 0.16) * (front ? 0.7 : 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(170,225,245,0.55)';
    ctx.strokeStyle = 'rgba(235,250,255,0.85)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.40, -s * 0.1);
    ctx.lineTo(s * 0.14, s * 0.9);
    ctx.lineTo(-s * 0.32, s * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function drawAtmosphere(ctx, env, layer) {
  const kind = env.scene.motion?.kind || 'snow';
  const front = layer === 'front';
  const rect = front ? { x: 0, y: 0, w: W, h: H } : { x: -OVER, y: -OVER, w: W + OVER * 2, h: H + OVER * 2 };
  switch (kind) {
    case 'snow': atmoSnow(ctx, env, rect, front); break;
    case 'rain': atmoRain(ctx, env, rect, front); break;
    case 'mist': atmoMist(ctx, env, rect, front); break;
    case 'dust': atmoDust(ctx, env, rect, front); break;
    case 'embers': atmoEmbers(ctx, env, rect, front); break;
    case 'ash': atmoAsh(ctx, env, rect, front); break;
    case 'glints': atmoGlints(ctx, env, rect, front); break;
    case 'shards': atmoShards(ctx, env, rect, front); break;
    default: atmoSnow(ctx, env, rect, front); break;
  }
}

// Animated film grain, three cached noise tiles cycled per frame.
let grainTiles = null;
function buildGrain() {
  grainTiles = [];
  for (let k = 0; k < 3; k += 1) {
    const c = createCanvas(480, 270);
    const x = c.getContext('2d');
    const img = x.createImageData(480, 270);
    const rng = mulberry32(900 + k * 37);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.floor(rng() * 255);
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 20;
    }
    x.putImageData(img, 0, 0);
    grainTiles.push(c);
  }
}
export function drawGrain(ctx, t) {
  if (!grainTiles) buildGrain();
  const tile = grainTiles[Math.floor(t * 30) % 3];
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.globalCompositeOperation = 'overlay';
  ctx.drawImage(tile, 0, 0, W, H);
  ctx.restore();
}
