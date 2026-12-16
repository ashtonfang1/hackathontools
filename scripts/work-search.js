#!/usr/bin/env node
/**
 * scripts/work-search.js
 * Auto-search engine for the one-click Work flow.
 *
 * Searches open hackathons on Devpost's public API one page at a time,
 * normalizes the results, filters out hackathons you cannot use (not open,
 * in person only, invite only, or closing in under 24 hours), and ranks the
 * rest so the Work UI can pick the best one and run the attendance check.
 * One search, one project at a time.
 *
 * No dependencies. Node 18+ (global fetch).
 */
const fs = require('fs');
const path = require('path');

const API_BASE = 'https://devpost.com/api/hackathons';
const BROWSER_UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36';
const HOURS_PER_DAY = 24;
const MAX_RESULTS = 40;

function cleanText(value) {
  return String(value == null ? '' : value)
    .replace(/\s+/g, ' ')
    .trim();
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Turn Devpost's "time left" text into hours.
 * "7 days left" -> 168, "about 4 hours left" -> 4, "about 1 month left" -> 720,
 * "less than 1 hour left" -> 0.5, "Upcoming" -> null.
 * @param {string} text
 * @returns {{ hoursLeft: number|null, label: string }}
 */
function parseTimeLeft(text) {
  const label = cleanText(text) || 'Unknown';
  if (!label || /upcoming/i.test(label)) return { hoursLeft: null, label };
  const m = label.match(/(\d+(?:\.\d+)?)\s*(minute|hour|day|week|month)s?/i);
  if (!m) return { hoursLeft: null, label };
  const value = parseFloat(m[1]);
  const unit = m[2].toLowerCase();
  const unitHours = {
    minute: 1 / 60,
    hour: 1,
    day: HOURS_PER_DAY,
    week: 7 * HOURS_PER_DAY,
    month: 30 * HOURS_PER_DAY
  }[unit];
  if (!Number.isFinite(value) || !unitHours) return { hoursLeft: null, label };
  let hours = value * unitHours;
  if (/less than/i.test(label)) hours = hours * 0.5;
  return { hoursLeft: round2(hours), label };
}

/**
 * Pull the first dollar amount out of Devpost's HTML prize string.
 * "$<span data-currency-value>120,000</span>" -> 120000.
 * @param {string|number|null|undefined} html
 * @returns {number|null}
 */
function parsePrizeAmount(html) {
  if (typeof html === 'number' && Number.isFinite(html)) return html;
  if (typeof html !== 'string') return null;
  const text = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#36;|&#x24;/gi, '$')
    .replace(/&amp;/gi, '&')
    .replace(/&#44;/g, ',');
  const m = text.match(/\$\s*([\d,]+(?:\.\d+)?)/);
  if (!m) return null;
  const value = parseFloat(m[1].replace(/,/g, ''));
  return Number.isFinite(value) ? value : null;
}

function apiUrlForPage(page) {
  return `${API_BASE}?status%5B%5D=open&page=${page}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseJsonPayload(text, label) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new Error(`${label}: response was not valid JSON`);
  }
  if (!data || !Array.isArray(data.hackathons)) {
    throw new Error(`${label}: response has no hackathons list`);
  }
  return { hackathons: data.hackathons, meta: data.meta || {} };
}

/**
 * Fetch one page of open hackathons from Devpost. Retries the direct API,
 * then falls back to the r.jina.ai text reader when Devpost blocks us.
 * @param {number} page 1-based page number
 * @param {{ fetchImpl?: Function, retries?: number, timeoutMs?: number }} [options]
 * @returns {Promise<{ hackathons: object[], meta: object }>}
 */
async function fetchDevpostPage(page, options = {}) {
  const {
    fetchImpl = globalThis.fetch,
    retries = 2,
    timeoutMs = 15000
  } = options;
  const pageNum = Number(page);
  if (!Number.isInteger(pageNum) || pageNum < 1) {
    throw new Error(`Invalid Devpost page number: ${page}`);
  }
  if (typeof fetchImpl !== 'function') {
    throw new Error('No fetch implementation available');
  }
  const url = apiUrlForPage(pageNum);
  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchImpl(url, {
        headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(timeoutMs)
      });
      if (!res || !res.ok) {
        throw new Error(`HTTP ${res ? res.status : 'no response'}`);
      }
      const text = await res.text();
      return parseJsonPayload(text, `Devpost page ${pageNum}`);
    } catch (err) {
      lastError = err;
      if (attempt < retries) await sleep(250 * (attempt + 1));
    }
  }

  // Direct API failed. Try the text reader, which returns the same JSON inside
  // a "Markdown Content:" block.
  try {
    const jinaUrl = `https://r.jina.ai/${url}`;
    const res = await fetchImpl(jinaUrl, {
      headers: { 'User-Agent': 'hackathontools/1.0', Accept: 'text/plain' },
      signal: AbortSignal.timeout(Math.max(timeoutMs, 30000))
    });
    if (!res || !res.ok) {
      throw new Error(`text reader HTTP ${res ? res.status : 'no response'}`);
    }
    const raw = await res.text();
    const marker = 'Markdown Content:';
    const idx = raw.lastIndexOf(marker);
    const payload = (idx >= 0 ? raw.slice(idx + marker.length) : raw).trim();
    return parseJsonPayload(payload, `Devpost page ${pageNum} (text reader)`);
  } catch (err) {
    const direct = lastError ? lastError.message : 'unknown error';
    throw new Error(
      `Could not fetch Devpost open hackathons page ${pageNum}: ${direct}; fallback: ${err.message}`
    );
  }
}

/**
 * Normalize one raw Devpost API item into the shape the UI and ranker use.
 * @param {object} raw
 */
function normalizeHackathon(raw) {
  const r = raw || {};
  const location = cleanText(r.displayed_location && r.displayed_location.location);
  const icon = r.displayed_location && r.displayed_location.icon;
  const timeInfo = parseTimeLeft(r.time_left_to_submission);
  const themes = Array.isArray(r.themes)
    ? r.themes.map((t) => cleanText(t && typeof t === 'object' ? t.name : t)).filter(Boolean)
    : [];
  return {
    id: r.id != null ? r.id : cleanText(r.url) || cleanText(r.title),
    title: cleanText(r.title) || 'Untitled hackathon',
    url: cleanText(r.url),
    organization: cleanText(r.organization_name),
    location,
    isOnline: /online|virtual/i.test(location) || icon === 'globe',
    openState: cleanText(r.open_state).toLowerCase(),
    timeLeftRaw: timeInfo.label,
    hoursLeft: timeInfo.hoursLeft,
    deadlineLabel: cleanText(r.submission_period_dates),
    themes,
    prizeAmount: parsePrizeAmount(r.prize_amount),
    hasCashPrize: Boolean(r.prizes_counts && Number(r.prizes_counts.cash) > 0),
    registrations: Math.max(0, Number(r.registrations_count) || 0),
    featured: Boolean(r.featured),
    inviteOnly: Boolean(r.invite_only && r.invite_only !== 'false'),
    managedByBadge: Boolean(r.managed_by_devpost_badge)
  };
}

/**
 * Expand a keyword list (array or string) into unique lowercase search tokens.
 * Keeps each full phrase and also splits it into words of 2+ characters.
 */
function expandKeywords(keywords) {
  const raw = Array.isArray(keywords) ? keywords : keywords == null ? [] : [keywords];
  const tokens = [];
  const seen = new Set();
  const push = (value) => {
    const v = cleanText(value).toLowerCase();
    if (!v || seen.has(v)) return;
    seen.add(v);
    tokens.push(v);
  };
  for (const entry of raw) {
    if (entry == null) continue;
    const parts = String(entry).split(/[,;]+/);
    for (const part of parts) {
      const phrase = cleanText(part).toLowerCase();
      if (!phrase) continue;
      push(phrase);
      for (const word of phrase.split(/[^a-z0-9+#.]+/)) {
        if (word.length >= 2) push(word);
      }
    }
  }
  return tokens;
}

function normalizeKeywordList(keywords) {
  const raw = Array.isArray(keywords) ? keywords : keywords == null ? [] : [keywords];
  return raw.map((k) => cleanText(k)).filter(Boolean);
}

function keywordMatches(h, keywords) {
  const tokens = expandKeywords(keywords);
  if (tokens.length === 0) return { bonus: 0, matched: false, matchedKeywords: [] };
  const haystack = [h.title || '', h.organization || '', ...(Array.isArray(h.themes) ? h.themes : [])]
    .join(' ')
    .toLowerCase();
  const matchedKeywords = [];
  for (const token of tokens) {
    if (haystack.includes(token)) matchedKeywords.push(token);
  }
  const bonus = Math.min(20, matchedKeywords.length * 8);
  return { bonus, matched: matchedKeywords.length > 0, matchedKeywords };
}

/**
 * Deterministic usefulness score for one normalized hackathon.
 * @param {object} h
 * @param {{ keywords?: string[]|string, now?: number }} [options]
 * @returns {number}
 */
function scoreHackathon(h, options = {}) {
  const { keywords = [] } = options;
  const item = h || {};
  let score = 50;
  if (item.isOnline) score += 20;
  if (item.hasCashPrize) score += 12;
  if (item.prizeAmount) {
    score += Math.min(10, Math.log10(item.prizeAmount / 1000 + 1) * 5);
  }
  if (item.featured) score += 6;
  if (item.managedByBadge) score += 5;

  const hours = typeof item.hoursLeft === 'number' ? item.hoursLeft : null;
  if (hours != null) {
    if (hours >= 72) score += 15;
    else if (hours >= 48) score += 8;
    else if (hours >= 24) score += 2;
    if (hours <= 30 * 24) score += 4;
  }

  score += Math.max(0, 6 - Math.log10(Math.max(10, Number(item.registrations) || 0)) * 1.5);
  score += keywordMatches(item, keywords).bonus;
  return Math.round(score * 10) / 10;
}

function isEligible(h) {
  if (!h || h.openState !== 'open') return false;
  if (!h.isOnline) return false;
  if (h.inviteOnly) return false;
  if (typeof h.hoursLeft === 'number' && h.hoursLeft < 24) return false;
  return true;
}

/**
 * Filter, score, sort and rank hackathons. Returns copies with score/rank/reasons.
 * @param {object[]} items normalized hackathons
 * @param {{ keywords?: string[]|string, now?: number, limit?: number }} [options]
 */
function rankHackathons(items, options = {}) {
  const { keywords = [], limit = MAX_RESULTS } = options;
  const list = Array.isArray(items) ? items : [];
  const ranked = [];
  for (const h of list) {
    if (!isEligible(h)) continue;
    const kw = keywordMatches(h, keywords);
    const score = scoreHackathon(h, { keywords });
    const reasons = [];
    if (h.isOnline) reasons.push('Online');
    if (h.timeLeftRaw && h.timeLeftRaw !== 'Unknown') reasons.push(h.timeLeftRaw);
    if (h.hasCashPrize) reasons.push('Cash prize');
    if (h.featured) reasons.push('Featured');
    if (kw.matched) reasons.push('Keyword match');
    ranked.push({ ...h, score, rank: 0, reasons });
  }
  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const ah = typeof a.hoursLeft === 'number' ? a.hoursLeft : -1;
    const bh = typeof b.hoursLeft === 'number' ? b.hoursLeft : -1;
    if (bh !== ah) return bh - ah;
    const at = String(a.title || '').toLowerCase();
    const bt = String(b.title || '').toLowerCase();
    if (at < bt) return -1;
    if (at > bt) return 1;
    return 0;
  });
  const limited = ranked.slice(0, Math.max(0, Number(limit) || 0));
  limited.forEach((h, i) => {
    h.rank = i + 1;
  });
  return limited;
}

/** Keep the first item for each id. */
function dedupeById(items) {
  const list = Array.isArray(items) ? items : [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const id = item && item.id != null ? String(item.id) : null;
    if (id != null) {
      if (seen.has(id)) continue;
      seen.add(id);
    }
    out.push(item);
  }
  return out;
}

/**
 * Run the full search one page at a time: page 1 first (to learn the total),
 * then pages 2..N in order. A page that fails after retries is recorded and
 * skipped so the rest of the results still get ranked.
 *
 * @param {{
 *   keywords?: string[]|string,
 *   fetchImpl?: Function,
 *   onEvent?: (event: object) => void,
 *   maxPages?: number,
 *   retries?: number,
 *   now?: number
 * }} [options]
 */
async function runSearch(options = {}) {
  const {
    keywords = [],
    fetchImpl = globalThis.fetch,
    onEvent = () => {},
    maxPages = 10,
    retries = 2,
    now = Date.now()
  } = options;
  const keywordList = normalizeKeywordList(keywords);
  const emit = (event) => {
    try {
      onEvent(event);
    } catch {
      // A broken listener must never break the search.
    }
  };
  const t0 = Date.now();
  const startedAt = new Date(now).toISOString();

  // Page 1 tells us how many open hackathons exist. If it fails, the whole
  // search fails because there is nothing to rank.
  const first = await fetchDevpostPage(1, { fetchImpl, retries });
  const meta = first.meta || {};
  const perPage = Number(meta.per_page) > 0 ? Number(meta.per_page) : 9;
  const fallbackTotal = Array.isArray(first.hackathons) ? first.hackathons.length : 0;
  const totalCount = Number(meta.total_count) > 0 ? Number(meta.total_count) : fallbackTotal;
  const totalPages = Math.min(
    Math.max(1, Number(maxPages) || 10),
    Math.max(1, Math.ceil(totalCount / perPage))
  );
  emit({ type: 'search-start', totalPages, totalCount });

  // Single pass: fetch one page, merge it, then move to the next page.
  const rawItems = [];
  const errors = [];
  let pagesFetched = 0;
  for (let page = 1; page <= totalPages; page++) {
    let data;
    if (page === 1) {
      data = first;
    } else {
      try {
        data = await fetchDevpostPage(page, { fetchImpl, retries });
      } catch (err) {
        const message = err && err.message ? err.message : String(err);
        errors.push({ page, message });
        emit({ type: 'search-error', page, message });
        continue;
      }
    }
    const items = Array.isArray(data.hackathons) ? data.hackathons : [];
    pagesFetched += 1;
    for (const raw of items) rawItems.push(raw);
    emit({ type: 'search-page', page, found: items.length, pagesFetched, totalPages });
  }

  const normalized = rawItems.map((raw) => normalizeHackathon(raw));
  const deduped = dedupeById(normalized);
  const allEligible = rankHackathons(deduped, {
    keywords: keywordList,
    now,
    limit: 10000
  });
  const candidates = allEligible
    .slice(0, MAX_RESULTS)
    .map((h) => ({ ...h, rank: h.rank }));
  const best = candidates[0] || null;
  const finishedAt = new Date().toISOString();
  const result = {
    startedAt,
    finishedAt,
    durationMs: Date.now() - t0,
    keywords: keywordList,
    totalPages,
    pagesFetched,
    totalCount,
    totalFetched: deduped.length,
    eligibleCount: allEligible.length,
    candidates,
    best,
    errors
  };
  emit({
    type: 'search-done',
    totalFetched: result.totalFetched,
    eligible: result.eligibleCount,
    best: best ? { id: best.id, title: best.title, url: best.url } : null
  });
  return result;
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function truncate(text, max) {
  const s = String(text == null ? '' : text);
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

function pad(text, width) {
  const s = String(text == null ? '' : text);
  return s.length >= width ? s : s + ' '.repeat(width - s.length);
}

function padLeft(text, width) {
  const s = String(text == null ? '' : text);
  return s.length >= width ? s : ' '.repeat(width - s.length) + s;
}

function formatPrize(n) {
  if (!n) return '-';
  return '$' + Math.round(n).toLocaleString('en-US');
}

function printResults(result, top) {
  const rows = result.candidates.slice(0, top);
  console.log('');
  console.log(`Ranked hackathons (${result.eligibleCount} eligible of ${result.totalFetched} fetched)`);
  console.log(
    `${pad('#', 3)} ${pad('Score', 6)} ${pad('Time left', 19)} ${pad('Title', 44)} ${pad('Org', 18)} ${pad('Prize', 10)} URL`
  );
  for (const h of rows) {
    console.log(
      `${pad(h.rank, 3)} ${padLeft(h.score.toFixed(1), 6)} ${pad(truncate(h.timeLeftRaw, 19), 19)} ${pad(
        truncate(h.title, 44),
        44
      )} ${pad(truncate(h.organization || '-', 18), 18)} ${pad(formatPrize(h.prizeAmount), 10)} ${h.url}`
    );
  }
  console.log('');
  if (result.best) {
    console.log(`Best pick: ${result.best.title} - ${result.best.url}`);
  } else {
    console.log('No eligible open hackathons found.');
  }
}

async function main(argv) {
  let top = 10;
  let jsonOut = false;
  let save = true;
  const keywordParts = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') {
      jsonOut = true;
    } else if (arg === '--no-save') {
      save = false;
    } else if (arg === '--top') {
      top = Math.max(1, parseInt(argv[++i], 10) || 10);
    } else if (arg.startsWith('--top=')) {
      top = Math.max(1, parseInt(arg.slice(6), 10) || 10);
    } else if (arg === '--help' || arg === '-h') {
      console.log('Usage: node scripts/work-search.js [keywords...] [--top N] [--json] [--no-save]');
      return;
    } else if (!arg.startsWith('--')) {
      keywordParts.push(arg);
    }
  }
  const keywords = keywordParts.join(' ').split(/[,]+/).map((s) => s.trim()).filter(Boolean);

  const result = await runSearch({
    keywords,
    onEvent: (event) => {
      if (jsonOut) return;
      if (event.type === 'search-start') {
        console.log(
          `[work-search] Searching ${event.totalCount} open Devpost hackathons (${event.totalPages} pages)...`
        );
      } else if (event.type === 'search-page') {
        console.log(`[work-search] page ${event.page}/${event.totalPages} · found ${event.found}`);
      } else if (event.type === 'search-error') {
        console.log(`[work-search] page ${event.page} failed · ${event.message}`);
      } else if (event.type === 'search-done') {
        console.log(
          `[work-search] ${event.totalFetched} unique hackathons · ${event.eligible} eligible · finished in ${result.durationMs} ms`
        );
      }
    }
  });

  if (save) {
    const outPath = path.resolve(__dirname, '..', 'workspace', 'work', 'last-search.json');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(result, null, 2) + '\n', 'utf8');
    if (!jsonOut) console.log(`[work-search] Saved ${outPath}`);
  }

  if (jsonOut) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    printResults(result, top);
  }
}

if (require.main === module) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(`[work-search] ${err && err.message ? err.message : err}`);
    process.exit(1);
  });
}

module.exports = {
  parseTimeLeft,
  parsePrizeAmount,
  fetchDevpostPage,
  normalizeHackathon,
  scoreHackathon,
  rankHackathons,
  dedupeById,
  runSearch,
  main
};
