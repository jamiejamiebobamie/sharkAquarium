// Every sprite sheet the game draws: its file, frame size, frame count, speed and
// the size it's drawn at (scale). sketch.js builds its sprites from these.
//
// The sprite viewer (npm run dev, then http://localhost:14000/tools/sprite-viewer/)
// shows them all on the game background with a size slider for each. On localhost
// the game uses the viewer's sizes straight away; its "Copy values" button gives
// the scales to paste here to keep them.

export const SPRITE_SHEETS = {
    fish: {
        label: 'Fish',
        path: '/images/spritesheets/gamefish_sprite_sheet2.png',
        spriteWidth: 55,
        spriteHeight: 100,
        totalFrames: 7,
        animSpeed: 100, // ms per frame (the game speeds it up and down with the fish's speed)
        scale: 1,
        swims: true,
        tint: [110, 12, 102], // a typical school's tint (each school, and each fish, varies)
        alpha: 200,
    },
    shark: {
        label: 'Shark',
        path: '/images/spritesheets/gameshark_sprite_sheet2.png',
        spriteWidth: 89,
        spriteHeight: 160,
        totalFrames: 7,
        animSpeed: 200,
        scale: 1.2,
        swims: true,
        tint: [150, 150, 150],
        alpha: 228,
    },
    squid: {
        label: 'Squid',
        path: '/images/spritesheets/enemysquid_sprite_sheet.png',
        inactivePath: '/images/spritesheets/enemysquid_sprite_sheet_inactive.png', // drawn while it isn't hunting
        spriteWidth: 200,
        spriteHeight: 280,
        totalFrames: 7,
        animSpeed: 220,
        scale: 0.8,
        swims: true,
    },
    bloodCloud: {
        label: 'Blood cloud',
        path: '/images/spritesheets/blood_cloud_sprite_sheet.png', // made by tools/sprites/make_sprites.py
        spriteWidth: 352,
        spriteHeight: 256,
        totalFrames: 6,
        animSpeed: 150,
        scale: 0.45, // grows by +0.3 over its animation
    },
    inkCloud: {
        label: 'Ink cloud',
        path: '/images/spritesheets/ink_cloud_sprite_sheet.png',
        spriteWidth: 352,
        spriteHeight: 256,
        totalFrames: 6,
        animSpeed: 160,
        scale: 0.5,
    },
    sharkCursor: {
        label: 'Shark cursor',
        path: '/images/spritesheets/sharkCursor_sprite_sheet.png',
        spriteWidth: 269,
        spriteHeight: 290,
        totalFrames: 9,
        animSpeed: 75,
        scale: 0.15,
    },
    gameOverShark: {
        label: 'Game-over shark',
        path: '/images/spritesheets/final_spritesheet.png',
        spriteWidth: 320,
        spriteHeight: 385,
        totalFrames: 9,
        animSpeed: 150,
        scale: 3,
    },
    kelp: {
        label: 'Kelp (unused)',
        path: '/images/spritesheets/kelp_spritesheet.png',
        spriteWidth: 111,
        spriteHeight: 429,
        totalFrames: 8,
        animSpeed: 300,
        scale: 1.5,
    },
};

// The viewer and the game (on localhost only) share sizes through this key.
export const SPRITE_SCALES_STORAGE_KEY = 'sharkAquarium.dev.spriteScales';

// The starting scales, for the viewer's "Reset".
export const DEFAULT_SPRITE_SCALES = Object.fromEntries(
    Object.entries(SPRITE_SHEETS).map(([key, sheet]) => [key, sheet.scale]),
);

// Dev only (call it behind the game's IS_DEV check): use the sizes saved by the sprite viewer.
export function applySavedSpriteScales() {
    try {
        const saved = JSON.parse(localStorage.getItem(SPRITE_SCALES_STORAGE_KEY) || 'null');
        if (!saved) return;
        Object.entries(saved).forEach(([key, scale]) => {
            if (SPRITE_SHEETS[key] && Number.isFinite(scale) && scale > 0) SPRITE_SHEETS[key].scale = scale;
        });
    } catch {
        localStorage.removeItem(SPRITE_SCALES_STORAGE_KEY);
    }
}
