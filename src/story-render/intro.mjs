import { W, H, CX, CY, clamp, lerp, easeOutCubic, easeInOutCubic, easeInCubic, metrics, drawTracked } from '../story-util.mjs';
import {
  drawCinemaPlate, drawCinemaFront, drawCinemaVignette, drawCinemaTitle, drawCinemaArtist,
} from './cinema.mjs';

const seg = (t, a, b) => clamp((t - a) / (b - a));

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

// Monotonic loading curve with short holds so the bar feels like a real load.
const PROGRESS_KEYS = [
  [0.00, 0.00], [0.07, 0.07], [0.13, 0.08], [0.30, 0.29],
  [0.36, 0.30], [0.54, 0.54], [0.60, 0.55], [0.77, 0.77],
  [0.83, 0.78], [0.94, 0.955], [0.985, 0.985], [1.00, 1.00],
];
function progressAt(t, start, end) {
  const raw = clamp((t - start) / Math.max(0.1, end - start));
  let i = 1;
  while (i < PROGRESS_KEYS.length - 1 && raw > PROGRESS_KEYS[i][0]) i += 1;
  const [x0, y0] = PROGRESS_KEYS[i - 1];
  const [x1, y1] = PROGRESS_KEYS[i];
  const u = clamp((raw - x0) / Math.max(1e-6, x1 - x0));
  return y0 + (y1 - y0) * u;
}

// Slim frosted glass loading bar pinned to the bottom of the frame. It fills
// from 0% to 100%, then fades out as the song title comes up. Only two short
// text items sit inside it: the label and the percent readout.
function drawLoadingDock(ctx, lt, dock) {
  const label = dock.label;
  const dockIn = easeOutCubic(clamp((lt - dock.inStart) / Math.max(0.01, dock.inEnd - dock.inStart)));
  const dockOut = easeInOutCubic(clamp((lt - dock.outStart) / Math.max(0.01, dock.outEnd - dock.outStart)));
  const dockA = dockIn * (1 - dockOut);
  if (dockA <= 0.002) return;

  const progress = progressAt(lt, dock.progressStart, dock.progressEnd);
  const pct = clamp(Math.round(progress * 100), 0, 100);
  const dockW = 660;
  const dockH = 92;
  const dockX = CX - dockW / 2;
  // 96 px of clear frame below the bar, so nothing sits on the bottom edge.
  const dockY = 892 + 18 * (1 - dockIn);
  const pad = 34;
  const radius = 28;

  ctx.save();
  ctx.globalAlpha *= dockA;

  // Soft drop shadow under the glass.
  ctx.save();
  ctx.shadowColor = 'rgba(0,6,14,0.6)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = 'rgba(11,27,39,0.92)';
  roundRect(ctx, dockX, dockY, dockW, dockH, radius);
  ctx.fill();
  ctx.restore();

  // Glass body.
  ctx.save();
  roundRect(ctx, dockX, dockY, dockW, dockH, radius);
  ctx.clip();
  const dg = ctx.createLinearGradient(0, dockY, 0, dockY + dockH);
  dg.addColorStop(0, 'rgba(24,50,67,0.78)');
  dg.addColorStop(1, 'rgba(11,26,38,0.82)');
  ctx.fillStyle = dg;
  ctx.fillRect(dockX, dockY, dockW, dockH);
  const dsheen = ctx.createLinearGradient(0, dockY, 0, dockY + 42);
  dsheen.addColorStop(0, 'rgba(220,244,255,0.10)');
  dsheen.addColorStop(1, 'rgba(220,244,255,0)');
  ctx.fillStyle = dsheen;
  ctx.fillRect(dockX, dockY, dockW, 42);
  ctx.restore();

  // Thin frosted border.
  roundRect(ctx, dockX + 0.75, dockY + 0.75, dockW - 1.5, dockH - 1.5, radius - 0.5);
  ctx.strokeStyle = 'rgba(214,240,252,0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Top row: short loading label with animated dots on the left, percent on the right.
  const rowY = dockY + 36;
  const labelW = drawTracked(ctx, label, dockX + pad, rowY, 19, 'PoppinsSemiBold', 0.10, { fill: '#e7f6ff' });
  for (let k = 0; k < 3; k += 1) {
    const ph = ((lt * 1.75 - k * 0.2) % 1 + 1) % 1;
    const a = 0.26 + 0.74 * Math.pow(Math.max(0, Math.sin(Math.PI * ph)), 2.4);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.fillStyle = '#bfeaff';
    ctx.beginPath();
    ctx.arc(dockX + pad + labelW + 16 + k * 11, rowY - 6, 3, 0, 6.283);
    ctx.fill();
    ctx.restore();
  }
  drawTracked(ctx, `${pct}%`, dockX + dockW - pad, rowY, 19, 'DMMonoMedium', 0.04, {
    fill: '#a3e5ff',
    align: 'right',
  });

  // Progress bar.
  const trX = dockX + pad;
  const trY = dockY + 55;
  const trW = dockW - pad * 2;
  const trH = 10;
  roundRect(ctx, trX, trY, trW, trH, trH / 2);
  ctx.fillStyle = 'rgba(224,244,255,0.15)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,245,255,0.10)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const fillW = trW * progress;
  if (fillW > 0.5) {
    ctx.save();
    roundRect(ctx, trX, trY, Math.max(trH, fillW), trH, trH / 2);
    ctx.clip();
    const fg = ctx.createLinearGradient(trX, 0, trX + trW, 0);
    fg.addColorStop(0, '#62c4ec');
    fg.addColorStop(0.62, '#b4ebff');
    fg.addColorStop(1, '#e2f9ff');
    ctx.fillStyle = fg;
    ctx.fillRect(trX, trY, trW, trH);
    // Shimmer sweep inside the filled part.
    const sweep = (((lt + 0.4) % 2.1) / 2.1) * (trW + 240) - 120;
    const sx = trX + sweep;
    const sg = ctx.createLinearGradient(sx - 75, 0, sx + 75, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.5, 'rgba(255,255,255,0.42)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(trX, trY, trW, trH);
    ctx.restore();

    // Soft glow at the leading edge of the fill.
    const ex = trX + Math.max(trH / 2, Math.min(trW - trH / 2, fillW));
    const eg = ctx.createRadialGradient(ex, trY + trH / 2, 0, ex, trY + trH / 2, 24);
    eg.addColorStop(0, 'rgba(210,246,255,0.75)');
    eg.addColorStop(1, 'rgba(210,246,255,0)');
    ctx.save();
    ctx.fillStyle = eg;
    ctx.fillRect(ex - 26, trY - 24, 52, trH + 48);
    ctx.restore();
  }

  ctx.restore();
}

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
  if (scene.dock) drawLoadingDock(ctx, lt, scene.dock);

  drawCinemaFront(ctx, env, 'snow', 1);

  // Fade in from black.
  const fadeIn = easeOutCubic(clamp(lt / 0.9));
  if (fadeIn < 1) {
    ctx.fillStyle = `rgba(1,4,11,${1 - fadeIn})`;
    ctx.fillRect(0, 0, W, H);
  }
}
