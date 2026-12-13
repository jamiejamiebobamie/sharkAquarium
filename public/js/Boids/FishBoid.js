import { BaseBoid } from './Boid.js';
import { TUNING } from '../Tuning.js';

// the fish sheet without a tint: pale beige, so it stands out from the purple fish
const FLASH_TINT = [255, 255, 255];

export class FishBoid extends BaseBoid {
    constructor({
        p,
        gameFishSprite,
        getWidth,
        getAreSharksFeeding,
        getIsGameOver,
        FlockRef = { index: 0 },
        maxSpeed,
        doDeathLogic = () => {},
        flockShark,
        imgs = { fish1: undefined, fish2: undefined, trans: undefined },
    }) {
        super({ p, getWidth, FlockRef, maxSpeed, flockShark, getAreSharksFeeding, getIsGameOver });
        this.borderAmt = 20.0;
        this.isDead = false;

        this.imgs = imgs; // anim info
        this.lastImage = imgs.fish1; // anim info

        this.tintColor = [this.p.random(30, 50), this.p.random(0, 25), this.p.random(80, 125), this.p.random(100, 255)];

        this.doDeathLogic = doDeathLogic;
        this.flockShark = flockShark;
        this.dieRadius = this.circleRadius;
        this.gameFishSprite = gameFishSprite;
    }

    // spawnAt (optional): { x, y }. Fish knocked loose from a shark by a squid
    // burst out from there in a random direction and can't be eaten for a moment
    // (TUNING.fish.escapeGraceMs).
    respawn(doRespawnFishLogic, spawnAt) {
        if (!doRespawnFishLogic()) return false;
        this.acceleration = this.p.createVector(0, 0);
        if (spawnAt) {
            this.position = this.p.createVector(spawnAt.x + this.p.random(-15, 15), spawnAt.y + this.p.random(-15, 15));
            this.velocity = p5.Vector.random2D().mult(this.maxSpeed);
            this.safeUntil = this.p.millis() + TUNING.fish.escapeGraceMs;
        } else {
            this.position = this.p.createVector(Math.random() * this.getWidth(), Math.random() * this.p.windowHeight);
            this.velocity = this.p
                .createVector(this.getWidth() / 2 - this.position.x, this.p.windowHeight / 2 - this.position.y)
                .normalize()
                .mult(this.maxSpeed);
        }
        this.isDead = false;
        return true;
    }

    getFishImg() {
        const isChange = this.getIsImgChange();
        if (this.isDead) {
            return this.imgs.trans;
        }
        if (isChange) {
            const lastImg = this.lastImage;
            this.lastImage = lastImg == this.imgs.fish1 ? this.imgs.fish2 : this.imgs.fish1;
        }
        return this.lastImage;
    }

    step() {
        const isFeeding = this.getAreSharksFeeding();
        this.flock(this.FlockRef.boids.filter(({ isDead }) => !isDead));
        this.update();
        if (isFeeding == true && !this.isDead) {
            this.maxSpeed = this.storedMaxSpeed + TUNING.fish.feedingSpeedBonus;

            const animSpeed = 200 - (this.velocity.mag() / this.maxSpeed) * 125;
            this.gameFishSprite.updateAnimSpeed(animSpeed);

            // possibly...
            this.die();
        } else {
            this.maxSpeed = this.storedMaxSpeed;

            const animSpeed = 500 - (this.velocity.mag() / this.maxSpeed) * 400;
            this.gameFishSprite.updateAnimSpeed(animSpeed);
        }
        this.borders();
    }

    flock(boids) {
        const { sepMult, aliMult, cohMult, fleeMult, fleeMultFeeding } = TUNING.fish;
        super.flock(boids, { sepMult, aliMult, cohMult });
        const isFeeding = this.getAreSharksFeeding();
        var fle = this.flee(); // Attack
        fle.mult(isFeeding ? fleeMultFeeding : fleeMult);
        this.applyForce(fle);
    }

    die() {
        if (this.safeUntil && this.p.millis() < this.safeUntil) return;
        let died = false;
        for (var i = 0; i < this.flockShark.boids.length; i++) {
            var distToMouse = p5.Vector.dist(this.position, this.p.createVector(this.p.mouseX, this.p.mouseY));
            var distToShark = p5.Vector.dist(this.position, this.flockShark.boids[i].position);
            const death = distToMouse < this.dieRadius * 2 && distToShark < this.dieRadius;
            if (death) {
                died = death || died;
                this.isDead = true;
            }
        }
        if (died) this.doDeathLogic({ posX: this.position.x, posY: this.position.y, velocity: this.velocity });
    }

    borders() {
        const width = this.getWidth();
        const height = this.p.windowHeight;
        if (this.position.x < -this.borderAmt) this.position.x = width + this.borderAmt;
        if (this.position.y < -this.borderAmt) this.position.y = height + this.borderAmt;
        if (this.position.x > width + this.borderAmt) this.position.x = -this.borderAmt;
        if (this.position.y > height + this.borderAmt) this.position.y = -this.borderAmt;
    }

    render() {
        var theta = this.velocity.heading() + this.p.radians(90);
        // var theta = this.velocity.heading() + this.p.radians(180);
        this.p.fill(127);
        this.p.fill('#003366');
        this.p.stroke('#0052A2');
        this.p.push();
        this.p.translate(this.position.x, this.position.y);
        this.p.rotate(theta);
        const tintColor = [...this.tintColor];
        if (this.FlockRef.index < tintColor.length) {
            tintColor[this.FlockRef.index] += 70;
        } else if (tintColor.length - this.FlockRef.index > -1) {
            tintColor[tintColor.length - this.FlockRef.index] -= 115;
        }
        const [r, g, b] = tintColor;
        // this.p.image(this.getFishImg(), 0, 0);
        const now = this.p.millis();
        if (this.getIsFlashing(now)) {
            this.gameFishSprite.draw(now, { tint: FLASH_TINT, alpha: 255 });
        } else {
            this.gameFishSprite.draw(now, { tint: [r, g, b], alpha: this.tintColor[3] });
        }
        this.p.pop();
    }

    // a fish knocked loose by the squid can't be eaten yet: it blinks between its colour and a pale flash
    getIsFlashing(now) {
        if (!this.safeUntil || now >= this.safeUntil) return false;
        const blinkMs = Math.max(1, TUNING.fish.blinkMs);
        return Math.floor((this.safeUntil - now) / blinkMs) % 2 === 0;
    }

    flee() {
        if (!!this.flockShark && !!this.flockShark.boids && !!this.flockShark.boids.length) {
            const desiredSeparationFromShark = TUNING.fish.fleeDistance;

            const closeSharks = this.flockShark.boids.filter(
                ({ position }) => p5.Vector.dist(this.position, position) < desiredSeparationFromShark,
            );

            const dirAway = !closeSharks.length
                ? this.p.createVector(0.0, 0.0)
                : closeSharks
                      .reduce((acc, { position }) => acc.add(position), this.p.createVector(0.0, 0.0))
                      .div(closeSharks.length)
                      .normalize()
                      .mult(-1);

            // console.log({ dirAway, closeSharks, mag: dirAway.mag(), firs: "first", bool: dirAway.mag() > 0 })
            if (dirAway.mag() > 0) {
                // console.log({ dirAway, closeSharks })
                dirAway.mult(this.maxSpeed);
                dirAway.sub(this.velocity);
                dirAway.limit(this.maxForce);
            }
            // console.log({ dirAway, closeSharks, second: "second" })

            return dirAway;
        } else {
            console.log({ hey: 'hi' });
            return this.p.createVector(0, 0);
        }
    }
}
