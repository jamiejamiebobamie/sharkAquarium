import { BaseBoid } from './Boid.js';
import { TUNING } from '../Tuning.js';

// The squid is "active" only while the player is feeding (mouse held) and the
// sharks have eaten fish. Active: full colour, chases the nearest shark, and a
// touch knocks fish loose. Inactive (including the cooldown after a touch):
// desaturated, keeps away from the sharks and stays on screen.
// Tuning numbers live in TUNING.squid (Tuning.js).

export class SquidBoid extends BaseBoid {
    constructor({
        p,
        getWidth,
        x,
        y,
        FlockRef = { index: 0 },
        maxSpeed,
        squidSprite,
        squidImgs,
        flockShark,
        getSharksFishCount = () => 0,
        onSharkHit = () => {},
        getAreSharksFeeding,
        getIsGameOver,
    }) {
        super({ p, getWidth, x, y, FlockRef, maxSpeed, getAreSharksFeeding, getIsGameOver });
        this.velocity = p.createVector(p.random(-1, 1), p.random(-1, 1));
        this.squidSprite = squidSprite;
        this.squidImgs = squidImgs; // { active, inactive } sprite sheets
        this.flockShark = flockShark;
        this.getSharksFishCount = getSharksFishCount;
        this.onSharkHit = onSharkHit;

        this.retreatUntil = 0; // millis; while now < this, the squid is retreating
        this.retreatFrom = undefined; // where the touch happened
        this.wanderAngle = p.random(p.TWO_PI);
    }

    getIsRetreating() {
        return this.p.millis() < this.retreatUntil;
    }

    getIsActive() {
        return (
            !this.getIsRetreating() &&
            !this.getIsGameOver() &&
            this.getAreSharksFeeding() &&
            this.getSharksFishCount() > 0
        );
    }

    run() {
        const T = TUNING.squid;
        const isActive = this.getIsActive();
        const isRetreating = this.getIsRetreating();

        this.maxSpeed = this.storedMaxSpeed + (isActive || isRetreating ? T.activeSpeedBonus : 0);
        this.maxForce = isActive || isRetreating ? T.activeForce : T.inactiveForce;

        this.flock(this.FlockRef.boids, { isActive, isRetreating });
        this.update();
        this.keepInside();

        if (isActive) this.checkSharkHit();

        this.squidSprite.spriteSheet = isActive ? this.squidImgs.active : this.squidImgs.inactive;
        this.squidSprite.updateAnimSpeed(isActive || isRetreating ? T.animMsActive : T.animMsInactive);
        this.render();
    }

    flock(boids, { isActive, isRetreating }) {
        const T = TUNING.squid;
        super.flock(boids, { sepMult: 2.0, aliMult: 1.0, cohMult: isActive ? 0.5 : 1.2 }, T.separation);

        if (isRetreating) {
            this.applyForce(this.fleeFrom(this.retreatFrom).mult(T.retreatWeight));
        } else if (isActive) {
            this.applyForce(this.chase().mult(T.chaseWeight));
        } else {
            const shark = this.getNearestShark();
            if (shark && p5.Vector.dist(this.position, shark.position) < T.avoidDistance) {
                this.applyForce(this.fleeFrom(shark.position).mult(T.avoidWeight));
            } else {
                this.applyForce(this.wander().mult(T.wanderWeight));
            }
        }
        this.applyForce(this.stayOnScreen());
    }

    getNearestShark() {
        const sharks = (this.flockShark && this.flockShark.boids) || [];
        let nearest,
            nearestDist = Infinity;
        sharks.forEach((shark) => {
            const d = p5.Vector.dist(this.position, shark.position);
            if (d < nearestDist) {
                nearest = shark;
                nearestDist = d;
            }
        });
        return nearest;
    }

    chase() {
        const shark = this.getNearestShark();
        if (!shark) return this.p.createVector(0, 0);
        const lead = p5.Vector.mult(shark.velocity, TUNING.squid.leadFrames);
        return this.seek(p5.Vector.add(shark.position, lead));
    }

    fleeFrom(point) {
        if (!point) return this.p.createVector(0, 0);
        const desired = p5.Vector.sub(this.position, point);
        if (desired.mag() === 0) desired.set(this.p.random(-1, 1), this.p.random(-1, 1));
        desired.normalize();
        desired.mult(this.maxSpeed);
        const steer = p5.Vector.sub(desired, this.velocity);
        steer.limit(this.maxForce);
        return steer;
    }

    // drift: steer toward a point that slowly circles ahead of the squid
    wander() {
        this.wanderAngle += this.p.random(-0.3, 0.3);
        const ahead = this.velocity.copy();
        if (ahead.mag() === 0) ahead.set(1, 0);
        ahead.normalize().mult(60);
        const offset = this.p.createVector(Math.cos(this.wanderAngle) * 30, Math.sin(this.wanderAngle) * 30);
        return this.seek(p5.Vector.add(this.position, ahead).add(offset));
    }

    // soft walls: inside wallMargin of an edge, steer back toward the middle,
    // harder the closer the squid gets (so fleeing never carries it off screen)
    stayOnScreen() {
        const { wallMargin, wallForce } = TUNING.squid;
        const width = this.getWidth();
        const height = this.p.windowHeight;
        const { x, y } = this.position;
        const nearest = Math.min(x, y, width - x, height - y);
        if (nearest > wallMargin) return this.p.createVector(0, 0);
        const desired = this.p.createVector(width / 2 - x, height / 2 - y);
        desired.normalize();
        desired.mult(this.maxSpeed);
        const steer = p5.Vector.sub(desired, this.velocity);
        const closeness = Math.min(1, (wallMargin - nearest) / wallMargin); // 0 at the margin, 1 at the edge or past it
        steer.limit(wallForce * (0.25 + 0.75 * closeness));
        return steer;
    }

    // hard limit behind the soft walls: if a shark pins the squid against an edge,
    // it slides along the edge instead of leaving the screen
    keepInside() {
        const pad = TUNING.squid.edgePad;
        const width = this.getWidth();
        const height = this.p.windowHeight;
        if (this.position.x < pad) {
            this.position.x = pad;
            this.velocity.x = Math.max(0, this.velocity.x);
        }
        if (this.position.x > width - pad) {
            this.position.x = width - pad;
            this.velocity.x = Math.min(0, this.velocity.x);
        }
        if (this.position.y < pad) {
            this.position.y = pad;
            this.velocity.y = Math.max(0, this.velocity.y);
        }
        if (this.position.y > height - pad) {
            this.position.y = height - pad;
            this.velocity.y = Math.min(0, this.velocity.y);
        }
    }

    checkSharkHit() {
        const shark = this.getNearestShark();
        if (!shark || p5.Vector.dist(this.position, shark.position) >= TUNING.squid.hitRadius) return;
        this.retreatUntil = this.p.millis() + TUNING.squid.hitCooldownMs;
        this.retreatFrom = shark.position.copy();
        this.onSharkHit({ squid: this, shark, posX: this.position.x, posY: this.position.y });
    }

    render() {
        var theta = this.velocity.heading() + this.p.radians(90);
        this.p.push();
        this.p.translate(this.position.x, this.position.y);
        this.p.rotate(theta);
        this.squidSprite.draw(this.p.millis());
        this.p.pop();
    }
}
