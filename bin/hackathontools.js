#!/usr/bin/env node
/**
 * bin/hackathontools.js
 * Unified CLI entrypoint for hackathontools.
 */
const { execSync, spawnSync } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const run = (cmd) => execSync(cmd, { cwd: ROOT, stdio: 'inherit' });
// Run a Node script with an argument array (no shell), so user input is never interpreted.
const runNode = (script, args = []) => {
  const res = spawnSync(process.execPath, [path.join(ROOT, script), ...args], { cwd: ROOT, stdio: 'inherit' });
  if (res.error) throw res.error;
  if (res.status !== 0) process.exit(res.status === null ? 1 : res.status);
};

const [, , command, ...rest] = process.argv;

switch (command) {
  case 'setup':
    run('bash ./bootstrap.sh');
    break;
  case 'auth':
    run('node ./scripts/auth-login.js');
    break;
  case 'save-session':
    runNode('./scripts/save-session.js', rest);
    break;
  case 'scrape':
    run(`node ./scripts/1-scrape-devpost.js ${rest.join(' ')}`);
    break;
  case 'check':
    run('node ./scripts/check-attendance.js');
    break;
  case 'devlogs':
    run('node ./scripts/devlog-server.js');
    break;
  case 'work':
    runNode('./scripts/work-server.js');
    break;
  case 'search':
    runNode('./scripts/work-search.js', rest);
    break;
  case 'assets':
    run('node ./scripts/generate-assets.js');
    break;
  case 'video':
    run('node ./scripts/2-make-video.js');
    break;
  case 'upload-video':
    runNode('./scripts/3-upload-video.js', rest);
    break;
  case 'submit':
    run(`node ./scripts/4-submit-devpost.js ${rest.join(' ')}`);
    break;
  case 'ship':
    console.log('=== hackathontools :: Running Post-Build Ship Pipeline (Assets -> Video -> YouTube master -> Upload -> Devpost) ===');
    run('node ./scripts/check-attendance.js');
    run('node ./scripts/generate-assets.js');
    run('node ./scripts/2-make-video.js');
    run('node ./scripts/youtube-master.js workspace/media/demo-final.mp4 --height 1440');
    run('node ./scripts/3-upload-video.js');
    run(`node ./scripts/4-submit-devpost.js ${rest.join(' ')}`);
    break;
  case 'pipeline':
    if (rest[0]) run(`node ./scripts/1-scrape-devpost.js ${rest[0]}`);
    run('node ./scripts/check-attendance.js');
    run('node ./scripts/generate-assets.js');
    run('node ./scripts/2-make-video.js');
    run('node ./scripts/youtube-master.js workspace/media/demo-final.mp4 --height 1440');
    run('node ./scripts/3-upload-video.js');
    run('node ./scripts/4-submit-devpost.js --auto-submit');
    break;
  default:
    console.log(`hackathontools CLI
Commands:
  node ./bin/hackathontools.js setup                         Clone hackathonstarterkit, install skills & Playwright
  node ./bin/hackathontools.js auth                          One-time persistent login to Devpost & YouTube Studio (same computer)
  node ./bin/hackathontools.js save-session                  Log in on your desktop and save storage-state.json for cloud runs
  node ./bin/hackathontools.js scrape <devpost-url>          Scrape Overview, Rules, Dates, Resources & check attendance
  node ./bin/hackathontools.js check                         Re-run Reward & Event Attendance check (ceremony/live pitch/venue)
  node ./bin/hackathontools.js devlogs                       Start local CLI-synced DevLogs UI (localhost:3456)
  node ./bin/hackathontools.js work                          Start one-click Work UI: press Work to auto-search Devpost (localhost:3457)
  node ./bin/hackathontools.js search [keywords...]          Auto-search open Devpost hackathons one page at a time and print a ranked list
  node ./bin/hackathontools.js assets                        Generate 1200x800 (3:2) thumbnail & live app screenshots
  node ./bin/hackathontools.js video                         Build narrated MP4 demo video (edge-tts + Playwright + FFmpeg)
  node ./bin/hackathontools.js upload-video [--file <path>]  Upload MP4 to YouTube (Unlisted, not made for kids) & sync devlog.json
  node ./bin/hackathontools.js submit [--auto-submit]        Auto-create & submit full project on Devpost
  node ./bin/hackathontools.js ship [--auto-submit]          Run check + assets + video + YouTube master + upload-video + submit`);
}
