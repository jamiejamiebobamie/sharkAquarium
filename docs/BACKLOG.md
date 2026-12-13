# Shark Aquarium backlog

Everything open, in this order: dev tools, end-of-project items, the review checklist, then playtest notes.
Finished items move to [DONE.md](DONE.md) with their date. Jamie ticks the boxes.

## Dev tools

All of them load only on `localhost` or a LAN address (192.168.x.x, 10.x.x.x, 172.16–31.x.x), never on the live site.

| Tool                 | How to open                                                                        | What it's for                                                                                                                                                                                                            |
| -------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tuner                | `npm run dev`, open the game, press **U** (or the "Tuner (U)" button, bottom left) | Live sliders for every number in `public/js/Tuning.js` (fish, sharks, squid, game). Changes are kept between reloads; **Copy values** copies them as JSON to paste into `Tuning.js`; **Reset** goes back to `Tuning.js`. |
| `?eat=<n>`           | add to the address, e.g. `http://localhost:14000/?eat=15`                          | Starts with n fish already eaten, to test the squid without playing.                                                                                                                                                     |
| `window.__sharkGame` | browser console                                                                    | `getState()` (score, squid, timers, blood clouds), `eatFish(n)`, `getFps()`, `TUNING`. Used by scripted browser checks.                                                                                                  |
| Sprite generator     | `python tools/sprites/make_sprites.py`                                             | Re-cuts the squid sheet from the Affinity export, makes the greyed-out (inactive) squid sheet and the ink cloud.                                                                                                         |

## End of Project Items

- [ ] B5: fish all spawn at the top-left corner (`FishBoid` never passes `x, y` on to `BaseBoid`), so the spawn points are ignored. Likely the README's "fish line up diagonally" to-do. _Fixing changes how a game starts._
- [ ] B6: the speed cap never applies to any boid (p5 0.6 has no `deltaTime`, so `velocity.limit()` gets NaN). _Fixing changes the game's feel; tune with the tuner afterwards._
- [ ] B7: all 40 fish share one sprite, so they all flap in step.
- [ ] B8: blood clouds are drawn twice per frame (they look twice as dark as the art). Drawing once would make them lighter.
- [ ] B9: the blood-cloud sheet is set up as 7 frames of 352×385; it's 6 frames of 352×192 (clouds draw off-centre). The game-over shark is set to 9 frames; its sheet has 8 (a blank last frame).
- [ ] B10: the fish respawn timer starts two new timers each time it fires, so respawning speeds up exponentially. Intended?
- [ ] B11: leftovers: `console.log`s in SharkBoid/FishBoid, 5 unused images loaded at start (fish1/2, shark1/2, transparency), `public/js/sketch copy.js`.
- [ ] B12: after a reset, the bottom of the background keeps the last game's red until the first fish is eaten (`progress` isn't reset).
- [ ] The README lists an old email address publicly.
- [ ] Prettier: run `npm run format` as its own commit (formatting only), after this work is committed.
- [ ] Decide devices: the game has no touch-specific layout yet (phone / iPad).

## Review checklist

### Desktop

**Start**

- [ ] The page fills the window; no scrollbars; the shark cursor shows
- [ ] FPS reads ~60 in Chrome, Edge, Firefox and Safari (it was 11–18 before the 2026-12-13 speed-up)

**Playing**

- [ ] Fish, sharks, scoreboard fade and ripples look the same as before the speed-up
- [ ] Squid is greyed out and keeps away from the sharks while the mouse isn't held, even after the sharks have eaten
- [ ] The squid never leaves the screen (it slides along an edge if a shark pins it there)
- [ ] Hold the mouse with fish eaten: the squid turns full colour and chases the sharks
- [ ] A touch: score drops by 3, fish burst out where it happened, ink cloud, squid swims off greyed out
- [ ] Release the mouse: the squid greys out again
- [ ] Press twice quickly without releasing: the sharks circle at their normal speed (they used to speed up)

**Game over**

- [ ] Hold the mouse through the game-over shark, release after "thanks for playing!" appears: it does NOT reset (2nd and later games too)
- [ ] A fresh click resets; play a second and third game
- [ ] Play a long game (many fish eaten and respawned): FPS stays at ~60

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

_(none yet)_
