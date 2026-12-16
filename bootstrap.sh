#!/usr/bin/env bash
set -euo pipefail

echo "============================================================"
echo "  hackathontools :: Full Hackathon & Devpost Setup"
echo "============================================================"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

# Make ~/.local/bin visible to every tool installed later in this script.
export PATH="$HOME/.local/bin:$PATH"

# 1. Clone IdkwhatImD0ing/hackathonstarterkit into ./vendor/hackathonstarterkit
mkdir -p ./vendor
if [ ! -d "./vendor/hackathonstarterkit" ]; then
  echo "[1/8] Cloning IdkwhatImD0ing/hackathonstarterkit..."
  git clone https://github.com/IdkwhatImD0ing/hackathonstarterkit.git ./vendor/hackathonstarterkit
else
  echo "[1/8] Updating ./vendor/hackathonstarterkit..."
  (cd ./vendor/hackathonstarterkit && git pull --ff-only || true)
fi

# 2. Install AI Agent Skills (all free packs + existing hackathon skills)
echo "[2/8] Installing agent skills into project workspace..."
npx -y skills add IdkwhatImD0ing/hackathonstarterkit --all -y || true
npx -y skills add challengepost/learn-ai-basics --all -y || true
npx -y skills add obra/superpowers -p -y -s '*' || true
npx -y skills add nextlevelbuilder/ui-ux-pro-max-skill -p -y -s '*' || true
npx -y skills add pbakaus/impeccable -p -y -s 'impeccable' || true
npx -y skills add OthmanAdi/planning-with-files -p -y -s 'planning-with-files' || true
npx -y skills add JuliusBrussee/caveman -p -y -s 'caveman' || true
npx -y skills add addyosmani/agent-skills -p -y -s '*' || true
npx -y skills add mattpocock/skills -p -y --skill grill-me grilling handoff || true
npx -y skills add multica-ai/andrej-karpathy-skills -p -y -s 'karpathy-guidelines' || true
npx -y skills add anthropics/skills -p -y --skill frontend-design webapp-testing docx pdf pptx xlsx mcp-builder skill-creator || true
npx -y skills add vercel-labs/agent-skills -p -y --skill vercel-react-best-practices web-design-guidelines vercel-composition-patterns || true
npx -y skills add remotion-dev/skills -p -y -s '*' || true
npx -y skills add blader/humanizer -p -y -s 'humanizer' || true

# 3. Install VoltAgent subagents and Addy Osmani slash commands
echo "[3/8] Installing VoltAgent subagents and Addy Osmani slash commands..."
TMP_SKILL_REPOS="$(mktemp -d)"
git clone --depth 1 -q https://github.com/VoltAgent/awesome-claude-code-subagents.git "$TMP_SKILL_REPOS/voltagent" || true
if [ -d "$TMP_SKILL_REPOS/voltagent/categories" ]; then
  mkdir -p ./.claude/agents
  for f in "$TMP_SKILL_REPOS"/voltagent/categories/*/*.md; do
    if [ "$(head -1 "$f")" = "---" ]; then
      cp "$f" "./.claude/agents/$(basename "$f")"
    fi
  done
fi
git clone --depth 1 -q https://github.com/addyosmani/agent-skills.git "$TMP_SKILL_REPOS/addy" || true
if [ -d "$TMP_SKILL_REPOS/addy/.claude/commands" ]; then
  mkdir -p ./.claude/commands
  cp "$TMP_SKILL_REPOS"/addy/.claude/commands/*.md ./.claude/commands/
fi
rm -rf "$TMP_SKILL_REPOS"

# 4. Install Node dependencies (includes Remotion) & Playwright Chromium
echo "[4/8] Installing Node packages & Playwright Chromium..."
npm install
npx playwright install chromium

# 5. Install Python tools: uv, edge-tts, Google API, YouTube MCP, audio analysis
echo "[5/8] Checking Python tools (uv, edge-tts, Google API, YouTube MCP, audio analysis)..."
if ! command -v uv >/dev/null 2>&1; then
  echo "  Installing uv with the official installer (lands in ~/.local/bin)..."
  curl -LsSf https://astral.sh/uv/install.sh | sh || true
  export PATH="$HOME/.local/bin:$PATH"
fi
if command -v uv >/dev/null 2>&1; then
  # uv tool install puts edge-tts and youtube-studio-mcp in ~/.local/bin on Linux and macOS.
  uv tool install --force edge-tts || echo "  [WARN] Could not install edge-tts with uv."
  uv tool install --force youtube-studio-mcp || echo "  [WARN] Could not install youtube-studio-mcp with uv."
else
  echo "  [WARN] uv not available. Install it from https://docs.astral.sh/uv/ for edge-tts and youtube-studio-mcp."
fi
PIP=""
if command -v pip3 >/dev/null 2>&1; then
  PIP="pip3"
elif command -v pip >/dev/null 2>&1; then
  PIP="pip"
fi
if [ -n "$PIP" ]; then
  "$PIP" install --user --upgrade google-api-python-client google-auth-oauthlib google-auth-httplib2 librosa numpy scipy google-genai || "$PIP" install --user --break-system-packages --upgrade google-api-python-client google-auth-oauthlib google-auth-httplib2 librosa numpy scipy google-genai || true
else
  echo "  [WARN] pip not found. Install Python 3 with pip for the Google API and audio analysis libraries."
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "  [WARN] ffmpeg not found on PATH. Install via 'brew install ffmpeg' / 'apt install ffmpeg' / 'winget install Gyan.FFmpeg'."
fi

# 6. Install helper tools: YouTube uploader binary, context-mode, Remotion MCP server
echo "[6/8] Installing YouTube uploader MCP binary, context-mode, and Remotion MCP server..."
OS_ARCH=""
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) OS_ARCH="linux-amd64" ;;
  Darwin-x86_64) OS_ARCH="darwin-amd64" ;;
  Darwin-arm64) OS_ARCH="darwin-arm64" ;;
esac
if [ -n "$OS_ARCH" ]; then
  mkdir -p "$HOME/.local/bin"
  if curl -fsSL "https://github.com/anwerj/youtube-uploader-mcp/releases/latest/download/youtube-uploader-mcp-${OS_ARCH}" -o "$HOME/.local/bin/youtube-uploader-mcp"; then
    chmod +x "$HOME/.local/bin/youtube-uploader-mcp"
  else
    echo "  [WARN] Could not download youtube-uploader-mcp for ${OS_ARCH}."
  fi
else
  echo "  [WARN] No youtube-uploader-mcp binary for this OS/arch; download one manually from the releases page."
fi

npm install -g context-mode@2.2.21 --prefix "$HOME/.local" || echo "  [WARN] Could not install context-mode."

if [ ! -f "./vendor/remotion-mcp-server/dist/index.js" ]; then
  git clone -q https://github.com/rohit050713/remotionMcpServer.git ./vendor/remotion-mcp-server || true
  if [ -d "./vendor/remotion-mcp-server" ]; then
    # Pinned to the commit verified with npm run mcp:check.
    (cd ./vendor/remotion-mcp-server && git checkout -q b8026c2d25a607a2600033b468fdb0e2b9b29789 || true)
    (cd ./vendor/remotion-mcp-server && npm install && npm run build) || echo "  [WARN] Could not build remotion-mcp-server."
  fi
fi

# 7. Write project MCP config (.mcp.json) for this checkout
echo "[7/8] Writing project MCP config (.mcp.json)..."
node ./scripts/setup-mcp.js

# 8. Initialize .env if missing
echo "[8/8] Initializing environment config..."
if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "  Created .env from .env.example"
fi

mkdir -p ./project ./workspace/hackathon-intel ./workspace/media ./.sessions

echo ""
echo "Setup complete!"
echo "Next steps:"
echo "  1. Run 'npm run auth' once to log into Devpost & YouTube in the persistent browser profile."
echo "  2. Run 'npm run scrape -- https://YOUR-HACKATHON.devpost.com' to pull Overview, Rules, Prizes & Resources."
echo "  3. Paste prompts/MASTER_AGENT_PROMPT.md into Claude Code / Gemini CLI / Cursor / Codex."
echo "  Optional: run 'npm run mcp:check' to verify MCP servers. See docs/AI_STACK.md and docs/VIDEO_STACK.md."
