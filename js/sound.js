/*!
 * sound.js — короткие звуковые сигналы через WebAudio (без внешних файлов).
 */
(function (root) {
  'use strict';

  var ctx = null;
  var muted = false;

  function ensureContext() {
    if (muted) return null;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try { ctx = new AC(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended' && ctx.resume) { ctx.resume(); }
    return ctx;
  }

  function tone(freq, duration, type, volume, delay) {
    var c = ensureContext();
    if (!c) return;
    var start = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume || 0.15, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  root.GameSound = {
    unlock: function () { ensureContext(); },
    setMuted: function (value) { muted = !!value; },
    isMuted: function () { return muted; },
    correct: function () { tone(880, 0.12, 'triangle', 0.16); tone(1320, 0.16, 'triangle', 0.12, 0.09); },
    pass: function () { tone(320, 0.18, 'sine', 0.14); },
    tick: function () { tone(1200, 0.05, 'square', 0.05); },
    passEnd: function () { tone(660, 0.1, 'triangle', 0.12); },
    timeUp: function () {
      tone(220, 0.5, 'sawtooth', 0.16);
      tone(180, 0.5, 'sawtooth', 0.14, 0.12);
    },
    start: function () { tone(520, 0.1, 'triangle', 0.12); tone(780, 0.14, 'triangle', 0.12, 0.1); }
  };
})(typeof window !== 'undefined' ? window : this);
