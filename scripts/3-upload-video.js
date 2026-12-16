#!/usr/bin/env node
/**
 * scripts/3-upload-video.js
 * Uploads the best available YouTube master to YouTube Studio using your saved
 * browser session, sets visibility to Unlisted, and marks the video as not made
 * for kids. Default file: workspace/media/demo-final-youtube-1440p.mp4 when it
 * exists, else workspace/media/demo-final.mp4. Pass --file <path> to choose
 * another file.
 *
 * Why Playwright YouTube Studio instead of unverified YouTube Data API v3?
 * Google restricts unverified OAuth projects (post-2020) to PRIVATE uploads only,
 * and Devpost cannot embed private videos for hackathon judges.
 */
require('dotenv').config();
const runtime = require('./_runtime');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const SESSION_DIR = runtime.SESSION_DIR;
const WORKSPACE = path.resolve(__dirname, '..', 'workspace');
const YOUTUBE_MASTER = path.join(WORKSPACE, 'media', 'demo-final-youtube-1440p.mp4');
const BASE_MASTER = path.join(WORKSPACE, 'media', 'demo-final.mp4');
const DEVLOG_PATH = path.join(WORKSPACE, 'devlog.json');

function parseFileArg(argv) {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--file' || arg === '-f') {
      const value = argv[i + 1];
      if (!value) throw new Error('--file needs a path.');
      return value;
    }
    if (arg.startsWith('--file=')) {
      const value = arg.slice('--file='.length);
      if (!value) throw new Error('--file needs a path.');
      return value;
    }
    if (arg === '--help' || arg === '-h') return 'help';
  }
  return '';
}

(async () => {
  let fileChoice;
  try {
    fileChoice = parseFileArg(process.argv.slice(2));
  } catch (err) {
    console.error(`[upload-video] ${err.message}`);
    process.exit(1);
  }
  if (fileChoice === 'help') {
    console.log('Usage: npm run upload-video -- [--file <path>]');
    console.log('Default: workspace/media/demo-final-youtube-1440p.mp4 when it exists, else workspace/media/demo-final.mp4.');
    return;
  }
  const VIDEO_FILE = fileChoice
    ? path.resolve(process.cwd(), fileChoice)
    : (fs.existsSync(YOUTUBE_MASTER) ? YOUTUBE_MASTER : BASE_MASTER);
  if (!fs.existsSync(VIDEO_FILE)) {
    console.error(`[upload-video] Video file not found at ${VIDEO_FILE}. Run 'npm run video:youtube -- workspace/media/demo-final.mp4' or 'npm run video' first, or pass --file <path>.`);
    process.exit(1);
  }
  console.log(`[upload-video] Using video file: ${VIDEO_FILE}`);
  let hasSession = false;
  let sessionError = '';
  try {
    hasSession = runtime.hasSession();
  } catch (err) {
    sessionError = err && err.message ? err.message : String(err);
  }
  if (!hasSession) {
    console.error(
      `[upload-video] ${sessionError || `No saved session. Run 'npm run save-session' on a desktop machine, put a storage-state file at .sessions/storage-state.json, or set STORAGE_STATE / STORAGE_STATE_JSON.`}`
    );
    process.exit(1);
  }

  const devlog = JSON.parse(fs.readFileSync(DEVLOG_PATH, 'utf8'));
  const ytTitle = `${devlog.title || 'Hackathon Project'}: ${devlog.tagline || 'Demo'}`.slice(0, 98);
  const repoUrl = devlog.repoUrl || '';
  const repoLabel = /gitlab/i.test(repoUrl) ? 'GitLab Repository' : /github/i.test(repoUrl) ? 'GitHub Repository' : 'Repository';
  const ytDesc = [
    devlog.tagline || '',
    '',
    devlog.demoUrl ? `Live Demo: ${devlog.demoUrl}` : '',
    devlog.repoUrl ? `${repoLabel}: ${devlog.repoUrl}` : '',
    '',
    'Built With: ' + (devlog.builtWith || []).join(', ')
  ].filter(Boolean).join('\n');

  const session = await runtime.openSessionContext(chromium, {
    headless: !runtime.preferHeaded(),
    viewport: { width: 1366, height: 900 }
  });
  const context = session.context;
  const page = context.pages()[0] || await context.newPage();

  console.log('[upload-video] Opening YouTube Studio upload flow...');
  await page.goto('https://studio.youtube.com/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3500);

  // Trigger Create -> Upload videos
  const createBtn = page.locator('#create-icon, ytcp-button#create-icon, [aria-label="Create"]').first();
  if (await createBtn.isVisible().catch(() => false)) {
    await createBtn.click();
    await page.waitForTimeout(800);
    const uploadItem = page.locator('tp-yt-paper-item:has-text("Upload videos"), #text-item-0').first();
    if (await uploadItem.isVisible().catch(() => false)) await uploadItem.click();
  }

  let fileInput = page.locator('input[type="file"]').first();
  if ((await fileInput.count()) === 0) {
    // The upload dialog may not have opened yet; try the Create button once more.
    const retryCreate = page.locator('#create-icon, ytcp-button#create-icon, [aria-label="Create"]').first();
    if (await retryCreate.isVisible().catch(() => false)) {
      await retryCreate.click();
      await page.waitForTimeout(800);
      const retryUpload = page.locator('tp-yt-paper-item:has-text("Upload videos"), #text-item-0').first();
      if (await retryUpload.isVisible().catch(() => false)) await retryUpload.click();
    }
    fileInput = page.locator('input[type="file"]').first();
  }
  await fileInput.waitFor({ state: 'attached', timeout: 30000 });
  await fileInput.setInputFiles(VIDEO_FILE);
  console.log('[upload-video] Uploading MP4 file...');
  await page.waitForTimeout(5000);

  // Fill Title & Description
  const titleBoxes = page.locator('#textbox[aria-label*="title" i], ytcp-social-suggestions-textbox #textbox');
  if (await titleBoxes.first().isVisible().catch(() => false)) {
    await titleBoxes.first().click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type(ytTitle);
  }
  if (await titleBoxes.nth(1).isVisible().catch(() => false)) {
    await titleBoxes.nth(1).click();
    await page.keyboard.type(ytDesc);
  }

  // Select "No, it's not made for kids" and make sure it took effect.
  const notForKids = page.locator('tp-yt-paper-radio-button[name="VIDEO_MADE_FOR_KIDS_NOT_MFK"]').first();
  if (!(await notForKids.isVisible().catch(() => false))) {
    throw new Error('[upload-video] Could not find "No, it\'s not made for kids". Upload stopped before saving.');
  }
  await notForKids.click();
  await page.waitForTimeout(500);
  if ((await notForKids.getAttribute('aria-checked')) !== 'true') {
    throw new Error('[upload-video] "No, it\'s not made for kids" was not selected. Upload stopped before saving.');
  }

  // Step through Next -> Next -> Next (Checks -> Visibility)
  for (let step = 0; step < 3; step++) {
    await page.waitForTimeout(1500);
    const nextBtn = page.locator('#next-button').first();
    if (await nextBtn.isVisible().catch(() => false)) await nextBtn.click();
  }

  await page.waitForTimeout(1500);
  // Rule: demo videos are always Unlisted (never Public or Private). Make sure it is selected.
  const visRadio = page.locator('tp-yt-paper-radio-button[name="UNLISTED"]').first();
  if (!(await visRadio.isVisible().catch(() => false))) {
    throw new Error('[upload-video] Could not find the Unlisted visibility option. Upload stopped before saving.');
  }
  await visRadio.click();
  await page.waitForTimeout(500);
  if ((await visRadio.getAttribute('aria-checked')) !== 'true') {
    throw new Error('[upload-video] Unlisted visibility was not selected. Upload stopped before saving.');
  }

  // Capture share URL before clicking Save/Done
  await page.waitForTimeout(2000);
  const shareLinkEl = page.locator('a.style-scope.ytcp-video-info[href*="youtu"]').first();
  let videoUrl = '';
  if (await shareLinkEl.isVisible().catch(() => false)) {
    videoUrl = (await shareLinkEl.getAttribute('href')) || '';
  }

  // Wait for upload processing enough to click Done/Save
  const doneBtn = page.locator('#done-button').first();
  await doneBtn.waitFor({ state: 'visible', timeout: 60000 });
  await doneBtn.click();
  await page.waitForTimeout(4000);

  if (!videoUrl) {
    const closeLink = page.locator('a[href*="youtu.be/"], a[href*="youtube.com/watch"]').first();
    if (await closeLink.isVisible().catch(() => false)) {
      videoUrl = (await closeLink.getAttribute('href')) || '';
    }
  }

  if (videoUrl) {
    devlog.videoUrl = videoUrl.trim();
    fs.writeFileSync(DEVLOG_PATH, JSON.stringify(devlog, null, 2), 'utf8');
    console.log(`[upload-video] Saved YouTube URL to devlog.json: ${devlog.videoUrl}`);
  } else {
    console.warn('[upload-video] Upload completed; copy the YouTube link into workspace/devlog.json if not auto-detected.');
  }

  await session.close();
})();
