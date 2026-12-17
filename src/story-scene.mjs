import {
  W, H, CX, CY, clamp, lerp, easeOutCubic, easeInOutQuad, easeInOutCubic, rgba, beatPulse,
} from './story-util.mjs';
import { drawVideoPlate, drawAtmosphere, OVER } from './story-living.mjs';
import { drawHeroWord, drawFocusWord, drawWhisperWord } from './story-type.mjs';

function wideState(move, u, lt, pulse, strong, index) {
  let x = 0; let y = 0; let scale = 1.1; let rot = 0;
  switch (move) {
    case 'dive-center': x = -34 + 68 * u; y = 16 - 32 * u; scale = 1.1 + 0.04 * u; rot = 0.008 * Math.sin(lt * 0.8 + index); break;
    case 'dive-low': x = 24 - 48 * u; y = -44 + 76 * u; scale = 1.12 + 0.03 * u; rot = -0.012 + 0.006 * Math.sin(lt * 0.7); break;
    case 'dive-left': x = 54 - 108 * u; y = 12 - 24 * u; scale = 1.1 + 0.04 * u; rot = 0.01; break;
    case 'dive-right': x = -54 + 108 * u; y = 12 - 24 * u; scale = 1.1 + 0.04 * u; rot = -0.01; break;
    case 'dive-orbit-left': x = 64 - 128 * u; y = 22 - 44 * u + Math.sin(Math.PI * u) * 22; rot = 0.03 - 0.06 * u; scale = 1.14 - 0.04 * u; break;
    case 'dive-orbit-right': x = -64 + 128 * u; y = 22 - 44 * u + Math.sin(Math.PI * u) * 22; rot = -0.03 + 0.06 * u; scale = 1.14 - 0.04 * u; break;
    case 'dive-crash': scale = 1.06 + 0.1 * easeOutCubic(u); x = -22 + 44 * u; y = 12 - 24 * u; rot = 0.015; break;
    case 'dive-rise': y = 54 - 108 * u; x = -22 + 44 * u; scale = 1.1 + 0.04 * u; rot = -0.01; break;
    case 'dive-fall': y = -54 + 108 * u; x = 22 - 44 * u; scale = 1.1 + 0.04 * u; rot = 0.01; break;
    case 'dive-roll-left': rot = 0.035 - 0.07 * u; x = 32 - 64 * u; y = 12 - 24 * u; scale = 1.12 + 0.02 * u; break;
    case 'dive-roll-right': rot = -0.035 + 0.07 * u; x = -32 + 64 * u; y = 12 - 24 * u; scale = 1.12 + 0.02 * u; break;
    case 'dive-pull': scale = 1.2 - 0.1 * easeOutCubic(u); x = 0; y = 0; rot = 0.01 * Math.sin(lt * 0.7 + index); break;
    case 'dive-arc-left': x = 64 - 128 * u; y = -32 + 64 * u; rot = 0.02 - 0.04 * u; scale = 1.12 + 0.02 * u; break;
    case 'dive-arc-right': x = -64 + 128 * u; y = -32 + 64 * u; rot = -0.02 + 0.04 * u; scale = 1.12 + 0.02 * u; break;
    case 'dive-snap': scale = 1.1 + 0.03 * Math.sin(u * Math.PI); x = 0; y = 0; rot = 0.008 * Math.sin(lt * 2 + index); break;
    default: scale = 1.1 + 0.03 * u; break;
  }
  scale *= 1 + 0.012 * pulse + 0.02 * strong;
  return { x, y, scale, rot };
}

function heroPos(variant, index) {
  if (variant.endsWith('-low')) return { x: CX, y: CY + 118 };
  if (variant.endsWith('-left')) return { x: W * 0.32, y: CY + 8 };
  if (variant.endsWith('-right')) return { x: W * 0.68, y: CY + 8 };
  if (variant.endsWith('-split')) return index % 2 === 0 ? { x: W * 0.32, y: CY + 8 } : { x: W * 0.68, y: CY + 8 };
  return { x: CX, y: CY + 8 };
}

export function renderLyricScene(ctx, env, tmp) {
  const { scene, t } = env;
  const cam = scene.camera;
  const lt = t - scene.start;
  const u = clamp(lt / scene.duration);
  const pulse = env.pulse;
  const strong = env.strong;
  const frame = env.frames?.[`${scene.id}:${scene.background.clipId}`];
  const wide = wideState(cam.move, u, lt, pulse, strong, scene.index);
  const z = clamp((t - cam.zoomStart) / cam.zoomDur);
  const pe = cam.curve === 'settle' ? easeOutCubic(z) : easeInOutQuad(z);
  const wx = wide.x * (1 - pe);
  const wy = wide.y * (1 - pe);
  const wr = wide.rot * (1 - pe);
  const ws = lerp(wide.scale, 1, pe);
  const S = 1 + (cam.zoom - 1) * pe;

  ctx.save();
  ctx.translate(CX + wx + cam.endDx * pe, CY + wy + cam.endDy * pe);
  ctx.rotate(wr + cam.rotation * pe);
  ctx.scale(ws * S, ws * S);
  ctx.translate(-CX, -CY);

  // 1. Moving video plate: the current 60 fps frame of the scene's stock clip.
  drawVideoPlate(ctx, frame, env);

  // 2. Grade wash.
  const grade = scene.background.grade;
  const gg = ctx.createLinearGradient(0, -OVER, 0, H + OVER);
  gg.addColorStop(0, rgba(grade.top, 0.22));
  gg.addColorStop(1, rgba(grade.bottom, 0.34));
  ctx.fillStyle = gg;
  ctx.fillRect(-OVER, -OVER, W + OVER * 2, H + OVER * 2);

  // 3. Soft scrim behind the words so they stay readable on any plate.
  const scrim = grade.scrim ?? 0.5;
  const sg = ctx.createRadialGradient(CX, CY, W * 0.04, CX, CY, W * 0.62);
  sg.addColorStop(0, rgba('#020812', scrim * (0.72 + 0.28 * pe)));
  sg.addColorStop(0.55, rgba('#020812', scrim * 0.34));
  sg.addColorStop(1, rgba('#020812', 0));
  ctx.fillStyle = sg;
  ctx.fillRect(-OVER, -OVER, W + OVER * 2, H + OVER * 2);

  // 4. Back atmosphere moves with the plate.
  drawAtmosphere(ctx, env, 'back');

  // 5. Hero words: one at a time, each with its own entrance and exit.
  const heroes = scene.heroWords;
  const focus = scene.focusWord;
  for (let i = 0; i < heroes.length; i += 1) {
    const w = heroes[i];
    const nextHit = i + 1 < heroes.length ? heroes[i + 1].hit : focus.hit;
    if (t < w.hit - 0.02 || t > nextHit + 0.16) continue;
    const enter = clamp((t - w.hit + 0.02) / 0.26);
    const exit = clamp((t - (nextHit - 0.08)) / 0.16);
    const pos = heroPos(scene.typography.variant, i);
    drawHeroWord(ctx, env, w, {
      x: pos.x, y: pos.y, size: w.size, alpha: 1, enter, exit, index: i, rawEnter: t - w.hit + 0.02,
    });
  }

  // 6. Focus word: small at first, then the camera dives into it until it fills the frame.
  if (t >= focus.hit - 0.02) {
    const alpha = clamp((t - focus.hit + 0.02) / 0.08);
    drawFocusWord(ctx, env, { x: CX, y: CY, size: cam.baseSize, alpha, p: pe });
  }

  ctx.restore();

  // 7. Vignette in screen space.
  const vg = ctx.createRadialGradient(CX, CY, H * 0.32, CX, CY, W * 0.72);
  vg.addColorStop(0, 'rgba(0,3,10,0)');
  vg.addColorStop(0.62, rgba('#00030a', grade.vignette * 0.3));
  vg.addColorStop(1, rgba('#00030a', grade.vignette + 0.12 * pe));
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  // 8. Whisper words: one small word at a time, screen space, never in a corner.
  const whispers = scene.whisperWords;
  let active = null;
  for (const w of whispers) if (w.hit <= t + 1e-6) active = w;
  if (active && t - active.hit < 0.96) {
    const enter = clamp((t - active.hit) / 0.14);
    const exit = clamp((t - active.hit - 0.68) / 0.2);
    const laneY = scene.typography.variant.endsWith('-low') || scene.typography.variant.endsWith('-split') ? H * 0.885 : H * 0.115;
    drawWhisperWord(ctx, env, active, { x: CX, y: laneY, alpha: 1, enter, exit });
  }

  // 10. Sparse foreground particles pass in front of the words.
  drawAtmosphere(ctx, env, 'front');
}
