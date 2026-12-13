import { BaseBoid } from './Boid.js';
import { TUNING } from '../Tuning.js';

export class SharkBoid extends BaseBoid {
    constructor({
        p,
        getWidth,
        gameSharkSprite,
        x,
        y,
        FlockRef = { index: 0 },
        maxSpeed,
        getAreSharksFeeding,
        getIsGameOver,
        index = 0,
        imgs = { shark1: undefined, shark2: undefined },
    }) {
        super({ p, getWidth, x, y, FlockRef, maxSpeed, getAreSharksFeeding, getIsGameOver });

        this.velocity = p.createVector(Math.random() * -1 + Math.random(), Math.random() * -1 + Math.random());

        // shark circling logic
        this.index = index;
        this.updateCirclePosInterval = Math.PI * this.circleRadius;
        this.lastCirclePosUpdate = 0;
        // - - -
        // shark attack and seek logic
        this.goHere = this.p.createVector(0, 0);
        // - - -
        this.imgs = imgs; // anim info
        this.lastImage = imgs.shark1; // anim info

        this.tintColor = [150, 150, 150, this.p.random(200, 255)];
        this.gameSharkSprite = gameSharkSprite;
        this.time = 0;
    }

    getSharkImg() {
        const isChange = this.getIsImgChange();
        if (isChange) {
            const lastImg = this.lastImage;
            this.lastImage = lastImg == this.imgs.shark1 ? this.imgs.shark2 : this.imgs.shark1;
        }
        return this.lastImage;
    }

    run() {
        const isFeeding = this.getAreSharksFeeding();

        this.flock(this.FlockRef.boids);
        this.update();

        // const animSpeed = this.velocity.mag() / this.maxSpeed * 75;
        // this.gameSharkSprite.updateAnimSpeed(animSpeed);

        const animSpeed = 200 - (this.velocity.mag() / this.maxSpeed) * 125;
        this.gameSharkSprite.updateAnimSpeed(animSpeed);

        if (isFeeding == true) {
            this.maxSpeed = this.storedMaxSpeed + TUNING.shark.feedingSpeedBonus;
            this.maxForce = TUNING.shark.feedingForce;
        } else {
            this.maxSpeed = this.storedMaxSpeed;
            this.maxForce = TUNING.shark.idleForce;

            const animSpeed = 500 - (this.velocity.mag() / this.maxSpeed) * 400;
            this.gameSharkSprite.updateAnimSpeed(animSpeed);

            // const animSpeed = this.velocity.mag() / this.maxSpeed * 1000;
            // this.gameSharkSprite.updateAnimSpeed(animSpeed);
        }

        this.render();
    }

    flock(boids) {
        const isFeeding = this.getAreSharksFeeding();
        const isGameOver = this.getIsGameOver();
        const desiredSeparation = this.circleRadius * 1.5;
        const { sepMult, aliMult, cohMult, attackMult, attackMultFeeding, attackMultGameOver } = TUNING.shark;
        super.flock(
            boids,
            { sepMult, aliMult, cohMult },
            // isFeeding ? { sepMult: 1.5, aliMult: 1.5, cohMult: 1.5 }
            desiredSeparation,
        );
        var atk = this.attack(boids); // Attack
        atk.mult(isGameOver ? attackMultGameOver : isFeeding ? attackMultFeeding : attackMult);
        this.applyForce(atk);
    }

    attack(boids) {
        const isGameOver = this.getIsGameOver();
        const isFeeding = this.getAreSharksFeeding();
        const { windowHeight } = this.p;
        if (isGameOver || !isFeeding) {
            const onScreenPos = this.p.createVector(this.getWidth() / 2, windowHeight / 2);
            const offScreenDist = this.getWidth() > windowHeight ? this.getWidth() / 2 : windowHeight / 2;
            var d = p5.Vector.dist(onScreenPos, this.position);
            // seek the midpoint of the screen if the sharks start going offscreen
            if (this.p.millis() > this.time + 2000) {
                console.log({ dist: d > offScreenDist, noBoids: !boids.length, isGameOver, isFeeding });
                this.time = this.p.millis();
            }
            return d > offScreenDist || !boids.length || isGameOver
                ? this.seek(onScreenPos)
                : this.p.createVector(0, 0);
        } else if (isFeeding) {
            if (p5.Vector.dist(this.position, this.goHere) <= this.circleRadius * 4.0) {
                return this.getForceTowardsCirclePosition();
            } else {
                return this.getForceTowardsMouse();
            }
        }
    }

    getForceTowardsCirclePosition() {
        // sharks circle mouse position if within range of circle
        if (p5.Vector.dist(this.getCirclePos(), this.position) <= 60) {
            const lastCirclePosUpdate = this.FlockRef.getLastCirclePosUpdate();
            this.lastCirclePosUpdate = lastCirclePosUpdate;
        }
        return this.seek(this.getCirclePos());
    }

    getCirclePos() {
        const angleRads = this.p.radians(this.index * (360 / this.FlockRef.boids.length) + this.lastCirclePosUpdate);
        const x = this.goHere.x + this.p.cos(angleRads) * this.circleRadius * 3;
        const y = this.goHere.y + this.p.sin(angleRads) * this.circleRadius * 3;
        return this.p.createVector(x, y);
    }

    getForceTowardsMouse() {
        return this.seek(this.goHere);
    }

    render() {
        var theta = this.velocity.heading() + this.p.radians(90);

        this.p.fill(127);
        this.p.fill('#003366');
        this.p.stroke('#0052A2');
        this.p.push();
        this.p.translate(this.position.x, this.position.y);

        this.p.rotate(theta);
        const [r, g, b, a] = this.tintColor;
        // this.p.image(this.getSharkImg(), -100, 0);
        this.gameSharkSprite.draw(this.p.millis(), { tint: [r, g, b], alpha: a });
        this.p.pop();
    }
}
