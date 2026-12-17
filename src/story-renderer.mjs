import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
import {
  W, H, CX, CY, clamp, easeOutCubic, easeInCubic, easeInOutCubic, beatPulse, beatInfo, rgba, registerStoryFonts,
} from './story-util.mjs';
import { loadStoryAssets, CLIP_FPS, CLIP_FRAMES } from './story-assets.mjs';
import { renderLyricScene } from './story-scene.mjs';
import { drawGrain } from './story-living.mjs';
import { renderIntro } from './story-render/intro.mjs';
import { renderOutro } from './story-render/outro.mjs';
import { TRANSITION_DURATION as TRANS_DUR } from '../scripts/asset-packs.mjs';

function strongPulse(scene, t) {
  let s = 0;
  const cues = scene.beatCues?.keyHits || [];
  for (const kh of cues) {
    const dt = t - (scene.start + kh.local);
    if (dt >= 0 && dt < 0.5) s = Math.max(s, (1 - dt / 0.5) ** 2 * (kh.strength || 1));
  }
  const ds = t - scene.start;
  if (ds >= 0 && ds < 0.34) s = Math.max(s, 0.62 * (1 - ds / 0.34) ** 2);
  const bi = beatInfo(t);
  if (bi.down && bi.phase < 0.3) s = Math.max(s, 0.55 * (1 - bi.phase / 0.3) ** 2);
  return s;
}

export async function createStoryRenderer(root, opts = {}) {
  registerStoryFonts(root);
  const storyboard = JSON.parse(fs.readFileSync(path.join(root, 'storyboard.json'), 'utf8'));
  const assets = await loadStoryAssets(root, opts);
  const scenes = storyboard.scenes;
  const songDuration = storyboard.audio.duration;

  const frameCanvas = createCanvas(W, H);
  const frameCtx = frameCanvas.getContext('2d');
  const curCanvas = createCanvas(W, H);
  const curCtx = curCanvas.getContext('2d');
  const prevCanvas = createCanvas(W, H);
  const prevCtx = prevCanvas.getContext('2d');
  const caCanvas = createCanvas(W, H);
  const caCtx = caCanvas.getContext('2d');
  const flowCanvas = createCanvas(W, H);
  const tmp = { canvas: flowCanvas, ctx: flowCanvas.getContext('2d') };

  function sceneFrameIndex(scene, t) {
    const f = (scene.background.offsetFrames || 0) + Math.round((t - scene.start) * CLIP_FPS);
    return ((f % CLIP_FRAMES) + CLIP_FRAMES) % CLIP_FRAMES;
  }

  function phaseFrameIndex(phase, lt) {
    const f = (phase.offsetFrames || 0) + Math.round((lt - phase.inA) * CLIP_FPS);
    return ((f % CLIP_FRAMES) + CLIP_FRAMES) % CLIP_FRAMES;
  }

  // Loads every video frame needed at time t into a small map keyed by scene id and clipId.
  async function prepare(time) {
    const t = clamp(time, 0, songDuration - 0.001);
    const idx = sceneAt(t);
    const scene = scenes[idx];
    const prev = idx > 0 ? scenes[idx - 1] : null;
    const trans = scene.transitionIn;
    const dur = trans ? TRANS_DUR[trans] || 0.3 : 0;
    const inTrans = prev && trans && dur > 0 && t - scene.start < dur;
    const frames = {};
    const loadPhases = async (sc, lt) => {
      for (const ph of sc.background.phases || []) {
        if (lt < ph.inA - 0.05 || lt > ph.outB + 0.05) continue;
        frames[`${sc.id}:${ph.clipId}`] = await assets.getFrame(ph.clipId, phaseFrameIndex(ph, lt));
      }
    };
    if (scene.kind === 'lyric') {
      const clipId = scene.background.clipId;
      frames[`${scene.id}:${clipId}`] = await assets.getFrame(clipId, sceneFrameIndex(scene, t));
      if (inTrans && prev) {
        if (prev.kind === 'lyric') {
          const pClip = prev.background.clipId;
          frames[`${prev.id}:${pClip}`] = await assets.getFrame(pClip, sceneFrameIndex(prev, t));
        } else {
          await loadPhases(prev, Math.max(0, t - prev.start));
        }
      }
    } else {
      const lt = clamp(t - scene.start, 0, scene.duration);
      await loadPhases(scene, lt);
      if (inTrans && prev && prev.kind === 'lyric') {
        const pClip = prev.background.clipId;
        frames[`${prev.id}:${pClip}`] = await assets.getFrame(pClip, sceneFrameIndex(prev, t));
      }
    }
    return frames;
  }

  function renderSceneTo(ctx, scene, t, frames = {}) {
    const pulse = beatPulse(t);
    const strong = strongPulse(scene, t);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#020812';
    ctx.fillRect(0, 0, W, H);
    const env = {
      scene, t, lt: t - scene.start, u: clamp((t - scene.start) / scene.duration),
      index: scene.index, assets, songDuration, pulse, strong, frames,
    };
    if (scene.kind === 'intro') renderIntro(ctx, env, tmp);
    else if (scene.kind === 'outro') renderOutro(ctx, env, tmp);
    else renderLyricScene(ctx, env, tmp);
    ctx.restore();
  }

  function drawScaled(ctx, canvas, sc, alpha, dx = 0, dy = 0) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(CX + dx, CY + dy);
    ctx.scale(sc, sc);
    ctx.drawImage(canvas, -CX, -CY);
    ctx.restore();
  }

  function compositeTransition(ctx, type, p, scene, t) {
    const accent = scene.background.palette.accent;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (type === 'zoom-through') {
      ctx.fillStyle = '#020812'; ctx.fillRect(0, 0, W, H);
      drawScaled(ctx, prevCanvas, 1 + 2.2 * easeInCubic(p), 1 - 0.7 * p);
      // The incoming scene starts slightly overscanned so it always fills the frame. No visible border.
      drawScaled(ctx, curCanvas, 1.08 - 0.08 * easeOutCubic(p), clamp(p * 1.6));
      const fl = Math.sin(Math.PI * p);
      ctx.fillStyle = rgba('#dff9ff', 0.2 * fl); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = rgba(accent, 0.08 * fl); ctx.fillRect(0, 0, W, H);
    } else if (type === 'whip-pan-left' || type === 'whip-pan-right') {
      const dir = type === 'whip-pan-right' ? 1 : -1;
      const off = dir * W * easeInOutCubic(p);
      ctx.fillStyle = '#020812'; ctx.fillRect(0, 0, W, H);
      const blur = 46 * Math.sin(Math.PI * p);
      for (const [canvas, base] of [[prevCanvas, -off], [curCanvas, dir * W - off]]) {
        for (const k of [-2, -1, 0, 1, 2]) {
          ctx.save();
          ctx.globalAlpha = k === 0 ? 1 : 0.28;
          ctx.drawImage(canvas, base + k * blur * 0.5, 0);
          ctx.restore();
        }
      }
      ctx.fillStyle = rgba(accent, 0.14 * Math.sin(Math.PI * p)); ctx.fillRect(0, 0, W, H);
    } else if (type === 'flash-cut') {
      if (p < 0.5) {
        ctx.drawImage(prevCanvas, 0, 0);
        ctx.fillStyle = rgba('#f2fdff', easeInCubic(p * 2) * 0.95); ctx.fillRect(0, 0, W, H);
      } else {
        ctx.drawImage(curCanvas, 0, 0);
        ctx.fillStyle = rgba('#f2fdff', (1 - easeOutCubic((p - 0.5) * 2)) * 0.95); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = rgba(accent, (1 - (p - 0.5) * 2) * 0.16); ctx.fillRect(0, 0, W, H);
      }
    } else if (type === 'mask-wipe-diagonal') {
      ctx.drawImage(prevCanvas, 0, 0);
      const edge = -W * 0.25 + easeInOutCubic(p) * (W * 1.55);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(edge, 0); ctx.lineTo(edge - H * 0.42, H); ctx.lineTo(0, H); ctx.closePath();
      ctx.clip();
      ctx.drawImage(curCanvas, 0, 0);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = rgba(accent, 0.9); ctx.lineWidth = 8; ctx.shadowColor = accent; ctx.shadowBlur = 30;
      ctx.beginPath(); ctx.moveTo(edge, 0); ctx.lineTo(edge - H * 0.42, H); ctx.stroke();
      ctx.restore();
    } else if (type === 'mask-wipe-circle') {
      ctx.drawImage(prevCanvas, 0, 0);
      const r = easeInOutCubic(p) * (Math.hypot(CX, CY) + 60);
      ctx.save();
      ctx.beginPath(); ctx.arc(CX, CY, r, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(curCanvas, 0, 0);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = rgba(accent, 0.9); ctx.lineWidth = 7; ctx.shadowColor = accent; ctx.shadowBlur = 28;
      ctx.beginPath(); ctx.arc(CX, CY, r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (type === 'mask-wipe-bars') {
      ctx.drawImage(prevCanvas, 0, 0);
      const bars = 8; const bh = H / bars;
      for (let i = 0; i < bars; i += 1) {
        const bp = easeOutCubic(clamp((p - i * 0.035) / 0.72));
        if (bp <= 0) continue;
        ctx.save();
        ctx.beginPath(); ctx.rect(0, i * bh, W * bp, bh + 1); ctx.clip();
        ctx.drawImage(curCanvas, 0, 0);
        ctx.restore();
        ctx.fillStyle = rgba(accent, 0.85 * (1 - bp * 0.5));
        ctx.fillRect(W * bp - 4, i * bh, 5, bh);
      }
    } else if (type === 'shard-wipe') {
      ctx.drawImage(prevCanvas, 0, 0);
      const front = -W * 0.3 + easeInOutCubic(p) * W * 1.55;
      const zig = [];
      const n = 9;
      for (let i = 0; i <= n; i += 1) {
        const yy = (i / n) * H;
        const zz = (i % 2 === 0 ? 1 : -1) * (70 + (i % 3) * 34);
        zig.push([front + zz, yy]);
      }
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-40, 0);
      zig.forEach(([px, py]) => ctx.lineTo(px, py));
      ctx.lineTo(-40, H);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(curCanvas, 0, 0);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = rgba(accent, 0.9); ctx.lineWidth = 6; ctx.shadowColor = accent; ctx.shadowBlur = 26;
      ctx.beginPath(); zig.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py))); ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 5; i += 1) {
        const sx = front + 80 + i * 110 - p * 120; const sy = 140 + i * 180;
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(0.5 + i * 0.6);
        ctx.fillStyle = rgba('#dff9ff', 0.28 * Math.sin(Math.PI * p));
        ctx.beginPath(); ctx.moveTo(0, -90); ctx.lineTo(34, 0); ctx.lineTo(0, 110); ctx.lineTo(-28, 10); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    } else if (type === 'perspective-flip') {
      ctx.fillStyle = '#020812'; ctx.fillRect(0, 0, W, H);
      const sx = Math.abs(Math.cos(p * Math.PI));
      const canvas = p < 0.5 ? prevCanvas : curCanvas;
      const sy = 1 + 0.06 * Math.sin(p * Math.PI);
      ctx.save();
      ctx.translate(CX, CY);
      ctx.scale(Math.max(0.02, sx), sy);
      ctx.drawImage(canvas, -CX, -CY);
      ctx.restore();
      ctx.fillStyle = rgba('#020812', 0.5 * (1 - sx)); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = rgba(accent, 0.5 * (1 - sx)); ctx.fillRect(CX - 2, 0, 4, H);
    } else if (type === 'glitch-slice') {
      ctx.drawImage(prevCanvas, 0, 0);
      const slices = 14; const sh = H / slices;
      for (let i = 0; i < slices; i += 1) {
        const h = Math.abs(Math.sin(i * 12.9898 + scene.index * 7.233)) % 1;
        const useCur = h < p * 1.35;
        const off = Math.sin(t * 58 + i * 3.7) * (1 - p) * 120 * (h > 0.5 ? 1 : -1);
        ctx.drawImage(useCur ? curCanvas : prevCanvas, 0, i * sh, W, sh, off, i * sh, W, sh);
      }
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = rgba('#ff2a5a', 0.16 * (1 - p)); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = rgba('#2af0ff', 0.14 * (1 - p)); ctx.fillRect(0, 0, W, H);
      ctx.restore();
      if (p > 0.82) { ctx.drawImage(curCanvas, 0, 0); }
    } else if (type === 'roll-wipe') {
      ctx.drawImage(prevCanvas, 0, 0);
      const q = easeOutCubic(p);
      ctx.save();
      ctx.translate(0, (1 - q) * H);
      ctx.rotate((1 - q) * 0.05);
      ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = -20;
      ctx.drawImage(curCanvas, 0, 0);
      ctx.restore();
      ctx.fillStyle = rgba(accent, 0.5 * (1 - q)); ctx.fillRect(0, (1 - q) * H - 6, W, 6);
    } else {
      ctx.drawImage(curCanvas, 0, 0);
    }
    ctx.restore();
  }

  function applyBeatFx(ctx, scene, t) {
    const pulse = beatPulse(t);
    const strong = strongPulse(scene, t);
    const accent = scene.background.palette.accent;
    if (pulse > 0.03 || strong > 0.03) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const g = ctx.createRadialGradient(CX, CY, 180, CX, CY, 1180);
      g.addColorStop(0, rgba(accent, 0.04 * pulse + 0.08 * strong));
      g.addColorStop(0.6, rgba(accent, 0.018 * pulse + 0.032 * strong));
      g.addColorStop(1, rgba(accent, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    if (strong > 0.36) {
      const shift = 1.5 + 5.5 * strong;
      const strength = clamp((strong - 0.3) / 0.6, 0, 1);
      caCtx.save();
      caCtx.setTransform(1, 0, 0, 1, 0, 0);
      caCtx.globalCompositeOperation = 'source-over'; caCtx.globalAlpha = 1;
      caCtx.clearRect(0, 0, W, H);
      caCtx.drawImage(frameCanvas, 0, 0);
      caCtx.globalCompositeOperation = 'multiply';
      caCtx.fillStyle = '#ff1e4a'; caCtx.fillRect(0, 0, W, H);
      caCtx.restore();
      ctx.save();
      ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.5 * strength;
      ctx.drawImage(caCanvas, -shift, 0);
      ctx.restore();
      caCtx.save();
      caCtx.setTransform(1, 0, 0, 1, 0, 0);
      caCtx.globalCompositeOperation = 'source-over'; caCtx.globalAlpha = 1;
      caCtx.clearRect(0, 0, W, H);
      caCtx.drawImage(frameCanvas, 0, 0);
      caCtx.globalCompositeOperation = 'multiply';
      caCtx.fillStyle = '#00e5ff'; caCtx.fillRect(0, 0, W, H);
      caCtx.restore();
      ctx.save();
      ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.5 * strength;
      ctx.drawImage(caCanvas, shift, 0);
      ctx.restore();
    }
    drawGrain(ctx, t);
  }

  function sceneAt(t) {
    let idx = 0;
    for (let i = 0; i < scenes.length; i += 1) if (t >= scenes[i].start - 1e-6) idx = i;
    return idx;
  }

  function render(ctx, time, frames = {}) {
    const t = clamp(time, 0, songDuration - 0.001);
    const idx = sceneAt(t);
    const scene = scenes[idx];
    const prev = idx > 0 ? scenes[idx - 1] : null;
    const trans = scene.transitionIn;
    const dur = trans ? TRANS_DUR[trans] || 0.3 : 0;
    const inTrans = prev && trans && dur > 0 && t - scene.start < dur;
    frameCtx.save();
    frameCtx.setTransform(1, 0, 0, 1, 0, 0);
    frameCtx.globalAlpha = 1;
    frameCtx.globalCompositeOperation = 'source-over';
    if (inTrans) {
      const p = clamp((t - scene.start) / dur, 0, 1);
      // The outgoing scene keeps playing through the cut, so its dive lands on the peak.
      renderSceneTo(prevCtx, prev, t, frames);
      renderSceneTo(curCtx, scene, t, frames);
      compositeTransition(frameCtx, trans, p, scene, t);
    } else {
      renderSceneTo(frameCtx, scene, t, frames);
    }
    frameCtx.restore();
    applyBeatFx(frameCtx, scene, t);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(frameCanvas, 0, 0);
    ctx.restore();
  }

  return { render, prepare, scenes, storyboard, songDuration, assets };
}
