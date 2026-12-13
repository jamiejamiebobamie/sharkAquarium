// Gameplay numbers, in one place. The boids read these every frame, so the dev
// tuner (DevPanel.js, press U on localhost) changes them live. Its "Copy values"
// button copies this object as JSON: paste it back here to keep a tuning.
//
// Each entry: value, then a comment saying what it does.

export const TUNING = {
    fish: {
        sepMult: 1.7, // separation: how hard fish avoid crowding each other
        aliMult: 1.5, // alignment: how much fish match their neighbours' heading
        cohMult: 1.5, // cohesion: how much fish pull toward their school
        fleeMult: 1.7, // how hard fish flee nearby sharks
        fleeMultFeeding: 5, // ...while the player is feeding
        fleeDistance: 200, // px: sharks closer than this scare a fish
        feedingSpeedBonus: 2, // added to max speed while the player is feeding
        escapeGraceMs: 1200, // a fish knocked loose by the squid can't be eaten for this long
    },
    shark: {
        sepMult: 2.7, // separation between sharks
        aliMult: 0.5, // alignment between sharks
        cohMult: 1.0, // cohesion between sharks
        attackMult: 2.7, // pull toward the middle of the screen when idle
        attackMultFeeding: 2.5, // pull toward the cursor while feeding
        attackMultGameOver: 5, // pull toward the middle at game over
        feedingSpeedBonus: 2, // added to max speed while feeding
        feedingForce: 0.7, // steering-force cap while feeding (sharper turns)
        idleForce: 0.05, // steering-force cap while idle
    },
    squid: {
        hitRadius: 45, // px between squid and shark centres that counts as a touch
        hitCooldownMs: 3000, // after a touch, the squid swims off this long before it can touch again
        activeSpeedBonus: 3, // added to max speed while chasing
        activeForce: 0.25, // steering-force cap while chasing or retreating
        inactiveForce: 0.15, // steering-force cap while keeping away
        chaseWeight: 2.5, // pull toward the nearest shark (while active)
        retreatWeight: 3, // push away from the shark it just touched
        avoidWeight: 2, // push away from sharks while inactive
        avoidDistance: 300, // px: while inactive, sharks closer than this send the squid away
        wanderWeight: 0.8, // idle drifting
        wallMargin: 90, // px from the screen edge where the squid starts turning back
        wallForce: 0.6, // how hard it turns back from the edge
        edgePad: 40, // px: the squid's centre never gets closer than this to an edge (about half its body)
        leadFrames: 10, // aims this many frames ahead of a moving shark
        separation: 70, // px squids keep from each other (if there's more than one)
        animMsInactive: 220, // ms per animation frame while inactive
        animMsActive: 90, // ms per animation frame while chasing or retreating
    },
    game: {
        squidStealAmount: 3, // eaten fish the sharks lose each time the squid touches one
    },
};

// A deep copy of the starting values, for the tuner's "Reset" button.
export const TUNING_DEFAULTS = JSON.parse(JSON.stringify(TUNING));
