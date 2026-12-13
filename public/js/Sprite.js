import { getTinted } from './TintCache.js';

export class Sprite {
    constructor({
        spriteSheet = undefined,
        rotation = 0,
        isStopped = false,
        animScale = 1,
        posX = 0,
        posY = 0,
        spriteWidth = 0,
        spriteHeight = 0,
        totalFrames = 0,
        animSpeed = 200,
        animDelayInMillis = 0,
        isRepeat = false,
        cleanupFunc = () => {},
        duringAnimPlayFunc = () => {},
        p,
    }) {
        this.spriteSheet = spriteSheet; // p5.js image object
        this.spriteWidth = spriteWidth;
        this.spriteHeight = spriteHeight;
        this.totalFrames = totalFrames;
        this.currentFrame = 0;
        this.animStartTimeMillis = 0; // when the animation starts in millis compared to start of the sketch
        this.animSpeed = animSpeed;
        this.animDelay = animDelayInMillis;
        this.posX = posX;
        this.posY = posY;
        this.animScale = animScale;
        this.isRepeat = isRepeat;
        this.isAnimPlaying = false;
        this.cleanupFunc = cleanupFunc;
        this.duringAnimPlayFunc = duringAnimPlayFunc;
        this.p = p;
        this.isStopped = isStopped;
        this.rotation = rotation;
    }

    reset(overwrites = {}) {
        this.isAnimPlaying = false;
        this.currentFrame = 0;
        this.animStartTimeMillis = 0;
        this.isStopped = false;

        Object.assign(this, overwrites);
    }

    getCurrentFrame() {
        return this.currentFrame;
    }

    updateAnimSpeed(update) {
        this.animSpeed = update;
    }

    updateAnimPos({ posX, posY }) {
        this.posX = posX;
        this.posY = posY;
    }

    updateAnimScale(animScale) {
        this.animScale = animScale;
    }

    stop() {
        this.currentFrame = 0;
        this.isStopped = true;
    }

    play() {
        this.isStopped = false;
        this.reset();
    }

    getIsPlaying() {
        return !this.isStopped;
    }

    repeat(currMilli) {
        this.animStartTimeMillis = currMilli;
        this.currentFrame = 0;
    }

    // Draws the current frame centred on (posX, posY) in the current transform.
    //   tint  (optional) [r, g, b], multiplied in like p5's tint(); cached, see TintCache.js
    //   alpha (optional) 0..255, like tint()'s 4th value
    // Draws straight to the canvas instead of through p5's image(), which
    // re-tints the whole sheet on every call while a tint is set.
    draw(currMilli, { tint, alpha = 255 } = {}) {
        if (!this.isAnimPlaying) {
            this.animStartTimeMillis = currMilli + this.animDelay;
            this.isAnimPlaying = true;
        }
        const isWaitOver = currMilli > this.animStartTimeMillis;
        if (this.isAnimPlaying && isWaitOver) {
            // Calculate source X position of current frame
            const sx = this.currentFrame * this.spriteWidth;
            const sy = 0; // Row 0 on your sprite sheet
            const width = this.spriteWidth * this.animScale;
            const height = this.spriteHeight * this.animScale;
            const source = tint ? getTinted(this.spriteSheet, tint) : this.spriteSheet.canvas || this.spriteSheet;

            const ctx = this.p.drawingContext;
            ctx.save();
            ctx.translate(this.posX, this.posY);
            if (this.rotation) ctx.rotate(this.rotation);
            if (alpha < 255) ctx.globalAlpha *= Math.max(0, alpha) / 255;
            // Draw the cropped frame onto the canvas. A frame past the sheet's right edge is an
            // intentional empty frame (the game-over shark's last one): draw nothing rather than
            // ask the browser to crop outside the image (older Safari throws on that).
            const sourceWidth = source.width || 0;
            if (sx + this.spriteWidth <= sourceWidth) {
                const h = Math.min(this.spriteHeight, source.height || this.spriteHeight);
                ctx.drawImage(
                    source,
                    sx,
                    sy,
                    this.spriteWidth,
                    h,
                    -width / 2,
                    -height / 2,
                    width,
                    (height * h) / this.spriteHeight,
                );
            }
            ctx.restore();

            if (!this.isStopped) {
                const isDoNextFrame = currMilli - this.animStartTimeMillis > (this.currentFrame + 1) * this.animSpeed;
                if (isDoNextFrame) {
                    this.duringAnimPlayFunc({
                        totalFrames: this.totalFrames,
                        currentFrame: this.currentFrame,
                        currMilli,
                    });

                    const isAnimOver = this.currentFrame + 1 >= this.totalFrames;
                    if (isAnimOver && !this.isRepeat) {
                        this.cleanupFunc();
                        return;
                    } else if (isAnimOver && this.isRepeat) {
                        this.repeat(currMilli);
                    } else {
                        this.currentFrame = (this.currentFrame + 1) % (this.totalFrames + 1);
                    }
                }
            }
        }
    }
}
