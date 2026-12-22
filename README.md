# Hyperline

Street racing for the phone browser. Six supercars, three places, twelve career events, all real 3D with three.js.

- `npm run dev` to work on it, `npm run build` to build, `npm run preview` to serve the build on port 4173.
- `npm test` (with the preview running) drives every event with an autopilot and checks touch controls, saving and offline use.
- `node scripts/shots.mjs` takes pictures of every screen; `node scripts/icons.mjs` renders the icons.
- `python3 tools/music.py` writes the music (needs numpy and ffmpeg). Engine and effect sounds are synthesised in `src/audio.js`.

Where things are: `src/specs.js` car shapes and figures, `src/cars.js` car builder, `src/track.js` roads and racing line, `src/world.js` scenery, `src/game.js` driving, rivals and rules, `src/career.js` events, prices and saved progress, `src/main.js` screens.

Cars and badges are drawn in code from public photographs and published dimensions. The names and logos belong to their makers, who have nothing to do with this game. The typeface is Kanit (SIL Open Font License).
