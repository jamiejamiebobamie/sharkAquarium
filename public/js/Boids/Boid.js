// a boid that moved further than this in one step was teleported (wrapped round an edge or
// respawned): draw it where it is rather than sliding it across the screen
const TELEPORT_DISTANCE = 100;

class P5Boid {
    constructor({ p, getWidth }) {
        this.p = p;
        this.getWidth = getWidth;
    }
}

export class BaseBoid extends P5Boid {
    constructor({
        p,
        getWidth,
        x,
        y,
        FlockRef = { index: 0 },
        maxSpeed = 8,
        imgs = {},
        getAreSharksFeeding = () => {},
        getIsGameOver = () => {},
    }) {
        super({ p, getWidth });
        this.acceleration = p.createVector(0, 0);
        this.position = p.createVector(x, y);
        this.maxForce = 0.05;
        this.FlockRef = FlockRef;
        this.maxSpeed = maxSpeed;
        this.storedMaxSpeed = maxSpeed;
        this.velocity = p.createVector(
            FlockRef.index * -1 * p.random(-10, 10) + 1 * p.random(-2, 2),
            FlockRef.index * -1 * p.random(-10, 10) + 1 * p.random(-2, 2),
        );
        this.tintColor = [150, 150, 150, p.random(200, 255)];
        this.imgs = imgs; // anim info
        this.lastImage = undefined; // anim info
        this.getAreSharksFeeding = getAreSharksFeeding;
        this.getIsGameOver = getIsGameOver;

        this.circleRadius = 50;
        this.dieRadius = this.circleRadius;
    }

    // One fixed-length movement step (see FixedStepClock). Subclasses do their steering here.
    step() {}

    // Draw where the boid is between its last two steps, so movement looks smooth on screens that
    // draw faster than the game steps. alpha: 0 = previous step's position, 1 = latest.
    renderAt(alpha) {
        const prev = this.prevPosition;
        const jumped = !prev || p5.Vector.dist(prev, this.position) > TELEPORT_DISTANCE; // wrapped or respawned
        if (jumped || alpha >= 1) {
            this.render();
            return;
        }
        const latest = this.position;
        this.position = p5.Vector.lerp(prev, latest, alpha);
        this.render();
        this.position = latest;
    }

    getIsImgChange() {
        let percentOfMaxSpeed = this.velocity.mag() / this.maxSpeed;
        percentOfMaxSpeed = isNaN(percentOfMaxSpeed) ? 0.0 : percentOfMaxSpeed;
        const randomFrac = Math.random() / 2;
        const inversePercentChanceOfChange = 0.5;
        const isChange = randomFrac + (percentOfMaxSpeed / 5) * Math.random() > inversePercentChanceOfChange;
        return isChange;
    }

    flock(boids, { sepMult = 1.7, aliMult = 1.5, cohMult = 1.5 }, desiredSeparation) {
        var sep = this.separate(boids, desiredSeparation); // Separation
        var ali = this.align(boids); // Alignment
        var coh = this.cohesion(boids); // Cohesion

        // Arbitrarily weight these forces
        sep.mult(sepMult);
        ali.mult(aliMult);
        coh.mult(cohMult);

        // Add the force vectors to acceleration
        this.applyForce(sep);
        this.applyForce(ali);
        this.applyForce(coh);
    }

    applyForce(force) {
        this.acceleration.add(force);
    }

    update() {
        // Update velocity
        this.velocity.add(this.acceleration);
        // Limit speed
        this.velocity.limit(this.maxSpeed * this.p.deltaTime);
        this.position.add(this.velocity);
        // Reset accelertion to 0 each cycle
        this.acceleration.mult(0);
    }

    separate(boids, desiredSeparation = 90) {
        var steer = this.p.createVector(0, 0);
        var count = 0;
        for (var i = 0; i < boids.length; i++) {
            var d = p5.Vector.dist(this.position, boids[i].position);
            if (d > 0 && d < desiredSeparation) {
                var diff = p5.Vector.sub(this.position, boids[i].position);
                diff.normalize();
                diff.div(d);
                steer.add(diff);
                count++;
            }
        }
        if (count > 0) {
            steer.div(count);
        }
        if (steer.mag() > 0) {
            steer.normalize();
            steer.mult(this.maxSpeed);
            steer.sub(this.velocity);
            steer.limit(this.maxForce);
        }
        return steer;
    }

    align(boids) {
        var neighbordist = 100;
        var sum = this.p.createVector(0, 0);
        var count = 0;
        for (var i = 0; i < boids.length; i++) {
            var d = p5.Vector.dist(this.position, boids[i].position);
            if (d > 0 && d < neighbordist) {
                sum.add(boids[i].velocity);
                count++;
            }
        }
        if (count > 0) {
            sum.div(count);
            sum.normalize();
            sum.mult(this.maxSpeed);
            var steer = p5.Vector.sub(sum, this.velocity);
            steer.limit(this.maxForce);
            return steer;
        } else {
            return this.p.createVector(0, 0);
        }
    }

    cohesion(boids) {
        var neighborDist = 100;
        var sum = this.p.createVector(0, 0);
        var count = 0;
        for (var i = 0; i < boids.length; i++) {
            var d = p5.Vector.dist(this.position, boids[i].position);
            if (d > 0 && d < neighborDist) {
                sum.add(boids[i].position);
                count++;
            }
        }
        if (count > 0) {
            sum.div(count);
            return this.seek(sum);
        } else {
            return this.p.createVector(0, 0);
        }
    }

    seek(target) {
        var desired = p5.Vector.sub(target, this.position); // A vector pointing from the location to the target
        // Normalize desired and scale to maximum speed
        desired.normalize();
        desired.mult(this.maxSpeed);
        // Steering = Desired minus Velocity
        var steer = p5.Vector.sub(desired, this.velocity);
        steer.limit(this.maxForce); // Limit to maximum steering force
        return steer;
    }
}
