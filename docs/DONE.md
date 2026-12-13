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

**Project**

- Prettier run over the existing code as its own commit (formatting only).

- Static site for Netlify: `public/index.html`, `netlify.toml`; the Express server, Procfile and handlebars views removed. Node is now only for dev tools.
- Dev tools: tuner (U), `?eat=`, `window.__sharkGame`, all on localhost / LAN only.
- `Tuning.js`: every gameplay number in one place.
- `Timers.js`: all game timers in one place; a reset clears them.
- oxlint (`npm run lint`) and Prettier config (`npm run format`); npm instead of yarn.
- docs/BACKLOG.md, docs/DONE.md, CHANGELOG.md.
- Watercolor sprite themes tried and removed at Jamie's request.
