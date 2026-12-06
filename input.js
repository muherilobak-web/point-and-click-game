// The Last Lantern — mouse, keyboard and the cursor.
// One job only: turn gestures into game actions and tell the player, via
// the cursor and a label, what a click will do before they click.
(function () {
  'use strict';

  var CFG = window.LanternConfig;
  var W = window.LanternWorld;

  // Cursor shapes, drawn by render.js at the mouse position:
  //   eye    — look / examine,   hand   — use / take,
  //   bubble — talk to Bahar,    boot   — walk here.
  function cursorFor(world, x, y) {
    var hs = W.hotspotAt(world, x, y);
    if (hs) {
      if (hs.id === 'bahar') return 'bubble';
      return 'hand';
    }
    var slot = window.LanternInventory.slotAt(world, x, y);
    if (slot) return 'hand';
    if (y < CFG.panelTop) return 'boot';
    return 'default';
  }

  function hotspotLabel(world, x, y) {
    var hs = W.hotspotAt(world, x, y);
    return hs ? hs.name : null;
  }

  // Convert a page event to canvas coordinates (the canvas is scaled to
  // fit the window, so the mapping is not 1:1).
  function toCanvas(canvas, evt) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (evt.clientX - rect.left) * (CFG.width / rect.width),
      y: (evt.clientY - rect.top) * (CFG.height / rect.height)
    };
  }

  // What a click on a hotspot means: walk there first, act on arrival.
  function clickHotspot(world, hs) {
    var item = world.selectedItem;
    var approach = hs.approach;
    // Walking to the lamp means climbing to its platform; the other
    // hotspots are reached from the cliff path.
    if (hs.id === 'lamp') {
      W.walkTo(world, { x: approach.x, y: CFG.groundY }, function () {
        W.walkTo(world, hs.platform, function () {
          W.useOn(world, hs.id, item);
          world.selectedItem = null;
        });
      });
    } else {
      W.walkTo(world, approach, function () {
        W.useOn(world, hs.id, item);
        world.selectedItem = null;
      });
    }
  }

  function attach(canvas, world, hooks) {
    var mouse = { x: -100, y: -100 };

    canvas.addEventListener('mousemove', function (evt) {
      var p = toCanvas(canvas, evt);
      mouse.x = p.x;
      mouse.y = p.y;
      world.hoverId = null;
      var hs = W.hotspotAt(world, p.x, p.y);
      if (hs) world.hoverId = hs.id;
      world.mouse = mouse;
    });

    canvas.addEventListener('click', function (evt) {
      window.LanternAudio.resume();
      var p = toCanvas(canvas, evt);
      if (W.dialogueBusy(world)) {
        W.advanceDialogue(world);
        return;
      }
      var slot = window.LanternInventory.slotAt(world, p.x, p.y);
      if (slot) {
        world.selectedItem = world.selectedItem === slot.id ? null : slot.id;
        return;
      }
      var hs = W.hotspotAt(world, p.x, p.y);
      if (hs) {
        clickHotspot(world, hs);
        return;
      }
      if (p.y < CFG.panelTop) {
        W.walkTo(world, { x: Math.max(40, Math.min(CFG.width - 40, p.x)), y: CFG.groundY }, null);
        window.LanternAudio.play('step');
      }
    });

    window.addEventListener('keydown', function (evt) {
      if (evt.key === ' ') {
        evt.preventDefault();
        if (W.dialogueBusy(world)) W.advanceDialogue(world);
        return;
      }
      if (evt.key === 'Escape') {
        world.paused = !world.paused;
        if (hooks && hooks.onPause) hooks.onPause(world.paused);
        return;
      }
      if (evt.key === 'Tab') {
        evt.preventDefault();
        world.focusIndex = (world.focusIndex + 1) % W.HOTSPOTS.length;
        world.hoverId = W.HOTSPOTS[world.focusIndex].id;
        return;
      }
      if (evt.key === 'Enter') {
        var idx = world.focusIndex >= 0 ? world.focusIndex : 0;
        clickHotspot(world, W.HOTSPOTS[idx]);
        return;
      }
      if (evt.key === '1' || evt.key === '2') {
        var n = Number(evt.key) - 1;
        var id = world.inventory.slots[n];
        if (id) world.selectedItem = world.selectedItem === id ? null : id;
        return;
      }
      if (evt.key === 'm' || evt.key === 'M') {
        var m = !window.LanternAudio.isMuted();
        window.LanternAudio.setMuted(m);
        world.muted = m;
      }
    });

    world.mouse = mouse;
    return { cursorFor: cursorFor, hotspotLabel: hotspotLabel };
  }

  window.LanternInput = {
    attach: attach,
    cursorFor: cursorFor,
    hotspotLabel: hotspotLabel,
    toCanvas: toCanvas
  };
})();
