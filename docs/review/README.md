# Run with Malek · Visual review

![Short gameplay capture of the updated build](run.gif)

## Before and after

Open a pair to see the previous screen on the left and the updated screen on the right. The world and track sheets capture the separate approval stages, so earlier sheets still show the previous meter and chasers. The GIF shows the integrated game.

| Area | Comparison sheets |
| --- | --- |
| Worlds | [Cairo, Alexandria and Desert Adventure](locations-1.jpg) · [Ancient, modern and festival worlds](locations-2.jpg) |
| Track | [Track set 1](track-1.jpg) · [Track set 2](track-2.jpg) |
| Menu | [Home](Home.jpg) · [Characters](Characters.jpg) · [World selection](Worlds.jpg) · [Lessons](lessons.jpg) |
| Rewards | [Store](Store.jpg) · [Looks](shop-looks.jpg) · [Upgrades](Upgrades.jpg) · [Daily rewards](Daily.jpg) · [Missions](Missions.jpg) |
| Player | [Settings](Settings.jpg) · [Profile](Profile.jpg) · [Pause](pause.jpg) · [Results](results.jpg) |
| Checkpoint | [Gate](gate.jpg) · [Portrait](quiz0.jpg) · [Landscape](quiz1.jpg) · [Correct](feedback0.jpg) · [Incorrect](feedback1.jpg) |

The checkpoint captures use a staged run to reach the gate quickly. Distance may read zero. The question and available choices vary by session.

## Changes

- **Characters** · Malek, five friends and six skins have new geometry, clothing, soft shading, highlights and contact shadows. The guard and dog have animated procedural models.
- **Worlds** · Six skies, landmark silhouettes, street props, lighting and trackside details. New train fronts, obstacle shapes and coins use the existing gameplay positions.
- **Checkpoint** · A new gate, four talking frames, responsive answer layouts and feedback. Wrong answers show the correct option in text.
- **Game feel** · Additional pose motion, coin glints, speed effects and result tallies. Low quality reduces the cost of scenery and effects. Reduced motion limits added animation.
- **UI** · New progress meter, menu framing and styling across player, shop, pause and results screens.

## Run and regenerate

Serve the checkout root with an HTTP static server. Keep `assets/` and `visuals/` alongside `index.html`. The live page fetches compressed looks on demand. The review media in this directory is never loaded by the game.

From the repository root, with Blender and Node on PATH, generate the models and speech frames in a separate output directory. These scripts use Blender's glTF exporter with Draco support.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/chars.py -- build/looks export chars
blender -b --factory-startup --python-exit-code 1 -P blender/chars.py -- build/looks export skins
blender -b --factory-startup --python-exit-code 1 -P blender/chars.py -- build/checkpoint talk malek
blender -b --factory-startup --python-exit-code 1 -P blender/checkpoint_gate.py -- build/checkpoint
node tools/character-preview.mjs build/looks preview.html --locations --track
```

The preview tool checks the character rig names, vertex colors and Draco compression. Pick an unused HTML filename. It embeds the supplied characters and the current checkpoint assets from the checkout. Browser access to the existing runtime CDNs is still needed.

For production, copy the approved character GLBs to `assets/looks/`, put the speech WebPs in `assets/checkpoint/` and copy `checkpoint_gate.glb` as `assets/checkpoint/gate.glb`. The small WebP look thumbnails are separate snapshots of the in-game character icons and should be refreshed when the looks change. Scenery, chasers and obstacles are built at runtime by the scripts under `visuals/`.

## Checks and limits

- Checked menu navigation, look loading, six worlds, pause, game over, checkpoint feedback (+15 for correct and 0 for incorrect), low quality, reduced motion and the basic renderer fallback in desktop browser tests. Viewports included 320 × 568, 390 × 844 and 844 × 390.
- Compared the bundled game module, checkpoint logic and all 313 questions against `fdc2f44`. Kept scoring, progression, unlocks, account checks and backend configuration unchanged.
- Held back a source rebuild and changes to the hosted sign-in page, which is outside this checkout. Animation uses the current rig. The basic fallback has fewer effects than the 3D renderer.
- The 60 fps target still needs a physical mid-range Android test. German speech playback needs a device with a German voice installed.

## Artwork and licensing

The new models, painted scenery, effects, UI treatments and rendered imagery are original work for Run with Malek based on the project's supplied designs. No external art packs, fonts, audio or new runtime libraries were added. The additions carry no separate third-party license. Existing project assets and dependencies retain their existing terms.
