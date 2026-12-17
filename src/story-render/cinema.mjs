import { W, H, CX, CY, rgba, metrics, wordW, drawCover } from '../story-util.mjs';
import { drawAtmosphere, OVER } from '../story-living.mjs';

// Draws one moving clip phase with its own camera and atmosphere.
export function drawCinemaPlate(ctx, env, tmp, opts) {
  const { clipId, fx = 0.5, fy = 0.5, motion = 'snow', cam = { x: 0, y: 0, scale: 1.12, rot: 0 }, alpha = 1, grade } = opts;
  if (alpha <= 0.002) return;
  const frame = env.frames?.[`${env.scene.id}:${clipId}`];
  const phaseEnv = {
    ...env,
    scene: {
      ...env.scene,
      background: { ...env.scene.background, clipId, fx, fy, grade: grade || env.scene.background.grade },
      motion: { kind: motion },
    },
  };
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(CX + cam.x, CY + cam.y);
  ctx.rotate(cam.rot);
  ctx.scale(cam.scale, cam.scale);
  ctx.translate(-CX, -CY);
  const rect = { x: -OVER, y: -OVER, w: W + OVER * 2, h: H + OVER * 2 };
  if (frame) drawCover(ctx, frame, rect.x, rect.y, rect.w, rect.h, fx, fy);
  else { ctx.fillStyle = '#020812'; ctx.fillRect(rect.x, rect.y, rect.w, rect.h); }
  const g = phaseEnv.scene.background.grade;
  const gg = ctx.createLinearGradient(0, -OVER, 0, H + OVER);
  gg.addColorStop(0, rgba(g.top, 0.22));
  gg.addColorStop(1, rgba(g.bottom, 0.36));
  ctx.fillStyle = gg;
  ctx.fillRect(-OVER, -OVER, W + OVER * 2, H + OVER * 2);
  drawAtmosphere(ctx, phaseEnv, 'back');
  ctx.restore();
}

export function drawCinemaFront(ctx, env, motion, alpha = 1) {
  if (alpha <= 0.002) return;
  const phaseEnv = { ...env, scene: { ...env.scene, motion: { kind: motion } } };
  ctx.save();
  ctx.globalAlpha = alpha;
  drawAtmosphere(ctx, phaseEnv, 'front');
  ctx.restore();
}

export function drawCinemaVignette(ctx, strength = 0.6) {
  const vg = ctx.createRadialGradient(CX, CY, H * 0.3, CX, CY, W * 0.72);
  vg.addColorStop(0, 'rgba(0,3,10,0)');
  vg.addColorStop(0.62, rgba('#00030a', strength * 0.3));
  vg.addColorStop(1, rgba('#00030a', strength));
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

export function drawCinemaScrim(ctx, strength = 0.5) {
  const sg = ctx.createRadialGradient(CX, CY, W * 0.04, CX, CY, W * 0.62);
  sg.addColorStop(0, rgba('#020812', strength));
  sg.addColorStop(0.55, rgba('#020812', strength * 0.42));
  sg.addColorStop(1, rgba('#020812', 0));
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, W, H);
}

export function drawCinemaTitle(ctx, text, cx, cy, size, opts = {}) {
  const { alpha = 1, glow = 0.6, pulse = 0, family = 'Anton' } = opts;
  if (alpha <= 0.002) return;
  const m = metrics(ctx, family, text);
  const baseline = cy + ((m.asc - m.desc) / 2) * (size / 100);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `400 ${size}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(0,5,14,0.78)';
  ctx.fillText(text, cx + size * 0.035, baseline + size * 0.05);
  const g = ctx.createLinearGradient(0, cy - size * 0.5, 0, cy + size * 0.5);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.34, '#e6fbff');
  g.addColorStop(0.62, '#9fe9ff');
  g.addColorStop(0.84, '#3f8fe0');
  g.addColorStop(1, '#8fe4ff');
  ctx.fillStyle = g;
  ctx.shadowColor = rgba('#7fe6ff', 0.9);
  ctx.shadowBlur = size * 0.14 * glow + pulse * size * 0.06;
  ctx.fillText(text, cx, baseline);
  ctx.restore();
}

export function drawCinemaArtist(ctx, text, cx, cy, size, opts = {}) {
  const { alpha = 1, tracking = 0.32, color = '#f6fbff' } = opts;
  if (alpha <= 0.002) return;
  const family = 'InstrumentSerifItalic';
  const m = metrics(ctx, family, text);
  const baseline = cy + ((m.asc - m.desc) / 2) * (size / 100);
  const chars = [...text];
  const tr = tracking * size;
  const widths = chars.map((ch) => wordW(ctx, family, ch, size));
  const total = widths.reduce((a, b) => a + b, 0) + tr * Math.max(0, chars.length - 1);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `400 ${size}px ${family}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  let x = cx - total / 2;
  ctx.fillStyle = 'rgba(0,5,14,0.7)';
  for (let i = 0; i < chars.length; i += 1) { ctx.fillText(chars[i], x + 2, baseline + 3); x += widths[i] + tr; }
  x = cx - total / 2;
  ctx.fillStyle = color;
  ctx.shadowColor = 'rgba(127,230,255,0.55)';
  ctx.shadowBlur = size * 0.18;
  for (let i = 0; i < chars.length; i += 1) { ctx.fillText(chars[i], x, baseline); x += widths[i] + tr; }
  ctx.restore();
}
