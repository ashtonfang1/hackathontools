# Free video stack and best YouTube quality pipeline

Checked on December 16, 2026. Free limits and provider terms change often. Confirm the current plan in each app before you rely on it or upload a hackathon submission.

## 1. Best local-to-YouTube quality pipeline

Goal: start from the best source, clean it, encode a master that matches YouTube's recommended upload settings, upload 1440p or higher (which encourages YouTube's VP9 or AV1 encoder), and never upload as anything except **Unlisted** and **"No, it's not made for kids."**

Order of work:

1. **Capture or render at native 1440p or 4K when you can.**
   - **OBS Studio** at 1440p60 or 4K60 on a capable desktop, or
   - **Remotion** compositions: `TitleCard` (1920x1080), `TitleCard1440p` (2560x1440), `TitleCard4K` (3840x2160). Commands: `npm run remotion:render`, `npm run remotion:render:1440p`, `npm run remotion:render:4k`. The card scales its 1920x1080 layout for crisp text at higher resolution.
   - **Playwright** `npm run video` records a 1080p master when no desktop or higher-resolution source is available.
2. **Edit and clean.**
   - OBS MCP (148 tools): switch scenes, start/stop recording, run the one-call mic cleanup chain (Noise Gate, Noise Suppression, Compressor), diagnose dropped frames.
   - FFmpeg MCP (24 tools): `trim_silence`, `normalize_audio`, `concat_media`, `extract_thumbnail`, `detect_scenes`, `dryRun`; FFmpeg MCP Lite (8 tools) for quick clipping, stitching, and overlays.
   - Remotion MCP (5 tools): scaffold a 16:9 Remotion project, analyze audio beats for cuts, render still previews, render MP4s; Gemini TTS needs `GEMINI_API_KEY` (synthetic audio fallback without it).
3. **Build the upload master with `npm run video:youtube`.**
   ```bash
   npm run video:youtube -- workspace/media/demo-final.mp4 --height 1440
   # or, for a 4K target when upload time allows:
   npm run video:youtube -- workspace/media/demo-final.mp4 --height 2160
   ```
   Default output: `<input>-youtube-<output height>p.mp4`. For a 720p or 1080p base at `--height 1440`, that is `workspace/media/demo-final-youtube-1440p.mp4`. A source that is already larger than the target keeps its size, and the default name uses that real output height.
4. **Make a thumbnail under 2 MB (1280x720 recommended).** Use `workspace/media/thumbnail.png` if it already exists, or pull a crisp frame with FFmpeg MCP `extract_thumbnail` and resize it to 1280x720. Keep the file below 2 MB.
5. **Upload the file from step 3** through `npm run upload-video:api` (minimal OAuth scope, forces Unlisted and not made for kids, can attach the thumbnail) or another uploader listed in section 6. `npm run upload-video` (Studio) also picks `workspace/media/demo-final-youtube-1440p.mp4` first when it exists. Always Unlisted, always "No, it's not made for kids."
6. **Wait for processing and check the result.** Open YouTube Studio or the watch page and confirm the processed resolution and codec (1440p or 2160p should be offered; YouTube uses VP9 or AV1 for higher resolutions). Do not claim quality was preserved until you check. Put the final link in `workspace/devlog.json`.

### What `npm run video:youtube` does

`scripts/youtube-master.js` follows YouTube's recommended upload encoding settings (https://support.google.com/youtube/answer/1722171):

| Setting | Value |
| --- | --- |
| Container | MP4, moov atom at the front (`+faststart`), no edit lists (`-use_editlist 0`) |
| Video codec | H.264 High profile, progressive, 4:2:0 8-bit (`yuv420p`) |
| Bitrate control | CRF 16 (lower is better), preset `slow` for compression efficiency; `--crf` and `--preset` can change this |
| B-frames and GOP | 2 consecutive B-frames, closed GOP of half the frame rate (30 fps -> GOP 15, 60 fps -> GOP 30) |
| Color (SDR) | BT.709 primaries, transfer, and matrix; limited (TV) range |
| Resolution | 2560x1440 by default, 3840x2160 with `--height 2160`. Lanczos upscale only when the input is smaller than the target; black padding keeps 16:9 without stretching. Never downscales: a larger source keeps its resolution. |
| Frame rate | Kept from the source (no fake frame interpolation) |
| Audio | Two-pass `loudnorm` to -14 LUFS integrated, -1 dBTP true peak; AAC-LC 384 kbps, 48 kHz stereo. Video-only if the input has no audio. |
| Verification | Probes the output for codec, profile, pixel format, size, BT.709 color tags, audio format, duration, and bitrate, and measures final loudness. Fails on a mismatch. |

Reference numbers from YouTube's page:

| SDR video resolution | Standard frame rate (24-30 fps) | High frame rate (48-60 fps) |
| --- | --- | --- |
| 1440p (2K) | 16 Mbps | 24 Mbps |
| 2160p (4K) | 35-45 Mbps | 53-68 Mbps |

Recommended audio bitrates: mono 128 kbps, stereo 384 kbps, 5.1 512 kbps. YouTube says variable bitrate with no bitrate limit is fine; the numbers are references. CRF 16 keeps constant visual quality, so simple footage (slides, static UI) can come out under the reference bitrate without looking worse, while busy footage rises toward it. To view new 4K uploads in 4K, use a browser or device that supports VP9.

Audio loudness note: YouTube publishes no official LUFS upload target. Independent measurements put YouTube playback normalization around -14 LUFS and show that quieter uploads are not turned up, so -14 LUFS with peaks at or below -1 dBTP is a sensible target (for example https://orec.live/audio-specs/youtube and https://bouncesessions.com/learn/loudness-targets/youtube). Treat it as an observed reference, not a Google rule.

Why 1440p or 4K: YouTube re-encodes every upload. At 1440p and above it offers VP9 or AV1 streams with more bitrate than the H.264 stream it builds for 1080p. Upscaling a 1080p file adds no real detail, but it does let YouTube use its sharper encoder at a higher resolution. A native 1440p or 4K source is still better.

### Tested on December 16, 2026

- `npm run remotion:render` (1080p): 1920x1080 H.264 yuv420p, 30 fps, 5.0 s, 306 kB.
- `npm run remotion:render:1440p`: 2560x1440 H.264 yuv420p, 30 fps, 5.0 s, 575 kB. Frame pulled to `workspace/media/remotion-title-1440p-preview.png` and checked for layout.
- `npm run remotion:render:4k`: 3840x2160 H.264 yuv420p, 30 fps, 5.0 s, 1.0 MB.
- `npm run video:youtube -- workspace/media/demo-final.mp4 --height 1440` (the existing 93.5 s, 1280x720 master): output `workspace/media/demo-final-youtube-1440p.mp4`, 2560x1440 H.264 High yuv420p BT.709, AAC 367 kbps 48 kHz stereo, 1:33.6, 49.72 MB, 127 s encode. Loudness check read -14.5 LUFS integrated and -4.0 dBTP true peak. Video bitrate was 4.08 Mbps (overall 4.45 Mbps), below the 16 Mbps reference because the footage is mostly static UI at CRF 16.
- `npm run video:youtube` on a 4.07 s, 1280x720, 30 fps clip cut from `workspace/media/demo-final.mp4` (audio present): output 2560x1440 H.264 High yuv420p BT.709, AAC 354 kbps 48 kHz stereo, 1.23 MB, 4.2 s encode on this CPU. Loudness check read -14.4 LUFS integrated and -4.0 dBTP true peak. Video bitrate was 2.19 Mbps, below the reference, which is expected at constant quality for simple footage.
- Source larger than target: a 2560x1600 test clip with `--height 1440` wrote `ht-1600-youtube-1600p.mp4` at 2560x1600 (native size kept) and passed all output checks.
- `--height 2160 --dry-run`: planned 3840x2160, GOP 15, 2 B-frames, BT.709, AAC 384k. A full 4K encode with `youtube-master.js` was not run; the 4K Remotion render did run.
- `npm run video:1440p` (`scripts/upscale-1440p.js`) on a 2 s 1280x720 test clip: 2560x1440 H.264 High yuv420p, with `color_range=tv`, `color_space=bt709`, `color_primaries=bt709`, and `color_transfer=bt709` confirmed with ffprobe.
- `npm run video` (1080p Playwright pipeline) in a disposable workspace via `HACKATHON_WORKSPACE=/tmp/...` with two card scenes: output 1920x1080 H.264 30 fps + AAC, 7.1 s. The submitted `demo-final.mp4` was not overwritten.
- `npm run upload-video` selects `workspace/media/demo-final-youtube-1440p.mp4` when it exists, supports `--file <path>`, and `--help` works. The Studio upload itself was not run because no browser session exists here.
- `npm run upload-video:api -- --dry-run --thumbnail workspace/media/thumbnail.png`: accepted the 0.29 MB PNG and printed `privacyStatus: unlisted`, `selfDeclaredMadeForKids: False`. A 2.10 MB file was rejected with a clear error.
- Live API upload with `.secrets/client_secret.json` and `.secrets/youtube-token.json`: `workspace/media/demo-final-youtube-1440p.mp4` uploaded to https://youtu.be/8DCYzw4JAH8 as Unlisted, not made for kids (title, description, and tags set; Studio shows SD and HD processing complete). `thumbnails.set` returned HTTP 403 because the channel is eligible for intermediate features but phone verification is not done; the video upload still succeeded. Headless auth printed the Google URL instead of opening a browser.
- Not tested here: OBS MCP live control against OBS, Remotion MCP end-to-end video generation, Gemini TTS.

## 2. Free hosted video generators (need your account)

None of these can be configured from the repo or from this workspace: each needs you to sign in on the provider's site in a browser, and none expose a free API that works without an account. Limits below are from the December 2026 request notes and were not checked live.

| Tool | Listed free allowance | Catch | Best use |
| --- | --- | --- | --- |
| Google Flow (Veo 3.1) | 50 free credits/day, no subscription | About 5 clips/day on Veo 3.1 Lite (4-8 s, 720p) or 2 on Fast; invisible SynthID watermark | Daily cinematic B-roll and hooks |
| ImagineArt | Daily free credits | In-house models only; non-commercial and public on the free plan; no watermark | Clean B-roll exports up to 1080p |
| Dreamina (Seedance 2.0) | 120 free credits/day (US accounts) | About 15-24 s/day at 720p; Dreamina watermark | Quick motion prototypes and transitions |
| WaveSpeedAI | Starter credits (no card) plus free browser face tools | Starter credits do not refill; no platform watermark | Testing top models; talking portrait with up to 30 s audio |
| Wan 2.2 / LTX-Video | Open weights, unlimited locally | Needs a capable local GPU (Wan 2.2 5B outputs 720p) | Zero watermarks, zero rate limits, private generation |
| Fliki | Free forever tier | Basic free limits on duration and exports | Pitch deck PDF to a rough 90-second narrated avatar video |

Status in this workspace:

- No hosting accounts are connected, so nothing here was signed in or configured for these tools. Use them manually in your browser and save exports under `workspace/media/`.
- There is no NVIDIA GPU on this machine (`nvidia-smi` is not available). Wan 2.2 and LTX-Video need your own GPU machine with a suitable Python/ComfyUI setup.
- Check each provider's terms for commercial use, public visibility on free plans, and watermarks before using clips in a judged submission. Label AI-generated clips when required.

## 3. OBS Studio and OBS MCP (desktop only)

OBS Studio is free and open source (https://obsproject.com). It is a desktop app with a GPU encoder, so it is not installed in this headless workspace. Install it on the computer where you record.

Settings for crisp 1440p60 capture:

1. Settings > Video: Base (Canvas) Resolution `2560x1440`; Output (Scaled) Resolution `2560x1440` (keep both identical); Common FPS Values `60`. On a strong GPU, 4K60 (`3840x2160`) is even better for YouTube quality.
2. Settings > Output: Output Mode `Advanced`; Recording > Recording Format `Hybrid MP4` (safe if OBS crashes, still an MP4).
3. Encoder: GPU hardware encoder (NVENC H.264/HEVC on NVIDIA, AMD HW H.264/HEVC on AMD, Apple VT H.264 on macOS). Rate Control `CQP` with CQP `20` to `22`. Keyframe Interval `2`. Preset `Quality` or `P5`/`P6`. Profile `high`.
4. Audio: 48 kHz, Stereo, AAC around 192-320 kbps. Keep one track with all audio.
5. Record the demo to `workspace/media/` and check the file with `ffprobe` before upload. `npm run video:youtube` can then normalize audio and encode the final master.

OBS MCP (`obs` in `.mcp.json`, 148 tools) talks to OBS WebSocket v5:

1. In OBS: Tools > WebSocket Server Settings: enable the server (default port 4455) and set a password.
2. Set `OBS_PASSWORD` in the environment that starts your MCP client (and `OBS_HOST`/`OBS_PORT` if not `localhost`/`4455`).
3. Run `npm run mcp:check -- obs` to confirm the server starts. OBS itself must be open before tool calls that control it.
4. Use it to switch scenes, start and stop recording, and run the one-call mic cleanup chain (Noise Gate, Noise Suppression, Compressor) instead of setting each filter by hand.

The MCP server was smoke-tested for initialization and its 148 tools without OBS running; live OBS control was not tested here. If you do not need the mic cleanup chain, `royshil/obs-mcp` (`npx -y obs-mcp@latest` with `OBS_WEBSOCKET_PASSWORD`) is a smaller alternative.

## 4. FFmpeg 1440p upscale (simple option)

If you only want the one-command Lanczos upscale from the original request:

```bash
ffmpeg -i demo_1080p.mp4 -vf "scale=2560:1440:flags=lanczos" -c:v libx264 -crf 18 -preset fast -c:a copy demo_1440p.mp4
npm run video:1440p -- workspace/media/demo-final.mp4 workspace/media/demo-1440p.mp4
```

The wrapper adds aspect-ratio protection (pad instead of stretch), BT.709 limited-range color tags, High profile, 4:2:0, faststart, and an ffprobe check that fails if the color tags are wrong. On a 2 s test clip it produced 2560x1440 H.264 yuv420p with `color_range=tv`, `color_space=bt709`, `color_primaries=bt709`, and `color_transfer=bt709`. For the best quality, prefer `npm run video:youtube` (section 1), which also normalizes audio and uses CRF 16, preset slow, and YouTube's GOP and B-frame settings.

## 5. Remotion (installed, renders locally)

Remotion renders React compositions to video on this machine, with no watermark and no render fee.

- Packages installed in the root project: `remotion`, `@remotion/cli`, `react`, `react-dom` (Remotion 4.0.550, React 19).
- Source: `video/index.ts` (entry), `video/Root.tsx` (compositions), `video/TitleCard.tsx` (animated title card).
- Compositions: `TitleCard` (1920x1080), `TitleCard1440p` (2560x1440), `TitleCard4K` (3840x2160); all 30 fps, 150 frames (5 seconds), default props for the ConstructEd 2026 Unstuck card.

```bash
npm run remotion:studio         # open Remotion Studio preview in a browser (not run in this headless workspace)
npm run remotion:render         # 1080p -> workspace/media/remotion-title.mp4
npm run remotion:render:1440p   # 1440p -> workspace/media/remotion-title-1440p.mp4
npm run remotion:render:4k      # 4K   -> workspace/media/remotion-title-4k.mp4
```

Change card text or colors per render:

```bash
npm run remotion:render:1440p -- --props='{"kicker":"ConstructEd 2026","title":"Unstuck","tagline":"The Algebra Coach That Finds the Step","footnote":"Live demo","accent":"#FF6B3D","background":"#0B1220"}'
```

- Scripts go through `scripts/remotion-run.js`, which loads `scripts/_runtime.js` so Linux containers get the Chrome libraries in `~/.local/chrome-sysroot` and the fonts config. Without it, Chrome Headless Shell fails with `libnspr4.so: cannot open shared object file`.
- For another composition: `node scripts/remotion-run.js render video/index.ts <CompositionId> workspace/media/<name>.mp4 --codec=h264 --crf=16 --pixel-format=yuv420p`.
- Remotion MCP (`rohit050713/remotionMcpServer`) is built in `vendor/remotion-mcp-server` and exposes 5 tools: project scaffolding, beat analysis, preview snapshots, and headless renders. Python packages `librosa`, `numpy`, `scipy`, and `google-genai` are installed. `GEMINI_API_KEY` is optional for TTS.
- Remotion skills: 14 `remotion-*` skills installed in `.agents/skills/` (best practices, captions, create, elements, multimedia, render, studio, and more). Load the relevant skill before writing Remotion code.
- First render downloads Remotion's Chrome Headless Shell (about 102 MB, cached in `node_modules/.remotion/`). If the download is blocked, pass `--browser-executable /path/to/chrome`.
- License: Remotion is free for individuals and teams of up to 3 people (https://www.remotion.pro/license).

## 6. Upload paths (always Unlisted, always not made for kids)

Every upload path below must use **Unlisted** and **"No, it's not made for kids."** Our scripts force it in code; the MCP tools have their own defaults, so pass the values explicitly.

### A. `npm run upload-video:api` (strict Python uploader, recommended default)

`scripts/youtube-api-upload.py` is modeled on Google's official `youtube/api-samples` `python/upload_video.py` (the upstream sample is still Python 2, so this is a Python 3 port).

Enforced in code:

- OAuth scope: `https://www.googleapis.com/auth/youtube.upload` only.
- `privacyStatus: "unlisted"` always. No CLI option changes it.
- `selfDeclaredMadeForKids: false` always.
- Optional `--thumbnail` (`.jpg`, `.jpeg`, or `.png`, under 2 MB) is set with `thumbnails.set` under the same scope; 1280x720 is YouTube's recommended size.
- Rejects titles over 100 characters and em dashes in title or description.
- Resumable upload with 8 MB chunks and retries on HTTP 500/502/503/504 and network errors.

Custom thumbnails (`--thumbnail`) also need the channel to have intermediate features enabled. If the channel is only "Eligible" (phone verification not done), `thumbnails.set` returns HTTP 403 and the uploader still completes the video upload without a custom thumbnail. Enable it in YouTube Studio > Settings > Channel > Feature eligibility > Intermediate features > Verify phone number.

One-time Google Cloud setup:

1. Create or select a project at https://console.cloud.google.com. There is no fee for the YouTube Data API itself.
2. APIs & Services > Library: enable **YouTube Data API v3**.
3. OAuth consent screen (Google Auth Platform > Audience): External; add your own Google account as a test user while the app is in Testing.
4. Google Auth Platform > Clients > Create client > Desktop app (in the older console: APIs & Services > Credentials > Create credentials > OAuth client ID > Desktop app). If the console offers a JSON download, save it. If it does not, open the client > Information and summary > Add secret, copy the new client secret, and build `.secrets/client_secret.json` with this `installed` shape: `{"installed":{"client_id":"...","project_id":"...","auth_uri":"https://accounts.google.com/o/oauth2/auth","token_uri":"https://oauth2.googleapis.com/token","auth_provider_x509_cert_url":"https://www.googleapis.com/oauth2/v1/certs","client_secret":"...","redirect_uris":["http://localhost"]}}`.
5. Save it as `.secrets/client_secret.json` (gitignored, mode 0600). You can also set `YOUTUBE_CLIENT_SECRETS` to another path. Never paste secrets into chat, code, or repo files.
6. Run the first upload with a browser available for Google sign-in. On a headless machine (no display), the script prints the sign-in URL and waits for the localhost redirect instead of opening a browser. Set `YOUTUBE_NO_BROWSER=1` to force URL-only mode on a desktop. The token is cached at `.secrets/youtube-token.json` (gitignored, mode 0600).

```bash
# Validate file, metadata, and thumbnail without calling Google:
npm run upload-video:api -- --file workspace/media/demo-final-youtube-1440p.mp4 --title "Unstuck: The Algebra Coach That Finds the Step" --description "Demo for ConstructEd 2026. Unlisted." --keywords "hackathon,education,algebra" --category 27 --thumbnail workspace/media/thumbnail.png --dry-run

# Real upload (always Unlisted, not made for kids):
npm run upload-video:api -- --file workspace/media/demo-final-youtube-1440p.mp4 --title "Unstuck: The Algebra Coach That Finds the Step" --description "Demo for ConstructEd 2026. Unlisted." --keywords "hackathon,education,algebra" --category 27 --thumbnail workspace/media/thumbnail.png
```

Categories: `27` Education, `28` Science & Technology, `22` People & Blogs. The script prints the video URL; add it to `workspace/devlog.json` as `videoUrl`.

Quota: the YouTube Data API has no per-call fee. Each project has a daily upload cap for `videos.insert`, separate from the shared 10,000 units/day quota. Your notes list 100 uploads/day for `videos.insert`; Google sets this and can change it. Check https://developers.google.com/youtube/v3/determine_quota_cost and Cloud Console quotas. The script costs 1 unit per upload in the shared quota.

### B. `npm run upload-video` (YouTube Studio via saved browser session)

Playwright drives YouTube Studio with `.sessions/` or `STORAGE_STATE_JSON`. It uploads `workspace/media/demo-final-youtube-1440p.mp4` when that file exists, else `workspace/media/demo-final.mp4`. Pass `--file <path>` to choose another file. It forces Unlisted, asserts Unlisted and "No, it's not made for kids", and writes `videoUrl` to `devlog.json`. `hackathontools ship` and `hackathontools pipeline` build the 1440p master with `youtube-master.js` before this step. Good fallback when you hit the API upload cap or have no Cloud project.

### C. YouTube MCP Server (`youtube` in `.mcp.json`, 43 tools)

`pauling-ai/youtube-mcp-server` (pip `youtube-studio-mcp`). Tools for upload, update, thumbnails, playlists, analytics, retention, comments, reporting, SEO, and transcripts, plus client-side daily quota tracking.

- Needs `.secrets/client_secret.json` (env `YOUTUBE_MCP_CLIENT_SECRET` points there).
- Uses broad scopes: full `youtube`, `youtube.upload`, `youtube.force-ssl`, readonly, analytics, and analytics-monetary. Use it when you want analytics or metadata tools; use `upload-video:api` when you want the smallest scope.
- Run `youtube_auth` once to sign in. Token: `~/.youtube-mcp/token.json`.
- **`youtube_upload_video` defaults to `private`.** Always pass `privacy_status: "unlisted"`. It hard-codes not made for kids. Use `youtube_set_thumbnail` for a thumbnail under 2 MB, and never pass Public or Private to `youtube_update_video`.

### D. YouTube Uploader MCP (`youtube-uploader` in `.mcp.json` when the secret exists, 8 tools)

`anwerj/youtube-uploader-mcp` 0.3.2 binary at `~/.local/bin/youtube-uploader-mcp`. Workflow: `authenticate` (get URL), `accesstoken` (exchange code), `channels`, then `upload_video`; `update_video` handles custom thumbnails (under 2 MB), subtitles, playlists, changed visibility, and synthetic-content disclosure; `list_videos` checks uploads.

- **`upload_video` defaults to `private`.** Always pass `status: "unlisted"` and `made_for_kids: false`. Never use Public or Private.
- Subtitle upload needs the broader `youtube.force-ssl` scope; if you authenticated before that scope was added, delete `.secrets/youtube-uploader/` cache and rerun `authenticate` and `accesstoken`.
- `npm run setup:mcp` adds this server only when `.secrets/client_secret.json` exists (the binary exits at startup without it).

### E. GitHub copy (always)

Every repository must be public, and every demo video must also go on GitHub. After the YouTube upload:

1. Upload the video file to GitHub (a GitHub Release asset or a file in the repository).
2. Link the video in the GitHub README, and link the GitHub Release if the video is attached to one.
3. Open the repository and the video link in a logged-out browser and confirm both work.

If the project repository is GitLab-only, put the video and its link on GitHub in `ashtonfang1/hackathontools` or a dedicated public GitHub repository. The YouTube upload stays Unlisted and not made for kids. See `AGENTS.md` and `README.md`.

## 7. Readiness checklist

Done in this repo:

- Remotion installed; 1080p, 1440p, and 4K `TitleCard` renders passed. Remotion MCP server built; 14 Remotion skills installed.
- `workspace/media/demo-final-youtube-1440p.mp4` built from the 93.5 s demo: 2560x1440 H.264 High yuv420p BT.709, AAC 367 kbps 48 kHz stereo, 49.72 MB, -14.5 LUFS, -4.0 dBTP.
- `npm run video:youtube` (`scripts/youtube-master.js`) tested on clips, including a larger-than-target source; 4K path dry-run checked.
- `npm run video:1440p` Lanczos upscale tested with BT.709 tags verified.
- `npm run video` 1080p pipeline tested in a disposable workspace. `upload-video`, `upload-video:api`, and the `ship`/`pipeline` commands use the 1440p master.
- Python 3 YouTube Data API uploader with enforced Unlisted, not made for kids, and optional thumbnail; dry-run and validation tested, and live OAuth upload verified on the 1440p master (https://youtu.be/8DCYzw4JAH8). Custom thumbnails still need channel phone verification.
- OBS MCP, FFmpeg MCP, FFmpeg MCP Lite, Remotion MCP, YouTube MCP, and Context Mode configured in `.mcp.json` and smoke-tested (16 servers pass; `youtube-uploader` verified separately with a dummy secret).
- Subagent and skill stack installed: 172 VoltAgent agents, 10 slash commands, 100 skills.

Needs you:

- YouTube custom thumbnails: the channel (lingforever) is Eligible for intermediate features but has not verified a phone number. Verify it in YouTube Studio > Settings > Channel > Feature eligibility > Intermediate features > Verify phone number, then set the thumbnail (`.secrets/client_secret.json` and the upload-scope `.secrets/youtube-token.json` are already saved in this workspace).
- Accounts for Google Flow, ImagineArt, Dreamina, WaveSpeedAI, and Fliki.
- A desktop with OBS Studio (and WebSocket server enabled) for 1440p60/4K60 capture and OBS MCP control, or a GPU machine for Wan 2.2 / LTX-Video.
- A final upload check after YouTube finishes processing.
