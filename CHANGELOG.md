# Changelog

Built from the git history. Newest first.

## Unreleased (2026-12-13)

- Squid enemy: wakes up while you feed, chases the sharks and knocks eaten fish loose (3 per touch).
- Much faster: tinted sprites are cached instead of re-tinted every frame (11–18 FPS → 60).
- Fixed: phone viewport, a timer leak per eaten fish, sharks circling faster after a double press, reset without a fresh click from the second game on.
- Static site for Netlify (Node server removed); dev tuner, oxlint and Prettier added.
- The squid moves in shoots (a fast jet, then coasting) and aims where it expects the player to be, learning from how they dodge. It turns to face its aim just before each shoot.
- Same game speed on every computer and screen: movement runs in fixed steps, 60 per second.
- The squid is drawn larger (0.8×); "avoid the squid" added to the instructions.
- Sprite viewer (dev): every sprite sheet side by side on the game's sea, with size sliders the game picks up.
- Fixed: blood and ink clouds showed a straight edge as they faded, and blood clouds drew off-centre.
- The squid is greyed out only during its cooldown after a touch (full colour otherwise); fish it knocks loose blink while they can't be eaten.
- Touch controls for phones and tablets (touch and hold to feed, drag to steer).
- Speed cap now applies to every boid; blood clouds drawn once (lighter, as the art is); new sprite sizes (bigger squid, blood and ink clouds).
- Sprite viewer: sizes per phone and tablet (with screen outlines), and adjustable hit areas for fish, sharks and the squid; the game uses the closest device's sizes.
- `npm run dev:lan` to play on a phone or tablet on the same Wi-Fi.
- README rewritten with a gameplay GIF, screenshots and credits.

## 2026-05-17

- Hammerhead and fish sprite sheets (second versions) tested; files moved into `public/js/Boids/`.
- Favicon and the fish scoreboard; refactor.

## 2026-05-15

- Ripples where you feed, and the animated shark cursor.
- Classes for the boids and sprites; blood clouds when a fish is eaten.

## 2026-05-14

- Revival: the game-over shark sprite sheet, and code fixes.

## 2019-02 (original version)

- Phaser 3 experiments, later removed; README.
- The sharks go where the player touches instead of seeking the closest fish.
- End-game tracker; fish respawning.
- Fish die when a shark overlaps them; sharks home in only on live fish.
- Shark tracking on screen press; shark spawn points; faster sharks while feeding.
- Fish spawn points in the corners; alternate fish skins for smoother animation.
- Fish and shark images on the boids, rotated to their heading; colour scheme; first deploy to Heroku.

## 2019-01

- First commit: the p5.js flocking example (`boids.js`), then `boid.js` built from it, and `boi.js`, an attempt without p5's helpers.
