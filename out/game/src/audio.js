// A tiny original WebAudio sound set, created only after the first key or click: hull creak,
// cannon boom, water splash and a coin chime. No samples, no network, no sound before a gesture.
let context = null;

function audio() {
  if (context === null) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

export function unlockAudio() {
  audio();
}

function tone(freq, duration, type, volume, slide) {
  const ctx = audio();
  if (ctx === null) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slide !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slide), ctx.currentTime + duration);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function noise(duration, volume, center) {
  const ctx = audio();
  if (ctx === null) return;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = center;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

export function creak() {
  tone(128, 0.5, 'triangle', 0.035, 88);
}

export function boom() {
  noise(0.42, 0.22, 420);
  tone(70, 0.3, 'sawtooth', 0.09, 32);
}

export function splash() {
  noise(0.3, 0.09, 1250);
}

export function coin() {
  tone(880, 0.1, 'sine', 0.06, 1320);
  tone(1320, 0.16, 'sine', 0.05, 1760);
}
