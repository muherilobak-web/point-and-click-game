// The Last Lantern — world state, hotspots and the puzzle chain.
// One job only: what is true about the world and what happens when the
// player acts. It draws nothing and knows nothing about the mouse.
(function () {
  'use strict';

  var CFG = window.LanternConfig;

  // Puzzle stages. The chain flows from the story, never from guessing:
  //   0  start: key + dry wick in hand, lamp dark, cabinet locked
  //   1  cabinet open: the key stays in the lock, oil can found
  //   2  oil poured into the great lamp
  //   3  wick fitted (transient: the lamp lights at once)
  //   4  ending: lamp burning, beam sweeping, ship safe
  var STAGES = { START: 0, CABINET_OPEN: 1, OIL_POURED: 2, LIT: 4 };

  // Hotspots, in the order Tab cycles through them.
  var HOTSPOTS = [
    {
      id: 'lamp',
      name: 'Lampu Besar',
      rect: { x: 1022, y: 62, w: 136, h: 118 },
      approach: { x: 1010, y: CFG.groundY },
      // Nara works the lamp from the left side of the lamp room, so the
      // great lens itself stays visible while she stands there.
      platform: { x: CFG.lampX - 78, y: CFG.lampPlatformY },
      verb: 'use'
    },
    {
      id: 'cabinet',
      name: 'Lemari Kuningan',
      rect: { x: CFG.doorX + 14, y: CFG.doorY + 30, w: 104, h: 150 },
      approach: { x: 268, y: CFG.groundY },
      verb: 'use'
    },
    {
      id: 'bahar',
      name: 'Bahar Tua',
      rect: { x: CFG.windowX - 6, y: CFG.windowY - 8, w: 128, h: 148 },
      approach: { x: 348, y: CFG.groundY },
      verb: 'talk'
    }
  ];

  function createWorld() {
    return {
      stage: STAGES.START,
      time: 0, // seconds since boot; frozen in screenshot poses
      paused: false,
      ending: false,
      nara: { x: 300, y: CFG.groundY, facing: 1, walking: false, climbing: false },
      // A walk the player asked for: {x, y, then} — `then` runs on arrival.
      walkTarget: null,
      pendingAction: null,
      muted: false,
      focusIndex: -1, // keyboard hotspot focus, -1 = none
      hoverId: null,
      selectedItem: null, // inventory id or null
      dialogue: [], // queued {speaker, text}
      dialogueShown: null, // the line currently in the box
      beamAngle: -0.5
    };
  }

  // --- dialogue helpers (the lines themselves live in dialogue.js) ---

  function say(world, speaker, text) {
    world.dialogue.push({ speaker: speaker, text: text });
    if (!world.dialogueShown) advanceDialogue(world);
  }

  function advanceDialogue(world) {
    world.dialogueShown = world.dialogue.length ? world.dialogue.shift() : null;
  }

  function dialogueBusy(world) {
    return world.dialogueShown !== null || world.dialogue.length > 0;
  }

  // --- the puzzle chain ---

  // What happens when the player uses `itemId` (or nothing) on a hotspot.
  // Returns true when the action consumed the turn (walked there / acted).
  function useOn(world, hotspotId, itemId) {
    var D = window.LanternDialogue;
    if (hotspotId === 'cabinet') {
      if (world.stage === STAGES.START) {
        if (itemId === 'brassKey') {
          world.stage = STAGES.CABINET_OPEN;
          window.LanternInventory.replace(world, 'brassKey', 'oilCan');
          say(world, 'Nara', 'Kunci berputar... terbuka! Kaleng minyak — masih penuh. Bahar pasti menyimpannya untuk malam seperti ini.');
          say(world, 'Bahar', 'Ah, kau menemukannya. Dua puluh tahun lalu lampu ini padam di malam yang sama. Aku masih ingat gelapnya.');
          window.LanternAudio.play('clink');
          return true;
        }
        if (itemId === 'dryWick') {
          say(world, 'Nara', 'Sumbu bukan kunci. Lemari ini butuh kuningan, bukan kapas.');
          return true;
        }
        if (itemId) {
          say(world, 'Nara', 'Benda ini tidak membuka lemari kuningan.');
          return true;
        }
        say(world, 'Nara', 'Lemari kuningan, terkunci. Gagangnya berbentuk jangkar — kunci pasti ada di suatu tempat.');
        return true;
      }
      say(world, 'Nara', 'Lemari sudah terbuka. Kunci kuningan itu tetap tertinggal di lubangnya, seperti penjaga kecil.');
      return true;
    }

    if (hotspotId === 'lamp') {
      if (world.stage === STAGES.START || world.stage === STAGES.CABINET_OPEN) {
        if (itemId === 'oilCan' && world.stage === STAGES.CABINET_OPEN) {
          world.stage = STAGES.OIL_POURED;
          say(world, 'Nara', 'Minyak mengalir ke tangki lampu... pelan-pelan. Jangan tumpah. Jangan tumpah.');
          window.LanternAudio.play('pour');
          return true;
        }
        if (itemId === 'dryWick') {
          say(world, 'Nara', 'Lampu kering kerontang — sumbu saja tidak cukup. Ia butuh minyak dulu.');
          return true;
        }
        if (itemId === 'brassKey') {
          say(world, 'Nara', 'Lampu ini tidak butuh kunci. Ia butuh minyak, sumbu, dan sedikit keberanian.');
          return true;
        }
        if (itemId === 'oilCan') {
          say(world, 'Nara', 'Tangki lampu masih kosong. Tuang dulu minyaknya, baru sumbu.');
          return true;
        }
        if (itemId) {
          say(world, 'Nara', 'Benda itu tidak ada gunanya di lampu besar.');
          return true;
        }
        say(world, 'Nara', 'Lensa besar itu gelap dan dingin. Sumbunya basah kuyup — badai masuk lewat celah atap.');
        return true;
      }
      if (world.stage === STAGES.OIL_POURED) {
        if (itemId === 'dryWick') {
          world.stage = STAGES.LIT;
          world.ending = true;
          window.LanternInventory.replace(world, 'dryWick', 'litWick');
          window.LanternInventory.replace(world, 'oilCan', 'emptyCan');
          say(world, 'Nara', 'Sumbu terpasang... sekarang. Nyala, kumohon...');
          say(world, 'Bahar', 'Terima kasih, Nara. Mulai malam ini, mercusuar ini milikmu.');
          window.LanternAudio.play('hum');
          window.LanternAudio.play('chime');
          return true;
        }
        if (itemId) {
          say(world, 'Nara', 'Minyak sudah ada di dalam. Yang kurang hanya sumbu kering itu.');
          return true;
        }
        say(world, 'Nara', 'Tangki sudah penuh minyak. Tinggal memasang sumbu cadangan yang kering.');
        return true;
      }
      // Stage LIT: the lamp burns.
      say(world, 'Nara', 'Cahaya itu menyapu laut, dan kapal itu aman. Malam terakhir ini... berhasil.');
      return true;
    }

    if (hotspotId === 'bahar') {
      if (itemId === 'oilCan') {
        say(world, 'Bahar', 'Ha! Jangan tuang minyak ke janggutku, Nak. Simpan untuk lampu.');
        return true;
      }
      if (itemId === 'dryWick') {
        say(world, 'Bahar', 'Sumbu yang bagus. Kering, ya? Bagus. Lampu tidak suka yang basah.');
        return true;
      }
      if (itemId === 'brassKey') {
        say(world, 'Bahar', 'Kunci itu membuka lemari kuningan di pondok. Di dalamnya ada yang kau butuhkan.');
        return true;
      }
      if (itemId) {
        say(world, 'Bahar', 'Bukan itu yang kita butuhkan malam ini, Nak.');
        return true;
      }
      D.talkToBahar(world);
      return true;
    }
    return false;
  }

  // Ask Nara to walk somewhere, then run `after` on arrival.
  function walkTo(world, point, after) {
    world.walkTarget = { x: point.x, y: point.y };
    world.pendingAction = after || null;
  }

  // One simulation step (dt in seconds). Moves Nara, advances the beam.
  function step(world, dt) {
    if (world.paused) return;
    world.time += dt;
    var nara = world.nara;
    if (world.walkTarget) {
      var t = world.walkTarget;
      var dx = t.x - nara.x;
      var dy = t.y - nara.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var speed = (t.y < CFG.groundY - 10) ? CFG.climbSpeed : CFG.walkSpeed;
      if (dist < 4) {
        nara.x = t.x;
        nara.y = t.y;
        nara.walking = false;
        nara.climbing = false;
        world.walkTarget = null;
        var after = world.pendingAction;
        world.pendingAction = null;
        if (after) after();
      } else {
        var stepLen = Math.min(dist, speed * dt);
        nara.x += (dx / dist) * stepLen;
        nara.y += (dy / dist) * stepLen;
        nara.facing = dx !== 0 ? (dx > 0 ? 1 : -1) : nara.facing;
        nara.walking = Math.abs(dx) > 2;
        nara.climbing = Math.abs(dy) > 2 && Math.abs(dx) <= 2;
      }
    } else {
      nara.walking = false;
      nara.climbing = false;
    }
    if (world.ending) {
      world.beamAngle += dt * 0.35;
    }
  }

  function hotspotAt(world, x, y) {
    for (var i = 0; i < HOTSPOTS.length; i++) {
      var r = HOTSPOTS[i].rect;
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return HOTSPOTS[i];
    }
    return null;
  }

  function hotspotById(id) {
    for (var i = 0; i < HOTSPOTS.length; i++) {
      if (HOTSPOTS[i].id === id) return HOTSPOTS[i];
    }
    return null;
  }

  window.LanternWorld = {
    STAGES: STAGES,
    HOTSPOTS: HOTSPOTS,
    createWorld: createWorld,
    say: say,
    advanceDialogue: advanceDialogue,
    dialogueBusy: dialogueBusy,
    useOn: useOn,
    walkTo: walkTo,
    step: step,
    hotspotAt: hotspotAt,
    hotspotById: hotspotById
  };
})();
