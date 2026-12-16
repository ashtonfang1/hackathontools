#!/usr/bin/env node
'use strict';

// Smoke-tests every server in .mcp.json.
// - stdio servers: initialize + tools/list over JSON-RPC.
// - HTTP servers: one initialize POST. 401/403 means "reachable, needs sign-in".
// Usage: node scripts/mcp-smoke-test.js [server names...]

require('./_runtime');

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, '.mcp.json');
const PROTOCOL_VERSION = '2025-06-18';
const STDIO_TIMEOUT_MS = 150000;
const HTTP_TIMEOUT_MS = 20000;
const VAR_PATTERN = /\$\{([A-Za-z_][A-Za-z0-9_]*)(?::-([^}]*))?\}/g;

function expandVars(value) {
  if (typeof value !== 'string') return value;
  return value.replace(VAR_PATTERN, (_, name, fallback) => {
    const envValue = process.env[name];
    if (envValue !== undefined && envValue !== '') return envValue;
    return fallback !== undefined ? fallback : '';
  });
}

function missingVars(cfg) {
  const texts = [...(cfg.args || []), ...Object.values(cfg.env || {})].filter(
    (value) => typeof value === 'string'
  );
  const missing = new Set();
  for (const text of texts) {
    for (const match of text.matchAll(VAR_PATTERN)) {
      if (match[2] === undefined && process.env[match[1]] === undefined) missing.add(match[1]);
    }
  }
  return [...missing];
}

function killTree(child) {
  if (!child || child.exitCode !== null) return;
  const signal = (sig) => {
    try {
      if (process.platform !== 'win32') process.kill(-child.pid, sig);
      else child.kill(sig);
    } catch (_) {
      // Process already exited.
    }
  };
  signal('SIGTERM');
  const timer = setTimeout(() => signal('SIGKILL'), 1500);
  timer.unref();
}

function testStdio(name, cfg, timeoutMs) {
  return new Promise((resolve, reject) => {
    if (!cfg.command) {
      reject(new Error('stdio server needs a command'));
      return;
    }

    const child = spawn(cfg.command, (cfg.args || []).map(expandVars), {
      cwd: ROOT,
      env: {
        ...process.env,
        ...Object.fromEntries(Object.entries(cfg.env || {}).map(([key, value]) => [key, expandVars(value)])),
      },
      stdio: ['pipe', 'pipe', 'pipe'],
      detached: process.platform !== 'win32',
    });

    let stderr = '';
    let settled = false;
    let serverInfo = {};
    let protocol = null;

    const finish = (err, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      rl.close();
      killTree(child);
      if (err) reject(err);
      else resolve(value);
    };

    const timer = setTimeout(() => {
      const tail = stderr ? `: ${stderr.slice(-300)}` : '';
      finish(new Error(`timed out after ${timeoutMs}ms${tail}`));
    }, timeoutMs);

    child.on('error', (err) => finish(err));
    child.on('exit', (code, signal) => {
      if (settled) return;
      const detail = stderr ? `: ${stderr.slice(-400)}` : '';
      finish(new Error(`exited early (code ${code}${signal ? `, signal ${signal}` : ''})${detail}`));
    });
    child.stderr.on('data', (chunk) => {
      stderr = (stderr + chunk.toString()).slice(-2000);
    });

    const rl = readline.createInterface({ input: child.stdout });
    const send = (message) => {
      try {
        child.stdin.write(JSON.stringify(message) + '\n');
      } catch (err) {
        finish(err);
      }
    };

    rl.on('line', (line) => {
      const text = line.trim();
      if (!text.startsWith('{')) return;
      let message;
      try {
        message = JSON.parse(text);
      } catch (_) {
        return;
      }

      if (message.id === 1) {
        if (message.error) {
          finish(new Error(`initialize failed: ${message.error.message || JSON.stringify(message.error)}`));
          return;
        }
        serverInfo = message.result?.serverInfo || {};
        protocol = message.result?.protocolVersion || null;
        send({ jsonrpc: '2.0', method: 'notifications/initialized' });
        send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
      } else if (message.id === 2) {
        if (message.error) {
          finish(new Error(`tools/list failed: ${message.error.message || JSON.stringify(message.error)}`));
          return;
        }
        const tools = Array.isArray(message.result?.tools)
          ? message.result.tools.map((tool) => tool.name)
          : [];
        finish(null, {
          server: serverInfo.name || name,
          version: serverInfo.version || '',
          protocol,
          tools,
        });
      }
    });

    send({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: {},
        clientInfo: { name: 'hackathontools-smoke', version: '1.0.0' },
      },
    });
  });
}

async function testHttp(name, cfg, timeoutMs) {
  const headers = {
    ...(cfg.headers || {}),
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
  };
  const response = await fetch(cfg.url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: {},
        clientInfo: { name: 'hackathontools-smoke', version: '1.0.0' },
      },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  // Drain the body so the connection closes cleanly.
  await response.text().catch(() => '');
  return {
    status: response.status,
    authRequired: response.status === 401 || response.status === 403,
  };
}

async function main() {
  if (!fs.existsSync(CONFIG_PATH)) {
    console.error('Missing .mcp.json. Run: npm run setup:mcp');
    process.exitCode = 1;
    return;
  }

  let config;
  try {
    config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  } catch (err) {
    console.error(`Cannot parse .mcp.json: ${err.message}`);
    process.exitCode = 1;
    return;
  }

  const servers = config.mcpServers || {};
  const only = process.argv.slice(2).filter((arg) => !arg.startsWith('-'));
  const names = Object.keys(servers).filter((name) => only.length === 0 || only.includes(name));
  if (names.length === 0) {
    console.error(only.length ? `No matching servers: ${only.join(', ')}` : 'No mcpServers in .mcp.json');
    process.exitCode = 1;
    return;
  }

  console.log(`Checking ${names.length} MCP server(s) from .mcp.json...`);
  const results = await Promise.all(names.map(async (name) => {
    const cfg = servers[name];
    const isHttp = cfg.type === 'http' || Boolean(cfg.url);
    const kind = isHttp ? 'http' : 'stdio';
    if (!isHttp) {
      const missing = missingVars(cfg);
      if (missing.length > 0) {
        return { name, kind, ok: false, error: `missing environment variable(s): ${missing.join(', ')}` };
      }
    }
    try {
      if (isHttp) {
        return { name, kind, ok: true, ...(await testHttp(name, cfg, HTTP_TIMEOUT_MS)) };
      }
      return { name, kind, ok: true, ...(await testStdio(name, cfg, STDIO_TIMEOUT_MS)) };
    } catch (err) {
      return { name, kind, ok: false, error: err.message };
    }
  }));

  let failed = 0;
  for (const result of results) {
    if (result.kind === 'stdio') {
      if (result.ok) {
        console.log(`PASS  ${result.name.padEnd(20)} ${String(result.tools.length).padStart(3)} tools  ${result.server} ${result.version}`.trimEnd());
      } else {
        failed += 1;
        console.log(`FAIL  ${result.name.padEnd(20)} ${result.error}`);
      }
    } else if (!result.ok) {
      failed += 1;
      console.log(`FAIL  ${result.name.padEnd(20)} ${result.error}`);
    } else {
      const ok = (result.status >= 200 && result.status < 300) || result.authRequired;
      if (!ok) failed += 1;
      const note = result.authRequired
        ? 'reachable, sign-in required (OAuth/PAT)'
        : ok ? 'reachable' : 'unexpected HTTP status';
      console.log(`${ok ? 'PASS' : 'FAIL'}  ${result.name.padEnd(20)} HTTP ${result.status}  ${note}`);
    }
  }

  if (failed > 0) {
    console.log(`\n${failed} MCP server check(s) failed.`);
    process.exitCode = 1;
  } else {
    console.log('\nAll configured MCP servers responded.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
