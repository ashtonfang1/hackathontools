import { GlobalFonts } from '@napi-rs/canvas';
import path from 'node:path';
import { FONT_FILES } from './fonts.mjs';

export const W = 1920;
export const H = 1080;
export const CX = W / 2;
export const CY = H / 2;
export const FPS = 60;
export const BPM = 94;
export const BEAT = 60 / BPM;
export const BEAT_OFFSET = 0.453;

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(t)));
export const easeInCubic = (t) => Math.pow(clamp(t), 3);
export const easeInOutCubic = (t) => { const x = clamp(t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const easeInOutQuad = (t) => { const x = clamp(t); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
export const easeOutBack = (t, s = 1.70158) => { const x = clamp(t); const c3 = s + 1; return 1 + c3 * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hexToRgb(hex) {
  const m = hex.replace('#', '');
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
export function rgba(hex, a) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
export function registerStoryFonts(root) {
  for (const [file, family] of FONT_FILES) {
    GlobalFonts.registerFromPath(path.join(root, 'public/fonts', file), family);
  }
}

const mcache = new Map();
export function metrics(ctx, family, text) {
  const key = `${family}|${text}`;
  let m = mcache.get(key);
  if (!m) {
    ctx.save();
    ctx.font = `400 100px ${family}`;
    // Centred measure so actualBoundingBoxLeft / Right describe the glyph
    // extent around its centre. Width, ascent and descent are unchanged.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const mm = ctx.measureText(text);
    m = {
      w: mm.width, asc: mm.actualBoundingBoxAscent || 74, desc: mm.actualBoundingBoxDescent || 18,
      left: mm.actualBoundingBoxLeft ?? mm.width / 2, right: mm.actualBoundingBoxRight ?? mm.width / 2,
    };
    ctx.restore();
    mcache.set(key, m);
  }
  return m;
}
export function wordW(ctx, family, text, size) {
  return (metrics(ctx, family, text).w * size) / 100;
}

// Draws an image cover-fit into a rect with a focal point.
export function drawCover(ctx, img, x, y, w, h, fx = 0.5, fy = 0.5) {
  const ir = img.width / img.height;
  const br = w / h;
  let sw; let sh; let sx; let sy;
  if (ir > br) { sh = img.height; sw = sh * br; sx = (img.width - sw) * fx; sy = 0; }
  else { sw = img.width; sh = sw / br; sx = 0; sy = (img.height - sh) * fy; }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

export function beatPulse(t, bpm = BPM, offset = BEAT_OFFSET) {
  const beat = 60 / bpm;
  const raw = (t - offset) / beat;
  if (raw < 0) return 0;
  const phase = raw - Math.floor(raw);
  return Math.exp(-phase * 5.6);
}
export function beatInfo(t, bpm = BPM, offset = BEAT_OFFSET) {
  const beat = 60 / bpm;
  const raw = (t - offset) / beat;
  const k = Math.floor(raw);
  const phase = raw - k;
  return { k, phase, pulse: raw < 0 ? 0 : Math.exp(-phase * 5.6), down: k >= 0 && k % 4 === 0 };
}
export function drawTracked(ctx, text, x, y, size, family = 'DMMono', tracking = 0.08, opts = {}) {
  const { fill = '#e9fbff', align = 'left' } = opts;
  ctx.save();
  ctx.font = `400 ${size}px ${family}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = fill;
  const chars = [...String(text)];
  const tr = tracking * size;
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + tr * Math.max(0, chars.length - 1);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  for (let i = 0; i < chars.length; i += 1) { ctx.fillText(chars[i], cx, y); cx += widths[i] + tr; }
  ctx.restore();
  return total;
}

export function formatTime(t) {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
