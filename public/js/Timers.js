// One place for the game's timers, so a reset clears every one of them.
// (Timers that outlive what started them were the source of several leaks:
// see docs/DONE.md, 2026-12-13.)

export class Timers {
    constructor() {
        this.ids = new Set();
    }

    setTimeout(fn, ms) {
        const id = setTimeout(() => {
            this.ids.delete(id);
            fn();
        }, ms);
        this.ids.add(id);
        return id;
    }

    setInterval(fn, ms) {
        const id = setInterval(fn, ms);
        this.ids.add(id);
        return id;
    }

    clear(id) {
        if (id === undefined) return;
        clearTimeout(id);
        clearInterval(id);
        this.ids.delete(id);
    }

    clearAll() {
        this.ids.forEach((id) => {
            clearTimeout(id);
            clearInterval(id);
        });
        this.ids.clear();
    }
}
