import { W, H, CX, CY, clamp, lerp, easeOutCubic, easeInOutCubic, easeInCubic, metrics } from '../story-util.mjs';
import {
  drawCinemaPlate, drawCinemaFront, drawCinemaVignette, drawCinemaTitle, drawCinemaArtist,
} from './cinema.mjs';
import { drawLoadingDock } from './dock.mjs';

const seg = (t, a, b) => clamp((t - a) / (b - a));

export function renderIntro(ctx, env, tmp) {
  const { scene, t, pulse, strong } = env;
  // Keep playing past scene.duration so the outgoing intro stays alive through the zoom through.
  const lt = Math.max(0, t);
  const phases = scene.background.phases || [];

  // Phase A: snow falls through a foggy pine forest.
  const aOut = easeInOutCubic(seg(lt, 3.6, 4.4));
  if (aOut < 1 && phases[0]) {
    const u = clamp(lt / 4.4);
    drawCinemaPlate(ctx, env, tmp, {
      clipId: phases[0].clipId, fx: 0.5, fy: 0.5, motion: 'snow',
      cam: { x: -22 + 44 * u, y: 8 - 16 * u, scale: 1.08 + 0.05 * u, rot: 0.006 * Math.sin(lt * 0.6) },
      alpha: 1 - aOut,
    });
  }
  // Phase B: glass shatters across a dark floor with light rain.
  const bIn = easeInOutCubic(seg(lt, 3.6, 4.4));
  const bOut = easeInOutCubic(seg(lt, 7.2, 8.0));
  if (bIn > 0 && bOut < 1 && phases[1]) {
    const u = clamp((lt - 3.6) / 4.4);
    drawCinemaPlate(ctx, env, tmp, {
      clipId: phases[1].clipId, fx: 0.5, fy: 0.5, motion: 'rain',
      cam: { x: 28 - 56 * u, y: -12 + 24 * u, scale: 1.12 - 0.04 * u, rot: -0.012 + 0.024 * u },
      alpha: bIn * (1 - bOut),
    });
  }
  // Phase C: icebergs bay, title dives from a seed to fill the frame.
  const cIn = easeInOutCubic(seg(lt, 7.2, 8.0));
  const uC = clamp((lt - 7.2) / 5.36);
  const camC = { x: -26 + 52 * uC, y: 14 - 28 * uC, scale: 1.07 + 0.05 * uC, rot: 0.008 * Math.sin(lt * 0.55) };
  if (cIn > 0 && phases[2]) {
    drawCinemaPlate(ctx, env, tmp, {
      clipId: phases[2].clipId, fx: 0.5, fy: 0.5, motion: 'snow',
      cam: camC, alpha: cIn,
    });
  }

  drawCinemaVignette(ctx, 0.68);

  // Artist name appears small over the first clip.
  const artA = easeOutCubic(seg(lt, 1.1, 1.8)) * (1 - easeInOutCubic(seg(lt, 3.1, 3.8)));
  if (artA > 0.002) drawCinemaArtist(ctx, 'ARTAN', CX, CY + 8, 64, { alpha: artA, tracking: 0.34 });

  // Image filled title dive over the icebergs.
  const title = 'ICE IN MY VEINS';
  const titleIn = scene.titleIn;
  const tm = metrics(ctx, 'Anton', title);
  const finalSize = (0.86 * W) / (tm.w / 100);
  const baseSize = 42;
  const zoom = finalSize / baseSize;
  const finalH = ((tm.asc + tm.desc) * finalSize) / 100;
  const diveStart = titleIn + 0.15;
  const diveP = clamp((lt - diveStart) / (11.35 - diveStart));
  const pe = easeInOutCubic(diveP);
  const ex = easeInCubic(seg(lt, 11.5, 12.56));
  const S = (1 + (zoom - 1) * pe) * (1 + 0.85 * ex);
  const titleA = clamp((lt - titleIn) / 0.12) * cIn;
  if (titleA > 0.002) {
    ctx.save();
    ctx.translate(CX + camC.x * (1 - pe), CY + camC.y * (1 - pe));
    ctx.rotate(camC.rot * (1 - pe));
    const ws = lerp(camC.scale, 1, pe) * S;
    ctx.scale(ws, ws);
    ctx.translate(-CX, -CY);
    drawCinemaTitle(ctx, env, title, CX, CY - 8, baseSize, {
      alpha: titleA, artScale: zoom * 1.06, pulse, strong, theme: 'ice-veins',
    });
    ctx.restore();
  }
  const art2A = easeOutCubic(seg(lt, 9.2, 10.0)) * (1 - seg(lt, 11.5, 12.0));
  if (art2A > 0.002) drawCinemaArtist(ctx, 'ARTAN', CX, CY + finalH / 2 + 66, 46, { alpha: art2A, tracking: 0.36 });

  // Bottom loading bar: gone by the time the title starts to come up.
  if (scene.dock) drawLoadingDock(ctx, env, tmp, lt, scene.dock);

  drawCinemaFront(ctx, env, 'snow', 1);

  // Fade in from black.
  const fadeIn = easeOutCubic(clamp(lt / 0.9));
  if (fadeIn < 1) {
    ctx.fillStyle = `rgba(1,4,11,${1 - fadeIn})`;
    ctx.fillRect(0, 0, W, H);
  }
}
