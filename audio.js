// The Last Lantern — every sound, made from code with WebAudio.
// One job only: wind, the key's clink, oil pouring, the lamp's hum.
// No sound files, no network; the context starts on the first gesture.
(function () {
  'use strict';

  var ctx = null;
  var windGain = null;
  var humNodes = null;
  var muted = false;

  function ensure() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    startWind();
    return ctx;
  }

  function resume() {
    var c = ensure();
    if (c && c.state === 'suspended') c.resume();
  }

  // A looped noise buffer through a low filter: the storm outside.
  function startWind() {
    var len = ctx.sampleRate * 3;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brown-ish, slow and heavy
      data[i] = last * 3.2;
    }
    var src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    windGain = ctx.createGain();
    windGain.gain.value = 0.05;
    src.connect(filter);
    filter.connect(windGain);
    windGain.connect(ctx.destination);
    src.start();
  }

  // Short metallic pings, one after another: the brass key turning.
  function clink() {
    if (!ensure() || muted) return;
    [1180, 1560, 2090].forEach(function (freq, i) {
      var t = ctx.currentTime + i * 0.09;
      var osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  // A falling wash of filtered noise: oil glugging into the tank.
  function pour() {
    if (!ensure() || muted) return;
    var dur = 1.4;
    var len = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.22, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start();
  }

  // Two low oscillators, warm and steady: the lamp burning.
  function hum() {
    if (!ensure() || muted) return;
    if (humNodes) return;
    var g = ctx.createGain();
    g.gain.value = 0.0;
    g.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 2.5);
    g.connect(ctx.destination);
    var o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = 55;
    var o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = 110.5;
    o1.connect(g);
    o2.connect(g);
    o1.start();
    o2.start();
    humNodes = { g: g, o1: o1, o2: o2 };
  }

  // A soft two-note chime when Nara steps somewhere new.
  function step() {
    if (!ensure() || muted) return;
    var t = ctx.currentTime;
    var osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 190 + Math.random() * 30;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.03, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  // A warm rising chord: the lamp catching, the dark giving way.
  function chime() {
    if (!ensure() || muted) return;
    [523, 659, 784].forEach(function (freq, i) {
      var t = ctx.currentTime + i * 0.12;
      var osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  function setMuted(m) {
    muted = m;
    if (windGain) windGain.gain.value = m ? 0 : 0.05;
    if (humNodes) humNodes.g.gain.value = m ? 0 : 0.06;
  }

  function isMuted() {
    return muted;
  }

  window.LanternAudio = {
    resume: resume,
    play: function (name) {
      if (name === 'clink') clink();
      else if (name === 'pour') pour();
      else if (name === 'hum') hum();
      else if (name === 'step') step();
      else if (name === 'chime') chime();
    },
    setMuted: setMuted,
    isMuted: isMuted
  };
})();
