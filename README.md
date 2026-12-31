# Hyperline

Street racing for the phone browser and the Steam Deck. Twenty-four real cars, a cartoon one in Free Play, ten places (three in Japan, a valley of dinosaurs, a red canyon, an icy bay under the northern lights, a base on the Moon) with roads that loop over and under themselves, four times of day, 40 career events, all real 3D with three.js. It has two driving styles, picked in Settings: Realistic (weight, grip, braking points, clean racing) and Arcade (hold a drift to charge a boost in three colours, grab items, do stunts off the ramps).

- `npm run dev` to work on it, `npm run build` to build, `npm run preview` to serve the build on port 4173.
- `npm test` (with the preview running) drives every event with an autopilot and checks touch controls, saving and offline use.
- `node scripts/shots.mjs` takes pictures of every screen; `node scripts/icons.mjs` renders the icons.
- `node scripts/arcade.mjs` pictures every item and effect, `scripts/look.mjs` looks round a place, `scripts/hours.mjs` pictures a place at each time of day, `scripts/crash.mjs` measures how long cars stay caught on each other, `scripts/lab.mjs` shows a car, `scripts/sounds.mjs` measures the sounds (these need `npm run dev`; set `URL`). `scripts/signs.mjs` draws the Japanese signs, set in Noto Sans JP (SIL Open Font License).
- `python3 tools/music.py` writes the menu and winning music (needs numpy and ffmpeg). The race song, `public/audio/race.ogg`, was made with Suno. That song belongs to the Arcade style. The four techno tracks of the Realistic style, `afterglow.ogg`, `slipstream.ogg`, `northbound.ogg` and `firstlight.ogg`, take turns and come from `python3 tools/techno.py` (needs numpy, scipy and numba too). Engine and effect sounds are synthesised in `src/audio.js`.

## The two styles

`settings.style` is `real` or `arcade`, and a race keeps the one it started with (`game.real`). `src/real.js` is the realistic car (`reach()` keeps the steering calm, `bite()` is what the front tyres give, so too much speed or wheel runs wide; near the limit gas or a late brake lets the back step out by a few degrees and it never spins; `edge()` and a little hidden grip near the wall forgive a late brake while Steering help is on; `swing()` is the calm camera of both styles). Braking is the player's job unless Automatic braking is on. Full driving help (`settings.full`, only in Free Play, off at first; per player in split screen) brakes, steers and holds the line, its rivals and the marks for each bend; `src/real.css` is its look. Items, ramps, drift levels and nitro exist only in Arcade, where drift trials are precision trials in Realistic. Best times are kept apart. `node scripts/real.mjs all fit` drives every event realistically with a car that matches the field, `scripts/race.mjs` does the same for Arcade, and `node scripts/style.mjs` checks the switch and the music.

## Grand Prix

`src/formula.js` builds the open-wheel car, `src/liveries.js` paints it (25 made-up teams; each paints the whole car on one canvas) and names the drivers. The ten rounds are `GP` in `src/career.js`: everybody in the same machine, points as in `POINTS`, one better result per round counts, a new season once all ten are driven. `node scripts/lab-gp.mjs [f|r|s|t|b|n]` makes a sheet of all liveries (dev server needed).

## Close racing and two players

In Free Play and split screen `src/close.js` gives every rival a wandering place near the player and lets it drive a little quicker or slower than the player has been going. `node scripts/close.mjs` plays ten whole races with drivers from asleep to very good and counts the passes.

Split screen: `src/duo.js` settles who holds which controller (by a button press, because Steam can list one controller twice), `game.js` keeps one seat for each player and sits down in one at a time, `draw()` in `main.js` draws the halves. `src/fuse.js` makes one controller of the two that Steam lists for it. `node scripts/handling.mjs [real|arcade] [cars|roads]` has a clumsy driver try every car or road and counts walls, slides and jolts of the picture (`DRIVER=good`, `average` or `careless` for others, `FREE=1` for full help): a good driver should be clean and clearly quicker, a clumsy one should meet about three walls in two laps, and full help none; run it after every change to the driving. `node scripts/menupad.mjs`, `node --test scripts/pads.test.mjs` and `node scripts/two.mjs` check it. Never tried on a real Deck with two controllers yet.

## Steam Deck

Download `Hyperline-SteamDeck.AppImage` from the [latest release](https://github.com/irfankenway-maker/hyperline/releases/latest), make it executable, and add it to Steam as a non-Steam game. It needs no internet, and when there is some it updates itself from this page's releases (`desktop/update.cjs`).

On opening, it puts its own pictures (`desktop/art/`) into the Steam library (`desktop/art.cjs`; check with `node --test desktop/art.test.mjs`).

Free Play is in the menu on the phone and the Steam Deck: everything unlocked, slow rivals and strong steering help, with its own save. The career has four difficulty levels in Settings. With a controller, Settings also opens the control layout, where every action can move to any button or stick.

To ship a new version: raise `version` in `desktop/package.json`, push to main, then publish a release tagged `v` plus that version. The workflow builds the file and attaches it.

`cd desktop && npm install && npm run build` makes the file from the web game with Electron; `npm test` there plays the finished file on a 1280x800 screen with a pretend controller. `src/pad.js` holds the controller code, which also works in the web version.

Where things are: `src/specs.js`, `src/specs2.js` and `src/specs3.js` car shapes and figures, `src/pal.js` Biscuit, our own cartoon car, `src/cars.js` car builder, `src/track.js` roads and racing line, `src/world.js` scenery (`src/japan.js` for Tokyo, Fuji and Haruna), `src/arcade.js` drift levels, items, ramps and stunts, `src/sky.js` skies and times of day, `src/contact.js` car against car, `src/game.js` driving, rivals and rules, `src/career.js` events, prices and saved progress, `src/main.js` screens.

Cars and badges are drawn in code from published dimensions, and by eye. The names and logos belong to their makers, who have nothing to do with this game. The typefaces are Kanit and Archivo (both SIL Open Font License).

Frame limit: Settings has 30, 45, 60, 90 and 120 (`src/pace.js`). 120, the default, means as fast as the screen allows. Every picture is held for a whole number of refreshes, so 60 on a 90 Hz screen is an even 45, and Settings says so. On a Deck `desktop/screen.cjs` reads what the screen really does, because the Deck's own limiter slows the screen without telling the browser. `node --test scripts/pace.test.mjs` checks the arithmetic, `node scripts/rate.mjs` and `node scripts/pace.mjs` the real page on made-up screens.

Patch notes: on the menu (`src/notes.js`). Every release adds its entry at the top, and `node --test scripts/notes.test.mjs` fails without it. `node scripts/notes.mjs` checks the page.

Reset my progress: in Settings from the menu, not during a race. It clears only the save being played (career or Free Play). `node scripts/wipe.mjs` checks it.

Every event has ten cars (`FIELD` in `src/game.js`); far-off rivals use simple wheels so the bigger field stays cheap to draw.

Updates: the web build writes `version.json` and a running game compares itself with it; the Deck file downloads releases by itself. Both show it on the menu with an Update button (`src/update.js`, `desktop/update.cjs`), so raise the version for every change players should get. Checks: `node scripts/update.mjs`, and `node desktop/test-update.mjs <old file> <new file>`.
