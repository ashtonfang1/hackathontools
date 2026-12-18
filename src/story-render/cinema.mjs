import { W, H, CX, CY, rgba, metrics, wordW, drawCover, clamp } from '../story-util.mjs';
import { drawAtmosphere, OVER } from '../story-living.mjs';
import { drawTitleArt } from '../story-type.mjs';

// Draws one moving clip phase with its own camera and calm atmosphere.
export function drawCinemaPlate(ctx, env, tmp, opts) {
  const { clipId, fx = 0.5, fy = 0.5, motion = 'snow', cam = { x: 0, y: 0, scale: 1.08, rot: 0 }, alpha = 1, grade, frameKey, blend } = opts;
  if (alpha <= 0.002) return;
  const frame = env.frames?.[frameKey || `${env.scene.id}:${clipId}`];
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
  if (blend && blend.frame && blend.alpha > 0.002) {
    ctx.save();
    ctx.globalAlpha = ctx.globalAlpha * clamp(blend.alpha);
    drawCover(ctx, blend.frame, rect.x, rect.y, rect.w, rect.h, fx, fy);
    ctx.restore();
  }
  ctx.globalAlpha = alpha;
  const g = phaseEnv.scene.background.grade;
  const gg = ctx.createLinearGradient(0, -OVER, 0, H + OVER);
  gg.addColorStop(0, rgba(g.top, 0.56));
  gg.addColorStop(0.55, rgba(g.bottom, 0.46));
  gg.addColorStop(1, rgba(g.bottom, 0.64));
  ctx.fillStyle = gg;
  ctx.fillRect(-OVER, -OVER, W + OVER * 2, H + OVER * 2);
  drawAtmosphere(ctx, phaseEnv, 'back');
  ctx.restore();
}

export function drawCinemaFront(ctx, env, motion, alpha = 1) {
  if (alpha <= 0.002) return;
  const phaseEnv = { ...env, scene: { ...env.scene, motion: { kind: motion } } };
  ctx.save();
  ctx.globalAlpha *= alpha;
  drawAtmosphere(ctx, phaseEnv, 'front');
  ctx.restore();
}

export function drawCinemaVignette(ctx, strength = 0.66) {
  const vg = ctx.createRadialGradient(CX, CY, H * 0.3, CX, CY, W * 0.72);
  vg.addColorStop(0, 'rgba(0,3,10,0)');
  vg.addColorStop(0.62, rgba('#00030a', strength * 0.32));
  vg.addColorStop(1, rgba('#00030a', strength));
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

export function drawCinemaScrim(ctx, strength = 0.62) {
  const sg = ctx.createRadialGradient(CX, CY, W * 0.03, CX, CY, W * 0.60);
  sg.addColorStop(0, rgba('#020812', strength));
  sg.addColorStop(0.55, rgba('#020812', strength * 0.4));
  sg.addColorStop(1, rgba('#020812', 0));
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, W, H);
}

// Image filled title. The title letters are a window onto the ice vein art.
export function drawCinemaTitle(ctx, env, text, cx, cy, size, opts = {}) {
  const { alpha = 1, scale = 1, rotate = 0, artScale = 6, fillFrac = 1, pulse = 0, strong = 0, theme = 'ice-veins' } = opts;
  if (alpha <= 0.002) return;
  drawTitleArt(ctx, env, {
    text, font: 'Anton', size, x: cx, y: cy, theme, alpha, scale, rotate, artScale, fillFrac, pulse, strong,
  });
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
  ctx.shadowColor = 'rgba(190,228,245,0.4)';
  ctx.shadowBlur = size * 0.14;
  for (let i = 0; i < chars.length; i += 1) { ctx.fillText(chars[i], x, baseline); x += widths[i] + tr; }
  ctx.restore();
}
