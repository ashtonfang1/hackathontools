#!/usr/bin/env node
/**
 * scripts/auth-login.js
 * Opens a persistent Playwright Chromium context in ./.sessions/browser-profile
 * so you can sign into Devpost and YouTube Studio once. All subsequent scripts reuse it.
 */
const runtime = require('./_runtime');
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const SESSION_DIR = path.resolve(__dirname, '..', '.sessions', 'browser-profile');

(async () => {
  if (!runtime.hasDisplay()) {
    console.error('No display detected, so a visible login window cannot open here.');
    console.error('Run `npm run auth` on a desktop machine, or provide a Playwright storage-state file at .sessions/storage-state.json.');
    process.exit(1);
  }
  fs.mkdirSync(SESSION_DIR, { recursive: true });
  console.log('Opening persistent browser profile at:', SESSION_DIR);
  console.log('1) Log into Devpost in Tab 1.');
  console.log('2) Log into YouTube Studio (or Vimeo) in Tab 2 so demo videos can upload as Unlisted (not made for kids).');
  console.log('3) Close the browser window (or press Ctrl+C here) when finished.');

  const context = await chromium.launchPersistentContext(SESSION_DIR, {
    headless: false,
    viewport: { width: 1366, height: 900 }
  });

  const devpostPage = context.pages()[0] || await context.newPage();
  await devpostPage.goto('https://secure.devpost.com/users/login', { waitUntil: 'domcontentloaded' });

  const ytPage = await context.newPage();
  await ytPage.goto('https://studio.youtube.com/', { waitUntil: 'domcontentloaded' });

  await new Promise((resolve) => {
    context.on('close', resolve);
  });
  console.log('Session saved successfully.');
})();
