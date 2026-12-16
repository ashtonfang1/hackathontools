#!/usr/bin/env node
/**
 * scripts/work-server.js
 * One-click Work console for hackathontools.
 *
 *   Press Work -> searches open Devpost hackathons one page at a time
 *   (scripts/work-search.js) -> ranks candidates -> picks the best open one ->
 *   runs the scraper + Reward & Event Attendance check for that hackathon
 *   (scripts/1-scrape-devpost.js into workspace/work/scrapes/<runId>/<slug>/intel).
 *
 * Routes:
 *   GET  /                    Work UI
 *   GET  /healthz             { ok: true }
 *   GET  /api/work/state      current run state (also persisted to workspace/work/last-run.json)
 *   POST /api/work/run        { keywords? } start search + auto attendance gate
 *   POST /api/work/run-one    { url } run the attendance gate for a specific candidate
 */
require('dotenv').config();
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.WORK_PORT) || 3457;
const WORK_DIR = path.join(ROOT, 'workspace', 'work');
const STATE_PATH = path.join(WORK_DIR, 'last-run.json');
const SCRAPE_SCRIPT = path.join(__dirname, '1-scrape-devpost.js');
const SCRAPE_TIMEOUT_MS = 360000;
const MAX_EVENTS = 40;
const LOG_TAIL_MAX = 3500;

// ---------------------------------------------------------------------------
// State helpers
// ---------------------------------------------------------------------------

function freshState() {
  return {
    status: 'idle',
    runId: null,
    startedAt: null,
    finishedAt: null,
    keywords: [],
    search: null,
    picked: null,
    scrape: null,
    error: null,
    events: []
  };
}

let state = freshState();
let activeRun = false;
let persistTimer = null;

function persist() {
  try {
    fs.mkdirSync(WORK_DIR, { recursive: true });
    fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.error('[work] Could not save state:', err.message);
  }
}

function schedulePersist() {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    persist();
  }, 700);
}

function addEvent(text) {
  const clean = String(text === undefined || text === null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, 300);
  if (!clean) return;
  state.events.push({ t: new Date().toISOString(), text: clean });
  if (state.events.length > MAX_EVENTS) state.events = state.events.slice(-MAX_EVENTS);
  persist();
}

function isBusy() {
  return state.status === 'searching' || state.status === 'scraping';
}

function loadState() {
  try {
    if (!fs.existsSync(STATE_PATH)) return freshState();
    const saved = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return freshState();
    const merged = Object.assign(freshState(), saved);
    if (!Array.isArray(merged.events)) merged.events = [];
    merged.events = merged.events.slice(-MAX_EVENTS);
    if (!Array.isArray(merged.keywords)) merged.keywords = [];
    if (merged.search && typeof merged.search === 'object' && !Array.isArray(merged.search)) {
      const s = merged.search;
      if (!Array.isArray(s.errors)) s.errors = [];
      if (Array.isArray(s.sessions)) {
        // Old saved runs stored 3 parallel sessions; fold them into one summary.
        s.pagesFetched = s.sessions.reduce(
          (n, x) => n + (x && typeof x.pagesFetched === 'number' ? x.pagesFetched : 0),
          0
        );
        for (const x of s.sessions) {
          if (x && (x.status === 'error' || x.error)) s.errors.push({ page: null, message: x.error || 'search failed' });
        }
        delete s.sessions;
      }
      delete s.status;
      if (typeof s.pagesFetched !== 'number') s.pagesFetched = 0;
      if (typeof s.pagesTotal !== 'number') s.pagesTotal = s.pagesFetched;
      if (typeof s.totalCount !== 'number') s.totalCount = typeof s.totalFetched === 'number' ? s.totalFetched : 0;
    }
    if (merged.status === 'searching' || merged.status === 'scraping') {
      merged.status = 'idle';
      merged.error = null;
      if (merged.scrape && merged.scrape.status === 'running') {
        merged.scrape.status = 'error';
        merged.scrape.error = 'Previous check was interrupted.';
      }
      merged.events.push({ t: new Date().toISOString(), text: 'Previous run was interrupted.' });
      merged.events = merged.events.slice(-MAX_EVENTS);
    }
    return merged;
  } catch (err) {
    console.error('[work] Could not load saved state:', err.message);
    return freshState();
  }
}

// ---------------------------------------------------------------------------
// Small utilities
// ---------------------------------------------------------------------------

function newRunId() {
  return 'run-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
}

function parseKeywords(raw) {
  const source = Array.isArray(raw) ? raw.join(',') : (typeof raw === 'string' ? raw : '');
  const seen = new Set();
  const out = [];
  for (const part of source.split(/[,\s]+/)) {
    const k = part.trim().slice(0, 40);
    if (!k) continue;
    const key = k.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(k);
    if (out.length >= 8) break;
  }
  return out;
}

function slugify(value) {
  const s = String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return s || 'hackathon';
}

function readJsonSafe(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function getSearchModule() {
  // Loaded lazily so the UI still boots if the search module is rebuilt.
  // eslint-disable-next-line global-require
  return require('./work-search');
}

function initialSearchState() {
  return {
    pagesTotal: 0,
    pagesFetched: 0,
    totalCount: 0,
    candidates: [],
    best: null,
    totalFetched: 0,
    eligibleCount: 0,
    durationMs: 0,
    errors: []
  };
}

function handleSearchEvent(evt) {
  if (!evt || typeof evt !== 'object' || !state.search) return;
  const type = evt.type || '';
  if (type === 'search-start') {
    state.search.pagesTotal = Number(evt.totalPages) || 0;
    state.search.totalCount = Number(evt.totalCount) || 0;
    addEvent('Search started: ' + state.search.totalCount + ' open hackathons on ' + state.search.pagesTotal + ' pages.');
  } else if (type === 'search-page') {
    state.search.pagesFetched =
      typeof evt.pagesFetched === 'number' ? evt.pagesFetched : (state.search.pagesFetched || 0) + 1;
    const found = typeof evt.found === 'number' ? evt.found : 0;
    addEvent('Page ' + (evt.page !== undefined ? evt.page : '?') + ': ' + found + ' hackathons.');
  } else if (type === 'search-error') {
    const message = evt.message || 'search failed';
    state.search.errors.push({ page: evt.page, message });
    addEvent('Page ' + (evt.page !== undefined ? evt.page : '?') + ' failed: ' + message);
  }
  // 'search-done' is summarised by startRun.
}

// ---------------------------------------------------------------------------
// Attendance scrape (scripts/1-scrape-devpost.js)
// ---------------------------------------------------------------------------

function finishScrape(code) {
  const scrape = state.scrape;
  if (!scrape) return;
  const intelDir = path.join(scrape.dir, 'intel');
  const alert = readJsonSafe(path.join(intelDir, 'attendance-alert.json'));
  const hack = readJsonSafe(path.join(intelDir, 'hackathon.json'));
  if ((code === 0 || code === 2) && alert) {
    const req = alert.requirements || {};
    const pickReq = (r) => ({
      status: r && r.status ? String(r.status) : 'UNKNOWN',
      summary: r && r.summary ? String(r.summary) : ''
    });
    scrape.verdict = {
      emoji: alert.verdictEmoji || '',
      overallVerdict: alert.overallVerdict || 'UNKNOWN',
      headline: alert.verdictHeadline || 'Attendance check complete.',
      deadlineText: alert.deadlineText || '',
      locationBadge: alert.locationBadge || '',
      requirements: {
        inPersonAttendance: pickReq(req.inPersonAttendance),
        awardsCeremony: pickReq(req.awardsCeremony),
        liveJudgingOrPitch: pickReq(req.liveJudgingOrPitch),
        externalPortalsAndCheckins: pickReq(req.externalPortalsAndCheckins)
      }
    };
    scrape.intel = hack ? {
      title: hack.title || '',
      tagline: hack.tagline || '',
      locationText: hack.locationText || '',
      deadlineText: hack.deadlineText || '',
      maxVideoSeconds: typeof hack.maxVideoSeconds === 'number' ? hack.maxVideoSeconds : null,
      prizeCount: Array.isArray(hack.prizes) ? hack.prizes.length : 0,
      source: hack.source || ''
    } : null;
    scrape.status = 'done';
    scrape.error = null;
    addEvent('Attendance verdict: ' + (scrape.verdict.emoji ? scrape.verdict.emoji + ' ' : '') + scrape.verdict.overallVerdict + ' - ' + scrape.verdict.headline);
  } else {
    const lines = String(scrape.logTail || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const lastLine = lines[lines.length - 1] || 'No output from the scraper.';
    if (code === 0 && !alert) {
      scrape.error = 'Scraper finished but attendance-alert.json was not written. ' + lastLine;
    } else {
      scrape.error = 'Scraper exited with code ' + (code === null || code === undefined ? '?' : code) + '. ' + lastLine;
    }
    scrape.status = 'error';
    addEvent('Attendance check failed: ' + scrape.error);
  }
  state.status = 'done';
  state.finishedAt = new Date().toISOString();
  persist();
}

function failScrape(message) {
  if (!state.scrape) return;
  state.scrape.status = 'error';
  state.scrape.error = message;
  state.status = 'done';
  state.finishedAt = new Date().toISOString();
  addEvent('Attendance check failed: ' + message);
  persist();
}

function runScrape(candidate) {
  return new Promise((resolve) => {
    const url = candidate && candidate.url ? candidate.url : '';
    let host = 'hackathon';
    try {
      host = new URL(url).hostname || 'hackathon';
    } catch {
      host = 'hackathon';
    }
    const slug = slugify(host || candidate.id || 'hackathon');
    const runFolder = state.runId || newRunId();
    const dir = path.join(WORK_DIR, 'scrapes', runFolder, slug);
    const intelDir = path.join(dir, 'intel');

    state.status = 'scraping';
    state.picked = candidate;
    state.scrape = {
      url,
      status: 'running',
      logTail: '',
      dir,
      verdict: null,
      intel: null,
      error: null
    };
    addEvent('Attendance check started for ' + url);

    let child = null;
    let settled = false;
    let keyEvents = 0;
    let timer = null;

    const settle = (fn) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      timer = null;
      fn();
      resolve();
    };

    const onData = (chunk) => {
      if (!state.scrape) return;
      const text = chunk.toString('utf8');
      state.scrape.logTail = (state.scrape.logTail + text).slice(-LOG_TAIL_MAX);
      const newLines = text.split(/\r?\n/);
      for (const rawLine of newLines) {
        const line = rawLine.trim();
        if (!line) continue;
        if (keyEvents < 12 && /^\[scrape\]|verdict|attendance|deadline/i.test(line) && !/hackathon-intel\//i.test(line)) {
          keyEvents += 1;
          addEvent(line.slice(0, 220));
        }
      }
      schedulePersist();
    };

    try {
      fs.mkdirSync(intelDir, { recursive: true });
      child = spawn(process.execPath, [SCRAPE_SCRIPT, url], {
        cwd: ROOT,
        env: Object.assign({}, process.env, { SCRAPE_OUT_DIR: intelDir }),
        stdio: ['ignore', 'pipe', 'pipe']
      });
    } catch (err) {
      failScrape('Could not start the scraper: ' + (err.message || err));
      resolve();
      return;
    }

    timer = setTimeout(() => {
      try {
        child.kill('SIGKILL');
      } catch {
        // The child may already be gone.
      }
      settle(() => failScrape('Attendance check timed out after 6 minutes.'));
    }, SCRAPE_TIMEOUT_MS);

    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('error', (err) => {
      settle(() => failScrape('Scraper process error: ' + (err.message || err)));
    });
    child.on('close', (code) => {
      settle(() => finishScrape(code));
    });
  });
}

// ---------------------------------------------------------------------------
// Run orchestration
// ---------------------------------------------------------------------------

async function startRun(keywords) {
  try {
    let mod;
    try {
      mod = getSearchModule();
    } catch {
      throw new Error('Search module not found. scripts/work-search.js is missing or failed to load.');
    }
    if (!mod || typeof mod.runSearch !== 'function') {
      throw new Error('Search module does not export runSearch().');
    }

    state.search = initialSearchState();
    addEvent('Searching open Devpost hackathons...');

    const result = await mod.runSearch({ keywords, onEvent: handleSearchEvent });

    state.search = {
      pagesTotal: result && typeof result.totalPages === 'number' ? result.totalPages : 0,
      pagesFetched: result && typeof result.pagesFetched === 'number' ? result.pagesFetched : 0,
      totalCount: result && typeof result.totalCount === 'number' ? result.totalCount : 0,
      candidates: result && Array.isArray(result.candidates) ? result.candidates.slice(0, 25) : [],
      best: (result && result.best) || null,
      totalFetched: result && typeof result.totalFetched === 'number' ? result.totalFetched : 0,
      eligibleCount: result && typeof result.eligibleCount === 'number' ? result.eligibleCount : 0,
      durationMs: result && typeof result.durationMs === 'number' ? result.durationMs : 0,
      errors: result && Array.isArray(result.errors) ? result.errors.slice(0, 10) : []
    };

    addEvent('Search done: ' + state.search.totalFetched + ' open hackathons, ' + state.search.eligibleCount + ' eligible.');

    const best = state.search.best;
    if (!best || !best.url) {
      state.status = 'error';
      state.error = 'No eligible open hackathons found.';
      state.finishedAt = new Date().toISOString();
      addEvent('No eligible open hackathons found.');
      persist();
      return;
    }

    state.picked = best;
    addEvent('Best pick: ' + (best.title || best.url) + '. Starting attendance check...');
    persist();

    await runScrape(best);
  } catch (err) {
    state.status = 'error';
    state.error = err && err.message ? err.message : String(err);
    state.finishedAt = new Date().toISOString();
    addEvent('Error: ' + state.error);
    persist();
  }
}

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req, limit = 65536) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let done = false;
    const chunks = [];
    req.on('data', (chunk) => {
      if (done) return;
      size += chunk.length;
      if (size > limit) {
        done = true;
        const err = new Error('Request body is too large.');
        err.statusCode = 413;
        reject(err);
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (done) return;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        const parsed = JSON.parse(raw);
        resolve(parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {});
      } catch {
        const err = new Error('Invalid JSON body.');
        err.statusCode = 400;
        reject(err);
      }
    });
    req.on('error', (err) => {
      if (done) return;
      done = true;
      reject(err);
    });
  });
}

function findCandidate(url) {
  const search = state.search;
  if (search) {
    const list = Array.isArray(search.candidates) ? search.candidates : [];
    const hit = list.find((c) => c && c.url === url);
    if (hit) return hit;
    if (search.best && search.best.url === url) return search.best;
  }
  let hostname = url;
  try {
    hostname = new URL(url).hostname;
  } catch {
    // keep url
  }
  return {
    title: hostname,
    url,
    organization: '',
    location: 'Online',
    isOnline: true,
    themes: [],
    reasons: []
  };
}

async function handleRun(req, res) {
  if (activeRun || isBusy()) {
    return sendJson(res, 409, { error: 'A run is already in progress.' });
  }
  activeRun = true;
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    activeRun = false;
    return sendJson(res, err.statusCode || 400, { error: err.message || 'Invalid request body.' });
  }
  const keywords = parseKeywords(body.keywords);
  const runId = newRunId();
  state = {
    status: 'searching',
    runId,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    keywords,
    search: null,
    picked: null,
    scrape: null,
    error: null,
    events: []
  };
  addEvent('Work pressed. Searching open Devpost hackathons...');
  persist();
  sendJson(res, 202, { ok: true, runId });
  startRun(keywords)
    .catch((err) => {
      state.status = 'error';
      state.error = err && err.message ? err.message : String(err);
      state.finishedAt = new Date().toISOString();
      persist();
    })
    .finally(() => {
      activeRun = false;
    });
}

async function handleRunOne(req, res) {
  if (activeRun || isBusy()) {
    return sendJson(res, 409, { error: 'A run is already in progress.' });
  }
  activeRun = true;
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    activeRun = false;
    return sendJson(res, err.statusCode || 400, { error: err.message || 'Invalid request body.' });
  }
  const url = typeof body.url === 'string' ? body.url.trim() : '';
  let parsed = null;
  try {
    parsed = new URL(url);
  } catch {
    parsed = null;
  }
  const host = parsed ? parsed.hostname.toLowerCase() : '';
  const isDevpostHackathon =
    /^[a-z0-9][a-z0-9-]*\.devpost\.com$/.test(host) && host !== 'www.devpost.com' && host !== 'secure.devpost.com';
  if (!parsed || !/^https?:$/.test(parsed.protocol) || !isDevpostHackathon) {
    activeRun = false;
    return sendJson(res, 400, { error: 'A Devpost hackathon URL such as https://event.devpost.com is required.' });
  }
  const candidate = findCandidate(url);
  state.status = 'scraping';
  state.runId = state.runId || newRunId();
  state.startedAt = state.startedAt || new Date().toISOString();
  state.finishedAt = null;
  state.error = null;
  state.picked = candidate;
  persist();
  sendJson(res, 202, { ok: true });
  runScrape(candidate)
    .catch((err) => {
      state.status = 'done';
      if (state.scrape) {
        state.scrape.status = 'error';
        state.scrape.error = err && err.message ? err.message : String(err);
      }
      state.finishedAt = new Date().toISOString();
      addEvent('Attendance check failed: ' + (err && err.message ? err.message : err));
      persist();
    })
    .finally(() => {
      activeRun = false;
    });
}

// ---------------------------------------------------------------------------
// UI (served at GET /)
// ---------------------------------------------------------------------------

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>hackathontools :: Work</title>
<style>
  :root {
    --bg: #080c17; --card: #111a2e; --card-2: #0b1324; --line: #1f2a44;
    --text: #e5e7eb; --muted: #93a1b8; --purple: #8b5cf6; --cyan: #22d3ee;
    --green: #34d399; --amber: #fbbf24; --red: #f87171;
  }
  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; }
  body {
    margin: 0; min-height: 100vh; color: var(--text);
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    background:
      radial-gradient(circle at 12% -10%, rgba(139, 92, 246, 0.24), transparent 46%),
      radial-gradient(circle at 92% -4%, rgba(34, 211, 238, 0.14), transparent 42%),
      var(--bg);
  }
  a { color: #a5b4fc; text-decoration: none; }
  a:hover { text-decoration: underline; }
  .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
  .topbar {
    display: flex; align-items: center; justify-content: space-between; gap: 14px;
    max-width: 1180px; margin: 0 auto; padding: 18px 20px 8px;
  }
  .brand { display: flex; align-items: center; gap: 10px; font-size: 15px; font-weight: 700; letter-spacing: 0.01em; color: #cbd5e1; }
  .brand .logo-dot { width: 10px; height: 10px; border-radius: 50%; background: linear-gradient(135deg, var(--purple), var(--cyan)); box-shadow: 0 0 14px rgba(139, 92, 246, 0.9); }
  .brand b { color: #fff; letter-spacing: 0.1em; text-transform: uppercase; font-size: 12.5px; padding: 4px 9px; border-radius: 999px; background: rgba(139, 92, 246, 0.18); border: 1px solid rgba(139, 92, 246, 0.45); }
  .pill {
    display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: 999px;
    font-size: 12.5px; font-weight: 700; border: 1px solid var(--line); color: var(--muted);
    background: rgba(11, 19, 36, 0.75); white-space: nowrap;
  }
  .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: #64748b; }
  .pill.searching { color: #67e8f9; border-color: rgba(34, 211, 238, 0.4); background: rgba(34, 211, 238, 0.1); }
  .pill.searching::before { background: var(--cyan); animation: pulse 1s ease-in-out infinite; }
  .pill.scraping { color: #fcd34d; border-color: rgba(251, 191, 36, 0.4); background: rgba(251, 191, 36, 0.1); }
  .pill.scraping::before { background: var(--amber); animation: pulse 1s ease-in-out infinite; }
  .pill.done { color: #6ee7b7; border-color: rgba(52, 211, 153, 0.4); background: rgba(52, 211, 153, 0.1); }
  .pill.done::before { background: var(--green); }
  .pill.error { color: #fca5a5; border-color: rgba(248, 113, 113, 0.45); background: rgba(248, 113, 113, 0.1); }
  .pill.error::before { background: var(--red); }
  @keyframes pulse { 50% { opacity: 0.25; } }
  @keyframes spin { to { transform: rotate(360deg); } }
  .spinner {
    display: inline-block; width: 18px; height: 18px; border-radius: 50%;
    border: 3px solid rgba(255, 255, 255, 0.28); border-top-color: #fff; animation: spin 0.8s linear infinite; flex: none;
  }
  .wrap { max-width: 1180px; margin: 0 auto; padding: 10px 20px 40px; }
  .hero { padding: 26px 0 22px; }
  .hero h1 { margin: 0 0 12px; font-size: clamp(30px, 4.6vw, 52px); line-height: 1.05; letter-spacing: -0.025em; font-weight: 800; color: #f8fafc; }
  .grad { background: linear-gradient(90deg, #a78bfa, #22d3ee); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .hero .sub { margin: 0 0 22px; max-width: 760px; color: var(--muted); font-size: 15.5px; line-height: 1.6; }
  .controls { display: flex; align-items: stretch; gap: 12px; flex-wrap: wrap; }
  #focusInput {
    flex: 1 1 260px; min-width: 0; max-width: 460px; padding: 14px 16px; font-size: 15px; color: var(--text);
    background: rgba(11, 19, 36, 0.9); border: 1px solid var(--line); border-radius: 14px; outline: none;
  }
  #focusInput::placeholder { color: #64748b; }
  #focusInput:focus { border-color: rgba(139, 92, 246, 0.75); box-shadow: 0 0 0 4px rgba(139, 92, 246, 0.18); }
  #workBtn {
    display: inline-flex; align-items: center; justify-content: center; gap: 12px;
    padding: 18px 56px; font-size: 22px; font-weight: 800; letter-spacing: 0.01em; color: #fff;
    border: none; border-radius: 16px; cursor: pointer;
    background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 45%, #22d3ee 100%);
    box-shadow: 0 16px 38px -12px rgba(139, 92, 246, 0.8);
    transition: transform 0.12s ease, box-shadow 0.12s ease, filter 0.12s ease;
  }
  #workBtn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 22px 48px -12px rgba(34, 211, 238, 0.55); filter: brightness(1.06); }
  #workBtn:active:not(:disabled) { transform: translateY(0); }
  #workBtn:disabled { cursor: progress; filter: saturate(0.7) brightness(0.86); box-shadow: none; }
  #workBtn:focus-visible { outline: 3px solid rgba(34, 211, 238, 0.8); outline-offset: 3px; }
  #workBtn .spinner { width: 22px; height: 22px; border-width: 3px; }
  .err-banner {
    margin-top: 14px; padding: 11px 14px; border-radius: 12px; font-size: 13.5px; line-height: 1.45;
    background: rgba(248, 113, 113, 0.12); border: 1px solid rgba(248, 113, 113, 0.5); color: #fecaca;
  }
  .section-label { margin: 6px 0 10px; font-size: 11.5px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: var(--muted); }
  .search-progress { margin-bottom: 18px; }
  .search-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 6px; }
  .search-title { font-size: 14.5px; font-weight: 750; color: #f1f5f9; line-height: 1.35; }
  .search-meta { font-size: 13px; color: var(--muted); line-height: 1.45; }
  .search-err { margin-top: 6px; font-size: 12px; color: #fca5a5; word-break: break-word; }
  .progress-track { height: 6px; border-radius: 999px; background: var(--card-2); border: 1px solid var(--line); overflow: hidden; margin-top: 12px; }
  .progress-fill { height: 100%; width: 0; background: linear-gradient(90deg, var(--purple), var(--cyan)); transition: width 0.25s ease; }
  .progress-fill.done { background: var(--green); }
  .progress-fill.error { background: var(--red); }
  .badge {
    display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px; border-radius: 999px;
    font-size: 11px; font-weight: 800; letter-spacing: 0.02em; border: 1px solid var(--line); color: var(--muted); background: var(--card-2); white-space: nowrap;
  }
  .badge::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: #64748b; }
  .badge.searching { color: #67e8f9; border-color: rgba(34, 211, 238, 0.4); background: rgba(34, 211, 238, 0.1); }
  .badge.searching::before { background: var(--cyan); animation: pulse 0.9s ease-in-out infinite; }
  .badge.done { color: #6ee7b7; border-color: rgba(52, 211, 153, 0.4); background: rgba(52, 211, 153, 0.1); }
  .badge.done::before { background: var(--green); }
  .badge.error { color: #fca5a5; border-color: rgba(248, 113, 113, 0.45); background: rgba(248, 113, 113, 0.1); }
  .badge.error::before { background: var(--red); }
  .layout { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(280px, 1fr); gap: 18px; align-items: start; }
  .col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .card {
    background: linear-gradient(180deg, rgba(17, 26, 46, 0.96), rgba(13, 21, 38, 0.96));
    border: 1px solid var(--line); border-radius: 18px; padding: 20px; min-width: 0;
    box-shadow: 0 24px 60px -44px rgba(0, 0, 0, 0.9);
  }
  .eyebrow { font-size: 11px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: var(--muted); margin-bottom: 8px; }
  .muted { color: var(--muted); font-size: 13.5px; line-height: 1.55; margin: 6px 0 0; }
  .small { font-size: 12px; }
  .empty { margin: 4px 0; }
  .inline-status { display: flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 600; color: #e2e8f0; padding: 6px 0; }
  .inline-status .spinner { border-color: rgba(255, 255, 255, 0.18); border-top-color: var(--cyan); }
  .best-title { margin: 0 0 6px; font-size: clamp(20px, 2.4vw, 27px); line-height: 1.15; font-weight: 800; letter-spacing: -0.015em; color: #f8fafc; word-break: break-word; }
  .best-title a { color: #f8fafc; }
  .best-meta { margin: 0 0 10px; color: var(--muted); font-size: 13.5px; line-height: 1.45; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 0; }
  .chip {
    display: inline-flex; align-items: center; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600;
    color: #cbd5e1; background: var(--card-2); border: 1px solid var(--line); line-height: 1.35;
  }
  .chip.prize { color: #fde68a; border-color: rgba(251, 191, 36, 0.35); background: rgba(251, 191, 36, 0.08); }
  .chip.time { color: #a5f3fc; border-color: rgba(34, 211, 238, 0.3); background: rgba(34, 211, 238, 0.07); }
  .chip.score { color: #ddd6fe; border-color: rgba(139, 92, 246, 0.4); background: rgba(139, 92, 246, 0.12); }
  .chip.reason { color: #bbf7d0; border-color: rgba(52, 211, 153, 0.3); background: rgba(52, 211, 153, 0.07); }
  .best-actions { margin-top: 14px; display: flex; gap: 8px; flex-wrap: wrap; }
  .btn-small {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 7px 12px; border-radius: 9px;
    font: inherit; font-size: 12.5px; font-weight: 700; color: #e2e8f0; background: var(--card-2); border: 1px solid var(--line);
    cursor: pointer; text-decoration: none; white-space: nowrap;
  }
  .btn-small:hover { border-color: rgba(139, 92, 246, 0.6); text-decoration: none; }
  .btn-small.primary { background: linear-gradient(135deg, #8b5cf6, #6366f1); border-color: transparent; color: #fff; }
  .btn-small.primary:hover { filter: brightness(1.08); border-color: transparent; }
  .btn-small:disabled { opacity: 0.45; cursor: not-allowed; filter: none; }
  .verdict-banner { border-radius: 14px; padding: 14px 16px; border: 1px solid var(--line); margin-bottom: 12px; }
  .verdict-banner.green { background: rgba(16, 185, 129, 0.1); border-color: rgba(52, 211, 153, 0.45); }
  .verdict-banner.amber { background: rgba(245, 158, 11, 0.1); border-color: rgba(251, 191, 36, 0.45); }
  .verdict-banner.red { background: rgba(239, 68, 68, 0.1); border-color: rgba(248, 113, 113, 0.5); }
  .verdict-emoji { font-size: 12px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: #cbd5e1; margin-bottom: 4px; }
  .verdict-head { font-size: 16px; font-weight: 750; line-height: 1.4; color: #f8fafc; }
  .verdict-sub { margin: 8px 0 0; font-size: 12.5px; color: var(--muted); line-height: 1.45; word-break: break-word; }
  .req-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 4px; }
  .req { background: var(--card-2); border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; min-width: 0; }
  .req-label { font-size: 10.5px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); }
  .req-status { font-size: 12.5px; font-weight: 800; color: #a5f3fc; margin: 3px 0 2px; word-break: break-word; }
  .req-summary { font-size: 12px; color: #cbd5e1; line-height: 1.4; word-break: break-word; }
  .intel-line { margin: 12px 0 0; font-size: 13px; color: #e2e8f0; }
  .next-step { margin-top: 12px; padding: 10px 12px; border-radius: 12px; background: rgba(139, 92, 246, 0.08); border: 1px solid rgba(139, 92, 246, 0.3); }
  .path-line { margin: 6px 0 0; font-size: 11.5px; color: #64748b; word-break: break-all; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .log-tail {
    margin: 12px 0 0; padding: 10px 12px; border-radius: 10px; background: #060a14; border: 1px solid var(--line);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; color: #cbd5e1;
    white-space: pre-wrap; word-break: break-word; line-height: 1.5; max-height: 90px; overflow: hidden;
  }
  .card-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
  .card-head h2 { margin: 0; font-size: 15px; font-weight: 800; letter-spacing: 0.01em; color: #f1f5f9; }
  .card-head .muted { margin: 0; font-size: 12.5px; }
  .result-row { display: flex; align-items: center; gap: 12px; padding: 12px 6px; border-top: 1px solid var(--line); }
  .result-row:first-of-type { border-top: none; }
  .result-row.picked { background: rgba(139, 92, 246, 0.09); border-top-color: transparent; border-radius: 12px; box-shadow: inset 0 0 0 1px rgba(139, 92, 246, 0.35); padding-left: 10px; padding-right: 10px; margin: 2px 0; }
  .result-row.picked + .result-row { border-top-color: transparent; }
  .rank { flex: none; width: 36px; height: 36px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; font-size: 12.5px; font-weight: 800; color: #c4b5fd; background: var(--card-2); border: 1px solid var(--line); }
  .result-body { flex: 1 1 auto; min-width: 0; }
  .result-title { font-size: 14.5px; font-weight: 750; line-height: 1.35; word-break: break-word; }
  .result-title a { color: #f1f5f9; }
  .result-meta { font-size: 12px; color: var(--muted); margin-top: 2px; line-height: 1.4; word-break: break-word; }
  .result-body .chips { margin-top: 6px; }
  .result-reasons { margin-top: 5px; font-size: 11.5px; color: #86efac; line-height: 1.4; }
  .result-actions { flex: none; display: flex; gap: 6px; align-items: center; }
  .activity { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.55; max-height: 520px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; }
  .activity-line { display: grid; grid-template-columns: 74px minmax(0, 1fr); gap: 8px; }
  .activity-time { color: #64748b; white-space: nowrap; }
  .activity-text { color: #cbd5e1; word-break: break-word; }
  .activity .empty { font-family: system-ui, sans-serif; color: var(--muted); font-size: 13px; }
  .foot { margin-top: 22px; color: #64748b; font-size: 12px; line-height: 1.5; }
  @media (max-width: 920px) {
    .layout { grid-template-columns: 1fr; }
  }
  @media (max-width: 760px) {
    .req-grid { grid-template-columns: 1fr; }
    .controls { flex-direction: column; align-items: stretch; }
    #focusInput { flex: 0 0 auto; max-width: none; width: 100%; }
    #workBtn { width: 100%; }
    .result-row { flex-wrap: wrap; align-items: flex-start; }
    .result-actions { width: 100%; padding-left: 48px; }
    .topbar { padding: 14px 16px 6px; }
    .wrap { padding: 8px 16px 32px; }
  }
</style>
</head>
<body>
<header class="topbar">
  <div class="brand"><span class="logo-dot"></span>hackathontools <b>Work</b></div>
  <div id="statusPill" class="pill idle" aria-live="polite">Idle</div>
</header>
<main class="wrap">
  <section class="hero">
    <h1>Press <span class="grad">Work</span>. It finds the hackathon.</h1>
    <p class="sub">Searches open Devpost hackathons one page at a time. Ranks them by online format, time left, prizes and your focus keywords. Picks the best one and checks the attendance rules automatically. One project at a time.</p>
    <div class="controls">
      <label class="sr-only" for="focusInput">Optional focus keywords</label>
      <input id="focusInput" type="text" placeholder="Optional focus: education, AI, climate..." maxlength="120" autocomplete="off" />
      <button id="workBtn" type="button"><span class="btn-label">Work</span></button>
    </div>
    <div id="errorBanner" class="err-banner" role="alert" hidden></div>
  </section>

  <div class="section-label">Search</div>
  <section id="searchProgress" class="card search-progress" aria-label="Search progress"></section>

  <div class="layout">
    <div class="col">
      <section id="bestPick" class="card best-card" aria-label="Best pick">
        <div class="eyebrow">Best pick</div>
        <h2 class="best-title">Press Work to start.</h2>
      </section>
      <section id="verdict" aria-label="Attendance gate" aria-live="polite"></section>
      <section class="card results-card" aria-label="Candidates">
        <div class="card-head">
          <h2>All candidates</h2>
          <span id="resultsCount" class="muted"></span>
        </div>
        <div id="results"></div>
      </section>
    </div>
    <aside class="col">
      <section class="card activity-card" aria-label="Activity">
        <div class="card-head"><h2>Activity</h2></div>
        <div id="activity" class="activity" aria-live="polite"></div>
      </section>
    </aside>
  </div>

  <footer class="foot">hackathontools Work: Devpost search, then the attendance gate. One project at a time. Runs are saved under workspace/work/.</footer>
</main>
<script>
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var workBtn = $('workBtn');
  var focusInput = $('focusInput');
  var statusPill = $('statusPill');
  var searchProgressEl = $('searchProgress');
  var bestEl = $('bestPick');
  var verdictEl = $('verdict');
  var resultsEl = $('results');
  var resultsCountEl = $('resultsCount');
  var activityEl = $('activity');
  var errorBanner = $('errorBanner');
  var current = null;
  var polling = false;
  var flashError = '';
  var flashTimer = null;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function isBusy(s) { return !!s && (s.status === 'searching' || s.status === 'scraping'); }
  function fmtMs(ms) {
    if (typeof ms !== 'number' || !isFinite(ms)) return '';
    if (ms < 1000) return Math.round(ms) + ' ms';
    return (ms / 1000).toFixed(1) + 's';
  }
  function fmtTime(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    } catch (e) { return ''; }
  }
  function fmtScore(score) {
    if (typeof score !== 'number' || !isFinite(score)) return '';
    return String(Math.round(score * 10) / 10);
  }
  function safeUrl(url) {
    if (typeof url !== 'string') return '#';
    return (url.indexOf('https://') === 0 || url.indexOf('http://') === 0) ? url : '#';
  }
  function prizeText(cand) {
    if (!cand) return '';
    if (typeof cand.prizeAmount === 'number' && cand.prizeAmount > 0) {
      return 'Cash prize $' + cand.prizeAmount.toLocaleString();
    }
    if (typeof cand.prizeAmount === 'string' && cand.prizeAmount.trim()) {
      return 'Prize ' + cand.prizeAmount.trim();
    }
    if (cand.hasCashPrize) return 'Cash prize';
    return '';
  }
  function lastNonEmptyLine(text) {
    if (!text) return '';
    var lines = String(text).split('\\n');
    for (var i = lines.length - 1; i >= 0; i--) {
      var l = lines[i].trim();
      if (l) return l;
    }
    return '';
  }
  function setFlashError(message) {
    flashError = message || '';
    if (flashTimer) clearTimeout(flashTimer);
    if (flashError) {
      flashTimer = setTimeout(function () { flashError = ''; if (current) render(current); }, 7000);
    }
    if (current) render(current);
  }

  function renderSearchProgress(s) {
    clear(searchProgressEl);
    var search = (s.search && typeof s.search === 'object') ? s.search : null;
    var status = s.status || 'idle';
    var stateName = 'idle';
    if (status === 'searching') stateName = 'searching';
    else if (status === 'error') stateName = 'error';
    else if (status === 'done' && search) stateName = 'done';
    var head = el('div', 'search-head');
    head.appendChild(el('div', 'search-title', 'Open Devpost hackathons'));
    var badgeText = stateName === 'searching' ? 'Searching…' : stateName === 'done' ? 'Done' : stateName === 'error' ? 'Error' : 'Idle';
    head.appendChild(el('span', 'badge ' + stateName, badgeText));
    searchProgressEl.appendChild(head);
    var metaText = '';
    var pct = 0;
    if (!search) {
      metaText = stateName === 'searching' ? 'Starting search...' : 'Press Work to search open hackathons on Devpost.';
    } else {
      var pagesFetched = typeof search.pagesFetched === 'number' ? search.pagesFetched : 0;
      var pagesTotal = typeof search.pagesTotal === 'number' ? search.pagesTotal : pagesFetched;
      pct = pagesTotal > 0 ? Math.max(0, Math.min(100, Math.round((pagesFetched / pagesTotal) * 100))) : 0;
      if (stateName === 'searching') {
        metaText = 'Checking page ' + Math.min(pagesFetched + 1, pagesTotal || pagesFetched + 1) + (pagesTotal ? ' of ' + pagesTotal : '') + '...';
        if (search.totalCount) metaText += ' ' + search.totalCount + ' open hackathons to read.';
      } else if (stateName === 'done') {
        metaText = 'Checked ' + pagesFetched + (pagesTotal ? ' of ' + pagesTotal : '') + ' page' + (pagesTotal === 1 ? '' : 's') + ' · ' + (typeof search.totalFetched === 'number' ? search.totalFetched : 0) + ' open hackathons · ' + (typeof search.eligibleCount === 'number' ? search.eligibleCount : 0) + ' eligible';
        if (search.durationMs) metaText += ' · ' + fmtMs(search.durationMs);
        pct = pagesTotal > 0 ? 100 : 0;
      } else if (stateName === 'error') {
        metaText = pagesFetched > 0
          ? 'Stopped after ' + pagesFetched + (pagesTotal ? ' of ' + pagesTotal : '') + ' pages. Press Work to try again.'
          : 'Search did not finish. Press Work to try again.';
      } else {
        metaText = 'The last search stopped early. Press Work to run it again.';
      }
    }
    searchProgressEl.appendChild(el('div', 'search-meta', metaText));
    var errs = (search && Array.isArray(search.errors)) ? search.errors : [];
    if (errs.length && stateName !== 'error') {
      var errText = errs.map(function (e) { return e && e.page ? 'page ' + e.page : 'one page'; }).join(', ');
      searchProgressEl.appendChild(el('div', 'search-err', 'Skipped ' + errText + ' after a fetch error. The other pages were still checked.'));
    }
    var track = el('div', 'progress-track');
    var fill = el('div', 'progress-fill' + (stateName === 'done' ? ' done' : stateName === 'error' ? ' error' : ''));
    fill.style.width = pct + '%';
    track.appendChild(fill);
    searchProgressEl.appendChild(track);
  }

  function renderBest(s) {
    clear(bestEl);
    bestEl.appendChild(el('div', 'eyebrow', 'Best pick'));
    var search = s.search;
    var cand = s.picked || (search && search.best) || null;
    if (!cand) {
      if (s.status === 'searching') {
        var row = el('div', 'inline-status');
        row.appendChild(el('span', 'spinner'));
        var hasResults = !!(search && ((Array.isArray(search.candidates) && search.candidates.length) || search.totalFetched > 0 || search.best));
        row.appendChild(el('span', null, hasResults ? 'Ranking candidates and picking the best one...' : 'Searching for the best open hackathon...'));
        bestEl.appendChild(row);
      } else {
        bestEl.appendChild(el('h2', 'best-title', 'Press Work to start.'));
        bestEl.appendChild(el('p', 'muted', 'The best open hackathon will appear here with its attendance verdict.'));
      }
      return;
    }
    var title = el('h2', 'best-title');
    var link = el('a', null, cand.title || 'Hackathon');
    link.href = safeUrl(cand.url);
    link.target = '_blank';
    link.rel = 'noreferrer';
    title.appendChild(link);
    bestEl.appendChild(title);
    var metaBits = [];
    if (cand.organization) metaBits.push(cand.organization);
    if (cand.location) metaBits.push(cand.location);
    if (cand.deadlineLabel) metaBits.push(cand.deadlineLabel);
    if (metaBits.length) bestEl.appendChild(el('p', 'best-meta', metaBits.join(' · ')));
    var chips = el('div', 'chips');
    if (cand.timeLeftRaw) chips.appendChild(el('span', 'chip time', cand.timeLeftRaw));
    var pz = prizeText(cand);
    if (pz) chips.appendChild(el('span', 'chip prize', pz));
    if (Array.isArray(cand.themes)) {
      for (var t = 0; t < Math.min(cand.themes.length, 4); t++) {
        if (cand.themes[t]) chips.appendChild(el('span', 'chip theme', String(cand.themes[t])));
      }
    }
    var sc = fmtScore(cand.score);
    if (sc) chips.appendChild(el('span', 'chip score', 'Score ' + sc));
    if (chips.childNodes.length) bestEl.appendChild(chips);
    if (Array.isArray(cand.reasons) && cand.reasons.length) {
      var reasons = el('div', 'chips reasons');
      for (var r = 0; r < cand.reasons.length; r++) reasons.appendChild(el('span', 'chip reason', String(cand.reasons[r])));
      bestEl.appendChild(reasons);
    }
    var actions = el('div', 'best-actions');
    var open = el('a', 'btn-small', 'Open on Devpost');
    open.href = safeUrl(cand.url);
    open.target = '_blank';
    open.rel = 'noreferrer';
    actions.appendChild(open);
    bestEl.appendChild(actions);
  }

  function renderVerdict(s) {
    clear(verdictEl);
    var scrape = s.scrape;
    var card = el('div', 'card verdict-card');
    card.appendChild(el('div', 'eyebrow', 'Attendance gate'));
    if (!scrape) {
      var waiting = s.status === 'searching'
        ? 'Waiting for the best pick. The attendance rules are checked automatically right after.'
        : 'After the pick, hackathontools scrapes the hackathon and checks whether a live ceremony, pitch or in-person check-in is required.';
      card.appendChild(el('p', 'muted', waiting));
      verdictEl.appendChild(card);
      return;
    }
    if (scrape.status === 'running') {
      var row = el('div', 'inline-status');
      row.appendChild(el('span', 'spinner'));
      row.appendChild(el('span', null, 'Checking attendance rules and scraping intel...'));
      card.appendChild(row);
      if (scrape.url) card.appendChild(el('p', 'muted small', 'Source: ' + scrape.url));
      card.appendChild(el('pre', 'log-tail', lastNonEmptyLine(scrape.logTail) || 'Starting scraper...'));
      verdictEl.appendChild(card);
      return;
    }
    if (scrape.status === 'error') {
      var box = el('div', 'verdict-banner red');
      box.appendChild(el('div', 'verdict-head', 'Attendance check did not finish'));
      box.appendChild(el('p', 'verdict-sub', scrape.error || 'Unknown error.'));
      card.appendChild(box);
      var retry = el('button', 'btn-small primary', 'Retry check');
      retry.type = 'button';
      retry.id = 'retryBtn';
      var targetUrl = (s.picked && s.picked.url) ? s.picked.url : (scrape.url || '');
      (function (u) { retry.addEventListener('click', function () { runOne(u); }); })(targetUrl);
      card.appendChild(retry);
      var tail = lastNonEmptyLine(scrape.logTail);
      if (tail) card.appendChild(el('pre', 'log-tail', tail));
      verdictEl.appendChild(card);
      return;
    }
    var v = scrape.verdict;
    if (!v) {
      card.appendChild(el('p', 'muted', 'No verdict was saved.'));
      verdictEl.appendChild(card);
      return;
    }
    var tone = v.overallVerdict === 'ACTION_REQUIRED_LIVE' ? 'red' : (v.overallVerdict === 'CONDITIONAL_CHECKPOINTS' ? 'amber' : 'green');
    var banner = el('div', 'verdict-banner ' + tone);
    banner.appendChild(el('div', 'verdict-emoji', ((v.emoji ? v.emoji + ' ' : '') + (v.overallVerdict || 'VERDICT'))));
    banner.appendChild(el('div', 'verdict-head', v.headline || 'Attendance check complete.'));
    var subBits = [];
    if (v.locationBadge) subBits.push(v.locationBadge);
    if (v.deadlineText) subBits.push(v.deadlineText);
    if (subBits.length) banner.appendChild(el('p', 'verdict-sub', subBits.join(' · ')));
    card.appendChild(banner);
    var req = v.requirements || {};
    var defs = [
      ['In-person attendance', req.inPersonAttendance],
      ['Awards ceremony', req.awardsCeremony],
      ['Live judging or pitch', req.liveJudgingOrPitch],
      ['External check-ins', req.externalPortalsAndCheckins]
    ];
    var grid = el('div', 'req-grid');
    for (var i = 0; i < defs.length; i++) {
      var item = defs[i][1] || { status: 'UNKNOWN', summary: '' };
      var cell = el('div', 'req');
      cell.appendChild(el('div', 'req-label', defs[i][0]));
      cell.appendChild(el('div', 'req-status', String(item.status || 'UNKNOWN')));
      if (item.summary) cell.appendChild(el('div', 'req-summary', String(item.summary)));
      grid.appendChild(cell);
    }
    card.appendChild(grid);
    var intel = scrape.intel;
    if (intel) {
      var bits = [];
      if (intel.title) bits.push(String(intel.title));
      if (typeof intel.prizeCount === 'number') bits.push(intel.prizeCount + ' prize' + (intel.prizeCount === 1 ? '' : 's'));
      if (intel.maxVideoSeconds) bits.push('video up to ' + intel.maxVideoSeconds + 's');
      if (bits.length) card.appendChild(el('p', 'intel-line', bits.join(' · ')));
    }
    if (scrape.dir) card.appendChild(el('p', 'path-line', 'Intel saved to ' + scrape.dir));
    var nextStep = el('div', 'next-step');
    nextStep.appendChild(el('div', 'req-label', 'Next step'));
    nextStep.appendChild(el('div', 'req-summary', 'Read the intel files, build the project, run two broad "Make everything better." passes, then run: npm run assets, npm run video, npm run upload-video, npm run submit -- --auto-submit.'));
    card.appendChild(nextStep);
    verdictEl.appendChild(card);
  }

  function renderResults(s) {
    clear(resultsEl);
    var search = s.search;
    if (!search) {
      resultsCountEl.textContent = '';
      resultsEl.appendChild(el('p', 'muted empty', 'No search yet. Press Work to look for hackathons.'));
      return;
    }
    var total = typeof search.totalFetched === 'number' ? search.totalFetched : 0;
    var eligible = typeof search.eligibleCount === 'number' ? search.eligibleCount : 0;
    var countText = eligible + ' eligible of ' + total + ' open';
    if (Array.isArray(s.keywords) && s.keywords.length) countText += ' · focus: ' + s.keywords.join(', ');
    resultsCountEl.textContent = countText;
    var list = Array.isArray(search.candidates) ? search.candidates.slice(0, 15) : [];
    if (!list.length) {
      resultsEl.appendChild(el('p', 'muted empty', s.status === 'searching' ? 'Searching...' : 'No candidates to show.'));
      return;
    }
    var busy = isBusy(s);
    var pickedUrl = (s.picked && s.picked.url) ? s.picked.url : ((search.best && search.best.url) ? search.best.url : '');
    for (var i = 0; i < list.length; i++) {
      var c = list[i] || {};
      var isPicked = !!(c.url && c.url === pickedUrl);
      var row = el('div', 'result-row' + (isPicked ? ' picked' : ''));
      row.appendChild(el('div', 'rank', '#' + (c.rank || (i + 1))));
      var body = el('div', 'result-body');
      var titleLine = el('div', 'result-title');
      var a = el('a', null, c.title || 'Hackathon');
      a.href = safeUrl(c.url);
      a.target = '_blank';
      a.rel = 'noreferrer';
      titleLine.appendChild(a);
      body.appendChild(titleLine);
      var metaBits = [];
      if (c.organization) metaBits.push(c.organization);
      if (c.location) metaBits.push(c.location);
      if (c.timeLeftRaw) metaBits.push(c.timeLeftRaw);
      if (c.deadlineLabel) metaBits.push(c.deadlineLabel);
      if (metaBits.length) body.appendChild(el('div', 'result-meta', metaBits.join(' · ')));
      var chips = el('div', 'chips');
      var pz = prizeText(c);
      if (pz) chips.appendChild(el('span', 'chip prize', pz));
      if (Array.isArray(c.themes)) {
        for (var t = 0; t < Math.min(c.themes.length, 3); t++) {
          if (c.themes[t]) chips.appendChild(el('span', 'chip theme', String(c.themes[t])));
        }
      }
      var sc = fmtScore(c.score);
      if (sc) chips.appendChild(el('span', 'chip score', 'Score ' + sc));
      if (chips.childNodes.length) body.appendChild(chips);
      if (Array.isArray(c.reasons) && c.reasons.length) {
        body.appendChild(el('div', 'result-reasons', c.reasons.slice(0, 4).join(' · ')));
      }
      row.appendChild(body);
      var actions = el('div', 'result-actions');
      var open = el('a', 'btn-small', 'Open');
      open.href = safeUrl(c.url);
      open.target = '_blank';
      open.rel = 'noreferrer';
      actions.appendChild(open);
      var runBtn = el('button', 'btn-small primary run-one-btn', 'Run this one');
      runBtn.type = 'button';
      runBtn.setAttribute('data-url', c.url || '');
      runBtn.disabled = busy || !c.url;
      actions.appendChild(runBtn);
      row.appendChild(actions);
      resultsEl.appendChild(row);
    }
    var btns = resultsEl.querySelectorAll('.run-one-btn');
    for (var b = 0; b < btns.length; b++) {
      (function (btn) {
        btn.addEventListener('click', function () { runOne(btn.getAttribute('data-url')); });
      })(btns[b]);
    }
  }

  function renderActivity(s) {
    clear(activityEl);
    var events = Array.isArray(s.events) ? s.events.slice(-16) : [];
    if (!events.length) {
      activityEl.appendChild(el('div', 'empty', 'No activity yet.'));
      return;
    }
    for (var i = 0; i < events.length; i++) {
      var ev = events[i] || {};
      var line = el('div', 'activity-line');
      line.appendChild(el('span', 'activity-time', fmtTime(ev.t)));
      line.appendChild(el('span', 'activity-text', ev.text || ''));
      activityEl.appendChild(line);
    }
    activityEl.scrollTop = activityEl.scrollHeight;
  }

  function render(state) {
    current = state || {};
    var s = current;
    var st = s.status || 'idle';
    var labels = { idle: 'Idle', searching: 'Searching…', scraping: 'Checking attendance rules…', done: 'Done', error: 'Error' };
    statusPill.textContent = labels[st] || st;
    statusPill.className = 'pill ' + st;
    var busy = isBusy(s);
    workBtn.disabled = busy;
    clear(workBtn);
    if (busy) {
      workBtn.appendChild(el('span', 'spinner'));
      workBtn.appendChild(el('span', 'btn-label', 'Working...'));
    } else {
      workBtn.appendChild(el('span', 'btn-label', 'Work'));
    }
    workBtn.setAttribute('aria-busy', busy ? 'true' : 'false');
    var errMsg = (st === 'error' && s.error) ? s.error : flashError;
    if (errMsg) {
      errorBanner.textContent = errMsg;
      errorBanner.hidden = false;
    } else {
      errorBanner.textContent = '';
      errorBanner.hidden = true;
    }
    renderSearchProgress(s);
    renderBest(s);
    renderVerdict(s);
    renderResults(s);
    renderActivity(s);
  }

  function pull() {
    if (polling) return;
    polling = true;
    fetch('/api/work/state', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (data) { if (data && typeof data === 'object') render(data); })
      .catch(function () { /* keep the last rendered state */ })
      .then(function () { polling = false; });
  }

  function startWork() {
    if (workBtn.disabled) return;
    workBtn.disabled = true;
    flashError = '';
    fetch('/api/work/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keywords: focusInput.value || '' })
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        if (!res.ok) setFlashError((res.data && res.data.error) || 'Could not start the run.');
        pull();
      })
      .catch(function () { setFlashError('Network error while starting the run.'); pull(); });
  }

  function runOne(url) {
    if (!url) return;
    flashError = '';
    fetch('/api/work/run-one', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: url })
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        if (!res.ok) setFlashError((res.data && res.data.error) || 'Could not start the attendance check.');
        pull();
      })
      .catch(function () { setFlashError('Network error while starting the attendance check.'); pull(); });
  }

  workBtn.addEventListener('click', startWork);
  focusInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      startWork();
    }
  });
  pull();
  setInterval(pull, 800);
})();
</script>
</body>
</html>`;

// ---------------------------------------------------------------------------
// Server
// ---------------------------------------------------------------------------

function createServer() {
  return http.createServer(async (req, res) => {
    try {
      const parsed = new URL(req.url || '/', 'http://localhost');
      const pathname = parsed.pathname;
      if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store'
        });
        return res.end(HTML);
      }
      if (req.method === 'GET' && pathname === '/healthz') {
        return sendJson(res, 200, { ok: true });
      }
      if (req.method === 'GET' && pathname === '/api/work/state') {
        return sendJson(res, 200, state);
      }
      if (req.method === 'POST' && pathname === '/api/work/run') {
        return await handleRun(req, res);
      }
      if (req.method === 'POST' && pathname === '/api/work/run-one') {
        return await handleRunOne(req, res);
      }
      return sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      if (!res.headersSent) {
        return sendJson(res, err && err.statusCode ? err.statusCode : 500, { error: (err && err.message) || 'Server error' });
      }
      try { res.end(); } catch { /* ignore */ }
    }
  });
}

function startServer() {
  state = loadState();
  persist();
  const server = createServer();
  server.listen(PORT, '0.0.0.0', () => {
    console.log('[work] Work UI running at http://localhost:' + PORT);
    console.log('[work] Open http://localhost:' + PORT + ' and press Work.');
  });
  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = {
  createServer,
  startServer,
  parseKeywords,
  slugify,
  getState: () => state
};
