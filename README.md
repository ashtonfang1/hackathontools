# Ice in My Veins - ARTAN (60 fps image filled lyric film)

A frame by frame lyric film for **ARTAN - Ice in My Veins**, rebuilt so the words are the picture.
Every scene shows multi word phrases that build word by word on the lyric hits. Every word is filled with a custom image chosen to match the lyric: ice veins, frost, flames, liquid gold, cash engraving, a rotary telephone, velvet, a studio microphone, storm clouds, a night road and more. Backgrounds are calm, dark, graded stock video clips picked to fit the lyric, with no neon, no bokeh circles, no fireworks and no vortex rings. The camera dives into the focus word at the end of every scene until it covers 70% to 84% of the frame width.

![poster](media/poster.jpg)

## Watch

- [Final video (MP4, 1920x1080, 60 fps, 2:36, 69 MB)](ice-in-my-veins-lyric-video.mp4)
- [GitLab raw link](https://gitlab.com/ashtonfang1-group/lilt/-/raw/main/ice-in-my-veins-lyric-video.mp4)
- [6 second test clip, first 3 lyric scenes](media/test-clip/ice-in-my-veins-test-clip-6s.mp4) (starts on the incoming zoom through at 12.56s)
- [Contact sheet, 1 frame per second (PNG)](media/test-clip/contact-sheet.png) and [JPG copy](media/test-clip/contact-sheet.jpg)
- [Storyboard JSON](storyboard.json) and [printed storyboard table](media/storyboard-table.txt)
- [Custom word art library, all 20 images](media/wordart-sheet.jpg)
- [Motion pack sheet, 3 frames per clip](media/story-assets-sheet.jpg)
- [All 41 lyric scenes in one sheet, one focus phrase frame per scene](media/scene-sheet.jpg)
- [Still frames](media/stills)

## What is in this cut

- **Multiple words at a time.** Every lyric scene is built from 1 to 3 multi word phrases (67 phrases in total). Words land one by one on their lyric hits and stay on screen together as a block, so the line reads as a phrase instead of a single flashing word. No single word scenes, no corner labels, no HUD, no icons, no faces, no emoji, no decorative lines.
- **Custom images inside the letters.** Each phrase fills its letter shapes with one of 20 custom generated images that match the lyric. The image drifts, zooms and sweeps a sheen inside the letters while the phrase is on screen, with a dark outer rim, a pale light rim, a soft shadow and a bottom shade for contrast. The intro and outro title `ICE IN MY VEINS` uses the ice veins image.
- **More word animation.** Words slam in with ghosts (`BRUTAL_STACK`), rise and settle (`EDITORIAL_MIX`), start as a bold outline and flood with the image (`OUTLINE_FILL`), pop with a glass sheen (`UI_OVERLAY`), or snap in letter by letter (`KINETIC_GRID`). Every word keeps bobbing, swaying, breathing and pulsing with the beat while it is on screen, and the image inside the letters keeps moving too.
- **Calm backgrounds matched to the lyrics.** 26 real 60 fps Mixkit clips, each graded dark, desaturated and softened in ffmpeg (`eq=saturation=0.45:brightness=-0.06:contrast=0.97,gblur=sigma=1.8`) and then washed with a dark grade and a soft scrim in the renderer. Ice field for "I keep going", rain lake for "round and round", ocean bay for "in these circles", waterfall for "when I'm ever gon' change", city night for "can't be sure", icebergs for "of my purpose", snow alps for "ice in my veins", frozen lake for "cold hearted", cocktail bar for "I swear", light trails for "I'm fine", ice melt for "lying", starry night for "really", cold forest for "care about me", glass shatter for "ice in my veins", storm sea for "it's strange", storm sky for "uninviting", road at dawn for "riding alone", gin over ice for "putting in a shift", city traffic for "money conversations", rain window for "telephone", city at night for "left alone", city at dusk for "but I feel alone", river for "I keep going", snow forest for "really cold" and "this song", crystal shards for "lying", fire for "I'm trying". No neon signs, no bokeh circles, no fireworks, no vortex rings.
- **Calm atmosphere layers.** Snow, rain, dust, embers, ice shards, mist, ash and tiny star glints replace the old bokeh orbs, vortex rings and spark arcs. Counts and opacity are low so the words stay in front.
- **Smooth transitions between different clips.** 10 transition types rotate across the 41 lyric scenes: zoom through, whip pan left and right, flash cut, diagonal and bar mask wipes, shard wipe, perspective flip, glitch slice and roll wipe. The circle mask wipe is gone. The outgoing scene keeps playing through the cut, so two moving clips blend instead of freezing on a still.
- **Camera dive into the focus word.** Every lyric scene ends with a camera dive into the focus word inside its phrase. The word grows 2.2x to 3.0x and fills 70% to 84% of the frame width before the cut.
- **Five typography systems in fixed rotation:** `BRUTAL_STACK` (9 scenes), `EDITORIAL_MIX` (8), `OUTLINE_FILL` (8), `UI_OVERLAY` (8), `KINETIC_GRID` (8). No style, layout variant, camera move, clip, transition or motion repeats on two scenes in a row, and all 41 scene combinations are unique.
- **Storyboard first.** `storyboard.json` is built from word level timings before any frame is drawn. It holds 41 lyric scenes from 12.56s to 135.41s (each 1.80 to 4.39 seconds), an intro from 0 to 12.56s and an outro from 135.41s to 155.92s. All 292 word hits are covered once.
- **60 fps end to end.** Every clip is 60 fps, every frame is rendered at 60 fps, and the master is encoded at 60 fps with H.264 High and AAC 192k stereo.
- **Beat reactive punch at 94 BPM:** a small scale punch, a faint cool glow and a light cool split on key word hits, scene starts and bar downbeats.

## Word art themes

| Theme | Image | Used for |
|---|---|---|
| `ice-veins` | Glowing blue ice cracks | "ice in my veins", "I keep going", title |
| `frost` | Frost crystals on dark glass | "cold hearted", "I'm fine", "left alone", "I swear" |
| `snowpines` | Snow covered pines in blue night | "really cold" |
| `flames` | Orange flames on black | "I'm trying" |
| `melt` | Melting ice cube on dark stone | "gon' change", "putting in a shift", "I keep going" |
| `ripples` | Concentric water ripples | "round and round", "in these circles" |
| `ocean` | Dark teal ocean swell | "of my purpose" |
| `shatter` | Cracked glass burst | "lying", "I'm fine" |
| `gold` | Liquid gold swirl | "I swear", "in the ritz" |
| `velvet` | Red velvet folds | "care about me", "to my lips" |
| `smoke` | Silver smoke on black | "sometimes I just", "feel like", "talking crazy", "I'm honestly" |
| `stardust` | Blue and violet nebula | "and I wonder" |
| `stormclouds` | Dark storm clouds | "it's strange", "uninviting", "do me wrong" |
| `nightcity` | City skyline across water | "feel like I got", "rather be here", "everybody with me" |
| `nightroad` | Empty road toward mountains | "if I told you that", "riding alone" |
| `horizon` | Dawn road to distant peaks | "can't be sure", "ahead of me", "to better me", "of my purpose" |
| `cash` | Green engraved banknote lines | "money conversations" |
| `phone` | Rotary telephone on a desk | "on the telephone" |
| `mic` | Golden studio microphone | "this song" |
| `tangled` | Tangled steel wires | "it's complicated", "so many decisions" |

## Motion packs

Each typography system owns its own clips. A lyric scene only uses clips from its own pack.

| Pack | Style | Clips (Mixkit ID) |
|---|---|---|
| `brutal` | BRUTAL_STACK | Ice field flyover (26939), Icebergs bay (48402), Ice melt close (46621), Electric storm over the sea (4059), City traffic at night (11) |
| `editorial` | EDITORIAL_MIX | Rain lake (18312), Snow alps (4283), Starry night (4148), Storm sky (9704), Rain window (2846), Snow forest (35040) |
| `outline` | OUTLINE_FILL | Ocean bay (1954), Frozen lake (3404), Cold forest (47655), Road at dawn (52452), City at night (49878), City at dusk (4308), Crystal shards (47282) |
| `glass` | UI_OVERLAY | Waterfall (572), Cocktail at the bar (43964), Glass shatter (28860), Gin over ice (26247), Forest river (4374) |
| `kinetic` | KINETIC_GRID | City night (40640), Light trails (4240), Flames on black (52312) |

## Quick facts

| | |
|---|---|
| Video | 1920x1080, 60 fps, 2:35.92, H.264 High 3.3 Mbps + AAC 192k stereo 48 kHz, 69 MB |
| Lyric scenes | 41 (12.56s to 135.41s) |
| Intro / outro | 0s to 12.56s / 135.41s to 155.92s |
| Lyric lines / word hits | 33 / 292 |
| Phrases | 67 multi word phrases, 1 to 3 per scene |
| Word art themes | 20 custom images |
| Type split | BRUTAL 9, EDITORIAL 8, OUTLINE 8, UI 8, KINETIC 8 |
| Motion clips | 26 clips, 8 seconds each, 60 fps, graded calm |
| Camera moves / transitions | 15 / 10 (no circle mask) |
| Atmosphere layers | 8 calm kinds (snow, rain, dust, embers, shards, mist, ash, glints) |
| Focus dive | 2.2x to 3.0x zoom, final word width 70% to 84% of frame |
| Song | ARTAN - Ice in My Veins (94 BPM) |

## Rebuild it

Requires Node 20 or newer and `ffmpeg-static` (installed by npm).

```
npm install
npm run assets         # validate the packs and word art, write assets/manifest.json, media/story-assets-sheet.jpg and media/wordart-sheet.jpg
npm run plates         # OPTIONAL: the 26 normalized clips are already in assets/video. Rebuild them with npm run plates -- --fetch (downloads the Mixkit sources listed in clips.json into SRC_DIR, default /tmp/final_src, then normalizes them with the calm filter; add -- --meta-only to rewrite clips.json only)
npm run frames         # extract 480 frames per clip to /tmp/ice-frames (about 1.5 GB, not committed)
npm run storyboard     # rebuild storyboard.json and media/storyboard-table.txt
npm run contact-sheet  # 1 fps frames and contact sheet for the 6s test window
npm run test-clip      # render the 6.13s test clip of the first 3 lyric scenes at 60 fps
npm run stills         # regenerate the JPG stills in media/stills/
npm run render:chunk   # eight chunks, concat and re-encode to the master with audio
npm run scene-sheet    # one focus phrase frame per lyric scene from the master, saved to media/scene-sheet.jpg
```

`npm run render` gives the same cut in one pass. The delivered master was built with `npm run render:chunk`: eight frame aligned chunks at 0, 19.5, 39, 58.5, 78, 97.5, 117, 136.5 and 155.922 seconds, each rendered at 60 fps, then concatenated, encoded once at crf 26 preset medium and muxed with the song at AAC 192k.

`scripts/render-story.mjs` accepts `--stills "13.5,32.5" --outdir --format png|jpg --quality 88 --clean`, `--contact-sheet --from 12.56 --to 18.70 --outdir`, and video options `--from`, `--to`, `--out`, `--crf`, `--preset`, `--noaudio`, `--fps`. Frames are piped straight into ffmpeg. Set `ICE_FRAMES_DIR` to read frames from a folder other than `/tmp/ice-frames`.

The 6s test clip starts at 12.56s, so its first frames are the incoming zoom through from the intro into scene 1. The six contact sheet frames are taken at 13.06, 14.06, 15.06, 16.06, 17.06 and 18.06 seconds, one per second.

The renderer is deterministic. `storyboard.json` drives every scene. `src/story-renderer.mjs` loads the clip frames, handles transitions and beat FX. `src/story-scene.mjs` draws the moving clip, grade, scrim, atmosphere, hero phrases and focus phrase. `src/story-type.mjs` is the image filled word art engine. `src/story-render/{cinema,intro,outro}.mjs` holds the intro and outro. `src/story-living.mjs` holds the video plate drawer, calm atmosphere layers and film grain.

## Project layout

```
storyboard.json                 storyboard for intro, 41 lyric scenes and outro
assets/video/<pack>/*.mp4       26 normalized 60 fps calm motion clips
assets/video/clips.json         clip metadata, source IDs, source URLs and licenses
assets/wordart/*.jpg            20 custom word art images (1248x832)
assets/manifest.json            pack and word art manifest used by the renderer
src/story-renderer.mjs          timeline, frame loading, transitions, beat FX
src/story-scene.mjs             lyric scene: moving clip, camera dive, phrases, atmosphere
src/story-type.mjs              image filled word art engine and five entrance systems
src/story-living.mjs            video plate drawer, calm atmosphere, grain
src/story-render/cinema.mjs     shared intro and outro plate, title art and artist drawing
src/story-render/intro.mjs      cold open: snow forest, glass shatter, icebergs, title dive
src/story-render/outro.mjs      closing montage: glass, icebergs, starry night, gin over ice, title hold
src/story-assets.mjs            manifest loader, word art loader and cached 60 fps frame reader
src/story-util.mjs              easing, metrics, beat helpers, tracked text
src/fonts.mjs                   font file list
scripts/word-themes.mjs         20 word art themes with rim, lift and meaning
scripts/asset-packs.mjs         five motion packs, palettes, grades, cameras, transitions, motions
scripts/storyboard-plan.mjs     scene plan: timings, clips, focus words, phrases and themes
scripts/build-storyboard.mjs    validates and prints storyboard.json and the scene table
scripts/build-video-plates.mjs  normalizes the 26 source clips to 60 fps 1080p calm plates
scripts/build-story-assets.mjs  validates packs and word art, writes the manifest and both sheets
scripts/extract-video-frames.mjs extracts 480 frames per clip for the renderer
scripts/render-story.mjs        stills, contact sheet and video renderer
scripts/render-chunks.sh        chunked master render, concat and encode
scripts/build-scene-sheet.mjs   41 scene overview sheet from the rendered master
package.json, package-lock.json scripts and pinned dependencies
public/ice-in-my-veins.mp3      song audio
public/fonts/                   Poppins, Instrument Serif, Archivo Black, Anton, DM Mono
media/test-clip/                6s test clip, 1 fps frames, contact sheet PNG and JPG
media/storyboard-table.txt      printed storyboard table
media/wordart-sheet.jpg         all 20 custom word art images
media/story-assets-sheet.jpg    motion pack overview, 3 frames per clip
media/scene-sheet.jpg           all 41 lyric scenes at a glance
media/poster.jpg                poster frame from this cut
media/stills/                   selected frames from this cut
```

## Notes

- Song and lyrics: ARTAN. This is a fan made lyric video. Lyrics follow the official wording and timings.
- Background clips are from Mixkit (mixkit.co). Each clip keeps its Mixkit source ID and license in `assets/video/clips.json` and `assets/manifest.json`. Mixkit clips are free to use in video projects; check mixkit.co/license for the exact terms of each clip.
- Word art images are custom generated for this film and stored in `assets/wordart/`.
- Veo was not available on the connected ElevenLabs plan (it needs a paid plan), so the backgrounds are real stock motion clips rather than generated video.
- Fonts are from Google Fonts under the Open Font License: Poppins, Instrument Serif, Archivo Black, Anton, DM Mono.
- Built with `@napi-rs/canvas` for drawing and `ffmpeg` for encoding.
- Earlier cuts (the SVG icon cut, the per word ice PNG cut and the v3 single word cut) remain in the GitLab git history.
