# Keep your setup in parallel chats and new projects

Short guide to what follows your Freebuff account and what stays with one project.

## What carries over automatically

- **Connected apps:** GitHub, GitLab, Context7, Exa, Firecrawl, Hugging Face, and ElevenLabs are connected to your Freebuff account. Every chat and every project can use them without signing in again.
- **Account skills:** The `one-project-at-a-time` skill holds the permanent rules: all repositories public, every demo video on GitHub, YouTube Unlisted and not made for kids, Supabase Free limit, no em dash in public copy, and truthful reporting. It is offered in every chat on every device. Read it before you start work.
- **MCP servers on your Mac:** Servers that run on the MacBook Pro (currently Roblox Studio and tin) are found from Freebuff chats while the Mac is online. You connect them once on the Mac.
- **The toolkit MCP config:** `.mcp.json` is for other CLI agents (Claude Code, Codex, Gemini CLI, Cursor). Each checkout rebuilds it with `npm run setup:mcp`. Freebuff chats use the connected apps and Mac MCP servers above instead.

## What stays with one project

- **One GitHub repository:** A Freebuff project is linked to one GitHub repository. This project is linked to `ashtonfang1/hackathontools`. If that repo is deleted, new chats cannot start. Keep it public and do not delete it.
- **Project secrets:** Open Settings, then Project settings, then Secrets. Put `STORAGE_STATE_JSON` (Devpost and YouTube Studio cookies) and any API keys there. Secrets reach every chat in that project, but they do not follow you to other projects.
- **Repository files:** `AGENTS.md`, `prompts/`, `scripts/`, `docs/`, and the rest of the toolkit live in git. Each chat in the project gets its own folder and its own branch from `main`, so it starts from the repository, not from another chat's folder.

## Parallel chats in this project

Push and merge need a working project Git link. If a chat reports that the GitHub repository or installation is unavailable, reconnect `ashtonfang1/hackathontools` in the project settings first.

1. Open the project and choose **New chat**. Each chat gets its own folder and own branch, and all chats use the same connected apps and project secrets. No new sign-ins are needed.
2. Give each chat a separate task. Do not let two chats edit the same files at the same time.
3. When a chat finishes, ask it to commit and push its branch, then open and merge a pull request into `main`. Other chats can pull `main` after the merge.
4. Run `npm run setup` once in a new chat workspace if you need the local CLI tools, installed skills, and `node_modules`. Freebuff connected apps and Mac MCP servers work without this step.

## Starting a different project

1. Create or connect the project to its public GitHub repository. Connected apps, the account skill, and Mac MCP servers are already there.
2. Add the project's secrets under Settings, then Project settings, then Secrets.
3. To use this toolkit in the new project, clone `https://github.com/ashtonfang1/hackathontools` (public) into the workspace and run `npm run setup`. Read `docs/AI_STACK.md` and `docs/VIDEO_STACK.md` for the tool stack.
4. `.env`, `.secrets/`, `.sessions/`, `.mcp.json`, `node_modules`, and `vendor` are not in git. Recreate them with `npm run setup` (which copies `.env.example` to `.env`) and add `.secrets/client_secret.json` only if the project uses the YouTube API directly. Prefer the `STORAGE_STATE_JSON` project secret for browser logins so one login works across chats.

## If new chats are still blocked

1. Open `https://github.com/ashtonfang1/hackathontools` in a logged-out browser. It must load.
2. If the repository exists but new chats still fail, disconnect and reconnect the GitHub repository in the project settings.
3. If the repository is ever deleted again, recreate it as public under `ashtonfang1` with the name `hackathontools`, restore `main` with the GitHub integration or a temporary GitHub Action, then reconnect the repo in the project settings.
