// Dev-only tuner. sketch.js loads this only on localhost / LAN addresses, so the
// live site never downloads it. It also exposes window.__sharkGame for scripts.
//
//   U                 open / close the tuner
//   ?eat=<n>          start with n fish already eaten (to test the squid)
//
// Every number in Tuning.js gets a slider; changes apply live and are kept in
// localStorage between reloads. "Copy values" copies the whole set as JSON to
// paste into Tuning.js; "Reset" goes back to the values in Tuning.js.

import { TUNING, TUNING_DEFAULTS } from './Tuning.js';

const STORAGE_KEY = 'sharkAquarium.dev.tuning';

export function mountDevPanel(game) {
    window.__sharkGame = game;
    loadSaved();

    const panel = document.createElement('div');
    panel.id = 'dev-panel';
    const toggle = button('Tuner (U)', () => setOpen(!body.isConnected));
    panel.appendChild(toggle);
    const body = document.createElement('div');
    body.className = 'dev-panel-body';
    buildSliders(body);
    const actions = document.createElement('div');
    actions.className = 'dev-panel-actions';
    actions.appendChild(button('Copy values', copyValues));
    actions.appendChild(button('Reset', resetValues));
    body.appendChild(actions);
    document.body.appendChild(panel);

    // p5 listens on window: keep clicks and drags on the panel from feeding the sharks
    ['mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchend', 'touchmove', 'click'].forEach((type) =>
        panel.addEventListener(type, (e) => e.stopPropagation()),
    );
    window.addEventListener('keydown', (e) => {
        if (e.code !== 'KeyU' || e.repeat || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        setOpen(!body.isConnected);
    });

    function setOpen(isOpen) {
        if (isOpen) panel.appendChild(body);
        else body.remove();
    }

    function buildSliders(container) {
        Object.entries(TUNING).forEach(([group, values]) => {
            const heading = document.createElement('div');
            heading.className = 'dev-panel-group';
            heading.textContent = group;
            container.appendChild(heading);
            Object.keys(values).forEach((key) => container.appendChild(slider(group, key)));
        });
    }

    function slider(group, key) {
        const start = TUNING_DEFAULTS[group][key];
        const { max, step } = rangeFor(start);
        const row = document.createElement('label');
        row.className = 'dev-panel-row';
        row.dataset.key = `${group}.${key}`;
        const name = document.createElement('span');
        name.textContent = key;
        const range = document.createElement('input');
        range.type = 'range';
        range.min = 0;
        range.max = max;
        range.step = step;
        const number = document.createElement('input');
        number.type = 'number';
        number.step = step;
        const set = (value) => {
            if (!Number.isFinite(value)) return;
            TUNING[group][key] = value;
            range.value = value;
            number.value = value;
            row.classList.toggle('changed', value !== start);
            save();
        };
        range.addEventListener('input', () => set(parseFloat(range.value)));
        number.addEventListener('change', () => set(parseFloat(number.value)));
        row.refresh = () => {
            range.value = TUNING[group][key];
            number.value = TUNING[group][key];
            row.classList.toggle('changed', TUNING[group][key] !== start);
        };
        row.refresh();
        row.append(name, range, number);
        return row;
    }

    // slider range: 0 to 3x the starting value, in about 100 steps (rounded to a tidy step)
    function rangeFor(value) {
        const max = value > 0 ? value * 3 : 1;
        const rough = max / 100;
        const step = Math.pow(10, Math.floor(Math.log10(rough)));
        return { max: +(Math.ceil(max / step) * step).toFixed(6), step: +step.toFixed(6) };
    }

    function save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(TUNING));
    }

    function loadSaved() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
            if (!saved) return;
            Object.entries(saved).forEach(([group, values]) => {
                if (!TUNING[group]) return;
                Object.entries(values).forEach(([key, value]) => {
                    if (key in TUNING[group] && Number.isFinite(value)) TUNING[group][key] = value;
                });
            });
        } catch {
            localStorage.removeItem(STORAGE_KEY);
        }
    }

    function resetValues() {
        Object.entries(TUNING_DEFAULTS).forEach(([group, values]) => Object.assign(TUNING[group], values));
        localStorage.removeItem(STORAGE_KEY);
        body.querySelectorAll('.dev-panel-row').forEach((row) => row.refresh());
    }

    function copyValues() {
        const text = JSON.stringify(TUNING, null, 4);
        // the clipboard API needs a secure page (localhost is; a LAN address isn't): fall back to a box to copy from
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(
                () => flash('Copied'),
                () => showText(text),
            );
        } else {
            showText(text);
        }
    }

    function showText(text) {
        let box = body.querySelector('textarea');
        if (!box) {
            box = document.createElement('textarea');
            box.rows = 8;
            body.appendChild(box);
        }
        box.value = text;
        box.select();
    }

    function flash(message) {
        toggle.textContent = message;
        setTimeout(() => {
            toggle.textContent = 'Tuner (U)';
        }, 1200);
    }

    const eat = parseInt(new URLSearchParams(window.location.search).get('eat'), 10);
    if (eat > 0) game.eatFish(eat);
}

function button(label, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
}
