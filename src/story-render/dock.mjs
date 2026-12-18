import { H, CX, clamp, easeOutCubic, easeInOutCubic, drawTracked } from '../story-util.mjs';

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

const DOCK_ROLES = ['frost', 'snow', 'crystal'];

// Resolves the three frost assets by role. The storyboard owns each role path
// and the loader already checked the files exist, so a missing image is a bug
// and stops the render instead of quietly drawing a plain bar.
function resolveDockAssets(dock, assets) {
  const lookup = assets?.dockAssets;
  const out = {};
  for (const role of DOCK_ROLES) {
    const rel = dock.assets?.[role];
    const img = rel && lookup?.get ? lookup.get(rel) : null;
    if (!img) throw new Error(`missing dock asset for role ${role} (${rel || 'unset'})`);
    out[role] = img;
  }
  return out;
}

function drawCrystal(ctx, img, cx, cy, size, angle, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.globalAlpha *= alpha;
  ctx.drawImage(img, -size / 2, -size / 2, size, size);
  ctx.restore();
}

// Raised frosted glass loading bar. It sits well above the bottom edge, uses
// three frost assets (frost ferns, snow drift, ice crystals) and fills from 0%
// to 100%, then fades out as the song title comes up. Only two short text items
// sit inside it: the label and the percent readout. Nothing hangs below it.
export function drawLoadingDock(ctx, env, tmp, lt, dock) {
  const label = dock.label;
  const dockIn = easeOutCubic(clamp((lt - dock.inStart) / Math.max(0.01, dock.inEnd - dock.inStart)));
  const dockOut = easeInOutCubic(clamp((lt - dock.outStart) / Math.max(0.01, dock.outEnd - dock.outStart)));
  const dockA = dockIn * (1 - dockOut);
  if (dockA <= 0.002) return;

  const progress = progressAt(lt, dock.progressStart, dock.progressEnd);
  const pct = clamp(Math.round(progress * 100), 0, 100);
  const { frostImg, snowImg, crystalImg } = (({ frost, snow, crystal }) => ({ frostImg: frost, snowImg: snow, crystalImg: crystal }))(resolveDockAssets(dock, env.assets));
  const { width: dockW, height: dockH, bottomMargin, pad, radius } = dock.layout;
  const dockX = CX - dockW / 2;
  const dockY = H - bottomMargin - dockH;
  const rowY = dockY + Math.round(dockH * 0.393);
  const trX = dockX + pad;
  const trY = dockY + Math.round(dockH * 0.607);
  const trW = dockW - pad * 2;
  const trH = Math.max(8, Math.round(dockH * 0.107));
  const rise = 16 * (1 - dockIn);

  // Snapshot the frame behind the glass so the bar can blur it for a real frosted look.
  let hasSnapshot = false;
  if (tmp?.ctx && ctx.canvas) {
    try {
      tmp.ctx.save();
      tmp.ctx.setTransform(1, 0, 0, 1, 0, 0);
      tmp.ctx.globalAlpha = 1;
      tmp.ctx.globalCompositeOperation = 'copy';
      tmp.ctx.filter = 'none';
      tmp.ctx.drawImage(ctx.canvas, 0, 0);
      tmp.ctx.restore();
      hasSnapshot = true;
    } catch { hasSnapshot = false; }
  }

  ctx.save();
  ctx.globalAlpha *= dockA;
  ctx.translate(0, rise);

  // Soft drop shadow under the glass.
  ctx.save();
  ctx.shadowColor = 'rgba(0,8,16,0.62)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = 'rgba(12,30,44,0.92)';
  roundRect(ctx, dockX, dockY, dockW, dockH, radius);
  ctx.fill();
  ctx.restore();

  // Frosted glass body: blurred plate, icy tint, edge frost and frost ferns.
  ctx.save();
  roundRect(ctx, dockX, dockY, dockW, dockH, radius);
  ctx.clip();
  if (hasSnapshot) {
    ctx.save();
    ctx.filter = 'blur(16px)';
    ctx.translate(CX, dockY + dockH / 2);
    ctx.scale(1.06, 1.06);
    ctx.translate(-CX, -(dockY + dockH / 2));
    ctx.drawImage(tmp.canvas, 0, 0);
    ctx.restore();
  }
  const dg = ctx.createLinearGradient(0, dockY, 0, dockY + dockH);
  dg.addColorStop(0, 'rgba(196,232,248,0.24)');
  dg.addColorStop(0.5, 'rgba(64,112,142,0.40)');
  dg.addColorStop(1, 'rgba(10,32,50,0.62)');
  ctx.fillStyle = dg;
  ctx.fillRect(dockX, dockY, dockW, dockH);
  const topHaze = ctx.createLinearGradient(0, dockY, 0, dockY + 48);
  topHaze.addColorStop(0, 'rgba(230,248,255,0.30)');
  topHaze.addColorStop(1, 'rgba(230,248,255,0)');
  ctx.fillStyle = topHaze;
  ctx.fillRect(dockX, dockY, dockW, 48);

  // Frost haze hugging the left and right edges, thicker as the load fills.
  let edgeFrost = ctx.createLinearGradient(dockX, 0, dockX + 150, 0);
  edgeFrost.addColorStop(0, `rgba(222,245,255,${0.10 + 0.16 * progress})`);
  edgeFrost.addColorStop(1, 'rgba(222,245,255,0)');
  ctx.fillStyle = edgeFrost;
  ctx.fillRect(dockX, dockY, 150, dockH);
  edgeFrost = ctx.createLinearGradient(dockX + dockW, 0, dockX + dockW - 150, 0);
  edgeFrost.addColorStop(0, `rgba(222,245,255,${0.10 + 0.16 * progress})`);
  edgeFrost.addColorStop(1, 'rgba(222,245,255,0)');
  ctx.fillStyle = edgeFrost;
  ctx.fillRect(dockX + dockW - 150, dockY, 150, dockH);

  // Frost ferns asset creeping in from the top and side edges.
  ctx.save();
  ctx.globalAlpha *= 0.55 + 0.4 * progress;
  ctx.drawImage(frostImg, dockX - 4, dockY - 2, dockW + 8, dockH + 4);
  ctx.restore();
  ctx.restore(); // glass clip

  // Frosted rim.
  roundRect(ctx, dockX + 0.75, dockY + 0.75, dockW - 1.5, dockH - 1.5, radius - 0.5);
  ctx.strokeStyle = 'rgba(222,246,255,0.42)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Snow drift asset resting on the top rim.
  const snowW = dockW + 16;
  const snowH = (snowImg.height * snowW) / snowImg.width;
  ctx.save();
  ctx.shadowColor = 'rgba(2,12,22,0.5)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.drawImage(snowImg, dockX - 8, dockY - snowH + 12, snowW, snowH);
  ctx.restore();

  // High detail ice crystals on the glass rim and lower corners.
  const twinkle = (phase) => 0.82 + 0.18 * Math.sin(lt * 2.1 + phase);
  drawCrystal(ctx, crystalImg, dockX + 4, dockY + dockH * 0.5, 48, 0.2 + lt * 0.05, 0.92 * twinkle(0.2));
  drawCrystal(ctx, crystalImg, dockX + dockW - 4, dockY + dockH * 0.46, 42, 0.5 - lt * 0.04, 0.86 * twinkle(1.7));
  drawCrystal(ctx, crystalImg, dockX + 38, dockY + dockH - 18, 28, lt * 0.06, (0.55 + 0.35 * progress) * twinkle(2.9));
  drawCrystal(ctx, crystalImg, dockX + dockW - 36, dockY + dockH - 18, 24, 0.4 - lt * 0.05, (0.5 + 0.3 * progress) * twinkle(4.1));

  // Top row: short loading label with animated dots on the left, percent on the right.
  ctx.save();
  ctx.shadowColor = 'rgba(2,12,22,0.55)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  const labelW = drawTracked(ctx, label, dockX + pad, rowY, 20, 'PoppinsSemiBold', 0.10, { fill: '#f4fdff' });
  ctx.restore();
  for (let k = 0; k < 3; k += 1) {
    const ph = ((lt * 1.75 - k * 0.2) % 1 + 1) % 1;
    const a = 0.26 + 0.74 * Math.pow(Math.max(0, Math.sin(Math.PI * ph)), 2.4);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.fillStyle = '#d2f4ff';
    ctx.beginPath();
    ctx.arc(dockX + pad + labelW + 17 + k * 11, rowY - 6, 3.2, 0, 6.283);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.shadowColor = 'rgba(2,12,22,0.55)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  drawTracked(ctx, `${pct}%`, dockX + dockW - pad, rowY, 20, 'DMMonoMedium', 0.04, {
    fill: progress >= 1 ? '#f2feff' : '#c4f0ff',
    align: 'right',
  });
  ctx.restore();

  // Frozen progress bar.
  roundRect(ctx, trX, trY, trW, trH, trH / 2);
  const trackBg = ctx.createLinearGradient(0, trY, 0, trY + trH);
  trackBg.addColorStop(0, 'rgba(4,18,30,0.62)');
  trackBg.addColorStop(1, 'rgba(14,40,58,0.62)');
  ctx.fillStyle = trackBg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(214,244,255,0.24)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const fillW = trW * progress;
  if (fillW > 0.5) {
    ctx.save();
    roundRect(ctx, trX, trY, Math.max(trH, fillW), trH, trH / 2);
    ctx.clip();
    const fg = ctx.createLinearGradient(trX, 0, trX + trW, 0);
    fg.addColorStop(0, '#3ea8dc');
    fg.addColorStop(0.55, '#8fdcff');
    fg.addColorStop(1, '#eefcff');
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

    // Frost glow and a small ice glint at the leading edge of the fill.
    const ex = trX + Math.max(trH / 2, Math.min(trW - trH / 2, fillW));
    const eg = ctx.createRadialGradient(ex, trY + trH / 2, 0, ex, trY + trH / 2, 26);
    eg.addColorStop(0, 'rgba(220,248,255,0.8)');
    eg.addColorStop(1, 'rgba(220,248,255,0)');
    ctx.save();
    ctx.fillStyle = eg;
    ctx.fillRect(ex - 28, trY - 26, 56, trH + 52);
    ctx.restore();
    const glint = 1 + 0.2 * Math.sin(lt * 6.2);
    ctx.save();
    ctx.translate(ex, trY + trH / 2);
    ctx.rotate(lt * 0.6);
    ctx.fillStyle = 'rgba(250,254,255,0.95)';
    ctx.beginPath();
    ctx.moveTo(7 * glint, 0);
    ctx.lineTo(0, 3.2 * glint);
    ctx.lineTo(-7 * glint, 0);
    ctx.lineTo(0, -3.2 * glint);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}
