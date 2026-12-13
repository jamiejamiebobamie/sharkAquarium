# Shark Aquarium backlog

Everything open, in this order: dev tools, end-of-project items, the review checklist, then playtest notes.
Finished items move to [DONE.md](DONE.md) with their date. Jamie ticks the boxes.

## Dev tools

All of them load only on `localhost` or a LAN address (192.168.x.x, 10.x.x.x, 172.16–31.x.x), never on the live site.

| Tool                     | How to open                                                                        | What it's for                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------ | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dev server               | `npm run dev` in a terminal, open `http://localhost:14000`                         | The game on this computer only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Dev server on your Wi-Fi | `npm run dev:lan` in a terminal                                                    | The game on your home network, to play on a phone or iPad on the same Wi-Fi. It prints the addresses to open (game, sprite viewer, `?device=iphone`), e.g. `http://192.168.1.212:14000/`. The tuner and `?eat` work there too.                                                                                                                                                                                                                                                                                            |
| Tuner                    | `npm run dev`, open the game, press **U** (or the "Tuner (U)" button, bottom left) | Live sliders for every number in `public/js/Tuning.js` (fish, sharks, squid, game). Changes are kept between reloads; **Copy values** copies them as JSON to paste into `Tuning.js`; **Reset** goes back to `Tuning.js`.                                                                                                                                                                                                                                                                                                  |
| `?eat=<n>`               | add to the address, e.g. `http://localhost:14000/?eat=15`                          | Starts with n fish already eaten, to test the squid without playing.                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `window.__sharkGame`     | browser console                                                                    | `getState()` (score, squid, timers, blood clouds), `eatFish(n)`, `getFps()`, `TUNING`. Used by scripted browser checks.                                                                                                                                                                                                                                                                                                                                                                                                   |
| Game speed               | tuner, **game → gameSpeed**                                                        | How fast everything moves: 1 normal, 0.5 half, 2 double, 0 pauses movement. Only on localhost; the live site always runs at 1. Sprite animations and timers (respawns, cooldowns) keep their real-time pace.                                                                                                                                                                                                                                                                                                              |
| Sprite viewer            | `npm run dev`, open `http://localhost:14000/tools/sprite-viewer/`                  | Every sprite sheet animated side by side on the game's sea, with its size slider, and a hit-area circle and slider for fish, sharks and the squid. **Device** list: desktop plus common phones and tablets (and landscape); a device shows its screen outline, and each device keeps its own sizes, saved as you change them. The game on localhost uses them (`?device=iphone` etc. to try one on the computer). **Copy values** copies every device's sizes, to paste as `DEVICE_SIZES` in `public/js/SpriteSheets.js`. |
| Sprite generator         | `python tools/sprites/make_sprites.py`                                             | Re-cuts the squid sheet from the Affinity export, makes the greyed-out squid sheet (shown after a touch), the blood cloud (padded, with its cut-off top and bottom faded out) and the ink cloud.                                                                                                                                                                                                                                                                                                                          |

## End of Project Items

- [ ] B5: fish all spawn at the top-left corner (`FishBoid` never passes `x, y` on to `BaseBoid`), so the spawn points are ignored. Likely the README's "fish line up diagonally" to-do. _Fixing changes how a game starts._
- [ ] B7: all 40 fish share one sprite, so they all flap in step.
- [ ] B10: the fish respawn timer starts two new timers each time it fires, so respawning speeds up exponentially. Intended?
- [ ] B12: after a reset, the bottom of the background keeps the last game's red until the first fish is eaten (`progress` isn't reset).
- [ ] B13: the "FPS" and "Enemies Alive" text in the top-left is cut off at the screen's left edge (it's drawn centre-aligned at x=40).
- [ ] B14: leftover code: `console.log`s in SharkBoid/FishBoid; the kelp setup in sketch.js (drawn nowhere yet; kept for later).
- [ ] Set sprite sizes and hit areas for the phones and tablets in the sprite viewer (each starts from desktop's), then **Copy values** → paste as `DEVICE_SIZES` in `public/js/SpriteSheets.js`. On a phone the desktop sizes are big: the 1.56× squid fills about a third of an iPhone screen. The start text also only just fits on a phone (it isn't sized per device yet).
- [ ] The squid's `edgePad` (40 px: how close its centre gets to the screen edge) was set when it was drawn at 0.8×; at 1.56× half its body can leave the screen. Tune it in the tuner.

## Review checklist

### Desktop

**Start**

- [ ] The page fills the window; no scrollbars; the shark cursor shows
- [ ] FPS reads ~60 in Chrome, Edge, Firefox and Safari (it was 11–18 before the 2026-12-13 speed-up)

**Playing**

- [ ] Fish, sharks, scoreboard fade and ripples look the same as before the speed-up
- [ ] Squid is in full colour and keeps away from the sharks while the mouse isn't held, even after the sharks have eaten
- [ ] The squid never leaves the screen (it slides along an edge if a shark pins it there)
- [ ] Hold the mouse with fish eaten: the squid turns full colour and chases the sharks
- [ ] A touch: score drops by 3, fish burst out where it happened and blink pale for 1.2 s (can't be eaten), ink cloud, squid jets off greyed out for 3 s
- [ ] Release the mouse: the squid stops hunting and keeps its distance (still full colour)
- [ ] Press twice quickly without releasing: the sharks circle at their normal speed (they used to speed up)

**Game over**

- [ ] Hold the mouse through the game-over shark, release after "thanks for playing!" appears: it does NOT reset (2nd and later games too)
- [ ] A fresh click resets; play a second and third game
- [ ] Play a long game (many fish eaten and respawned): FPS stays at ~60

**Playtest 1 changes**

- [ ] The start screen shows "avoid the squid" under "click and hold to eat the fish" (P1.2)
- [ ] The squid moves in shoots: a quick jet, then a slow coast; it turns to face its aim just before each one (P1.3)
- [ ] While you hunt, its shoots land where you're heading, not where you were; dodging is possible but takes attention
- [ ] Always dodge to the same side for a while: its shoots start landing on that side (tuner: set squid `showAim` to 1 to watch the crosshair)
- [ ] Not hunting, it makes short, slow shoots away from the sharks and stays on screen
- [ ] Blood and ink clouds fade out with no straight edge at the top or bottom, and sit centred on where the fish was eaten
- [ ] The squid's size looks right next to the sharks (P1.1); the sprite viewer opens and its sizes reach the game
- [ ] Sprite viewer: each device in the list shows its screen outline (and landscape); sizes and hit areas change per device, stay after a reload, and **Copy values** has every device
- [ ] Hit areas: the gold circles match where eating and squid touches really happen in the game (shrink and grow them to feel it)
- [ ] The game feels the same speed in Chrome, Edge, Firefox and Safari, on a 60 Hz and a 120/144 Hz screen, and on a slow laptop (P1.5)
- [ ] Movement looks smooth (no stutter) on a high-refresh screen
- [ ] README on GitHub: the GIF plays, screenshots show, links work (P1.4)

**Tuner (localhost only)**

- [ ] **U** opens and closes it; sliders change the game live; changed values show in gold
- [ ] Clicking or dragging on the tuner doesn't feed the sharks
- [ ] Copy values → paste into `Tuning.js`; Reset restores

**Netlify**

- [ ] Deploy from GitHub (publish folder `public`, no build command; `netlify.toml` sets both)
- [ ] On the live site: no tuner, `?eat=10` does nothing

### Mobile (iPhone)

To play on a phone or iPad before deploying: run `npm run dev:lan` on the computer and open the address it prints (e.g. `http://192.168.1.212:14000/`) on the device, on the same Wi-Fi. The tuner works there too.

- [ ] The game fills the screen at the right size; no white bars; rotating the phone works
- [ ] The start text says "touch and hold to eat the fish"
- [ ] Touch and hold feeds the sharks; dragging your finger steers them; lifting stops them
- [ ] The page never scrolls, zooms, bounces, selects text or opens a long-press menu while you play
- [ ] The squid wakes up while you hold, and you can dodge it with your finger
- [ ] Fish knocked loose blink; blood and ink clouds look right
- [ ] A tap after game over starts a new game (and holding through game over doesn't)
- [ ] Play a whole game: frame rate is smooth, game speed feels the same as on the computer
- [ ] Sizes feel right on the small screen (the game uses the closest device's sizes from the sprite viewer)

### iPad

- [ ] Everything in the iPhone list, on the iPad Air in Safari, both ways round
- [ ] Two fingers at once: the sharks follow the first; lifting one doesn't stop feeding until both are up
- [ ] Frame rate is smooth (pixel density is now capped at 1)

## Playtest notes

### Playtest 1 (2026-12-13)

- [ ] **P1.1 Sprite size tool.** Make the squid larger. A page showing every sprite sheet side by side on the game background: animated, centred with padding, swimming in place facing the top of the window; a slider for the background colour from 0 fish to 100% of the fish needed to win; a size slider for each sprite.
- [ ] **P1.2 Squid in the instructions.** A second line under "click and hold to eat the fish": "avoid the squid".
- [ ] **P1.3 Squid moves in shoots.** Squids propel themselves one shoot at a time: a fast push at the start, then slow coasting. Still boid logic. The squid aims at where it expects the player to be, from the sharks' trajectory (the mouse position and the sharks' average position), and learns from the player's past dodges, so the player has to dodge it. The sprite keeps animating throughout (not a still image); the shoots aren't driven by the sprite's frames, and there's no blink before a shoot.
- [ ] **P1.4 README.** Media and up-to-date info, including the use of Claude Code; credit the images as generated with Nano Banana through Google Gemini.
- [ ] **P1.5 Same game speed on every computer.** The game runs faster or slower depending on the computer and browser. Make it step at a fixed speed whatever the hardware or browser.

### Playtest 2 (2026-12-13)

- [ ] **P2.1 Squid colour.** No greyed-out look while the squid is just not hunting (mouse not held): it stays in full colour. The greyed-out look is used only for the cooldown after it touches a shark.
- [ ] **P2.2 Blinking fish.** Fish knocked loose by the squid blink while they can't be eaten (the 1.2 s grace), like flashing arcade enemies, so the player knows they're safe for the moment. They switch between their colour and a pale flash every 110 ms (`blinkMs` in the tuner).

### Playtest 3 (2026-12-13)

- [ ] **P3.1 Sprite sizes from the viewer.** Squid 1.56×, blood cloud 0.87×, ink cloud 1.52× (fish 1, shark 1.2, cursor 0.15, game-over shark 3, kelp 1.5 unchanged).
- [ ] **P3.2 B8.** Draw each blood cloud once.
- [ ] **P3.3 B6 and game speed.** Apply the speed cap; add a game-speed control to the dev tuner.
- [ ] **P3.4 Game-over shark's last frame.** The 9th, empty frame is intended: the shark disappears and nothing is drawn after it. Kept, and made safe (frames past the sheet's edge are skipped instead of drawn).
- [ ] **P3.5 Unused files.** List them for Jamie to review before anything is deleted. Jamie confirmed: all deleted.
- [ ] **P3.6 Touch controls.** Add them now, plus to-do items for playing on the iPad and iPhone.

### Playtest 4 (2026-12-13)

- [ ] **P4.1 Sizes per device.** A device list in the sprite viewer with common phone and tablet sizes. Choosing one draws a border the size and shape of that screen around the sprites. Settings are saved as sizes are adjusted and devices are switched. Copy values exports the sizes for every device. (The game uses the closest device's sizes on a touch screen.)
- [ ] **P4.2 Hit areas.** Show the hit distance of the fish, shark and squid as a highlighted area under each sprite, adjustable like the sprite sizes (per device). A hit counts when two areas overlap; the defaults (fish 25, shark 25, squid 35 px) keep the game's old 50 px eat and 60 px touch distances.

### Requests (2026-12-13)

- [ ] **R1 Play on my touch devices.** A way to serve the game on the home network to play on the phone and iPad: `npm run dev:lan`, which prints the addresses to open. (`npm run dev` is now this computer only.)
