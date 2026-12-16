#!/usr/bin/env node
/**
 * scripts/check-attendance.js
 * Analyzes scraped Devpost hackathon pages (Overview, Rules, Schedule/Dates, Resources, Updates)
 * to determine whether you MUST actively participate in live events to receive rewards:
 *   1) Physical / In-Person Venue Attendance & Badge Check-in
 *   2) Awards / Closing Ceremony Attendance ("must be present to win / claim prizes")
 *   3) Live Judging / Live Zoom or Discord Pitch / Demo Expo (All teams vs. Top Finalists only)
 *   4) External Registration Portals (Luma, Eventbrite, Google Form, MLH) & Mandatory Discord Check-ins
 *   5) Eligibility Filters (Student-only, 18+, Geographic restrictions, Team size)
 *   6) Post-Win Prize Claim Deadlines (e.g., "respond within 72 hours or forfeit", KYC / Tax forms)
 *
 * Outputs:
 *   - Loud terminal alert table
 *   - ./workspace/hackathon-intel/attendance-alert.json
 *   - ./workspace/hackathon-intel/ATTENDANCE_AND_REWARDS_ALERT.md
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');

const DEFAULT_INTEL_DIR = process.env.INTEL_DIR
  ? path.resolve(process.env.INTEL_DIR)
  : path.resolve(__dirname, '..', 'workspace', 'hackathon-intel');

const NEGATION_RE = /\b(no|not|don't|do not|doesn't|does not|never|optional|without|aren't|are not|isn't|is not)\b[^.\n]{0,45}\b(required|mandatory|necessary|need|needed|have to|must|present|attend|in-person)\b|\b(attendance|presence)\s+is\s+(optional|not\s+required)\b/i;

function splitSentences(text, sourceLabel) {
  if (!text) return [];
  return text
    .split(/(?:\r?\n)+|(?<=[.!?])\s+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 12 && s.length <= 500)
    .map((s) => ({ source: sourceLabel, text: s }));
}

function uniqueQuotes(matches, limit = 5) {
  const seen = new Set();
  const out = [];
  for (const m of matches) {
    const key = m.text.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(m);
      if (out.length >= limit) break;
    }
  }
  return out;
}

function analyzeHackathonAttendance(intelDir = DEFAULT_INTEL_DIR, options = { print: true }) {
  const jsonPath = path.join(intelDir, 'hackathon.json');
  if (!fs.existsSync(jsonPath)) {
    throw new Error(`No scraped hackathon data found at ${jsonPath}. Run 'npm run scrape -- <devpost-url>' first.`);
  }

  const meta = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const docFiles = [
    { label: 'OVERVIEW', file: 'OVERVIEW.md' },
    { label: 'RULES', file: 'RULES.md' },
    { label: 'SCHEDULE', file: 'DATES.md' },
    { label: 'RESOURCES', file: 'RESOURCES.md' },
    { label: 'UPDATES', file: 'UPDATES.md' }
  ];

  let allSentences = [];
  for (const d of docFiles) {
    const fp = path.join(intelDir, d.file);
    if (fs.existsSync(fp)) {
      allSentences.push(...splitSentences(fs.readFileSync(fp, 'utf8'), d.label));
    } else if (meta.sections && meta.sections[d.label.toLowerCase()]) {
      allSentences.push(...splitSentences(meta.sections[d.label.toLowerCase()], d.label));
    }
  }

  const locationRaw = (meta.locationText || '').trim();
  const headerSaysOnline = /\bonline\b|\bvirtual\b|\bremote\b/i.test(locationRaw);
  const headerHasPhysicalPlace = locationRaw.length > 0 && !headerSaysOnline;

  // 1. Physical / In-Person Venue Requirement
  const inPersonMandatoryHits = [];
  const inPersonOptionalHits = [];
  for (const s of allSentences) {
    if (/\b(in-person|on-site|onsite|physically\s+present|physical\s+attendance|at\s+the\s+venue|venue\s+check-?in|badge\s+pick-?up|no\s+remote\s+submissions)\b/i.test(s.text)) {
      if (NEGATION_RE.test(s.text) || /\b(hybrid|online\s+or\s+in-person|remote\s+(participants|teams)\s+(welcome|allowed|eligible))\b/i.test(s.text)) {
        inPersonOptionalHits.push(s);
      } else if (/\b(must|required|mandatory|only|exclusively|expected\s+to\s+be|check-?in\s+at|present\s+at)\b/i.test(s.text)) {
        inPersonMandatoryHits.push(s);
      }
    }
  }
  let inPersonStatus = 'NO';
  if (inPersonMandatoryHits.length > 0 || (headerHasPhysicalPlace && inPersonOptionalHits.length === 0)) {
    inPersonStatus = headerHasPhysicalPlace && inPersonMandatoryHits.length === 0 ? 'LIKELY_IN_PERSON_VENUE' : 'REQUIRED';
  } else if (inPersonOptionalHits.length > 0) {
    inPersonStatus = 'HYBRID_OR_OPTIONAL';
  }

  // 2. Awards / Closing Ceremony Requirement
  const ceremonyMandatoryHits = [];
  const ceremonyOptionalHits = [];
  const ceremonyScheduleHits = [];
  for (const s of allSentences) {
    const mentionsCeremony = /\b(awards?\s+ceremony|closing\s+ceremony|winner\s+announcement|awards?\s+presentation|closing\s+stream|prize\s+ceremony)\b/i.test(s.text);
    const presentToWin = /\b(present\s+to\s+win|must\s+be\s+present\s+to\s+(win|claim|receive)|forfeit[^.\n]{0,50}(absent|not\s+present|miss\s+the\s+ceremony))\b/i.test(s.text);

    if (presentToWin || (mentionsCeremony && /\b(must|required|mandatory|have\s+to|need\s+to|in\s+order\s+to\s+(win|claim|receive)|eligible\s+for\s+prizes?)\b/i.test(s.text))) {
      if (NEGATION_RE.test(s.text)) {
        ceremonyOptionalHits.push(s);
      } else {
        ceremonyMandatoryHits.push(s);
      }
    } else if (mentionsCeremony) {
      if (NEGATION_RE.test(s.text)) ceremonyOptionalHits.push(s);
      else ceremonyScheduleHits.push(s);
    }
  }
  let ceremonyStatus = 'NOT_REQUIRED';
  if (ceremonyMandatoryHits.length > 0) ceremonyStatus = 'REQUIRED_FOR_REWARDS';
  else if (ceremonyScheduleHits.length > 0 && ceremonyOptionalHits.length === 0) ceremonyStatus = 'SCHEDULED_CHECK_IF_MANDATORY';

  // 3. Live Judging / Pitch / Demo Call
  const liveJudgeAllHits = [];
  const liveJudgeFinalistHits = [];
  const liveJudgeOptionalHits = [];
  for (const s of allSentences) {
    const mentionsLivePitch = /\b(live\s+(demo|pitch|judging|presentation|q&a|stream\s+pitch)|pitch\s+live|present\s+live|present\s+to\s+judges|judging\s+(expo|table|room|call|zoom|session)|science[- ]fair|demo\s+day\s+pitch)\b/i.test(s.text);
    if (!mentionsLivePitch) continue;

    if (NEGATION_RE.test(s.text)) {
      liveJudgeOptionalHits.push(s);
    } else if (/\b(finalists?|top\s+\d+|shortlisted|selected\s+teams)\b/i.test(s.text)) {
      liveJudgeFinalistHits.push(s);
    } else if (/\b(must|required|mandatory|will\s+present|each\s+team\s+presents|scheduled\s+slot|all\s+teams)\b/i.test(s.text)) {
      liveJudgeAllHits.push(s);
    } else {
      liveJudgeFinalistHits.push(s);
    }
  }
  let liveJudgingStatus = 'VIDEO_ONLY_ASYNC';
  if (liveJudgeAllHits.length > 0) liveJudgingStatus = 'REQUIRED_ALL_TEAMS';
  else if (liveJudgeFinalistHits.length > 0) liveJudgingStatus = 'FINALISTS_OR_SCHEDULED_CHECK';

  // 4. External Registration Portals & Mandatory Discord / Kickoff Check-ins
  const portalAndCheckinHits = [];
  for (const s of allSentences) {
    const externalReg = /\b(register|sign\s*up|rsvp|apply|fill\s+out|submit|check[- ]?in)\b[^.\n]{0,50}\b(luma|lu\.ma|eventbrite|google\s+form|typeform|airtable|dorahacks|taikai|mlh|devfolio)\b/i.test(s.text);
    const discordReq = /\b(must|required|mandatory|make\s+sure\s+to)\b[^.\n]{0,40}\b(join|check[- ]?in|verify)\b[^.\n]{0,35}\b(discord|slack|telegram|kickoff|opening\s+ceremony)\b/i.test(s.text);
    if ((externalReg || discordReq) && !NEGATION_RE.test(s.text)) {
      portalAndCheckinHits.push(s);
    }
  }

  // 5. Eligibility Restrictions (Student / Age / Country / Team Size)
  const eligibilityHits = [];
  for (const s of allSentences) {
    if (/\b(enrolled\s+student|university\s+student|high\s+school|college\s+student|students?\s+(?:age|aged)\s+\d+|ages?\s+\d+\s*(?:\+|and\s+(?:older|up))|must\s+be\s+(?:a\s+)?student|student-only|age\s+of\s+majority|18\s+years|years\s+of\s+age|legal\s+residents?\s+of|void\s+where\s+prohibited|not\s+eligible|team\s+size|maximum\s+of\s+\d+\s+members)\b/i.test(s.text)) {
      eligibilityHits.push(s);
    }
  }

  // 6. Post-Win Prize Claim Deadlines & KYC / Tax Forms
  const prizeClaimHits = [];
  for (const s of allSentences) {
    if (/\b(within\s+\d+\s+(hours?|days?|business\s+days?)|forfeit[^.\n]{0,40}prize|claim[^.\n]{0,40}prize|w-?9|w-?8ben|affidavit|identity\s+verification|kyc|tax\s+form|winner\s+notification)\b/i.test(s.text)) {
      prizeClaimHits.push(s);
    }
  }

  // Compute Overall Verdict
  let overallVerdict = 'FULLY_ASYNC';
  let verdictEmoji = '🟢';
  let verdictHeadline = '100% ASYNC-FRIENDLY — No mandatory live event or awards ceremony attendance detected.';

  const hardBlockers = [];
  const softWarnings = [];

  if (inPersonStatus === 'REQUIRED' || inPersonStatus === 'LIKELY_IN_PERSON_VENUE') {
    hardBlockers.push(`Physical / In-Person Venue (${locationRaw || 'see rules'})`);
  }
  if (ceremonyStatus === 'REQUIRED_FOR_REWARDS') {
    hardBlockers.push('Mandatory Awards / Closing Ceremony Presence to Claim Prizes');
  }
  if (liveJudgingStatus === 'REQUIRED_ALL_TEAMS') {
    hardBlockers.push('Mandatory Live Pitch / Live Judging Session for Entrants');
  }

  if (ceremonyStatus === 'SCHEDULED_CHECK_IF_MANDATORY') {
    softWarnings.push('Awards/Closing Ceremony is mentioned — verify whether attendance is optional');
  }
  if (liveJudgingStatus === 'FINALISTS_OR_SCHEDULED_CHECK') {
    softWarnings.push('Live Pitch / Demo Call mentioned (often for shortlisted Finalists)');
  }
  if (portalAndCheckinHits.length > 0) {
    softWarnings.push('External Registration / Mandatory Discord or Check-In Form detected');
  }

  if (hardBlockers.length > 0) {
    overallVerdict = 'ACTION_REQUIRED_LIVE';
    verdictEmoji = '🔴';
    verdictHeadline = `LIVE / EVENT PARTICIPATION REQUIRED FOR REWARDS: ${hardBlockers.join(' + ')}`;
  } else if (softWarnings.length > 0) {
    overallVerdict = 'CONDITIONAL_CHECKPOINTS';
    verdictEmoji = '🟡';
    verdictHeadline = `ASYNC SUBMISSION OK, WITH CHECKPOINTS: ${softWarnings.join(' | ')}`;
  }

  const report = {
    hackathonTitle: meta.title || meta.hackathonUrl,
    hackathonUrl: meta.hackathonUrl,
    analyzedAt: new Date().toISOString(),
    locationBadge: locationRaw || 'Not specified on header',
    deadlineText: meta.deadlineText || '',
    overallVerdict,
    verdictEmoji,
    verdictHeadline,
    requirements: {
      inPersonAttendance: {
        status: inPersonStatus,
        summary:
          inPersonStatus === 'REQUIRED'
            ? 'YES — Rules require physical on-site presence / check-in.'
            : inPersonStatus === 'LIKELY_IN_PERSON_VENUE'
            ? `LIKELY YES — Devpost lists a physical location (${locationRaw}). Confirm remote eligibility before building.`
            : inPersonStatus === 'HYBRID_OR_OPTIONAL'
            ? 'OPTIONAL / HYBRID — Remote submissions appear permitted.'
            : 'NO — Online / virtual participation.',
        evidence: uniqueQuotes([...inPersonMandatoryHits, ...inPersonOptionalHits])
      },
      awardsCeremony: {
        status: ceremonyStatus,
        summary:
          ceremonyStatus === 'REQUIRED_FOR_REWARDS'
            ? 'YES — You MUST attend the Awards / Closing Ceremony to win or claim rewards.'
            : ceremonyStatus === 'SCHEDULED_CHECK_IF_MANDATORY'
            ? 'CEREMONY MENTIONED — An awards/closing ceremony is scheduled, though explicit forfeiture-if-absent language was not detected. Check quotes below.'
            : 'NO — No mandatory awards ceremony attendance rule detected.',
        evidence: uniqueQuotes([...ceremonyMandatoryHits, ...ceremonyScheduleHits, ...ceremonyOptionalHits])
      },
      liveJudgingOrPitch: {
        status: liveJudgingStatus,
        summary:
          liveJudgingStatus === 'REQUIRED_ALL_TEAMS'
            ? 'YES — Live judging / live demo presentation is required.'
            : liveJudgingStatus === 'FINALISTS_OR_SCHEDULED_CHECK'
            ? 'CONDITIONAL — Live pitch appears limited to Top Finalists or scheduled demo slots (initial Devpost video submission is still async).'
            : 'NO — Standard async video + Devpost project judging.',
        evidence: uniqueQuotes([...liveJudgeAllHits, ...liveJudgeFinalistHits, ...liveJudgeOptionalHits])
      },
      externalPortalsAndCheckins: {
        status: portalAndCheckinHits.length > 0 ? 'DETECTED' : 'NONE_DETECTED',
        summary:
          portalAndCheckinHits.length > 0
            ? 'ACTION NEEDED — Rules/Overview mention joining Discord or registering on an external form (Luma/Eventbrite/Google Form/etc.).'
            : 'NONE — Devpost registration appears self-contained.',
        evidence: uniqueQuotes(portalAndCheckinHits)
      },
      eligibilityFilters: {
        evidence: uniqueQuotes(eligibilityHits, 6)
      },
      prizeClaimRules: {
        evidence: uniqueQuotes(prizeClaimHits, 6)
      }
    },
    scheduleItems: meta.scheduleItems || []
  };

  fs.writeFileSync(path.join(intelDir, 'attendance-alert.json'), JSON.stringify(report, null, 2), 'utf8');

  const formatEvidenceMd = (arr) =>
    arr && arr.length
      ? arr.map((e) => `  > **[${e.source}]** "${e.text}"`).join('\n')
      : '  _No specific clauses matched._';

  const mdLines = [
    `# ${report.verdictEmoji} Reward & Event Participation Alert: ${report.hackathonTitle}`,
    '',
    `**Verdict:** \`${report.overallVerdict}\` — **${report.verdictHeadline}**`,
    `- **Hackathon URL:** ${report.hackathonUrl}`,
    `- **Devpost Location Badge:** ${report.locationBadge}`,
    report.deadlineText ? `- **Submission Deadline:** ${report.deadlineText}` : '',
    '',
    '## Quick Yes / No Reward Eligibility Matrix',
    '| Question | Status | Details |',
    '|---|---|---|',
    `| **Do I have to attend in person?** | \`${report.requirements.inPersonAttendance.status}\` | ${report.requirements.inPersonAttendance.summary} |`,
    `| **Must I attend the Awards / Closing Ceremony for rewards?** | \`${report.requirements.awardsCeremony.status}\` | ${report.requirements.awardsCeremony.summary} |`,
    `| **Must I pitch / demo live to judges?** | \`${report.requirements.liveJudgingOrPitch.status}\` | ${report.requirements.liveJudgingOrPitch.summary} |`,
    `| **Are there external forms or Discord check-ins?** | \`${report.requirements.externalPortalsAndCheckins.status}\` | ${report.requirements.externalPortalsAndCheckins.summary} |`,
    '',
    '## Matched Clauses & Exact Quotes from Devpost',
    '### 1. Awards / Closing Ceremony Clauses',
    formatEvidenceMd(report.requirements.awardsCeremony.evidence),
    '',
    '### 2. Live Judging / Pitch Clauses',
    formatEvidenceMd(report.requirements.liveJudgingOrPitch.evidence),
    '',
    '### 3. In-Person / Venue Check-In Clauses',
    formatEvidenceMd(report.requirements.inPersonAttendance.evidence),
    '',
    '### 4. External Registration / Discord Check-In Clauses',
    formatEvidenceMd(report.requirements.externalPortalsAndCheckins.evidence),
    '',
    '### 5. Eligibility Restrictions (Age / Student / Country / Team Size)',
    formatEvidenceMd(report.requirements.eligibilityFilters.evidence),
    '',
    '### 6. Post-Win Prize Claim Windows & Tax / KYC Rules',
    formatEvidenceMd(report.requirements.prizeClaimRules.evidence),
    ''
  ];

  if (report.scheduleItems.length > 0) {
    mdLines.push('## Extracted Event Schedule / Key Dates');
    for (const item of report.scheduleItems.slice(0, 25)) {
      mdLines.push(`- ${item}`);
    }
    mdLines.push('');
  }

  fs.writeFileSync(path.join(intelDir, 'ATTENDANCE_AND_REWARDS_ALERT.md'), mdLines.join('\n'), 'utf8');

  if (options.print) {
    const line = '='.repeat(76);
    console.log(`\n${line}`);
    console.log(` ${report.verdictEmoji} REWARD & ATTENDANCE CHECK :: ${report.hackathonTitle}`);
    console.log(line);
    console.log(` Verdict           : ${report.verdictHeadline}`);
    console.log(` Location Badge    : ${report.locationBadge}`);
    console.log(` In-Person Needed? : ${report.requirements.inPersonAttendance.summary}`);
    console.log(` Awards Ceremony?  : ${report.requirements.awardsCeremony.summary}`);
    console.log(` Live Judging?     : ${report.requirements.liveJudgingOrPitch.summary}`);
    console.log(` Discord / Forms?  : ${report.requirements.externalPortalsAndCheckins.summary}`);
    if (report.requirements.prizeClaimRules.evidence.length > 0) {
      console.log(` Prize Claim Rule  : "${report.requirements.prizeClaimRules.evidence[0].text}"`);
    }
    console.log(` Full Alert Report : workspace/hackathon-intel/ATTENDANCE_AND_REWARDS_ALERT.md`);
    console.log(`${line}\n`);
  }

  return report;
}

module.exports = { analyzeHackathonAttendance };

if (require.main === module) {
  try {
    const report = analyzeHackathonAttendance(DEFAULT_INTEL_DIR, { print: true });
    if (process.env.ALLOW_LIVE_EVENTS === 'async-only' && report.overallVerdict === 'ACTION_REQUIRED_LIVE') {
      console.error('[check] Aborting pipeline because ALLOW_LIVE_EVENTS=async-only and live/in-person attendance is required.');
      process.exit(2);
    }
  } catch (err) {
    console.error(`[check] ${err.message}`);
    process.exit(1);
  }
}
