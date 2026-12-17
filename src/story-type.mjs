// Word animation systems. No lines, bars, boxes, underlines or corner marks.
// Only the words move: slam, tracking, hollow to solid, glass sheen, letter fly in.
import {
  W, H, CX, CY, clamp, lerp, smooth, easeOutCubic, easeOutExpo, easeOutBack, easeInCubic, rgba, metrics, wordW,
} from './story-util.mjs';

const INK = '#f4fbff';

function centerBaseline(ctx, family, text, y, size) {
  const m = metrics(ctx, family, text);
  return y + ((m.asc - m.desc) / 2) * (size / 100);
}

function setFont(ctx, size, family) {
  ctx.font = `400 ${size}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
}

function trackedLayout(ctx, text, family, size, trackingEm) {
  const chars = [...text];
  const tr = trackingEm * size;
  const widths = chars.map((ch) => wordW(ctx, family, ch, size));
  const total = widths.reduce((a, b) => a + b, 0) + tr * Math.max(0, chars.length - 1);
  const out = [];
  let x = -total / 2;
  for (let i = 0; i < chars.length; i += 1) {
    out.push({ ch: chars[i], x: x + widths[i] / 2, w: widths[i] });
    x += widths[i] + tr;
  }
  return { letters: out, total };
}

function fillTracked(ctx, text, cx, baseline, size, family, trackingEm, fill, opts = {}) {
  const { letters } = trackedLayout(ctx, text, family, size, trackingEm);
  ctx.save();
  setFont(ctx, size, family);
  ctx.textAlign = 'left';
  if (opts.shadow) {
    ctx.fillStyle = opts.shadow;
    for (const l of letters) ctx.fillText(l.ch, cx + l.x - l.w / 2 + (opts.sx ?? 0), baseline + (opts.sy ?? 0));
  }
  ctx.fillStyle = fill;
  if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = opts.glowBlur ?? size * 0.1; }
  for (const l of letters) ctx.fillText(l.ch, cx + l.x - l.w / 2, baseline);
  ctx.restore();
}

function strokeTracked(ctx, text, cx, baseline, size, family, trackingEm, stroke, lineWidth, alpha = 1) {
  const { letters } = trackedLayout(ctx, text, family, size, trackingEm);
  ctx.save();
  setFont(ctx, size, family);
  ctx.textAlign = 'left';
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  for (const l of letters) ctx.strokeText(l.ch, cx + l.x - l.w / 2, baseline);
  ctx.restore();
}

function iceGradient(ctx, y, size, accent = false) {
  const g = ctx.createLinearGradient(0, y - size * 0.5, 0, y + size * 0.5);
  if (accent) {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.42, '#c8f6ff');
    g.addColorStop(0.78, '#5fe0ff');
    g.addColorStop(1, '#2f9fe8');
  } else {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, '#e2f7ff');
    g.addColorStop(0.8, '#93dcff');
    g.addColorStop(1, '#4aa8e8');
  }
  return g;
}

function warmGradient(ctx, y, size) {
  const g = ctx.createLinearGradient(0, y - size * 0.5, 0, y + size * 0.5);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.5, '#fff1e4');
  g.addColorStop(1, '#ffc9a8');
  return g;
}

function glassGradient(ctx, y, size) {
  const g = ctx.createLinearGradient(0, y - size * 0.5, 0, y + size * 0.5);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.24, '#e6fbff');
  g.addColorStop(0.5, '#9fe9ff');
  g.addColorStop(0.72, '#3f8fe0');
  g.addColorStop(0.88, '#123f7a');
  g.addColorStop(1, '#8fe4ff');
  return g;
}

function glassHighlight(ctx, cx, baseline, size, text, family, t, seed, strength = 0.6) {
  const w = wordW(ctx, family, text, size);
  const p = ((t * 0.6 + seed * 0.37) % 1.5) - 0.25;
  const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  const pos = clamp(p, 0, 1);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(Math.max(0, pos - 0.14), 'rgba(255,255,255,0)');
  g.addColorStop(pos, `rgba(255,255,255,${strength})`);
  g.addColorStop(Math.min(1, pos + 0.14), 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save();
  setFont(ctx, size, family);
  ctx.fillStyle = g;
  ctx.fillText(text, cx, baseline);
  ctx.restore();
}

// ---------------- hero words ----------------
export function drawHeroWord(ctx, env, word, opts) {
  const { t, pulse, scene } = env;
  const { style, variant } = scene.typography;
  const { x, y, size, alpha, enter, exit, index } = opts;
  if (alpha <= 0.004) return;
  const accent = scene.background.palette.accent;

  if (style === 'BRUTAL_STACK') {
    const text = word.text.toUpperCase();
    const family = 'Anton';
    const baseline = centerBaseline(ctx, family, text, y, size);
    const e = easeOutExpo(enter);
    let sx = 1; let sy = 1; let dx = 0; let dy = 0; let rot = 0;
    if (variant === 'slam-center') { sx = lerp(1.55, 1, e); sy = sx; }
    else if (variant === 'slam-low') { dy = lerp(size * 0.72, 0, e); sx = lerp(1.08, 1, e); sy = sx; }
    else if (variant === 'slam-left') { dx = lerp(-W * 0.2, 0, e); sx = lerp(1.12, 1, e); sy = sx; }
    else if (variant === 'slam-right') { dx = lerp(W * 0.2, 0, e); sx = lerp(1.12, 1, e); sy = sx; }
    else { sy = lerp(0.22, 1, e); sx = lerp(1.18, 1, e); }
    const breathe = 1 + 0.01 * Math.sin(t * 2.1 + index * 1.7) + 0.022 * pulse;
    sx *= breathe * (1 + 0.16 * exit); sy *= breathe * (1 + 0.16 * exit);
    ctx.save();
    ctx.globalAlpha *= alpha * (1 - exit);
    ctx.translate(x + dx, y + dy);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    ctx.translate(-x, -y);
    setFont(ctx, size, family);
    // motion blur ghosts while the word lands
    if (enter < 0.9) {
      const gOff = (1 - e) * size * 0.12;
      ctx.save();
      ctx.globalAlpha *= 0.22;
      ctx.fillStyle = accent;
      ctx.fillText(text, x - gOff, baseline);
      ctx.fillText(text, x + gOff, baseline + gOff * 0.3);
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(0,6,16,0.74)';
    ctx.fillText(text, x + size * 0.034, baseline + size * 0.046);
    ctx.fillStyle = iceGradient(ctx, y, size, word.key);
    if (word.key) { ctx.shadowColor = rgba(accent, 0.85); ctx.shadowBlur = size * 0.09 + pulse * size * 0.06; }
    ctx.fillText(text, x, baseline);
    ctx.restore();
    return;
  }

  if (style === 'EDITORIAL_MIX') {
    const serif = word.font === 'InstrumentSerifItalic';
    const family = word.font;
    const text = serif ? word.text : word.text.toUpperCase();
    const baseline = centerBaseline(ctx, family, text, y, size);
    const e = easeOutCubic(enter);
    const tracking = serif ? lerp(0.05, 0.0, e) + 0.05 * exit : lerp(0.12, 0.012, e) + 0.07 * exit;
    const dy = (1 - e) * size * 0.2 - exit * size * 0.08;
    const sc = lerp(0.95, 1, e) * (1 + 0.02 * pulse) * (1 + 0.04 * exit);
    ctx.save();
    ctx.globalAlpha *= alpha * (1 - exit);
    ctx.translate(x, y + dy);
    ctx.scale(sc, sc);
    ctx.translate(-x, -y);
    const fill = serif ? warmGradient(ctx, y, size) : '#f8fcff';
    fillTracked(ctx, text, x, baseline, size, family, tracking, fill, {
      shadow: 'rgba(0,6,14,0.62)', sx: size * 0.02, sy: size * 0.028,
      glow: serif ? rgba(accent, 0.55) : null, glowBlur: size * 0.1,
    });
    ctx.restore();
    return;
  }

  if (style === 'OUTLINE_FILL') {
    const text = word.text.toUpperCase();
    const family = 'ArchivoBlack';
    const baseline = centerBaseline(ctx, family, text, y, size);
    const e = easeOutCubic(enter);
    const fillMix = easeOutCubic(clamp((t - word.hit - 0.04) / 0.16));
    const sc = lerp(1.14, 1, e) * (1 + 0.008 * Math.sin(t * 2.4 + index) + 0.016 * pulse) * (1 + 0.08 * exit);
    ctx.save();
    ctx.globalAlpha *= alpha * (1 - exit);
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    ctx.translate(-x, -y);
    setFont(ctx, size, family);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = rgba(INK, 0.92);
    ctx.lineWidth = Math.max(2.5, size * 0.018);
    ctx.strokeText(text, x, baseline);
    if (fillMix > 0.01) {
      ctx.save();
      ctx.globalAlpha *= fillMix;
      ctx.fillStyle = word.key ? accent : '#f4fbff';
      if (word.key || pulse > 0.4) { ctx.shadowColor = rgba(accent, 0.8); ctx.shadowBlur = size * 0.08 * (0.5 + pulse); }
      ctx.fillText(text, x, baseline);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (style === 'UI_OVERLAY') {
    const text = word.text.toUpperCase();
    const family = 'PoppinsBold';
    const baseline = centerBaseline(ctx, family, text, y, size);
    const e = easeOutBack(enter, 1.4);
    const sc = lerp(0.82, 1, e) * (1 + 0.012 * Math.sin(t * 2.0 + index) + 0.02 * pulse) * (1 + 0.1 * exit);
    const dy = (1 - easeOutCubic(enter)) * size * 0.14;
    ctx.save();
    ctx.globalAlpha *= alpha * (1 - exit);
    ctx.translate(x, y + dy);
    ctx.scale(sc, sc);
    ctx.translate(-x, -y);
    setFont(ctx, size, family);
    ctx.fillStyle = 'rgba(0,5,14,0.62)';
    ctx.fillText(text, x + size * 0.03, baseline + size * 0.045);
    ctx.fillStyle = glassGradient(ctx, y, size);
    if (word.key) { ctx.shadowColor = rgba(accent, 0.75); ctx.shadowBlur = size * 0.1 + pulse * size * 0.05; }
    ctx.fillText(text, x, baseline);
    ctx.shadowBlur = 0;
    glassHighlight(ctx, x, baseline, size, text, family, t, index, 0.62);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = Math.max(1.5, size * 0.011);
    ctx.lineJoin = 'round';
    ctx.strokeText(text, x, baseline);
    ctx.restore();
    return;
  }

  // KINETIC_GRID: letters fly in one by one and lock.
  const text = word.text.toUpperCase();
  const family = 'ArchivoBlack';
  const baseline = centerBaseline(ctx, family, text, y, size);
  const { letters } = trackedLayout(ctx, text, family, size, 0.005);
  const raw = opts.rawEnter;
  ctx.save();
  ctx.globalAlpha *= alpha;
  setFont(ctx, size, family);
  for (let i = 0; i < letters.length; i += 1) {
    const l = letters[i];
    const delay = i * 0.028;
    const lp = clamp((raw - delay) / 0.24);
    const e = easeOutBack(lp, 1.6);
    const dir = i % 2 === 0 ? 1 : -1;
    const dir2 = i % 3 === 0 ? -1 : 1;
    let dx = (1 - e) * dir * size * 0.55;
    let dy = (1 - e) * dir2 * size * 0.42;
    let rot = (1 - e) * dir * 0.55;
    dx += exit * dir * size * 0.7;
    dy += exit * dir2 * size * 0.5;
    rot += exit * -dir * 0.7;
    dx += Math.sin(t * 3.1 + i * 1.7 + index) * size * 0.006;
    dy += Math.cos(t * 2.7 + i * 1.3 + index) * size * 0.006;
    const a = clamp(lp * 2.4) * (1 - exit);
    if (a <= 0.004) continue;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.translate(x + l.x + dx, baseline + dy);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(0,5,14,0.68)';
    ctx.fillText(l.ch, size * 0.032, size * 0.044);
    ctx.fillStyle = word.key ? iceGradient(ctx, 0, size, true) : '#f4fbff';
    if (word.key) { ctx.shadowColor = rgba(accent, 0.8); ctx.shadowBlur = size * 0.08; }
    ctx.fillText(l.ch, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

// ---------------- focus word (camera dives into it) ----------------
export function drawFocusWord(ctx, env, opts) {
  const { t, pulse, scene } = env;
  const { style } = scene.typography;
  const word = scene.focusWord;
  const { x, y, size, alpha, p } = opts;
  if (alpha <= 0.004) return;
  const accent = scene.background.palette.accent;
  const appear = clamp((t - word.hit + 0.02) / 0.1);
  const glow = 0.35 + 0.65 * p;

  if (style === 'BRUTAL_STACK') {
    const text = word.text.toUpperCase();
    const family = 'Anton';
    const baseline = centerBaseline(ctx, family, text, y, size);
    const sc = 1 + 0.012 * Math.sin(t * 2.3) + 0.02 * pulse;
    ctx.save();
    ctx.globalAlpha *= alpha * appear;
    ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-x, -y);
    setFont(ctx, size, family);
    ctx.fillStyle = 'rgba(0,5,14,0.78)';
    ctx.fillText(text, x + size * 0.04, baseline + size * 0.05);
    ctx.fillStyle = iceGradient(ctx, y, size, true);
    ctx.shadowColor = rgba(accent, 0.9);
    ctx.shadowBlur = size * 0.12 * glow + pulse * size * 0.06;
    ctx.fillText(text, x, baseline);
    ctx.restore();
    return;
  }

  if (style === 'EDITORIAL_MIX') {
    const family = 'InstrumentSerifItalic';
    const text = word.text;
    const baseline = centerBaseline(ctx, family, text, y, size);
    const sc = 1 + 0.01 * Math.sin(t * 2.0) + 0.018 * pulse;
    ctx.save();
    ctx.globalAlpha *= alpha * appear;
    ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-x, -y);
    fillTracked(ctx, text, x, baseline, size, family, 0.005, warmGradient(ctx, y, size), {
      shadow: 'rgba(0,5,12,0.7)', sx: size * 0.03, sy: size * 0.04,
      glow: rgba(accent, 0.75), glowBlur: size * 0.14 * glow + pulse * size * 0.05,
    });
    ctx.restore();
    return;
  }

  if (style === 'OUTLINE_FILL') {
    const text = word.text.toUpperCase();
    const family = 'ArchivoBlack';
    const baseline = centerBaseline(ctx, family, text, y, size);
    const fillMix = smooth((p - 0.16) / 0.22);
    const sc = 1 + 0.008 * Math.sin(t * 2.4) + 0.016 * pulse;
    ctx.save();
    ctx.globalAlpha *= alpha * appear;
    ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-x, -y);
    setFont(ctx, size, family);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = rgba(INK, 0.95);
    ctx.lineWidth = Math.max(2, size * 0.022);
    ctx.strokeText(text, x, baseline);
    if (fillMix > 0.01) {
      ctx.save();
      ctx.globalAlpha *= fillMix;
      ctx.fillStyle = accent;
      ctx.shadowColor = rgba(accent, 0.9);
      ctx.shadowBlur = size * 0.14 * glow + pulse * size * 0.06;
      ctx.fillText(text, x, baseline);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (style === 'UI_OVERLAY') {
    const text = word.text.toUpperCase();
    const family = 'PoppinsBold';
    const baseline = centerBaseline(ctx, family, text, y, size);
    const sc = 1 + 0.01 * Math.sin(t * 2.0) + 0.018 * pulse;
    ctx.save();
    ctx.globalAlpha *= alpha * appear;
    ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-x, -y);
    setFont(ctx, size, family);
    // soft reflection under the word
    ctx.save();
    ctx.translate(0, baseline * 2 + size * 0.1);
    ctx.scale(1, -1);
    ctx.globalAlpha *= 0.16;
    const rg = ctx.createLinearGradient(0, baseline - size * 0.5, 0, baseline + size * 0.5);
    rg.addColorStop(0, 'rgba(160,235,255,0.9)');
    rg.addColorStop(1, 'rgba(160,235,255,0)');
    ctx.fillStyle = rg;
    ctx.fillText(text, x, baseline);
    ctx.restore();
    ctx.fillStyle = 'rgba(0,5,14,0.66)';
    ctx.fillText(text, x + size * 0.035, baseline + size * 0.05);
    ctx.fillStyle = glassGradient(ctx, y, size);
    ctx.shadowColor = rgba(accent, 0.85);
    ctx.shadowBlur = size * 0.13 * glow + pulse * size * 0.05;
    ctx.fillText(text, x, baseline);
    ctx.shadowBlur = 0;
    glassHighlight(ctx, x, baseline, size, text, family, t, scene.index, 0.7);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = Math.max(1.5, size * 0.012);
    ctx.lineJoin = 'round';
    ctx.strokeText(text, x, baseline);
    ctx.restore();
    return;
  }

  // KINETIC_GRID focus: letters converge from a scatter and lock.
  const text = word.text.toUpperCase();
  const family = 'ArchivoBlack';
  const baseline = centerBaseline(ctx, family, text, y, size);
  const { letters } = trackedLayout(ctx, text, family, size, 0.004);
  const conv = easeOutBack(clamp((t - word.hit + 0.02) / 0.3), 1.4);
  ctx.save();
  ctx.globalAlpha *= alpha * appear;
  setFont(ctx, size, family);
  for (let i = 0; i < letters.length; i += 1) {
    const l = letters[i];
    const dir = i % 2 === 0 ? 1 : -1;
    const dir2 = i % 3 === 0 ? -1 : 1;
    const dx = (1 - conv) * dir * size * 0.9 + Math.sin(t * 3.1 + i * 1.7) * size * 0.006;
    const dy = (1 - conv) * dir2 * size * 0.7 + Math.cos(t * 2.7 + i * 1.3) * size * 0.006;
    const rot = (1 - conv) * dir * 0.9;
    ctx.save();
    ctx.translate(x + l.x + dx, baseline + dy);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(0,5,14,0.72)';
    ctx.fillText(l.ch, size * 0.036, size * 0.048);
    ctx.fillStyle = iceGradient(ctx, 0, size, true);
    ctx.shadowColor = rgba(accent, 0.9);
    ctx.shadowBlur = size * 0.12 * glow + pulse * size * 0.05;
    ctx.fillText(l.ch, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

// ---------------- whisper words (small, screen space) ----------------
export function drawWhisperWord(ctx, env, word, opts) {
  const { t, pulse, scene } = env;
  const { style } = scene.typography;
  const { x, y, alpha, enter, exit } = opts;
  if (alpha <= 0.004) return;
  const accent = scene.background.palette.accent;
  const e = easeOutCubic(enter);
  const dy = (1 - e) * 16 - exit * 10;
  const a = alpha * (1 - exit);

  if (style === 'BRUTAL_STACK') {
    const text = word.text.toUpperCase();
    const size = 46;
    const family = 'Anton';
    const baseline = centerBaseline(ctx, family, text, y + dy, size);
    const tracking = lerp(0.12, 0.05, e);
    ctx.save();
    ctx.globalAlpha *= a;
    fillTracked(ctx, text, x, baseline, size, family, tracking, '#eaf9ff', { shadow: 'rgba(0,5,14,0.8)', sx: 2, sy: 3 });
    ctx.restore();
    return;
  }
  if (style === 'EDITORIAL_MIX') {
    const text = word.text;
    const size = 58;
    const family = 'InstrumentSerifItalic';
    const baseline = centerBaseline(ctx, family, text, y + dy, size);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.translate(x, y + dy);
    ctx.rotate(-0.015 + 0.01 * Math.sin(t * 1.4));
    ctx.translate(-x, -(y + dy));
    fillTracked(ctx, text, x, baseline, size, family, 0.01, '#ffe9d6', { shadow: 'rgba(0,5,12,0.78)', sx: 2, sy: 3, glow: rgba(accent, 0.5), glowBlur: 16 });
    ctx.restore();
    return;
  }
  if (style === 'OUTLINE_FILL') {
    const text = word.text.toUpperCase();
    const size = 42;
    const family = 'ArchivoBlack';
    const baseline = centerBaseline(ctx, family, text, y + dy, size);
    const sc = lerp(1.16, 1, e) * (1 + 0.02 * pulse);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.translate(x, y + dy); ctx.scale(sc, sc); ctx.translate(-x, -(y + dy));
    setFont(ctx, size, family);
    if (text.length <= 1) {
      // A single hollow letter such as I reads as a stray bar, so fill it.
      ctx.fillStyle = 'rgba(0,5,14,0.72)';
      ctx.fillText(text, x + 2, baseline + 3);
      ctx.fillStyle = '#f4fbff';
      ctx.fillText(text, x, baseline);
    } else {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(244,251,255,0.92)';
      ctx.lineWidth = 2.2;
      ctx.strokeText(text, x, baseline);
      ctx.fillStyle = rgba(accent, 0.35);
      ctx.fillText(text, x, baseline);
    }
    ctx.restore();
    return;
  }
  if (style === 'UI_OVERLAY') {
    const text = word.text.toUpperCase();
    const size = 42;
    const family = 'PoppinsSemiBold';
    const baseline = centerBaseline(ctx, family, text, y + dy, size);
    const sc = lerp(0.88, 1, e) * (1 + 0.02 * pulse);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.translate(x, y + dy); ctx.scale(sc, sc); ctx.translate(-x, -(y + dy));
    setFont(ctx, size, family);
    ctx.fillStyle = 'rgba(0,5,14,0.6)';
    ctx.fillText(text, x + 2, baseline + 3);
    ctx.fillStyle = glassGradient(ctx, y + dy, size);
    ctx.fillText(text, x, baseline);
    glassHighlight(ctx, x, baseline, size, text, family, t, scene.index + 3, 0.5);
    ctx.restore();
    return;
  }
  // KINETIC_GRID whisper: mono, tracked, snaps in.
  const text = word.text.toUpperCase();
  const size = 38;
  const family = 'DMMono';
  const baseline = centerBaseline(ctx, family, text, y + dy, size);
  const tracking = lerp(0.3, 0.18, e);
  ctx.save();
  ctx.globalAlpha *= a;
  fillTracked(ctx, text, x, baseline, size, family, tracking, '#eaf9ff', { shadow: 'rgba(0,5,14,0.8)', sx: 2, sy: 3, glow: rgba(accent, 0.45), glowBlur: 12 });
  ctx.restore();
}
