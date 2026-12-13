// Every sprite sheet the game draws: its file, frame size, frame count, speed and
// the size it's drawn at (scale). sketch.js builds its sprites from these.
// Fish, sharks and the squid also have a hit radius (px, around the sprite's centre):
// a shark eats a fish when their circles overlap, and the squid touches a shark the same way.
//
// Sizes can differ per screen (DEVICES, DEVICE_SIZES below). The sprite viewer
// (npm run dev, then http://localhost:14000/tools/sprite-viewer/) shows every sprite and
// hit area on the game background, with a slider for each, for every device in DEVICES.
// On localhost the game uses the viewer's settings straight away; its "Copy values"
// button gives the DEVICE_SIZES to paste below to keep them.

export const SPRITE_SHEETS = {
    fish: {
        label: 'Fish',
        path: '/images/spritesheets/gamefish_sprite_sheet2.png',
        spriteWidth: 55,
        spriteHeight: 100,
        totalFrames: 7,
        animSpeed: 100, // ms per frame (the game speeds it up and down with the fish's speed)
        scale: 1,
        hitRadius: 25, // + the shark's 25 = the 50 px eating distance the game always had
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
        hitRadius: 25,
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
        scale: 1.56,
        hitRadius: 35, // + the shark's 25 = the 60 px touch distance it had at 0.8x
        swims: true,
    },
    bloodCloud: {
        label: 'Blood cloud',
        path: '/images/spritesheets/blood_cloud_sprite_sheet.png', // made by tools/sprites/make_sprites.py
        spriteWidth: 352,
        spriteHeight: 256,
        totalFrames: 6,
        animSpeed: 150,
        scale: 0.87, // grows by +0.3 over its animation
    },
    inkCloud: {
        label: 'Ink cloud',
        path: '/images/spritesheets/ink_cloud_sprite_sheet.png',
        spriteWidth: 352,
        spriteHeight: 256,
        totalFrames: 6,
        animSpeed: 160,
        scale: 1.52,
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
        // the sheet has 8 frames; the 9th is empty on purpose: the shark vanishes for one frame's
        // time before the "thanks for playing" text (Sprite.draw skips frames past the sheet's edge)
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

// Screens with their own sizes. width × height in CSS px, portrait. On a touch screen the
// game uses the closest one (pickDevice); everywhere else, desktop.
export const DEVICES = {
    desktop: { label: 'Desktop (any window)' },
    iphoneSE: { label: 'iPhone SE', width: 375, height: 667 },
    iphone: { label: 'iPhone 15 / 16', width: 393, height: 852 },
    iphoneProMax: { label: 'iPhone 15 / 16 Pro Max', width: 430, height: 932 },
    android: { label: 'Android phone (Pixel 8)', width: 412, height: 915 },
    ipadMini: { label: 'iPad mini', width: 744, height: 1133 },
    ipadAir: { label: 'iPad Air 11"', width: 820, height: 1180 },
    ipadPro: { label: 'iPad Pro 13"', width: 1032, height: 1376 },
};

// Sizes per device, pasted from the sprite viewer's "Copy values". Anything a device leaves
// out comes from desktop, and anything desktop leaves out from SPRITE_SHEETS above.
//   { iphone: { squid: { scale: 0.9, hitRadius: 30 }, ... }, ... }
export const DEVICE_SIZES = {};

// SPRITE_SHEETS' own values, kept before any device's sizes are put into it
const DEFAULTS = Object.fromEntries(
    Object.entries(SPRITE_SHEETS).map(([key, sheet]) => [key, { scale: sheet.scale, hitRadius: sheet.hitRadius }]),
);

// The settings each device starts from in the viewer and the game: SPRITE_SHEETS, then desktop's
// DEVICE_SIZES, then the device's own.
export function defaultSizesFor(device) {
    const sizes = {};
    Object.entries(DEFAULTS).forEach(([key, { scale, hitRadius }]) => {
        sizes[key] = { scale };
        if (hitRadius !== undefined) sizes[key].hitRadius = hitRadius;
        Object.assign(sizes[key], DEVICE_SIZES.desktop?.[key], DEVICE_SIZES[device]?.[key]);
    });
    return sizes;
}

// Put one device's sizes into SPRITE_SHEETS (scale and hitRadius), which the game reads.
export function applySizes(sizes) {
    Object.entries(sizes).forEach(([key, { scale, hitRadius }]) => {
        const sheet = SPRITE_SHEETS[key];
        if (!sheet) return;
        if (Number.isFinite(scale) && scale > 0) sheet.scale = scale;
        if (DEFAULTS[key].hitRadius !== undefined && Number.isFinite(hitRadius) && hitRadius >= 0)
            sheet.hitRadius = hitRadius;
    });
}

// The device this screen is: desktop unless the main pointer is a finger; then the DEVICES
// entry whose screen size is closest (either way round).
export function pickDevice() {
    const isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (!isTouch) return 'desktop';
    const short = Math.min(window.screen.width, window.screen.height);
    const long = Math.max(window.screen.width, window.screen.height);
    let best = 'desktop',
        bestDiff = Infinity;
    Object.entries(DEVICES).forEach(([key, { width, height }]) => {
        if (!width) return;
        const diff = Math.abs(short - width) / width + Math.abs(long - height) / height;
        if (diff < bestDiff) {
            best = key;
            bestDiff = diff;
        }
    });
    return best;
}

// Dev only: the viewer's saved settings, { device: { key: { scale, hitRadius } } }.
export const DEVICE_SIZES_STORAGE_KEY = 'sharkAquarium.dev.deviceSizes';
const OLD_SCALES_STORAGE_KEY = 'sharkAquarium.dev.spriteScales'; // before devices: desktop scales only

export function loadSavedSizes() {
    let saved = {};
    try {
        saved = JSON.parse(localStorage.getItem(DEVICE_SIZES_STORAGE_KEY) || '{}') || {};
        const old = JSON.parse(localStorage.getItem(OLD_SCALES_STORAGE_KEY) || 'null');
        if (old) {
            saved.desktop = saved.desktop || {};
            Object.entries(old).forEach(([key, scale]) => {
                saved.desktop[key] = { ...saved.desktop[key], scale };
            });
            localStorage.setItem(DEVICE_SIZES_STORAGE_KEY, JSON.stringify(saved));
            localStorage.removeItem(OLD_SCALES_STORAGE_KEY);
        }
    } catch {
        localStorage.removeItem(DEVICE_SIZES_STORAGE_KEY);
        saved = {};
    }
    return saved;
}

// A device's sizes: its defaults, with the viewer's saved changes on top when useSaved (dev only).
export function sizesFor(device, { useSaved = false } = {}) {
    const sizes = defaultSizesFor(device);
    if (useSaved) {
        const saved = loadSavedSizes()[device] || {};
        Object.entries(saved).forEach(([key, value]) => {
            if (sizes[key]) Object.assign(sizes[key], value);
        });
    }
    return sizes;
}

// The game, at start: pick the device and use its sizes. On localhost, ?device=<key> picks one
// by hand, and the viewer's saved sizes are used.
export function applyDeviceSizes({ isDev = false } = {}) {
    const asked = isDev && new URLSearchParams(window.location.search).get('device');
    const device = asked && DEVICES[asked] ? asked : pickDevice();
    applySizes(sizesFor(device, { useSaved: isDev }));
    return device;
}
