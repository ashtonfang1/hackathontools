// Custom image typography with per-word shape finishes and word effects.
// Every word is drawn as a picture: the letter shapes act as a window onto a
// lyric matched image that drifts, zooms and sweeps a sheen inside the letters.
// Each word also gets its own letter silhouette finish (icicle, chipped,
// cracked, dripping, snow capped, flame edged, splintered, glitch cut or
// clean) and its own motion effect (swipe from left or right, letter scale
// wave, or the typography entrance).
import {
  W, CX, CY, BEAT, clamp, lerp, easeOutCubic, easeOutExpo, easeOutBack, rgba, metrics,
} from './story-util.mjs';
import { WORD_THEMES, WORD_FINISHES } from '../scripts/word-themes.mjs';

const ENTER_DUR = { BRUTAL_STACK: 0.22, EDITORIAL_MIX: 0.30, OUTLINE_FILL: 0.26, UI_OVERLAY: 0.28, KINETIC_GRID: 0.26 };
const SWIPE_DUR = 0.50;
const WAVE_DUR = 0.24;

// Seconds from a word's hit until its motion effect has fully landed. Used by
// the renderer and by the scene sheet picker so both stay in step.
export function settleTime(word, style, sceneEnd) {
  if (word.fx === 'wave') {
    const n = word.chars ? word.chars.length : word.display.length;
    return 0.028 * (n - 1) + WAVE_DUR;
  }
  if (word.fx === 'style') return ENTER_DUR[style] || 0.26;
  return clamp(sceneEnd - word.hit + 0.04, 0.16, SWIPE_DUR);
}

function seedOf(s) {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % 9973;
  return (h % 1000) / 1000;
}

function hash01(seed, n) {
  let h = (Math.imul(seed | 0, 374761393) + Math.imul(n | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

let createCanvasFn = null;
export function setCanvasFactory(fn) { createCanvasFn = fn; }

function canvasOf(w, h) {
  if (!createCanvasFn) throw new Error('setCanvasFactory must be called before drawing word art');
  return createCanvasFn(w, h);
}

// ---------- letter shape finishes ----------

function scanContours(ctx, w, h) {
  const data = ctx.getImageData(0, 0, w, h).data;
  const topAt = new Int32Array(w).fill(-1);
  const botAt = new Int32Array(w).fill(-1);
  const leftAt = new Int32Array(h).fill(-1);
  const rightAt = new Int32Array(h).fill(-1);
  for (let y = 0; y < h; y += 1) {
    const row = y * w * 4;
    for (let x = 0; x < w; x += 1) {
      if (data[row + x * 4 + 3] > 40) {
        if (topAt[x] < 0) topAt[x] = y;
        botAt[x] = y;
        if (leftAt[y] < 0) leftAt[y] = x;
        rightAt[y] = x;
      }
    }
  }
  return { w, h, topAt, botAt, leftAt, rightAt };
}

function runsOf(arr) {
  const runs = [];
  let start = -1;
  for (let i = 0; i < arr.length; i += 1) {
    if (arr[i] >= 0) {
      if (start < 0) start = i;
    } else if (start >= 0) {
      runs.push([start, i - 1]);
      start = -1;
    }
  }
  if (start >= 0) runs.push([start, arr.length - 1]);
  return runs;
}

function finishIcicle(canvas, ctx, o) {
  const w = canvas.width;
  const h = canvas.height;
  const { fontPx, seed } = o;
  const sc = scanContours(ctx, w, h);
  const runs = runsOf(sc.botAt);
  let idx = 0;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ffffff';
  for (const [x0, x1] of runs) {
    const runW = x1 - x0 + 1;
    if (runW < fontPx * 0.035) continue;
    const count = Math.max(1, Math.round(runW / (fontPx * 0.105)));
    for (let k = 0; k < count; k += 1) {
      const r1 = hash01(seed, idx * 13 + 1);
      const r2 = hash01(seed, idx * 13 + 2);
      const r3 = hash01(seed, idx * 13 + 3);
      const r4 = hash01(seed, idx * 13 + 4);
      const r5 = hash01(seed, idx * 13 + 5);
      const x = clamp(x0 + runW * ((k + 0.5 + (r1 - 0.5) * 0.55) / count), x0 + 1, x1 - 1);
      const col = Math.round(clamp(x, 0, w - 1));
      const y0 = sc.botAt[col];
      if (y0 < 0) continue;
      const maxLen = h - y0 - 5;
      if (maxLen < fontPx * 0.04) continue;
      const len = Math.min(maxLen, fontPx * (0.10 + 0.36 * Math.pow(r2, 2.0)));
      const wBase = fontPx * (0.032 + 0.036 * r3);
      const lean = (r4 - 0.5) * fontPx * 0.07;
      ctx.beginPath();
      ctx.moveTo(x - wBase / 2, y0 - fontPx * 0.02);
      ctx.quadraticCurveTo(x - wBase * 0.38, y0 + len * 0.52, x + lean, y0 + len);
      ctx.quadraticCurveTo(x + wBase * 0.38, y0 + len * 0.46, x + wBase / 2, y0 - fontPx * 0.02);
      ctx.closePath();
      ctx.fill();
      if (r5 > 0.42) {
        const r6 = hash01(seed, idx * 13 + 6);
        const r7 = hash01(seed, idx * 13 + 7);
        const r8 = hash01(seed, idx * 13 + 8);
        const x2 = clamp(x + (r6 - 0.5) * wBase * 2.0, x0 + 1, x1 - 1);
        const col2 = Math.round(x2);
        const y2 = sc.botAt[col2] >= 0 ? sc.botAt[col2] : y0;
        const len2 = Math.min(h - y2 - 5, len * (0.32 + 0.28 * r7));
        const w2 = wBase * 0.52;
        if (len2 > fontPx * 0.03) {
          ctx.beginPath();
          ctx.moveTo(x2 - w2 / 2, y2 - fontPx * 0.015);
          ctx.quadraticCurveTo(x2 - w2 * 0.3, y2 + len2 * 0.5, x2 + (r8 - 0.5) * fontPx * 0.03, y2 + len2);
          ctx.quadraticCurveTo(x2 + w2 * 0.3, y2 + len2 * 0.45, x2 + w2 / 2, y2 - fontPx * 0.015);
          ctx.closePath();
          ctx.fill();
        }
      }
      idx += 1;
    }
  }
  ctx.restore();
}

function finishDripping(canvas, ctx, o) {
  const w = canvas.width;
  const h = canvas.height;
  const { fontPx, seed } = o;
  const sc = scanContours(ctx, w, h);
  const runs = runsOf(sc.botAt);
  let idx = 0;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ffffff';
  for (const [x0, x1] of runs) {
    const runW = x1 - x0 + 1;
    if (runW < fontPx * 0.035) continue;
    const count = Math.max(1, Math.round(runW / (fontPx * 0.15)));
    for (let k = 0; k < count; k += 1) {
      const r1 = hash01(seed, idx * 11 + 1);
      const r2 = hash01(seed, idx * 11 + 2);
      const r3 = hash01(seed, idx * 11 + 3);
      const r4 = hash01(seed, idx * 11 + 4);
      const r5 = hash01(seed, idx * 11 + 5);
      const x = clamp(x0 + runW * ((k + 0.5 + (r1 - 0.5) * 0.5) / count), x0 + 1, x1 - 1);
      const col = Math.round(clamp(x, 0, w - 1));
      const y0 = sc.botAt[col];
      if (y0 < 0) continue;
      const maxLen = h - y0 - fontPx * 0.13;
      if (maxLen < fontPx * 0.04) continue;
      const len = Math.min(maxLen, fontPx * (0.05 + 0.20 * Math.pow(r2, 1.7)));
      const wBase = fontPx * (0.036 + 0.032 * r3);
      const lean = (r4 - 0.5) * fontPx * 0.045;
      ctx.fillRect(x - wBase * 0.34, y0 - fontPx * 0.02, wBase * 0.68, len * 0.82);
      ctx.beginPath();
      ctx.arc(x + lean * 0.5, y0 + len * 0.72, wBase * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + lean, y0 + len, wBase * 0.58, 0, Math.PI * 2);
      ctx.fill();
      if (r5 > 0.5) {
        ctx.beginPath();
        ctx.arc(x + lean * 1.2, y0 + len + fontPx * 0.075, wBase * 0.26, 0, Math.PI * 2);
        ctx.fill();
      }
      idx += 1;
    }
  }
  ctx.restore();
}

function finishSnowcap(canvas, ctx, o) {
  const w = canvas.width;
  const h = canvas.height;
  const { fontPx, seed } = o;
  const sc = scanContours(ctx, w, h);
  const runs = runsOf(sc.topAt);
  let idx = 0;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ffffff';
  for (const [x0, x1] of runs) {
    const band = fontPx * 0.035;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 2) ctx.lineTo(x, sc.topAt[x] - band);
    ctx.lineTo(x1, sc.topAt[x1] - band);
    for (let x = x1; x >= x0; x -= 2) ctx.lineTo(x, sc.topAt[x] + 2);
    ctx.lineTo(x0, sc.topAt[x0] + 2);
    ctx.closePath();
    ctx.fill();
    const step = Math.max(2, fontPx * 0.045);
    let li = 0;
    for (let x = x0 + step * 0.5; x <= x1 + 0.01; x += step) {
      const col = Math.round(clamp(x, 0, w - 1));
      const r = hash01(seed, idx * 17 + li * 3 + 1);
      const rad = fontPx * (0.042 + 0.05 * Math.pow(r, 1.4));
      const cy = sc.topAt[col] - band - rad * 0.22;
      ctx.beginPath();
      ctx.arc(x, cy, rad, 0, Math.PI * 2);
      ctx.fill();
      li += 1;
    }
    idx += 1;
  }
  ctx.restore();
}

function finishFlame(canvas, ctx, o) {
  const w = canvas.width;
  const h = canvas.height;
  const { fontPx, seed } = o;
  const sc = scanContours(ctx, w, h);
  const runs = runsOf(sc.topAt);
  let idx = 0;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ffffff';
  for (const [x0, x1] of runs) {
    const runW = x1 - x0 + 1;
    if (runW < fontPx * 0.035) continue;
    const count = Math.max(1, Math.round(runW / (fontPx * 0.17)));
    for (let k = 0; k < count; k += 1) {
      const r1 = hash01(seed, idx * 19 + 1);
      const r2 = hash01(seed, idx * 19 + 2);
      const r3 = hash01(seed, idx * 19 + 3);
      const r4 = hash01(seed, idx * 19 + 4);
      const x = clamp(x0 + runW * ((k + 0.5 + (r1 - 0.5) * 0.5) / count), x0 + 1, x1 - 1);
      const col = Math.round(clamp(x, 0, w - 1));
      const y0 = sc.topAt[col] + fontPx * 0.03;
      const maxH = y0 - 4;
      if (maxH < fontPx * 0.07) continue;
      const hF = Math.min(maxH, fontPx * (0.12 + 0.25 * Math.pow(r2, 1.4)));
      const wB = fontPx * (0.052 + 0.03 * r3);
      const lean = (r4 - 0.5) * wB * 2.4;
      // Curved flame tongue: bulges out low, pinches in, then curls to a tip.
      ctx.beginPath();
      ctx.moveTo(x - wB * 0.5, y0);
      ctx.bezierCurveTo(x - wB * 0.95, y0 - hF * 0.28, x - wB * 0.25 + lean * 0.35, y0 - hF * 0.58, x + lean, y0 - hF);
      ctx.bezierCurveTo(x + wB * 0.20 + lean * 0.55, y0 - hF * 0.52, x + wB * 0.95, y0 - hF * 0.24, x + wB * 0.5, y0);
      ctx.closePath();
      ctx.fill();
      idx += 1;
    }
  }
  ctx.restore();
}

function finishSplinter(canvas, ctx, o) {
  const w = canvas.width;
  const h = canvas.height;
  const { fontPx, seed } = o;
  const sc = scanContours(ctx, w, h);
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ffffff';
  const addShard = (bx, by, dx, dy, len, halfW) => {
    let maxLen = len;
    if (dx > 0.01) maxLen = Math.min(maxLen, (w - bx - 4) / dx);
    if (dx < -0.01) maxLen = Math.min(maxLen, (bx - 4) / -dx);
    if (dy > 0.01) maxLen = Math.min(maxLen, (h - by - 4) / dy);
    if (dy < -0.01) maxLen = Math.min(maxLen, (by - 4) / -dy);
    if (maxLen < fontPx * 0.04) return;
    const L = maxLen;
    const px = -dy;
    const py = dx;
    const tx = bx + dx * L;
    const ty = by + dy * L;
    const mx = bx + dx * L * 0.45;
    const my = by + dy * L * 0.45;
    ctx.beginPath();
    ctx.moveTo(bx - dx * fontPx * 0.03 + px * halfW, by - dy * fontPx * 0.03 + py * halfW);
    ctx.lineTo(mx + px * halfW * 0.45, my + py * halfW * 0.45);
    ctx.lineTo(tx, ty);
    ctx.lineTo(mx - px * halfW * 0.45, my - py * halfW * 0.45);
    ctx.lineTo(bx - dx * fontPx * 0.03 - px * halfW, by - dy * fontPx * 0.03 - py * halfW);
    ctx.closePath();
    ctx.fill();
  };
  let idx = 0;
  // Left and right edges.
  for (const side of [-1, 1]) {
    const arr = side < 0 ? sc.leftAt : sc.rightAt;
    for (const [y0, y1] of runsOf(arr)) {
      const step = fontPx * 0.17;
      for (let y = y0 + step * 0.5; y <= y1; y += step) {
        const r1 = hash01(seed, idx * 23 + 1);
        const r2 = hash01(seed, idx * 23 + 2);
        const r3 = hash01(seed, idx * 23 + 3);
        idx += 1;
        if (r1 < 0.36) continue;
        const col = Math.round(clamp(y, 0, h - 1));
        const x = arr[col];
        if (x < 0) continue;
        const ang = (r2 - 0.5) * 1.0;
        const dx = side * Math.cos(ang);
        const dy = Math.sin(ang);
        addShard(x - side * 2, y, dx, dy, fontPx * (0.07 + 0.16 * r3), fontPx * (0.026 + 0.026 * r2));
      }
    }
  }
  // Top and bottom edges.
  for (const side of [-1, 1]) {
    const arr = side < 0 ? sc.topAt : sc.botAt;
    for (const [x0, x1] of runsOf(arr)) {
      const step = fontPx * 0.18;
      for (let x = x0 + step * 0.5; x <= x1; x += step) {
        const r1 = hash01(seed, idx * 23 + 1);
        const r2 = hash01(seed, idx * 23 + 2);
        const r3 = hash01(seed, idx * 23 + 3);
        idx += 1;
        if (r1 < 0.38) continue;
        const col = Math.round(clamp(x, 0, w - 1));
        const y = arr[col];
        if (y < 0) continue;
        const ang = (r2 - 0.5) * 1.0;
        const dx = Math.sin(ang);
        const dy = side * Math.cos(ang);
        addShard(x, y - side * 2, dx, dy, fontPx * (0.07 + 0.16 * r3), fontPx * (0.026 + 0.026 * r2));
      }
    }
  }
  ctx.restore();
}

function finishChipped(canvas, ctx, o) {
  const w = canvas.width;
  const h = canvas.height;
  const { fontPx, seed, font } = o;
  const sc = scanContours(ctx, w, h);
  const depthScale = font.includes('Instrument') ? 0.6 : font.includes('Poppins') ? 0.85 : 1.0;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#ffffff';
  let idx = 0;
  // Top and bottom edges.
  for (const side of [-1, 1]) {
    const arr = side < 0 ? sc.topAt : sc.botAt;
    for (const [x0, x1] of runsOf(arr)) {
      const step = fontPx * 0.095;
      let n = 0;
      for (let x = x0 + step * 0.5; x <= x1; x += step) {
        const r1 = hash01(seed, idx * 29 + n * 5 + 1);
        const r2 = hash01(seed, idx * 29 + n * 5 + 2);
        const r3 = hash01(seed, idx * 29 + n * 5 + 3);
        const r4 = hash01(seed, idx * 29 + n * 5 + 4);
        n += 1;
        if (r1 < 0.28) continue;
        const col = Math.round(clamp(x + (r2 - 0.5) * step * 0.6, 0, w - 1));
        const yy = arr[col];
        if (yy < 0) continue;
        const ww = fontPx * (0.045 + 0.075 * r3);
        const dd = fontPx * (0.035 + 0.075 * r4) * depthScale;
        ctx.beginPath();
        if (side < 0) {
          ctx.moveTo(col - ww * 0.5, yy - 4);
          ctx.lineTo(col - ww * 0.16, yy + dd * 0.55);
          ctx.lineTo(col + ww * 0.08, yy + dd);
          ctx.lineTo(col + ww * 0.5, yy - 4);
        } else {
          ctx.moveTo(col - ww * 0.5, yy + 4);
          ctx.lineTo(col - ww * 0.08, yy - dd);
          ctx.lineTo(col + ww * 0.16, yy - dd * 0.55);
          ctx.lineTo(col + ww * 0.5, yy + 4);
        }
        ctx.closePath();
        ctx.fill();
      }
      idx += 1;
    }
  }
  // Left and right edges.
  for (const side of [-1, 1]) {
    const arr = side < 0 ? sc.leftAt : sc.rightAt;
    for (const [y0, y1] of runsOf(arr)) {
      const step = fontPx * 0.10;
      let n = 0;
      for (let y = y0 + step * 0.5; y <= y1; y += step) {
        const r1 = hash01(seed, idx * 31 + n * 5 + 1);
        const r2 = hash01(seed, idx * 31 + n * 5 + 2);
        const r3 = hash01(seed, idx * 31 + n * 5 + 3);
        const r4 = hash01(seed, idx * 31 + n * 5 + 4);
        n += 1;
        if (r1 < 0.34) continue;
        const row = Math.round(clamp(y + (r2 - 0.5) * step * 0.6, 0, h - 1));
        const xx = arr[row];
        if (xx < 0) continue;
        const hh = fontPx * (0.045 + 0.07 * r3);
        const dd = fontPx * (0.03 + 0.06 * r4) * depthScale;
        ctx.beginPath();
        if (side < 0) {
          ctx.moveTo(xx - 4, row - hh * 0.5);
          ctx.lineTo(xx + dd, row - hh * 0.12);
          ctx.lineTo(xx + dd * 0.7, row + hh * 0.18);
          ctx.lineTo(xx - 4, row + hh * 0.5);
        } else {
          ctx.moveTo(xx + 4, row - hh * 0.5);
          ctx.lineTo(xx - dd, row - hh * 0.18);
          ctx.lineTo(xx - dd * 0.7, row + hh * 0.12);
          ctx.lineTo(xx + 4, row + hh * 0.5);
        }
        ctx.closePath();
        ctx.fill();
      }
      idx += 1;
    }
  }
  ctx.restore();
}

function finishCracked(canvas, ctx, o) {
  const { fontPx, seed, font, top, bottom, left, right } = o;
  const spanX = Math.max(1, right - left);
  const spanY = Math.max(1, bottom - top);
  const thin = font.includes('Instrument') ? 0.65 : 1;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.strokeStyle = '#ffffff';
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'round';
  for (let c = 0; c < 3; c += 1) {
    const r0 = hash01(seed, c * 31 + 1);
    let x = left + spanX * (0.12 + 0.76 * r0);
    let y = top - fontPx * 0.04;
    const drift = (hash01(seed, c * 31 + 2) - 0.5) * fontPx * 0.20;
    const pts = [[x, y]];
    let step = 0;
    while (y < bottom + fontPx * 0.04 && step < 40) {
      const r1 = hash01(seed, c * 31 + 10 + step * 3);
      const r2 = hash01(seed, c * 31 + 11 + step * 3);
      y += fontPx * (0.065 + 0.055 * r1);
      x += drift * 0.35 + (r2 - 0.5) * fontPx * 0.24;
      pts.push([x, y]);
      step += 1;
    }
    ctx.lineWidth = fontPx * (0.016 + 0.010 * hash01(seed, c * 31 + 3)) * thin;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
    if (pts.length > 4) {
      const bi = 2 + Math.floor(hash01(seed, c * 31 + 4) * (pts.length - 4));
      const [bx, by] = pts[bi];
      const dir = hash01(seed, c * 31 + 5) > 0.5 ? 1 : -1;
      let bx2 = bx;
      let by2 = by;
      ctx.beginPath();
      ctx.moveTo(bx2, by2);
      const bsteps = 2 + Math.floor(hash01(seed, c * 31 + 6) * 3);
      for (let s = 0; s < bsteps; s += 1) {
        bx2 += dir * fontPx * (0.07 + 0.06 * hash01(seed, c * 31 + 20 + s * 2));
        by2 += fontPx * (0.02 + 0.06 * hash01(seed, c * 31 + 21 + s * 2));
        ctx.lineTo(bx2, by2);
      }
      ctx.lineWidth = fontPx * 0.012 * thin;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function finishGlitch(canvas, ctx, o) {
  const w = canvas.width;
  const h = canvas.height;
  const { fontPx, seed, top, bottom } = o;
  const spanY = Math.max(1, bottom - top);
  const tmp = canvasOf(w, h);
  tmp.getContext('2d').drawImage(canvas, 0, 0);
  ctx.save();
  for (let b = 0; b < 3; b += 1) {
    const r1 = hash01(seed, b * 23 + 1);
    const r2 = hash01(seed, b * 23 + 2);
    const r3 = hash01(seed, b * 23 + 3);
    const y0 = Math.round(top + spanY * (0.06 + 0.86 * r1));
    const bh = Math.max(2, Math.round(fontPx * (0.022 + 0.045 * r2)));
    const shift = (r3 - 0.5) * 2 * fontPx * 0.075;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, y0, w, bh);
    ctx.beginPath();
    ctx.rect(0, y0, w, bh);
    ctx.clip();
    ctx.drawImage(tmp, shift, 0);
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#ffffff';
  for (let g = 0; g < 2; g += 1) {
    const r1 = hash01(seed, 100 + g * 7 + 1);
    const r2 = hash01(seed, 100 + g * 7 + 2);
    const y = Math.round(top + spanY * (0.1 + 0.8 * r1));
    const hg = Math.max(1, Math.round(fontPx * (0.007 + 0.010 * r2)));
    ctx.fillRect(0, y, w, hg);
  }
  ctx.restore();
}

function applyFinish(canvas, ctx, finish, o) {
  switch (finish) {
    case 'icicle': finishIcicle(canvas, ctx, o); break;
    case 'dripping': finishDripping(canvas, ctx, o); break;
    case 'snowcap': finishSnowcap(canvas, ctx, o); break;
    case 'flame': finishFlame(canvas, ctx, o); break;
    case 'splinter': finishSplinter(canvas, ctx, o); break;
    case 'chipped': finishChipped(canvas, ctx, o); break;
    case 'cracked': finishCracked(canvas, ctx, o); break;
    case 'glitch': finishGlitch(canvas, ctx, o); break;
    default: break;
  }
}

// ---------- rim and shadow ----------

function dilate(ctx, mask, radius) {
  const N = 16;
  for (let ring = 0; ring < 2; ring += 1) {
    const rr = ring === 0 ? radius : radius * 0.55;
    const M = ring === 0 ? N : 10;
    for (let i = 0; i < M; i += 1) {
      const a = (i / M) * Math.PI * 2;
      ctx.drawImage(mask, Math.cos(a) * rr, Math.sin(a) * rr);
    }
  }
  ctx.drawImage(mask, 0, 0);
}

// One rim canvas holds a dark outer ring and a pale inner ring around the
// finished letter silhouette. It is drawn after the art, so the rings sit
// outside the glyph and never cover the image fill.
function buildRim(mask, w, h, rimW, rimColor) {
  const rim = canvasOf(w, h);
  const rc = rim.getContext('2d');
  dilate(rc, mask, rimW * 2.1);
  rc.globalCompositeOperation = 'source-in';
  rc.fillStyle = 'rgba(2,6,14,0.95)';
  rc.fillRect(0, 0, w, h);
  rc.globalCompositeOperation = 'destination-out';
  rc.drawImage(mask, 0, 0);
  rc.globalCompositeOperation = 'source-over';
  const light = canvasOf(w, h);
  const lc = light.getContext('2d');
  dilate(lc, mask, rimW);
  lc.globalCompositeOperation = 'source-in';
  lc.fillStyle = rgba(rimColor, 0.94);
  lc.fillRect(0, 0, w, h);
  lc.globalCompositeOperation = 'destination-out';
  lc.drawImage(mask, 0, 0);
  rc.drawImage(light, 0, 0);
  return rim;
}

function rimWidthFor(style, fontPx) {
  return Math.max(2, fontPx * (style === 'OUTLINE_FILL' ? 0.034 : style === 'EDITORIAL_MIX' ? 0.016 : style === 'UI_OVERLAY' ? 0.026 : 0.022));
}

// ---------- art cache ----------

function ensureArt(env, word, look, artScale, style, themeId) {
  const cache = env.artCache;
  const finished = word.finish || 'clean';
  const k = Math.round(artScale * 100) / 100;
  const key = `${themeId}|${word.font}|${word.size}|${word.display}|${k}|${style}|${finished}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const size = word.size;
  const fontPx = size * k;
  const ext = (WORD_FINISHES[finished] || WORD_FINISHES.clean).ext;
  const padL = Math.ceil(fontPx * ext.l) + 8;
  const padR = Math.ceil(fontPx * ext.r) + 8;
  const padT = Math.ceil(fontPx * ext.t) + 8;
  const padB = Math.ceil(fontPx * ext.b) + 8;
  const Wb = Math.ceil(word.width * k) + padL + padR;
  const Hb = Math.ceil((word.asc + word.desc) * k) + padT + padB;
  const textX = padL + (word.width * k) / 2;
  const textY = padT + word.asc * k;

  const mask = canvasOf(Wb, Hb);
  const mc = mask.getContext('2d');
  mc.font = `400 ${fontPx}px ${word.font}`;
  mc.textAlign = 'center';
  mc.textBaseline = 'alphabetic';
  mc.fillStyle = '#ffffff';
  mc.fillText(word.display, textX, textY);
  const seed = Math.floor(seedOf(word.norm || word.display) * 9973) + 17;
  applyFinish(mask, mc, finished, {
    fontPx, seed, cx: textX, baseline: textY, font: word.font,
    top: textY - word.asc * k, bottom: textY + word.desc * k,
    left: textX - (word.width * k) / 2, right: textX + (word.width * k) / 2,
  });

  const shadow = canvasOf(Wb, Hb);
  const sc = shadow.getContext('2d');
  sc.filter = `blur(${Math.max(2, fontPx * 0.055)}px)`;
  sc.drawImage(mask, fontPx * 0.03, fontPx * 0.05);
  sc.filter = 'none';
  sc.globalCompositeOperation = 'source-in';
  sc.fillStyle = '#000000';
  sc.fillRect(0, 0, Wb, Hb);

  const rimW = rimWidthFor(style, fontPx);
  const rim = buildRim(mask, Wb, Hb, rimW, look.rim);

  const art = canvasOf(Wb, Hb);
  const actx = art.getContext('2d');

  const strips = [];
  if (style === 'KINETIC_GRID' && word.chars && word.chars.length > 1) {
    const chars = word.chars;
    for (let i = 0; i < chars.length; i += 1) {
      const left = i === 0 ? -word.width / 2 : (chars[i - 1].x + chars[i].x) / 2;
      const right = i === chars.length - 1 ? word.width / 2 : (chars[i].x + chars[i + 1].x) / 2;
      const x0 = Math.max(0, Math.floor(textX + left * k) - 2);
      const x1 = Math.min(Wb, Math.ceil(textX + right * k) + 2);
      const bw = Math.max(2, x1 - x0);
      const smask = canvasOf(bw, Hb);
      smask.getContext('2d').drawImage(mask, -x0, 0);
      const srim = canvasOf(bw, Hb);
      srim.getContext('2d').drawImage(rim, -x0, 0);
      const sart = canvasOf(bw, Hb);
      strips.push({
        ch: chars[i].ch, x: (left + right) / 2, ox: x0, oy: 0, bw, bh: Hb, w: bw, h: Hb,
        mask: smask, rim: srim, art: sart, actx: sart.getContext('2d'),
      });
    }
  }

  const entry = {
    key, w: Wb, h: Hb, padL, padR, padT, padB, k, fontPx, textX, textY, mask, shadow, rim, art, actx,
    ox: 0, oy: 0, bw: Wb, bh: Hb, strips, letters: null,
    word, look, style, themeId, finish: finished, display: word.display, font: word.font, seed,
  };
  cache.set(key, entry);
  return entry;
}

// Per-letter pieces for the wave effect. Each letter is built from its own
// glyph and finish so no neighbour pixels travel with it. The image mapping
// still uses the full word box, so the picture stays continuous across letters.
function ensureLetters(art, word) {
  if (art.letters) return art.letters;
  const chars = word.chars || [];
  const letters = [];
  const { k, fontPx, textX, textY, w: Wb, h: Hb } = art;
  const ext = (WORD_FINISHES[art.finish] || WORD_FINISHES.clean).ext;
  const rimW = rimWidthFor(art.style, fontPx);
  const rimMargin = rimW * 2.2 + 4;
  const wordCenterY = textY - ((word.asc - word.desc) / 2) * k;
  const probe = canvasOf(8, 8).getContext('2d');
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const cm = metrics(probe, word.font, ch.ch);
    const gcx = textX + ch.x * k;
    const gLeft = gcx - (cm.left / 100) * fontPx;
    const gRight = gcx + (cm.right / 100) * fontPx;
    const gTop = textY - (cm.asc / 100) * fontPx;
    const gBot = textY + (cm.desc / 100) * fontPx;
    const x0 = Math.max(0, Math.floor(gLeft - ext.l * fontPx - rimMargin));
    const x1 = Math.min(Wb, Math.ceil(gRight + ext.r * fontPx + rimMargin));
    const y0 = Math.max(0, Math.floor(gTop - ext.t * fontPx - rimMargin));
    const y1 = Math.min(Hb, Math.ceil(gBot + ext.b * fontPx + rimMargin));
    const cw = Math.max(2, x1 - x0);
    const chh = Math.max(2, y1 - y0);
    const pmask = canvasOf(cw, chh);
    const pmc = pmask.getContext('2d');
    pmc.font = `400 ${fontPx}px ${word.font}`;
    pmc.textAlign = 'center';
    pmc.textBaseline = 'alphabetic';
    pmc.fillStyle = '#ffffff';
    const localCx = textX - x0 + ch.x * k;
    const localBase = textY - y0;
    pmc.fillText(ch.ch, localCx, localBase);
    applyFinish(pmask, pmc, art.finish, {
      fontPx, seed: art.seed + i * 131 + 7, cx: localCx, baseline: localBase, font: word.font,
      top: localBase - word.asc * k, bottom: localBase + word.desc * k,
      left: localCx - (ch.w * k) / 2, right: localCx + (ch.w * k) / 2,
    });
    const prim = buildRim(pmask, cw, chh, rimW, art.look.rim);
    const part = canvasOf(cw, chh);
    const pactx = part.getContext('2d');
    letters.push({
      ch: ch.ch,
      x: ch.x,
      wLocal: cw / k,
      hLocal: chh / k,
      cxLocal: (x0 + cw / 2 - textX) / k,
      cyLocal: (y0 + chh / 2 - wordCenterY) / k,
      piece: {
        ox: x0, oy: y0, bw: cw, bh: chh, w: cw, h: chh,
        mask: pmask, rim: prim, art: part, actx: pactx,
      },
    });
  }
  art.letters = letters;
  return letters;
}

// Paints the animated image fill into one piece (full word, strip or letter).
// The image mapping and sheen use full word coordinates so pieces join without
// seams. fillPx is the global left to right wipe boundary in art pixels.
function paintPiece(piece, fullW, fullH, themeImg, look, style, t, seed, pulse, dive, fillFrac, fillPx) {
  const c = piece.actx;
  const w = piece.w;
  const h = piece.h;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, w, h);

  const zoomIn = 1.16 + 0.10 * Math.sin(t * 0.42 + seed * 6.283) + 0.05 * pulse + 0.10 * dive;
  const panX = Math.sin(t * 0.31 + seed * 4.1) * 0.055;
  const panY = Math.cos(t * 0.27 + seed * 2.3) * 0.045;
  let drawW = 1;
  let drawH = 1;
  if (themeImg) {
    const ir = themeImg.width / themeImg.height;
    const br = fullW / fullH;
    if (ir > br) { drawH = fullH; drawW = drawH * ir; } else { drawW = fullW; drawH = drawW / ir; }
    const tz = zoomIn * (look.zoom || 1);
    drawW *= tz;
    drawH *= tz;
  }
  const dx0 = (fullW - drawW) / 2 + panX * fullW;
  const dy0 = (fullH - drawH) / 2 + panY * fullH;

  const fill = clamp(fillFrac, 0, 1);
  if (fill > 0.001) {
    let localLimit = piece.bw;
    if (fill < 0.999) localLimit = clamp(fillPx - piece.ox, 0, piece.bw);
    if (localLimit > 0.5) {
      c.save();
      if (localLimit < piece.bw - 0.5) {
        c.beginPath();
        c.rect(0, 0, localLimit * (w / piece.bw), h);
        c.clip();
      }
      c.drawImage(piece.mask, 0, 0);
      c.globalCompositeOperation = 'source-in';
      if (themeImg) {
        const sx = ((piece.ox - dx0) / drawW) * themeImg.width;
        const sy = ((piece.oy - dy0) / drawH) * themeImg.height;
        const sw = (piece.bw / drawW) * themeImg.width;
        const sh = (piece.bh / drawH) * themeImg.height;
        c.drawImage(themeImg, sx, sy, sw, sh, 0, 0, w, h);
      } else {
        c.fillStyle = '#1a2a3a';
        c.fillRect(0, 0, w, h);
      }
      c.globalCompositeOperation = 'source-atop';
      if (look.lift > 0) {
        c.fillStyle = `rgba(255,255,255,${look.lift})`;
        c.fillRect(0, 0, w, h);
      }
      if (look.tint && look.tintAlpha > 0) {
        // Keeps dark patches of an image (black parts of flames, night roads)
        // from reading as empty holes inside the letters.
        c.fillStyle = rgba(look.tint, look.tintAlpha);
        c.fillRect(0, 0, w, h);
      }
      const g = c.createLinearGradient(0, -piece.oy, 0, fullH - piece.oy);
      g.addColorStop(0, 'rgba(255,255,255,0.24)');
      g.addColorStop(0.32, 'rgba(255,255,255,0.04)');
      g.addColorStop(0.58, 'rgba(0,0,0,0.04)');
      g.addColorStop(1, 'rgba(0,0,0,0.54)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      const sp = ((t * 0.52 + seed * 1.7) % 1.7) - 0.35;
      if (sp > -0.3 && sp < 1.3) {
        const gxc = sp * fullW - piece.ox;
        const gx = c.createLinearGradient(gxc - fullW * 0.18, 0, gxc + fullW * 0.18, fullH * 0.25 - piece.oy);
        gx.addColorStop(0, 'rgba(255,255,255,0)');
        gx.addColorStop(0.5, `rgba(255,255,255,${style === 'UI_OVERLAY' ? 0.44 : 0.26})`);
        gx.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = gx;
        c.fillRect(0, 0, w, h);
      }
      c.restore();
    }
  }
}

function paintFull(art, themeImg, t, pulse, dive, fillFrac) {
  const fillPx = art.padL + (art.w - art.padL - art.padR) * clamp(fillFrac);
  paintPiece(art, art.w, art.h, themeImg, art.look, art.style, t, art.seed, pulse, dive, fillFrac, fillPx);
  for (const st of art.strips) {
    paintPiece(st, art.w, art.h, themeImg, art.look, art.style, t, art.seed, pulse, dive, fillFrac, fillPx);
  }
  return fillPx;
}

function drawFullLayers(ctx, art, word) {
  const hw = word.width / 2;
  const hh = (word.asc + word.desc) / 2;
  const x0 = -hw - art.padL / art.k;
  const y0 = -hh - art.padT / art.k;
  const dw = art.w / art.k;
  const dh = art.h / art.k;
  ctx.save();
  ctx.globalAlpha *= 0.88;
  ctx.drawImage(art.shadow, x0, y0, dw, dh);
  ctx.restore();
  ctx.drawImage(art.art, x0, y0, dw, dh);
  ctx.drawImage(art.rim, x0, y0, dw, dh);
}

function drawWord(ctx, env, phrase, word, look, o) {
  const { t, pulse, strong, scene } = env;
  const style = o.style;
  const raw = o.raw;
  const fx = word.fx || 'style';
  const enterDur = ENTER_DUR[style] || 0.26;
  const enter = clamp(raw / enterDur);
  const seed = seedOf(word.norm || word.display);
  const isFocus = word.role === 'focus';
  const artScale = isFocus ? scene.camera.zoom * 1.05 : (phrase.kind === 'hero' ? 1.6 : 1.8);
  const art = ensureArt(env, word, look, artScale, style, phrase.theme);
  const themeImg = env.assets?.themes?.get(phrase.theme) || null;
  const wcx = o.ax + word.x;
  const wcy = o.ay + word.baseline - (word.asc - word.desc) / 2;
  const hw = word.width / 2;
  const hh = (word.asc + word.desc) / 2;
  const exit = o.exit || 0;
  const baseAlpha = (o.alpha ?? 1) * (1 - exit);
  const exitScale = 1 + 0.10 * exit;
  const exitY = -exit * word.size * 0.18;
  const bob = Math.sin(t * 1.6 + seed * 6.283) * word.size * 0.010;
  const sway = Math.sin(t * 1.15 + seed * 4.4) * (word.font === 'InstrumentSerifItalic' ? 0.014 : 0.005);
  const breathe = 1 + 0.010 * Math.sin(t * 2.0 + seed * 3.1) + 0.022 * pulse + (isFocus ? 0.016 * strong : 0.010 * strong);

  // ---- Wave effect: letters scale up and down in a travelling wave ----
  if (fx === 'wave') {
    const letters = ensureLetters(art, word);
    const fillFrac = style === 'OUTLINE_FILL' ? clamp((raw - 0.04) / 0.20) : 1;
    const fillPx = art.padL + (art.w - art.padL - art.padR) * clamp(fillFrac);
    for (const L of letters) {
      paintPiece(L.piece, art.w, art.h, themeImg, look, style, t, art.seed, pulse, o.dive, fillFrac, fillPx);
    }
    if (baseAlpha <= 0.003) return;
    ctx.save();
    ctx.globalAlpha *= baseAlpha;
    ctx.translate(wcx, wcy + bob + exitY);
    const baselineY = (word.asc - word.desc) / 2;
    for (let i = 0; i < letters.length; i += 1) {
      const L = letters[i];
      const lp = clamp((raw - i * 0.028) / WAVE_DUR);
      if (lp <= 0) continue;
      const le = easeOutBack(lp, 1.4);
      const ph = (t / BEAT) * Math.PI * 2 - i * 0.72 + seed * 1.5;
      const wv = Math.sin(ph);
      const wvPos = Math.max(0, wv);
      const enterS = lerp(0.72, 1, le);
      const sx = enterS * (1 + 0.15 * wv + 0.05 * strong * wvPos) * breathe * exitScale;
      const sy = enterS * (1 + 0.28 * wv + 0.10 * strong * wvPos) * breathe * exitScale;
      const ldx = (1 - le) * (i % 2 === 0 ? -1 : 1) * word.size * 0.16;
      const ldy = (1 - easeOutCubic(lp)) * word.size * 0.16 - word.size * 0.035 * wv;
      const lrot = (1 - le) * (i % 2 === 0 ? -1 : 1) * 0.05 + 0.016 * Math.sin(ph * 0.5 + i);
      const la = clamp(lp * 2.4) * clamp(raw / 0.05);
      if (la <= 0.004) continue;
      ctx.save();
      ctx.globalAlpha *= la;
      // Scale around each letter's baseline so tall letters grow upward while
      // the word keeps a steady base line.
      ctx.translate(L.cxLocal + ldx, baselineY + ldy);
      ctx.rotate(lrot);
      ctx.scale(sx, sy);
      const lw = L.wLocal;
      const lh = L.hLocal;
      const ly = L.cyLocal - baselineY - lh / 2;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.62)';
      ctx.shadowBlur = Math.max(2, (art.fontPx / art.k) * 0.10);
      ctx.shadowOffsetX = (art.fontPx / art.k) * 0.025;
      ctx.shadowOffsetY = (art.fontPx / art.k) * 0.045;
      ctx.drawImage(L.piece.art, -lw / 2, ly, lw, lh);
      ctx.restore();
      ctx.drawImage(L.piece.rim, -lw / 2, ly, lw, lh);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // ---- Swipe effect: word slides in from the left or right ----
  if (fx === 'swipe-lr' || fx === 'swipe-rl') {
    const dir = fx === 'swipe-lr' ? -1 : 1;
    const mdir = -dir;
    // Late words get a shorter swipe so the focus word still lands before the cut.
    const swipeDur = settleTime(word, style, scene.end);
    const se = easeOutCubic(clamp(raw / swipeDur));
    // Start just outside the frame edge on the chosen side, then travel across
    // the visible frame to the word's landing spot.
    const startDx = dir < 0
      ? (-160 - word.width / 2 - wcx)
      : (W + 160 + word.width / 2 - wcx);
    const dx = (1 - se) * startDx;
    const sx = 1 + 0.16 * (1 - se);
    const sy = 1 - 0.05 * (1 - se);
    const rot = mdir * 0.035 * (1 - se);
    const fillFrac = style === 'OUTLINE_FILL' ? clamp((raw - 0.05) / 0.24) : 1;
    paintFull(art, themeImg, t, pulse, o.dive, fillFrac);
    const alpha = baseAlpha * clamp(raw / 0.05);
    if (alpha <= 0.003) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(wcx + dx, wcy + bob + exitY);
    ctx.rotate(rot + sway);
    ctx.scale(sx * breathe * exitScale, sy * breathe * exitScale);
    const x0 = -hw - art.padL / art.k;
    const y0 = -hh - art.padT / art.k;
    const dw = art.w / art.k;
    const dh = art.h / art.k;
    const trail = 1 - se;
    if (trail > 0.02) {
      const streakLen = word.width * 1.5 + word.size * 0.8;
      const g = ctx.createLinearGradient(-mdir * streakLen, 0, 0, 0);
      g.addColorStop(0, 'rgba(200,235,255,0)');
      g.addColorStop(0.65, `rgba(200,235,255,${0.14 * trail})`);
      g.addColorStop(1, `rgba(200,235,255,${0.28 * trail})`);
      ctx.fillStyle = g;
      const sx0 = mdir > 0 ? -streakLen : 0;
      ctx.fillRect(sx0, -word.size * 0.20, streakLen, word.size * 0.40);
      for (let k = 1; k <= 3; k += 1) {
        const off = -mdir * trail * (word.width * 0.26 + word.size * 0.20) * k;
        ctx.save();
        ctx.globalAlpha *= (0.28 / k) * trail;
        ctx.translate(off, 0);
        ctx.transform(1, 0, -mdir * 0.10, 1, 0, 0);
        ctx.drawImage(art.art, x0, y0, dw, dh);
        ctx.restore();
      }
    }
    drawFullLayers(ctx, art, word);
    ctx.restore();
    return;
  }

  // ---- Style entrance path ----
  const fillFrac = style === 'OUTLINE_FILL' ? clamp((raw - 0.05) / 0.20) : 1;
  paintFull(art, themeImg, t, pulse, o.dive, fillFrac);
  let dx = 0;
  let dy = 0;
  let sx = 1;
  let sy = 1;
  let rot = 0;
  let ghost = 0;
  if (style === 'BRUTAL_STACK') {
    const e = easeOutExpo(enter);
    sx = lerp(1.42, 1, e);
    sy = sx;
    dy = (1 - e) * word.size * 0.10;
    rot = (1 - e) * 0.022 * (seed > 0.5 ? 1 : -1);
    ghost = clamp(1 - raw / 0.16);
  } else if (style === 'EDITORIAL_MIX') {
    const e = easeOutCubic(enter);
    dy = (1 - e) * word.size * 0.22;
    sx = lerp(0.94, 1, e);
    sy = sx;
    rot = (1 - e) * (word.font === 'InstrumentSerifItalic' ? -0.035 : 0.022);
  } else if (style === 'OUTLINE_FILL') {
    const e = easeOutCubic(enter);
    sx = lerp(1.16, 1, e);
    sy = sx;
    rot = (1 - e) * 0.012 * (seed > 0.5 ? 1 : -1);
  } else if (style === 'UI_OVERLAY') {
    const e = easeOutBack(enter, 1.5);
    sx = lerp(0.80, 1, e);
    sy = sx;
    dy = (1 - easeOutCubic(enter)) * word.size * 0.12;
    rot = (1 - e) * 0.02 * (seed > 0.5 ? 1 : -1);
    ghost = clamp(1 - raw / 0.14);
  } else {
    const e = easeOutCubic(enter);
    sx = lerp(1.10, 1, e);
    sy = sx;
  }
  const alpha = baseAlpha * clamp(raw / 0.06);
  if (alpha <= 0.003) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(wcx + dx, wcy + dy + bob + exitY);
  ctx.rotate(rot + sway);
  ctx.scale(sx * breathe * exitScale, sy * breathe * exitScale);
  const x0 = -hw - art.padL / art.k;
  const y0 = -hh - art.padT / art.k;
  const dw = art.w / art.k;
  const dh = art.h / art.k;

  ctx.save();
  ctx.globalAlpha *= 0.88;
  ctx.drawImage(art.shadow, x0, y0, dw, dh);
  ctx.restore();

  if (ghost > 0.02) {
    const gOff = ghost * word.size * 0.10;
    ctx.save();
    ctx.globalAlpha *= 0.20 * ghost;
    ctx.drawImage(art.art, x0 - gOff, y0, dw, dh);
    ctx.drawImage(art.art, x0 + gOff, y0 + gOff * 0.25, dw, dh);
    ctx.restore();
  }

  if (style === 'KINETIC_GRID' && raw < 0.44 && art.strips.length) {
    for (let i = 0; i < art.strips.length; i += 1) {
      const st = art.strips[i];
      const lp = clamp((raw - i * 0.022) / 0.22);
      if (lp <= 0) continue;
      const le = easeOutBack(lp, 1.6);
      const dir = i % 2 === 0 ? 1 : -1;
      const dir2 = i % 3 === 0 ? -1 : 1;
      const ldx = (1 - le) * dir * word.size * 0.55;
      const ldy = (1 - le) * dir2 * word.size * 0.40;
      const lrot = (1 - le) * dir * 0.50;
      const la = clamp(lp * 2.6);
      ctx.save();
      ctx.globalAlpha *= la;
      ctx.translate(st.x + ldx, ldy);
      ctx.rotate(lrot);
      ctx.drawImage(st.art, -st.bw / (2 * art.k), y0, st.bw / art.k, art.h / art.k);
      ctx.drawImage(st.rim, -st.bw / (2 * art.k), y0, st.bw / art.k, art.h / art.k);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  ctx.drawImage(art.art, x0, y0, dw, dh);
  ctx.drawImage(art.rim, x0, y0, dw, dh);
  ctx.restore();
}

// Draws one phrase (hero or focus) in scene coordinates. The caller sets the
// camera transform. Words appear on their own hit times and stay on screen.
export function drawPhrase(ctx, env, phrase, opts = {}) {
  const { t, scene } = env;
  const style = scene.typography.style;
  const look = WORD_THEMES[phrase.theme];
  if (!look) return;
  const ax = CX + (phrase.offset?.x || 0);
  const ay = CY + (phrase.offset?.y || 0);
  const exit = opts.exit || 0;
  const alpha = opts.alpha ?? 1;
  const dive = phrase.kind === 'focus' ? clamp((t - scene.camera.zoomStart) / scene.camera.zoomDur) : 0;
  for (const row of phrase.rows) {
    for (const word of row.words) {
      const raw = t - word.hit + 0.02;
      if (raw < 0) continue;
      drawWord(ctx, env, phrase, word, look, { ax, ay, raw, exit, alpha, dive, style });
    }
  }
}

// Image filled title art for the intro and outro. Draws one line of text with
// the same picture fill, finish, rim, shadow and sheen as the lyric phrases.
export function drawTitleArt(ctx, env, opts) {
  const {
    text, font, size, x, y, theme, alpha = 1, scale = 1, rotate = 0, artScale = 6,
    fillFrac = 1, pulse = 0, strong = 0, finish = 'icicle',
  } = opts;
  if (alpha <= 0.003) return;
  const look = WORD_THEMES[theme];
  if (!look) return;
  const m = metrics(ctx, font, text);
  const word = {
    id: 'title', text, display: text, norm: `title-${text}`, hit: -999, size, font,
    width: (m.w / 100) * size, asc: (m.asc / 100) * size, desc: (m.desc / 100) * size, chars: null,
    finish, fx: 'style',
  };
  const art = ensureArt(env, word, look, artScale, 'UI_OVERLAY', theme);
  const themeImg = env.assets?.themes?.get(theme) || null;
  const fillPx = art.padL + (art.w - art.padL - art.padR) * clamp(fillFrac);
  paintPiece(art, art.w, art.h, themeImg, look, 'UI_OVERLAY', env.t, art.seed, pulse, 0, fillFrac, fillPx);
  const hw = word.width / 2;
  const hh = (word.asc + word.desc) / 2;
  const x0 = -hw - art.padL / art.k;
  const y0 = -hh - art.padT / art.k;
  const dw = art.w / art.k;
  const dh = art.h / art.k;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rotate);
  ctx.scale(scale, scale);
  ctx.save();
  ctx.globalAlpha *= 0.88;
  ctx.drawImage(art.shadow, x0, y0, dw, dh);
  ctx.restore();
  ctx.drawImage(art.art, x0, y0, dw, dh);
  ctx.drawImage(art.rim, x0, y0, dw, dh);
  ctx.restore();
}
