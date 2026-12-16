const test = require('node:test');
const assert = require('node:assert/strict');

const {
  parseTimeLeft,
  parsePrizeAmount,
  fetchDevpostPage,
  normalizeHackathon,
  scoreHackathon,
  rankHackathons,
  dedupeById,
  runSearch
} = require('../scripts/work-search.js');

function rawItem(overrides = {}) {
  return {
    id: 1,
    title: 'Sample Hackathon',
    displayed_location: { icon: 'globe', location: 'Online' },
    open_state: 'open',
    url: 'https://sample.devpost.com/',
    time_left_to_submission: '10 days left',
    submission_period_dates: 'Dec 01 - Dec 20, 2026',
    themes: [{ id: 6, name: 'Machine Learning/AI' }],
    prize_amount: '$<span data-currency-value>5,000</span>',
    prizes_counts: { cash: 1, other: 0 },
    registrations_count: 400,
    featured: false,
    invite_only: false,
    managed_by_devpost_badge: false,
    organization_name: 'Sample Org',
    ...overrides
  };
}

test('runSearch fetches pages one at a time in a single pass', async () => {
  let inFlight = 0;
  let maxInFlight = 0;
  const calls = [];
  const pages = {
    1: { hackathons: [rawItem({ id: 1, title: 'One' })], meta: { total_count: 19, per_page: 9 } },
    2: { hackathons: [rawItem({ id: 2, title: 'Two' })], meta: { total_count: 19, per_page: 9 } },
    3: { hackathons: [rawItem({ id: 3, title: 'Three' })], meta: { total_count: 19, per_page: 9 } }
  };
  const fetchImpl = async (url) => {
    const page = Number(/page=(\d+)/.exec(url)[1]);
    calls.push(page);
    inFlight += 1;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise((resolve) => setTimeout(resolve, 5));
    inFlight -= 1;
    return { ok: true, status: 200, text: async () => JSON.stringify(pages[page]) };
  };
  const events = [];
  const result = await runSearch({
    fetchImpl,
    retries: 0,
    onEvent: (e) => events.push(e)
  });

  assert.deepEqual(calls, [1, 2, 3]);
  assert.equal(maxInFlight, 1, 'only one page request is in flight at a time');
  assert.equal(result.totalPages, 3);
  assert.equal(result.pagesFetched, 3);
  assert.equal(result.totalCount, 19);
  assert.equal(result.totalFetched, 3);
  assert.equal(result.sessions, undefined, 'no parallel session lanes');
  assert.deepEqual(
    events.map((e) => e.type),
    ['search-start', 'search-page', 'search-page', 'search-page', 'search-done']
  );
  assert.equal(events[0].totalPages, 3);
  assert.equal(events[0].totalCount, 19);
  assert.deepEqual(
    events.filter((e) => e.type === 'search-page').map((e) => e.page),
    [1, 2, 3]
  );
  assert.deepEqual(
    events.filter((e) => e.type === 'search-page').map((e) => e.pagesFetched),
    [1, 2, 3]
  );
});

test('parseTimeLeft handles days, hours, months, weeks, minutes and upcoming', () => {
  assert.equal(parseTimeLeft('7 days left').hoursLeft, 168);
  assert.equal(parseTimeLeft('about 4 hours left').hoursLeft, 4);
  assert.equal(parseTimeLeft('about 1 month left').hoursLeft, 720);
  assert.equal(parseTimeLeft('about 2 months left').hoursLeft, 1440);
  assert.equal(parseTimeLeft('less than 1 hour left').hoursLeft, 0.5);
  assert.equal(parseTimeLeft('about 1 hour left').hoursLeft, 1);
  assert.equal(parseTimeLeft('2 weeks left').hoursLeft, 336);
  assert.equal(parseTimeLeft('30 minutes left').hoursLeft, 0.5);
  assert.equal(parseTimeLeft('Upcoming').hoursLeft, null);
  assert.equal(parseTimeLeft('').hoursLeft, null);
  assert.equal(parseTimeLeft('soon').hoursLeft, null);
  assert.equal(parseTimeLeft('  about 4 hours left  ').label, 'about 4 hours left');
  assert.equal(parseTimeLeft('Upcoming').label, 'Upcoming');
});

test('parsePrizeAmount reads Devpost HTML prize strings', () => {
  assert.equal(parsePrizeAmount('$<span data-currency-value>120,000</span>'), 120000);
  assert.equal(parsePrizeAmount('$<span data-currency-value>1,500.50</span> in cash'), 1500.5);
  assert.equal(parsePrizeAmount('$250'), 250);
  assert.equal(parsePrizeAmount('<span>$5,000</span>'), 5000);
  assert.equal(parsePrizeAmount('0'), null);
  assert.equal(parsePrizeAmount('No prizes listed'), null);
  assert.equal(parsePrizeAmount(''), null);
  assert.equal(parsePrizeAmount(null), null);
  assert.equal(parsePrizeAmount(undefined), null);
});

test('normalizeHackathon detects online, hybrid and in-person venues', () => {
  const online = normalizeHackathon(rawItem());
  assert.equal(online.isOnline, true);
  assert.equal(online.title, 'Sample Hackathon');
  assert.equal(online.hoursLeft, 240);
  assert.equal(online.prizeAmount, 5000);
  assert.equal(online.hasCashPrize, true);
  assert.deepEqual(online.themes, ['Machine Learning/AI']);
  assert.equal(online.openState, 'open');
  assert.equal(online.inviteOnly, false);
  assert.equal('sessionId' in online, false);

  const hybrid = normalizeHackathon(
    rawItem({ displayed_location: { icon: 'pin', location: 'Santa Clara Convention Center + Online' } })
  );
  assert.equal(hybrid.isOnline, true);

  const inPerson = normalizeHackathon(
    rawItem({ displayed_location: { icon: 'pin', location: 'San Francisco, CA' } })
  );
  assert.equal(inPerson.isOnline, false);

  const globeNoText = normalizeHackathon(
    rawItem({ displayed_location: { icon: 'globe', location: '' } })
  );
  assert.equal(globeNoText.isOnline, true);

  const sparse = normalizeHackathon({});
  assert.equal(sparse.isOnline, false);
  assert.equal(sparse.openState, '');
  assert.equal(sparse.hoursLeft, null);
  assert.deepEqual(sparse.themes, []);
  assert.equal(sparse.prizeAmount, null);
  assert.equal(sparse.hasCashPrize, false);
  assert.equal(sparse.registrations, 0);
  assert.equal(sparse.inviteOnly, false);
  assert.equal('sessionId' in sparse, false);
});

test('dedupeById keeps the first occurrence and keeps id-less items', () => {
  const out = dedupeById([
    { id: 1, title: 'first' },
    { id: 2, title: 'second' },
    { id: 1, title: 'duplicate' },
    { title: 'no id' },
    { id: 2, title: 'dup2' }
  ]);
  assert.deepEqual(
    out.map((x) => x.title),
    ['first', 'second', 'no id']
  );
});

test('rankHackathons excludes unusable hackathons and ranks the rest', () => {
  const base = normalizeHackathon(rawItem({ id: 100, title: 'Codegeist 2026' }));
  const items = [
    base,
    normalizeHackathon(
      rawItem({
        id: 101,
        title: 'Education Builders',
        time_left_to_submission: '27 days left',
        prize_amount: '',
        prizes_counts: { cash: 0, other: 0 },
        registrations_count: 500,
        organization_name: 'Edu Org',
        themes: [{ id: 1, name: 'Education' }]
      })
    ),
    normalizeHackathon(
      rawItem({ id: 102, displayed_location: { icon: 'pin', location: 'New York, NY' } })
    ),
    normalizeHackathon(rawItem({ id: 103, title: 'Invite Only', invite_only: true })),
    normalizeHackathon(rawItem({ id: 104, title: 'Almost Over', time_left_to_submission: '5 hours left' })),
    normalizeHackathon(rawItem({ id: 105, title: 'Ended', open_state: 'ended' })),
    normalizeHackathon(rawItem({ id: 106, title: 'Tight Window', time_left_to_submission: '36 hours left' })),
    normalizeHackathon(
      rawItem({
        id: 107,
        title: 'Date Unknown',
        time_left_to_submission: 'Upcoming',
        prize_amount: '',
        prizes_counts: { cash: 0, other: 0 },
        registrations_count: 400,
        themes: []
      })
    )
  ];

  const ranked = rankHackathons(items, { limit: 50 });
  const ids = ranked.map((h) => h.id);
  assert.ok(!ids.includes(102), 'in-person hackathon excluded');
  assert.ok(!ids.includes(103), 'invite-only hackathon excluded');
  assert.ok(!ids.includes(104), 'hackathon under 24h left excluded');
  assert.ok(!ids.includes(105), 'non-open hackathon excluded');
  assert.ok(ids.includes(100) && ids.includes(101) && ids.includes(106) && ids.includes(107));
  assert.equal(ranked[0].id, 100);
  assert.deepEqual(
    ranked.map((h) => h.rank),
    ranked.map((_, i) => i + 1)
  );
  assert.equal(ranked[0].reasons.includes('Online'), true);
  assert.equal(ranked[0].reasons.includes('10 days left'), true);
  assert.equal(ranked[0].reasons.includes('Cash prize'), true);
  // Inputs must not be mutated.
  assert.equal(items[0].score, undefined);
  assert.equal(items[0].rank, undefined);

  // Keyword boosts matching hackathons and adds a reason.
  const noKw = rankHackathons(items, { limit: 50 });
  const withKw = rankHackathons(items, { keywords: ['education'], limit: 50 });
  const before = noKw.find((h) => h.id === 101);
  const after = withKw.find((h) => h.id === 101);
  assert.equal(Math.round((after.score - before.score) * 10) / 10, 8);
  assert.equal(after.reasons.includes('Keyword match'), true);
  assert.ok(after.score > before.score);
  assert.equal(before.reasons.includes('Keyword match'), false);
  // A keyword never lowers another hackathon's score.
  const codegeistBefore = noKw.find((h) => h.id === 100).score;
  const codegeistAfter = withKw.find((h) => h.id === 100).score;
  assert.equal(codegeistBefore, codegeistAfter);

  // Limit is applied after ranking, so ranks stay dense from 1.
  const limited = rankHackathons(items, { limit: 2 });
  assert.equal(limited.length, 2);
  assert.deepEqual(
    limited.map((h) => h.rank),
    [1, 2]
  );
  // A smaller limit must not change who is first.
  assert.equal(limited[0].id, ranked[0].id);
});

test('scoreHackathon caps keyword bonus at 20 and excludes hours only via ranking', () => {
  const education = normalizeHackathon(
    rawItem({
      id: 201,
      title: 'AI Education Challenge',
      organization_name: 'Edu AI Org',
      themes: [{ id: 1, name: 'Education' }, { id: 2, name: 'AI' }],
      time_left_to_submission: '10 days left'
    })
  );
  const plain = { ...education, title: 'Generic Challenge', organization_name: 'Neutral', themes: [] };
  const base = scoreHackathon(plain, { keywords: [] });
  const boosted = scoreHackathon(education, { keywords: ['ai education'] });
  assert.ok(boosted - base > 0);
  assert.ok(boosted - base <= 20);
  // The keyword bonus for 'ai education' matches phrase + ai + education (24), capped at 20.
  assert.equal(Math.round((boosted - base) * 10) / 10, 20);

  // Same project data gives the same score every time.
  assert.equal(scoreHackathon(education, { keywords: ['ai education'] }), boosted);
});

function fakeFetchFromPages(pages, calls) {
  return async (url, init) => {
    if (calls) calls.push({ url, init });
    const match = /[?&]page=(\d+)/.exec(url);
    const page = match ? Number(match[1]) : 1;
    if (!pages[page]) {
      return { ok: false, status: 503, text: async () => 'unavailable' };
    }
    return { ok: true, status: 200, text: async () => JSON.stringify(pages[page]) };
  };
}

test('fetchDevpostPage retries, falls back to the text reader, and reports failures', async () => {
  const calls = [];
  const okPage = { hackathons: [rawItem()], meta: { total_count: 1, per_page: 9 } };
  const failing = async (url, init) => {
    calls.push({ url, init });
    if (url.startsWith('https://r.jina.ai/')) {
      return {
        ok: true,
        status: 200,
        text: async () => 'Title: Devpost\n\nMarkdown Content:\n' + JSON.stringify(okPage)
      };
    }
    return { ok: false, status: 403, text: async () => 'Just a moment' };
  };
  const data = await fetchDevpostPage(2, { fetchImpl: failing, retries: 0 });
  assert.equal(data.hackathons.length, 1);
  assert.equal(calls.length, 2);
  assert.match(calls[0].url, /status%5B%5D=open&page=2/);
  assert.match(calls[0].init.headers['User-Agent'], /Mozilla/);
  assert.match(calls[1].url, /^https:\/\/r\.jina\.ai\/https:\/\/devpost\.com\/api\/hackathons/);

  const alwaysBad = async () => ({ ok: false, status: 500, text: async () => 'boom' });
  await assert.rejects(
    () => fetchDevpostPage(1, { fetchImpl: alwaysBad, retries: 0 }),
    /Could not fetch Devpost open hackathons page 1/
  );
  await assert.rejects(() => fetchDevpostPage(0, { fetchImpl: alwaysBad }), /Invalid Devpost page/);
});

test('runSearch fetches every page in order, dedupes and ranks', async () => {
  const page1 = {
    hackathons: [
      rawItem({ id: 1, title: 'Alpha Open', featured: true }),
      rawItem({ id: 2, title: 'Beta Online', prize_amount: '', prizes_counts: { cash: 0, other: 0 } }),
      rawItem({ id: 3, title: 'Gamma Online' }),
      rawItem({ id: 4, title: 'In Person Only', displayed_location: { icon: 'pin', location: 'Austin, TX' } }),
      rawItem({ id: 5, title: 'Invite Only Event', invite_only: true }),
      rawItem({ id: 6, title: 'Hours Left', time_left_to_submission: '6 hours left' }),
      rawItem({ id: 7, title: 'Delta Online' }),
      rawItem({ id: 8, title: 'Epsilon Online' }),
      rawItem({ id: 9, title: 'Zeta Online' })
    ],
    meta: { total_count: 22, per_page: 9, fuzzy: false }
  };
  const page2 = {
    hackathons: [
      rawItem({ id: 10, title: 'Eta Online' }),
      rawItem({ id: 11, title: 'Theta Online' }),
      rawItem({ id: 12, title: 'Iota Online' }),
      rawItem({ id: 13, title: 'Kappa Online' }),
      rawItem({ id: 14, title: 'Lambda Online' }),
      rawItem({ id: 15, title: 'Mu Online' }),
      rawItem({ id: 16, title: 'Nu Online' }),
      rawItem({ id: 17, title: 'Xi Online' }),
      rawItem({ id: 1, title: 'Alpha Open Duplicate' })
    ],
    meta: { total_count: 22, per_page: 9, fuzzy: false }
  };
  const page3 = {
    hackathons: [
      rawItem({ id: 18, title: 'Omicron Online' }),
      rawItem({ id: 19, title: 'Pi Online' }),
      rawItem({ id: 20, title: 'Rho Online' }),
      rawItem({
        id: 21,
        title: 'Sigma Education',
        themes: [{ id: 1, name: 'Education' }],
        time_left_to_submission: '4 days left'
      })
    ],
    meta: { total_count: 22, per_page: 9, fuzzy: false }
  };

  const calls = [];
  const events = [];
  const result = await runSearch({
    keywords: ['education'],
    fetchImpl: fakeFetchFromPages({ 1: page1, 2: page2, 3: page3 }, calls),
    onEvent: (e) => events.push(e)
  });

  // 3 pages total (22 / 9 -> 3), fetched in order: 1, 2, 3.
  assert.equal(result.totalPages, 3);
  assert.equal(result.pagesFetched, 3);
  assert.equal(result.totalCount, 22);
  assert.equal(result.sessions, undefined);

  // Page 1 fetched once (not twice), pages 2 and 3 fetched once each.
  const fetchedPages = calls
    .filter((c) => c.url.startsWith('https://devpost.com/'))
    .map((c) => Number(/page=(\d+)/.exec(c.url)[1]));
  assert.deepEqual(fetchedPages, [1, 2, 3]);

  // 9 + 9 + 4 raw items, one duplicate (id 1) -> 21 unique.
  assert.equal(result.totalFetched, 21);
  // Excluded: id 4 (in person), 5 (invite only), 6 (<24h). 21 - 3 = 18 eligible.
  assert.equal(result.eligibleCount, 18);
  assert.equal(result.candidates.length, 18);
  const ids = result.candidates.map((c) => c.id);
  assert.ok(!ids.includes(4) && !ids.includes(5) && !ids.includes(6));
  assert.equal(ids.filter((id) => id === 1).length, 1);
  assert.equal(result.candidates.find((c) => c.id === 1).title, 'Alpha Open');

  // Best pick is open, online, and has >24h left.
  assert.ok(result.best);
  assert.equal(result.best.isOnline, true);
  assert.equal(result.best.openState, 'open');
  assert.ok(result.best.hoursLeft >= 24);
  assert.equal(result.best.rank, 1);
  assert.deepEqual(
    result.candidates.map((c) => c.rank),
    result.candidates.map((_, i) => i + 1)
  );
  // The education hackathon is boosted by the keyword and marks the reason.
  assert.equal(result.candidates.find((c) => c.id === 21).reasons.includes('Keyword match'), true);
  assert.equal(result.best.score >= result.candidates[1].score, true);
  assert.deepEqual(result.keywords, ['education']);
  assert.deepEqual(result.errors, []);
  assert.ok(result.durationMs >= 0);

  // Event stream covers the whole run, page by page.
  assert.equal(events[0].type, 'search-start');
  assert.equal(events[0].totalPages, 3);
  assert.equal(events[0].totalCount, 22);
  const pageEvents = events.filter((e) => e.type === 'search-page');
  assert.deepEqual(
    pageEvents.map((e) => e.page),
    [1, 2, 3]
  );
  assert.deepEqual(
    pageEvents.map((e) => e.found),
    [9, 9, 4]
  );
  assert.deepEqual(
    pageEvents.map((e) => e.pagesFetched),
    [1, 2, 3]
  );
  assert.equal(events.filter((e) => e.type === 'search-error').length, 0);
  const done = events[events.length - 1];
  assert.equal(done.type, 'search-done');
  assert.equal(done.totalFetched, 21);
  assert.equal(done.eligible, 18);
  assert.equal(done.best.id, result.best.id);
});

test('runSearch skips a failed page and keeps going', async () => {
  const page1 = {
    hackathons: [rawItem({ id: 301, title: 'Alpha' }), rawItem({ id: 302, title: 'Beta' })],
    meta: { total_count: 30, per_page: 9, fuzzy: false }
  };
  const page3 = {
    hackathons: [rawItem({ id: 303, title: 'Gamma' })],
    meta: { total_count: 30, per_page: 9, fuzzy: false }
  };
  const page4 = {
    hackathons: [rawItem({ id: 304, title: 'Delta' })],
    meta: { total_count: 30, per_page: 9, fuzzy: false }
  };
  // 30 / 9 -> 4 pages. Make page 2 fail.
  const flakyFetch = async (url) => {
    const page = Number(/page=(\d+)/.exec(url)[1]);
    if (page === 1) return { ok: true, status: 200, text: async () => JSON.stringify(page1) };
    if (page === 3) return { ok: true, status: 200, text: async () => JSON.stringify(page3) };
    if (page === 4) return { ok: true, status: 200, text: async () => JSON.stringify(page4) };
    return { ok: false, status: 500, text: async () => 'nope' };
  };
  const events = [];
  const result = await runSearch({
    keywords: [],
    fetchImpl: flakyFetch,
    retries: 0,
    onEvent: (e) => events.push(e)
  });
  assert.equal(result.totalPages, 4);
  assert.equal(result.pagesFetched, 3);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].page, 2);
  assert.ok(result.errors[0].message);
  assert.equal(result.totalFetched, 4);
  assert.equal(result.eligibleCount, 4);
  assert.equal(result.best.title, 'Alpha');
  assert.equal(events.filter((e) => e.type === 'search-error').length, 1);
  assert.deepEqual(
    events.filter((e) => e.type === 'search-page').map((e) => e.page),
    [1, 3, 4]
  );
  assert.equal(events[events.length - 1].type, 'search-done');
});

test('runSearch throws when page 1 cannot be fetched', async () => {
  const alwaysDown = async () => ({ ok: false, status: 503, text: async () => 'down' });
  await assert.rejects(
    () => runSearch({ fetchImpl: alwaysDown, retries: 0 }),
    /Could not fetch Devpost open hackathons page 1/
  );
});
