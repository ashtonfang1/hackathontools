#!/usr/bin/env node
/**
 * scripts/generate-assets.js
 * Generates:
 *   1) 1200x800 (3:2 ratio, < 5MB) polished Devpost Thumbnail PNG from workspace/devlog.json
 *   2) Live app gallery screenshots from APP_URL if running
 */
require('dotenv').config();
require('./_runtime');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const WORKSPACE = path.resolve(__dirname, '..', 'workspace');
const MEDIA_DIR = path.join(WORKSPACE, 'media');
const DEVLOG_PATH = path.join(WORKSPACE, 'devlog.json');

(async () => {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  const devlog = JSON.parse(fs.readFileSync(DEVLOG_PATH, 'utf8'));
  const title = devlog.title || 'Hackathon Project';
  const tagline = devlog.tagline || 'Built end-to-end with AI & modern cloud infrastructure';
  const tags = (devlog.builtWith || []).slice(0, 6);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });

  const thumbHtml = `<!DOCTYPE html>
  <html><head><style>
    body {
      margin: 0; width: 1200px; height: 800px; display: flex; flex-direction: column;
      justify-content: center; padding: 84px; box-sizing: border-box;
      font-family: 'Manrope', 'Segoe UI', system-ui, sans-serif;
      background: radial-gradient(circle at 86% 12%, #fcf4e6 0%, #f5efe3 48%, #ece3d2 100%);
      color: #1e2a24;
    }
    .pill {
      display: inline-block; padding: 8px 18px; border-radius: 999px;
      background: #fbe8e0; border: 1px solid #e9b9a6;
      color: #a94126; font-size: 19px; font-weight: 800; letter-spacing: 0.12em;
      text-transform: uppercase; width: fit-content; margin-bottom: 24px;
    }
    h1 {
      font-family: Georgia, 'Times New Roman', serif; font-weight: 600;
      font-size: 132px; line-height: 1; margin: 0 0 22px; letter-spacing: -0.03em;
    }
    h1 span { color: #d1583a; }
    p {
      font-family: Georgia, 'Times New Roman', serif; font-style: italic;
      font-size: 35px; line-height: 1.3; color: #46524b; margin: 0 0 42px; max-width: 940px;
    }
    .tags { display: flex; gap: 12px; flex-wrap: wrap; }
    .tag {
      padding: 9px 18px; border-radius: 10px; background: #fffdf8;
      border: 1px solid #e3d8c4; color: #2a5f52; font-size: 20px; font-weight: 700;
    }
  </style></head><body>
    <div class="pill">ConstructEd 2026 · Live prototype</div>
    <h1>${title.replace(/</g, '&lt;')}<span>.</span></h1>
    <p>${tagline.replace(/</g, '&lt;')}</p>
    <div class="tags">${tags.map(t => `<span class="tag">${t.replace(/</g, '&lt;')}</span>`).join('')}</div>
  </body></html>`;

  await page.setContent(thumbHtml, { waitUntil: 'load' });
  const thumbPath = path.join(MEDIA_DIR, 'thumbnail.png');
  await page.screenshot({ path: thumbPath, type: 'png' });
  console.log('[assets] Saved 1200x800 (3:2) Devpost thumbnail:', thumbPath);

  const appUrl = process.env.APP_URL || devlog.demoUrl;
  if (appUrl && /^https?:\/\//.test(appUrl)) {
    try {
      await page.goto(appUrl, { waitUntil: 'networkidle', timeout: 15000 });
      await page.waitForTimeout(1000);
      const shot1 = path.join(MEDIA_DIR, 'gallery-1.png');
      await page.screenshot({ path: shot1, type: 'png' });
      console.log('[assets] Captured live app gallery screenshot:', shot1);
    } catch (err) {
      console.warn(`[assets] Could not capture live APP_URL (${appUrl}): ${err.message}`);
    }
  }

  await browser.close();
})();
