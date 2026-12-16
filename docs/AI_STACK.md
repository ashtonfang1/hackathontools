# AI agent stack: MCP servers, subagents, and skill packs

Installed and checked on December 16, 2026. Everything here is free and open source, or has a free tier.

## MCP servers

Project config: `.mcp.json` (standard `mcpServers` format, read by Claude Code and other MCP clients). It is generated per checkout and gitignored because it contains absolute local paths (repo root, memory file, command paths). Run `npm run setup:mcp` after cloning or moving the repo.

```bash
npm run setup:mcp     # regenerate .mcp.json for this checkout
npm run mcp:check     # initialize + tools/list on every local server; HTTP reachability check
```

`.mcp.json` contains 16 servers by default. `youtube-uploader` is a 17th server that is added automatically once `.secrets/client_secret.json` exists, because its binary exits at startup when that file is missing.

The program that launches your MCP client must find `npx`, `uvx`, `git`, `node`, `ffmpeg`, and `ffprobe` on its PATH. `npm run setup` installs `uv` and `uvx` with the official installer into `~/.local/bin` (GUI apps sometimes omit that folder from PATH). `setup-mcp.js` resolves `youtube-studio-mcp` and `context-mode` to absolute paths under `~/.local/bin`, and on macOS also checks `~/Library/Python/*/bin` for pip user installs. Other clients that use the `mcpServers` format can import or copy `.mcp.json`; Freebuff uses its own connected apps settings and does not read `.mcp.json`.

| Server | How it runs | Tools | What it gives the agent | Auth and notes |
| --- | --- | --- | --- | --- |
| Playwright MCP (Microsoft) | `npx -y @playwright/mcp@latest --isolated` | 25 | Real browser sessions for UI tests and bug fixes | Local. Isolated profile, no sign-in. |
| Chrome DevTools MCP (Google) | `npx -y chrome-devtools-mcp@latest --isolated --no-usage-statistics` | 37 | Console errors, network requests, performance traces | Local. Telemetry off. |
| Context7 MCP (Upstash) | `npx -y @upstash/context7-mcp` | 2 | Current, version-specific library docs | Free tier. Optional API key for higher limits. |
| GitHub MCP | HTTP `https://api.githubcopilot.com/mcp/` | HTTP | Repos, issues, PRs, code search, Actions logs | OAuth or PAT. Returns HTTP 401 until you sign in. |
| Supabase MCP | HTTP `https://mcp.supabase.com/mcp?read_only=true` | HTTP | Inspect tables, read-only SQL, logs | OAuth sign-in. Add `&project_ref=YOUR_REF` to scope one project. |
| Filesystem | `npx -y @modelcontextprotocol/server-filesystem <repo root>` | 16 | Scoped local file access | Reads and writes only inside this repo. |
| Fetch | `uvx mcp-server-fetch` | 1 | Fetch a URL as Markdown | Local. |
| Git | `uvx mcp-server-git --repository <repo root>` | 14 | Local Git operations | Scoped to this repo. |
| Memory | `npx -y @modelcontextprotocol/server-memory` with `MEMORY_FILE_PATH=workspace/memory.jsonl` | 9 | Persistent knowledge-graph memory | Stored in `workspace/memory.jsonl`. |
| Sequential Thinking | `npx -y @modelcontextprotocol/server-sequential-thinking` | 1 | Structured step-by-step reasoning | Local. |
| OBS MCP (`xDarkzx/OBS_MCP`) | `uvx --from obs-mcp==0.2.0 --with mcp<2 obs-mcp` | 148 | Scenes, sources, audio mixer, filters, recording start/stop, streaming, diagnostics, one-call mic cleanup (Noise Gate, Noise Suppression, Compressor) | Needs OBS Studio desktop with WebSocket server v5 enabled (Tools > WebSocket Server Settings; default port 4455). Env: `OBS_HOST=localhost`, `OBS_PORT=4455`, `OBS_PASSWORD` (set it in your client environment). PyPI `obs-mcp` 0.2.0 needs `mcp<2`. Chosen over `royshil/obs-mcp` because it has the mic cleanup chain and 148 tools. |
| FFmpeg MCP (`Ashutos1997/ffmpeg-mcp-server`) | `npx -y @ash_j1997/ffmpeg-mcp-server@latest` | 24 | Typed FFmpeg/FFprobe tools: `trim_silence`, `normalize_audio`, `concat_media`, `extract_thumbnail`, `detect_scenes`, `dryRun`, GPU encoders, `check_delivery` | Needs local `ffmpeg` and `ffprobe`. No GPU in this workspace; CPU encoders work. |
| FFmpeg MCP Lite (`video-creator/ffmpeg-mcp`) | `uvx --from git+https://github.com/video-creator/ffmpeg-mcp.git@c2a9ab70fc82cc0b27dd31280968217f63036265 --with mcp<2 ffmpeg-mcp` | 8 | Lightweight clipping, stitching, overlays, local video search | Pinned git commit and `mcp<2` because PyPI `ffmpeg-mcp` 0.1.2 has no executable and `mcp` 2.x removed FastMCP. |
| Remotion MCP (`rohit050713/remotionMcpServer`) | `node vendor/remotion-mcp-server/dist/index.js` | 5 | Scaffolds Remotion projects, audio beat analysis (librosa), frame previews, headless MP4 renders, optional Gemini TTS | Built into `vendor/remotion-mcp-server` by `bootstrap.sh` (gitignored). Python audio libraries installed. `GEMINI_API_KEY` is optional; without it, TTS falls back to synthetic audio and is not tested here. |
| YouTube MCP Server (`pauling-ai/youtube-mcp-server`, pip `youtube-studio-mcp` 0.3.1) | `youtube-studio-mcp` (resolved to `~/.local/bin/youtube-studio-mcp`) | 43 | Publishing, playlists, comments, analytics, reporting, SEO, transcripts, client-side daily quota tracking | Needs `.secrets/client_secret.json` (`YOUTUBE_MCP_CLIENT_SECRET` is set to that path). Token is stored at `~/.youtube-mcp/token.json`. Broad OAuth scopes: `youtube`, `youtube.upload`, `youtube.force-ssl`, readonly, analytics. Its `youtube_upload_video` tool defaults to `private`, so always pass `privacy_status: "unlisted"`; it hard-codes not made for kids. |
| YouTube Uploader MCP (`anwerj/youtube-uploader-mcp` 0.3.2 binary) | `~/.local/bin/youtube-uploader-mcp -client_secret_file .secrets/client_secret.json -working_dir .secrets/youtube-uploader` | 8 | `upload_video`, `update_video` (thumbnail under 2 MB, subtitles, playlist, visibility, synthetic disclosure), `authenticate`, `accesstoken`, `channels`, `refreshtoken`, `list_videos`, `check_job_status` | Added to `.mcp.json` only when `.secrets/client_secret.json` exists. `upload_video` defaults to private, so always pass `status: "unlisted"` and `made_for_kids: false`. Never set Public or Private in `update_video`. |
| Context Mode (`mksglu/context-mode` 2.2.21) | `~/.local/bin/context-mode server --agent claude-code` | 9 | Sandboxed output search/index tools to keep large tool output out of the context window | npm installed under `~/.local`. Full hook and skill integration needs a supported CLI (`context-mode setup --agents <id>`); none of those CLIs is installed here, so setup was skipped. Source-available license (free, not OSI open source). Data stays in `~/.context-mode`. |
| Postgres MCP Pro (optional) | see below | - | Schema inspection and restricted SQL | Only added with `node scripts/setup-mcp.js --with-postgres` and `DATABASE_URI`. |

### Smoke test results (December 16, 2026)

`npm run mcp:check` passed on all 16 configured servers: 14 local stdio servers answered `initialize` + `tools/list` with 342 tools total, and `github` and `supabase` returned HTTP 401 (reachable, sign-in required). `youtube-uploader` was verified separately with a temporary dummy client secret in `/tmp`: it initialized and listed its 8 tools. No live OAuth, OBS, or YouTube upload calls were made.

### Postgres MCP Pro: install from GitHub, not PyPI

PyPI `postgres-mcp` 0.3.0 (crystaldba) has broken metadata: it pins `pglast==7.2.0`, which does not exist on PyPI (7.25 is current), and allows `mcp` 2.x, which crashes it. Plain `uvx postgres-mcp` either fails to resolve or falls back to the unrelated 0.1.0 package named "Postgres tuning tools", which has no access modes.

Upstream GitHub `main` at commit `03c9b31684c178dff0a4139811626411083cebf6` fixes both (`mcp[cli]>=1.25.0,<2.0`, `pglast>=7.20,<8`). `mcp/postgres.example.json` installs that commit; it resolves to postgres-mcp 0.3.0, mcp 1.30.0, pglast 7.25, pydantic 2.14.4, and its `--help` shows `--access-mode {unrestricted,restricted}`.

To add it without writing a secret into any file:

1. Set `DATABASE_URI` in the environment that starts your MCP client.
2. Run `node scripts/setup-mcp.js --with-postgres`, or merge `mcp/postgres.example.json` into `.mcp.json`.
3. Keep `--access-mode=restricted` (read-only SQL) unless you need writes. Never commit `DATABASE_URI`.
4. First start clones the repo and installs 65 Python packages with `uvx`. `mcp:check` expands `${DATABASE_URI}` from your shell and names the missing variable if it is unset.

Postgres MCP Pro was not run against a live database here because there is no `DATABASE_URI` in this workspace.

### Sign-in and secrets

- Remote MCP servers (GitHub, Supabase) use OAuth in your MCP client, or a token header kept in your client's secret store. Do not put tokens in `.mcp.json`, scripts, or chat.
- The two YouTube MCP servers and `npm run upload-video:api` all read `.secrets/client_secret.json` (gitignored). Tokens are cached under `.secrets/youtube-token.json`, `.secrets/youtube-uploader/`, or `~/.youtube-mcp/token.json`. Delete a token file to force a fresh sign-in.
- First `npx` or `uvx` call downloads the server package. `npm run setup` installs `uv` with the official installer, uses `uv tool install` for `edge-tts` and `youtube-studio-mcp` (both land in `~/.local/bin`), pip-installs the Google API and audio analysis libraries, installs the uploader binary and `context-mode`, and rebuilds the Remotion MCP server from a pinned commit.

## Engineering subagents and slash commands

### VoltAgent subagent pack (MIT)

`VoltAgent/awesome-claude-code-subagents`: 172 Markdown subagent definitions copied into `.claude/agents/`. Each file has YAML frontmatter (`name`, `description`, `tools`, `model`) and runs in its own context window in Claude Code and compatible CLIs.

Ten categories: core development, language specialists, infrastructure, quality and security, data and AI, developer experience, specialized domains, business and product, meta and orchestration, research and analysis. Examples: `api-designer`, `frontend-developer`, `fullstack-developer`, `ui-designer`, `auth-integration-engineer`, `backend-developer`, `security-auditor`, `test-automator`, `code-reviewer`, `technical-writer`.

- Claude Code reads project agents from `.claude/agents/` automatically. The Freebuff chat uses its own built-in subagent types and cannot load `.claude/agents/`; use the files in Claude Code, or copy the relevant role prompt into a subagent task elsewhere.
- Source: https://github.com/VoltAgent/awesome-claude-code-subagents

### Slash-style lifecycle commands (Addy Osmani, MIT)

`.claude/commands/` holds 10 commands copied from `addyosmani/agent-skills`: `/spec`, `/plan`, `/build`, `/test`, `/review`, `/ship`, `/a11y`, `/webperf`, `/constraints`, `/code-simplify`. They wrap the matching lifecycle skills (spec-driven-development, planning-and-task-breakdown, incremental-implementation, test-driven-development, code-review-and-quality, shipping-and-launch, accessibility-engineering, performance-optimization, constraint-driven-development, code-simplification).

Suggested flow: `/grill-me` to lock the MVP, `/spec` and `/plan` to scope, `/build` with subagents or git worktrees, `/test`, `/review`, `/a11y` and `/webperf`, then `/ship`. Use `/handoff` when a session needs a fresh context window.

## Skill packs (`SKILL.md`)

Installed project-locally with the `skills` CLI. Canonical copies are in `.agents/skills/`; `.claude/skills/` links to them and `agent/skills/` holds copies. All are tracked in `skills-lock.json`. Total: 100 skills.

| Pack | Source | License | Installed | What it gives the agent |
| --- | --- | --- | --- | --- |
| Superpowers | `obra/superpowers` | MIT | 14 skills | Brainstorming, writing-plans, executing-plans, test-driven-development, systematic-debugging, verification-before-completion, code review, parallel agents, git worktrees, subagent-driven development. The CLI kept one `test-driven-development` when Addy Osmani's pack used the same name. |
| UI UX Pro Max | `nextlevelbuilder/ui-ux-pro-max-skill` | MIT | 7 skills | Design system first: palette, typography, spacing, hierarchy, components, brand, banners, slides. |
| Impeccable | `pbakaus/impeccable` | Apache-2.0 | 1 skill | Audit-and-polish pass for contrast, responsiveness, and accessibility. |
| Planning with Files | `OthmanAdi/planning-with-files` | MIT | 1 skill | Keeps `task_plan.md`, `findings.md`, and `progress.md` in the repo across cleared sessions. |
| Caveman | `JuliusBrussee/caveman` | Apache-2.0 | 1 skill | Terse answers that keep every technical fact, to stretch free-tier token limits. |
| Addy Osmani lifecycle | `addyosmani/agent-skills` | MIT | 26 skills + 10 slash commands | `/spec`, `/plan`, `/build`, `/test`, `/review`, `/ship` workflows plus accessibility, performance, API design, security, docs, CI, and shipping skills. |
| Matt Pocock Grill Me + Handoff | `mattpocock/skills` | MIT | 3 skills: `grill-me`, `grilling`, `handoff` | `grill-me` interviews you on edge cases before code (it calls the `grilling` skill); `handoff` writes a compact handoff document for a fresh agent. |
| Karpathy coding guardrails | `multica-ai/andrej-karpathy-skills` | MIT | 1 skill: `karpathy-guidelines` | Stops silent assumptions, bloated rewrites, and drive-by edits during rapid prototyping. |
| Anthropic skills | `anthropics/skills` | Apache-2.0 (per repo README; document skills ship `LICENSE.txt`) | 8 skills: `frontend-design`, `webapp-testing`, `docx`, `pdf`, `pptx`, `xlsx`, `mcp-builder`, `skill-creator` | Non-generic frontend design, Playwright app testing, real `.pptx` / `.pdf` / `.xlsx` / `.docx` files, building MCP servers for sponsor APIs, and writing new `SKILL.md` files. |
| Vercel agent skills | `vercel-labs/agent-skills` | MIT (per skill metadata) | 3 skills: `vercel-react-best-practices`, `web-design-guidelines`, `vercel-composition-patterns` | React and Next.js performance rules, UX and accessibility audits, and React composition patterns. |
| Remotion skills | `remotion-dev/skills` | Remotion license (free for individuals and teams up to 3) | 14 skills | Remotion best practices, captions, project creation, docs, elements, interactivity, license, maps, markup, multimedia, rendering, studio, upgrade, SaaS. |
| Humanizer | `blader/humanizer` | MIT | 1 skill: `humanizer` | Strips robotic AI phrasing from Devpost copy, README, and demo scripts. |
| hackathonstarterkit + learn-ai-basics | `IdkwhatImD0ing/hackathonstarterkit`, `challengepost/learn-ai-basics` | as upstream | 14 + 6 = 20 skills | Devpost scraping and writing, domain-to-spec, README, demo prep, YouTube writing, and the existing hackathon workflow. |

Total: 14 + 7 + 1 + 1 + 1 + 26 + 3 + 1 + 8 + 3 + 14 + 1 + 20 = 100.

Reinstall or update any pack:

```bash
npx -y skills add obra/superpowers -p -y -s '*'
npx -y skills add nextlevelbuilder/ui-ux-pro-max-skill -p -y -s '*'
npx -y skills add pbakaus/impeccable -p -y -s 'impeccable'
npx -y skills add OthmanAdi/planning-with-files -p -y -s 'planning-with-files'
npx -y skills add JuliusBrussee/caveman -p -y -s 'caveman'
npx -y skills add addyosmani/agent-skills -p -y -s '*'
npx -y skills add mattpocock/skills -p -y --skill grill-me grilling handoff
npx -y skills add multica-ai/andrej-karpathy-skills -p -y -s 'karpathy-guidelines'
npx -y skills add anthropics/skills -p -y --skill frontend-design webapp-testing docx pdf pptx xlsx mcp-builder skill-creator
npx -y skills add vercel-labs/agent-skills -p -y --skill vercel-react-best-practices web-design-guidelines vercel-composition-patterns
npx -y skills add remotion-dev/skills -p -y -s '*'
npx -y skills add blader/humanizer -p -y -s 'humanizer'
```

`bootstrap.sh` runs these same commands during `npm run setup`, then clones the VoltAgent and Addy Osmani command files.

## Context and token savers

- **Caveman** skill: installed in `.agents/skills/caveman`. Use only when the user asks for terse mode. It never overrides the repo writing rules: plain English, no em dash in public copy, short sentences.
- **Context Mode** (`mksglu/context-mode` 2.2.21): package installed at `~/.local/bin/context-mode` and its MCP server (9 tools) is in `.mcp.json`. It keeps large tool output in a local SQLite index and returns only the requested part. The full plugin also needs hooks in a supported CLI: run `context-mode setup --agents <id>` (list ids with `context-mode setup --list`). `claude-code` is skipped here because `claude` is not on PATH. Data stays in `~/.context-mode`; license is source-available, free to use.

## How to use the stack without breaking repo rules

- Review a `SKILL.md` or agent file before first use. Skills and subagents run with the same permissions as the agent.
- Repo rules in `AGENTS.md` and `prompts/MASTER_AGENT_PROMPT.md` still win when a skill conflicts.
- Workflow order: `grill-me` -> `spec`/`plan` -> `build` (use subagents and worktrees for independent tasks) -> `test` -> `review` / `a11y` / `webperf` -> `humanizer` on public copy -> `ship`. Then run the two broad "Make everything better." passes.
- For uploads, the only always-on upload rules are: always Unlisted, always "No, it's not made for kids." The YouTube MCP tools have their own privacy defaults (`private`), so pass `unlisted` and kids false on every call. `npm run upload-video:api` enforces both in code.
- Video work: see `docs/VIDEO_STACK.md` for the best local-to-YouTube quality pipeline.

## Quick check

```bash
npm run setup:mcp
npm run mcp:check
```

Result on December 16, 2026: all 16 configured servers responded (14 stdio tool lists plus GitHub and Supabase HTTP 401). Add `.secrets/client_secret.json` and rerun `npm run setup:mcp` to add the 17th server, `youtube-uploader`.

## What still needs you

- Google Cloud OAuth desktop client saved to `.secrets/client_secret.json` (for the API uploader and both YouTube MCP servers), then first sign-in on a computer with a browser.
- GitHub and Supabase sign-in in your MCP client.
- `DATABASE_URI` if you want Postgres MCP Pro.
- OBS Studio with WebSocket server v5 enabled and `OBS_PASSWORD` set in the client environment for OBS MCP.
- A Claude Code or Codex style CLI if you want the `.claude/agents/`, `.claude/commands/` files and Context Mode hooks active inside that CLI.
