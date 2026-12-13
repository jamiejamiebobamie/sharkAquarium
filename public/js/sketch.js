import { SharkBoid } from './Boids/SharkBoid.js';
import { FishBoid } from './Boids/FishBoid.js';
import { SquidBoid } from './Boids/SquidBoid.js';
import { SharkFlock, FishFlock, SquidFlock } from './Flock.js';
import { Sprite } from './Sprite.js';
import { Ripples } from './Ripples.js';
import { Scoreboard } from './Scoreboard.js';
import { Timers } from './Timers.js';
import { FixedStepClock } from './FixedStepClock.js';
import { TUNING } from './Tuning.js';
import { SPRITE_SHEETS, applyDeviceSizes } from './SpriteSheets.js';
import {
    NUM_FISH_FLOCKS,
    NUM_FISH,
    TOTAL_NUM_FISH,
    STEPS_PER_SECOND,
    MAX_STEPS_PER_FRAME,
    MAX_DRAWS_PER_SECOND,
    BLOOD_RED_COLOR,
    SEA_BLUE_BACKGROUND_COLOR,
    DEEP_SEA_COLOR,
} from './GameConfig.js';

// Dev tools (the tuner, window.__sharkGame, ?eat=) load only on this machine or
// a LAN address (for testing on a phone or iPad), never on the live site.
const IS_DEV =
    /^(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(
        window.location.hostname,
    );

// IMGS - - - -IMGS
const sheetImgs = {}; // sheetImgs[key] for every entry in SPRITE_SHEETS
var fishFlocks;
var flockShark;
let fishScoreBoardImg;
let squidInactiveImg;
// IMGS - - - - IMGS

// CONSTANTS - - - - CONSTANTS
// (fish counts and sea colours: GameConfig.js; sprite sizes: SpriteSheets.js)
const MAX_WINDOW_WIDTH = 4000;
const NUM_SHARKS = 3; // per game
const NUM_SEAWEED_STRANDS = 2;
const NUM_SQUIDS = 1; // per game (how many fish a touch steals: TUNING.game.squidStealAmount)
// Canvas pixels per screen pixel, capped: a retina iPad otherwise draws 4x the
// pixels every frame. 1 is fastest; 1.5 is sharper on hi-dpi screens.
const MAX_PIXEL_DENSITY = 1;
const INSTRUCTION_LINE_GAP = 35; // px between the instruction lines
// CONSTANTS - - - - CONSTANTS

// GLOBAL STATE VARS - - - - GLOBAL STATE VARS
let backgroundColor = SEA_BLUE_BACKGROUND_COLOR;
let numFishKilled = 0;
let isScreenClickedOnce = false;
let isGameOver = false;
let isRemoveSharks = false;
let isRemoveGameOverShark = false;
let isFeeding = false;
let isReset = false;
let bloodClouds = [];
let seaweed = [];
const ripples = new Ripples();
let fishScoreBoard;
let rippleColor; // used for score text too
let gameOverSharkSprite;
let sharkCursorSprite;
let gameSharkSprite;
let gameFishSprite;
let scoreBoardOpacity = 0;
let intervalRef;
let progress = 0;
let fishRespawnTimeout = [];
let squidFlock;
let inkClouds = [];
let sizesDevice = 'desktop'; // which DEVICES entry the sprite sizes came from (SpriteSheets.js)
let squidTouches = 0; // this game's squid touches (dev state only)
// a phone or tablet (a finger, not a mouse, is the main pointer): changes the start instructions
const IS_TOUCH_SCREEN = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

const gameClock = new FixedStepClock({
    stepsPerSecond: STEPS_PER_SECOND,
    maxStepsPerFrame: MAX_STEPS_PER_FRAME,
    getSpeed: () => TUNING.game.gameSpeed, // a tuner value; always 1 on the live site
});
const timers = new Timers(); // every timeout/interval the game starts; resetGame() clears them all
let backgroundGradient; // cached: rebuilt only when its colours or the window height change
let backgroundGradientKey;

const sketch = (p) => {
    // a Sprite from an entry in SPRITE_SHEETS (file, frame size, frame count, speed and size)
    const spriteFrom = (key, options = {}) => {
        const { spriteWidth, spriteHeight, totalFrames, animSpeed, scale } = SPRITE_SHEETS[key];
        return new Sprite({
            p,
            spriteSheet: sheetImgs[key],
            spriteWidth,
            spriteHeight,
            totalFrames,
            animSpeed,
            animScale: scale,
            posX: 0,
            posY: 0,
            ...options,
        });
    };

    const getAreSharksFeeding = () => isFeeding;

    const getIsGameOver = () => isGameOver;

    const computeRippleColor = (progress) => {
        rippleColor = p.lerpColor(p.color('#017efbff'), p.color('#f96969ff'), progress);
    };

    const computeBackgroundColor = (progress) => {
        backgroundColor = p.lerpColor(p.color(SEA_BLUE_BACKGROUND_COLOR), p.color(BLOOD_RED_COLOR), progress);
    };

    const doRespawnFishLogic = () => {
        if (isGameOver) return false;
        numFishKilled -= 1;
        updateVisuals();
        return true;
    };

    const updateVisuals = () => {
        progress = numFishKilled / TOTAL_NUM_FISH;
        computeRippleColor(progress);
        computeBackgroundColor(progress);
    };

    const doFishDeathLogic = ({ posX, posY, velocity }) => {
        numFishKilled += 1;
        isGameOver = TOTAL_NUM_FISH == numFishKilled;

        if (isGameOver) isFeeding = false;
        else {
            fishRespawnTimeout.forEach((timeout) => timers.clear(timeout));
            fishRespawnTimeout = [];
            fishRespawnTimeout.push(restartFishRespawn(3000));
        }

        updateVisuals();

        flashScoreboard();
        isScreenClickedOnce = true;
        const bloodCloudScale = SPRITE_SHEETS.bloodCloud.scale;
        const bc = spriteFrom('bloodCloud', {
            posX: posX,
            posY: posY,
            rotation: velocity.heading() + p.radians(180),
            // the cloud is finished: stop growing it and let draw() drop it
            // (the growth interval used to wait for a scale of .75 it never reached, so it ran forever)
            cleanupFunc: () => {
                bc.isDone = true;
                timers.clear(bcScaleIntervalRef);
            },
        });
        const bcScaleIntervalRef = timers.setInterval(() => {
            const scale = 0.3 * (bc.currentFrame / bc.totalFrames);
            bc.updateAnimScale(bloodCloudScale + scale);
        }, bc.animSpeed);
        bloodClouds.push(bc);
    };

    const flashScoreboard = () => {
        scoreBoardOpacity = 2;
        timers.clear(intervalRef);
        intervalRef = timers.setInterval(() => {
            if (scoreBoardOpacity <= 0) timers.clear(intervalRef);
            scoreBoardOpacity -= 0.1;
        }, 100);
    };

    // A squid touched a shark: the sharks lose up to TUNING.game.squidStealAmount
    // eaten fish, which burst back out where it happened, and the squid leaves an ink cloud.
    const doSquidHitLogic = ({ posX, posY }) => {
        if (isGameOver || numFishKilled <= 0) return;
        squidTouches += 1;
        const amount = Math.min(TUNING.game.squidStealAmount, numFishKilled);
        for (let i = 0; i < amount; i++) {
            const flocksWithDeadFish = fishFlocks.filter(({ boids }) => boids.some(({ isDead }) => isDead));
            if (!flocksWithDeadFish.length) break;
            const flock = flocksWithDeadFish[Math.floor(Math.random() * flocksWithDeadFish.length)];
            flock.respawn(doRespawnFishLogic, 1, { x: posX, y: posY });
        }
        flashScoreboard();

        const ink = spriteFrom('inkCloud', {
            posX,
            posY,
            rotation: Math.random() * Math.PI * 2,
            cleanupFunc: () => {
                ink.isDone = true;
            },
        });
        inkClouds.push(ink);
    };

    p.preload = () => {
        // this screen's sprite sizes and hit areas (on localhost: the sprite viewer's, and ?device=<key>)
        sizesDevice = applyDeviceSizes({ isDev: IS_DEV });
        Object.entries(SPRITE_SHEETS).forEach(([key, { path }]) => {
            sheetImgs[key] = p.loadImage(path);
        });
        squidInactiveImg = p.loadImage(SPRITE_SHEETS.squid.inactivePath);
        fishScoreBoardImg = p.loadImage('./images/fish_scoreboard.png');
    };

    p.setup = () => {
        p.pixelDensity(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_DENSITY));
        var canvas = p.createCanvas(getWidth(), p.windowHeight);
        canvas.parent('sketch-holder');
        p.imageMode(p.CENTER);
        p.textAlign(p.CENTER, p.CENTER);

        p.frameRate(MAX_DRAWS_PER_SECOND); // drawing only: movement runs on gameClock

        fishScoreBoard = new Scoreboard(p, getWidth, fishScoreBoardImg);

        rippleColor = p.color('#017efbff');

        const sizeGroups = [
            { heightAdjustment: 0, scale: 1.5 },
            // {heightAdjustment: 20, scale: 1},
            // {heightAdjustment: 40, scale: .8},
            // {heightAdjustment: 40, scale: .8},
            { heightAdjustment: 20, scale: 1 },
            // {heightAdjustment: 0, scale: 1.5},
        ];
        const seaweedHorizontalPlacement = [
            // 0,
            getWidth() * (1 / 16),
            // getWidth() * (2 / 16), getWidth() * (14 / 16),
            getWidth() * (15 / 16),
            // getWidth()
        ];
        Array(NUM_SEAWEED_STRANDS)
            .fill(0)
            .forEach((_, i) => {
                const strand = new Sprite({
                    p,
                    spriteSheet: sheetImgs.kelp,
                    animScale: sizeGroups[i].scale,
                    posX: seaweedHorizontalPlacement[i],
                    posY: p.windowHeight - 180 + sizeGroups[i].heightAdjustment,
                    spriteWidth: 111,
                    spriteHeight: 429,
                    totalFrames: 8,
                    animSpeed: 300,
                    animDelayInMillis: Math.abs(p.sin(Math.PI * i * 100)) * 100,
                    isRepeat: true,
                });
                seaweed.push(strand);
            });

        // animSpeed: 50 (fast) to 1000 (slow) ... maybe anim.stop() then play on interval if not "isFeeding"?
        gameFishSprite = spriteFrom('fish', { isRepeat: true });

        sharkCursorSprite = spriteFrom('sharkCursor', {
            posX: p.mouseX,
            posY: p.mouseY,
            isRepeat: true,
            isStopped: true,
        });

        gameOverSharkSprite = spriteFrom('gameOverShark', {
            posX: getWidth() / 2 - 50,
            posY: p.windowHeight / 2,
            animDelayInMillis: 1000, //500,
            cleanupFunc: () => {
                isRemoveGameOverShark = true;
                p.cursor(p.ARROW);
            },
            duringAnimPlayFunc: ({ totalFrames, currentFrame }) => {
                if (currentFrame + 5 >= totalFrames) isRemoveSharks = true;
            },
        });
        resetGame();

        if (IS_DEV) import('./DevPanel.js').then(({ mountDevPanel }) => mountDevPanel(devHandle));
    };

    // Dev-only handle for the dev panel and for scripted checks (headless browser).
    const devHandle = {
        TUNING,
        getFps: () => p.frameRate(),
        getSteps: () => gameClock.totalSteps, // movement steps since the page loaded
        fishBoids: () => fishFlocks.flatMap(({ boids }) => boids), // for scripted checks
        sharkBoids: () => flockShark.boids,
        millis: () => p.millis(),
        get squidBoid() {
            return squidFlock.boids[0]; // for scripted checks of the squid's aim and learning
        },
        // eat n live fish, as if the sharks caught them (to test the squids without playing)
        eatFish: (n) => {
            const alive = fishFlocks.flatMap(({ boids }) => boids.filter(({ isDead }) => !isDead));
            alive.slice(0, n).forEach((fish) => {
                fish.isDead = true;
                doFishDeathLogic({ posX: fish.position.x, posY: fish.position.y, velocity: fish.velocity });
            });
        },
        getState: () => ({
            sizesDevice,
            numFishKilled,
            isGameOver,
            isFeeding,
            bloodClouds: bloodClouds.length,
            squidTouches,
            timers: timers.ids.size, // live timeouts/intervals (leak check)
            squids: squidFlock.boids.map((squid) => ({
                isActive: squid.getIsActive(),
                x: Math.round(squid.position.x),
                y: Math.round(squid.position.y),
                speed: +squid.velocity.mag().toFixed(2),
                phase: squid.phase,
                shots: squid.shots,
                aim: squid.aim && { x: Math.round(squid.aim.x), y: Math.round(squid.aim.y) },
                dodgeBias: { along: Math.round(squid.dodgeBias.along), side: Math.round(squid.dodgeBias.side) },
            })),
        }),
    };

    function resetGame() {
        timers.clearAll(); // scoreboard fade, blood-cloud growth, fish respawns, shark circling
        bloodClouds = [];
        inkClouds = [];
        squidTouches = 0;
        ripples.reset();

        backgroundColor = SEA_BLUE_BACKGROUND_COLOR;
        numFishKilled = 0;
        isScreenClickedOnce = false;
        isGameOver = false;
        isRemoveSharks = false;
        isRemoveGameOverShark = false;
        isFeeding = false;
        isReset = false; // otherwise, from the second game on, any release after game over reset at once

        gameOverSharkSprite.reset();
        sharkCursorSprite.reset({ isStopped: true });

        p.noCursor();

        const spawnPoints = [
            [0, 0],
            [getWidth(), p.windowHeight],
            [0, p.windowHeight],
            [getWidth() / 2, p.windowHeight / 2],
            [getWidth() / 4, 0],
            [0, getWidth() / 2],
            [0, p.windowHeight / 2],
            [getWidth(), p.windowHeight],
            [getWidth() / 1.5, p.windowHeight / 1.5],
        ];

        flockShark = new SharkFlock(p, timers);
        for (var i = 0; i < NUM_SHARKS; i++) {
            gameSharkSprite = spriteFrom('shark', { isRepeat: true });
            var b = new SharkBoid({
                p,
                getWidth,
                x: spawnPoints[i + 5][0],
                y: spawnPoints[i + 5][1],
                FlockRef: flockShark,
                index: i,
                maxSpeed: p.random(11, 14),
                getAreSharksFeeding,
                getIsGameOver,
                gameSharkSprite,
            });
            flockShark.addBoid(b);
        }

        fishFlocks = Array(NUM_FISH_FLOCKS)
            .fill(0)
            .map((_, j) => {
                const flock = new FishFlock(p, j);
                flock.sharks = flockShark;
                for (var i = 0; i < NUM_FISH; i++) {
                    var b = new FishBoid({
                        p,
                        getWidth,
                        x: spawnPoints[j][0],
                        y: spawnPoints[j][1],
                        FlockRef: flock,
                        gameFishSprite,
                        index: i,
                        maxSpeed: p.random(8, 9),
                        doDeathLogic: doFishDeathLogic,
                        flockShark,
                        getAreSharksFeeding,
                        getIsGameOver,
                    });
                    flock.addBoid(b);
                }
                return flock;
            });
        fishRespawnTimeout = [];

        // the squid starts near the bottom of the screen
        squidFlock = new SquidFlock(p);
        for (let i = 0; i < NUM_SQUIDS; i++) {
            const squidSprite = spriteFrom('squid', {
                spriteSheet: squidInactiveImg,
                animDelayInMillis: Math.random() * 400, // so the squids don't pulse in step
                isRepeat: true,
            });
            squidFlock.addBoid(
                new SquidBoid({
                    p,
                    getWidth,
                    x: (getWidth() * (i + 1)) / (NUM_SQUIDS + 1),
                    y: p.windowHeight - 120,
                    FlockRef: squidFlock,
                    maxSpeed: p.random(6, 7),
                    squidSprite,
                    squidImgs: { active: sheetImgs.squid, inactive: squidInactiveImg },
                    flockShark,
                    getSharksFishCount: () => numFishKilled,
                    onSharkHit: doSquidHitLogic,
                    getAreSharksFeeding,
                    getIsGameOver,
                }),
            );
        }
    }

    const restartFishRespawn = (delay = 3000) => {
        return timers.setTimeout(() => {
            if (isGameOver || numFishKilled <= 0) {
                fishRespawnTimeout.forEach((timeout) => timers.clear(timeout));
                fishRespawnTimeout = [];
                return;
            }
            if (!isGameOver && numFishKilled > 0) {
                const flocksWithDeadFish = fishFlocks.filter(({ boids }) => boids.some(({ isDead }) => isDead));
                let respawnAmt = 1;
                const randIndex = Math.floor(Math.random() * flocksWithDeadFish.length);
                flocksWithDeadFish[randIndex].respawn(doRespawnFishLogic, respawnAmt);

                const timeDelay = delay - fishRespawnTimeout.length * 25;
                fishRespawnTimeout.push(restartFishRespawn(delay));
                fishRespawnTimeout.push(restartFishRespawn(timeDelay > 1000 ? timeDelay : 1000));
            }
        }, delay);
    };

    const getWidth = () => {
        return p.windowWidth < MAX_WINDOW_WIDTH ? p.windowWidth : MAX_WINDOW_WIDTH;
    };

    p.windowResized = () => {
        p.resizeCanvas(getWidth(), p.windowHeight);

        gameOverSharkSprite.updateAnimPos({
            posX: getWidth() / 2 - 50,
            posY: p.windowHeight / 2,
        });

        // seaweed.forEach(strand => strand.draw(p.millis()));
    };

    p.draw = () => {
        drawBackground(); // fills the whole canvas, so no p.background() underneath

        // Print current FPS and remaining enemies to the canvas
        p.fill('black');

        let currentFPS = Math.floor(p.frameRate());
        p.text('FPS: ' + currentFPS, 40, 40);
        p.text('Enemies Alive: ' + numFishKilled, 40, 60);

        if (!isScreenClickedOnce) showInstructions();

        if (isRemoveGameOverShark) showResetText();

        bloodClouds = bloodClouds.filter((bc) => !bc.isDone); // finished clouds used to be drawn (blank) forever

        drawBloodClouds(); // once per frame (they used to be drawn twice, twice as dark as the art)

        // movement runs at a fixed number of steps per second, so the game plays at the same
        // speed on every computer, browser and screen
        const { steps, alpha } = gameClock.advance(p.millis());
        for (let i = 0; i < steps; i++) {
            fishFlocks.forEach((fishFlock) => fishFlock.step());
            if (!isRemoveSharks) flockShark.step();
            if (!isRemoveSharks) squidFlock.step();
        }

        fishFlocks.forEach((fishFlock) => fishFlock.render(alpha));

        if (isGameOver && !isRemoveGameOverShark) gameOverSharkSprite.draw(p.millis());

        inkClouds = inkClouds.filter((ink) => !ink.isDone);
        inkClouds.forEach((ink) => ink.draw(p.millis()));

        if (!isRemoveSharks) flockShark.render(alpha);

        if (!isRemoveSharks) squidFlock.render(alpha);

        // seaweed.forEach(strand => strand.draw(p.millis()));

        // const update = gameSharkSprite.animSpeed - (flockShark.boids[0].velocity.mag() / flockShark.boids[0].maxSpeed) * gameSharkSprite.animSpeed / 2
        // gameSharkSprite.updateAnimSpeed(update);
        // gameSharkSprite.draw(p.millis());

        if (!isRemoveGameOverShark)
            fishScoreBoard.display({ isGameOver, scoreBoardOpacity, getWidth, numFishKilled, TOTAL_NUM_FISH });

        if (!isGameOver) {
            if (isFeeding && ripples.shouldUpdateRipples(p.millis())) {
                ripples.updateRipples(p, p.millis());
            }
            const isSharksInKillZone = isGetSharksInKillZone(flockShark);
            ripples.draw(p, rippleColor, numFishKilled, TOTAL_NUM_FISH, isSharksInKillZone);
            sharkCursorSprite.updateAnimPos({ posX: p.mouseX, posY: p.mouseY });
            sharkCursorSprite.draw(p.millis());
        }
    };

    const drawBackground = () => {
        const key = `${backgroundColor.toString()}|${progress}|${p.windowHeight}`;
        if (key !== backgroundGradientKey) {
            backgroundGradient = p.drawingContext.createLinearGradient(0, 0, 0, p.windowHeight);
            backgroundGradient.addColorStop(0, backgroundColor.toString());
            backgroundGradient.addColorStop(
                1,
                p.lerpColor(p.color(DEEP_SEA_COLOR), p.color(backgroundColor), progress).toString(),
            );
            backgroundGradientKey = key;
        }
        p.drawingContext.fillStyle = backgroundGradient;
        p.drawingContext.fillRect(0, 0, getWidth(), p.windowHeight);
    };

    const showInstructions = () => {
        p.strokeWeight(1);
        p.textSize(25);
        p.fill('#6db5fc');
        p.stroke('#6db5fc');
        p.text(
            IS_TOUCH_SCREEN ? 'touch and hold to eat the fish' : 'click and hold to eat the fish',
            getWidth() / 2 - 30,
            p.windowHeight / 2,
        );
        p.text('avoid the squid', getWidth() / 2 - 30, p.windowHeight / 2 + INSTRUCTION_LINE_GAP);
    };

    const showResetText = () => {
        p.strokeWeight(1);
        p.textSize(75);
        // p.fill('#000');
        // p.stroke('#000');
        p.fill('#3f0000ff');
        p.stroke('#3f0000ff');
        p.text('thanks for playing!', getWidth() / 2 - 20, p.windowHeight / 2 - 40);
        p.textSize(30);
        p.text('(click to reset)', getWidth() / 2 - 30, p.windowHeight / 2 + 25);
    };

    const drawBloodClouds = () => {
        bloodClouds.forEach((bc) => bc.draw(p.millis()));
    };

    const isGetSharksInKillZone = (flockShark) => {
        let isInDistance = false;
        flockShark.boids.forEach((shark) => {
            isInDistance =
                isInDistance ||
                shark.dieRadius * 3 >= p5.Vector.dist(shark.position, p.createVector(p.mouseX, p.mouseY));
        });
        return isInDistance;
    };

    const goHere = (mouseX, mouseY) => {
        if (isFeeding) {
            for (let i = 0; i < flockShark.boids.length; i++) {
                flockShark.boids[i].goHere = p.createVector(mouseX, mouseY);
            }
        }
    };
    p.mouseDragged = () => {
        if (!isGameOver) {
            goHere(p.mouseX, p.mouseY);
        }
    };

    // Touch: the first finger works like the mouse. p5 is told where it is (mouseX/mouseY, which the
    // sharks, fish, squid, ripples and cursor all read), and returning false stops the browser
    // scrolling, zooming, selecting or opening a menu on a long press. It also stops the browser's
    // copy of each touch as mouse events, so a tap doesn't press twice.
    const followTouch = () => {
        const touch = p.touches && p.touches[0];
        if (!touch) return;
        p.mouseX = touch.x;
        p.mouseY = touch.y;
    };
    p.touchStarted = () => {
        followTouch();
        p.mousePressed();
        return false;
    };
    p.touchMoved = () => {
        followTouch();
        p.mouseDragged();
        return false;
    };
    p.touchEnded = () => {
        if (p.touches && p.touches.length) return false; // another finger is still down
        p.mouseReleased();
        return false;
    };

    p.mousePressed = () => {
        if (isGameOver && isRemoveGameOverShark && isRemoveSharks && !isReset) {
            isReset = true;
        }
        if (!isGameOver) {
            isFeeding = true;
            sharkCursorSprite.play();
            goHere(p.mouseX, p.mouseY);
            flockShark.startSharkCirclePositionsInterval();
        }
    };
    p.mouseReleased = () => {
        if (isGameOver && isRemoveGameOverShark && isRemoveSharks && isReset) {
            resetGame();
        }
        isFeeding = false;
        sharkCursorSprite.stop();
        flockShark.clearUpdateSharkCirclePositionsInterval();
    };
};

new p5(sketch);
