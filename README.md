# Lauf und Lerne · Run with Malek

Open `index.html` directly in a modern browser with WebGL 2 and WebAssembly. Keep `assets/`, `vendor/` and `visuals/` alongside it. No server or network connection is required. The optional Vorlesen button uses a German (Germany) voice installed on the device.

## Publish a small standalone copy

Run this from the project root with Node.js and choose an unused output filename.

```sh
node tools/character-preview.mjs assets/looks preview.html --locations --track
```

Copy **only** the generated file to the publishing folder as `index.html`. It contains the models, artwork, runtime, font and third-party notices. This standalone version loads all character models at startup. The regular project layout streams individual GLBs when served over HTTP and uses a local model pack on direct file opens.

## Update artwork

The Blender sources and export tools are retained for future edits. To regenerate models in a separate output folder with Blender on PATH, run these commands.

```sh
blender -b --factory-startup --python-exit-code 1 -P blender/chars.py -- build/looks export chars
blender -b --factory-startup --python-exit-code 1 -P blender/chars.py -- build/looks export skins
blender -b --factory-startup --python-exit-code 1 -P blender/chars.py -- build/checkpoint talk malek
blender -b --factory-startup --python-exit-code 1 -P blender/checkpoint_gate.py -- build/checkpoint
```

Copy approved character GLBs into `assets/looks/`, refresh their WebP thumbnails, and place the speech WebPs and gate in `assets/checkpoint/`. Rename `checkpoint_gate.glb` to `gate.glb`. Run `node tools/pack-local-models.mjs` after changing any GLB. Run `node tools/pack-local-models.mjs --check` to check the pack.

## Runtime

The prebuilt files in `vendor/` include Three.js, its add-ons, the Draco decoder, GSAP, Lenis and Baloo 2. See [third-party notices](vendor/NOTICES.txt). To rebuild those files, run `npm ci --prefix tools/offline` with network access, then `node tools/offline/build.mjs`. The compiled game uses its original module specifiers. A local import map resolves them before the game starts.
