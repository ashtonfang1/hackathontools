// Shared loop timing for phases that replay a clip longer than its 8 second
// length. The clip plays from `fade` to `cycle + fade` and crossfades back to
// the `0 .. fade` head at the end of each cycle, so the seam stays soft.
// The renderer uses mainFrame / fadeFrame to load video frames and the intro
// uses fadeProgress to blend them, so both sides always agree on timing.
import { clamp } from './story-util.mjs';

export const LOOP_CLIP_FRAMES = 480;
export const LOOP_CLIP_FPS = 60;

export function loopState(phase, lt, opts = {}) {
  const clipFrames = opts.clipFrames ?? LOOP_CLIP_FRAMES;
  const fps = opts.fps ?? LOOP_CLIP_FPS;
  const cycle = phase.loopCycle ?? 7.0;
  const fade = phase.loopFade ?? 0.8;
  const tau = ((lt % cycle) + cycle) % cycle;
  const base = phase.offsetFrames || 0;
  const wrap = (v) => ((v % clipFrames) + clipFrames) % clipFrames;
  const mainFrame = wrap(base + Math.round((tau + fade) * fps));
  const inFade = tau >= cycle - fade;
  const fadeFrame = inFade ? wrap(base + Math.round((tau - (cycle - fade)) * fps)) : null;
  const fadeProgress = clamp((tau - (cycle - fade)) / Math.max(1e-6, fade));
  return { cycle, fade, tau, mainFrame, fadeFrame, fadeProgress };
}
