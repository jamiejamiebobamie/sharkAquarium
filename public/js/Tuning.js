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
        blinkMs: 110, // while it can't be eaten, the fish flashes pale every this many ms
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
        hitRadius: 60, // px between squid and shark centres that counts as a touch (the squid is drawn larger now)
        hitCooldownMs: 3000, // after a touch, the squid jets off and can't touch again for this long
        // shoots: a fast jet, then coasting while the water slows it down
        shotIntervalActiveMs: 900, // ms of coasting between shoots while hunting
        shotIntervalInactiveMs: 1800, // ms of coasting between shoots while not hunting
        shotIntervalRetreatMs: 450, // ms of coasting between shoots while fleeing after a touch
        windupMsActive: 380, // ms it turns to face its aim before a hunting shoot (the player's warning)
        windupMsInactive: 250, // ms it turns before any other shoot
        thrustActive: 20, // px per step at the start of the strongest hunting shoot
        thrustInactive: 7, // px per step at the start of a shoot while not hunting (and the weakest hunting one)
        thrustRetreat: 14, // px per step at the start of a shoot away from a shark it touched
        drag: 0.955, // speed kept each step (1/60 s): lower = shorter, snappier shoots
        turnRate: 0.15, // how quickly it turns to face its aim or its drift (0..1 per step)
        steerForce: 0.3, // steering cap for the boid forces between shoots (walls, other squids)
        // aiming (while hunting)
        mouseWeight: 0.5, // the point it hunts: 0 = the sharks' average position, 1 = the cursor
        leadWeight: 1, // how far ahead of the player's movement it aims (0 = where the player is now)
        maxLeadSteps: 40, // most steps (1/60 s) ahead it predicts
        learnRate: 0.35, // how much each dodge it sees changes its learned dodge (0..1)
        learnWeight: 1, // how much of the learned dodge it adds to its aim (0 = ignores past dodges)
        maxDodgeOffset: 160, // px: the most it shifts its aim for the learned dodge
        avoidDistance: 300, // px: while not hunting, sharks closer than this make it shoot away
        wallMargin: 90, // px from the screen edge where the squid starts turning back; aims stay inside it
        wallForce: 0.6, // how hard it turns back from the edge
        edgePad: 40, // px: the squid's centre never gets closer than this to an edge (about half its body)
        separation: 70, // px squids keep from each other (if there's more than one)
        animMsSlow: 240, // ms per animation frame while drifting slowly
        animMsFast: 70, // ms per animation frame at the fast start of a shoot
        showAim: 0, // dev: 1 = draw a crosshair where it's aiming (gold during the windup)
    },
    game: {
        squidStealAmount: 3, // eaten fish the sharks lose each time the squid touches one
    },
};

// A deep copy of the starting values, for the tuner's "Reset" button.
export const TUNING_DEFAULTS = JSON.parse(JSON.stringify(TUNING));
