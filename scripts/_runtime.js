#!/usr/bin/env node
/**
 * scripts/_runtime.js
 * Shared runtime bootstrap for every hackathontools script.
 *
 * 1) PATH: adds ~/.local/bin when it exists, so user-installed `edge-tts`,
 *    `ffmpeg` and `ffprobe` are found without touching the shell profile.
 * 2) Linux containers without system libraries: when ~/.local/chrome-sysroot
 *    exists, adds its shared libraries, fontconfig file and fonts so Playwright
 *    Chromium can launch.
 * 3) Browser sessions: openSessionContext() reuses a logged-in session from
 *      - a Playwright storage-state JSON file (STORAGE_STATE env var, the
 *        STORAGE_STATE_JSON env var whose contents replace
 *        .sessions/storage-state.json, or an existing .sessions/storage-state.json), or
 *      - a persistent profile directory (.sessions/browser-profile, created by
 *        `npm run auth`).
 *    Visible browser when a display is available (or HEADLESS=false); headless
 *    on servers and containers (or HEADLESS=true).
 * 4) Browser fingerprint: headless Chromium sends a "HeadlessChrome" user agent
 *    and exposes navigator.webdriver. Some sites (YouTube Studio, Google
 *    sign-in) reject that with an unsupported-browser page, so every session
 *    context uses a regular desktop Chrome user agent with the installed
 *    Chromium version and hides navigator.webdriver.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SESSIONS_DIR = path.join(ROOT, '.sessions');
const SESSION_DIR = path.join(SESSIONS_DIR, 'browser-profile');

function applyRuntimeEnv() {
  const home = os.homedir();
  const localBin = path.join(home, '.local', 'bin');
  if (fs.existsSync(localBin)) {
    const parts = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
    if (!parts.includes(localBin)) {
      process.env.PATH = [localBin, ...parts].join(path.delimiter);
    }
  }

  if (process.platform === 'linux') {
    const sysroot = path.join(home, '.local', 'chrome-sysroot');
    if (fs.existsSync(sysroot)) {
      const libDirs = [
        'usr/lib/x86_64-linux-gnu',
        'lib/x86_64-linux-gnu',
        'usr/lib/x86_64-linux-gnu/pulseaudio'
      ]
        .map((dir) => path.join(sysroot, dir))
        .filter((dir) => fs.existsSync(dir));
      const current = (process.env.LD_LIBRARY_PATH || '').split(path.delimiter).filter(Boolean);
      process.env.LD_LIBRARY_PATH = [...libDirs.filter((d) => !current.includes(d)), ...current].join(path.delimiter);

      const fontsConf = path.join(home, '.local', 'etc', 'fonts', 'fonts.conf');
      if (!process.env.FONTCONFIG_FILE && fs.existsSync(fontsConf)) {
        process.env.FONTCONFIG_FILE = fontsConf;
      }
    }
  }
}

applyRuntimeEnv();

function hasDisplay() {
  // macOS and Windows always have a window server; Linux needs X11 or Wayland.
  if (process.platform !== 'linux') return true;
  return Boolean(process.env.DISPLAY || process.env.WAYLAND_DISPLAY);
}

// Interactive scripts (auth, upload, submit) prefer a visible window, but fall back to
// headless when no display exists so a provided storage-state session still works.
function preferHeaded() {
  if (process.env.HEADLESS === 'true') return false;
  if (process.env.HEADLESS === 'false') return true;
  return hasDisplay();
}

function writeSecretStorageState(secret) {
  let parsed;
  try {
    parsed = JSON.parse(secret);
  } catch {
    throw new Error('STORAGE_STATE_JSON is not valid JSON. Save the full contents of the storage-state.json file in the secret.');
  }
  if (!parsed || !Array.isArray(parsed.cookies) || parsed.cookies.length === 0) {
    throw new Error('STORAGE_STATE_JSON has no cookies. Log in again with npm run save-session and save the new storage-state.json contents in the secret.');
  }
  // The secret always wins over an older saved file, so a fresh login is used.
  const target = path.join(SESSIONS_DIR, 'storage-state.json');
  let existing = '';
  try {
    existing = fs.readFileSync(target, 'utf8');
  } catch {
    // No previous file.
  }
  if (existing !== secret) {
    fs.mkdirSync(SESSIONS_DIR, { recursive: true, mode: 0o700 });
    const tmp = target + '.tmp-' + process.pid;
    fs.writeFileSync(tmp, secret, { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmp, target);
  }
  try {
    fs.chmodSync(target, 0o600);
  } catch {
    // Best effort on filesystems without chmod.
  }
  return target;
}

function storageStatePath() {
  if (process.env.STORAGE_STATE) return path.resolve(ROOT, process.env.STORAGE_STATE);
  const secret = process.env.STORAGE_STATE_JSON;
  if (secret && secret.trim()) return writeSecretStorageState(secret);
  const fallback = path.join(SESSIONS_DIR, 'storage-state.json');
  return fs.existsSync(fallback) ? fallback : '';
}

function hasSession() {
  return fs.existsSync(SESSION_DIR) || Boolean(storageStatePath());
}

/**
 * Wait until a Cloudflare interstitial ("Just a moment...") clears.
 * Returns true when the page is usable, false when the challenge is still up.
 */
async function waitForCloudflare(page, timeoutMs = 45000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const title = await page.title().catch(() => '');
    const body = await page.locator('body').innerText({ timeout: 1500 }).catch(() => '');
    const challenged = /just a moment|attention required|checking your browser|verify you are human/i.test(`${title} ${body}`);
    if (!challenged) return true;
    await page.waitForTimeout(1500);
  }
  return false;
}

function launchChannel() {
  return process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {};
}

// Headless Chromium reports "HeadlessChrome" in its user agent, and some sites
// (YouTube Studio, Google sign-in) show an unsupported-browser page for it.
// Use a regular desktop Chrome user agent with the installed engine version.
function desktopUserAgent(version) {
  return `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version} Safari/537.36`;
}

const HIDE_WEBDRIVER = () => {
  Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
};

function launchOptions(headless) {
  return {
    headless,
    args: ['--disable-blink-features=AutomationControlled'],
    ...launchChannel()
  };
}

async function newGuardedContext(browser, options) {
  const context = await browser.newContext({
    userAgent: desktopUserAgent(browser.version()),
    ...options
  });
  await context.addInitScript(HIDE_WEBDRIVER);
  return context;
}

/**
 * Open a browser context for a script.
 * Returns { context, browser, close } so callers can keep using `context` as before.
 */
async function openSessionContext(chromium, { headless = true, viewport = { width: 1366, height: 900 } } = {}) {
  let statePath = '';
  try {
    statePath = storageStatePath();
  } catch (err) {
    // Invalid session secret: keep going with a fresh context so read-only work
    // (like the attendance scrape) still runs. Upload and submit check the
    // session first and stop with this message.
    console.warn('[runtime] ' + (err && err.message ? err.message : err));
  }
  if (statePath && fs.existsSync(statePath)) {
    const browser = await chromium.launch(launchOptions(headless));
    const context = await newGuardedContext(browser, { storageState: statePath, viewport });
    return {
      context,
      browser,
      close: async () => {
        await context.close().catch(() => {});
        await browser.close().catch(() => {});
      }
    };
  }

  if (fs.existsSync(SESSION_DIR)) {
    // A persistent profile has no Browser handle before launch, so it keeps the
    // browser's own user agent (normal Chrome UA when the window is visible).
    const context = await chromium.launchPersistentContext(SESSION_DIR, { viewport, ...launchOptions(headless) });
    await context.addInitScript(HIDE_WEBDRIVER);
    return {
      context,
      browser: context.browser(),
      close: async () => {
        await context.close().catch(() => {});
      }
    };
  }

  const browser = await chromium.launch(launchOptions(headless));
  const context = await newGuardedContext(browser, { viewport });
  return {
    context,
    browser,
    close: async () => {
      await context.close().catch(() => {});
      await browser.close().catch(() => {});
    }
  };
}

module.exports = {
  ROOT,
  SESSIONS_DIR,
  SESSION_DIR,
  applyRuntimeEnv,
  hasDisplay,
  preferHeaded,
  storageStatePath,
  hasSession,
  waitForCloudflare,
  openSessionContext
};
