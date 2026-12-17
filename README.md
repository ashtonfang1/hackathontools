# Ice in My Veins - ARTAN (60 fps motion lyric film)

A frame by frame lyric film for **ARTAN - Ice in My Veins**, rebuilt as a 60 fps, image led, motion first cut.
Every lyric scene plays a real moving stock video clip from a dedicated motion pack, one pack per typography system. Words stay sparse, the camera dives 10x into the focus word until it covers 70% to 86% of the frame, and every cut uses a motion transition with the outgoing clip still playing.

![poster](media/poster.jpg)

## Watch

- [Final video (MP4, 1920x1080, 60 fps, 2:36, 83 MB)](ice-in-my-veins-lyric-video.mp4)
- [GitLab raw link](https://gitlab.com/ashtonfang1-group/lilt/-/raw/main/ice-in-my-veins-lyric-video.mp4)
- [6 second test clip, first 3 lyric scenes](media/test-clip/ice-in-my-veins-test-clip-6s.mp4) (starts on the incoming zoom through at 12.56s)
- [Contact sheet, 1 frame per second (PNG)](media/test-clip/contact-sheet.png) and [JPG copy](media/test-clip/contact-sheet.jpg)
- [Storyboard JSON](storyboard.json) and [printed storyboard table](media/storyboard-table.txt)
- [Motion pack sheet, 3 frames per clip](media/story-assets-sheet.jpg)
- [All 41 lyric scenes in one sheet, one key word frame per scene](media/scene-sheet.jpg)
- [Still frames](media/stills)

## What is in this cut

- **Real moving backgrounds, not drift.** 25 stock video clips from Mixkit, five per typography pack. Each clip is trimmed or looped to 8 seconds (two short clips hold their last frame for the final fraction of a second), scaled to 1920x1080, converted to 60 fps with frame blending and stored in `assets/video/<pack>/`. The renderer plays the actual frames of the clip, so water, snow, glass, neon, sparks and city lights move on their own.
- **60 fps end to end.** Every clip is 60 fps, every frame is rendered at 60 fps, and the master is encoded at 60 fps with H.264 High and AAC 192k stereo.
- **Smooth transitions between different clips.** 11 transition types rotate across the 41 lyric scenes: zoom through, whip pan left and right, flash cut, diagonal, circle and bar mask wipes, shard wipe, perspective flip, glitch slice and roll wipe. The outgoing scene keeps playing through the cut, so the two moving clips blend instead of freezing on a still. The soft transitions (zoom through, whips, mask wipes, shard wipe, roll) blend both clips; perspective flip turns the card at midpoint; flash cut and glitch slice use a short flash or slice over the still moving clips.
- **10x camera dive into the focus word.** Every lyric scene ends with a camera dive into its focus word. The word grows 10x and fills 70% to 86% of the frame width before the cut.
- **Sparse text, no decoration.** At most one hero word and one small whisper word are on screen at once. No corner labels, no HUD, no counters, no icons, no faces, no emoji, no decorative dashes or lines around words.
- **Five typography systems in fixed rotation:** `BRUTAL_STACK` (9 scenes), `EDITORIAL_MIX` (8), `OUTLINE_FILL` (8), `UI_OVERLAY` (8), `KINETIC_GRID` (8). No style, layout variant, camera move, clip, transition or atmosphere repeats on two scenes in a row, and all 41 scene combinations are unique.
- **Storyboard first.** `storyboard.json` is built from word level timings before any frame is drawn. It holds 41 lyric scenes from 12.56s to 135.41s (each 2.00 to 4.00 seconds), an intro from 0 to 12.56s and an outro from 135.41s to 155.92s. All 292 word hits are covered once.
- **Beat reactive punch at 94 BPM:** scale punch, glow spike and RGB split chromatic aberration on key word hits, scene starts and bar downbeats.

## Motion packs

Each typography system owns five clips. A lyric scene only uses clips from its own pack.

| Pack | Style | Clips (Mixkit ID) |
|---|---|---|
| `brutal` | BRUTAL_STACK | Ice field flyover (26939), Ice melt close (46621), Ice crystals (1612), Ice shelf river (2572), Icebergs bay (48402) |
| `editorial` | EDITORIAL_MIX | Rain lake (18312), Rain window (2846), Snow alps (4283), Snow forest (35040), Moon haze (4433) |
| `outline` | OUTLINE_FILL | Neon triangle (35327), Neon tunnel (38), Neon X (35338), Crystal shards (47282), Pink sparkles (18151) |
| `glass` | UI_OVERLAY | Glass shatter (28860), Water splash (51945), Waterfall (572), Blue particles (18140), Purple bokeh (1357) |
| `kinetic` | KINETIC_GRID | Light trails (4240), City night (40640), Sparks (4064), Space vortex (31562), Fireworks (4157) |

## Quick facts

| | |
|---|---|
| Video | 1920x1080, 60 fps, 2:35.92, H.264 High 4.0 Mbps + AAC 192k stereo 48 kHz, about 83 MB |
| Lyric scenes | 41 (12.56s to 135.41s) |
| Intro / outro | 0s to 12.56s / 135.41s to 155.92s |
| Lyric lines / word hits | 33 / 292 |
| Type split | BRUTAL 9, EDITORIAL 8, OUTLINE 8, UI 8, KINETIC 8 |
| Motion clips | 25 clips, 5 per typography pack, 8 seconds each, 60 fps |
| Camera moves / transitions | 15 / 11 |
| Focus dive | 10x zoom, final word width 70% to 86% of frame |
| Song | ARTAN - Ice in My Veins (94 BPM) |

## Rebuild it

Requires Node 20 or newer and `ffmpeg-static` (installed by npm).

```
npm install
npm run assets         # validate the packs, write assets/manifest.json and media/story-assets-sheet.jpg
npm run plates         # OPTIONAL: the 25 normalized clips are already in assets/video. Rebuild them with npm run plates -- --fetch (downloads the Mixkit sources listed in clips.json into SRC_DIR, default /tmp/final_src, then normalizes them; add -- --meta-only to rewrite clips.json only)
npm run frames         # extract 480 frames per clip to /tmp/ice-frames (about 1.5 GB, not committed)
npm run storyboard     # rebuild storyboard.json and media/storyboard-table.txt
npm run contact-sheet  # 1 fps frames and contact sheet for the 6s test window
npm run test-clip      # render the 6.13s test clip of the first 3 lyric scenes at 60 fps
npm run stills         # regenerate the JPG stills in media/stills/
npm run render:chunk   # eight chunks, concat and re-encode to the master with audio
npm run scene-sheet    # one key word frame per lyric scene from the master, saved to media/scene-sheet.jpg
```

`npm run render` gives the same cut in one pass. The delivered master was built with `npm run render:chunk`: eight frame aligned chunks at 0, 19.5, 39, 58.5, 78, 97.5, 117, 136.5 and 155.922 seconds, each rendered at 60 fps, then concatenated, encoded once at crf 26 preset medium and muxed with the song at AAC 192k.

`scripts/render-story.mjs` accepts `--stills "13.5,32.5" --outdir --format png|jpg --quality 88 --clean`, `--contact-sheet --from 12.56 --to 18.70 --outdir`, and video options `--from`, `--to`, `--out`, `--crf`, `--preset`, `--noaudio`, `--fps`. Frames are piped straight into ffmpeg. Set `ICE_FRAMES_DIR` to read frames from a folder other than `/tmp/ice-frames`.

The 6s test clip starts at 12.56s, so its first frames are the incoming zoom through from the intro into scene 1. The six contact sheet frames are taken at 13.06, 14.06, 15.06, 16.06, 17.06 and 18.06 seconds, one per second.

The renderer is deterministic. `storyboard.json` drives every scene. `src/story-renderer.mjs` loads the clip frames, handles transitions and beat FX. `src/story-scene.mjs` draws the moving clip, grade, atmosphere, hero words, focus word and whisper word. `src/story-type.mjs` holds the five word animation systems. `src/story-render/{cinema,intro,outro}.mjs` holds the intro and outro. `src/story-living.mjs` holds the video plate drawer, atmosphere layers and film grain.

## Project layout

```
storyboard.json                 storyboard for intro, 41 lyric scenes and outro
assets/video/<pack>/*.mp4       25 normalized 60 fps motion clips (5 per pack)
assets/video/clips.json         clip metadata, source IDs, source URLs and licenses
assets/manifest.json            pack manifest used by the renderer
src/story-renderer.mjs          timeline, frame loading, transitions, beat FX
src/story-scene.mjs             lyric scene: moving clip, camera dive, words, atmosphere
src/story-type.mjs              five word animation systems
src/story-living.mjs            video plate drawer, atmosphere, grain
src/story-render/cinema.mjs     shared intro and outro plate and title drawing
src/story-render/intro.mjs      cold open: snow forest, glass shatter, icebergs, title dive
src/story-render/outro.mjs      closing montage: glass, icebergs, moon, water, title hold
src/story-assets.mjs            manifest loader and cached 60 fps frame reader
src/story-util.mjs              easing, metrics, beat helpers, tracked text
src/fonts.mjs                   font file list
scripts/asset-packs.mjs         five motion packs, palettes, grades, cameras, transitions
scripts/storyboard-plan.mjs     scene plan: timings, notes, focus hints, atmosphere sets
scripts/build-storyboard.mjs    validates and prints storyboard.json and the scene table
scripts/build-video-plates.mjs  normalizes the 25 source clips to 60 fps 1080p plates
scripts/build-story-assets.mjs  validates the packs, writes the manifest and motion sheet
scripts/extract-video-frames.mjs extracts 480 frames per clip for the renderer
scripts/render-story.mjs        stills, contact sheet and video renderer
scripts/render-chunks.sh        chunked master render, concat and encode
scripts/build-scene-sheet.mjs   41 scene overview sheet from the rendered master
package.json, package-lock.json scripts and pinned dependencies
public/ice-in-my-veins.mp3      song audio
public/fonts/                   Poppins, Instrument Serif, Archivo Black, Anton, DM Mono
media/test-clip/                6s test clip, 1 fps frames, contact sheet PNG and JPG
media/storyboard-table.txt      printed storyboard table
media/story-assets-sheet.jpg    motion pack overview, 3 frames per clip
media/scene-sheet.jpg           all 41 lyric scenes at a glance
media/poster.jpg                poster frame from this cut (10.5s)
media/stills/                   selected frames from this cut
```

## Notes

- Song and lyrics: ARTAN. This is a fan made lyric video. Lyrics follow the official wording and timings.
- Background clips are from Mixkit (mixkit.co). Each clip keeps its Mixkit source ID and license in `assets/video/clips.json` and `assets/manifest.json`. Mixkit clips are free to use in video projects; check mixkit.co/license for the exact terms of each clip.
- Veo was not available on the connected ElevenLabs plan (it needs a paid plan), so the backgrounds are real stock motion clips rather than generated video.
- Fonts are from Google Fonts under the Open Font License: Poppins, Instrument Serif, Archivo Black, Anton, DM Mono.
- Built with `@napi-rs/canvas` for drawing and `ffmpeg` for encoding.
- Earlier cuts (the SVG icon cut and the per word ice PNG cut) remain in the GitLab git history.
