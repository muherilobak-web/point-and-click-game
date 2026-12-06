// The Last Lantern — the two-slot inventory.
// One job only: what Nara carries, what each thing is called, and how
// the strip changes as the puzzle chain moves. Always exactly two slots.
(function () {
  'use strict';

  // Item catalogue: id, display name, and a short line for the tooltip.
  var ITEMS = {
    brassKey: { name: 'Kunci Kuningan', hint: 'Membuka lemari kuningan di pondok.' },
    dryWick: { name: 'Sumbu Cadangan', hint: 'Kering — siap dipasang di lampu besar.' },
    oilCan: { name: 'Kaleng Minyak', hint: 'Minyak lampu, masih penuh.' },
    emptyCan: { name: 'Kaleng Kosong', hint: 'Minyaknya sudah di dalam lampu.' },
    litWick: { name: 'Sumbu Menyala', hint: 'Kenang-kenangan malam terakhir ini.' }
  };

  // The strip starts with the brass key and the dry spare wick.
  function createInventory() {
    return { slots: ['brassKey', 'dryWick'] };
  }

  function item(id) {
    return ITEMS[id] || null;
  }

  // The one-line hint shown for a carried item (its story, in short).
  function hint(id) {
    var it = ITEMS[id];
    return it ? it.hint : '';
  }

  // Swap one carried item for another (the key stays in the lock; the
  // oil can takes its place; the spent wick becomes a keepsake).
  function replace(world, oldId, newId) {
    var inv = world.inventory;
    for (var i = 0; i < inv.slots.length; i++) {
      if (inv.slots[i] === oldId) {
        inv.slots[i] = newId;
        return true;
      }
    }
    return false;
  }

  function has(world, id) {
    return world.inventory.slots.indexOf(id) !== -1;
  }

  function slotAt(world, x, y) {
    var CFG = window.LanternConfig;
    var slotY = CFG.panelTop + 26;
    var slotH = CFG.inventorySlot;
    for (var i = 0; i < world.inventory.slots.length; i++) {
      var sx = CFG.inventoryX + i * (CFG.inventorySlot + CFG.inventoryGap);
      if (x >= sx && x <= sx + slotH && y >= slotY && y <= slotY + slotH) {
        return { index: i, id: world.inventory.slots[i] };
      }
    }
    return null;
  }

  // Small vector icons, drawn on the canvas — no image files anywhere.
  function drawIcon(ctx, id, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineWidth = Math.max(2, s * 0.06);
    if (id === 'brassKey') {
      ctx.strokeStyle = '#c9a227';
      ctx.fillStyle = '#c9a227';
      ctx.beginPath();
      ctx.arc(-s * 0.18, -s * 0.12, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.02, -s * 0.02);
      ctx.lineTo(s * 0.34, s * 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.2, s * 0.16);
      ctx.lineTo(s * 0.3, s * 0.06);
      ctx.moveTo(s * 0.26, s * 0.22);
      ctx.lineTo(s * 0.36, s * 0.12);
      ctx.stroke();
    } else if (id === 'dryWick' || id === 'litWick') {
      ctx.strokeStyle = id === 'litWick' ? '#ffe9a8' : '#d8cbb2';
      ctx.beginPath();
      ctx.moveTo(-s * 0.28, s * 0.3);
      ctx.quadraticCurveTo(0, -s * 0.3, s * 0.28, s * 0.3);
      ctx.stroke();
      if (id === 'litWick') {
        ctx.fillStyle = '#ffb347';
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.42);
        ctx.quadraticCurveTo(s * 0.16, -s * 0.18, 0, -s * 0.05);
        ctx.quadraticCurveTo(-s * 0.16, -s * 0.18, 0, -s * 0.42);
        ctx.fill();
      }
    } else if (id === 'oilCan' || id === 'emptyCan') {
      ctx.fillStyle = id === 'oilCan' ? '#8a6d1c' : '#5a6270';
      ctx.strokeStyle = '#2c2c22';
      ctx.beginPath();
      ctx.rect(-s * 0.28, -s * 0.1, s * 0.56, s * 0.42);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.28, -s * 0.05);
      ctx.lineTo(s * 0.42, -s * 0.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-s * 0.3, -s * 0.05, s * 0.12, 0, Math.PI * 2);
      ctx.stroke();
      if (id === 'oilCan') {
        ctx.fillStyle = '#3d2f10';
        ctx.fillRect(-s * 0.18, -s * 0.02, s * 0.36, s * 0.08);
      }
    }
    ctx.restore();
  }

  window.LanternInventory = {
    createInventory: createInventory,
    item: item,
    hint: hint,
    replace: replace,
    has: has,
    slotAt: slotAt,
    drawIcon: drawIcon
  };
})();
