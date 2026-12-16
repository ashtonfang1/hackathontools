#!/usr/bin/env node
/**
 * scripts/4-submit-devpost.js
 * Automates the entire Devpost project creation & multi-step hackathon submission flow:
 *   - Ensures registration on https://<slug>.devpost.com & clicks "Start project" (or resumes existing draft)
 *   - Step 1: Manage Team (invites teammateEmails if provided)
 *   - Step 2: Project Overview (Project Name, Tagline <100 chars, 3:2 Thumbnail upload)
 *   - Step 3: Project Details (Markdown Story from DEVPOST.md, Built With tags, Try It Out URLs, Gallery screenshots, YouTube Video URL)
 *   - Step 4: Additional Details (Prize Track checkboxes, Submitter Type, Country, Custom Questions)
 *   - Step 5 & 6: Terms checkbox + Final Submit (when --auto-submit or AUTO_SUBMIT=true) + Receipt Screenshot
 */
require('dotenv').config();
const runtime = require('./_runtime');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const SESSION_DIR = runtime.SESSION_DIR;
const WORKSPACE = path.resolve(__dirname, '..', 'workspace');
const DEVLOG_PATH = path.join(WORKSPACE, 'devlog.json');
const STORY_PATH = path.join(WORKSPACE, 'DEVPOST.md');
const MEDIA_DIR = path.join(WORKSPACE, 'media');

const AUTO_SUBMIT = process.argv.includes('--auto-submit') || process.env.AUTO_SUBMIT === 'true';

async function fillFirstVisible(page, selectors, value) {
  if (!value) return false;
  for (const sel of selectors) {
    const loc = page.locator(sel).first();
    if (await loc.isVisible().catch(() => false)) {
      await loc.fill(String(value));
      return true;
    }
  }
  return false;
}

async function clickSaveAndContinue(page) {
  const candidates = [
    'input[type="submit"][value*="Save" i]',
    'button[type="submit"]:has-text("Save")',
    'button:has-text("Save and continue")',
    'input[type="submit"]',
    'button[type="submit"]'
  ];
  for (const sel of candidates) {
    const btn = page.locator(sel).first();
    if (await btn.isVisible().catch(() => false)) {
      await Promise.all([
        page.waitForLoadState('domcontentloaded').catch(() => {}),
        btn.click()
      ]);
      await page.waitForTimeout(1800);
      return true;
    }
  }
  return false;
}

(async () => {
  let hasSession = false;
  let sessionError = '';
  try {
    hasSession = runtime.hasSession();
  } catch (err) {
    sessionError = err && err.message ? err.message : String(err);
  }
  if (!hasSession) {
    console.error(
      '[submit] ' +
        (sessionError ||
          'Missing Devpost login session. Run `npm run save-session` on a desktop machine, put a storage-state file at .sessions/storage-state.json, or set STORAGE_STATE / STORAGE_STATE_JSON.')
    );
    process.exit(1);
  }

  const devlog = JSON.parse(fs.readFileSync(DEVLOG_PATH, 'utf8'));
  const storyMd = fs.existsSync(STORY_PATH) ? fs.readFileSync(STORY_PATH, 'utf8') : '';
  // .env wins over the devlog so a stale template value cannot target the wrong hackathon.
  const baseUrl = (process.env.HACKATHON_URL || devlog.hackathonUrl || '').replace(/\/+$/, '');
  if (!baseUrl) {
    console.error('[submit] Missing hackathon URL. Set HACKATHON_URL in .env or hackathonUrl in workspace/devlog.json.');
    process.exit(1);
  }
  if (/example-hackathon\.devpost\.com/i.test(baseUrl)) {
    console.error('[submit] HACKATHON_URL still points at the example placeholder. Set the real Devpost hackathon URL first.');
    process.exit(1);
  }

  const session = await runtime.openSessionContext(chromium, {
    headless: !runtime.preferHeaded(),
    viewport: { width: 1366, height: 920 }
  });
  const context = session.context;
  const page = context.pages()[0] || await context.newPage();

  console.log(`[submit] Navigating to hackathon page: ${baseUrl}`);
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1800);
  if (!(await runtime.waitForCloudflare(page))) {
    console.warn('[submit] Devpost is still showing a Cloudflare challenge. Wait a moment, then retry with a fresh session.');
  }

  // 0. Register for hackathon if "Join hackathon" / "Register" button is present
  const joinBtn = page.locator('a:has-text("Join hackathon"), a:has-text("Register for"), button:has-text("Join hackathon")').first();
  if (await joinBtn.isVisible().catch(() => false)) {
    console.log('[submit] Joining hackathon...');
    await joinBtn.click();
    await page.waitForTimeout(2200);
    // Check eligibility / rules checkboxes on registration modal/page if prompted
    const regChecks = page.locator('input[type="checkbox"]');
    const count = await regChecks.count();
    for (let i = 0; i < count; i++) {
      const cb = regChecks.nth(i);
      if ((await cb.isVisible().catch(() => false)) && !(await cb.isChecked().catch(() => false))) {
        await cb.check().catch(() => {});
      }
    }
    const completeReg = page.locator('button[type="submit"]:has-text("Register"), input[type="submit"][value*="Register" i]').first();
    if (await completeReg.isVisible().catch(() => false)) {
      await completeReg.click();
      await page.waitForTimeout(2200);
    }
  }

  // 1. Click "Start project", "Edit project", or "Enter a Submission"
  const startSelectors = [
    'a:has-text("Edit project")',
    'a:has-text("Continue submission")',
    'a:has-text("Start project")',
    'a:has-text("Create project")',
    'a:has-text("Enter a Submission")',
    'a[href*="submissions"]'
  ];
  let enteredFlow = false;
  for (const sel of startSelectors) {
    const link = page.locator(sel).first();
    if (await link.isVisible().catch(() => false)) {
      console.log(`[submit] Opening submission flow via '${sel}'...`);
      await link.click();
      await page.waitForTimeout(2200);
      enteredFlow = true;
      break;
    }
  }
  if (!enteredFlow) {
    console.log('[submit] Navigating to /My Projects fallback...');
    await page.goto('https://devpost.com/software/new', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);
  }

  // If prompted to choose "Create a new project" vs "Import from portfolio", create new
  const createNewBtn = page.locator('button:has-text("Create a new project"), a:has-text("Create a new project"), input[value*="Create" i]').first();
  if (await createNewBtn.isVisible().catch(() => false)) {
    await createNewBtn.click();
    await page.waitForTimeout(2000);
  }

  // STEP 1: Manage Team (if currently on manage team step)
  if ((devlog.teammateEmails || []).length > 0) {
    for (const email of devlog.teammateEmails) {
      const invited = await fillFirstVisible(page, ['input[type="email"]', 'input[name*="email" i]'], email);
      if (invited) {
        const sendBtn = page.locator('button:has-text("Send"), input[value*="Invite" i]').first();
        if (await sendBtn.isVisible().catch(() => false)) await sendBtn.click();
        await page.waitForTimeout(1000);
      }
    }
  }
  if (/team/i.test(page.url())) {
    await clickSaveAndContinue(page);
  }

  // Navigate directly via top submission nav tabs when present
  const gotoStepTab = async (pattern) => {
    const tab = page.locator(`nav a, .submission-nav a, ul.steps a, a`).filter({ hasText: pattern }).first();
    if (await tab.isVisible().catch(() => false)) {
      await tab.click();
      await page.waitForTimeout(1800);
      return true;
    }
    return false;
  };

  // STEP 2: Project Overview (Name, Tagline, Thumbnail)
  await gotoStepTab(/Project overview|Overview/i);
  console.log('[submit] Filling Step 2: Project Overview...');
  await fillFirstVisible(page, [
    'input[name="software[name]"]',
    'input[id*="software_name"]',
    'input[name*="title" i]'
  ], devlog.title || 'Hackathon Project');

  await fillFirstVisible(page, [
    'input[name="software[tagline]"]',
    'input[id*="tagline"]',
    'textarea[name*="tagline" i]'
  ], (devlog.tagline || '').slice(0, 100));

  const thumbPath = path.join(MEDIA_DIR, 'thumbnail.png');
  if (fs.existsSync(thumbPath)) {
    const thumbInput = page.locator('input[type="file"][name*="thumbnail" i], input[type="file"][accept*="image" i], input[type="file"]').first();
    if ((await thumbInput.count()) > 0) {
      await thumbInput.setInputFiles(thumbPath).catch((e) => console.warn('  [warn] Thumbnail upload:', e.message));
      await page.waitForTimeout(2500);
    }
  }
  await clickSaveAndContinue(page);

  // STEP 3: Project Details (Story Markdown, Built With tags, Links, Gallery, Video URL)
  await gotoStepTab(/Project details|Details/i);
  console.log('[submit] Filling Step 3: Project Details...');
  await fillFirstVisible(page, [
    'textarea[name="software[description]"]',
    'textarea[id*="description"]',
    'textarea'
  ], storyMd);

  // Built With tags (Select2 / Tag input)
  const tagInput = page.locator(
    'input.select2-search__field, #s2id_autogen1, input[placeholder*="technology" i], input[placeholder*="languages" i], input[id*="built_with" i]'
  ).first();
  if (await tagInput.isVisible().catch(() => false)) {
    for (const tag of (devlog.builtWith || []).slice(0, 25)) {
      await tagInput.click();
      await tagInput.fill(tag);
      await page.waitForTimeout(550);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(300);
    }
  }

  // "Try it out" links (Demo + repository URL)
  const urlsToFill = [devlog.demoUrl, devlog.repoUrl].filter(Boolean);
  const urlInputs = page.locator('input[name*="urls" i], input[placeholder*="http" i]:not([name*="video" i])');
  for (let i = 0; i < urlsToFill.length; i++) {
    if (i >= await urlInputs.count()) {
      const addLink = page.locator('a:has-text("Add another link"), button:has-text("Add another link")').first();
      if (await addLink.isVisible().catch(() => false)) await addLink.click();
      await page.waitForTimeout(400);
    }
    if (i < await urlInputs.count()) {
      await urlInputs.nth(i).fill(urlsToFill[i]).catch(() => {});
    }
  }

  // Gallery images
  const galleryFiles = fs.existsSync(MEDIA_DIR)
    ? fs.readdirSync(MEDIA_DIR).filter((f) => /^gallery-.*\.(png|jpg|jpeg|gif)$/i.test(f)).map((f) => path.join(MEDIA_DIR, f))
    : [];
  if (galleryFiles.length > 0) {
    const galleryInput = page.locator('input[type="file"][multiple], input[type="file"][name*="scan" i], input[type="file"][name*="image" i]').first();
    if ((await galleryInput.count()) > 0) {
      await galleryInput.setInputFiles(galleryFiles).catch(() => {});
      await page.waitForTimeout(2500);
    }
  }

  // Video Demo URL
  await fillFirstVisible(page, [
    'input[name="software[video_url]"]',
    'input[id*="video_url"]',
    'input[placeholder*="youtube" i]'
  ], devlog.videoUrl);

  await clickSaveAndContinue(page);

  // STEP 4: Additional Details (Prize tracks, Repo link if asked here, Custom questions)
  await gotoStepTab(/Additional details|Additional info/i);
  console.log('[submit] Filling Step 4: Additional Details & Prize Tracks...');

  // Opt into matching prize tracks by label text
  for (const trackName of (devlog.prizeTracks || [])) {
    const labelLoc = page.locator('label').filter({ hasText: new RegExp(trackName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }).first();
    if (await labelLoc.isVisible().catch(() => false)) {
      await labelLoc.click().catch(() => {});
    }
  }

  // Fill repository URL if requested as a dedicated field in Step 4
  if (devlog.repoUrl) {
    await fillFirstVisible(page, [
      'input[placeholder*="github.com" i]',
      'input[placeholder*="gitlab.com" i]',
      'input[name*="github" i]',
      'input[name*="gitlab" i]',
      'input[name*="repo" i]'
    ], devlog.repoUrl);
  }

  // Fill custom organizer questions mapped in devlog.additionalDetails.customAnswers
  const customAnswers = (devlog.additionalDetails && devlog.additionalDetails.customAnswers) || {};
  for (const [questionSubstring, answerText] of Object.entries(customAnswers)) {
    const fieldGroup = page.locator('.form-group, .field, div').filter({ hasText: questionSubstring }).first();
    const input = fieldGroup.locator('textarea, input[type="text"], input[type="url"]').first();
    if (await input.isVisible().catch(() => false)) {
      await input.fill(String(answerText)).catch(() => {});
    }
  }
  await clickSaveAndContinue(page);

  // STEP 5: Final Submit Step
  await gotoStepTab(/^Submit$|Review and submit/i);
  console.log('[submit] Reached Step 5: Final Review & Submit...');

  // Check official rules / eligibility agreement checkboxes
  const termsChecks = page.locator('input[type="checkbox"]');
  const tCount = await termsChecks.count();
  for (let i = 0; i < tCount; i++) {
    const cb = termsChecks.nth(i);
    if ((await cb.isVisible().catch(() => false)) && !(await cb.isChecked().catch(() => false))) {
      await cb.check().catch(() => {});
    }
  }

  const receiptDraftPath = path.join(MEDIA_DIR, 'devpost-pre-submit.png');
  await page.screenshot({ path: receiptDraftPath, fullPage: true });
  console.log('[submit] Saved pre-submit verification screenshot:', receiptDraftPath);

  if (AUTO_SUBMIT) {
    const finalSubmitBtn = page.locator(
      'input[type="submit"][value*="Submit project" i], button[type="submit"]:has-text("Submit project"), button:has-text("Complete submission")'
    ).first();
    if (await finalSubmitBtn.isVisible().catch(() => false)) {
      console.log('[submit] AUTO_SUBMIT enabled -> Clicking final Submit Project button!');
      await Promise.all([
        page.waitForLoadState('domcontentloaded').catch(() => {}),
        finalSubmitBtn.click()
      ]);
      await page.waitForTimeout(3000);
      const receiptFinal = path.join(MEDIA_DIR, 'submission-receipt.png');
      await page.screenshot({ path: receiptFinal, fullPage: true });
      console.log('[submit] SUBMISSION COMPLETE! Receipt saved to:', receiptFinal);
    } else {
      console.warn('[submit] Final Submit button not visible yet — inspect open browser window for any required custom hackathon fields.');
      await page.waitForTimeout(15000);
    }
  } else {
    console.log('[submit] Draft saved and ready! Re-run with `--auto-submit` (or set AUTO_SUBMIT=true in .env) to click the final Submit button automatically.');
    await page.waitForTimeout(8000);
  }

  await session.close();
})();
