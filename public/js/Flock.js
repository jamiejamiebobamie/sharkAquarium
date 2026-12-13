export class Flock {
    constructor(p) {
        this.p = p;
        this.boids = [];
    }

    // every boid moves one fixed step (see FixedStepClock)
    step() {
        this.boids.forEach((boid) => {
            if (boid.isDead) return;
            boid.prevPosition = boid.position.copy();
            boid.step();
        });
    }

    // alpha: how far between the last two steps to draw each boid
    render(alpha = 1) {
        this.boids.forEach((boid) => {
            if (!boid.isDead) boid.renderAt(alpha);
        });
    }

    addBoid(boid) {
        this.boids.push(boid);
    }
}

export class SharkFlock extends Flock {
    // timers (optional): the game's Timers, so a reset also clears the circling interval
    constructor(p, timers) {
        super(p);
        this.timers = timers;
        this.lastCirclePosUpdate = 0;
        this.intervalTimeout = undefined;
        this.circlePosUpdateInterval = 100;
        this.lastMilli = 0;
    }

    getLastCirclePosUpdate() {
        return this.lastCirclePosUpdate;
    }

    startSharkCirclePositionsInterval() {
        // a second press before a release used to stack a second interval (sharks circled faster and faster)
        this.clearUpdateSharkCirclePositionsInterval();
        const tick = () => {
            this.lastCirclePosUpdate += 45;
        };
        this.intervalTimeout = this.timers
            ? this.timers.setInterval(tick, this.circlePosUpdateInterval)
            : setInterval(tick, this.circlePosUpdateInterval); // 30
    }

    clearUpdateSharkCirclePositionsInterval() {
        if (this.timers) this.timers.clear(this.intervalTimeout);
        else clearInterval(this.intervalTimeout);
        this.intervalTimeout = undefined;
    }
}

export class FishFlock extends Flock {
    constructor(p, index) {
        super(p);
        this.sharks = null;
        this.index = index; // for fish group color
    }

    // spawnAt (optional): { x, y } to respawn at, e.g. fish escaping a shark hit by a squid
    respawn(doRespawnFishLogic, amtToRespawn = this.boids.length, spawnAt) {
        let count = 0;
        let isGameOver = false;
        this.boids.forEach((boid) => {
            if (!isGameOver && count < amtToRespawn) {
                if (boid.isDead) {
                    isGameOver = !boid.respawn(doRespawnFishLogic, spawnAt);
                    if (!isGameOver) count++;
                }
            }
        });
        return count;
    }
}

export class SquidFlock extends Flock {
    constructor(p) {
        super(p);
    }
}
