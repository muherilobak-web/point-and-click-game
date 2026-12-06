// The Last Lantern — boot and the main loop.
// One job only: start the world, run the clock, and paint each frame.
// Everything else (state, words, input, sound, drawing) lives elsewhere.
(function () {
  'use strict';

  var CFG = window.LanternConfig;

  function boot() {
    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');
    canvas.width = CFG.width;
    canvas.height = CFG.height;

    var world = window.LanternWorld.createWorld();
    world.inventory = window.LanternInventory.createInventory();
    world.mouse = { x: -100, y: -100 };

    // Opening lines, queued before the first frame.
    window.LanternDialogue.openingLines().forEach(function (line) {
      window.LanternWorld.say(world, line.speaker, line.text);
    });

    window.LanternInput.attach(canvas, world, {});

    // Screenshot poses freeze the world in one of four fixed scenes.
    var pose = window.LanternShots.isPoseMode();
    window.__lanternWorld = world;
    if (pose) {
      window.LanternShots.applyPose(world, pose);
      window.LanternRender.render(ctx, world);
      window.__lanternReady = true;
      return;
    }

    var last = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      window.LanternWorld.step(world, dt);
      window.LanternRender.render(ctx, world);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    window.__lanternReady = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
