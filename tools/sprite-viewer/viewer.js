// Sprite viewer: every sprite sheet side by side on the game's sea, animated, swimming in place
// facing up, each with its own size slider. Fish, sharks and the squid also show their hit area
// (a highlighted circle under the sprite) with its own slider.
//
// Pick a phone or tablet from the Device list to see the sprites inside that screen's outline,
// at that screen's size. Every device keeps its own sizes, saved as you change them; the game on
// localhost uses them straight away. "Copy values" copies the sizes for every device, to paste
// into DEVICE_SIZES in public/js/SpriteSheets.js.
//
// Dev only: served by tools/dev-server.mjs at /tools/sprite-viewer/ (never deployed).

import {
    SPRITE_SHEETS,
    DEVICES,
    DEVICE_SIZES_STORAGE_KEY,
    applySizes,
    defaultSizesFor,
    loadSavedSizes,
    sizesFor,
} from '/js/SpriteSheets.js';
import { TOTAL_NUM_FISH, backgroundStops, rgbaString } from '/js/GameConfig.js';
import { getTinted } from '/js/TintCache.js';

const GAP = 48; // px between sprites (screen px)
const DEVICE_GAP = 22; // px between sprites inside a device outline
const LABEL_HEIGHT = 48; // px under each sprite for its name, size and hit area
const MIN_COLUMN_WIDTH = 150; // px: a column is at least as wide as its label
const DEVICE_MIN_COLUMN_WIDTH = 104; // the same, inside a device outline (smaller labels)
const CONTROLS_WIDTH = 390; // px kept clear on the right for the controls
const FRAME_MARGIN = 40; // px around a device outline
const MAX_DPR = 2;
const MAX_HIT_RADIUS = 150; // px: top of the hit-area sliders
const VIEWER_STORAGE_KEY = 'sharkAquarium.dev.viewer'; // the viewer's own settings (device, landscape...)

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const ui = {
    device: document.getElementById('device'),
    landscape: document.getElementById('landscape'),
    progress: document.getElementById('progress'),
    progressOut: document.getElementById('progress-out'),
    zoom: document.getElementById('zoom'),
    zoomOut: document.getElementById('zoom-out'),
    tint: document.getElementById('tint'),
    inactive: document.getElementById('inactive'),
    hits: document.getElementById('hits'),
    sizes: document.getElementById('sizes'),
    copy: document.getElementById('copy'),
    reset: document.getElementById('reset'),
    copyBox: document.getElementById('copy-box'),
};
let isZoomSetByHand = false;
const hidden = new Set(); // sprites switched off with their checkbox

const images = {};
await Promise.all(
    Object.entries(SPRITE_SHEETS).flatMap(([key, sheet]) => {
        const loads = [loadImage(sheet.path).then((img) => (images[key] = img))];
        if (sheet.inactivePath)
            loads.push(loadImage(sheet.inactivePath).then((img) => (images[`${key}Inactive`] = img)));
        return loads;
    }),
);

// ---- controls ----

Object.entries(DEVICES).forEach(([key, { label, width, height }]) => {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = width ? `${label} · ${width}×${height}` : label;
    ui.device.appendChild(option);
});
const viewerSettings = loadViewerSettings();
ui.device.value = DEVICES[viewerSettings.device] ? viewerSettings.device : 'desktop';
ui.landscape.checked = !!viewerSettings.landscape;
ui.hits.checked = viewerSettings.showHits !== false;

ui.progress.max = TOTAL_NUM_FISH;
const sizeRows = Object.entries(SPRITE_SHEETS).flatMap(([key, sheet]) => {
    const rows = [sizeRow(key, sheet)];
    if (sheet.hitRadius !== undefined) rows.push(hitRow(key));
    return rows;
});

ui.device.addEventListener('change', () => {
    useDevice();
    saveViewerSettings();
});
ui.landscape.addEventListener('change', () => {
    refit();
    saveViewerSettings();
});
ui.hits.addEventListener('change', saveViewerSettings);
ui.progress.addEventListener('input', updateLabels);
ui.zoom.addEventListener('input', () => {
    isZoomSetByHand = true;
    updateLabels();
});
ui.copy.addEventListener('click', copyValues);
ui.reset.addEventListener('click', resetDevice);
window.addEventListener('resize', resize);

useDevice();
resize();
requestAnimationFrame(frame);

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () =>
            img.decode().then(
                () => resolve(img),
                () => resolve(img),
            );
        img.onerror = () => reject(new Error(`could not load ${src}`));
        img.src = src;
    });
}

function device() {
    return ui.device.value;
}

// the outline's size in game px, or null for desktop (the whole window)
function deviceScreen() {
    const { width, height } = DEVICES[device()];
    if (!width) return null;
    return ui.landscape.checked ? { width: height, height: width } : { width, height };
}

// put the chosen device's sizes into SPRITE_SHEETS and the sliders
function useDevice() {
    applySizes(sizesFor(device(), { useSaved: true }));
    sizeRows.forEach(({ refresh }) => refresh());
    isZoomSetByHand = false;
    refit();
}

function sliderRow({ label, min, max, step, get, set, isChanged, showBox }) {
    const row = document.createElement('label');
    row.className = 'row';
    const name = document.createElement('span');
    if (showBox) name.append(showBox, ` ${label}`);
    else {
        name.className = 'sub';
        name.textContent = label;
    }
    const range = document.createElement('input');
    range.type = 'range';
    range.min = min;
    range.max = max;
    range.step = step;
    const number = document.createElement('input');
    number.type = 'number';
    number.step = step;
    number.min = min;
    const refresh = () => {
        range.value = get();
        number.value = get();
        row.classList.toggle('changed', isChanged());
    };
    const onInput = (value) => {
        if (!Number.isFinite(value) || value < min) return;
        set(value);
        refresh();
        saveSizes();
        if (!isZoomSetByHand) refit();
    };
    range.addEventListener('input', () => onInput(parseFloat(range.value)));
    number.addEventListener('change', () => onInput(parseFloat(number.value)));
    row.append(name, range, number);
    ui.sizes.appendChild(row);
    refresh();
    return { refresh };
}

function sizeRow(key, sheet) {
    const show = document.createElement('input');
    show.type = 'checkbox';
    show.checked = true;
    show.title = 'Show';
    show.addEventListener('change', () => {
        if (show.checked) hidden.delete(key);
        else hidden.add(key);
        if (!isZoomSetByHand) refit();
    });
    return sliderRow({
        label: sheet.label,
        showBox: show,
        min: 0.05,
        max: Math.max(2, sheet.scale * 3),
        step: 0.01,
        get: () => SPRITE_SHEETS[key].scale,
        set: (value) => (SPRITE_SHEETS[key].scale = value),
        isChanged: () => SPRITE_SHEETS[key].scale !== defaultSizesFor(device())[key].scale,
    });
}

function hitRow(key) {
    return sliderRow({
        label: 'hit radius (px)',
        min: 0,
        max: MAX_HIT_RADIUS,
        step: 1,
        get: () => SPRITE_SHEETS[key].hitRadius,
        set: (value) => (SPRITE_SHEETS[key].hitRadius = value),
        isChanged: () => SPRITE_SHEETS[key].hitRadius !== defaultSizesFor(device())[key].hitRadius,
    });
}

// ---- saving and copying ----

function currentSizes() {
    return Object.fromEntries(
        Object.entries(SPRITE_SHEETS).map(([key, { scale, hitRadius }]) => [
            key,
            hitRadius === undefined ? { scale } : { scale, hitRadius },
        ]),
    );
}

// this device's sizes, saved on every change (the game on localhost reads them)
function saveSizes() {
    const saved = loadSavedSizes();
    saved[device()] = currentSizes();
    localStorage.setItem(DEVICE_SIZES_STORAGE_KEY, JSON.stringify(saved));
}

function resetDevice() {
    const saved = loadSavedSizes();
    delete saved[device()];
    localStorage.setItem(DEVICE_SIZES_STORAGE_KEY, JSON.stringify(saved));
    useDevice();
}

// every device's sizes (saved or default), ready to paste as DEVICE_SIZES
function copyValues() {
    const all = Object.fromEntries(Object.keys(DEVICES).map((key) => [key, sizesFor(key, { useSaved: true })]));
    const text = JSON.stringify(all, null, 4);
    ui.copyBox.hidden = false;
    ui.copyBox.value = text;
    ui.copyBox.select();
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(
            () => {
                ui.copy.textContent = 'Copied';
                setTimeout(() => (ui.copy.textContent = 'Copy values'), 1200);
            },
            () => {}, // no clipboard (window not focused): the text is in the box below to copy by hand
        );
    }
}

function loadViewerSettings() {
    try {
        return JSON.parse(localStorage.getItem(VIEWER_STORAGE_KEY) || '{}') || {};
    } catch {
        return {};
    }
}

function saveViewerSettings() {
    localStorage.setItem(
        VIEWER_STORAGE_KEY,
        JSON.stringify({ device: device(), landscape: ui.landscape.checked, showHits: ui.hits.checked }),
    );
}

// ---- layout ----

function updateLabels() {
    const eaten = Number(ui.progress.value);
    ui.progressOut.textContent = `${eaten}/${TOTAL_NUM_FISH} (${Math.round((eaten / TOTAL_NUM_FISH) * 100)}%)`;
    ui.zoomOut.textContent = `${Number(ui.zoom.value).toFixed(2)}x`;
}

function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    if (!isZoomSetByHand) refit();
}

// the free space left of the controls
function freeArea() {
    return { width: window.innerWidth - CONTROLS_WIDTH, height: window.innerHeight };
}

// where the sprites go, in screen px: the whole free area, or the device outline in its middle
function stageRect(zoom) {
    const free = freeArea();
    const screen = deviceScreen();
    if (!screen) return { x: 0, y: 0, width: free.width, height: free.height, isDevice: false };
    const width = screen.width * zoom;
    const height = screen.height * zoom;
    return { x: (free.width - width) / 2, y: (free.height - height) / 2, width, height, isDevice: true };
}

// in-game size of each sprite, before the view zoom
function items() {
    return Object.entries(SPRITE_SHEETS)
        .filter(([key]) => !hidden.has(key))
        .map(([key, sheet]) => ({
            key,
            sheet,
            width: sheet.spriteWidth * sheet.scale,
            height: sheet.spriteHeight * sheet.scale,
        }));
}

// lay the sprites out in centred rows that fit the width
function layout(zoom, areaWidth, isDevice) {
    const gap = isDevice ? DEVICE_GAP : GAP;
    const minColumn = isDevice ? DEVICE_MIN_COLUMN_WIDTH : MIN_COLUMN_WIDTH;
    const rows = [];
    let row = { items: [], width: 0, height: 0 };
    items().forEach((item) => {
        const hitDiameter = (item.sheet.hitRadius ?? 0) * 2 * zoom;
        const w = Math.max(item.width * zoom, hitDiameter, minColumn);
        const h = Math.max(item.height * zoom, hitDiameter) + LABEL_HEIGHT;
        if (row.items.length && row.width + gap + w > areaWidth) {
            rows.push(row);
            row = { items: [], width: 0, height: 0 };
        }
        row.width += (row.items.length ? gap : 0) + w;
        row.height = Math.max(row.height, h);
        row.items.push({ ...item, column: w, w: item.width * zoom, h: item.height * zoom });
    });
    rows.push(row);
    const height = rows.reduce((sum, r) => sum + r.height, 0) + gap * (rows.length - 1);
    return { rows, height, gap };
}

// desktop: the largest zoom (up to 1 = game size) at which every sprite fits.
// A device: the zoom at which its outline fits (the sprites may not: that's worth seeing).
function refit() {
    if (isZoomSetByHand) return updateLabels();
    const free = freeArea();
    const screen = deviceScreen();
    let zoom;
    if (screen) {
        zoom = Math.min(
            1,
            (free.width - FRAME_MARGIN * 2) / screen.width,
            (free.height - FRAME_MARGIN * 2) / screen.height,
        );
    } else {
        const areaWidth = free.width - GAP * 2;
        const areaHeight = free.height - GAP * 2;
        zoom = 1;
        while (zoom > 0.1) {
            const { rows, height } = layout(zoom, areaWidth, false);
            if (height <= areaHeight && rows.every((r) => r.width <= areaWidth)) break;
            zoom -= 0.05;
        }
    }
    ui.zoom.value = Math.max(0.1, zoom).toFixed(2);
    updateLabels();
}

// ---- drawing ----

function frame(now) {
    const dpr = canvas.width / window.innerWidth;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const zoom = Number(ui.zoom.value);
    const stage = stageRect(zoom);

    // the sea, exactly as the game draws it for this many fish eaten (inside the outline for a device)
    const { top, bottom } = backgroundStops(Number(ui.progress.value) / TOTAL_NUM_FISH);
    if (stage.isDevice) {
        ctx.fillStyle = '#0a0d14';
        ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    }
    const gradient = ctx.createLinearGradient(0, stage.y, 0, stage.y + stage.height);
    gradient.addColorStop(0, rgbaString(top));
    gradient.addColorStop(1, rgbaString(bottom));
    ctx.fillStyle = gradient;
    if (stage.isDevice) {
        roundRect(stage, outlineRadius(stage));
        ctx.fill();
    } else ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

    const pad = stage.isDevice ? DEVICE_GAP : GAP;
    const areaWidth = stage.width - pad * 2;
    const { rows, height, gap } = layout(zoom, areaWidth, stage.isDevice);
    let y = stage.y + Math.max(pad, (stage.height - height) / 2);
    let cutOff = 0; // sprites that don't fit on the device's screen
    if (stage.isDevice) {
        ctx.save();
        roundRect(stage, outlineRadius(stage));
        ctx.clip(); // like the real screen: what doesn't fit is cut off
    }
    rows.forEach((row) => {
        let x = stage.x + pad + (areaWidth - row.width) / 2;
        row.items.forEach((item, i) => {
            // every sprite in a row shares one centre line; its label sits just under it
            const cx = x + item.column / 2;
            const cy = y + (row.height - LABEL_HEIGHT) / 2;
            const hitR = ui.hits.checked && item.sheet.hitRadius !== undefined ? item.sheet.hitRadius * zoom : 0;
            if (hitR) drawHitArea(cx, cy, hitR, 'fill'); // under the sprite
            drawSprite(item, cx, cy, now, i);
            if (hitR) drawHitArea(cx, cy, hitR, 'edge'); // its edge on top, so a big sprite can't hide it
            const labelY = cy + Math.max(item.h / 2, hitR) + 14;
            drawLabel(item, cx, labelY, stage.isDevice);
            if (stage.isDevice && (labelY + 26 > stage.y + stage.height || x + item.column > stage.x + stage.width))
                cutOff++;
            x += item.column + gap;
        });
        y += row.height + gap;
    });

    if (stage.isDevice) {
        ctx.restore();
        drawOutline(stage, cutOff);
    }
    requestAnimationFrame(frame);
}

function outlineRadius(stage) {
    return Math.min(stage.width, stage.height) * 0.07;
}

function roundRect({ x, y, width, height }, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, r);
}

// the device's screen edge, and its name and size above it
function drawOutline(stage, cutOff) {
    ctx.save();
    roundRect(stage, outlineRadius(stage));
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#cfe3ff';
    ctx.stroke();
    const screen = deviceScreen();
    ctx.fillStyle = '#cfe3ff';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
        `${DEVICES[device()].label} · ${screen.width}×${screen.height}${ui.landscape.checked ? ' (landscape)' : ''}`,
        stage.x + stage.width / 2,
        stage.y - 12,
    );
    if (cutOff) {
        ctx.fillStyle = '#ffd700';
        ctx.fillText(
            `${cutOff} sprite${cutOff > 1 ? 's' : ''} cut off by the screen edge: untick some to see the rest`,
            stage.x + stage.width / 2,
            stage.y + stage.height + 22,
        );
    }
    ctx.restore();
}

// the hit area: a shark eats a fish (and the squid touches a shark) when two of these overlap
// part: 'fill' (drawn under the sprite) or 'edge' (a dashed ring, drawn over it)
function drawHitArea(cx, cy, r, part) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    if (part === 'fill') {
        ctx.fillStyle = 'rgba(255, 215, 0, 0.22)';
        ctx.fill();
    } else {
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.9)';
        ctx.stroke();
    }
    ctx.restore();
}

function drawSprite({ key, sheet, w, h }, cx, cy, now, index) {
    const frameIndex = Math.floor(now / sheet.animSpeed + index * 1.7) % sheet.totalFrames;
    let source = key === 'squid' && ui.inactive.checked ? images.squidInactive : images[key];
    let alpha = 1;
    if (ui.tint.checked && sheet.tint) {
        source = getTinted(source, sheet.tint);
        alpha = (sheet.alpha ?? 255) / 255;
    }
    // frames past the sheet's edge are intentionally empty (the game-over shark's last one)
    if ((frameIndex + 1) * sheet.spriteWidth > source.width) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(
        source,
        frameIndex * sheet.spriteWidth,
        0,
        sheet.spriteWidth,
        Math.min(sheet.spriteHeight, source.height),
        cx - w / 2,
        cy - h / 2,
        w,
        (h * Math.min(sheet.spriteHeight, source.height)) / sheet.spriteHeight,
    );
    ctx.restore();
}

function drawLabel({ sheet, width, height }, cx, y, isSmall) {
    ctx.textAlign = 'center';
    ctx.font = isSmall ? '11px monospace' : '12px monospace';
    ctx.fillStyle = '#cfe3ff';
    ctx.fillText(sheet.label, cx, y);
    ctx.fillStyle = '#9fb6d6';
    ctx.fillText(`${sheet.scale}x · ${Math.round(width)}×${Math.round(height)}`, cx, y + 13);
    if (sheet.hitRadius !== undefined) {
        ctx.fillStyle = '#ffd700';
        ctx.fillText(`hit radius ${sheet.hitRadius} px`, cx, y + 26);
    }
}
