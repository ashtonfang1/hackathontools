# hackathontools

An end-to-end hackathon & Devpost automation toolkit combining **[`IdkwhatImD0ing/hackathonstarterkit`](https://github.com/IdkwhatImD0ing/hackathonstarterkit)**, **[`challengepost/learn-ai-basics`](https://github.com/challengepost/learn-ai-basics)**, 100 agent skills, 172 VoltAgent subagents, slash commands, 16 project MCP servers (video, recording, and YouTube included), **Playwright**, **edge-tts**, **FFmpeg**, **Remotion**, a best-quality local-to-YouTube master pipeline, a **YouTube Data API v3 uploader**, a **Reward & Live-Event Attendance Detector**, and a **local CLI-synced DevLogs server**.

## What This Suite Automates End-to-End

1. **Full Devpost Scraper + Reward & Ceremony Attendance Alert (`npm run scrape -- <url>` / `npm run check`)**
   Crawls **Overview** (`/`), **Rules** (`/rules`), **Schedule/Dates** (`/details/dates`), **Resources** (`/resources`), and **Updates** (`/updates`), then automatically runs `scripts/check-attendance.js` to tell you immediately (`🟢` / `🟡` / `🔴`) if getting rewards requires:
   - Attending the **Awards / Closing Ceremony** ("must be present to win / claim prizes")
   - Joining a **Live Judging / Zoom or Discord Pitch** (for all teams vs. Top Finalists only)
   - Showing up **In-Person** for venue/badge check-in
   - Completing hidden **External Registrations** (Luma, Eventbrite, Google Forms, mandatory Discord verification)
   - Meeting **Eligibility & Post-Win Claim Windows** (student/age/country rules, 48–72h winner email response deadlines, W-9/W-8BEN tax forms)
   Saves verbatim quotes to `workspace/hackathon-intel/ATTENDANCE_AND_REWARDS_ALERT.md` and displays a live alert banner inside the Local DevLogs UI.
2. **Playbook + Agent Skill Pipeline (`npm run setup`)**
   Clones `IdkwhatImD0ing/hackathonstarterkit` (`domain-to-spec`, `readme-writer`, `devpost-writer`, `youtube-writer`) and `challengepost/learn-ai-basics` so Claude Code, Gemini CLI, Codex, or Cursor can spec, build, test, and deploy `./project`.
3. **Local CLI-Visible DevLogs (`npm run devlogs`)**
   Runs a split-screen visual editor on `http://localhost:3456` two-way synced to `./workspace/devlog.json` and `./workspace/DEVPOST.md`, topped with a color-coded Reward & Ceremony Attendance alert bar.
4. **3:2 Thumbnail & Gallery Generator (`npm run assets`)**
   Renders a `1200x800` (`3:2`, `<5MB`) Devpost thumbnail plus live screenshots of your running `APP_URL`.
5. **Automated Demo Video Production & Upload (`npm run video` & `npm run upload-video`)**
   Synthesizes neural voiceovers with `edge-tts`, records a 1080p master with live UI interactions of your running app via Playwright `recordVideo` and burned-in captions, trims to the hackathon's time limit via `FFmpeg`, builds the 1440p YouTube upload master with `npm run video:youtube` (also run automatically by `ship` and `pipeline`), uploads it to YouTube Studio as **Unlisted** with **not made for kids**, and writes `videoUrl` straight into `devlog.json`.
6. **Auto-Create & Auto-Submit on Devpost (`npm run submit -- --auto-submit`)**
   Registers for the hackathon if needed, clicks **Start project**, fills all 6 Devpost steps, submits, and saves `submission-receipt.png`.
7. **Free AI & Video Tool Stack (`docs/AI_STACK.md`, `docs/VIDEO_STACK.md`)**
   - **MCP servers** in `.mcp.json`: Playwright, Chrome DevTools, Context7, GitHub, Supabase (read-only), Filesystem, Fetch, Git, Memory, Sequential Thinking, OBS MCP (148 tools), FFmpeg MCP (24 tools), FFmpeg MCP Lite, Remotion MCP, YouTube MCP Server (43 tools), YouTube Uploader MCP (added once `.secrets/client_secret.json` exists), Context Mode, and optional Postgres MCP Pro. Regenerate with `npm run setup:mcp`; check with `npm run mcp:check`.
   - **Skill packs** in `.agents/skills/` (100 skills): Superpowers, UI UX Pro Max, Impeccable, Planning with Files, Caveman, Addy Osmani lifecycle skills, Matt Pocock Grill Me + Handoff, Karpathy guidelines, Anthropic frontend/webapp/document/MCP skills, Vercel React/UX skills, Remotion skills, Humanizer.
   - **Subagents and commands**: 172 VoltAgent agents in `.claude/agents/` and 10 slash commands in `.claude/commands/` (`/spec`, `/plan`, `/build`, `/test`, `/review`, `/ship`, `/a11y`, `/webperf`, `/constraints`, `/code-simplify`).
   - **Remotion** in `video/`: `remotion:studio`, `remotion:render`, `remotion:render:1440p`, `remotion:render:4k`.
   - **Best-quality YouTube master**: `npm run video:youtube -- workspace/media/demo-final.mp4 --height 1440` (or `2160`). H.264 High CRF 16, closed GOP, 2 B-frames, BT.709, AAC 384 kbps 48 kHz stereo, loudness normalized to -14 LUFS, verified with ffprobe. `npm run video:1440p` remains as the simple Lanczos-only upscale.
   - **YouTube Data API v3 upload**: `npm run upload-video:api -- --file <master.mp4> --title "..." --description "..." --thumbnail <thumb.png>` (needs Google OAuth desktop client in `.secrets/client_secret.json`). Always Unlisted, not made for kids. YouTube MCP tools are also available; see `docs/VIDEO_STACK.md` for their privacy flags.

## One-Click Work (auto-search, attendance gate)

Do not want to hunt for a hackathon first? Start the Work app:

```bash
npm run work
```

Open `http://localhost:3457` (set `WORK_PORT` to change the port) and press the big **Work** button. No login is needed for this step.

What happens when you press **Work**:

1. **Automatic Devpost search.** The Work app reads the open hackathons listed on Devpost one page at a time, in one pass.
2. **Automatic ranking.** Each hackathon is scored on being online, open, not invite-only, having at least 24 hours left, cash prizes, featured status, registration count, themes, and optional focus keywords.
3. **Best pick, zero extra clicks.** The top-ranked hackathon is chosen automatically and its Devpost pages are scraped.
4. **Attendance gate runs automatically.** The Reward & Event Attendance check runs for that hackathon and shows the verdict (green / yellow / red), the deadline, and the four requirement checks: awards ceremony, live judging, in-person attendance, and external check-ins.

The page shows the search progress, the best pick, the attendance verdict, the top candidates, and an activity log. The best pick has an **Open on Devpost** link, and every candidate has an **Open** link and a **Run this one** button that runs the scrape and attendance check for that hackathon instead.

Optional focus keywords boost matching hackathons in the ranking (for example `education` or `AI`); they do not filter out other hackathons. The search covers open hackathons only (up to 10 pages, 90 listings per run). The same search works from the CLI without the UI:

```bash
npm run search -- education AI
# or
node ./scripts/work-search.js education AI --top 10
```

The CLI prints page-by-page progress and a ranked table (rank, score, time left, title, organization, prize, URL), then the best pick. Results are saved under `workspace/work/` (`last-search.json`, `last-run.json`, and `scrapes/<runId>/<slug>/intel/`). Work output never overwrites `workspace/hackathon-intel/` or `workspace/devlog.json`.

## Working Rule: one project at a time, two improve prompts, best tools

This is the default rule for agents that work in this repo (see also `AGENTS.md`):

- **One project at a time.** Finish the current hackathon project before you start or search for the next one. The Work flow runs one sequential search and picks one project.
- **Always 2 improve prompts.** After you finish a project, tell yourself: **"Make everything better."** and run a broad pass over the whole project: features, edge cases, UX on desktop and mobile, copy, accessibility, performance, security, tests, docs, live app, video, and submission text. When that pass is finished, tell yourself **"Make everything better."** again and run a second broad pass over everything again, not only what the first pass touched. Fix every gap worth fixing and check it each time. Apply this after the first finish and after every later finish (rebuild, redeploy, or resubmission). If the project is already submitted and something user-visible changes, update the submission and the video too.
- **Highest quality and best tools.** Always aim for the highest quality result. Use the installed skills (100), VoltAgent subagents (`.claude/agents/`), slash commands (`.claude/commands/`), and MCP servers (`.mcp.json`) when they give a better result, and read the docs before you use them. For YouTube demo videos, use the best video and motion-graphics stack (Remotion, OBS MCP, FFmpeg MCP, Remotion MCP). The final project master is `workspace/media/demo-final.mp4`. For the best quality from local file to upload, follow `docs/VIDEO_STACK.md` and run `npm run video:youtube -- workspace/media/demo-final.mp4` before upload.
- **YouTube uploads.** Always upload as **Unlisted**, never Public or Private. Always select **"No, it's not made for kids."** This applies to every upload path, including the YouTube MCP tools. Always make sure the final video also goes on GitHub (see Repository hosting). See `docs/VIDEO_STACK.md` for the recommended quality workflow and the MCP privacy flags.

## Repository hosting

All repositories must be public, on both GitHub and GitLab. After you create or import a repository, set it to public and verify that it opens without a login.

Hackathon project repositories go to GitLab (`ashtonfang1-group`). Use GitHub when the hackathon rules explicitly say GitHub, when using GitLab would lower the score or lose a prize track, or to host the demo video and its link.

Always make sure the demo video goes on GitHub. Upload the final video file to GitHub (for example, as a GitHub Release asset or a file in the repository), link it in the GitHub README, and verify that the link opens without a login. If the project repository is GitLab-only, put the video and its link on GitHub in `ashtonfang1/hackathontools` or a dedicated public GitHub repository.

The full hackathontools source lives on GitHub (`ashtonfang1/hackathontools`) and GitLab (`ashtonfang1-group/hackathontools`). The Freebuff project uses the GitHub repo. Clone from either. This clone keeps `origin` on GitHub and `gitlab` on GitLab.

## Free-tier limits

Supabase Free allows 2 active projects, counted across every organization where you are an Owner or Admin. Never create a third live Supabase project. To keep 3 or more demos live at once without paying, in this order: (1) reuse a live Supabase project, with a separate schema or table prefix per app and Row Level Security on every table (apps in one project share its 500 MB database, egress, and anon key); (2) use SQLite or another free database for an app that does not need Supabase; (3) pause an older Supabase project only after judges no longer need that demo. Never pause or delete the Supabase project behind a live demo or a submitted project that is still being judged. Free projects pause after 1 week without activity, so keep demo projects active (for example a light periodic read, or resume the project in the dashboard) before and during judging.

## Parallel chats and new projects

Freebuff connected apps (GitHub, GitLab, Context7, Exa, Firecrawl, Hugging Face, ElevenLabs) and the `one-project-at-a-time` account skill follow your account, so you do not connect them again in each chat. Each Freebuff project is tied to one GitHub repository, and each chat in that project gets its own folder and branch.

- Keep `ashtonfang1/hackathontools` public and do not delete it. New chats in this project need it.
- Start parallel chats in this project for separate tasks. Keep each chat on its own task and avoid two chats editing the same files.
- In a new chat workspace, run `npm run setup` once for the local tools and `node_modules`. Freebuff chats use the connected apps instead of `.mcp.json`; run `npm run setup:mcp` only for other CLI agents.
- Project secrets such as `STORAGE_STATE_JSON` live in Settings -> Project settings -> Secrets and apply to every chat in that project. They do not follow you to another project.
- See `docs/PORTABLE_SETUP.md` for the full checklist.

## Quick Start

```bash
git clone https://github.com/ashtonfang1/hackathontools.git
cd hackathontools

# 1. Install dependencies, skills, subagents, slash commands, and MCP config
npm run setup

# 2. Log into Devpost & YouTube Studio once on a desktop (saves session files under ./.sessions/)
npm run auth          # reuse on this computer (.sessions/browser-profile)
# or: npm run save-session   # writes .sessions/storage-state.json to move to a cloud workspace

# 3. Scrape hackathon & immediately check if ceremony/live event attendance is needed for rewards
npm run scrape -- https://YOUR-HACKATHON.devpost.com

# 4. Or let Work find one: press Work in the local UI to auto-search Devpost and check attendance
npm run work   # then open http://localhost:3457 (CLI equivalent: npm run search)

# 5. Paste prompts/MASTER_AGENT_PROMPT.md into Claude Code / Gemini CLI / Cursor / Codex
```

## Headless, Cloud and Container Notes

- **Runtime paths:** `scripts/_runtime.js` adds `~/.local/bin` to `PATH` (for user-installed `edge-tts`, `ffmpeg`, `ffprobe`) and, on Linux, adds `~/.local/chrome-sysroot` libraries and fonts when that folder exists. No shell profile edits are needed.
- **Browser sessions:** every script reuses a Playwright storage-state JSON file or `./.sessions/browser-profile` (created by `npm run auth`). Put the JSON at `./.sessions/storage-state.json`, set `STORAGE_STATE=/path/to/state.json`, or save the JSON text as the `STORAGE_STATE_JSON` secret (recommended on a cloud workspace; it replaces `.sessions/storage-state.json` on each run, so a newer secret always wins). A storage-state file must contain cookies for `devpost.com` and the YouTube Studio domains.
- **Session from your own computer:** run `npm run save-session` on a laptop or desktop with a visible browser (install first with `npm install && npx playwright install chromium`). Log in to Devpost and YouTube Studio, press Enter in the terminal, and it writes `.sessions/storage-state.json` (gitignored). Keep that file private: it works like a logged-in browser for both sites.
- **Headless mode:** scripts that normally open a visible window (`upload-video`, `submit`) run headless automatically when no display exists (servers and cloud machines). Set `HEADLESS=true` or `HEADLESS=false` to force a mode.
- **Devpost scrape fallback:** if Devpost returns a Cloudflare challenge (HTTP 403 from a datacenter IP), `npm run scrape` retries each page through the `r.jina.ai` text reader and writes the same `workspace/hackathon-intel/` files.
- **Browser channel:** set `BROWSER_CHANNEL=chromium` to use the full Chromium build in new-headless mode instead of the default headless shell.
