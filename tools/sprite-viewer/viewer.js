// Sprite viewer: every sprite sheet side by side on the game's sea, animated,
// swimming in place facing up, each with its own size slider.
// Dev only: served by tools/dev-server.mjs at /tools/sprite-viewer/ (never deployed).

import {
    SPRITE_SHEETS,
    DEFAULT_SPRITE_SCALES,
    SPRITE_SCALES_STORAGE_KEY,
    applySavedSpriteScales,
} from '/js/SpriteSheets.js';
import { TOTAL_NUM_FISH, backgroundStops, rgbaString } from '/js/GameConfig.js';
import { getTinted } from '/js/TintCache.js';

const GAP = 48; // px between sprites (screen px)
const LABEL_HEIGHT = 34; // px under each sprite for its name and size
const MIN_COLUMN_WIDTH = 150; // px: a column is at least as wide as its label
const CONTROLS_WIDTH = 390; // px kept clear on the right for the controls
const MAX_DPR = 2;

applySavedSpriteScales();

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const ui = {
    progress: document.getElementById('progress'),
    progressOut: document.getElementById('progress-out'),
    zoom: document.getElementById('zoom'),
    zoomOut: document.getElementById('zoom-out'),
    tint: document.getElementById('tint'),
    inactive: document.getElementById('inactive'),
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

ui.progress.max = TOTAL_NUM_FISH;
const sizeRows = Object.entries(SPRITE_SHEETS).map(([key, sheet]) => sizeRow(key, sheet));
ui.progress.addEventListener('input', updateLabels);
ui.zoom.addEventListener('input', () => {
    isZoomSetByHand = true;
    updateLabels();
});
ui.copy.addEventListener('click', copyValues);
ui.reset.addEventListener('click', resetValues);
window.addEventListener('resize', resize);
resize();
updateLabels();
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

function sizeRow(key, sheet) {
    const row = document.createElement('label');
    row.className = 'row';
    const name = document.createElement('span');
    const show = document.createElement('input');
    show.type = 'checkbox';
    show.checked = true;
    show.title = 'Show';
    show.addEventListener('change', () => {
        if (show.checked) hidden.delete(key);
        else hidden.add(key);
        if (!isZoomSetByHand) fitZoom();
    });
    name.append(show, ` ${sheet.label}`);
    const range = document.createElement('input');
    range.type = 'range';
    range.min = 0.05;
    range.max = Math.max(2, DEFAULT_SPRITE_SCALES[key] * 3);
    range.step = 0.01;
    const number = document.createElement('input');
    number.type = 'number';
    number.step = 0.01;
    number.min = 0.01;
    const set = (value) => {
        if (!Number.isFinite(value) || value <= 0) return;
        SPRITE_SHEETS[key].scale = value;
        refresh();
        save();
        if (!isZoomSetByHand) fitZoom();
    };
    const refresh = () => {
        range.value = SPRITE_SHEETS[key].scale;
        number.value = SPRITE_SHEETS[key].scale;
        row.classList.toggle('changed', SPRITE_SHEETS[key].scale !== DEFAULT_SPRITE_SCALES[key]);
    };
    range.addEventListener('input', () => set(parseFloat(range.value)));
    number.addEventListener('change', () => set(parseFloat(number.value)));
    refresh();
    row.append(name, range, number);
    ui.sizes.appendChild(row);
    return { refresh };
}

function save() {
    const scales = Object.fromEntries(Object.entries(SPRITE_SHEETS).map(([key, { scale }]) => [key, scale]));
    localStorage.setItem(SPRITE_SCALES_STORAGE_KEY, JSON.stringify(scales));
}

function resetValues() {
    Object.entries(DEFAULT_SPRITE_SCALES).forEach(([key, scale]) => (SPRITE_SHEETS[key].scale = scale));
    localStorage.removeItem(SPRITE_SCALES_STORAGE_KEY);
    sizeRows.forEach(({ refresh }) => refresh());
    isZoomSetByHand = false;
    fitZoom();
}

function copyValues() {
    const scales = Object.fromEntries(Object.entries(SPRITE_SHEETS).map(([key, { scale }]) => [key, scale]));
    const text = JSON.stringify(scales, null, 4);
    ui.copyBox.hidden = false;
    ui.copyBox.value = text;
    ui.copyBox.select();
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => (ui.copy.textContent = 'Copied'));
        setTimeout(() => (ui.copy.textContent = 'Copy values'), 1200);
    }
}

function updateLabels() {
    const eaten = Number(ui.progress.value);
    ui.progressOut.textContent = `${eaten}/${TOTAL_NUM_FISH} (${Math.round((eaten / TOTAL_NUM_FISH) * 100)}%)`;
    ui.zoomOut.textContent = `${Number(ui.zoom.value).toFixed(2)}x`;
}

function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    if (!isZoomSetByHand) fitZoom();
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

// lay the sprites out in centred rows that fit the free width
function layout(zoom, areaWidth) {
    const rows = [];
    let row = { items: [], width: 0, height: 0 };
    items().forEach((item) => {
        const w = Math.max(item.width * zoom, MIN_COLUMN_WIDTH);
        const h = item.height * zoom + LABEL_HEIGHT;
        if (row.items.length && row.width + GAP + w > areaWidth) {
            rows.push(row);
            row = { items: [], width: 0, height: 0 };
        }
        row.width += (row.items.length ? GAP : 0) + w;
        row.height = Math.max(row.height, h);
        row.items.push({ ...item, column: w, w: item.width * zoom, h: item.height * zoom });
    });
    rows.push(row);
    const height = rows.reduce((sum, r) => sum + r.height, 0) + GAP * (rows.length - 1);
    return { rows, height };
}

// largest zoom (up to 1 = game size) at which everything fits on screen
function fitZoom() {
    const areaWidth = window.innerWidth - CONTROLS_WIDTH - GAP * 2;
    const areaHeight = window.innerHeight - GAP * 2;
    let zoom = 1;
    while (zoom > 0.1) {
        const { rows, height } = layout(zoom, areaWidth);
        if (height <= areaHeight && rows.every((r) => r.width <= areaWidth)) break;
        zoom -= 0.05;
    }
    ui.zoom.value = Math.max(0.1, zoom).toFixed(2);
    updateLabels();
}

function frame(now) {
    const dpr = canvas.width / window.innerWidth;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // the sea, exactly as the game draws it for this many fish eaten
    const { top, bottom } = backgroundStops(Number(ui.progress.value) / TOTAL_NUM_FISH);
    const gradient = ctx.createLinearGradient(0, 0, 0, window.innerHeight);
    gradient.addColorStop(0, rgbaString(top));
    gradient.addColorStop(1, rgbaString(bottom));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

    const zoom = Number(ui.zoom.value);
    const areaWidth = window.innerWidth - CONTROLS_WIDTH - GAP * 2;
    const { rows, height } = layout(zoom, areaWidth);
    let y = Math.max(GAP, (window.innerHeight - height) / 2);
    rows.forEach((row) => {
        let x = GAP + (areaWidth - row.width) / 2;
        row.items.forEach((item, i) => {
            // every sprite in a row shares one centre line; its label sits just under it
            const cx = x + item.column / 2;
            const cy = y + (row.height - LABEL_HEIGHT) / 2;
            drawSprite(item, cx, cy, now, i);
            drawLabel(item, cx, cy + item.h / 2 + 16);
            x += item.column + GAP;
        });
        y += row.height + GAP;
    });
    requestAnimationFrame(frame);
}

function drawSprite({ key, sheet, w, h }, cx, cy, now, index) {
    const frameIndex = Math.floor(now / sheet.animSpeed + index * 1.7) % sheet.totalFrames;
    let source = key === 'squid' && ui.inactive.checked ? images.squidInactive : images[key];
    let alpha = 1;
    if (ui.tint.checked && sheet.tint) {
        source = getTinted(source, sheet.tint);
        alpha = (sheet.alpha ?? 255) / 255;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(
        source,
        frameIndex * sheet.spriteWidth,
        0,
        sheet.spriteWidth,
        sheet.spriteHeight,
        cx - w / 2,
        cy - h / 2,
        w,
        h,
    );
    ctx.restore();
}

function drawLabel({ sheet, width, height }, cx, y) {
    ctx.fillStyle = '#cfe3ff';
    ctx.textAlign = 'center';
    ctx.font = '12px monospace';
    ctx.fillText(sheet.label, cx, y);
    ctx.fillStyle = '#9fb6d6';
    ctx.fillText(`${sheet.scale}x · ${Math.round(width)}×${Math.round(height)} px`, cx, y + 14);
}
