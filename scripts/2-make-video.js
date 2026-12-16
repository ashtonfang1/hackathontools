#!/usr/bin/env node
/**
 * scripts/2-make-video.js
 * Builds a complete hackathon demo video (workspace/media/demo-final.mp4):
 *   1) Reads scenes from workspace/video-plan.json (written by the AI agent using youtube-writer skill)
 *   2) Synthesizes neural voiceover per scene via `edge-tts` (falls back to silent audio track if unavailable)
 *   3) Records each scene at 1920x1080 (animated title/architecture cards + live Playwright browser walkthroughs of APP_URL)
 *   4) Concatenates & muxes video + voiceover with FFmpeg as a high-quality H.264/AAC master (CRF 18), trimming blank startup frames and enforcing max duration
 */
require('dotenv').config();
require('./_runtime');
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { chromium } = require('playwright');

// HACKATHON_WORKSPACE lets tests write to a disposable folder without touching
// the real workspace/media files.
const WORKSPACE = process.env.HACKATHON_WORKSPACE
  ? path.resolve(process.env.HACKATHON_WORKSPACE)
  : path.resolve(__dirname, '..', 'workspace');
const MEDIA_DIR = path.join(WORKSPACE, 'media');
const PLAN_PATH = path.join(WORKSPACE, 'video-plan.json');
const INTEL_PATH = path.join(WORKSPACE, 'hackathon-intel', 'hackathon.json');

function getAudioDurationSec(audioFile) {
  try {
    const out = execFileSync('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      audioFile
    ], { encoding: 'utf8' }).trim();
    return Math.max(2.5, parseFloat(out) || 4.0);
  } catch {
    return 5.0;
  }
}

function synthesizeNarration(text, outMp3, voice) {
  const res = spawnSync('edge-tts', ['--voice', voice, '--text', text, '--write-media', outMp3], {
    encoding: 'utf8'
  });
  if (res.status === 0 && fs.existsSync(outMp3)) {
    return true;
  }
  // Fallback: generate 5s silent MP3 via ffmpeg so pipeline never crashes
  console.warn('  [warn] edge-tts unavailable; generating silent audio placeholder via ffmpeg.');
  execFileSync('ffmpeg', [
    '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo',
    '-t', '5', '-q:a', '9', '-acodec', 'libmp3lame', outMp3
  ]);
  return false;
}

function buildCardHtml(title, heading, subheading, narration) {
  return `<!DOCTYPE html><html><head><style>
    body {
      margin: 0; width: 1920px; height: 1080px; display: flex; flex-direction: column;
      justify-content: center; padding: 132px; box-sizing: border-box;
      font-family: 'Manrope', 'Segoe UI', system-ui, sans-serif;
      background: radial-gradient(circle at 86% 10%, #fcf4e6 0%, #f5efe3 48%, #ece3d2 100%);
      color: #1e2a24;
    }
    .brand { color: #a94126; font-size: 32px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; margin-bottom: 33px; }
    .brand span { color: #d1583a; }
    h1 { font-family: 'Fraunces', Georgia, 'Times New Roman', serif; font-weight: 600; font-size: 117px; line-height: 1.03; letter-spacing: -0.025em; margin: 0 0 33px; max-width: 1560px; }
    h2 { font-family: 'Newsreader', Georgia, 'Times New Roman', serif; font-style: italic; font-weight: 400; font-size: 47px; color: #46524b; margin: 0 0 51px; max-width: 1350px; line-height: 1.3; }
    .rule { width: 96px; height: 8px; border-radius: 999px; background: #d1583a; margin-bottom: 39px; }
    .caption {
      margin-top: auto; padding: 27px 36px; border-radius: 21px;
      background: #fffdf8; border: 1px solid #e3d8c4; border-left: 9px solid #d1583a;
      font-size: 35px; color: #2a362f; line-height: 1.45;
      box-shadow: 0 27px 60px -39px rgba(70, 52, 25, 0.38);
    }
  </style></head><body>
    <div class="brand">${title}<span>.</span></div>
    <div class="rule"></div>
    <h1>${heading}</h1>
    <h2>${subheading || ''}</h2>
    <div class="caption">${narration}</div>
  </body></html>`;
}

(async () => {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  const plan = JSON.parse(fs.readFileSync(PLAN_PATH, 'utf8'));
  let maxSeconds = Number(process.env.MAX_VIDEO_SECONDS || plan.maxDurationSeconds || 120);
  if (fs.existsSync(INTEL_PATH)) {
    const intel = JSON.parse(fs.readFileSync(INTEL_PATH, 'utf8'));
    if (intel.maxVideoSeconds) maxSeconds = Math.min(maxSeconds, intel.maxVideoSeconds);
  }

  const voice = process.env.TTS_VOICE || 'en-US-AndrewMultilingualNeural';
  const segmentMp4s = [];

  for (let i = 0; i < plan.scenes.length; i++) {
    const scene = plan.scenes[i];
    console.log(`[video] Rendering scene ${i + 1}/${plan.scenes.length}: ${scene.id} (${scene.type})`);

    const audioPath = path.join(MEDIA_DIR, `tts_${i}.mp3`);
    synthesizeNarration(scene.narration || 'Demo walkthrough step.', audioPath, voice);
    const audioDur = getAudioDurationSec(audioPath) + (scene.durationBufferSec || 0.6);

    const rawVideoDir = path.join(MEDIA_DIR, `raw_scene_${i}`);
    fs.mkdirSync(rawVideoDir, { recursive: true });

    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      recordVideo: { dir: rawVideoDir, size: { width: 1920, height: 1080 } }
    });
    const page = await context.newPage();

    const startMs = Date.now();
    if (scene.type === 'browser') {
      const targetUrl = scene.url || plan.appUrl || process.env.APP_URL || 'http://localhost:3000';
      try {
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
      } catch {
        await page.setContent(buildCardHtml(plan.projectTitle, 'Live Application Demo', targetUrl, scene.narration));
      }

      // Inject subtle burned-in caption bar
      await page.evaluate((captionText) => {
        const bar = document.createElement('div');
        bar.textContent = captionText;
        bar.style.cssText = 'position:fixed;bottom:27px;left:50%;transform:translateX(-50%);z-index:999999;background:rgba(30,42,36,0.93);color:#fdf8ee;padding:15px 30px;border-radius:15px;font:600 25px system-ui,sans-serif;max-width:86%;text-align:center;border:1px solid rgba(245,239,227,0.28);box-shadow:0 15px 45px -18px rgba(0,0,0,0.45);';
        document.body.appendChild(bar);
      }, scene.caption || scene.narration || '');

      for (const step of (scene.actions || [])) {
        try {
          if (step.action === 'click' && step.selector) await page.click(step.selector, { timeout: 4000 });
          else if (step.action === 'fill' && step.selector) await page.fill(step.selector, step.value || '', { timeout: 4000 });
          else if (step.action === 'scroll') await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'smooth' }), step.y || 300);
          else if (step.action === 'goto' && step.url) await page.goto(step.url, { waitUntil: 'domcontentloaded' });
          else if (step.action === 'waitForTimeout') await page.waitForTimeout(step.ms || 1000);
        } catch (actionErr) {
          console.warn(`  [scene action skipped] ${step.action}: ${actionErr.message}`);
        }
      }
    } else {
      await page.setContent(
        buildCardHtml(plan.projectTitle || 'Hackathon Demo', scene.heading || '', scene.subheading || '', scene.narration || ''),
        { waitUntil: 'load' }
      );
    }

    const elapsedSec = (Date.now() - startMs) / 1000;
    const remainMs = Math.max(600, Math.ceil((audioDur - elapsedSec + 0.5) * 1000));
    await page.waitForTimeout(remainMs);

    const videoObj = page.video();
    await context.close();
    await browser.close();
    const webmPath = await videoObj.path();

    const segMp4 = path.join(MEDIA_DIR, `segment_${i}.mp4`);
    // Trim initial 0.35s Playwright white startup frame, transcode to H.264 + AAC, match narration length
    execFileSync('ffmpeg', [
      '-y',
      '-ss', '0.35',
      '-i', webmPath,
      '-i', audioPath,
      '-t', audioDur.toFixed(2),
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '18',
      '-profile:v', 'high',
      '-pix_fmt', 'yuv420p',
      '-r', '30',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-ar', '48000',
      '-ac', '2',
      '-shortest',
      segMp4
    ]);
    segmentMp4s.push(segMp4);
  }

  const concatListPath = path.join(MEDIA_DIR, 'concat_list.txt');
  fs.writeFileSync(
    concatListPath,
    segmentMp4s.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'),
    'utf8'
  );

  const finalMp4 = path.join(MEDIA_DIR, 'demo-final.mp4');
  // Safety cap 2s below maxSeconds so judges never disqualify for 1s overrun
  const hardCap = Math.max(30, maxSeconds - 2);
  execFileSync('ffmpeg', [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatListPath,
    '-t', String(hardCap),
    '-c:v', 'libx264',
    '-preset', 'slow',
    '-crf', '18',
    '-profile:v', 'high',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-ar', '48000',
    '-movflags', '+faststart',
    finalMp4
  ]);

  console.log(`\n[video] Demo video ready (1080p master, H.264 CRF 18, ${hardCap}s max enforced): ${finalMp4}`);
})();
