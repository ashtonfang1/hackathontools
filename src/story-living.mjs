// Moving video plates, atmosphere layers and film grain.
// The 60 fps stock clip supplies the real motion; the camera transform in
// story-scene.mjs adds drift and the dive, and the layers here add snow, rain,
// fog, dust, bokeh, sparks, embers, shards, vortex, aurora and prism light.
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

// ---------- content motion effects used by atmosphere ----------
function fxAurora(ctx, env, rect, o = {}) {
  const { t } = env;
  const cols = ['#5ff2d4', '#8a7cff', '#58c8ff', '#b58cff'];
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i += 1) {
    const baseY = rect.y + rect.h * (0.16 + i * 0.11);
    const sway = Math.sin(t * (0.5 + i * 0.13) + i * 1.7);
    const sway2 = Math.cos(t * (0.4 + i * 0.11) + i * 0.9);
    const x0 = rect.x - 80;
    const x3 = rect.x + rect.w + 80;
    const c1x = rect.x + rect.w * 0.3; const c1y = baseY + sway * 90 - 60;
    const c2x = rect.x + rect.w * 0.68; const c2y = baseY + sway2 * 110 + 40;
    const y3 = baseY + sway * 40;
    const passes = [[120, 0.07], [64, 0.11], [22, 0.26]];
    for (const [lw, al] of passes) {
      ctx.strokeStyle = rgba(cols[i], al * (o.alpha ?? 1));
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x0, baseY + 40);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x3, y3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function fxStars(ctx, env, rect, o = {}) {
  const { t } = env;
  const rng = mulberry32(o.seed ?? 71);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = '#eaf8ff';
  for (let i = 0; i < 90; i += 1) {
    const x = rect.x + rng() * rect.w;
    const y = rect.y + rng() * rect.h * 0.62;
    const r = 0.8 + rng() * 2;
    const a = 0.25 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * (1 + rng() * 2.5) + rng() * 6.283), 2);
    ctx.globalAlpha = a * (o.alpha ?? 1);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();
}

function fxPrism(ctx, env, rect, o = {}) {
  const { t } = env;
  const ox = rect.x + rect.w * 0.5;
  const oy = rect.y - rect.h * 0.05;
  const cols = ['#ff5c7a', '#ffb45c', '#ffe86b', '#6bffb0', '#5fe8ff', '#7f8cff', '#c58cff'];
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 7; i += 1) {
    const ang = 0.95 + (i - 3) * 0.13 + Math.sin(t * 0.45 + i * 0.6) * 0.12;
    const len = rect.h * 1.25;
    const half = 0.035 + 0.012 * Math.sin(t * 0.8 + i);
    const x1 = ox + Math.cos(ang - half) * len;
    const y1 = oy + Math.sin(ang - half) * len;
    const x2 = ox + Math.cos(ang + half) * len;
    const y2 = oy + Math.sin(ang + half) * len;
    const g = ctx.createLinearGradient(ox, oy, ox + Math.cos(ang) * len, oy + Math.sin(ang) * len);
    g.addColorStop(0, rgba(cols[i], 0.22));
    g.addColorStop(0.6, rgba(cols[i], 0.1));
    g.addColorStop(1, rgba(cols[i], 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function fxShards(ctx, env, rect, o = {}) {
  const { t } = env;
  const rng = mulberry32(o.seed ?? 103);
  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.5;
  const R = Math.hypot(rect.w, rect.h) * 0.55;
  const base = o.alpha ?? 1;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 22; i += 1) {
    const ang = rng() * 6.283;
    const ph = (t * (0.35 + rng() * 0.45) + rng()) % 1;
    const dist = 60 + ph * R * 1.05;
    const x = cx + Math.cos(ang) * dist;
    const y = cy + Math.sin(ang) * dist * 0.7;
    const s = (16 + rng() * 54) * (0.6 + ph * 0.8);
    const rot = rng() * 6.283 + t * (0.6 + rng() * 1.4) * (i % 2 ? 1 : -1);
    const a = Math.sin(ph * Math.PI) * (0.3 + rng() * 0.4) * base;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(170,235,255,0.5)';
    ctx.strokeStyle = 'rgba(235,252,255,0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.42, -s * 0.1);
    ctx.lineTo(s * 0.16, s * 0.9);
    ctx.lineTo(-s * 0.34, s * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function fxVortex(ctx, env, rect, o = {}) {
  const { t } = env;
  const rng = mulberry32(o.seed ?? 113);
  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.5;
  const R = Math.min(rect.w, rect.h);
  const base = o.alpha ?? 1;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  for (let i = 0; i < 80; i += 1) {
    const dir = i % 4 === 0 ? -1 : 1;
    const ang = rng() * 6.283 + t * (0.5 + rng() * 0.9) * dir;
    const rad = R * (0.07 + rng() * 0.46) * (0.9 + 0.1 * Math.sin(t * 1.3 + i));
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad * 0.78;
    const tail = 0.08 + rng() * 0.16;
    const x2 = cx + Math.cos(ang - tail * dir) * rad;
    const y2 = cy + Math.sin(ang - tail * dir) * rad * 0.78;
    ctx.strokeStyle = rgba(i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#8fe9ff' : '#b58cff', (0.25 + rng() * 0.45) * base);
    ctx.lineWidth = 1.4 + rng() * 2.6;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.restore();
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

// ---------- atmosphere ----------
function atmoSnow(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 7 + 3);
  const n = front ? 16 : 130;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i += 1) {
    const depth = 0.35 + rng() * 0.65;
    const sp = 0.5 + depth * 0.9;
    const x = rect.x + (((rng() * rect.w + t * 46 * sp + Math.sin(t * 0.7 + i) * 26) % rect.w) + rect.w) % rect.w;
    const y = rect.y + (((rng() * rect.h + t * 120 * sp) % rect.h) + rect.h) % rect.h;
    const r = (front ? 5 : 1.2) + depth * (front ? 9 : 3.4);
    const a = (front ? 0.16 : 0.22) + depth * (front ? 0.2 : 0.5);
    if (r > 4) softDot(ctx, '#eaf9ff', x, y, r, a);
    else { ctx.globalAlpha = a; ctx.fillStyle = '#eaf9ff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }
  }
  ctx.restore();
}

function atmoRain(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 11 + 5);
  const n = front ? 22 : 150;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i += 1) {
    const depth = 0.4 + rng() * 0.6;
    const x = rect.x + (((rng() * rect.w + t * 130 * depth) % rect.w) + rect.w) % rect.w;
    const y = rect.y + (((rng() * rect.h + t * 1500 * depth) % rect.h) + rect.h) % rect.h;
    const len = 26 + depth * 70;
    ctx.strokeStyle = rgba('#cfeaff', (front ? 0.14 : 0.2) + depth * 0.28);
    ctx.lineWidth = 1 + depth * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - len * 0.16, y + len);
    ctx.stroke();
  }
  ctx.restore();
}

function atmoFog(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 13 + 7);
  const n = front ? 2 : 6;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i += 1) {
    const bx = rng(); const by = 0.35 + rng() * 0.5; const sp = 0.12 + rng() * 0.2; const ph = rng() * 6.283;
    const x = rect.x + (((bx + t * sp * 0.12) % 1.2) - 0.1) * rect.w + Math.sin(t * 0.3 + ph) * 80;
    const y = rect.y + by * rect.h + Math.cos(t * 0.25 + ph) * 30;
    const r = (0.28 + rng() * 0.24) * rect.w;
    softDot(ctx, i % 2 ? '#bfe9ff' : '#8fd8ff', x, y, r, (front ? 0.07 : 0.11) + 0.05 * Math.sin(t * 0.6 + i));
  }
  ctx.restore();
}

function atmoDust(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 17 + 9);
  const n = front ? 24 : 140;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i += 1) {
    const depth = 0.3 + rng() * 0.7;
    const x = rect.x + (((rng() * rect.w + t * 22 * depth + Math.sin(t * 0.5 + i * 1.3) * 34) % rect.w) + rect.w) % rect.w;
    const y = rect.y + (((rng() * rect.h - t * 16 * depth + Math.cos(t * 0.4 + i) * 26) % rect.h) + rect.h) % rect.h;
    const r = (front ? 3 : 1) + depth * (front ? 5 : 2.6);
    const a = (0.16 + 0.4 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.8 + rng() * 1.6) + rng() * 6.283), 2)) * (front ? 0.6 : 1);
    if (r > 3.5) softDot(ctx, '#dff6ff', x, y, r, a);
    else { ctx.globalAlpha = a; ctx.fillStyle = '#dff6ff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }
  }
  if (!front) {
    for (let i = 0; i < 3; i += 1) {
      const p = ((t * (0.1 + i * 0.03) + i * 0.33) % 1.4) - 0.2;
      ctx.save();
      ctx.translate(rect.x + p * rect.w, rect.y + rect.h * 0.5);
      ctx.rotate(0.5 + i * 0.16);
      const g = ctx.createLinearGradient(-rect.w * 0.09, 0, rect.w * 0.09, 0);
      g.addColorStop(0, 'rgba(190,240,255,0)');
      g.addColorStop(0.5, 'rgba(190,240,255,0.1)');
      g.addColorStop(1, 'rgba(190,240,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-rect.w * 0.09, -rect.h, rect.w * 0.18, rect.h * 2);
      ctx.restore();
    }
  }
  ctx.restore();
}

function atmoBokeh(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 19 + 11);
  const cols = ['#8fe9ff', '#b58cff', '#ff8fae', '#eaf9ff', '#5fe8ff'];
  const n = front ? 9 : 24;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i += 1) {
    const depth = 0.3 + rng() * 0.7;
    const x = rect.x + (((rng() * rect.w + t * 26 * depth + Math.sin(t * 0.4 + i) * 50) % rect.w) + rect.w) % rect.w;
    const y = rect.y + (((rng() * rect.h - t * 14 * depth + Math.cos(t * 0.35 + i * 1.7) * 40) % rect.h) + rect.h) % rect.h;
    const r = (front ? 26 : 18) + depth * (front ? 60 : 70);
    const a = (0.07 + depth * 0.12) * (0.7 + 0.3 * Math.sin(t * 0.9 + i * 2.1));
    softDot(ctx, cols[i % cols.length], x, y, r, a);
  }
  ctx.restore();
}

function atmoSparks(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 23 + 13);
  const n = front ? 18 : 90;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i += 1) {
    const depth = 0.3 + rng() * 0.7;
    const ang = rng() * 6.283 + t * (0.3 + depth * 0.5);
    const rad = (0.1 + rng() * 0.42) * Math.min(rect.w, rect.h) * (0.9 + 0.1 * Math.sin(t + i));
    const x = rect.x + rect.w * 0.5 + Math.cos(ang) * rad;
    const y = rect.y + rect.h * 0.5 + Math.sin(ang) * rad * 0.75 - ((t * 30 * depth) % 80);
    const r = (front ? 3 : 1.4) + depth * (front ? 5 : 3);
    const a = (0.3 + 0.5 * Math.pow(0.5 + 0.5 * Math.sin(t * (2 + rng() * 3) + rng() * 6.283), 2)) * (front ? 0.6 : 1);
    softDot(ctx, i % 3 === 0 ? '#ffd166' : i % 3 === 1 ? '#8fe9ff' : '#ffffff', x, y, r, a);
  }
  ctx.restore();
}

function atmoEmbers(ctx, env, rect, front) {
  const { t } = env;
  const rng = mulberry32(env.scene.index * 29 + 17);
  const n = front ? 14 : 80;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i += 1) {
    const depth = 0.3 + rng() * 0.7;
    const x = rect.x + (((rng() * rect.w + Math.sin(t * (0.6 + depth) + i) * 60) % rect.w) + rect.w) % rect.w;
    const y = rect.y + rect.h - (((rng() * rect.h + t * (70 + depth * 120)) % rect.h) + rect.h) % rect.h;
    const r = (front ? 3 : 1.2) + depth * (front ? 5 : 3);
    const a = (0.3 + 0.5 * Math.pow(0.5 + 0.5 * Math.sin(t * (3 + rng() * 4) + rng() * 6.283), 2)) * (front ? 0.6 : 1);
    softDot(ctx, i % 3 === 0 ? '#ffd166' : '#ff8f5c', x, y, r, a);
  }
  ctx.restore();
}

export function drawAtmosphere(ctx, env, layer) {
  const kind = env.scene.motion?.kind || 'snow';
  const front = layer === 'front';
  const rect = front ? { x: 0, y: 0, w: W, h: H } : { x: -OVER, y: -OVER, w: W + OVER * 2, h: H + OVER * 2 };
  const seed = env.scene.index * 37 + 5;
  switch (kind) {
    case 'snow': atmoSnow(ctx, env, rect, front); break;
    case 'rain': atmoRain(ctx, env, rect, front); break;
    case 'fog': atmoFog(ctx, env, rect, front); break;
    case 'mist': atmoFog(ctx, env, rect, front); break;
    case 'dust': atmoDust(ctx, env, rect, front); break;
    case 'bokeh': atmoBokeh(ctx, env, rect, front); break;
    case 'sparks': atmoSparks(ctx, env, rect, front); break;
    case 'embers': atmoEmbers(ctx, env, rect, front); break;
    case 'shards': fxShards(ctx, env, rect, { seed, alpha: front ? 0.5 : 1 }); break;
    case 'vortex': fxVortex(ctx, env, rect, { seed, alpha: front ? 0.5 : 1 }); break;
    case 'aurora': if (!front) { fxAurora(ctx, env, rect, { alpha: 0.9 }); fxStars(ctx, env, rect, { seed, alpha: 0.9 }); } break;
    case 'prism': if (!front) fxPrism(ctx, env, rect, {}); break;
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
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 26;
    }
    x.putImageData(img, 0, 0);
    grainTiles.push(c);
  }
}
export function drawGrain(ctx, t) {
  if (!grainTiles) buildGrain();
  const tile = grainTiles[Math.floor(t * 30) % 3];
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.globalCompositeOperation = 'overlay';
  ctx.drawImage(tile, 0, 0, W, H);
  ctx.restore();
}
