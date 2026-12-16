#!/usr/bin/env node
'use strict';

// Runs the local Remotion CLI with the shared runtime environment (PATH,
// Linux chrome-sysroot libraries, fontconfig) so the bundled Chrome Headless
// Shell can start in headless containers as well as on desktops.
// Usage: node scripts/remotion-run.js <remotion args...>
// Example: node scripts/remotion-run.js render video/index.ts TitleCard out.mp4
//          node scripts/remotion-run.js studio video/index.ts

require('./_runtime');

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const cli = path.join(ROOT, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');

if (!fs.existsSync(cli)) {
  console.error('Remotion CLI not found. Run: npm install');
  process.exit(1);
}

const result = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], {
  cwd: ROOT,
  stdio: 'inherit',
  env: process.env,
});

if (result.error) {
  console.error(`Could not run Remotion: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status === null ? 1 : result.status);
