#!/usr/bin/env node
'use strict';

// Writes .mcp.json for the current checkout so local paths are always correct.
// Usage: node scripts/setup-mcp.js [--with-postgres]
// With --with-postgres, adds Postgres MCP Pro using ${DATABASE_URI} from your
// environment. Never put a database URL in this file or pass it as an argument.

const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const withPostgres = process.argv.includes('--with-postgres');

// Prefer an absolute path for user-installed CLIs so GUI MCP clients that do
// not include ~/.local/bin on PATH can still start them. On macOS, pip --user
// puts scripts in ~/Library/Python/X.Y/bin, so check those folders too.
function resolveCommand(name) {
  const home = os.homedir();
  const candidates = [path.join(home, '.local', 'bin', name)];
  if (process.platform === 'darwin') {
    const pyRoot = path.join(home, 'Library', 'Python');
    if (fs.existsSync(pyRoot)) {
      for (const version of fs.readdirSync(pyRoot).sort().reverse()) {
        candidates.push(path.join(pyRoot, version, 'bin', name));
      }
    }
  }
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return name;
}

function buildConfig() {
  const servers = {
    playwright: {
      command: 'npx',
      args: ['-y', '@playwright/mcp@latest', '--isolated'],
    },
    'chrome-devtools': {
      command: 'npx',
      args: ['-y', 'chrome-devtools-mcp@latest', '--isolated', '--no-usage-statistics'],
    },
    context7: {
      command: 'npx',
      args: ['-y', '@upstash/context7-mcp'],
    },
    github: {
      type: 'http',
      url: 'https://api.githubcopilot.com/mcp/',
    },
    supabase: {
      type: 'http',
      url: 'https://mcp.supabase.com/mcp?read_only=true',
    },
    filesystem: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-filesystem', ROOT],
    },
    fetch: {
      command: 'uvx',
      args: ['mcp-server-fetch'],
    },
    git: {
      command: 'uvx',
      args: ['mcp-server-git', '--repository', ROOT],
    },
    memory: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-memory'],
      env: {
        MEMORY_FILE_PATH: path.join(ROOT, 'workspace', 'memory.jsonl'),
      },
    },
    'sequential-thinking': {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-sequential-thinking'],
    },
    obs: {
      // xDarkzx/OBS_MCP: 148 OBS WebSocket v5 tools, including the one-call mic
      // cleanup chain. PyPI obs-mcp 0.2.0 needs mcp<2 (FastMCP was removed in mcp 2).
      command: 'uvx',
      args: ['--from', 'obs-mcp==0.2.0', '--with', 'mcp<2', 'obs-mcp'],
      env: {
        OBS_HOST: 'localhost',
        OBS_PORT: '4455',
        OBS_PASSWORD: '${OBS_PASSWORD:-}',
      },
    },
    ffmpeg: {
      command: 'npx',
      args: ['-y', '@ash_j1997/ffmpeg-mcp-server@latest'],
    },
    'ffmpeg-lite': {
      // video-creator/ffmpeg-mcp: lightweight FFmpeg MCP. Pinned commit; needs mcp<2.
      command: 'uvx',
      args: [
        '--from', 'git+https://github.com/video-creator/ffmpeg-mcp.git@c2a9ab70fc82cc0b27dd31280968217f63036265',
        '--with', 'mcp<2',
        'ffmpeg-mcp',
      ],
    },
    remotion: {
      // rohit050713/remotionMcpServer, built into vendor/ by bootstrap.sh.
      command: 'node',
      args: [path.join(ROOT, 'vendor', 'remotion-mcp-server', 'dist', 'index.js')],
    },
    youtube: {
      // pauling-ai/youtube-mcp-server (youtube-studio-mcp): 43 tools.
      // Its upload tool defaults to private, so rules require privacy_status="unlisted".
      command: resolveCommand('youtube-studio-mcp'),
      env: {
        YOUTUBE_MCP_CLIENT_SECRET: path.join(ROOT, '.secrets', 'client_secret.json'),
      },
    },
    'context-mode': {
      // mksglu/context-mode MCP server. Full hook integration needs a supported CLI
      // (run: context-mode setup --agents <id>).
      command: resolveCommand('context-mode'),
      args: ['server', '--agent', 'claude-code'],
    },
  };

  const clientSecrets = path.join(ROOT, '.secrets', 'client_secret.json');
  if (fs.existsSync(clientSecrets)) {
    // anwerj/youtube-uploader-mcp: direct upload + update_video (thumbnail, captions).
    // It exits at startup when the OAuth client JSON is missing, so it is only
    // added once .secrets/client_secret.json exists.
    fs.mkdirSync(path.join(ROOT, '.secrets', 'youtube-uploader'), { recursive: true });
    servers['youtube-uploader'] = {
      command: resolveCommand('youtube-uploader-mcp'),
      args: [
        '-client_secret_file', clientSecrets,
        '-working_dir', path.join(ROOT, '.secrets', 'youtube-uploader'),
      ],
    };
  }

  if (withPostgres) {
    // Single source of truth: mcp/postgres.example.json. It installs
    // Postgres MCP Pro from a pinned GitHub commit because PyPI 0.3.0 pins a
    // pglast version that does not exist and allows a breaking mcp 2.x.
    const examplePath = path.join(ROOT, 'mcp', 'postgres.example.json');
    const example = JSON.parse(fs.readFileSync(examplePath, 'utf8'));
    servers.postgres = example.mcpServers.postgres;
  }

  return { mcpServers: servers };
}

function main() {
  const config = buildConfig();
  fs.mkdirSync(path.join(ROOT, 'workspace'), { recursive: true });
  const configPath = path.join(ROOT, '.mcp.json');
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');

  const names = Object.keys(config.mcpServers);
  console.log(`Wrote ${path.relative(ROOT, configPath)} with ${names.length} MCP servers:`);
  console.log(`  ${names.join(', ')}`);
  console.log(`Filesystem and Git are scoped to: ${ROOT}`);
  console.log(`Memory graph file: ${path.join(ROOT, 'workspace', 'memory.jsonl')}`);
  if (withPostgres) {
    console.log('Postgres MCP Pro added. Set DATABASE_URI in the environment that launches your MCP client.');
  } else {
    console.log('Postgres MCP Pro is not included. Use "node scripts/setup-mcp.js --with-postgres" with DATABASE_URI set in your client environment.');
  }
  if (!Object.prototype.hasOwnProperty.call(config.mcpServers, 'youtube-uploader')) {
    console.log('youtube-uploader is installed but stays out of .mcp.json until .secrets/client_secret.json exists.');
    console.log('Add your Google OAuth desktop client JSON there, then rerun npm run setup:mcp.');
  }
  console.log('Next: npm run mcp:check');
}

main();
