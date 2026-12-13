# Shark Aquarium

A small browser game built on boids. Hold the mouse (or your finger) down and a school of hammerhead sharks hunts the fish around the cursor. Eat all 40 to win, and keep away from the squid.

![Sharks hunting fish around the cursor while the squid shoots in](docs/media/gameplay.gif)

## How to play

- **Click and hold** (or touch and hold on a phone or tablet, dragging your finger to steer) to send the sharks after the cursor. Fish near the cursor and a shark are eaten.
- The sea turns red as the score goes up. Eat all 40 fish and the game-over shark appears; click again to play another round.
- **Avoid the squid.** While you're hunting it comes after you: a touch knocks 3 eaten fish loose and leaves an ink cloud. After a touch it greys out and jets away for a few seconds; let go of the mouse and it keeps its distance. Fish it knocks loose blink while they can't be eaten.

![The start screen](docs/media/start.png)

## The squid

The squid moves like a real one, in shoots: a fast jet, then a slow coast as the water drags it to a stop. Before each shoot it turns to face where it's going. That's your cue to dodge.

It aims at where it expects you to be, not where you are:

- **Where you are:** a point between the sharks' average position and the cursor.
- **Where you're heading:** that point's recent speed and direction, projected ahead by about the time the shoot takes to arrive.
- **How you dodge:** after each shoot it checks where you went compared with its prediction, measured along and across the shoot. It folds that into its next aims, so if you always dodge to the same side, it learns to aim there.

![The squid lining up a shoot; the dev crosshair shows its aim](docs/media/squid_aim.png)

## Boids

Boids are autonomous agents that copy the flocking of schools of fish and flocks of birds. Each one follows three simple rules: separation (don't crowd), alignment (head the way your neighbours head) and cohesion (stay near the group). The fish, sharks and squid are all boids with extra rules layered on: fish flee sharks, sharks circle the cursor, and the squid shoots.

The flocking started from the [p5.js flocking example](https://p5js.org/examples/simulate-flocking.html), itself based on Daniel Shiffman's _The Nature of Code_.

The game plays at the same speed on every computer and screen: movement runs in fixed steps, 60 per second, whatever the frame rate. A slow laptop runs extra steps to keep up, and a fast screen draws between steps so the motion stays smooth.

## Running it

The game is a static site: everything it serves is in `public/` (plain HTML and JavaScript modules, with p5.js 0.6 from a CDN). There is no build step. Node is only used for the local dev server and checks.

```sh
npm install     # once
npm run dev     # http://localhost:14000
npm run dev:lan # also on your Wi-Fi: prints the addresses to open on a phone or tablet
```

- **Deploy:** Netlify, from this GitHub repo. `netlify.toml` sets the publish folder to `public` with no build command.
- **Checks:** `npm run lint` (oxlint), `npm run format:check` / `npm run format` (Prettier).

## Dev tools

These load only on `localhost` or a LAN address, never on the live site.

| Tool                 | How to open                                   | What it's for                                                                                                                                                                                                                                                  |
| -------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tuner                | press **U** in the game                       | A live slider for every number in `public/js/Tuning.js` (fish, sharks, squid). Values are kept between reloads; **Copy values** gives JSON to paste back into `Tuning.js`.                                                                                     |
| Sprite viewer        | `http://localhost:14000/tools/sprite-viewer/` | Every sprite sheet animated side by side on the game's sea, with a size slider for each, and the hit area of the fish, sharks and squid. Pick a phone or tablet to see its screen outline and give it its own sizes; the game uses the closest device's sizes. |
| Game speed           | tuner: **game → gameSpeed**                   | 1 normal, 0.5 half, 2 double, 0 pauses movement.                                                                                                                                                                                                               |
| `?eat=<n>`           | e.g. `http://localhost:14000/?eat=15`         | Starts with n fish already eaten.                                                                                                                                                                                                                              |
| `window.__sharkGame` | browser console                               | `getState()`, `eatFish(n)`, `getFps()`, `TUNING`. Used by scripted browser checks.                                                                                                                                                                             |
| Sprite generator     | `python tools/sprites/make_sprites.py`        | Cuts the squid sheet, and makes the greyed-out squid, the blood cloud and the ink cloud.                                                                                                                                                                       |

<p>
  <img src="docs/media/tuner.png" alt="The tuner: sliders for every fish, shark and squid number" width="49%">
  <img src="docs/media/sprite_viewer.png" alt="The sprite viewer: every sprite sheet on the game's sea, with size sliders" width="49%">
</p>

## Project layout

```
public/            the site Netlify serves
  index.html
  js/sketch.js     game setup and the draw loop
  js/Boids/        BaseBoid, FishBoid, SharkBoid, SquidBoid
  js/Tuning.js     every gameplay number (the tuner edits these)
  js/SpriteSheets.js  each sprite sheet's frames and size
  images/          sprites, scoreboard, favicons
tools/             dev server, sprite viewer, sprite generator
docs/              backlog, finished work, README media
```

Open work is in [docs/BACKLOG.md](docs/BACKLOG.md), finished work in [docs/DONE.md](docs/DONE.md), and history in [CHANGELOG.md](CHANGELOG.md).

## Credits

- **Flocking:** the [p5.js flocking example](https://p5js.org/examples/simulate-flocking.html), after Daniel Shiffman's _The Nature of Code_.
- **Images:** generated with Nano Banana through Google Gemini.
- **Development:** the 2026 update (the squid, the speed work, the fixed game speed, and the tuner and sprite viewer) was built with [Claude Code](https://claude.com/claude-code), Anthropic's coding agent.
- **Library:** [p5.js](https://p5js.org/).
