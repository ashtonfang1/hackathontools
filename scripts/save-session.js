#!/usr/bin/env node
/**
 * scripts/save-session.js
 * Run this on a computer with a visible browser window (your own laptop or desktop).
 * It opens Devpost and YouTube Studio tabs so you can log in by hand, then saves
 * one Playwright storage-state JSON file that holds both logins.
 *
 * It writes .sessions/storage-state.json (gitignored) in this repo by default.
 * Use the file with upload-video and submit in any workspace:
 *   - keep it at .sessions/storage-state.json, or
 *   - set STORAGE_STATE=/path/to/storage-state.json, or
 *   - save its contents as the STORAGE_STATE_JSON secret on a cloud workspace.
 *
 * Usage: node scripts/save-session.js [--out /path/storage-state.json]
 */
require('dotenv').config();
const runtime = require('./_runtime');
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { chromium } = require('playwright');

function parseArgs(argv) {
  let out = path.join(runtime.ROOT, '.sessions', 'storage-state.json');
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--out' && argv[i + 1]) {
      out = path.resolve(process.cwd(), argv[++i]);
    } else if (arg.startsWith('--out=')) {
      out = path.resolve(process.cwd(), arg.slice(6));
    }
  }
  return { out };
}

(async () => {
  const { out } = parseArgs(process.argv.slice(2));
  if (!runtime.hasDisplay() && process.env.HEADLESS !== 'false') {
    console.error('[save-session] No display detected, so a login window cannot open here.');
    console.error('[save-session] Run this on your own computer (laptop or desktop), then carry the JSON to the cloud workspace.');
    process.exit(1);
  }

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });

  const devpost = await context.newPage();
  await devpost.goto('https://secure.devpost.com/users/login', { waitUntil: 'domcontentloaded' }).catch(() => {});
  const youtube = await context.newPage();
  await youtube.goto('https://studio.youtube.com/', { waitUntil: 'domcontentloaded' }).catch(() => {});

  console.log('1) Log into Devpost in the first tab.');
  console.log('2) Log into YouTube Studio (the right Google account) in the second tab.');
  console.log('3) Come back to this terminal and press Enter. Do not close the browser first.');
  await new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question('Press Enter when both tabs are logged in... ', () => {
      rl.close();
      resolve();
    });
  });

  fs.mkdirSync(path.dirname(out), { recursive: true, mode: 0o700 });
  await context.storageState({ path: out });
  await browser.close().catch(() => {});
  try {
    fs.chmodSync(out, 0o600);
  } catch {
    // Best effort on filesystems without chmod.
  }
  const size = fs.statSync(out).size;
  console.log(`[save-session] Saved ${out} (${size} bytes)`);
  console.log('[save-session] Keep this file private. It works like a logged-in browser for both sites.');
  console.log('[save-session] On a cloud workspace, save the file contents as the STORAGE_STATE_JSON secret, or copy the file to .sessions/storage-state.json there.');
})().catch((err) => {
  console.error('[save-session] ' + (err && err.message ? err.message : err));
  process.exit(1);
});
