#!/usr/bin/env node
/**
 * scripts/1-scrape-devpost.js
 * Crawls a Devpost hackathon website end-to-end:
 *   - Overview (/, location mode, prizes, tracks, judging criteria, schedule, requirements)
 *   - Rules (/rules, eligibility, attendance/ceremony rules, max video length)
 *   - Schedule (/details/dates, exact judging and winners dates)
 *   - Resources (/resources, sponsor SDKs, API docs, starter kits, credits)
 *   - Updates (/updates, organizer announcements)
 *   - Gallery (/project-gallery, sample of past submissions)
 * Then runs scripts/check-attendance.js and writes the Reward & Attendance Alert.
 * Outputs clean Markdown + JSON into ./workspace/hackathon-intel/ for AI CLI agents.
 *
 * If Devpost answers with a Cloudflare challenge (common from cloud/datacenter IPs),
 * the script falls back to the r.jina.ai text reader so the same files are still produced.
 */
require('dotenv').config();
const runtime = require('./_runtime');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const TurndownService = require('turndown');
const { analyzeHackathonAttendance } = require('./check-attendance');

const SESSION_DIR = runtime.SESSION_DIR;
const OUT_DIR = process.env.SCRAPE_OUT_DIR
  ? path.resolve(process.env.SCRAPE_OUT_DIR)
  : path.resolve(__dirname, '..', 'workspace', 'hackathon-intel');
const DEVLOG_PATH = path.resolve(__dirname, '..', 'workspace', 'devlog.json');

function normalizeBaseUrl(rawUrl) {
  if (!rawUrl) {
    console.error('Usage: npm run scrape -- https://<hackathon-slug>.devpost.com');
    process.exit(1);
  }
  const u = new URL(rawUrl.trim());
  return `${u.protocol}//${u.host}`;
}

function detectVideoLimitSeconds(text) {
  const minMatch = text.match(/(\d+)\s*(?:-|\s+)?minute(?:s)?\s+(?:max|maximum|limit|demo|video)|video[^.\n]{0,60}?(\d+)\s*minute/i);
  if (minMatch) {
    const mins = parseInt(minMatch[1] || minMatch[2], 10);
    if (mins > 0 && mins <= 15) return mins * 60;
  }
  const secMatch = text.match(/(\d{2,3})\s*second(?:s)?\s+(?:max|maximum|limit|video)/i);
  if (secMatch) return parseInt(secMatch[1], 10);
  return 120; // Safe 2-minute default when rules specify 2-3 min
}

function isChallengeResponse(resp, title, bodyText) {
  if (!resp) return true;
  if ([403, 429, 503].includes(resp.status())) return true;
  const haystack = `${title || ''} ${bodyText || ''}`.toLowerCase();
  return haystack.includes('just a moment') || haystack.includes('cf-challenge') || haystack.includes('attention required');
}

async function fetchViaTextReader(targetUrl) {
  const res = await fetch(`https://r.jina.ai/${targetUrl}`, {
    headers: { Accept: 'text/plain', 'User-Agent': 'hackathontools/1.0' },
    signal: AbortSignal.timeout(90000)
  });
  if (!res.ok) throw new Error(`text reader returned HTTP ${res.status}`);
  return res.text();
}

function parseTextReader(raw) {
  const marker = raw.match(/^Markdown Content:\s*\n/m);
  const content = (marker ? raw.slice(marker.index + marker[0].length) : raw).trim();
  const titleMatch = raw.match(/^Title:\s*(.+)$/m);
  return { title: titleMatch ? titleMatch[1].trim() : '', content };
}

function sectionText(markdown, headingRegex) {
  const lines = markdown.split('\n');
  let start = -1;
  let level = 0;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(#{1,6})\s+/);
    if (m && headingRegex.test(lines[i].trim())) {
      start = i + 1;
      level = m[1].length;
      break;
    }
  }
  if (start < 0) return '';
  const out = [];
  for (let i = start; i < lines.length; i++) {
    const m = lines[i].match(/^(#{1,6})\s+/);
    if (m && m[1].length <= level) break;
    out.push(lines[i]);
  }
  return out.join('\n').trim();
}

function parseListItems(text) {
  const items = [];
  let current = null;
  const flush = () => {
    if (current) items.push(current.replace(/\s+/g, ' ').trim());
    current = null;
  };
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trimEnd();
    if (/^(\*|-|\d+\.)\s+/.test(line.trim())) {
      flush();
      current = line.trim().replace(/^(\*|-|\d+\.)\s+/, '');
    } else if (current && /^\s+\S/.test(line)) {
      current += ' ' + line.trim();
    } else if (line.trim() === '') {
      // Blank lines can sit between items or between an item title and its detail.
      if (current && /\*\*[^*]+\*\*\s*$/.test(current.trim())) current += ' ';
      else flush();
    } else {
      flush();
    }
  }
  flush();
  return items;
}

function extractLocationText(content) {
  const table = content.match(/^\|\s*(Online|In-Person|Hybrid|Virtual)\s*\|[^|\n]*\|/mi);
  if (table) return table[1].trim();
  const labeled = content.match(/^\s*(?:Location|Mode|Format)\s*[:\-]\s*([^\n]{2,80})$/mi);
  if (labeled) return labeled[1].trim();
  const badge = content.match(/^\s*(Online|In-Person|Hybrid|Virtual)\s*$/mi);
  if (badge) return badge[1].trim();
  return '';
}

function extractScheduleItems(content) {
  const lines = content
    .split('\n')
    .map((l) => l.replace(/^[#>*\-\s|]+/, '').trim())
    .filter(Boolean);
  const dateRe = /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}|\b\d{1,2}:\d{2}\s*(?:AM|PM|UTC|GMT|EST|EDT|PST|PDT|CST|CDT)\b|\b(?:deadline|judging|winners?|ceremony|kickoff|opening|closing|submissions?)\b/i;
  return lines.filter((l) => l.length >= 6 && l.length <= 300 && dateRe.test(l)).slice(0, 40);
}

function extractTextReaderFields(pageKey, raw) {
  const { title, content } = parseTextReader(raw);
  const result = {
    title,
    tagline: '',
    deadlineText: '',
    locationText: '',
    scheduleItems: [],
    prizes: [],
    criteria: [],
    links: [],
    content
  };
  const plain = content.replace(/\*\*|__|\*/g, '');

  const deadline =
    plain.match(/submission deadline\s*:\s*([^\n|]+)/i) ||
    plain.match(/deadline\s*:\s*([^\n|]+)/i) ||
    plain.match(/before the deadline\s*\(([^)\n]+)\)/i);
  if (deadline) result.deadlineText = deadline[1].trim();

  result.locationText = extractLocationText(content);
  result.scheduleItems = extractScheduleItems(content);

  if (pageKey === 'overview') {
    const heading = content.match(/^#{2,3}\s+(.+)$/m);
    const generic = /^(overview|about|prizes?|judges?|judging criteria|requirements|resources|updates|discussions|project gallery|hackathon sponsors|schedule)\b/i;
    if (heading && heading[1].trim().length <= 120 && !generic.test(heading[1].trim())) {
      result.tagline = heading[1].trim();
    }
  }

  // Prize blocks: either a "## Prizes" section with ### blocks, or Devpost's flattened
  // "$X in prizes" line followed by ###### prize name blocks.
  let prizeChunk = sectionText(content, /^#{2,6}\s+(?:Prizes|Prize Tracks?)\b/i);
  if (!prizeChunk) {
    const prizeLine = content.search(/^.*\bin prizes\b.*$/mi);
    if (prizeLine >= 0) {
      prizeChunk = content.slice(prizeLine);
      const endMatch = prizeChunk.slice(1).search(/^(?:#{1,4}\s+|Judges?\b|Judging Criteria|Hackathon Sponsors|!\[Image)/m);
      if (endMatch >= 0) prizeChunk = prizeChunk.slice(0, endMatch + 1);
    }
  }
  if (prizeChunk) {
    const blocks = prizeChunk.split(/^#{3,6}\s+/m).slice(1);
    for (const block of blocks) {
      const lines = block.split('\n');
      const name = (lines.shift() || '').trim();
      const details = lines.join(' ').replace(/\s+/g, ' ').trim();
      if (name || details) result.prizes.push({ name, details: (details || name).slice(0, 700) });
    }
  }

  // Judging criteria: a dedicated heading section, or the final bullet list that
  // mentions marks/points/percent.
  const criteriaSection = sectionText(content, /^#{2,6}\s+(?:Judging Criteria|How You['’]ll Be Judged)/i);
  if (criteriaSection) {
    const items = parseListItems(criteriaSection);
    result.criteria = items.length ? items : [criteriaSection.replace(/\s+/g, ' ').trim()];
  } else if (pageKey === 'overview') {
    const scored = parseListItems(content).filter((item) => /\b\d+\s*(marks|points|%)\b|\bmarks\b|\bpoints\b/i.test(item));
    if (scored.length >= 2) result.criteria = scored;
  }
  if (result.criteria.length > 1) {
    const seenCriteria = new Set();
    result.criteria = result.criteria.filter((item) => {
      const bold = item.match(/^\*\*([^*]+)\*\*/);
      const key = (bold ? bold[1] : item)
        .replace(/\([^)]*\)/g, '')
        .replace(/[^a-z0-9]+/gi, ' ')
        .trim()
        .toLowerCase() || item.slice(0, 80).toLowerCase();
      if (seenCriteria.has(key)) return false;
      seenCriteria.add(key);
      return true;
    });
  }

  const linkRe = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
  let match;
  while ((match = linkRe.exec(content))) {
    const href = match[2];
    if (/devpost\.com\/users/.test(href)) continue;
    if (/^https?:\/\/(info|help|blog|devpost)\.devpost\.com/.test(href)) continue;
    if (/^https?:\/\/(www\.)?devpost\.com\/(hackathons|software|teams?|portfolio|settings|submit-to)?\/?$/i.test(href)) continue;
    if (/^Image\b/i.test(match[1].trim())) continue;
    if (/\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(href)) continue;
    result.links.push({ text: match[1].trim(), href });
  }

  return result;
}

(async () => {
  const inputUrl = process.argv[2] || process.env.HACKATHON_URL;
  const baseUrl = normalizeBaseUrl(inputUrl);
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const turndown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });
  turndown.remove(['script', 'style', 'noscript', 'svg', 'nav', 'footer']);

  const session = await runtime.openSessionContext(chromium, { headless: true });
  const context = session.context;
  const page = await context.newPage();
  const pagesToFetch = [
    { key: 'overview', url: `${baseUrl}/`, file: 'OVERVIEW.md' },
    { key: 'rules', url: `${baseUrl}/rules`, file: 'RULES.md' },
    { key: 'schedule', url: `${baseUrl}/details/dates`, file: 'DATES.md' },
    { key: 'resources', url: `${baseUrl}/resources`, file: 'RESOURCES.md' },
    { key: 'updates', url: `${baseUrl}/updates`, file: 'UPDATES.md' },
    { key: 'gallery', url: `${baseUrl}/project-gallery`, file: 'GALLERY_SAMPLE.md' }
  ];

  const extracted = {
    hackathonUrl: baseUrl,
    scrapedAt: new Date().toISOString(),
    title: '',
    tagline: '',
    locationText: '',
    deadlineText: '',
    scheduleItems: [],
    prizes: [],
    judgingCriteria: [],
    resourceLinks: [],
    maxVideoSeconds: 120,
    sections: {}
  };

  let usedTextReader = false;

  const saveViaTextReader = async (target, reason) => {
    console.warn(`  [fallback] ${target.url} (${reason}); reading through text reader...`);
    const raw = await fetchViaTextReader(target.url);
    const fields = extractTextReaderFields(target.key, raw);
    const md = `# ${target.key.toUpperCase()} — ${fields.title || target.key}\nSource: ${target.url}\n\n${fields.content}`;
    fs.writeFileSync(path.join(OUT_DIR, target.file), md, 'utf8');
    extracted.sections[target.key] = md;
    usedTextReader = true;

    if (target.key === 'overview') {
      extracted.title = fields.title || extracted.title;
      extracted.tagline = fields.tagline || extracted.tagline;
      extracted.deadlineText = fields.deadlineText || extracted.deadlineText;
      extracted.locationText = fields.locationText || extracted.locationText;
      if (fields.prizes.length) extracted.prizes = fields.prizes;
      if (fields.criteria.length) extracted.judgingCriteria = fields.criteria;
    }
    if (target.key === 'rules' && fields.deadlineText && !extracted.deadlineText) {
      extracted.deadlineText = fields.deadlineText;
    }
    if (['overview', 'schedule', 'updates'].includes(target.key)) {
      extracted.scheduleItems.push(...fields.scheduleItems);
    }
    if (['resources', 'overview', 'updates'].includes(target.key)) {
      extracted.resourceLinks.push(...fields.links);
    }
    console.log(`  [fallback] Saved ${target.file} (${fields.content.length} chars)`);
  };

  for (const target of pagesToFetch) {
    console.log(`[scrape] Fetching ${target.url} ...`);
    try {
      const resp = await page.goto(target.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForTimeout(1200);
      const pageTitle = await page.title().catch(() => '');
      const bodyStart = await page.locator('body').innerText({ timeout: 2000 }).catch(() => '');
      if (isChallengeResponse(resp, pageTitle, bodyStart)) {
        const reason = resp && resp.status() >= 400 ? `HTTP ${resp.status()}` : 'Cloudflare challenge';
        await saveViaTextReader(target, reason);
        continue;
      }
      if (resp.status() >= 400) {
        console.warn(`  [skip] ${target.url} returned HTTP ${resp.status()}`);
        continue;
      }

      const pageData = await page.evaluate(() => {
        const mainEl =
          document.querySelector('#challenge-overview, #rules, #resources, main, #container, .row') ||
          document.body;

        const title = (document.querySelector('h1')?.innerText || document.title || '').trim();
        const tagline = (document.querySelector('.large, #challenge-description, h2')?.innerText || '').trim();

        const locCandidates = Array.from(
          document.querySelectorAll('.location, [class*="location"], .info-with-icon, #challenge-information .info')
        )
          .map((el) => (el.innerText || '').trim().replace(/\s+/g, ' '))
          .filter(Boolean);
        const locationText = locCandidates[0] || '';

        const prizes = Array.from(document.querySelectorAll('.prize, [class*="prize"]')).map((el) => ({
          name: (el.querySelector('h6, h5, h4, h3, .prize-title')?.innerText || '').trim(),
          details: (el.innerText || '').trim().replace(/\s+/g, ' ')
        })).filter((p) => p.details.length > 0);

        const criteria = Array.from(document.querySelectorAll('#judging-criteria li, #judging-criteria p, [id*="judg"] li'))
          .map((el) => el.innerText.trim())
          .filter(Boolean);

        const scheduleRows = Array.from(
          document.querySelectorAll('table tr, [id*="schedule"] li, [class*="schedule"] tr, [class*="date"] tr')
        )
          .map((el) => (el.innerText || '').trim().replace(/\s+/g, ' '))
          .filter((t) => t.length > 6 && t.length < 300);

        const links = Array.from(mainEl.querySelectorAll('a[href]'))
          .map((a) => ({ text: (a.innerText || '').trim(), href: a.href }))
          .filter((l) => l.text && /^https?:\/\//.test(l.href) && !l.href.includes('devpost.com/users'));

        const deadlineText = (
          document.querySelector('#submissions-deadline, .deadline, [class*="deadline"], time')?.innerText || ''
        ).trim();

        return {
          title,
          tagline,
          locationText,
          deadlineText,
          scheduleRows,
          prizes,
          criteria,
          links,
          html: mainEl.innerHTML
        };
      });

      const md = `# ${target.key.toUpperCase()} — ${pageData.title}\nSource: ${target.url}\n\n` + turndown.turndown(pageData.html);
      fs.writeFileSync(path.join(OUT_DIR, target.file), md, 'utf8');
      extracted.sections[target.key] = md;

      if (target.key === 'overview') {
        extracted.title = pageData.title;
        extracted.tagline = pageData.tagline;
        extracted.deadlineText = pageData.deadlineText;
        extracted.locationText = pageData.locationText || extracted.locationText;
        extracted.prizes = pageData.prizes;
        extracted.judgingCriteria = pageData.criteria;
      }
      if (pageData.scheduleRows && pageData.scheduleRows.length > 0) {
        extracted.scheduleItems.push(...pageData.scheduleRows);
      }
      if (['resources', 'overview', 'updates'].includes(target.key)) {
        extracted.resourceLinks.push(...pageData.links);
      }
    } catch (err) {
      if (err && /blocked|HTTP 4\d\d|timeout|Target page|net::ERR/i.test(err.message || '')) {
        try {
          await saveViaTextReader(target, (err.message || 'browser error').split('\n')[0]);
          continue;
        } catch (fallbackErr) {
          console.warn(`  [warn] Failed on ${target.url}: ${err.message.split('\n')[0]}; fallback: ${fallbackErr.message}`);
          continue;
        }
      }
      console.warn(`  [warn] Failed on ${target.url}: ${err.message.split('\n')[0]}`);
    }
  }

  const combinedText = Object.values(extracted.sections).join('\n\n');
  extracted.maxVideoSeconds = detectVideoLimitSeconds(combinedText);
  extracted.scheduleItems = Array.from(new Set(extracted.scheduleItems));

  // Deduplicate resource links
  const seen = new Set();
  extracted.resourceLinks = extracted.resourceLinks.filter((l) => {
    if (seen.has(l.href)) return false;
    seen.add(l.href);
    return true;
  });

  extracted.source = usedTextReader ? 'playwright+text-reader-fallback' : 'playwright';
  fs.writeFileSync(path.join(OUT_DIR, 'hackathon.json'), JSON.stringify(extracted, null, 2), 'utf8');

  // Run the Reward & Event Participation check immediately.
  const attendanceReport = analyzeHackathonAttendance(OUT_DIR, { print: true });
  if (process.env.ALLOW_LIVE_EVENTS === 'async-only' && attendanceReport.overallVerdict === 'ACTION_REQUIRED_LIVE') {
    console.error('[scrape] Aborting: ALLOW_LIVE_EVENTS=async-only and live/in-person attendance is required.');
    await session.close();
    process.exit(2);
  }

  const brief = [
    `# Unified Hackathon Intelligence Brief: ${extracted.title || baseUrl}`,
    `- **Hackathon URL:** ${baseUrl}`,
    `- **Location / Mode:** ${extracted.locationText || 'See overview'}`,
    `- **Reward & Event Attendance Verdict:** ${attendanceReport.verdictEmoji} ${attendanceReport.verdictHeadline}`,
    `- **Detected Max Demo Video Length:** ${extracted.maxVideoSeconds} seconds`,
    extracted.deadlineText ? `- **Deadline Info:** ${extracted.deadlineText}` : '',
    '',
    '> **IMPORTANT:** Read `ATTENDANCE_AND_REWARDS_ALERT.md` in this folder for exact quotes on whether live judging, Discord check-in, or awards ceremony attendance is required to claim prizes.',
    '',
    '## Extracted Prizes & Tracks',
    extracted.prizes.length
      ? extracted.prizes.map((p, i) => `${i + 1}. **${p.name || 'Track'}**: ${p.details}`).join('\n')
      : '_See OVERVIEW.md for raw prize listings._',
    '',
    '## Extracted Judging Criteria',
    extracted.judgingCriteria.length
      ? extracted.judgingCriteria.map((c) => `- ${c}`).join('\n')
      : '_See OVERVIEW.md and RULES.md for judging weights._',
    '',
    '## Key External Resource & Sponsor SDK Links',
    extracted.resourceLinks.slice(0, 50).map((l) => `- [${l.text}](${l.href})`).join('\n'),
    '',
    '---',
    extracted.sections.overview || '',
    '---',
    extracted.sections.rules || '',
    '---',
    extracted.sections.resources || ''
  ].filter(Boolean).join('\n');

  fs.writeFileSync(path.join(OUT_DIR, 'HACKATHON_BRIEF.md'), brief, 'utf8');

  // Sync hackathonUrl into workspace/devlog.json
  if (fs.existsSync(DEVLOG_PATH) && !process.env.SCRAPE_OUT_DIR) {
    const devlog = JSON.parse(fs.readFileSync(DEVLOG_PATH, 'utf8'));
    devlog.hackathonUrl = baseUrl;
    fs.writeFileSync(DEVLOG_PATH, JSON.stringify(devlog, null, 2), 'utf8');
  }

  await session.close();
  console.log(`\n[scrape] Done! Saved OVERVIEW.md, RULES.md, DATES.md, RESOURCES.md, UPDATES.md, hackathon.json, HACKATHON_BRIEF.md, and ATTENDANCE_AND_REWARDS_ALERT.md to ${OUT_DIR}`);
})();
