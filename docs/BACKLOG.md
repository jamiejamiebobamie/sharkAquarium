# Shark Aquarium backlog

Everything open, in this order: dev tools, end-of-project items, the review checklist, then playtest notes.
Finished items move to [DONE.md](DONE.md) with their date. Jamie ticks the boxes.

## Dev tools

All of them load only on `localhost` or a LAN address (192.168.x.x, 10.x.x.x, 172.16–31.x.x), never on the live site.

| Tool                 | How to open                                                                        | What it's for                                                                                                                                                                                                                                                                      |
| -------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tuner                | `npm run dev`, open the game, press **U** (or the "Tuner (U)" button, bottom left) | Live sliders for every number in `public/js/Tuning.js` (fish, sharks, squid, game). Changes are kept between reloads; **Copy values** copies them as JSON to paste into `Tuning.js`; **Reset** goes back to `Tuning.js`.                                                           |
| `?eat=<n>`           | add to the address, e.g. `http://localhost:14000/?eat=15`                          | Starts with n fish already eaten, to test the squid without playing.                                                                                                                                                                                                               |
| `window.__sharkGame` | browser console                                                                    | `getState()` (score, squid, timers, blood clouds), `eatFish(n)`, `getFps()`, `TUNING`. Used by scripted browser checks.                                                                                                                                                            |
| Sprite viewer        | `npm run dev`, open `http://localhost:14000/tools/sprite-viewer/`                  | Every sprite sheet animated side by side on the game's sea. Sea-colour slider (0 fish → all 40), view zoom, a show box and size slider per sprite. Sizes are kept on this computer and the game on localhost uses them; **Copy values** to paste into `public/js/SpriteSheets.js`. |
| Sprite generator     | `python tools/sprites/make_sprites.py`                                             | Re-cuts the squid sheet from the Affinity export, makes the greyed-out squid sheet (shown after a touch), the blood cloud (padded, with its cut-off top and bottom faded out) and the ink cloud.                                                                                   |

## End of Project Items

- [ ] B5: fish all spawn at the top-left corner (`FishBoid` never passes `x, y` on to `BaseBoid`), so the spawn points are ignored. Likely the README's "fish line up diagonally" to-do. _Fixing changes how a game starts._
- [ ] B6: the speed cap never applies to any boid (p5 0.6 has no `deltaTime`, so `velocity.limit()` gets NaN). _Fixing changes the game's feel; tune with the tuner afterwards._
- [ ] B7: all 40 fish share one sprite, so they all flap in step.
- [ ] B8: blood clouds are drawn twice per frame (they look twice as dark as the art). Drawing once would make them lighter.
- [ ] B9: the game-over shark is set to 9 frames; its sheet has 8 (a blank last frame). _(The blood-cloud half of this was fixed 2026-12-13.)_
- [ ] B10: the fish respawn timer starts two new timers each time it fires, so respawning speeds up exponentially. Intended?
- [ ] B11: leftovers: `console.log`s in SharkBoid/FishBoid, 5 unused images loaded at start (fish1/2, shark1/2, transparency), `public/js/sketch copy.js`, and now `bloodCloud.png` / `bloodCloud2.png` (replaced by the generated `blood_cloud_sprite_sheet.png`; the generator still reads `bloodCloud.png`, so keep that one).
- [ ] B12: after a reset, the bottom of the background keeps the last game's red until the first fish is eaten (`progress` isn't reset).
- [ ] B13: the "FPS" and "Enemies Alive" text in the top-left is cut off at the screen's left edge (it's drawn centre-aligned at x=40).
- [ ] The README lists an old email address publicly.
- [ ] Decide devices: the game has no touch-specific layout yet (phone / iPad).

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
- [ ] The squid's size (0.8×) looks right next to the sharks (P1.1); the sprite viewer opens and its sizes reach the game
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

- [ ] The game fills the screen at the right size (the viewport tag was broken before 2026-12-13)
- [ ] Touch and hold feeds the sharks; the squid wakes up while holding
- [ ] Frame rate is smooth

### iPad

- [ ] Same as iPhone, on the iPad Air in Safari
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
