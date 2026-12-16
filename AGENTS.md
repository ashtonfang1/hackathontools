# hackathontools - agent rules

These rules apply to every agent session in this repository.

## One project at a time

- Work on one project (one hackathon) at a time.
- Finish the current project before you start or search for the next one.
- The Work flow uses one sequential Devpost search and picks one project. Do not add parallel search lanes or start a second project while one is in progress.

## Always 2 improve prompts

- ALWAYS have 2 improve prompts after you finish a project. Keep both prompts broad. They must target everything, not one feature or one file.
- **Improve prompt 1:** after the first complete version is finished, tell yourself: **"Make everything better."** Run a broad improvement pass over the whole project: features, edge cases, UX on desktop and mobile, copy, accessibility, performance, security, tests, docs, live app, video, and submission text. Fix every gap worth fixing and check the fixes.
- **Improve prompt 2:** after pass 1 is finished, tell yourself: **"Make everything better."** again. Run a second broad pass over everything again, not only what pass 1 touched. Fix every gap worth fixing, check it, and repeat until nothing worth fixing remains.
- Apply this rule after the first finish and after every later finish (rebuild, redeploy, or resubmission). If the project is already submitted and something user-visible changes, update the submission and the video too.
- Report what changed in each pass.

## Highest quality and best tools

- Always aim for the highest quality result. Do not settle for the first working version or only for the tools already in the repo.
- Download and use better agent tools, skills, packages, CLIs, or libraries when they give a better result than what is already installed or than the literal request. Read the docs before you use them.
- For YouTube demo videos, download and use the best video tools and helper agents. Use a real video and motion-graphics stack such as Remotion (React-based video renderer) or an equivalent, plus agents or skills for scripting, story, scene design, motion, voiceover, sound, and QA. Make the video polished, clear, and engaging, not a plain screen recording. The final master goes to `workspace/media/demo-final.mp4`. The built-in `npm run video` renders a 1080p, high-quality H.264 master when it is the chosen base.
- Installed full-team stack (see `docs/AI_STACK.md` and `docs/VIDEO_STACK.md`): 100 skills in `.agents/skills/` (Superpowers, UI UX Pro Max, Impeccable, Planning with Files, Caveman, Addy Osmani lifecycle skills, Matt Pocock Grill Me + Handoff, Karpathy guidelines, Anthropic frontend/webapp/document/MCP skills, Vercel React/UX skills, Remotion skills, Humanizer); 172 VoltAgent subagents in `.claude/agents/`; 10 slash commands in `.claude/commands/` (`/spec`, `/plan`, `/build`, `/test`, `/review`, `/ship`, `/a11y`, `/webperf`, `/constraints`, `/code-simplify`); MCP servers in `.mcp.json` (17 once `.secrets/client_secret.json` exists, `npm run mcp:check`); Remotion in `video/` (`npm run remotion:studio`, `remotion:render`, `remotion:render:1440p`, `remotion:render:4k`).
- For YouTube demo videos, use the best video and motion-graphics stack. Make the video polished, clear, and engaging, not a plain screen recording. Final project master: `workspace/media/demo-final.mp4`. For the best local-to-YouTube quality, follow `docs/VIDEO_STACK.md`: capture or render at 1440p or 4K, clean audio, run `npm run video:youtube -- <master>` to make the upload file, make a 1280x720 thumbnail under 2 MB, and upload that file.

## YouTube upload rules (always)

- Always upload demo videos as **Unlisted**. Never upload as Public or Private.
- Always select **"No, it's not made for kids."**
- This applies to every upload path: `npm run upload-video`, `npm run upload-video:api`, and the YouTube MCP tools. On `youtube_upload_video` always pass `privacy_status: "unlisted"`. On `upload_video` always pass `status: "unlisted"` and `made_for_kids: false`. On `update_video`, never change the video to Public or Private and never set made for kids.
- Always make sure the final demo video also goes on GitHub (see Repository hosting).

## Repository hosting

- All repositories must be public, on both GitHub and GitLab. After you create or import a repository, set its visibility to public and verify that its page opens in a logged-out browser.
- Always make sure the demo video goes on GitHub. Upload the final video file to GitHub (for example, as a GitHub Release asset or a file in the repository), link it in the GitHub README, and verify that the link opens in a logged-out browser. If the project repository is GitLab-only, put the video and its link on GitHub in `ashtonfang1/hackathontools` or a dedicated public GitHub repository.
- Use GitLab (`ashtonfang1-group`) for hackathon project repositories. Use GitHub when the hackathon rules explicitly say GitHub, when using GitLab instead would lower the score or lose a prize track, or to host the demo video and its link.
- This toolkit repo has two remotes: `origin` (GitHub) and `gitlab` (GitLab).

## Free-tier limits

- Supabase Free allows 2 active projects. The limit counts across every organization where you are an Owner or Admin. Never create a third live Supabase project.
- To keep 3 or more demos live at once without paying, in this order: (1) reuse a live Supabase project, with a separate schema or table prefix per app and Row Level Security on every table (apps in one project share its 500 MB database, egress, and anon key); (2) use SQLite or another free database for an app that does not need Supabase; (3) pause an older Supabase project only after judges no longer need that demo.
- Never pause or delete the Supabase project behind a live demo or a submitted project that is still being judged. Free projects pause after 1 week without activity, so keep demo projects active (for example a light periodic read, or resume the project in the dashboard) before and during judging.

## Parallel chats and new projects

- Parallel chats in this repository each get their own folder and branch. Keep each chat on its own task and do not edit the same files from two chats at once. Merge each finished branch into `main` before another chat depends on it.
- Do not delete the `ashtonfang1/hackathontools` repository or make it private. New chats in this project need it. If it must be recreated, create it as public under `ashtonfang1` with the name `hackathontools` and push `main`.
- Permanent rules that apply in every project live in the `one-project-at-a-time` account skill. Repository rules live in this file. Keep both in sync when a permanent rule changes.
- See `docs/PORTABLE_SETUP.md` for what carries over between chats and projects (connected apps, account skill, Mac MCP servers) and what is set per project (secrets, `.secrets`, `.sessions`).

## Pipeline rules

- Order: scrape -> attendance gate -> build in `./project` -> assets -> video -> upload -> Devpost submit -> finish guide.
- Run the attendance gate first. If the verdict is red and `ALLOW_LIVE_EVENTS=ask`, pause and ask before building.
- Never claim an upload, submission, or test result that did not happen.
- Label simulated or demo data as simulated. Use only real citations.
- No em dash in public copy. Use short, plain sentences.
- Do not commit unless the user asks.

## Browser sessions

- Never commit session files. `.sessions/` is gitignored.
- `npm run save-session` (on a desktop with a visible browser) writes `.sessions/storage-state.json` for Devpost and YouTube Studio. Use it there, set `STORAGE_STATE`, or save its contents as the `STORAGE_STATE_JSON` secret on a cloud workspace. A `STORAGE_STATE_JSON` secret always replaces the saved file so a fresh login wins.
- `npm run auth` writes `.sessions/browser-profile` and only works where the scripts run on the same computer.

## Checks

- Run `npm test` (Work search tests) after changing the Work flow.
- Run `cd project && npm test && npm run eval && npm run build` after changing the app in `./project`.
- Run `node --check` on changed scripts.
- Run `npm run mcp:check` after changing `.mcp.json` or MCP entries.
