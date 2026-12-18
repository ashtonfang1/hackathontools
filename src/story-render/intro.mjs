import { W, H, CX, clamp, lerp, easeOutCubic, easeInOutCubic, rgba, drawTracked } from '../story-util.mjs';
import { drawCinemaPlate, drawCinemaFront, drawCinemaVignette } from './cinema.mjs';
import { loopState } from '../story-loop.mjs';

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

// Stylised snowflake mark for the bio line.
function drawSnowflake(ctx, cx, cy, r, color, lw = 2) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.stroke();
    for (const [p, l] of [[0.50, 0.34], [0.78, 0.22]]) {
      ctx.beginPath();
      ctx.moveTo(0, -r * p);
      ctx.lineTo(-r * l, -r * (p + 0.24));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * p);
      ctx.lineTo(r * l, -r * (p + 0.24));
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.11, 0, 6.283);
  ctx.fill();
  ctx.restore();
}

function drawPin(ctx, cx, cy, h, color, hole) {
  const rr = h * 0.33;
  const topY = cy - h * 0.16;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy + h * 0.5);
  ctx.quadraticCurveTo(cx - rr * 0.9, topY + rr * 0.6, cx - rr * 0.94, topY + rr * 0.25);
  ctx.lineTo(cx + rr * 0.94, topY + rr * 0.25);
  ctx.quadraticCurveTo(cx + rr * 0.9, topY + rr * 0.6, cx, cy + h * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, topY, rr, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = hole;
  ctx.beginPath();
  ctx.arc(cx, topY, rr * 0.42, 0, 6.283);
  ctx.fill();
  ctx.restore();
}

function drawEye(ctx, cx, cy, w, h, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.quadraticCurveTo(0, -h * 0.82, w / 2, 0);
  ctx.quadraticCurveTo(0, h * 0.82, -w / 2, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, h * 0.30, 0, 6.283);
  ctx.fill();
  ctx.restore();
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

export function renderIntro(ctx, env, tmp) {
  const { scene, t } = env;
  const lt = Math.max(0, t - scene.start);
  const phases = scene.background.phases || [];
  const ph = phases[0];
  const info = scene.profile || {};
  const avatar = env.assets?.profileAvatar || null;

  // ---- Background: one calm looping snow forest with a soft crossfade at the seam.
  let fadeAlpha = 0;
  let fadeFrame = null;
  if (ph) {
    const loop = loopState(ph, lt);
    fadeAlpha = easeInOutCubic(loop.fadeProgress);
    fadeFrame = env.frames?.[`${scene.id}:${ph.clipId}:fade`] || null;
    const u = clamp(lt / Math.max(0.1, scene.duration));
    const cam = {
      x: -26 + 52 * u,
      y: 10 - 20 * u,
      scale: 1.10 + 0.05 * u,
      rot: 0.004 * Math.sin(lt * 0.35),
    };
    drawCinemaPlate(ctx, env, tmp, {
      clipId: ph.clipId,
      fx: 0.5,
      fy: 0.5,
      motion: 'snow',
      cam,
      alpha: 1,
      blend: fadeFrame ? { frame: fadeFrame, alpha: fadeAlpha } : null,
    });
  }

  drawCinemaVignette(ctx, 0.64);
  ctx.save();
  ctx.fillStyle = rgba('#071a29', 0.16);
  ctx.fillRect(0, 0, W, H);
  const bottomScrim = ctx.createLinearGradient(0, H * 0.68, 0, H);
  bottomScrim.addColorStop(0, 'rgba(1,6,12,0)');
  bottomScrim.addColorStop(1, 'rgba(1,6,12,0.62)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, H * 0.68, W, H * 0.32);
  ctx.restore();

  // ---- Profile card.
  const cardW = 880;
  const cardH = 452;
  const cardX = CX - cardW / 2;
  const cardY = 280;
  const cardCY = cardY + cardH / 2;
  const cardA = easeOutCubic(seg(lt, 0.25, 1.35));
  const cardFloatY = 4 * Math.sin(lt * 0.7);
  const cardScale = lerp(0.965, 1, cardA) * (1 + 0.0035 * Math.sin(lt * 0.62));

  if (cardA > 0.002) {
    // Snapshot the frame behind the card for the frosted glass fill.
    let hasSnapshot = false;
    try {
      if (tmp?.ctx && ctx.canvas) {
        tmp.ctx.save();
        tmp.ctx.setTransform(1, 0, 0, 1, 0, 0);
        tmp.ctx.globalAlpha = 1;
        tmp.ctx.globalCompositeOperation = 'copy';
        tmp.ctx.filter = 'none';
        tmp.ctx.drawImage(ctx.canvas, 0, 0);
        tmp.ctx.restore();
        hasSnapshot = true;
      }
    } catch { hasSnapshot = false; }

    ctx.save();
    ctx.translate(CX, cardCY + cardFloatY);
    ctx.scale(cardScale, cardScale);
    ctx.translate(-CX, -cardCY);

    // Soft drop shadow under the glass.
    ctx.save();
    ctx.globalAlpha *= cardA;
    ctx.shadowColor = 'rgba(0,6,14,0.62)';
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = 'rgba(14,31,43,0.92)';
    roundRect(ctx, cardX, cardY, cardW, cardH, 34);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha *= cardA;
    roundRect(ctx, cardX, cardY, cardW, cardH, 34);
    ctx.clip();

    // Blurred background plate inside the card.
    if (hasSnapshot) {
      ctx.save();
      ctx.filter = 'blur(12px)';
      ctx.translate(CX, cardCY);
      ctx.scale(1.035, 1.035);
      ctx.translate(-CX, -cardCY);
      ctx.drawImage(tmp.canvas, 0, 0);
      ctx.restore();
    }
    // Glass tint and top sheen.
    const tint = ctx.createLinearGradient(0, cardY, 0, cardY + cardH);
    tint.addColorStop(0, 'rgba(48,80,99,0.50)');
    tint.addColorStop(0.55, 'rgba(31,60,78,0.54)');
    tint.addColorStop(1, 'rgba(17,38,53,0.64)');
    ctx.fillStyle = tint;
    ctx.fillRect(cardX, cardY, cardW, cardH);
    const sheen = ctx.createLinearGradient(0, cardY, 0, cardY + cardH * 0.5);
    sheen.addColorStop(0, 'rgba(220,244,255,0.10)');
    sheen.addColorStop(1, 'rgba(220,244,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(cardX, cardY, cardW, cardH * 0.5);

    // Avatar with a soft ring glow.
    const avatarR = 88;
    const avatarCY = cardY + 126;
    const avatarScale = 1 + 0.012 * Math.sin(lt * 0.9 + 0.4);
    ctx.save();
    ctx.translate(CX, avatarCY);
    ctx.scale(avatarScale, avatarScale);
    ctx.shadowColor = 'rgba(190,232,255,0.55)';
    ctx.shadowBlur = 28;
    ctx.fillStyle = '#163042';
    ctx.beginPath();
    ctx.arc(0, 0, avatarR, 0, 6.283);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(0, 0, avatarR, 0, 6.283);
    ctx.clip();
    if (avatar) {
      // The art has its own white ring at about 0.8125 of the half size.
      const side = (avatarR * 2) / 0.8125;
      ctx.drawImage(avatar, -side / 2, -side / 2, side, side);
    } else {
      ctx.fillStyle = '#28506a';
      ctx.fillRect(-avatarR, -avatarR, avatarR * 2, avatarR * 2);
    }
    ctx.restore();

    // Username.
    ctx.save();
    ctx.font = '400 52px PoppinsBold';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f5fbff';
    ctx.shadowColor = 'rgba(0,8,16,0.55)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 2;
    ctx.fillText(info.handle || 'ashtenz', CX, cardY + 256);
    ctx.restore();

    // Bio line with snowflake mark.
    ctx.save();
    ctx.font = '400 28px PoppinsMedium';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#eef8fd';
    ctx.shadowColor = 'rgba(0,8,16,0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    const bio = info.bio || '// IRON 3 clips below';
    const bioW = ctx.measureText(bio).width;
    const flakeR = 13;
    const gap = 11;
    const bioTotal = bioW + gap + flakeR * 2;
    const bioX = CX - bioTotal / 2;
    const bioY = cardY + 310;
    ctx.fillText(bio, bioX, bioY);
    ctx.restore();
    ctx.save();
    ctx.shadowColor = 'rgba(140,220,255,0.55)';
    ctx.shadowBlur = 8;
    drawSnowflake(ctx, bioX + bioW + gap + flakeR, bioY - 1, flakeR, '#d9f2ff', 2);
    ctx.restore();

    // Location row.
    ctx.save();
    ctx.font = '400 21px PoppinsRegular';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(230,244,252,0.9)';
    const place = info.location || 'Pedra Rija';
    const placeW = ctx.measureText(place).width;
    const pinH = 24;
    const pinW = 16;
    const placeGap = 9;
    const placeTotal = pinW + placeGap + placeW;
    const placeX = CX - placeTotal / 2;
    const placeY = cardY + 358;
    drawPin(ctx, placeX + pinW / 2, placeY, pinH, 'rgba(234,248,255,0.94)', 'rgba(20,42,56,0.92)');
    ctx.fillText(place, placeX + pinW + placeGap, placeY + 1);
    ctx.restore();

    // Views counter, bottom left of the card.
    const viewColor = 'rgba(233,247,254,0.9)';
    drawEye(ctx, cardX + 48, cardY + cardH - 34, 28, 17, viewColor);
    ctx.save();
    ctx.font = '400 21px PoppinsMedium';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = viewColor;
    ctx.fillText(String(info.views ?? 1), cardX + 70, cardY + cardH - 33);
    ctx.restore();

    ctx.restore(); // clip

    // Thin frosted border.
    ctx.save();
    ctx.globalAlpha *= cardA;
    roundRect(ctx, cardX + 0.75, cardY + 0.75, cardW - 1.5, cardH - 1.5, 33.5);
    ctx.strokeStyle = 'rgba(214,240,252,0.20)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    ctx.restore(); // card transform
  }

  // ---- Loading dock at the bottom.
  const dockW = 680;
  const dockH = 112;
  const dockX = CX - dockW / 2;
  const dockY = 900;
  // The dock enters together with the profile card so the first clear frame
  // already shows the loading element.
  const dockIn = easeOutCubic(seg(lt, 0.25, 1.15));
  const pStart = info.progressStart ?? 1.4;
  const pEnd = info.progressEnd ?? 12.05;
  const progress = progressAt(lt, pStart, pEnd);
  const ready = lt >= pEnd;
  // Stay at 99% max until the READY flip, then jump to a full bar and 100%.
  const shownProgress = ready ? 1 : Math.min(progress, 0.99);
  const readyT = lt - pEnd;
  const readyPulse = ready ? Math.exp(-Math.max(0, readyT) * 2.6) : 0;

  if (dockIn > 0.002) {
    const dockFloat = dockY + 20 * (1 - dockIn);
    ctx.save();
    ctx.globalAlpha *= dockIn;

    // Shadow.
    ctx.save();
    ctx.shadowColor = ready ? 'rgba(120,215,255,0.35)' : 'rgba(0,6,14,0.6)';
    ctx.shadowBlur = ready ? 34 + 18 * readyPulse : 36;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = 'rgba(11,27,39,0.92)';
    roundRect(ctx, dockX, dockFloat, dockW, dockH, 30);
    ctx.fill();
    ctx.restore();

    // Glass body.
    ctx.save();
    roundRect(ctx, dockX, dockFloat, dockW, dockH, 30);
    ctx.clip();
    const dg = ctx.createLinearGradient(0, dockFloat, 0, dockFloat + dockH);
    dg.addColorStop(0, ready ? 'rgba(26,54,72,0.78)' : 'rgba(22,46,62,0.76)');
    dg.addColorStop(1, 'rgba(11,26,38,0.82)');
    ctx.fillStyle = dg;
    ctx.fillRect(dockX, dockFloat, dockW, dockH);
    const dsheen = ctx.createLinearGradient(0, dockFloat, 0, dockFloat + 46);
    dsheen.addColorStop(0, 'rgba(220,244,255,0.10)');
    dsheen.addColorStop(1, 'rgba(220,244,255,0)');
    ctx.fillStyle = dsheen;
    ctx.fillRect(dockX, dockFloat, dockW, 46);
    ctx.restore();

    roundRect(ctx, dockX + 0.75, dockFloat + 0.75, dockW - 1.5, dockH - 1.5, 29.5);
    ctx.strokeStyle = ready ? 'rgba(190,236,255,0.36)' : 'rgba(214,240,252,0.20)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Top row: loading label with animated dots on the left, percent on the right.
    const rowY = dockFloat + 39;
    const label = ready ? (info.readyLabel || 'LYRICS READY') : (info.loadingLabel || 'LOADING LYRICS');
    const labelFill = ready ? '#f2fdff' : '#e7f6ff';
    const labelW = drawTracked(ctx, label, dockX + 38, rowY, 20, 'PoppinsSemiBold', 0.085, { fill: labelFill });
    if (!ready) {
      for (let k = 0; k < 3; k += 1) {
        const ph2 = ((lt * 1.75 - k * 0.2) % 1 + 1) % 1;
        const a = 0.26 + 0.74 * Math.pow(Math.max(0, Math.sin(Math.PI * ph2)), 2.4);
        ctx.save();
        ctx.globalAlpha *= a;
        ctx.fillStyle = '#bfeaff';
        ctx.beginPath();
        ctx.arc(dockX + 38 + labelW + 17 + k * 11, rowY - 6, 3.2, 0, 6.283);
        ctx.fill();
        ctx.restore();
      }
    }
    drawTracked(ctx, `${Math.round(shownProgress * 100)}%`, dockX + dockW - 38, rowY, 20, 'DMMonoMedium', 0.04, {
      fill: ready ? '#e2fbff' : '#a3e5ff',
      align: 'right',
    });

    // Progress bar.
    const trX = dockX + 38;
    const trY = dockFloat + 56;
    const trW = dockW - 76;
    const trH = 10;
    roundRect(ctx, trX, trY, trW, trH, trH / 2);
    ctx.fillStyle = 'rgba(224,244,255,0.15)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,245,255,0.10)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const fillW = trW * shownProgress;
    if (fillW > 0.5) {
      ctx.save();
      roundRect(ctx, trX, trY, Math.max(trH, fillW), trH, trH / 2);
      ctx.clip();
      const fg = ctx.createLinearGradient(trX, 0, trX + trW, 0);
      fg.addColorStop(0, '#62c4ec');
      fg.addColorStop(0.62, '#b4ebff');
      fg.addColorStop(1, ready ? '#f2feff' : '#e2f9ff');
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
      if (!ready || readyPulse > 0.02) {
        const ex = trX + Math.max(trH / 2, Math.min(trW - trH / 2, fillW));
        const eg = ctx.createRadialGradient(ex, trY + trH / 2, 0, ex, trY + trH / 2, 26);
        eg.addColorStop(0, 'rgba(210,246,255,0.75)');
        eg.addColorStop(1, 'rgba(210,246,255,0)');
        ctx.save();
        ctx.fillStyle = eg;
        ctx.fillRect(ex - 28, trY - 26, 56, trH + 52);
        ctx.restore();
      }
    }

    // Song caption under the bar.
    drawTracked(ctx, 'ARTAN - ICE IN MY VEINS', CX, dockFloat + 92, 13, 'DMMono', 0.18, {
      fill: 'rgba(214,238,251,0.58)',
      align: 'center',
    });

    ctx.restore();
  }

  drawCinemaFront(ctx, env, 'snow', 1);

  // Fade in from black.
  const fadeIn = easeOutCubic(clamp(lt / 0.75));
  if (fadeIn < 1) {
    ctx.fillStyle = `rgba(1,4,11,${1 - fadeIn})`;
    ctx.fillRect(0, 0, W, H);
  }
}
