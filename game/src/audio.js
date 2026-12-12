// audio.js — synthesized WebAudio sound: no files, no network. Short
// oscillator/noise recipes for card plays, hits, coins and UI, plus a
// quiet looping sea wash (filtered noise) under everything. M toggles mute;
// the context only starts after the first user gesture, per browser rules.

import { G } from './state.js';

let ctx = null;
let master = null;
let seaStarted = false;

function ensure() {
  if (ctx) return true;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch {
    return false;
  }
  return true;
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ensure() || G.muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.15, freq = 800, delay = 0) {
  if (!ensure() || G.muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export function startSea() {
  if (seaStarted || !ensure()) return;
  seaStarted = true;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02; // brown-ish wash
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = G.muted ? 0 : 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
  seaGain = gain;
}
let seaGain = null;

export function setMuted(muted) {
  G.muted = muted;
  if (seaGain) seaGain.gain.value = muted ? 0 : 0.05;
}

export const sfx = {
  click: () => tone(620, 0.06, 'triangle', 0.12),
  card: () => { noise(0.12, 0.1, 1600); tone(440, 0.09, 'triangle', 0.1, 660); },
  hit: () => { noise(0.14, 0.22, 500); tone(150, 0.16, 'square', 0.12, 70); },
  blocked: () => tone(300, 0.12, 'triangle', 0.16, 210),
  hurt: () => { tone(220, 0.22, 'sawtooth', 0.14, 110); noise(0.18, 0.14, 350); },
  heal: () => { tone(523, 0.18, 'sine', 0.14); tone(784, 0.24, 'sine', 0.14, null, 0.1); },
  coin: () => { tone(988, 0.09, 'square', 0.07); tone(1319, 0.16, 'square', 0.07, null, 0.07); },
  buff: () => tone(392, 0.16, 'triangle', 0.13, 587),
  debuff: () => tone(330, 0.2, 'triangle', 0.13, 196),
  death: () => { noise(0.4, 0.18, 300); tone(196, 0.4, 'sine', 0.14, 65); },
  turn: () => tone(494, 0.1, 'triangle', 0.1),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.15, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.15, null, i * 0.16)),
};
