import { BaseBoid } from './Boid.js';
import { TUNING } from '../Tuning.js';
import { STEPS_PER_SECOND } from '../GameConfig.js';
import { SPRITE_SHEETS } from '../SpriteSheets.js';

// The squid moves in shoots, like a real squid: a fast jet, then a slow coast as the water drags it
// to a stop. Each shoot goes: coast → windup (it turns to face where it's about to go: the player's
// cue to dodge) → shoot.
//
// Active (mouse held, sharks have eaten): it shoots at where it expects the player to be: a point
// between the sharks and the cursor, moved ahead along its recent path, plus what it has learned
// from how the player dodged its past shoots. A touch knocks fish loose.
// Inactive: full colour, short shoots away from the sharks or drifting about, always on screen.
// After a touch it's greyed out for the cooldown (hitCooldownMs) and jets away from that shark.
//
// Still a boid: separation from other squids and the soft walls steer it between shoots.
// The sprite animates the whole time, faster while it's moving fast.
// Tuning numbers live in TUNING.squid (Tuning.js).

const STEP_MS = 1000 / STEPS_PER_SECOND;
const PLAYER_VELOCITY_SMOOTHING = 0.2; // 0..1 per step: how quickly the tracked player speed follows changes
const MAX_DODGE_SAMPLE = 400; // px: a "dodge" bigger than this was a jump (mouse released, reset), not a dodge
const AIM_REACH_OVERSHOOT = 1.2; // shoots a little past the aim point, so a squid on target doesn't stop short
const INACTIVE_SHOT_DISTANCE = 160; // px an inactive (or retreating) squid aims ahead of itself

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
        this.velocity = p.createVector(0, 0);
        this.squidSprite = squidSprite;
        this.squidImgs = squidImgs; // { active, inactive } sprite sheets
        this.flockShark = flockShark;
        this.getSharksFishCount = getSharksFishCount;
        this.onSharkHit = onSharkHit;

        this.retreatUntil = 0; // millis; while now < this, the squid is retreating
        this.retreatFrom = undefined; // where the touch happened
        this.wanderAngle = p.random(p.TWO_PI);

        this.facing = -Math.PI / 2; // radians; starts facing up the screen
        this.phase = 'coast'; // 'coast' → 'windup' → shoot → 'coast'
        this.phaseMs = 0;
        this.aim = undefined; // where the current windup or shoot is aimed (drawn by showAim)
        this.shots = 0;

        // the player, as the squid sees them: a point between the sharks and the cursor, and its speed
        this.playerPoint = undefined;
        this.playerVelocity = p.createVector(0, 0);
        // learned dodge, in the shoot's frame: along = further/shorter, side = to the squid's right(+)/left(-)
        this.dodgeBias = { along: 0, side: 0 };
        this.pendingShots = []; // shoots waiting to see how the player dodged them
        this.simMs = 0; // game time, in fixed steps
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

    step() {
        const T = TUNING.squid;
        const isActive = this.getIsActive();
        const isRetreating = this.getIsRetreating();
        this.simMs += STEP_MS;
        this.phaseMs += STEP_MS;

        this.trackPlayer();
        this.learnFromDodges(isActive);

        if (this.phase === 'coast') {
            const interval = isRetreating
                ? T.shotIntervalRetreatMs
                : isActive
                  ? T.shotIntervalActiveMs
                  : T.shotIntervalInactiveMs;
            if (this.phaseMs >= interval) this.setPhase('windup');
        }
        if (this.phase === 'windup') {
            this.aim = this.chooseAim({ isActive, isRetreating });
            this.turnToward(Math.atan2(this.aim.y - this.position.y, this.aim.x - this.position.x));
            const windup = isActive ? T.windupMsActive : T.windupMsInactive;
            if (this.phaseMs >= windup) this.shoot({ isActive, isRetreating });
        } else if (this.velocity.mag() > 1) {
            this.turnToward(this.velocity.heading()); // coasting: face the way it's drifting
        }

        this.maxSpeed = this.storedMaxSpeed;
        this.maxForce = T.steerForce;
        super.flock(this.FlockRef.boids, { sepMult: 2.0, aliMult: 0, cohMult: 0 }, T.separation);
        this.applyForce(this.stayOnScreen());
        this.update();
        this.keepInside();

        if (isActive) this.checkSharkHit();

        // greyed out only while it's cooling down after a touch
        // (asked again: a touch this step starts the cooldown)
        this.squidSprite.spriteSheet = this.getIsRetreating() ? this.squidImgs.inactive : this.squidImgs.active;
        // the sprite always animates; it pulses faster the faster the squid is moving
        const speedFrac = Math.min(1, this.velocity.mag() / Math.max(1, T.thrustActive * 0.5));
        this.squidSprite.updateAnimSpeed(T.animMsSlow + (T.animMsFast - T.animMsSlow) * speedFrac);
    }

    setPhase(phase) {
        this.phase = phase;
        this.phaseMs = 0;
    }

    // movement with water drag: a shoot's speed fades away instead of being capped
    update() {
        this.velocity.add(this.acceleration);
        this.velocity.mult(TUNING.squid.drag);
        this.position.add(this.velocity);
        this.acceleration.mult(0);
    }

    shoot({ isActive, isRetreating }) {
        const T = TUNING.squid;
        const aim = this.aim;
        const toAim = p5.Vector.sub(aim, this.position);
        const dist = toAim.mag();
        if (dist < 1) toAim.set(Math.cos(this.facing), Math.sin(this.facing));
        toAim.normalize();
        // just enough push to coast to the aim point, up to the squid's strongest shoot
        const reach = dist * (1 - T.drag) * AIM_REACH_OVERSHOOT;
        const maxThrust = isRetreating ? T.thrustRetreat : isActive ? T.thrustActive : T.thrustInactive;
        const thrust = isActive ? Math.min(maxThrust, Math.max(T.thrustInactive, reach)) : maxThrust;
        this.velocity = toAim.mult(thrust);
        this.shots++;
        if (isActive && this.pendingAim) {
            this.pendingShots.push({ ...this.pendingAim, resolveAtMs: this.simMs + this.pendingAim.leadMs });
        }
        this.pendingAim = undefined;
        this.setPhase('coast');
    }

    // ---- aiming ----

    chooseAim({ isActive, isRetreating }) {
        if (isRetreating) return this.aimAwayFrom(this.retreatFrom);
        if (isActive && this.playerPoint) return this.aimAtPlayer();
        const shark = this.getNearestShark();
        if (shark && p5.Vector.dist(this.position, shark.position) < TUNING.squid.avoidDistance) {
            return this.aimAwayFrom(shark.position);
        }
        return this.aimWander();
    }

    // where the player will be when the shoot arrives, plus the learned dodge
    aimAtPlayer() {
        const T = TUNING.squid;
        const dist = p5.Vector.dist(this.position, this.playerPoint);
        // steps the shoot takes to get there, roughly: distance at half the strongest shoot's speed
        const leadSteps = Math.min(T.maxLeadSteps, dist / Math.max(1, T.thrustActive * 0.5)) * T.leadWeight;
        const predicted = p5.Vector.add(this.playerPoint, p5.Vector.mult(this.playerVelocity, leadSteps));
        const dir = p5.Vector.sub(predicted, this.position);
        if (dir.mag() === 0) dir.set(Math.cos(this.facing), Math.sin(this.facing));
        dir.normalize();
        const side = this.p.createVector(-dir.y, dir.x);
        const aim = predicted
            .copy()
            .add(p5.Vector.mult(dir, this.dodgeBias.along * T.learnWeight))
            .add(p5.Vector.mult(side, this.dodgeBias.side * T.learnWeight));
        // remembered at the shoot, to see later how the player dodged
        this.pendingAim = { predicted, dir, side, leadMs: leadSteps * STEP_MS };
        return this.clampToScreen(aim);
    }

    aimAwayFrom(point) {
        if (!point) return this.aimWander();
        const away = p5.Vector.sub(this.position, point);
        if (away.mag() === 0) away.set(this.p.random(-1, 1), this.p.random(-1, 1));
        away.setMag(INACTIVE_SHOT_DISTANCE);
        return this.clampToScreen(p5.Vector.add(this.position, away));
    }

    aimWander() {
        this.wanderAngle += this.p.random(-1, 1);
        const ahead = this.p.createVector(Math.cos(this.wanderAngle), Math.sin(this.wanderAngle));
        ahead.mult(INACTIVE_SHOT_DISTANCE);
        const aim = this.clampToScreen(p5.Vector.add(this.position, ahead));
        this.wanderAngle = Math.atan2(aim.y - this.position.y, aim.x - this.position.x); // turned back by a wall
        return aim;
    }

    // keep aim points away from the edges (wallMargin), so shoots don't slam into them
    clampToScreen(point) {
        const m = TUNING.squid.wallMargin;
        const width = this.getWidth();
        const height = this.p.windowHeight;
        return this.p.createVector(
            Math.min(Math.max(point.x, m), Math.max(m, width - m)),
            Math.min(Math.max(point.y, m), Math.max(m, height - m)),
        );
    }

    turnToward(angle) {
        let diff = angle - this.facing;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // shortest way round
        this.facing += diff * TUNING.squid.turnRate;
    }

    // ---- reading the player ----

    // the player's point: between the sharks' average position and the cursor (mouseWeight 1 = the cursor)
    getPlayerPoint() {
        const sharks = (this.flockShark && this.flockShark.boids) || [];
        const mouse = this.p.createVector(this.p.mouseX, this.p.mouseY);
        if (!sharks.length) return mouse;
        const avg = this.p.createVector(0, 0);
        sharks.forEach((shark) => avg.add(shark.position));
        avg.div(sharks.length);
        return p5.Vector.lerp(avg, mouse, TUNING.squid.mouseWeight);
    }

    trackPlayer() {
        const point = this.getPlayerPoint();
        if (this.playerPoint) {
            const moved = p5.Vector.sub(point, this.playerPoint);
            if (moved.mag() < MAX_DODGE_SAMPLE) this.playerVelocity.lerp(moved, PLAYER_VELOCITY_SMOOTHING);
        }
        this.playerPoint = point;
    }

    // when a shoot's arrival time comes, compare where the player went with where the squid expected
    // them, measured along and across the shoot, and fold that into the learned dodge
    learnFromDodges(isActive) {
        const T = TUNING.squid;
        const due = this.pendingShots.filter((shot) => shot.resolveAtMs <= this.simMs);
        if (!due.length) return;
        this.pendingShots = this.pendingShots.filter((shot) => shot.resolveAtMs > this.simMs);
        if (!isActive || !this.playerPoint) return; // the player let go: not a dodge
        due.forEach(({ predicted, dir, side }) => {
            const miss = p5.Vector.sub(this.playerPoint, predicted);
            if (miss.mag() > MAX_DODGE_SAMPLE) return;
            const along = miss.dot(dir);
            const across = miss.dot(side);
            this.dodgeBias.along += (along - this.dodgeBias.along) * T.learnRate;
            this.dodgeBias.side += (across - this.dodgeBias.side) * T.learnRate;
            const size = Math.hypot(this.dodgeBias.along, this.dodgeBias.side);
            if (size > T.maxDodgeOffset) {
                this.dodgeBias.along *= T.maxDodgeOffset / size;
                this.dodgeBias.side *= T.maxDodgeOffset / size;
            }
        });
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

    // ---- staying on screen ----

    // soft walls: inside wallMargin of an edge, steer back toward the middle,
    // harder the closer the squid gets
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

    // hard limit behind the soft walls: the squid slides along an edge instead of leaving the screen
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
        // a touch: the squid's and the shark's hit circles overlap (sprite viewer: hit areas)
        const touchDistance = SPRITE_SHEETS.squid.hitRadius + SPRITE_SHEETS.shark.hitRadius;
        if (!shark || p5.Vector.dist(this.position, shark.position) >= touchDistance) return;
        this.retreatUntil = this.p.millis() + TUNING.squid.hitCooldownMs;
        this.retreatFrom = shark.position.copy();
        this.pendingShots = []; // it hit: nothing to learn from those
        this.setPhase('windup'); // jet straight off
        this.onSharkHit({ squid: this, shark, posX: this.position.x, posY: this.position.y });
    }

    render() {
        if (TUNING.squid.showAim >= 0.5 && this.aim) this.drawAim();
        this.p.push();
        this.p.translate(this.position.x, this.position.y);
        this.p.rotate(this.facing + this.p.radians(90));
        this.squidSprite.draw(this.p.millis());
        this.p.pop();
    }

    // dev only (tuner: showAim = 1): a crosshair where the squid is aiming
    drawAim() {
        const { x, y } = this.aim;
        const r = 14;
        this.p.push();
        this.p.noFill();
        this.p.stroke(this.phase === 'windup' ? '#ffd700' : 'rgba(255,255,255,0.5)');
        this.p.strokeWeight(2);
        this.p.ellipse(x, y, r * 2, r * 2);
        this.p.line(x - r * 1.5, y, x + r * 1.5, y);
        this.p.line(x, y - r * 1.5, x, y + r * 1.5);
        this.p.pop();
    }
}
