// Custom image typography. Every word is drawn as a picture: the letter shapes
// act as a window onto a lyric matched image that drifts and zooms inside the
// letters, with a light rim, a soft shadow and a moving sheen.
// Words animate in on their lyric hits and keep moving while they are on screen.
import {
  W, H, CX, CY, clamp, lerp, easeOutCubic, easeOutExpo, easeOutBack, rgba, metrics,
} from './story-util.mjs';
import { WORD_THEMES } from '../scripts/word-themes.mjs';

const ENTER_DUR = { BRUTAL_STACK: 0.22, EDITORIAL_MIX: 0.30, OUTLINE_FILL: 0.26, UI_OVERLAY: 0.28, KINETIC_GRID: 0.26 };

function seedOf(s) {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % 9973;
  return (h % 1000) / 1000;
}

let createCanvasFn = null;
export function setCanvasFactory(fn) { createCanvasFn = fn; }

function canvasOf(w, h) {
  if (!createCanvasFn) throw new Error('setCanvasFactory must be called before drawing word art');
  return createCanvasFn(w, h);
}

function ensureArt(env, word, look, artScale, style, themeId) {
  const cache = env.artCache;
  const k = Math.round(artScale * 100) / 100;
  const key = `${themeId}|${word.font}|${word.size}|${word.display}|${k}|${style}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const size = word.size;
  const pad = Math.ceil(size * k * 0.22) + 6;
  const Wb = Math.ceil(word.width * k) + pad * 2;
  const Hb = Math.ceil((word.asc + word.desc) * k) + pad * 2;
  const fontPx = size * k;
  const textX = Wb / 2;
  const textY = pad + word.asc * k;

  const mask = canvasOf(Wb, Hb);
  const mc = mask.getContext('2d');
  mc.font = `400 ${fontPx}px ${word.font}`;
  mc.textAlign = 'center';
  mc.textBaseline = 'alphabetic';
  mc.fillStyle = '#ffffff';
  mc.fillText(word.display, textX, textY);

  const shadow = canvasOf(Wb, Hb);
  const sc = shadow.getContext('2d');
  sc.filter = `blur(${Math.max(2, fontPx * 0.06)}px)`;
  sc.drawImage(mask, fontPx * 0.035, fontPx * 0.055);
  sc.filter = 'none';
  sc.globalCompositeOperation = 'source-in';
  sc.fillStyle = '#000000';
  sc.fillRect(0, 0, Wb, Hb);

  const art = canvasOf(Wb, Hb);
  const actx = art.getContext('2d');

  const strips = [];
  if (style === 'KINETIC_GRID' && word.chars && word.chars.length > 1) {
    const chars = word.chars;
    for (let i = 0; i < chars.length; i += 1) {
      const left = i === 0 ? -word.width / 2 : (chars[i - 1].x + chars[i].x) / 2;
      const right = i === chars.length - 1 ? word.width / 2 : (chars[i].x + chars[i + 1].x) / 2;
      const x0 = Math.max(0, Math.floor(pad + (left + word.width / 2) * k) - 2);
      const x1 = Math.min(Wb, Math.ceil(pad + (right + word.width / 2) * k) + 2);
      const bw = Math.max(2, x1 - x0);
      const smask = canvasOf(bw, Hb);
      const smc = smask.getContext('2d');
      smc.drawImage(mask, -x0, 0);
      const sart = canvasOf(bw, Hb);
      strips.push({
        ch: chars[i].ch, x: (left + right) / 2, w: right - left,
        ox: x0, bw, mask: smask, art: sart, actx: sart.getContext('2d'),
      });
    }
  }

  const entry = {
    key, w: Wb, h: Hb, pad, k, fontPx, textX, textY, mask, shadow, art, actx, strips,
    word, look, style, themeId, display: word.display, font: word.font,
  };
  cache.set(key, entry);
  return entry;
}

function paintPiece(piece, ox, bw, bh, fullW, fullH, themeImg, look, style, t, seed, pulse, dive, fillFrac, clipRim) {
  const c = piece.actx;
  const w = piece.w;
  const h = piece.h;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, w, h);

  // Animated image mapping inside the word box (fullW x fullH art pixels).
  const zoomIn = 1.16 + 0.10 * Math.sin(t * 0.42 + seed * 6.283) + 0.05 * pulse + 0.10 * dive;
  const panX = Math.sin(t * 0.31 + seed * 4.1) * 0.055;
  const panY = Math.cos(t * 0.27 + seed * 2.3) * 0.045;
  let drawW; let drawH;
  if (themeImg) {
    const ir = themeImg.width / themeImg.height;
    const br = fullW / fullH;
    if (ir > br) { drawH = fullH; drawW = drawH * ir; } else { drawW = fullW; drawH = drawW / ir; }
    drawW *= zoomIn; drawH *= zoomIn;
  }
  const dx0 = (fullW - drawW) / 2 + panX * fullW;
  const dy0 = (fullH - drawH) / 2 + panY * fullH;

  const fill = clamp(fillFrac, 0, 1);
  if (fill > 0.001) {
    c.save();
    if (fill < 0.999) { c.beginPath(); c.rect(0, 0, w * fill, h); c.clip(); }
    c.drawImage(piece.mask, 0, 0);
    c.globalCompositeOperation = 'source-in';
    if (themeImg) {
      const sx = ((ox - dx0) / drawW) * themeImg.width;
      const sy = ((0 - dy0) / drawH) * themeImg.height;
      const sw = (bw / drawW) * themeImg.width;
      const sh = (fullH / drawH) * themeImg.height;
      c.drawImage(themeImg, sx, sy, sw, sh, 0, 0, w, h);
    } else {
      c.fillStyle = '#1a2a3a';
      c.fillRect(0, 0, w, h);
    }
    c.globalCompositeOperation = 'source-atop';
    if (look.lift > 0) {
      c.fillStyle = `rgba(255,255,255,${look.lift})`;
      c.fillRect(0, 0, w, h);
    }
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,0.24)');
    g.addColorStop(0.32, 'rgba(255,255,255,0.04)');
    g.addColorStop(0.58, 'rgba(0,0,0,0.04)');
    g.addColorStop(1, 'rgba(0,0,0,0.54)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const sp = ((t * 0.52 + seed * 1.7) % 1.7) - 0.35;
    if (sp > -0.3 && sp < 1.3) {
      const gx = c.createLinearGradient(sp * w - w * 0.18, 0, sp * w + w * 0.18, h * 0.25);
      gx.addColorStop(0, 'rgba(255,255,255,0)');
      gx.addColorStop(0.5, `rgba(255,255,255,${style === 'UI_OVERLAY' ? 0.44 : 0.26})`);
      gx.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gx;
      c.fillRect(0, 0, w, h);
    }
    c.restore();
  }

  // Rim strokes: dark outer edge then a pale light edge. Always drawn, so
  // OUTLINE_FILL shows a clean outline before the image floods in.
  c.save();
  if (clipRim) { c.beginPath(); c.rect(0, 0, w, h); c.clip(); }
  c.globalCompositeOperation = 'source-over';
  c.font = `400 ${piece.fontPx}px ${piece.font}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  const rimW = Math.max(2, piece.fontPx * (style === 'OUTLINE_FILL' ? 0.034 : style === 'EDITORIAL_MIX' ? 0.016 : style === 'UI_OVERLAY' ? 0.026 : 0.022));
  c.strokeStyle = 'rgba(2,6,14,0.95)';
  c.lineWidth = rimW * 2.2;
  c.strokeText(piece.display, piece.textX, piece.textY);
  c.strokeStyle = look.rim;
  c.globalAlpha = 0.94;
  c.lineWidth = rimW;
  c.strokeText(piece.display, piece.textX, piece.textY);
  c.restore();
}

function paintArt(art, env, themeImg, t, pulse, dive, fillFrac) {
  const seed = seedOf(art.word.norm || art.word.display);
  paintPiece(art, 0, art.w, art.h, art.w, art.h, themeImg, art.look, art.style, t, seed, pulse, dive, fillFrac, false);
  if (art.strips.length) {
    for (const st of art.strips) {
      // Strips share the word box mapping so the picture stays continuous.
      paintStrip(st, art, themeImg, t, seed, pulse, dive, fillFrac);
    }
  }
}

function paintStrip(st, art, themeImg, t, seed, pulse, dive, fillFrac) {
  const c = st.actx;
  const w = st.bw;
  const h = art.h;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, w, h);
  const zoomIn = 1.16 + 0.10 * Math.sin(t * 0.42 + seed * 6.283) + 0.05 * pulse + 0.10 * dive;
  const panX = Math.sin(t * 0.31 + seed * 4.1) * 0.055;
  const panY = Math.cos(t * 0.27 + seed * 2.3) * 0.045;
  let drawW = 1; let drawH = 1;
  if (themeImg) {
    const ir = themeImg.width / themeImg.height;
    const br = art.w / art.h;
    if (ir > br) { drawH = art.h; drawW = drawH * ir; } else { drawW = art.w; drawH = drawW / ir; }
    drawW *= zoomIn; drawH *= zoomIn;
  }
  const dx0 = (art.w - drawW) / 2 + panX * art.w;
  const dy0 = (art.h - drawH) / 2 + panY * art.h;
  const fill = clamp(fillFrac, 0, 1);
  if (fill > 0.001) {
    c.save();
    if (fill < 0.999) { c.beginPath(); c.rect(0, 0, w * fill, h); c.clip(); }
    c.drawImage(st.mask, 0, 0);
    c.globalCompositeOperation = 'source-in';
    if (themeImg) {
      const sx = ((st.ox - dx0) / drawW) * themeImg.width;
      const sy = ((0 - dy0) / drawH) * themeImg.height;
      const sw = (st.bw / drawW) * themeImg.width;
      const sh = (art.h / drawH) * themeImg.height;
      c.drawImage(themeImg, sx, sy, sw, sh, 0, 0, w, h);
    } else { c.fillStyle = '#1a2a3a'; c.fillRect(0, 0, w, h); }
    c.globalCompositeOperation = 'source-atop';
    const look = art.look;
    if (look.lift > 0) { c.fillStyle = `rgba(255,255,255,${look.lift})`; c.fillRect(0, 0, w, h); }
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,0.26)');
    g.addColorStop(0.32, 'rgba(255,255,255,0.05)');
    g.addColorStop(0.58, 'rgba(0,0,0,0.02)');
    g.addColorStop(1, 'rgba(0,0,0,0.44)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const sp = ((t * 0.52 + seed * 1.7) % 1.7) - 0.35;
    if (sp > -0.3 && sp < 1.3) {
      const gx = c.createLinearGradient(sp * art.w - st.ox - art.w * 0.18, 0, sp * art.w - st.ox + art.w * 0.18, h * 0.25);
      gx.addColorStop(0, 'rgba(255,255,255,0)');
      gx.addColorStop(0.5, 'rgba(255,255,255,0.24)');
      gx.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gx; c.fillRect(0, 0, w, h);
    }
    c.restore();
  }
  // Rim strokes clipped to the strip so adjacent letters join without seams.
  c.save();
  c.beginPath(); c.rect(0, 0, w, h); c.clip();
  c.translate(-st.ox, 0);
  c.font = `400 ${art.fontPx}px ${art.word.font}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  const rimW = Math.max(2, art.fontPx * 0.022);
  c.strokeStyle = 'rgba(2,6,14,0.88)';
  c.lineWidth = rimW * 2.1;
  c.strokeText(art.word.display, art.textX, art.textY);
  c.strokeStyle = art.look.rim;
  c.globalAlpha = 0.94;
  c.lineWidth = rimW;
  c.strokeText(art.word.display, art.textX, art.textY);
  c.restore();
}

function drawWord(ctx, env, phrase, word, look, o) {
  const { t, pulse, strong, scene } = env;
  const style = o.style;
  const raw = o.raw;
  const enterDur = ENTER_DUR[style] || 0.26;
  const enter = clamp(raw / enterDur);
  const seed = seedOf(word.norm || word.display);
  const isFocus = word.role === 'focus';
  const artScale = isFocus ? scene.camera.zoom * 1.05 : (phrase.kind === 'hero' ? 1.7 : 2.0);
  const art = ensureArt(env, word, look, artScale, style, phrase.theme);
  const themeImg = env.assets?.themes?.get(phrase.theme) || null;
  const fillFrac = style === 'OUTLINE_FILL' ? clamp((raw - 0.05) / 0.20) : 1;
  paintArt(art, env, themeImg, t, pulse, o.dive, fillFrac);

  const wcx = o.ax + word.x;
  const wcy = o.ay + word.baseline - (word.asc - word.desc) / 2;
  const hw = word.width / 2;
  const hh = (word.asc + word.desc) / 2;
  const padS = art.pad / art.k;
  const drawW = art.w / art.k;
  const drawH = art.h / art.k;

  // Entrance motion per typography system.
  let dx = 0; let dy = 0; let sx = 1; let sy = 1; let rot = 0; let ghost = 0;
  if (style === 'BRUTAL_STACK') {
    const e = easeOutExpo(enter);
    sx = lerp(1.42, 1, e); sy = sx;
    dy = (1 - e) * word.size * 0.10;
    rot = (1 - e) * 0.022 * (seed > 0.5 ? 1 : -1);
    ghost = clamp(1 - raw / 0.16);
  } else if (style === 'EDITORIAL_MIX') {
    const e = easeOutCubic(enter);
    dy = (1 - e) * word.size * 0.22;
    sx = lerp(0.94, 1, e); sy = sx;
    rot = (1 - e) * (word.font === 'InstrumentSerifItalic' ? -0.035 : 0.022);
  } else if (style === 'OUTLINE_FILL') {
    const e = easeOutCubic(enter);
    sx = lerp(1.16, 1, e); sy = sx;
    rot = (1 - e) * 0.012 * (seed > 0.5 ? 1 : -1);
  } else if (style === 'UI_OVERLAY') {
    const e = easeOutBack(enter, 1.5);
    sx = lerp(0.80, 1, e); sy = sx;
    dy = (1 - easeOutCubic(enter)) * word.size * 0.12;
    rot = (1 - e) * 0.02 * (seed > 0.5 ? 1 : -1);
    ghost = clamp(1 - raw / 0.14);
  } else {
    const e = easeOutCubic(enter);
    sx = lerp(1.10, 1, e); sy = sx;
  }

  // Idle life: every word keeps drifting, breathing and pulsing with the beat.
  const bob = Math.sin(t * 1.6 + seed * 6.283) * word.size * 0.010;
  const sway = Math.sin(t * 1.15 + seed * 4.4) * (word.font === 'InstrumentSerifItalic' ? 0.014 : 0.005);
  const breathe = 1 + 0.010 * Math.sin(t * 2.0 + seed * 3.1) + 0.022 * pulse + (isFocus ? 0.016 * strong : 0.010 * strong);
  const exit = o.exit || 0;
  const exitScale = 1 + 0.10 * exit;
  const alpha = (o.alpha ?? 1) * clamp(raw / 0.06) * (1 - exit);

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(wcx + dx, wcy + dy + bob - exit * word.size * 0.18);
  ctx.rotate(rot + sway);
  ctx.scale(sx * breathe * exitScale, sy * breathe * exitScale);

  // Soft shadow silhouette.
  ctx.save();
  ctx.globalAlpha *= 0.88;
  ctx.drawImage(art.shadow, -hw - padS, -hh - padS, drawW, drawH);
  ctx.restore();

  // Motion ghosts while a word lands.
  if (ghost > 0.02) {
    const gOff = ghost * word.size * 0.10;
    ctx.save();
    ctx.globalAlpha *= 0.20 * ghost;
    ctx.drawImage(art.art, -hw - padS - gOff, -hh - padS, drawW, drawH);
    ctx.drawImage(art.art, -hw - padS + gOff, -hh - padS + gOff * 0.25, drawW, drawH);
    ctx.restore();
  }

  // KINETIC_GRID: letters snap in one by one using the strip masks.
  if (style === 'KINETIC_GRID' && raw < 0.44 && art.strips.length) {
    const chars = word.chars || [];
    for (let i = 0; i < art.strips.length; i += 1) {
      const st = art.strips[i];
      const lp = clamp((raw - i * 0.022) / 0.22);
      if (lp <= 0) continue;
      const le = easeOutBack(lp, 1.6);
      const dir = i % 2 === 0 ? 1 : -1;
      const dir2 = i % 3 === 0 ? -1 : 1;
      const ldx = (1 - le) * dir * word.size * 0.55;
      const ldy = (1 - le) * dir2 * word.size * 0.40;
      const lrot = (1 - le) * dir * 0.50;
      const la = clamp(lp * 2.6);
      ctx.save();
      ctx.globalAlpha *= la;
      ctx.translate(st.x + ldx, ldy);
      ctx.rotate(lrot);
      ctx.drawImage(st.art, -st.bw / (2 * art.k), -art.h / (2 * art.k), st.bw / art.k, art.h / art.k);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  ctx.drawImage(art.art, -hw - padS, -hh - padS, drawW, drawH);
  ctx.restore();
}

// Draws one phrase (hero or focus) in scene coordinates. The caller sets the
// camera transform. Words appear on their own hit times and stay on screen.
export function drawPhrase(ctx, env, phrase, opts = {}) {
  const { t, scene } = env;
  const style = scene.typography.style;
  const look = WORD_THEMES[phrase.theme];
  if (!look) return;
  const ax = CX + (phrase.offset?.x || 0);
  const ay = CY + (phrase.offset?.y || 0);
  const exit = opts.exit || 0;
  const alpha = opts.alpha ?? 1;
  const dive = phrase.kind === 'focus' ? clamp((t - scene.camera.zoomStart) / scene.camera.zoomDur) : 0;
  for (const row of phrase.rows) {
    for (const word of row.words) {
      const raw = t - word.hit + 0.02;
      if (raw < 0) continue;
      drawWord(ctx, env, phrase, word, look, { ax, ay, raw, exit, alpha, dive, style });
    }
  }
}

// Image filled title art for the intro and outro. Draws one line of text with
// the same picture fill, rim, shadow and sheen as the lyric phrases.
export function drawTitleArt(ctx, env, opts) {
  const { text, font, size, x, y, theme, alpha = 1, scale = 1, rotate = 0, artScale = 6, fillFrac = 1, pulse = 0, strong = 0 } = opts;
  if (alpha <= 0.003) return;
  const look = WORD_THEMES[theme];
  if (!look) return;
  const m = metrics(ctx, font, text);
  const word = {
    id: 'title', text, display: text, norm: text.toLowerCase(), hit: -999, size,
    font, width: (m.w / 100) * size, asc: (m.asc / 100) * size, desc: (m.desc / 100) * size, chars: null,
  };
  const art = ensureArt(env, word, look, artScale, 'UI_OVERLAY', theme);
  const themeImg = env.assets?.themes?.get(theme) || null;
  paintArt(art, env, themeImg, env.t, pulse, 0, fillFrac);
  const padS = art.pad / art.k;
  const drawW = art.w / art.k;
  const drawH = art.h / art.k;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rotate);
  ctx.scale(scale, scale);
  ctx.save();
  ctx.globalAlpha *= 0.88;
  ctx.drawImage(art.shadow, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
  ctx.drawImage(art.art, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}
