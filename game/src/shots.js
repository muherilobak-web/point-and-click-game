// The Last Lantern — deterministic screenshot poses.
// One job only: put the world into one of four fixed poses, with the clock
// frozen, so every capture of the same pose paints the same frame.
// Usage: open game/index.html?pose=1 (cover) through ?pose=4 (ending).
// The poses match the four scenes of the strategy brief.
(function () {
  'use strict';

  var CFG = window.LanternConfig;
  var W = window.LanternWorld;

  // Fixed clock per pose: waves, rain, scarf and beam never move between
  // captures of the same pose.
  var POSE_TIME = [3.0, 5.0, 7.0, 11.0];

  function applyPose(world, n) {
    var stage = W.STAGES;
    world.time = POSE_TIME[n - 1] || 3.0;
    world.paused = false;
    world.ending = false;
    world.walkTarget = null;
    world.pendingAction = null;
    world.dialogue = [];
    world.dialogueShown = null;
    world.focusIndex = -1;
    world.hoverId = null;
    world.selectedItem = null;

    if (n === 1) {
      // Cover: the opening scene, everything visible at once.
      world.stage = stage.START;
      world.nara = { x: 300, y: CFG.groundY, facing: 1, walking: false, climbing: false };
      world.naraScale = 1.5;
      world.hoverId = 'lamp';
      // Park the mouse on the great lamp so its hand cursor and the
      // "Lampu Besar" label are painted into the shot.
      world.mouse.x = CFG.lampX;
      world.mouse.y = CFG.lampY - 11;
      W.say(world, 'Bahar', 'Badai makin dekat, Nara. Kapal itu butuh cahaya kita sebelum mencapai karang.');
    } else if (n === 2) {
      // The cabinet stands open; Nara holds the oil can; Bahar remembers.
      world.stage = stage.CABINET_OPEN;
      world.inventory.slots = ['oilCan', 'dryWick'];
      world.nara = { x: 292, y: CFG.groundY, facing: -1, walking: false, climbing: false };
      world.naraScale = 1.5;
      world.hoverId = 'cabinet';
      // Mouse on the upper-left of the brass cabinet: the hand cursor
      // sits on the cabinet and the label floats clear of Bahar.
      world.mouse.x = 150;
      world.mouse.y = 380;
      W.say(world, 'Bahar', 'Dua puluh tahun lalu lampu ini padam di malam yang sama. Aku masih ingat gelapnya.');
    } else if (n === 3) {
      // At the lamp: oil poured, the wick about to be fitted.
      world.stage = stage.OIL_POURED;
      world.inventory.slots = ['oilCan', 'dryWick'];
      // Stand clear left of the lamp room, so Nara is not half-hidden
      // behind its roof cap and does not read as a smudge on the lens.
      world.nara = { x: CFG.lampX - 115, y: CFG.lampPlatformY, facing: 1, walking: false, climbing: false };
      world.naraScale = 1.5;
      world.hoverId = 'lamp';
      world.selectedItem = 'dryWick';
      world.mouse.x = CFG.lampX;
      world.mouse.y = CFG.lampY - 11;
      W.say(world, 'Nara', 'Aku menahan napas… sumbu kering ini harus menyala sekarang, sebelum angin berubah.');
    } else if (n === 4) {
      // The ending: lamp burning, beam sweeping, ship safe, both keepers.
      world.stage = stage.LIT;
      world.ending = true;
      world.inventory.slots = ['emptyCan', 'litWick'];
      // The beam sweeps down-left across the sea, finding the ship.
      world.beamAngle = 1.96;
      // Both keepers together before the cottage, as the brief asks.
      world.nara = { x: 300, y: CFG.groundY, facing: 1, walking: false, climbing: false };
      world.naraScale = 1.5;
      world.hoverId = 'bahar';
      // Mouse on Old Bahar in the window: the talk bubble cursor and
      // the "Bahar Tua" label are painted into the shot.
      world.mouse.x = 350;
      world.mouse.y = 396;
      W.say(world, 'Bahar', 'Terima kasih, Nara. Mulai malam ini, mercusuar ini milikmu.');
    }
  }

  // In pose mode the clock never advances: the frame is frozen.
  function isPoseMode() {
    var m = /[?&]pose=([1-4])/.exec(window.location.search || '');
    return m ? Number(m[1]) : 0;
  }

  window.LanternShots = {
    applyPose: applyPose,
    isPoseMode: isPoseMode
  };
})();
