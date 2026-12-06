// The Last Lantern — everything the player sees, painted on one canvas.
// One job only: drawing. It never changes the world; it reads the state
// and paints the dusk, the cottage, the lighthouse, Nara, Bahar, the sea,
// the ship, the dialogue box, the inventory strip and the cursor.
(function () {
  'use strict';

  var CFG = window.LanternConfig;
  var C = CFG.colors;
  var W = window.LanternWorld;

  // Deterministic pseudo-random from the fixed seed: the same frame,
  // the same waves and rain, every time.
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rng = mulberry32(CFG.seed);
  var waveSeeds = [];
  for (var i = 0; i < 26; i++) waveSeeds.push(rng());
  var rainSeeds = [];
  for (var j = 0; j < 60; j++) rainSeeds.push({ x: rng(), y: rng(), l: 0.5 + rng() });

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky(ctx, world) {
    var g = ctx.createLinearGradient(0, 0, 0, CFG.skyBottom);
    g.addColorStop(0, C.skyTop);
    g.addColorStop(0.55, C.skyMid);
    g.addColorStop(0.85, C.skyLow);
    g.addColorStop(1, C.horizonGlow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CFG.width, CFG.skyBottom);
    // A few early stars, fixed by the seed.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    for (var s = 0; s < 26; s++) {
      var sx = waveSeeds[s] * CFG.width;
      var sy = (s % 9) * 22 + 14;
      ctx.fillRect(sx, sy, 2, 2);
    }
    // Low sun gone, last glow on the horizon.
    ctx.fillStyle = 'rgba(232, 163, 92, 0.35)';
    ctx.beginPath();
    ctx.ellipse(640, CFG.skyBottom - 6, 420, 26, 0, Math.PI, 0);
    ctx.fill();
  }

  function drawSea(ctx, world) {
    var g = ctx.createLinearGradient(0, CFG.skyBottom, 0, CFG.seaBottom);
    g.addColorStop(0, C.seaLight);
    g.addColorStop(1, C.seaDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, CFG.skyBottom, CFG.width, CFG.seaBottom - CFG.skyBottom);
    // Slow waves, positions from the seed, phase from the clock.
    ctx.strokeStyle = 'rgba(180, 210, 235, 0.28)';
    ctx.lineWidth = 2;
    for (var w = 0; w < 10; w++) {
      var wy = CFG.skyBottom + 12 + w * 9;
      var phase = world.time * (0.4 + (w % 3) * 0.15) + waveSeeds[w] * 6.28;
      ctx.beginPath();
      for (var x = 0; x <= CFG.width; x += 24) {
        var yy = wy + Math.sin(x * 0.02 + phase) * 3;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }

  function drawShip(ctx, world) {
    var sx = CFG.shipXByStage[world.stage];
    var sy = CFG.shipY;
    var bob = Math.sin(world.time * 0.9) * 3;
    ctx.save();
    ctx.translate(sx, sy + bob);
    ctx.fillStyle = '#1a2233';
    ctx.beginPath();
    ctx.moveTo(-46, 0);
    ctx.lineTo(46, 0);
    ctx.lineTo(34, 16);
    ctx.lineTo(-34, 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1a2233';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -44);
    ctx.stroke();
    ctx.fillStyle = '#d8d2c2';
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.lineTo(30, -12);
    ctx.lineTo(0, -12);
    ctx.closePath();
    ctx.fill();
    // Its own small lantern, looking for ours.
    ctx.fillStyle = C.windowWarm;
    ctx.beginPath();
    ctx.arc(0, -48, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCliff(ctx) {
    var g = ctx.createLinearGradient(0, CFG.groundTop, 0, CFG.panelTop);
    g.addColorStop(0, C.cliffLight);
    g.addColorStop(1, C.cliffDark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, CFG.groundTop + 26);
    ctx.quadraticCurveTo(320, CFG.groundTop - 6, 640, CFG.groundTop + 14);
    ctx.quadraticCurveTo(980, CFG.groundTop + 30, CFG.width, CFG.groundTop + 8);
    ctx.lineTo(CFG.width, CFG.panelTop);
    ctx.lineTo(0, CFG.panelTop);
    ctx.closePath();
    ctx.fill();
    // Grass tufts and stones, fixed by the seed.
    ctx.fillStyle = 'rgba(20, 30, 44, 0.6)';
    for (var s = 0; s < 14; s++) {
      var gx = waveSeeds[10 + s] * CFG.width;
      var gy = CFG.groundTop + 34 + (s % 4) * 12;
      ctx.fillRect(gx, gy, 3, 8);
      ctx.fillRect(gx + 4, gy + 2, 3, 6);
    }
  }

  function drawCottage(ctx, world) {
    var x = CFG.cottageX, y = CFG.cottageY, w = CFG.cottageW, h = CFG.cottageH;
    // Walls and roof.
    ctx.fillStyle = C.cottageWall;
    ctx.fillRect(x, y + 60, w, h - 60);
    ctx.fillStyle = C.cottageRoof;
    ctx.beginPath();
    ctx.moveTo(x - 18, y + 66);
    ctx.lineTo(x + w / 2, y - 6);
    ctx.lineTo(x + w + 18, y + 66);
    ctx.closePath();
    ctx.fill();
    // Chimney with a thin thread of smoke.
    ctx.fillStyle = '#3a3230';
    ctx.fillRect(x + w - 78, y - 34, 30, 52);
    ctx.strokeStyle = 'rgba(220, 220, 220, 0.35)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + w - 62, y - 36);
    ctx.quadraticCurveTo(x + w - 46, y - 70, x + w - 58 + Math.sin(world.time * 0.7) * 8, y - 96);
    ctx.stroke();
    // Open door: warm interior, the brass cabinet inside.
    var dx = CFG.doorX, dy = CFG.doorY, dw = CFG.doorW, dh = CFG.doorH;
    ctx.fillStyle = '#241a12';
    ctx.fillRect(dx, dy, dw, dh);
    ctx.fillStyle = 'rgba(247, 182, 74, 0.16)';
    ctx.fillRect(dx, dy, dw, dh);
    // The brass cabinet, locked or open. It is furniture, not the door:
    // a brass cornice on top, short feet below, and a thick brass frame
    // set it apart from the doorway it stands in.
    var cx = dx + 16, cy = dy + 34, cw = 100, ch = 146;
    ctx.fillStyle = '#6d5a1e';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = C.brass;
    ctx.lineWidth = 5;
    ctx.strokeRect(cx, cy, cw, ch);
    ctx.strokeStyle = C.brassDark;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx + 5, cy + 5, cw - 10, ch - 10);
    // Cornice and feet: the silhouette of a cupboard.
    ctx.fillStyle = C.brass;
    ctx.fillRect(cx - 6, cy - 8, cw + 12, 10);
    ctx.fillStyle = C.brassDark;
    ctx.fillRect(cx + 8, cy + ch, 10, 8);
    ctx.fillRect(cx + cw - 18, cy + ch, 10, 8);
    ctx.beginPath();
    ctx.moveTo(cx + cw / 2, cy);
    ctx.lineTo(cx + cw / 2, cy + ch);
    ctx.stroke();
    if (world.stage === W.STAGES.START) {
      // Locked: a big anchor handle and the keyhole below it.
      var ax = cx + cw / 2, ay = cy + ch / 2;
      ctx.strokeStyle = C.brass;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ax, ay - 8, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ax, ay + 5);
      ctx.lineTo(ax, ay + 34);
      ctx.moveTo(ax - 12, ay - 2);
      ctx.lineTo(ax + 12, ay - 2);
      ctx.moveTo(ax - 12, ay + 34);
      ctx.quadraticCurveTo(ax - 12, ay + 44, ax - 2, ay + 40);
      ctx.moveTo(ax + 12, ay + 34);
      ctx.quadraticCurveTo(ax + 12, ay + 44, ax + 2, ay + 40);
      ctx.stroke();
      ctx.fillStyle = '#241a12';
      ctx.beginPath();
      ctx.arc(ax, ay + 52, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Open: doors swung out, the key left in the lock.
      ctx.fillStyle = '#8a6d1c';
      ctx.fillRect(cx - 26, cy + 8, 24, ch - 16);
      ctx.fillRect(cx + cw + 2, cy + 8, 24, ch - 16);
      ctx.fillStyle = '#1c1408';
      ctx.fillRect(cx + 6, cy + 6, cw - 12, ch - 12);
      // Shelves inside, so the dark opening reads as a cupboard.
      ctx.strokeStyle = '#8a6d1c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + 6, cy + 52);
      ctx.lineTo(cx + cw - 6, cy + 52);
      ctx.moveTo(cx + 6, cy + 98);
      ctx.lineTo(cx + cw - 6, cy + 98);
      ctx.stroke();
      ctx.fillStyle = C.brass;
      ctx.fillRect(cx + cw / 2 - 4, cy + ch / 2, 8, 16);
      // The oil can, still on the shelf until Nara takes it — drawn
      // in her hand instead once the cabinet is open.
    }
    // Window with Bahar inside, by the fire.
    var wx = CFG.windowX, wy = CFG.windowY, ww = CFG.windowW, wh = CFG.windowH;
    ctx.fillStyle = '#241a12';
    ctx.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
    var wg = ctx.createLinearGradient(0, wy, 0, wy + wh);
    wg.addColorStop(0, C.windowWarm);
    wg.addColorStop(1, C.fireWarm);
    ctx.fillStyle = wg;
    ctx.fillRect(wx, wy, ww, wh);
    ctx.strokeStyle = '#241a12';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh / 2);
    ctx.lineTo(wx + ww, wy + wh / 2);
    ctx.stroke();
    drawBahar(ctx, wx + ww / 2, wy + wh - 8, 1.0, world);
    // Fireplace glow under the window.
    ctx.fillStyle = 'rgba(255, 154, 60, 0.25)';
    ctx.beginPath();
    ctx.ellipse(wx + ww / 2, wy + wh + 14, 44, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBahar(ctx, x, y, scale, world) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // Seated old keeper: wool hat, white beard, brown coat.
    ctx.fillStyle = C.baharCoat;
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.quadraticCurveTo(-34, -52, -12, -56);
    ctx.lineTo(12, -56);
    ctx.quadraticCurveTo(34, -52, 30, 0);
    ctx.closePath();
    ctx.fill();
    // Beard.
    ctx.fillStyle = C.baharBeard;
    ctx.beginPath();
    ctx.moveTo(-16, -38);
    ctx.quadraticCurveTo(0, -18, 16, -38);
    ctx.quadraticCurveTo(10, -8, 0, -4);
    ctx.quadraticCurveTo(-10, -8, -16, -38);
    ctx.closePath();
    ctx.fill();
    // Face and hat.
    ctx.fillStyle = C.naraSkin;
    ctx.beginPath();
    ctx.arc(0, -46, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a5c3e';
    ctx.beginPath();
    ctx.arc(0, -54, 16, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-16, -58, 32, 6);
    // Eyes, half-closed and kind.
    ctx.fillStyle = '#241a12';
    ctx.fillRect(-9, -48, 4, 2);
    ctx.fillRect(5, -48, 4, 2);
    ctx.restore();
  }

  function drawLighthouse(ctx, world) {
    var bx = CFG.towerBaseX;
    // Tower: pale stone, tapering, with a spiral stair hint.
    var g = ctx.createLinearGradient(bx - 70, 0, bx + 70, 0);
    g.addColorStop(0, '#8d8578');
    g.addColorStop(0.5, '#cfc4ae');
    g.addColorStop(1, '#8d8578');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - 62, CFG.panelTop);
    ctx.lineTo(bx - 34, CFG.towerTopY);
    ctx.lineTo(bx + 34, CFG.towerTopY);
    ctx.lineTo(bx + 62, CFG.panelTop);
    ctx.closePath();
    ctx.fill();
    // Red bands, the keeper's mark.
    ctx.fillStyle = '#8e3b2f';
    ctx.fillRect(bx - 52, 340, 104, 26);
    ctx.fillRect(bx - 44, 250, 88, 22);
    // Small round windows up the stair.
    ctx.fillStyle = '#2c3444';
    [470, 390, 310].forEach(function (wy, i) {
      ctx.beginPath();
      ctx.arc(bx + (i % 2 === 0 ? -14 : 14), wy, 7, 0, Math.PI * 2);
      ctx.fill();
    });
    // Lamp room: iron, glass, and the great lens.
    ctx.fillStyle = '#2c3444';
    ctx.fillRect(bx - 68, CFG.lampY - 62, 136, 18);
    ctx.fillRect(bx - 58, CFG.lampY + 44, 116, 14);
    var lit = world.stage >= W.STAGES.LIT;
    var glass = ctx.createRadialGradient(bx, CFG.lampY, 4, bx, CFG.lampY, 46);
    if (lit) {
      glass.addColorStop(0, '#fff6cf');
      glass.addColorStop(0.6, C.lampGlassLit);
      glass.addColorStop(1, '#e8a35c');
    } else {
      glass.addColorStop(0, '#5a6a8a');
      glass.addColorStop(1, C.lampGlassDark);
    }
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(bx, CFG.lampY, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c2230';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 42, CFG.lampY);
    ctx.lineTo(bx + 42, CFG.lampY);
    ctx.moveTo(bx, CFG.lampY - 42);
    ctx.lineTo(bx, CFG.lampY + 42);
    ctx.stroke();
    // Roof cap.
    ctx.fillStyle = '#2c3444';
    ctx.beginPath();
    ctx.moveTo(bx - 62, CFG.lampY - 62);
    ctx.lineTo(bx, CFG.lampY - 92);
    ctx.lineTo(bx + 62, CFG.lampY - 62);
    ctx.closePath();
    ctx.fill();
    // The beam, only once the lamp burns: it sweeps the sea.
    if (lit) {
      ctx.save();
      ctx.translate(bx, CFG.lampY);
      ctx.rotate(world.beamAngle);
      var bg = ctx.createLinearGradient(0, 0, 700, 0);
      bg.addColorStop(0, C.beam);
      bg.addColorStop(1, 'rgba(255, 226, 140, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(700, -90);
      ctx.lineTo(700, 90);
      ctx.lineTo(0, 26);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // Warm halo over the whole scene.
      var halo = ctx.createRadialGradient(bx, CFG.lampY, 20, bx, CFG.lampY, 420);
      halo.addColorStop(0, 'rgba(255, 220, 130, 0.22)');
      halo.addColorStop(1, 'rgba(255, 220, 130, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, CFG.width, CFG.panelTop);
    }
  }

  function drawNara(ctx, world) {
    var nara = world.nara;
    var bob = nara.walking ? Math.abs(Math.sin(world.time * 9)) * 4 : Math.sin(world.time * 1.4) * 1.5;
    var sway = Math.sin(world.time * 1.1) * 3; // the red scarf flutters
    // Screenshot poses enlarge Nara so her red scarf still reads when
    // the frame is shrunk; gameplay leaves the scale at 1. The origin
    // stays at her feet, so she never floats or sinks.
    var scale = world.naraScale || 1;
    ctx.save();
    ctx.translate(nara.x, nara.y - bob);
    ctx.scale(nara.facing * scale, scale);
    // Long coat.
    ctx.fillStyle = C.naraCoat;
    ctx.beginPath();
    ctx.moveTo(-13, -52);
    ctx.lineTo(13, -52);
    ctx.lineTo(17, 0);
    ctx.lineTo(-17, 0);
    ctx.closePath();
    ctx.fill();
    // Legs, stepping when walking.
    ctx.strokeStyle = '#1c2c44';
    ctx.lineWidth = 6;
    var legSwing = nara.walking ? Math.sin(world.time * 9) * 8 : 0;
    ctx.beginPath();
    ctx.moveTo(-5, -4);
    ctx.lineTo(-5 + legSwing, 0);
    ctx.moveTo(5, -4);
    ctx.lineTo(5 - legSwing, 0);
    ctx.stroke();
    // Head and hair.
    ctx.fillStyle = C.naraSkin;
    ctx.beginPath();
    ctx.arc(0, -62, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2c22';
    ctx.beginPath();
    ctx.arc(0, -64, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-11, -66, 5, 14);
    // Red scarf, the accent the eye finds first.
    ctx.strokeStyle = C.naraScarf;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-8, -52);
    ctx.quadraticCurveTo(-22, -48 + sway, -30 - Math.abs(sway), -44 + sway);
    ctx.stroke();
    ctx.fillStyle = C.naraScarf;
    ctx.fillRect(-10, -56, 20, 6);
    // Her small hand lantern, swaying as she walks.
    var lx = 20;
    var ly = -30 + Math.sin(world.time * 2.2) * 3;
    ctx.strokeStyle = '#2c2c22';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -44);
    ctx.lineTo(lx, ly - 8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(247, 182, 74, 0.9)';
    ctx.beginPath();
    ctx.arc(lx, ly, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c2c22';
    ctx.stroke();
    // When the cabinet is open she carries the oil can.
    if (world.stage >= W.STAGES.CABINET_OPEN && world.stage < W.STAGES.LIT) {
      window.LanternInventory.drawIcon(ctx, 'oilCan', -24, -30, 26);
    }
    ctx.restore();
  }

  function drawRain(ctx, world) {
    ctx.strokeStyle = 'rgba(190, 210, 240, 0.25)';
    ctx.lineWidth = 1;
    for (var i = 0; i < rainSeeds.length; i++) {
      var r = rainSeeds[i];
      var speed = 420 * r.l;
      var y = ((r.y * CFG.panelTop + world.time * speed) % CFG.panelTop);
      var x = (r.x * CFG.width + world.time * 60) % CFG.width;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 12 * r.l);
      ctx.stroke();
    }
  }

  function drawHotspotGlow(ctx, world) {
    if (!world.hoverId) return;
    var hs = W.hotspotById(world.hoverId);
    if (!hs) return;
    ctx.save();
    ctx.strokeStyle = CFG.colors.hotspotGlow;
    ctx.lineWidth = 3;
    ctx.shadowColor = C.windowWarm;
    ctx.shadowBlur = 18;
    var r = hs.rect;
    roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10);
    ctx.stroke();
    ctx.restore();
    if (world.focusIndex >= 0) {
      ctx.save();
      ctx.strokeStyle = C.hotspotFocus;
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      roundRect(ctx, r.x - 8, r.y - 8, r.w + 16, r.h + 16, 12);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPanel(ctx, world) {
    // Bottom panel: dialogue on the left, inventory on the right.
    ctx.fillStyle = C.panel;
    ctx.fillRect(0, CFG.panelTop, CFG.width, CFG.height - CFG.panelTop);
    ctx.fillStyle = C.panelEdge;
    ctx.fillRect(0, CFG.panelTop, CFG.width, 2);
    // Dialogue box.
    ctx.fillStyle = '#1a2233';
    roundRect(ctx, CFG.dialogueX, CFG.dialogueY, CFG.dialogueW, CFG.dialogueH, 10);
    ctx.fill();
    ctx.strokeStyle = C.panelEdge;
    ctx.lineWidth = 1;
    roundRect(ctx, CFG.dialogueX, CFG.dialogueY, CFG.dialogueW, CFG.dialogueH, 10);
    ctx.stroke();
    var line = world.dialogueShown;
    if (line) {
      ctx.fillStyle = C.speakerText;
      ctx.font = CFG.fontSpeaker;
      ctx.fillText(line.speaker, CFG.dialogueX + 16, CFG.dialogueY + 24);
      ctx.fillStyle = C.dialogueText;
      ctx.font = CFG.fontDialogue;
      wrapText(ctx, line.text, CFG.dialogueX + 16, CFG.dialogueY + 54, CFG.dialogueW - 32, 26);
      if (world.dialogue.length > 0) {
        ctx.fillStyle = C.hintText;
        ctx.font = CFG.fontHint;
        ctx.fillText('Spasi / klik — lanjut', CFG.dialogueX + CFG.dialogueW - 150, CFG.dialogueY + CFG.dialogueH - 10);
      }
    } else {
      ctx.fillStyle = C.hintText;
      ctx.font = CFG.fontHint;
      ctx.fillText('Klik lantai untuk berjalan. Klik lampu, lemari, atau Bahar untuk berinteraksi. Tab untuk memilih hotspot.', CFG.dialogueX + 16, CFG.dialogueY + 54);
    }
    // Inventory strip: always two objects, named beneath. The header
    // sits a few pixels lower than the panel edge so its capitals are
    // never clipped by the edge line.
    ctx.fillStyle = C.hintText;
    ctx.font = CFG.fontHint;
    ctx.fillText('TAS NARA', CFG.inventoryX, CFG.panelTop + 22);
    for (var i = 0; i < world.inventory.slots.length; i++) {
      var id = world.inventory.slots[i];
      var sx = CFG.inventoryX + i * (CFG.inventorySlot + CFG.inventoryGap);
      var sy = CFG.panelTop + 26;
      ctx.fillStyle = C.inventorySlot;
      roundRect(ctx, sx, sy, CFG.inventorySlot, CFG.inventorySlot, 8);
      ctx.fill();
      ctx.strokeStyle = world.selectedItem === id ? C.selectedEdge : C.inventorySlotEdge;
      ctx.lineWidth = world.selectedItem === id ? 3 : 1;
      roundRect(ctx, sx, sy, CFG.inventorySlot, CFG.inventorySlot, 8);
      ctx.stroke();
      window.LanternInventory.drawIcon(ctx, id, sx + CFG.inventorySlot / 2, sy + CFG.inventorySlot / 2, 44);
      var item = window.LanternInventory.item(id);
      ctx.fillStyle = world.selectedItem === id ? C.selectedEdge : C.dialogueText;
      ctx.font = '11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.name, sx + CFG.inventorySlot / 2, sy + CFG.inventorySlot + 15);
      ctx.textAlign = 'left';
    }
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    var words = text.split(' ');
    var line = '';
    var yy = y;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, yy);
        line = words[i];
        yy += lineHeight;
      } else {
        line = test;
      }
    }
    ctx.fillText(line, x, yy);
  }

  function drawCursor(ctx, world) {
    var m = world.mouse;
    if (!m || m.x < 0) return;
    var shape = window.LanternInput.cursorFor(world, m.x, m.y);
    if (shape === 'default') return;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.strokeStyle = '#ffe9a8';
    ctx.fillStyle = 'rgba(20, 26, 38, 0.9)';
    ctx.lineWidth = 2;
    if (shape === 'hand') {
      // A pointing hand: simple mitten + finger.
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -14);
      ctx.quadraticCurveTo(0, -20, 5, -20);
      ctx.lineTo(5, -8);
      ctx.lineTo(12, -8);
      ctx.quadraticCurveTo(16, -4, 12, 0);
      ctx.lineTo(10, 10);
      ctx.quadraticCurveTo(8, 16, 2, 16);
      ctx.lineTo(-2, 16);
      ctx.quadraticCurveTo(-8, 14, -8, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (shape === 'bubble') {
      roundRect(ctx, -2, -22, 24, 16, 8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(4, -6);
      ctx.lineTo(0, 0);
      ctx.lineTo(10, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(3, -17, 3, 3);
      ctx.fillRect(9, -17, 3, 3);
      ctx.fillRect(15, -17, 3, 3);
    } else if (shape === 'boot') {
      ctx.beginPath();
      ctx.moveTo(-8, 4);
      ctx.lineTo(-8, -8);
      ctx.quadraticCurveTo(-8, -12, -2, -12);
      ctx.lineTo(8, -12);
      ctx.quadraticCurveTo(12, -12, 12, -6);
      ctx.lineTo(12, 0);
      ctx.lineTo(14, 4);
      ctx.lineTo(-8, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    // Hotspot name label, floating above the cursor.
    var label = window.LanternInput.hotspotLabel(world, m.x, m.y);
    if (label) {
      ctx.font = CFG.fontLabel;
      var tw = ctx.measureText(label).width;
      ctx.fillStyle = C.labelBg;
      roundRect(ctx, m.x + 14, m.y - 34, tw + 16, 24, 6);
      ctx.fill();
      ctx.fillStyle = C.labelText;
      ctx.fillText(label, m.x + 22, m.y - 17);
    }
  }

  function drawEnding(ctx, world) {
    if (!world.ending) return;
    ctx.save();
    // Lighter than before, and the text sits higher, so the ship on the
    // sea and both keepers stay visible through the ending card.
    ctx.fillStyle = 'rgba(10, 16, 30, 0.38)';
    ctx.fillRect(0, 0, CFG.width, CFG.panelTop);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = CFG.fontTitle;
    ctx.textAlign = 'center';
    ctx.fillText('Lentera Terakhir — Cahaya Menyala', CFG.width / 2, 222);
    ctx.font = CFG.fontDialogue;
    ctx.fillStyle = C.dialogueText;
    ctx.fillText(window.LanternDialogue.ENDING_LINE, CFG.width / 2, 264);
    ctx.font = CFG.fontHint;
    ctx.fillStyle = C.hintText;
    ctx.fillText('Nara dan Bahar menjaga mercusuar bersama — terima kasih sudah bermain.', CFG.width / 2, 296);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function drawPaused(ctx, world) {
    if (!world.paused) return;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 14, 24, 0.7)';
    ctx.fillRect(0, 0, CFG.width, CFG.height);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = CFG.fontTitle;
    ctx.textAlign = 'center';
    ctx.fillText('Jeda', CFG.width / 2, CFG.height / 2 - 10);
    ctx.font = CFG.fontDialogue;
    ctx.fillStyle = C.dialogueText;
    ctx.fillText('Tekan Esc untuk melanjutkan perjalanan Nara.', CFG.width / 2, CFG.height / 2 + 32);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function render(ctx, world) {
    ctx.clearRect(0, 0, CFG.width, CFG.height);
    drawSky(ctx, world);
    drawSea(ctx, world);
    drawShip(ctx, world);
    drawCliff(ctx);
    drawCottage(ctx, world);
    drawLighthouse(ctx, world);
    drawNara(ctx, world);
    drawRain(ctx, world);
    drawHotspotGlow(ctx, world);
    drawPanel(ctx, world);
    drawEnding(ctx, world);
    drawPaused(ctx, world);
    drawCursor(ctx, world);
  }

  window.LanternRender = { render: render, mulberry32: mulberry32 };
})();
