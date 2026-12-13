// Game constants shared by the game and the dev pages (sprite viewer).

export const NUM_FISH_FLOCKS = 4;
export const NUM_FISH = 10; // per flock
export const TOTAL_NUM_FISH = NUM_FISH_FLOCKS * NUM_FISH; // eat them all to win

// Game speed: movement steps per real second, the same on every computer and screen
// (see FixedStepClock). 60 matches how the game was tuned (one step per frame at 60 FPS).
export const STEPS_PER_SECOND = 60;
// After a hitch longer than this many steps (tab hidden, slow frame), skip ahead instead of catching up
export const MAX_STEPS_PER_FRAME = 5;
// Most frames drawn per second; drawing faster than the steps only smooths the motion
export const MAX_DRAWS_PER_SECOND = 60;

export const SEA_BLUE_BACKGROUND_COLOR = '#003366'; // top of the sea at the start
export const BLOOD_RED_COLOR = '#880808'; // top of the sea when every fish is eaten
export const DEEP_SEA_COLOR = '#001d3b'; // bottom of the sea at the start

// The sea's gradient for a share of fish eaten (0..1), as [r, g, b, a] (0..255):
// the top goes from blue to blood red; the bottom from deep blue to the top's colour.
// Same maths as p5's lerpColor in sketch.js's drawBackground.
export function backgroundStops(progress) {
    const top = lerpRgba(hexToRgba(SEA_BLUE_BACKGROUND_COLOR), hexToRgba(BLOOD_RED_COLOR), progress);
    const bottom = lerpRgba(hexToRgba(DEEP_SEA_COLOR), top, progress);
    return { top, bottom };
}

export function rgbaString([r, g, b, a]) {
    return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a / 255})`;
}

function hexToRgba(hex) {
    const n = parseInt(hex.slice(1, 7), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

function lerpRgba(a, b, t) {
    return a.map((v, i) => v + (b[i] - v) * t);
}
