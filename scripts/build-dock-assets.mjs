// Builds the three transparent frost assets used by the intro loading bar:
//   assets/dock/frost-ferns.png   frost dendrites creeping in from the top and side edges
//   assets/dock/snow-drift.png    soft snow drift that rests on the top rim
//   assets/dock/ice-crystal.png   high detail six fold ice crystal sprite
// Everything is drawn procedurally from seeded random numbers, so the files are
// deterministic and nothing hangs below the bar like icicles.
import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mulberry32 } from '../src/story-util.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets/dock');
fs.mkdirSync(OUT, { recursive: true });

function diamond(ctx, x, y, r, angle, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(r * 1.8, 0);
  ctx.lineTo(0, r * 0.62);
  ctx.lineTo(-r * 0.9, 0);
  ctx.lineTo(0, -r * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// One feathery side needle on a frost fern, with its own small barbs.
function fernNeedle(ctx, x, y, angle, len, width, depth, rng, alpha) {
  const nx = x + Math.cos(angle) * len;
  const ny = y + Math.sin(angle) * len;
  ctx.strokeStyle = `rgba(228,247,255,${alpha * 0.85})`;
  ctx.lineWidth = Math.max(0.45, width);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(nx, ny);
  ctx.stroke();
  if (depth > 0 && len > 8) {
    const n = Math.max(2, Math.round(len / 10));
    for (let i = 1; i <= n; i += 1) {
      const t = i / (n + 0.5);
      const sx = x + (nx - x) * t;
      const sy = y + (ny - y) * t;
      const sl = len * 0.33 * (1 - t * 0.6);
      for (const s of [-1, 1]) {
        const sa = angle + s * 1.02;
        ctx.strokeStyle = `rgba(242,252,255,${alpha * 0.72})`;
        ctx.lineWidth = Math.max(0.4, width * 0.68);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(sa) * sl, sy + Math.sin(sa) * sl);
        ctx.stroke();
      }
    }
  }
  diamond(ctx, nx, ny, Math.max(0.9, width * 1.1), angle, `rgba(246,253,255,${alpha * 0.85})`);
}

// A curved frost fern frond: tapered spine, pairs of feathery needles and a crystal tip.
function fernFrond(ctx, x0, y0, angle, len, width, depth, rng, alpha) {
  const segs = 7;
  const bend = (rng() - 0.5) * 0.36;
  const pts = [{ x: x0, y: y0, a: angle }];
  let a = angle;
  let px = x0;
  let py = y0;
  for (let i = 1; i <= segs; i += 1) {
    a = angle + bend * (i / segs);
    px += Math.cos(a) * (len / segs);
    py += Math.sin(a) * (len / segs);
    pts.push({ x: px, y: py, a });
  }
  for (let i = 0; i < segs; i += 1) {
    const t = i / segs;
    ctx.strokeStyle = `rgba(240,252,255,${alpha * (0.55 + 0.4 * (1 - t))})`;
    ctx.lineWidth = Math.max(0.55, width * (1 - t * 0.8));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[i].x, pts[i].y);
    ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
    ctx.stroke();
  }
  ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.5})`;
  ctx.lineWidth = Math.max(0.4, width * 0.28);
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i <= segs; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();

  const pairs = Math.max(4, Math.round(len / 14));
  for (let k = 1; k <= pairs; k += 1) {
    const t = k / (pairs + 0.7);
    const fi = t * segs;
    const idx = Math.min(segs - 1, Math.floor(fi));
    const fr = fi - idx;
    const bx = pts[idx].x + (pts[idx + 1].x - pts[idx].x) * fr;
    const by = pts[idx].y + (pts[idx + 1].y - pts[idx].y) * fr;
    const ba = pts[idx].a;
    const nl = len * 0.24 * (1 - t * 0.74) * (0.8 + rng() * 0.4) + 2;
    for (const side of [-1, 1]) {
      const na = ba + side * (0.98 + (rng() - 0.5) * 0.2);
      fernNeedle(ctx, bx, by, na, nl, Math.max(0.5, width * 0.55 * (1 - t * 0.55)), depth, rng, alpha * 0.9);
    }
  }
  const tip = pts[segs];
  diamond(ctx, tip.x, tip.y, Math.max(1.1, width * 0.8), tip.a, `rgba(246,253,255,${alpha * 0.92})`);
}

// ---- 1. Frost ferns overlay (1600x360, drawn over the glass bar). ----
function buildFrost() {
  const W = 1600;
  const H = 360;
  const rng = mulberry32(0x5f05f);
  const crisp = createCanvas(W, H);
  const c = crisp.getContext('2d');

  // Left edge ferns that sweep right into the glass.
  for (let i = 0; i < 10; i += 1) {
    const y0 = 18 + rng() * 274;
    const x0 = 4 + rng() * 40;
    const ang = -0.22 + (y0 / H) * 1.1 + (rng() - 0.5) * 0.32;
    fernFrond(c, x0, y0, ang, 110 + rng() * 150, 1.7 + rng() * 1.8, 2, rng, 0.72 + rng() * 0.24);
  }
  // Right edge ferns that sweep left into the glass.
  for (let i = 0; i < 10; i += 1) {
    const y0 = 18 + rng() * 274;
    const x0 = W - 4 - rng() * 40;
    const ang = Math.PI - (0.75 - (y0 / H) * 0.6) + (rng() - 0.5) * 0.32;
    fernFrond(c, x0, y0, ang, 110 + rng() * 150, 1.7 + rng() * 1.8, 2, rng, 0.72 + rng() * 0.24);
  }
  // Short feathery ferns along the top edge, growing down into the glass only a little.
  for (let i = 0; i < 28; i += 1) {
    const x0 = 40 + (i + 0.3 + rng() * 0.5) * ((W - 80) / 28);
    const nearSide = x0 < 190 || x0 > W - 190;
    const ang = Math.PI / 2 + (rng() - 0.5) * 0.8 - (x0 < W / 2 ? 0.16 : -0.16);
    const len = 24 + rng() * 42 + (nearSide ? 42 : 0);
    fernFrond(c, x0, -6 + rng() * 10, ang, len, 1.1 + rng() * 1.2, 2, rng, 0.68 + rng() * 0.24);
  }
  // Small fern tufts creep up from the bottom corners only. Nothing points down.
  for (let i = 0; i < 6; i += 1) {
    const left = i < 3;
    const x0 = left ? 10 + rng() * 70 : W - 10 - rng() * 70;
    const y0 = H - 6 - rng() * 12;
    const ang = left ? -0.55 + rng() * 0.45 : Math.PI + 0.55 - rng() * 0.45;
    fernFrond(c, x0, y0, ang, 46 + rng() * 58, 1 + rng() * 0.9, 1, rng, 0.5 + rng() * 0.25);
  }

  // Rime speckles and sparkle dust near the edges.
  for (let i = 0; i < 440; i += 1) {
    let x;
    let y;
    if (i < 160) { x = rng() * W; y = rng() * 66; }
    else if (i < 290) { x = rng() < 0.5 ? rng() * 150 : W - rng() * 150; y = rng() * H; }
    else { x = rng() * W; y = H - rng() * 38; }
    const r = 0.5 + rng() * 1.4;
    c.fillStyle = `rgba(235,250,255,${0.2 + rng() * 0.55})`;
    c.beginPath();
    c.arc(x, y, r, 0, 6.283);
    c.fill();
  }

  const haze = createCanvas(W, H);
  const hz = haze.getContext('2d');
  let g = hz.createLinearGradient(0, 0, 170, 0);
  g.addColorStop(0, 'rgba(214,242,255,0.24)');
  g.addColorStop(1, 'rgba(214,242,255,0)');
  hz.fillStyle = g;
  hz.fillRect(0, 0, 170, H);
  g = hz.createLinearGradient(W, 0, W - 170, 0);
  g.addColorStop(0, 'rgba(214,242,255,0.24)');
  g.addColorStop(1, 'rgba(214,242,255,0)');
  hz.fillStyle = g;
  hz.fillRect(W - 170, 0, 170, H);
  g = hz.createLinearGradient(0, 0, 0, 76);
  g.addColorStop(0, 'rgba(224,246,255,0.26)');
  g.addColorStop(1, 'rgba(224,246,255,0)');
  hz.fillStyle = g;
  hz.fillRect(0, 0, W, 76);

  const out = createCanvas(W, H);
  const o = out.getContext('2d');
  o.drawImage(haze, 0, 0);
  o.save();
  o.filter = 'blur(7px)';
  o.globalAlpha = 0.55;
  o.drawImage(crisp, 0, 0);
  o.restore();
  o.drawImage(crisp, 0, 0);
  return out;
}

// ---- 2. Snow drift strip that rests on the top rim (1500x100). ----
function buildSnowDrift() {
  const W = 1500;
  const H = 100;
  const rng = mulberry32(0x5ee0);
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const humps = [];
  for (let i = 0; i < 16; i += 1) humps.push({ c: 30 + rng() * 1440, w: 45 + rng() * 95, a: 16 + rng() * 30 });
  humps.push({ c: 40, w: 130, a: 42 }, { c: 1460, w: 130, a: 42 });
  const contour = (x) => {
    let h = 16;
    for (const hm of humps) h += hm.a * Math.exp(-(((x - hm.c) / hm.w) ** 2));
    h += 2.2 * Math.sin(x * 0.045) + 1.3 * Math.sin(x * 0.13 + 1.7);
    return Math.min(76, Math.max(12, h));
  };
  const tracePath = () => {
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 3) ctx.lineTo(x, H - contour(x));
    ctx.lineTo(W, H);
    ctx.closePath();
  };

  // Soft frost halo behind the drift.
  ctx.save();
  tracePath();
  ctx.shadowColor = 'rgba(205,240,255,0.65)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = 'rgba(232,247,255,0.95)';
  ctx.fill();
  ctx.restore();

  // Snow body.
  ctx.save();
  tracePath();
  ctx.clip();
  const body = ctx.createLinearGradient(0, 20, 0, H);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.45, '#e2f4fd');
  body.addColorStop(0.8, '#aed3e8');
  body.addColorStop(1, '#6e9fbc');
  ctx.fillStyle = body;
  ctx.fillRect(0, 0, W, H);

  // Soft bright and cool pockets give the drift volume.
  for (let i = 0; i < 48; i += 1) {
    const cx = rng() * W;
    const cy = H - contour(cx) + 10 + rng() * 36;
    const rx = 14 + rng() * 34;
    const ry = 5 + rng() * 10;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    const bright = rng() < 0.55;
    rg.addColorStop(0, bright ? 'rgba(255,255,255,0.55)' : 'rgba(92,140,170,0.28)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, 6.283);
    ctx.fill();
    ctx.restore();
  }

  // Rim light along the top contour.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 3) {
    const yy = H - contour(x) + 1.2;
    if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.stroke();

  // Frost dust inside the snow.
  for (let i = 0; i < 280; i += 1) {
    const x = rng() * W;
    const top = H - contour(x);
    const y = top + 3 + rng() * (H - top - 5);
    const r = 0.5 + rng() * 1.1;
    ctx.fillStyle = `rgba(255,255,255,${0.3 + rng() * 0.55})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.283);
    ctx.fill();
  }

  // Cool contact shadow along the bottom so it sits on the glass rim.
  const shade = ctx.createLinearGradient(0, H - 16, 0, H);
  shade.addColorStop(0, 'rgba(12,44,66,0)');
  shade.addColorStop(1, 'rgba(8,30,48,0.42)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, H - 16, W, 16);
  ctx.restore();
  return canvas;
}

// ---- 3. High detail six fold ice crystal sprite (512x512, transparent). ----
function buildIceCrystal() {
  const S = 512;
  const R = 226;
  const rng = mulberry32(0xc0ffee);
  const layer = createCanvas(S, S);
  const ctx = layer.getContext('2d');
  ctx.translate(S / 2, S / 2);

  const arm = () => {
    const grad = ctx.createLinearGradient(R * 0.08, 0, R, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0.98)');
    grad.addColorStop(0.55, 'rgba(214,242,255,0.95)');
    grad.addColorStop(1, 'rgba(150,216,255,0.88)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(R * 0.08, 0);
    ctx.lineTo(R * 0.30, -7);
    ctx.lineTo(R * 0.86, -2.2);
    ctx.lineTo(R * 0.98, 0);
    ctx.lineTo(R * 0.86, 2.2);
    ctx.lineTo(R * 0.30, 7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(R * 0.10, 0);
    ctx.lineTo(R * 0.97, 0);
    ctx.stroke();
    diamond(ctx, R * 0.985, 0, 6, 0, 'rgba(240,252,255,0.95)');

    const branches = [
      { t: 0.24, len: 0.30, w: 3.2 }, { t: 0.38, len: 0.27, w: 2.9 }, { t: 0.52, len: 0.22, w: 2.5 },
      { t: 0.655, len: 0.17, w: 2.1 }, { t: 0.775, len: 0.12, w: 1.7 }, { t: 0.885, len: 0.07, w: 1.3 },
    ];
    for (const b of branches) {
      const bx = R * b.t;
      for (const side of [-1, 1]) {
        const ang = side * (Math.PI / 3);
        const len = R * b.len * (0.94 + rng() * 0.12);
        fernNeedle(ctx, bx, 0, ang, len, b.w, 1, rng, 0.95);
      }
    }
  };

  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    arm();
    ctx.restore();
  }

  // Central hexagon plate and bright core.
  const hex = (r) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };
  hex(36);
  ctx.fillStyle = 'rgba(200,236,255,0.38)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  hex(16);
  ctx.fillStyle = 'rgba(248,254,255,0.9)';
  ctx.fill();

  // Assemble: wide glow, tight glow, then the crisp crystal.
  const out = createCanvas(S, S);
  const o = out.getContext('2d');
  o.save();
  o.globalCompositeOperation = 'lighter';
  o.filter = 'blur(14px)';
  o.globalAlpha = 0.75;
  o.drawImage(layer, 0, 0);
  o.restore();
  o.save();
  o.globalCompositeOperation = 'lighter';
  o.filter = 'blur(3px)';
  o.globalAlpha = 0.55;
  o.drawImage(layer, 0, 0);
  o.restore();
  o.drawImage(layer, 0, 0);
  return out;
}

const files = [
  ['frost-ferns.png', buildFrost()],
  ['snow-drift.png', buildSnowDrift()],
  ['ice-crystal.png', buildIceCrystal()],
];
for (const [name, canvas] of files) {
  const file = path.join(OUT, name);
  fs.writeFileSync(file, canvas.toBuffer('image/png'));
  console.log(`wrote ${path.relative(ROOT, file)} (${canvas.width}x${canvas.height}, ${fs.statSync(file).size} bytes)`);
}
