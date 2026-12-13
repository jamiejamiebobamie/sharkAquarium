import { getTinted } from './TintCache.js';

// Brightness steps for the fading scoreboard: each step is tinted once and
// cached (see TintCache.js), instead of re-tinting the image every frame.
const BRIGHTNESS_STEP = 10;

export class Scoreboard {
    constructor(p, getWidth, fishScoreImg) {
        this.p = p;
        this.getWidth = getWidth;
        this.score = 0;
        this.fishScoreImg = fishScoreImg;
        this.imageScale = 0.6;
        this.imgWidth = 400 * this.imageScale;
        this.imgHeight = 345 * this.imageScale;
        this.horizontalPlacement = this.imgWidth / 2 + 40;
        this.verticalPlacement = this.imgHeight / 2 + 10;
        this.goldColor = p.color('#FFD700');
        this.blackColor = p.color('black');
        this.darkGoldColor = p.color('#42380299');
    }

    display({ isGameOver, scoreBoardOpacity, getWidth, numFishKilled, TOTAL_NUM_FISH }) {
        this.p.push();
        // same look as tint(v, v): colours and alpha times v/255 (p5 clamps v to 0..255)
        const raw = isGameOver ? 255 : 105 + 150 * scoreBoardOpacity;
        const v = Math.max(0, Math.min(255, Math.round(raw / BRIGHTNESS_STEP) * BRIGHTNESS_STEP));
        const board = getTinted(this.fishScoreImg, [v, v, v], { width: this.imgWidth, height: this.imgHeight });
        const ctx = this.p.drawingContext;
        ctx.save();
        ctx.globalAlpha = v / 255;
        ctx.drawImage(
            board,
            this.getWidth() - this.horizontalPlacement - this.imgWidth / 2,
            this.verticalPlacement - this.imgHeight / 2,
            this.imgWidth,
            this.imgHeight,
        );
        ctx.restore();
        this.p.strokeWeight(1);
        this.p.textSize(30);
        const c = this.p.lerpColor(this.darkGoldColor, this.goldColor, scoreBoardOpacity);
        c.setAlpha(isGameOver ? 255 : 105 + 150 * scoreBoardOpacity);
        this.p.fill(c);
        this.p.stroke(this.blackColor);
        this.p.text(`${numFishKilled} / ${TOTAL_NUM_FISH}`, getWidth() - 163, 174.5);
        this.p.pop();
    }
}
