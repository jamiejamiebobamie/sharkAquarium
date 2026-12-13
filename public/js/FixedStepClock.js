// Runs the game's movement at a fixed number of steps per real second, whatever the screen's refresh
// rate or the computer's speed. A slow frame runs several steps; a fast frame may run none.
//
//   const { steps, alpha } = clock.advance(p.millis());
//   for (let i = 0; i < steps; i++) stepEverything();
//   drawEverything(alpha); // alpha 0..1: how far we are between the last two steps
export class FixedStepClock {
    constructor({ stepsPerSecond, maxStepsPerFrame }) {
        this.stepMs = 1000 / stepsPerSecond;
        // after a long pause (tab in the background, a debugger) drop the backlog instead of
        // running hundreds of steps at once and freezing the page
        this.maxStepsPerFrame = maxStepsPerFrame;
        this.lastMs = undefined;
        this.leftoverMs = 0;
        this.totalSteps = 0;
    }

    advance(nowMs) {
        if (this.lastMs === undefined) {
            // first frame: one step so everything has a position to draw
            this.lastMs = nowMs;
            this.totalSteps++;
            return { steps: 1, alpha: 1 };
        }
        this.leftoverMs += nowMs - this.lastMs;
        this.lastMs = nowMs;

        let steps = Math.floor(this.leftoverMs / this.stepMs);
        if (steps > this.maxStepsPerFrame) {
            steps = this.maxStepsPerFrame;
            this.leftoverMs = 0;
        } else {
            this.leftoverMs -= steps * this.stepMs;
        }
        this.totalSteps += steps;
        return { steps, alpha: this.leftoverMs / this.stepMs };
    }
}
