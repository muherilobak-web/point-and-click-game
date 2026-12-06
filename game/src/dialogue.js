// The Last Lantern — every spoken line, and Bahar's memory.
// One job only: words. Bahar remembers what the player has done, so what
// he says depends on the puzzle stage, never on a random pick.
(function () {
  'use strict';

  var W = window.LanternWorld;

  // Opening lines, shown once when the game boots.
  var OPENING = [
    { speaker: 'Bahar', text: 'Badai makin dekat, Nara. Kapal itu butuh cahaya kita sebelum mencapai karang.' },
    { speaker: 'Nara', text: 'Lampu besar padam, Bahar. Sumbunya basah — aku harus menyalakannya lagi malam ini.' },
    { speaker: 'Bahar', text: 'Kalau begitu jangan berdiri saja. Lemari kuningan di pondok menyimpan kaleng minyak. Kuncinya ada padamu.' }
  ];

  // What Bahar says when talked to, by stage. He remembers.
  var BAHAR_BY_STAGE = {
    0: [
      'Kapal itu makin dekat setiap menit. Kalau lampu tidak menyala, karang yang akan menyambut mereka.',
      'Kunci kuningan itu membuka lemari di pondok. Di dalamnya ada kaleng minyak — pakailah dengan hati-hati.',
      'Aku menjaga lampu ini empat puluh tahun. Malam ini giliranmu belajar kenapa ia penting.'
    ],
    1: [
      'Dua puluh tahun lalu lampu ini padam di malam yang sama. Aku masih ingat gelapnya — dan suara ombak menghantam karang.',
      'Minyak itu untuk lampu besar, bukan untuk perapian. Tuang ke tangkinya, pelan-pelan.',
      'Kau sudah sejauh ini, Nak. Jangan berhenti sekarang.'
    ],
    2: [
      'Minyak sudah mengalir. Sekarang sumbu kering itu, Nara. Pasang sebelum angin berubah.',
      'Dengar angin itu? Ia tidak menunggu siapa pun. Cepat, tapi jangan tergesa.',
      'Begitu sumbu menyala, putar lensa ke arah kapal. Cahaya harus menemukan mereka dulu.',
      'Tangki penuh, sumbu kering — kau hanya selangkah lagi dari cahaya, Nak.'
    ],
    4: [
      'Terima kasih, Nara. Mulai malam ini, mercusuar ini milikmu.',
      'Kapal itu aman. Lihat — mereka membalas cahaya kita dengan lampu mereka sendiri.',
      'Empat puluh tahun aku menunggu seseorang yang mau belajar. Malam ini aku menemukannya.'
    ]
  };

  // Which line of the stage's list Bahar is on; he works through them.
  var baharIndex = {};

  function talkToBahar(world) {
    var stage = world.stage;
    var lines = BAHAR_BY_STAGE[stage] || BAHAR_BY_STAGE[0];
    var i = baharIndex[stage] || 0;
    W.say(world, 'Bahar', lines[i % lines.length]);
    baharIndex[stage] = i + 1;
    // After the first storm warning at stage 0, Bahar trusts Nara with
    // the next hint; the key itself is already in her hand from the start.
    if (stage === 0 && i === 0) {
      W.say(world, 'Nara', 'Aku mengerti bahayanya, Bahar. Kapal itu, karang itu — aku tidak akan membiarkan lampu tetap padam.');
    }
  }

  function openingLines() {
    return OPENING.slice();
  }

  // Closing line shown on the ending screen, after the lamp lights.
  var ENDING_LINE = 'Cahaya itu menyala tepat waktu — dan kapal pun pulang dengan selamat.';

  window.LanternDialogue = {
    openingLines: openingLines,
    talkToBahar: talkToBahar,
    ENDING_LINE: ENDING_LINE
  };
})();
