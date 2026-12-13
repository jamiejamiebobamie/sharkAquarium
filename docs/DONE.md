# Done

Finished items, newest first.

## 2026-12-13

**Squid**

- Squid enemy (one), a boid like the fish and sharks (`SquidBoid`, `SquidFlock`), using Jamie's squid sprite sheet.
- Active only while the player holds the mouse and the sharks have eaten fish: full colour, chases the nearest shark. A touch makes the sharks lose 3 eaten fish, which burst out at that spot, and the squid leaves an ink cloud and swims off for 3 s.
- Inactive: greyed out (a desaturated sheet), keeps away from the sharks, stays on screen.
- Fish knocked loose can't be eaten again for 1.2 s.

**Bugs**

- B1: the viewport tag had no `content=`, so phones rendered the page at desktop width.
- B2: every eaten fish started a blood-cloud growth timer that never stopped; finished blood clouds were also kept and drawn forever.
- B3: a second press before a release stacked another shark-circling interval (circling sped up).
- B4: from the second game on, releasing the mouse after game over reset the game without a fresh click.

**Speed** (11–18 FPS → 60, measured in headless Edge at 2x scale)

- Tinted sprites are tinted once and cached. p5 0.6 re-tinted the whole sheet pixel by pixel on every draw (40 fish, 3 sharks and the scoreboard, every frame).
- Sprites draw straight to the canvas.
- Canvas pixel density capped at 1 (`MAX_PIXEL_DENSITY` in sketch.js).
- Background gradient built only when its colours change; the extra full-screen fill under it removed.
- Ripple colour worked out once per frame instead of once per ripple.

**Blood cloud edge** (Jamie's report)

- The blood-cloud art ran into the top and bottom of its sheet, so the cloud ended in a straight line as it faded. The sprite generator now makes `blood_cloud_sprite_sheet.png`: each frame gets 32 px of room above and below, and the cut-off rows fade out over 28 px. The ink cloud is built from it, so it's fixed too.
- B9 (blood-cloud half): the sheet was read as 7 frames of 352×385; it's 6 of 352×192 (now 352×256 with the room added), so clouds also draw centred now.

**Playtest 3**

- Sprite sizes from the sprite viewer: squid 1.56×, blood cloud 0.87×, ink cloud 1.52×.
- B8: blood clouds were drawn twice per frame; now once (they're lighter, as the art is).
- B6: the speed cap now applies (it was `limit(NaN)`, so no cap). Fish no longer spike to 25 px per step (cap ~8.5); average speeds barely changed.
- Game speed: a `gameSpeed` tuner value (dev only) scales the steps per second: 0.5, 1, 2, or 0 to pause movement.
- B9 (game-over shark): its empty 9th frame is intended (the shark vanishes before the end text). Kept; frames past the sheet's edge are now skipped rather than drawn.
- Touch controls: touch and hold feeds, dragging steers, lifting stops; the page can't scroll, zoom or open a long-press menu; a tap resets after game over; the start text says "touch and hold" on touch screens.
- README: the old email address was removed in the rewrite.

**Playtest 4**

- Sprite viewer: a device list (desktop, iPhone SE, iPhone 15/16, iPhone Pro Max, Pixel 8, iPad mini, iPad Air, iPad Pro) with a landscape option. A device shows its screen outline, with sprites cut off where the screen ends, and keeps its own sizes, saved as you change them. **Copy values** exports every device's sizes as `DEVICE_SIZES`.
- The game uses those sizes: desktop on a computer, and the closest device on a touch screen (`?device=<key>` on localhost).
- Hit areas: fish, sharks and the squid have a hit radius (a gold circle in the viewer, with a slider per device). A shark eats a fish, and the squid touches a shark, when their circles overlap. The defaults keep the old distances. The squid's touch distance moved from the tuner to the viewer.
- Fixed: on the step the squid touched a shark it was still drawn in colour for one frame.

**Unused files deleted** (Jamie confirmed)

- `public/js/sketch copy.js`, `bloodCloud2.png`, the first fish and shark sprite sheets, `shark-favicon.svg`, and the five old images the game loaded but never drew (`fish1Resized_BW`, `fish2Resized_BW`, `shark1Resized`, `shark2Resized`, `transparency`), with the old two-image animation code that loaded them.

**Play on touch devices**

- `npm run dev:lan` serves the game on the home network and prints the addresses to open on a phone or iPad (game, sprite viewer, `?device=iphone`). `npm run dev` now listens on this computer only, and a port already in use gives a clear message.

**Project**

- Prettier run over the existing code as its own commit (formatting only).

- Static site for Netlify: `public/index.html`, `netlify.toml`; the Express server, Procfile and handlebars views removed. Node is now only for dev tools.
- Dev tools: tuner (U), `?eat=`, `window.__sharkGame`, all on localhost / LAN only.
- `Tuning.js`: every gameplay number in one place.
- `Timers.js`: all game timers in one place; a reset clears them.
- oxlint (`npm run lint`) and Prettier config (`npm run format`); npm instead of yarn.
- docs/BACKLOG.md, docs/DONE.md, CHANGELOG.md.
- Watercolor sprite themes tried and removed at Jamie's request.
