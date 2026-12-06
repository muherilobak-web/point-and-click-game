// The Last Lantern — tuning numbers and palette.
// One job only: every magic number the other modules share lives here,
// so the look and feel can be tuned without touching game logic.
(function () {
  'use strict';

  var CFG = {
    // Canvas size. The page fits this exactly; screenshots are 1280x720.
    width: 1280,
    height: 720,

    // Scene bands (vertical layout of the painted scene).
    skyBottom: 400,
    seaBottom: 500,
    groundTop: 500,
    groundY: 566, // where Nara's feet stand on the cliff path
    panelTop: 600, // bottom HUD panel (dialogue + inventory) starts here

    // Fixed seed: waves, rain and the lantern flicker derive from it,
    // so the same pose always paints the same frame.
    seed: 20261207,

    // Walking.
    walkSpeed: 170, // px per second along the ground
    climbSpeed: 130, // px per second up the lighthouse stair

    // Lighthouse geometry.
    lampX: 1090, // centre of the great lamp
    lampY: 132,
    lampPlatformY: 168, // where Nara stands to work the lamp
    towerBaseX: 1090,
    towerTopY: 180,

    // Cottage geometry (left side of the scene).
    cottageX: 44,
    cottageY: 196,
    cottageW: 396,
    cottageH: 404,
    doorX: 118,
    doorY: 330,
    doorW: 132,
    doorH: 230,
    windowX: 292,
    windowY: 330,
    windowW: 116,
    windowH: 132,

    // Ship on the sea: x by stage (0 far, 4 safe and close to the light).
    // All positions stay in the open sea, clear of the cottage.
    shipXByStage: [520, 640, 760, 880, 960],
    shipY: 452,

    // Palette: deep dusk blue, dark teal, warm amber, one red accent.
    colors: {
      skyTop: '#1b2a52',
      skyMid: '#3a4a7d',
      skyLow: '#c96f3f',
      horizonGlow: '#e8a35c',
      seaDeep: '#12283e',
      seaLight: '#1e4a63',
      cliffDark: '#232c3d',
      cliffLight: '#33405a',
      cottageWall: '#4a3a30',
      cottageRoof: '#2e2622',
      windowWarm: '#f7b64a',
      fireWarm: '#ff9a3c',
      lampGlassDark: '#3d4a63',
      lampGlassLit: '#ffe9a8',
      beam: 'rgba(255, 226, 140, 0.55)',
      brass: '#c9a227',
      brassDark: '#8a6d1c',
      iron: '#5a6270',
      naraCoat: '#2c4a6e',
      naraScarf: '#c0392b',
      naraSkin: '#e8b98a',
      baharBeard: '#e8e4da',
      baharCoat: '#5d4a35',
      panel: '#141a26',
      panelEdge: '#2c3a52',
      dialogueText: '#f2ead8',
      speakerText: '#f7b64a',
      inventorySlot: '#1e2839',
      inventorySlotEdge: '#3a4a68',
      selectedEdge: '#f7b64a',
      labelBg: 'rgba(10, 14, 24, 0.85)',
      labelText: '#ffe9a8',
      hintText: '#9fb2d8'
    },

    // Text sizes.
    fontDialogue: '20px Georgia, serif',
    fontSpeaker: 'bold 15px Georgia, serif',
    fontLabel: 'bold 15px Georgia, serif',
    fontHint: '14px Georgia, serif',
    fontTitle: 'bold 34px Georgia, serif',

    // Dialogue panel geometry.
    dialogueX: 16,
    dialogueY: 612,
    dialogueW: 824,
    dialogueH: 96,
    inventoryX: 856,
    inventorySlot: 64,
    inventoryGap: 16,

    // Hotspot glow.
    hotspotGlow: 'rgba(247, 182, 74, 0.35)',
    hotspotFocus: '#ffe9a8'
  };

  window.LanternConfig = CFG;
})();
