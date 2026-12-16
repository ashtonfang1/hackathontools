#!/usr/bin/env node
/**
 * scripts/devlog-server.js
 * Local CLI-visible DevLogs server. Two-way live sync between browser form
 * and ./workspace/devlog.json + ./workspace/DEVPOST.md, plus a top alert banner
 * showing whether live ceremony/judging attendance is required for rewards.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.DEVLOG_PORT || 3456;
const WORKSPACE = path.resolve(__dirname, '..', 'workspace');
const JSON_PATH = path.join(WORKSPACE, 'devlog.json');
const MD_PATH = path.join(WORKSPACE, 'DEVPOST.md');
const ALERT_PATH = path.join(WORKSPACE, 'hackathon-intel', 'attendance-alert.json');

function toStoryMarkdown(d) {
  return [
    '## Inspiration',
    d.inspiration || '_Explain the real-world problem and prize track motivation._',
    '',
    '## What it does',
    d.whatItDoes || '_Summarize core user-facing capabilities._',
    '',
    '## How we built it',
    d.howWeBuiltIt || '_Detail frontend, backend, AI models, and sponsor APIs._',
    '',
    '## Challenges we ran into',
    d.challenges || '_Share concrete engineering hurdles and how you solved them._',
    '',
    "## Accomplishments that we're proud of",
    d.accomplishments || '_Highlight working end-to-end features and benchmarks._',
    '',
    '## What we learned',
    d.learned || '_Key technical and domain insights._',
    '',
    `## What's next for ${d.title || 'our project'}`,
    d.whatsNext || '_Post-hackathon roadmap._'
  ].join('\n').trim() + '\n';
}

function readData() {
  fs.mkdirSync(WORKSPACE, { recursive: true });
  if (!fs.existsSync(JSON_PATH)) {
    fs.writeFileSync(JSON_PATH, JSON.stringify({ title: '', tagline: '', builtWith: [], prizeTracks: [] }, null, 2));
  }
  return JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
}

function readAttendanceAlert() {
  if (!fs.existsSync(ALERT_PATH)) return null;
  try {
    return JSON.parse(fs.readFileSync(ALERT_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function writeData(partial) {
  const current = readData();
  const merged = { ...current, ...partial };
  for (const arrKey of ['builtWith', 'prizeTracks', 'teammateEmails']) {
    if (typeof merged[arrKey] === 'string') {
      merged[arrKey] = merged[arrKey].split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  fs.writeFileSync(JSON_PATH, JSON.stringify(merged, null, 2), 'utf8');
  fs.writeFileSync(MD_PATH, toStoryMarkdown(merged), 'utf8');
  return merged;
}

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>hackathontools :: Local DevLogs</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, sans-serif; background: #090d16; color: #e2e8f0; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 12px 20px; background: #111827; border-bottom: 1px solid #1f2937; }
  header h1 { margin: 0; font-size: 16px; color: #a855f7; }
  .meta { font-size: 12px; color: #94a3b8; }
  #alertBanner { display: none; padding: 10px 20px; font-size: 13px; border-bottom: 1px solid #1f2937; line-height: 1.45; }
  #alertBanner.red { display: block; background: #450a0a; color: #fecaca; border-color: #991b1b; }
  #alertBanner.yellow { display: block; background: #422006; color: #fef08a; border-color: #854d0e; }
  #alertBanner.green { display: block; background: #052e16; color: #bbf7d0; border-color: #166534; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; height: calc(100vh - 95px); }
  .pane { padding: 18px; overflow-y: auto; }
  .pane.right { background: #060911; border-left: 1px solid #1f2937; }
  label { display: block; font-size: 12px; font-weight: 600; margin: 12px 0 4px; color: #cbd5e1; }
  input, textarea { width: 100%; padding: 9px; border-radius: 6px; border: 1px solid #334155; background: #111827; color: #f8fafc; font-size: 13px; }
  textarea { min-height: 76px; resize: vertical; }
  button { background: #7c3aed; color: white; border: none; padding: 8px 14px; border-radius: 6px; cursor: pointer; font-weight: 600; }
  pre { white-space: pre-wrap; background: #0f172a; padding: 16px; border-radius: 8px; border: 1px solid #1e293b; font-size: 13px; line-height: 1.55; }
</style>
</head>
<body>
<header>
  <h1>hackathontools :: Local DevLogs (CLI-Synced)</h1>
  <span id="status" class="meta">Synced with workspace/devlog.json &amp; workspace/DEVPOST.md</span>
</header>
<div id="alertBanner"></div>
<div class="grid">
  <div class="pane">
    <label>Hackathon URL</label><input id="hackathonUrl" />
    <label>Project Name</label><input id="title" maxlength="60" />
    <label>Tagline / Elevator Pitch (Max 100 chars)</label><input id="tagline" maxlength="100" />
    <label>Live Demo URL</label><input id="demoUrl" />
    <label>Repository URL (GitLab by default)</label><input id="repoUrl" />
    <label>YouTube / Vimeo Demo Video URL</label><input id="videoUrl" />
    <label>Built With Tags (comma-separated, max 25)</label><input id="builtWith" />
    <label>Target Prize Tracks (comma-separated)</label><input id="prizeTracks" />
    <label>1. Inspiration</label><textarea id="inspiration"></textarea>
    <label>2. What it does</label><textarea id="whatItDoes"></textarea>
    <label>3. How we built it</label><textarea id="howWeBuiltIt"></textarea>
    <label>4. Challenges we ran into</label><textarea id="challenges"></textarea>
    <label>5. Accomplishments that we're proud of</label><textarea id="accomplishments"></textarea>
    <label>6. What we learned</label><textarea id="learned"></textarea>
    <label>7. What's next</label><textarea id="whatsNext"></textarea>
  </div>
  <div class="pane right">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <span class="meta">Devpost Story Markdown Preview</span>
      <button id="copyBtn">Copy Story Markdown</button>
    </div>
    <pre id="preview"></pre>
  </div>
</div>
<script>
  const FIELDS = ['hackathonUrl','title','tagline','demoUrl','repoUrl','videoUrl','builtWith','prizeTracks','inspiration','whatItDoes','howWeBuiltIt','challenges','accomplishments','learned','whatsNext'];
  let lastMtime = 0, timer = null;
  function renderAlert(alert) {
    const el = document.getElementById('alertBanner');
    if (!alert) { el.className = ''; el.style.display = 'none'; return; }
    const cls = alert.overallVerdict === 'ACTION_REQUIRED_LIVE' ? 'red'
      : alert.overallVerdict === 'CONDITIONAL_CHECKPOINTS' ? 'yellow' : 'green';
    el.className = cls;
    el.style.display = 'block';
    const r = alert.requirements || {};
    el.innerHTML = '<strong>' + alert.verdictEmoji + ' ' + alert.verdictHeadline + '</strong><br/>' +
      'Awards Ceremony: <b>' + (r.awardsCeremony ? r.awardsCeremony.status : 'N/A') + '</b> &bull; ' +
      'Live Judging: <b>' + (r.liveJudgingOrPitch ? r.liveJudgingOrPitch.status : 'N/A') + '</b> &bull; ' +
      'In-Person: <b>' + (r.inPersonAttendance ? r.inPersonAttendance.status : 'N/A') + '</b> &bull; ' +
      'Discord/Forms: <b>' + (r.externalPortalsAndCheckins ? r.externalPortalsAndCheckins.status : 'N/A') + '</b>';
  }
  function render(payload) {
    const d = payload.data;
    FIELDS.forEach((k) => {
      const el = document.getElementById(k);
      const val = Array.isArray(d[k]) ? d[k].join(', ') : (d[k] || '');
      if (document.activeElement !== el) el.value = val;
    });
    document.getElementById('preview').textContent = payload.markdown;
    renderAlert(payload.attendanceAlert);
    lastMtime = payload.mtimeMs;
  }
  function pull(force) {
    fetch('/api/devlog').then(r => r.json()).then(p => { if (force || p.mtimeMs > lastMtime) render(p); });
  }
  function save() {
    const body = {};
    FIELDS.forEach(k => body[k] = document.getElementById(k).value);
    fetch('/api/devlog', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) })
      .then(r => r.json()).then(render);
  }
  FIELDS.forEach(k => document.getElementById(k).addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(save, 250); }));
  document.getElementById('copyBtn').onclick = () => navigator.clipboard.writeText(document.getElementById('preview').textContent);
  pull(true);
  setInterval(() => pull(false), 1500);
</script>
</body>
</html>`;

writeData({});

http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(HTML);
  }
  if (req.method === 'GET' && req.url === '/api/devlog') {
    const data = readData();
    const markdown = toStoryMarkdown(data);
    fs.writeFileSync(MD_PATH, markdown, 'utf8');
    const mtimeMs = fs.statSync(JSON_PATH).mtimeMs;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ data, markdown, mtimeMs, attendanceAlert: readAttendanceAlert() }));
  }
  if (req.method === 'POST' && req.url === '/api/devlog') {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      const data = writeData(JSON.parse(raw || '{}'));
      const mtimeMs = fs.statSync(JSON_PATH).mtimeMs;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ data, markdown: toStoryMarkdown(data), mtimeMs, attendanceAlert: readAttendanceAlert() }));
    });
    return;
  }
  res.writeHead(404);
  res.end('Not found');
}).listen(PORT, () => {
  console.log(`Local DevLogs running at http://localhost:${PORT}`);
});
