# Ice in My Veins - ARTAN (60 fps image filled lyric film with per word shapes and motion)

A frame by frame lyric film for **ARTAN - Ice in My Veins**, rebuilt so every word is its own picture and every word moves its own way.
Every scene shows multi word phrases that build word by word on the lyric hits. Every word is filled with a custom image chosen to match the lyric: ice veins, frost, flames, liquid gold, cash engraving, a rotary telephone, velvet, a studio microphone, storm clouds, a night road and more. On top of that, every word gets its own letter shape finish (icicle, chipped, cracked, dripping, snow capped, flame edged, splintered, glitch cut or clean) and its own motion effect (a left or right swipe with trails, a travelling letter scale wave, or the typography entrance), while the camera still dives into the focus word at the end of every scene until it covers 70% to 84% of the frame width. Backgrounds are calm, dark, graded stock video clips picked to fit the lyric, with no neon, no bokeh circles, no fireworks and no vortex rings.

![poster](media/poster.jpg)

## Watch

- [Final video (MP4, 1920x1080, 60 fps, 2:35.92, 68.6 MB)](ice-in-my-veins-lyric-video.mp4)
- [GitLab raw link](https://gitlab.com/ashtonfang1-group/lilt/-/raw/main/ice-in-my-veins-lyric-video.mp4)
- [6 second test clip, first 3 lyric scenes](media/test-clip/ice-in-my-veins-test-clip-6s.mp4) (starts on the incoming zoom through at 12.56s and shows the icicle GOING word, the dripping CIRCLES word, a swipe and a letter wave)
- [Contact sheet, 1 frame per second (PNG)](media/test-clip/contact-sheet.png) and [JPG copy](media/test-clip/contact-sheet.jpg)
- [Storyboard JSON](storyboard.json) and [printed storyboard table](media/storyboard-table.txt)
- [Word shape finishes sheet, all 9 shapes](media/word-finishes-sheet.jpg)
- [Custom word art library, all 20 images](media/wordart-sheet.jpg)
- [Motion pack sheet, 3 frames per clip](media/story-assets-sheet.jpg)
- [All 41 lyric scenes in one sheet, one focus phrase frame per scene](media/scene-sheet.jpg)
- [Still frames](media/stills)

## What is in this cut

- **Frosted loading bar in the cold open.** The original cold open is back: snow forest, glass shatter and icebergs, then the image filled `ICE IN MY VEINS` title dive. A raised frosted glass loading bar sits well above the bottom edge so it is never cut off. It carries only a short `LOADING` label, animated dots, a percent readout and a fill bar, and it uses three custom frost assets: frost ferns creeping in from the top and side edges, a soft snow drift resting on the top rim, and high detail ice crystals on the glass rim and corners. The frost thickens as the bar fills from 0% to 100%, then the whole bar fades out as the title comes up at 8.35s. Nothing hangs below it like icicles, and there are no cards, portraits or extra text.
- **Multiple words at a time.** Every lyric scene is built from 1 to 3 multi word phrases (67 phrases in total). Words land one by one on their lyric hits and stay on screen together as a block, so the line reads as a phrase instead of a single flashing word. No single word scenes, no corner labels, no HUD, no icons, no faces, no emoji, no decorative lines.
- **Every word has its own letter shape.** All 292 words get one of 9 procedural shape finishes cut straight into the word mask: `icicle` (long icicles hang from the bottom edges), `chipped` (angular chips bitten out of the edges), `cracked` (branching fracture lines across the letters), `dripping` (rounded liquid drips and falling drops), `snowcap` (soft snow lumps packed on top), `flame` (curved flame tongues rising from the top), `splinter` (sharp shards breaking off), `glitch` (thin horizontal slices shifted and cut out) and `clean` (smooth letterforms). Key lyric words keep a signature shape: ICE and COLD are icicles, GOING in the first scene is an icicle word, VEINS is cracked, CIRCLES and round drip, TRYING is flame edged, LYING and WRONG are splintered, MONEY is chipped, TELEPHONE and STILL are glitch cut, ALONE and SWEAR wear snow caps. The focus word of every scene claims its signature shape first, then the first unused finish in its theme pool, so the word the camera dives into carries the strongest shape in its pool (the clean `song` card is a deliberate exception). Long words (10 or more letters) never get glitch or splinter cuts so they stay readable.
- **Custom images inside the letters.** Each phrase fills its letter shapes with one of 20 custom generated images that match the lyric. The image drifts, zooms and sweeps a sheen inside the letters while the phrase is on screen. The dark outer rim and pale light rim are built from the dilated word mask, so icicles, drips, snow caps, flames, shards and glitch slices are outlined just like the letter bodies, with a soft shadow and a bottom shade for contrast. The intro and outro title `ICE IN MY VEINS` uses the ice veins image and the icicle finish, and dark themes get a soft tint and zoom so their details read inside the letters.
- **Word motion effects, not just camera zoom.** All 292 words also get a motion effect. 126 use the typography `style` entrance, 82 run a travelling letter scale `wave` (each letter swells and shrinks in turn along the word, anchored on the baseline with a small bounce, like a a A A a a), 43 `swipe-lr` from the left edge and 41 `swipe-rl` from the right edge with a stretch, three fading ghost trails, a speed streak and an image fill wipe on `OUTLINE_FILL`. Focus words wave on every fifth scene and swipe on the others; hero words mix entrances, waves and swipes. Every scene has at least one wave word and at least one swipe word, and late words get a compressed swipe so they still land before the cut.
- **Five typography systems in fixed rotation:** `BRUTAL_STACK` (9 scenes), `EDITORIAL_MIX` (8), `OUTLINE_FILL` (8), `UI_OVERLAY` (8), `KINETIC_GRID` (8). No style, layout variant, camera move, clip, transition or motion repeats on two scenes in a row, and all 41 scene combinations are unique.
- **Calm backgrounds matched to the lyrics.** 26 real 60 fps Mixkit clips, each graded dark, desaturated and softened in ffmpeg (`eq=saturation=0.45:brightness=-0.06:contrast=0.97,gblur=sigma=1.8`) and then washed with a dark grade and a soft scrim in the renderer. Ice field for "I keep going", rain lake for "round and round", ocean bay for "in these circles", waterfall for "when I'm ever gon' change", city night for "can't be sure", icebergs for "of my purpose", snow alps for "ice in my veins", frozen lake for "cold hearted", cocktail bar for "I swear", light trails for "I'm fine", ice melt for "lying", starry night for "really", cold forest for "care about me", glass shatter for "ice in my veins", storm sea for "it's strange", storm sky for "uninviting", road at dawn for "riding alone", gin over ice for "putting in a shift", city traffic for "money conversations", rain window for "telephone", city at night for "left alone", city at dusk for "but I feel alone", river for "I keep going", snow forest for "really cold" and "this song", crystal shards for "lying", fire for "I'm trying". No neon signs, no bokeh circles, no fireworks, no vortex rings.
- **Calm atmosphere layers.** Snow, rain, dust, embers, ice shards, mist, ash and tiny star glints replace the old bokeh orbs, vortex rings and spark arcs. Counts and opacity are low so the words stay in front.
- **Smooth transitions between different clips.** 10 transition types rotate across the 41 lyric scenes: zoom through, whip pan left and right, flash cut, diagonal and bar mask wipes, shard wipe, perspective flip, glitch slice and roll wipe. The circle mask wipe is gone. The outgoing scene keeps playing through the cut, so two moving clips blend instead of freezing on a still.
- **Camera dive into the focus word.** Every lyric scene ends with a camera dive into the focus word inside its phrase. The word grows 2.2x to 3.0x and fills 70% to 84% of the frame width before the cut.
- **Storyboard first.** `storyboard.json` (version 5) is built from word level timings before any frame is drawn. It holds 41 lyric scenes from 12.56s to 135.41s (each 1.80 to 4.39 seconds), an intro from 0 to 12.56s and an outro from 135.41s to 155.92s. All 292 word hits are covered once, and every word carries its own character layout, shape finish and motion effect.
- **60 fps end to end.** Every clip is 60 fps, every frame is rendered at 60 fps, and the master is encoded at 60 fps with H.264 High and AAC 192k stereo.
- **Beat reactive punch at 94 BPM:** a small scale punch, a faint cool glow and a light cool split on key word hits, scene starts and bar downbeats.

## Word shape finishes

| Finish | Shape | Examples in the film |
|---|---|---|
| `icicle` | Long tapered icicles hang from the lower edge of the letters. | GOING (scene 1), ICE, COLD, WHEN, PUTTING, cold |
| `chipped` | Angular chips are cut out of the letter edges like worn ice or stone. | MONEY, SURE, AHEAD, BETTER, KEEP, REALLY |
| `cracked` | Thin jagged fracture lines cut across the letter bodies. | VEINS, FINE, CONVERSATIONS, EVERYBODY, WONDER |
| `dripping` | Rounded liquid drips hang below the letters and detached drops fall. | CIRCLES, round, CHANGE, PURPOSE, SWEAR, ME |
| `snowcap` | Soft snow lumps sit on the top edges of the letters. | STRANGE, uninviting, ALONE, AGES, SWEAR, REALLY |
| `flame` | Curved flame tongues rise from the top edges of the letters. | TRYING (scenes 8 and 35) |
| `splinter` | Sharp shards and splinters break out of the letter edges. | LYING, WRONG, ME, WORLD |
| `glitch` | Thin horizontal slices are shifted sideways and cut out like a broken signal. | TELEPHONE, STILL, THESE, ALONE (scene 18), HONESTLY |
| `clean` | Clean letterforms with no extra edge treatment. | song, SOMETIMES, HAVING, EVER |

Word counts: 77 chipped, 71 cracked, 56 clean, 22 glitch, 20 icicle, 16 dripping, 15 snowcap, 13 splinter, 2 flame. The [word shape finishes sheet](media/word-finishes-sheet.jpg) renders one example word per finish with the real word art engine.

## Word motion effects

| Effect | Count | What it does |
|---|---|---|
| `style` | 126 | The typography entrance for the scene style: slam with ghosts, rise and settle, hollow outline that floods with the image, glass sheen pop or kinetic snap-in strips. |
| `wave` | 82 | Each letter scales up and down in a travelling wave along the word, anchored on the baseline with a small bounce, so a word reads like a a A A a a while it holds. |
| `swipe-lr` | 43 | The word swipes in from the left edge of the frame with a stretch, three fading ghost trails, a speed streak and an image fill wipe on `OUTLINE_FILL`. |
| `swipe-rl` | 41 | The same swipe from the right edge of the frame. |

Every scene has at least one wave word and at least one swipe word. The focus word takes the wave effect on every fifth scene (5, 10, 15, 20, 25, 30, 35, 40) and swipes on the others (left on even scenes, right on odd scenes). Hero words mix all four effects, and the first word of each phrase keeps its typography entrance unless it is the focus word.

## Word art themes

| Theme | Image | Used for |
|---|---|---|
| `ice-veins` | Glowing blue ice cracks | "ice in my veins", "I keep going", title |
| `frost` | Frost crystals on dark glass | "cold hearted", "I'm fine", "left alone", "I swear", "ages" |
| `snowpines` | Snow covered pines in blue night | "really cold" |
| `flames` | Orange flames on black | "I'm trying" |
| `melt` | Melting ice cube on dark stone | "gon' change", "putting in a shift", "I keep going" |
| `ripples` | Concentric water ripples | "round and round", "in these circles" |
| `ocean` | Dark teal ocean swell | "of my purpose" |
| `shatter` | Cracked glass burst | "lying", "I'm fine" |
| `gold` | Liquid gold swirl | "I swear", "in the ritz" |
| `velvet` | Red velvet folds | "care about me", "to my lips" |
| `smoke` | Silver smoke on black | "sometimes I just", "feel like", "talking crazy", "I'm honestly", "check my feelings" |
| `stardust` | Blue and violet nebula | "and I wonder", "if they really" |
| `stormclouds` | Dark storm clouds | "it's strange", "uninviting", "do me wrong" |
| `nightcity` | City skyline across water | "feel like I got", "rather be here", "everybody with me" |
| `nightroad` | Night highway with white and red light trails | "if I told you that", "riding alone" |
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
| Video | 1920x1080, 60 fps, 2:35.92, H.264 High 3.3 Mbps + AAC 192k stereo 48 kHz, 68.6 MB |
| Lyric scenes | 41 (12.56s to 135.41s) |
| Intro / outro | 0s to 12.56s cold open with raised frosted loading bar / 135.41s to 155.92s title end scene |
| Lyric lines / word hits | 33 / 292 |
| Phrases | 67 multi word phrases, 1 to 3 per scene |
| Word art themes | 20 custom images |
| Word shape finishes | 9 (77 chipped, 71 cracked, 56 clean, 22 glitch, 20 icicle, 16 dripping, 15 snowcap, 13 splinter, 2 flame) |
| Word motion effects | 4 (126 style, 82 wave, 43 swipe-lr, 41 swipe-rl) |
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
npm run dock-assets    # rebuild the three frost assets for the loading bar (frost ferns, snow drift, ice crystal) in assets/dock/
npm run assets         # validate the packs, word art, finishes and dock assets, write assets/manifest.json, media/story-assets-sheet.jpg, media/wordart-sheet.jpg and media/word-finishes-sheet.jpg
npm run plates         # OPTIONAL: the 26 normalized clips are already in assets/video. Rebuild them with npm run plates -- --fetch (downloads the Mixkit sources listed in clips.json into SRC_DIR, default /tmp/final_src, then normalizes them with the calm filter; add -- --meta-only to rewrite clips.json only)
npm run frames         # extract 480 frames per clip to /tmp/ice-frames (about 1.5 GB, not committed)
npm run storyboard     # rebuild storyboard.json and media/storyboard-table.txt
npm run contact-sheet  # 1 fps frames and contact sheet for the 6s test window
npm run test-clip      # render the 6.13s test clip of the first 3 lyric scenes at 60 fps
npm run stills         # regenerate the JPG stills in media/stills/
npm run render:chunk   # eight chunks, concat and re-encode to the master with audio
npm run scene-sheet    # one focus phrase frame per lyric scene from the master, saved to media/scene-sheet.jpg
```

`npm run render` gives the same cut in one pass. The delivered master was encoded from eight frame aligned chunks at 0, 19.5, 39, 58.5, 78, 97.5, 117, 136.5 and 155.922 seconds, each rendered at 60 fps with crf 18 preset veryfast, then concatenated, encoded once at crf 26 preset medium and muxed with the song at AAC 192k. `npm run render:chunk` runs the same eight chunks sequentially and performs the same concat and final encode.

`scripts/render-story.mjs` accepts `--stills "13.5,32.5" --outdir --format png|jpg --quality 88 --clean`, `--contact-sheet --from 12.56 --to 18.70 --outdir`, and video options `--from`, `--to`, `--out`, `--crf`, `--preset`, `--noaudio`, `--fps`. Frames are piped straight into ffmpeg. Set `ICE_FRAMES_DIR` to read frames from a folder other than `/tmp/ice-frames`.

The 6s test clip starts at 12.56s, so its first frames are the incoming zoom through from the intro into scene 1. The six contact sheet frames are taken at 13.06, 14.06, 15.06, 16.06, 17.06 and 18.06 seconds, one per second, and each label names the focus word, its shape finish and its motion effect.

The renderer is deterministic. `storyboard.json` drives every scene. `src/story-renderer.mjs` loads the clip frames, handles transitions and beat FX. `src/story-scene.mjs` draws the moving clip, grade, scrim, atmosphere, hero phrases and focus phrase. `src/story-type.mjs` is the image filled word art engine with the 9 shape finishes and the wave, swipe and style word effects. `src/story-render/{cinema,intro,dock,outro}.mjs` holds the intro, its frosted loading dock and the outro. `src/story-living.mjs` holds the video plate drawer, calm atmosphere layers and film grain.

## Project layout

```
storyboard.json                 storyboard for intro, 41 lyric scenes and outro (version 5)
assets/video/<pack>/*.mp4       26 normalized 60 fps calm motion clips
assets/video/clips.json         clip metadata, source IDs, source URLs and licenses
assets/wordart/*.jpg            20 custom word art images (1248x832)
assets/dock/*.png               3 frost assets for the intro loading bar (frost ferns, snow drift, ice crystal)
assets/manifest.json            pack, word art, word finish and dock asset manifest (reference copy; the renderer reads scripts/word-themes.mjs directly)
src/story-renderer.mjs          timeline, frame loading, transitions, beat FX
src/story-scene.mjs             lyric scene: moving clip, camera dive, phrases, atmosphere
src/story-type.mjs              image filled word art engine, 9 shape finishes, wave and swipe effects
src/story-living.mjs            video plate drawer, calm atmosphere, grain
src/story-render/cinema.mjs     shared intro and outro plate, title art and artist drawing
src/story-render/intro.mjs      cold open: snow forest, glass shatter, icebergs, title dive
src/story-render/dock.mjs       raised frosted glass loading bar: blurred glass, frost assets, progress bar and fade for the title
src/story-render/outro.mjs      closing montage: glass, icebergs, starry night, gin over ice, title hold
src/story-assets.mjs            manifest loader, word art loader, dock frost asset loader and cached 60 fps frame reader
src/story-util.mjs              easing, metrics, beat helpers, tracked text
src/fonts.mjs                   font file list
scripts/word-themes.mjs         20 word art themes, 9 word finishes, theme finish pools and overrides
scripts/asset-packs.mjs         five motion packs, palettes, grades, cameras, transitions, motions
scripts/storyboard-plan.mjs     scene plan: timings, clips, focus words, phrases, themes and effects
scripts/build-storyboard.mjs    validates and prints storyboard.json and the scene table
scripts/build-video-plates.mjs  normalizes the 26 source clips to 60 fps 1080p calm plates
scripts/build-story-assets.mjs  validates packs, word art, finishes and dock assets, writes the manifest and three sheets
scripts/build-dock-assets.mjs   builds the transparent frost assets for the intro loading bar
scripts/extract-video-frames.mjs extracts 480 frames per clip for the renderer
scripts/render-story.mjs        stills, contact sheet and video renderer
scripts/render-chunks.sh        chunked master render, concat and encode
scripts/build-scene-sheet.mjs   41 scene overview sheet from the rendered master
package.json, package-lock.json scripts and pinned dependencies
public/ice-in-my-veins.mp3      song audio
public/fonts/                   Poppins, Instrument Serif, Archivo Black, Anton, DM Mono
media/test-clip/                6s test clip, 1 fps frames, contact sheet PNG and JPG
media/storyboard-table.txt      printed storyboard table with shapes and effects per word
media/word-finishes-sheet.jpg   all 9 word shape finishes, one sample word each
media/wordart-sheet.jpg         all 20 custom word art images
media/story-assets-sheet.jpg    motion pack overview, 3 frames per clip
media/scene-sheet.jpg           all 41 lyric scenes at a glance
media/poster.jpg                poster frame from this cut
media/stills/                   selected frames from this cut
```

## Notes

- Song and lyrics: ARTAN. This is a fan made lyric video. Lyrics follow the official wording and timings.
- Background clips are from Mixkit (mixkit.co). Each clip keeps its Mixkit source ID and license in `assets/video/clips.json` and `assets/manifest.json`. Mixkit clips are free to use in video projects; check mixkit.co/license for the exact terms of each clip.
- Word art images are custom generated for this film and stored in `assets/wordart/`. The word shape finishes are drawn procedurally in `src/story-type.mjs` from the word mask, so they work with every font, theme and image.
- Veo was not available on the connected ElevenLabs plan (it needs a paid plan), so the backgrounds are real stock motion clips rather than generated video.
- Fonts are from Google Fonts under the Open Font License: Poppins, Instrument Serif, Archivo Black, Anton, DM Mono.
- Built with `@napi-rs/canvas` for drawing and `ffmpeg` for encoding.
- Earlier cuts (the SVG icon cut, the per word ice PNG cut, the v3 single word cut, the v4 custom word art cut, the v5.1 profile screen cut and the v5.2 plain dock cut) remain in the GitLab git history.
