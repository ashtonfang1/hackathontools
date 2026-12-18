import { W, H, CX, CY, clamp, easeOutCubic, easeInOutCubic, metrics } from '../story-util.mjs';
import {
  drawCinemaPlate, drawCinemaFront, drawCinemaVignette, drawCinemaScrim, drawCinemaTitle, drawCinemaArtist,
} from './cinema.mjs';

const seg = (t, a, b) => clamp((t - a) / (b - a));

export function renderOutro(ctx, env, tmp) {
  const { scene, t, pulse, strong } = env;
  const lt = clamp(t - scene.start, 0, scene.duration);
  const phases = scene.background.phases || [];

  // Four calm moving clips crossfade behind the title.
  const cams = [
    (u) => ({ x: 24 - 48 * u, y: -10 + 20 * u, scale: 1.08 + 0.05 * u, rot: -0.010 + 0.020 * u }),
    (u) => ({ x: -28 + 56 * u, y: 12 - 24 * u, scale: 1.11 - 0.03 * u, rot: 0.012 - 0.024 * u }),
    (u) => ({ x: 20 - 40 * u, y: 14 - 28 * u, scale: 1.08 + 0.04 * u, rot: 0.006 * Math.sin(u * 3.1) }),
    (u) => ({ x: -20 + 40 * u, y: -12 + 24 * u, scale: 1.14 - 0.05 * u, rot: -0.008 + 0.016 * u }),
  ];
  const motions = ['rain', 'mist', 'glints', 'dust'];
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

  drawCinemaVignette(ctx, 0.68);
  drawCinemaScrim(ctx, 0.5);

  // Image filled title dives from a seed to fill the frame, then holds over the moving clips.
  const title = 'ICE IN MY VEINS';
  const tm = metrics(ctx, 'Anton', title);
  const finalSize = (0.86 * W) / (tm.w / 100);
  const baseSize = 42;
  const zoom = finalSize / baseSize;
  const finalH = ((tm.asc + tm.desc) * finalSize) / 100;
  const pe = easeInOutCubic(clamp((lt - 1.1) / (4.6 - 1.1)));
  const S = 1 + (zoom - 1) * pe;
  const breathe = 1 + 0.010 * Math.sin(lt * 1.3) + 0.016 * pulse;
  const titleA = clamp((lt - 0.95) / 0.12);
  ctx.save();
  ctx.translate(CX, CY - 10);
  ctx.scale(S * breathe, S * breathe);
  ctx.translate(-CX, -(CY - 10));
  drawCinemaTitle(ctx, env, title, CX, CY - 10, baseSize, {
    alpha: titleA, artScale: zoom * 1.06, pulse, strong, theme: 'ice-veins',
  });
  ctx.restore();
  const artA = easeOutCubic(seg(lt, 2.2, 3.0));
  if (artA > 0.002) drawCinemaArtist(ctx, 'ARTAN', CX, CY + finalH / 2 + 66, 46, { alpha: artA, tracking: 0.36 });

  drawCinemaFront(ctx, env, 'glints', 1);

  // Fade in from black and fade out at the end.
  const fadeIn = easeOutCubic(clamp(lt / 0.8));
  const fadeOut = easeInOutCubic(seg(lt, 18.0, 20.2));
  const dark = Math.max(1 - fadeIn, fadeOut);
  if (dark > 0.002) {
    ctx.fillStyle = `rgba(1,4,11,${dark})`;
    ctx.fillRect(0, 0, W, H);
  }
}
