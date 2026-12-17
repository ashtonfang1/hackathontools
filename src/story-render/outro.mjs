import { W, H, CX, CY, clamp, lerp, easeOutCubic, easeInOutCubic, rgba, metrics, beatPulse } from '../story-util.mjs';
import {
  drawCinemaPlate, drawCinemaFront, drawCinemaVignette, drawCinemaScrim, drawCinemaTitle, drawCinemaArtist,
} from './cinema.mjs';

const seg = (t, a, b) => clamp((t - a) / (b - a));

export function renderOutro(ctx, env, tmp) {
  const { scene, t, pulse } = env;
  const lt = clamp(t - scene.start, 0, scene.duration);
  const phases = scene.background.phases || [];

  // Four moving clips crossfade behind the title.
  const cams = [
    (u) => ({ x: 36 - 72 * u, y: -14 + 28 * u, scale: 1.12 + 0.07 * u, rot: -0.015 + 0.03 * u }),
    (u) => ({ x: -44 + 88 * u, y: 16 - 32 * u, scale: 1.16 - 0.04 * u, rot: 0.018 - 0.036 * u }),
    (u) => ({ x: 30 - 60 * u, y: 20 - 40 * u, scale: 1.12 + 0.06 * u, rot: 0.01 * Math.sin(u * 3.1) }),
    (u) => ({ x: -30 + 60 * u, y: -16 + 32 * u, scale: 1.2 - 0.07 * u, rot: -0.012 + 0.024 * u }),
  ];
  const motions = ['bokeh', 'mist', 'snow', 'bokeh'];
  for (let i = 0; i < phases.length; i += 1) {
    const ph = phases[i];
    const aIn = ph.inA <= 0 ? 1 : easeInOutCubic(seg(lt, ph.inA, ph.inB));
    const aOut = easeInOutCubic(seg(lt, ph.outA, ph.outB));
    if (aIn <= 0 || aOut >= 1) continue;
    const u = clamp((lt - ph.inA) / Math.max(0.01, ph.outB - ph.inA));
    drawCinemaPlate(ctx, env, tmp, {
      clipId: ph.clipId, fx: 0.5, fy: 0.5, motion: motions[i % motions.length], cam: cams[i % cams.length](u), alpha: aIn * (1 - aOut),
    });
  }

  drawCinemaVignette(ctx, 0.64);
  drawCinemaScrim(ctx, 0.46);

  // Title dives from a seed to fill the frame, then holds over the moving clips.
  const title = 'ICE IN MY VEINS';
  const tm = metrics(ctx, 'Anton', title);
  const finalSize = (0.86 * W) / (tm.w / 100);
  const baseSize = 42;
  const zoom = finalSize / baseSize;
  const finalH = ((tm.asc + tm.desc) * finalSize) / 100;
  const pe = easeInOutCubic(clamp((lt - 1.1) / (4.6 - 1.1)));
  const S = 1 + (zoom - 1) * pe;
  const breathe = 1 + 0.012 * Math.sin(lt * 1.4) + 0.018 * pulse;
  const titleA = clamp((lt - 0.95) / 0.12);
  ctx.save();
  ctx.translate(CX, CY - 10);
  ctx.scale(S * breathe, S * breathe);
  ctx.translate(-CX, -(CY - 10));
  drawCinemaTitle(ctx, title, CX, CY - 10, baseSize, { alpha: titleA, glow: 0.55 + 0.45 * pe, pulse });
  ctx.restore();
  const artA = easeOutCubic(seg(lt, 2.2, 3.0));
  if (artA > 0.002) drawCinemaArtist(ctx, 'ARTAN', CX, CY + finalH / 2 + 66, 46, { alpha: artA, tracking: 0.36 });

  drawCinemaFront(ctx, env, 'bokeh', 1);

  // Fade in from black and fade out at the end.
  const fadeIn = easeOutCubic(clamp(lt / 0.8));
  const fadeOut = easeInOutCubic(seg(lt, 18.0, 20.2));
  const dark = Math.max(1 - fadeIn, fadeOut);
  if (dark > 0.002) {
    ctx.fillStyle = `rgba(1,4,11,${dark})`;
    ctx.fillRect(0, 0, W, H);
  }
}
