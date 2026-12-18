import {
  W, H, CX, CY, clamp, lerp, easeOutCubic, easeInOutQuad, rgba,
} from './story-util.mjs';
import { drawVideoPlate, drawAtmosphere, OVER } from './story-living.mjs';
import { drawPhrase } from './story-type.mjs';

// Calm wide camera drift. The dive itself is applied on top of this state.
function wideState(move, u, lt, pulse, strong, index) {
  let x = 0; let y = 0; let scale = 1.07; let rot = 0;
  switch (move) {
    case 'dive-center': x = -22 + 44 * u; y = 10 - 20 * u; scale = 1.07 + 0.03 * u; rot = 0.004 * Math.sin(lt * 0.6 + index); break;
    case 'dive-low': x = 16 - 32 * u; y = -28 + 48 * u; scale = 1.08 + 0.025 * u; rot = -0.006 + 0.003 * Math.sin(lt * 0.55); break;
    case 'dive-left': x = 34 - 68 * u; y = 8 - 16 * u; scale = 1.07 + 0.03 * u; rot = 0.005; break;
    case 'dive-right': x = -34 + 68 * u; y = 8 - 16 * u; scale = 1.07 + 0.03 * u; rot = -0.005; break;
    case 'dive-orbit-left': x = 40 - 80 * u; y = 14 - 28 * u + Math.sin(Math.PI * u) * 14; rot = 0.016 - 0.032 * u; scale = 1.09 - 0.025 * u; break;
    case 'dive-orbit-right': x = -40 + 80 * u; y = 14 - 28 * u + Math.sin(Math.PI * u) * 14; rot = -0.016 + 0.032 * u; scale = 1.09 - 0.025 * u; break;
    case 'dive-crash': scale = 1.05 + 0.06 * easeOutCubic(u); x = -14 + 28 * u; y = 8 - 16 * u; rot = 0.008; break;
    case 'dive-rise': y = 34 - 68 * u; x = -14 + 28 * u; scale = 1.07 + 0.03 * u; rot = -0.005; break;
    case 'dive-fall': y = -34 + 68 * u; x = 14 - 28 * u; scale = 1.07 + 0.03 * u; rot = 0.005; break;
    case 'dive-roll-left': rot = 0.018 - 0.036 * u; x = 20 - 40 * u; y = 8 - 16 * u; scale = 1.08 + 0.015 * u; break;
    case 'dive-roll-right': rot = -0.018 + 0.036 * u; x = -20 + 40 * u; y = 8 - 16 * u; scale = 1.08 + 0.015 * u; break;
    case 'dive-pull': scale = 1.14 - 0.07 * easeOutCubic(u); rot = 0.006 * Math.sin(lt * 0.55 + index); break;
    case 'dive-arc-left': x = 40 - 80 * u; y = -20 + 40 * u; rot = 0.012 - 0.024 * u; scale = 1.08 + 0.015 * u; break;
    case 'dive-arc-right': x = -40 + 80 * u; y = -20 + 40 * u; rot = -0.012 + 0.024 * u; scale = 1.08 + 0.015 * u; break;
    case 'dive-snap': scale = 1.07 + 0.02 * Math.sin(u * Math.PI); rot = 0.004 * Math.sin(lt * 1.5 + index); break;
    default: scale = 1.07 + 0.02 * u; break;
  }
  scale *= 1 + 0.008 * pulse + 0.012 * strong;
  return { x, y, scale, rot };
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

  // 1. Moving video plate: the current 60 fps frame of the scene's calm clip.
  drawVideoPlate(ctx, frame, env);

  // 2. Dark grade wash so the clip stays quiet behind the words.
  const grade = scene.background.grade;
  const gg = ctx.createLinearGradient(0, -OVER, 0, H + OVER);
  gg.addColorStop(0, rgba(grade.top, 0.56));
  gg.addColorStop(0.55, rgba(grade.bottom, 0.46));
  gg.addColorStop(1, rgba(grade.bottom, 0.64));
  ctx.fillStyle = gg;
  ctx.fillRect(-OVER, -OVER, W + OVER * 2, H + OVER * 2);

  // 3. Soft dark scrim behind the words.
  const scrim = (grade.scrim ?? 0.5) * 1.3;
  const sg = ctx.createRadialGradient(CX, CY, W * 0.03, CX, CY, W * 0.60);
  sg.addColorStop(0, rgba('#020812', scrim * (0.78 + 0.22 * pe)));
  sg.addColorStop(0.55, rgba('#020812', scrim * 0.36));
  sg.addColorStop(1, rgba('#020812', 0));
  ctx.fillStyle = sg;
  ctx.fillRect(-OVER, -OVER, W + OVER * 2, H + OVER * 2);

  // 4. Back atmosphere moves with the plate.
  drawAtmosphere(ctx, env, 'back');

  // 5. Hero phrases: multi word blocks that build word by word, then exit.
  const phrases = scene.phrases || [];
  for (let i = 0; i < phrases.length; i += 1) {
    const ph = phrases[i];
    if (ph.kind === 'focus') continue;
    const next = phrases[i + 1];
    const nextStart = next ? next.startHit : scene.end;
    if (t < ph.startHit - 0.05 || t > nextStart + 0.05) continue;
    const exit = clamp((t - (nextStart - 0.10)) / 0.16);
    drawPhrase(ctx, env, ph, { exit });
  }

  // 6. Focus phrase: multi word lockup that the camera dives into.
  const focusPhrase = phrases.find((p) => p.kind === 'focus');
  if (focusPhrase && t >= focusPhrase.startHit - 0.05) {
    drawPhrase(ctx, env, focusPhrase, { exit: 0 });
  }

  ctx.restore();

  // 7. Vignette in screen space.
  const vg = ctx.createRadialGradient(CX, CY, H * 0.30, CX, CY, W * 0.72);
  vg.addColorStop(0, 'rgba(0,3,10,0)');
  vg.addColorStop(0.62, rgba('#00030a', grade.vignette * 0.32));
  vg.addColorStop(1, rgba('#00030a', grade.vignette + 0.10 * pe));
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  // 8. Sparse foreground particles pass in front of the words.
  drawAtmosphere(ctx, env, 'front');
}
