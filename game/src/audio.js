// Every sound in Sproutcraft is synthesised here with the Web Audio API: no files, no samples, all
// original little plucks, pours and chimes. The context is created on the first real input so the
// browser lets it start.
import { MUTE_KEY } from './config.js';

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  try {
    muted = window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    muted = false;
  }

  function ensure() {
    if (muted) return null;
    if (!context) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try {
        context = new Ctor();
      } catch {
        return null;
      }
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  /** One shaped oscillator note, with an optional glide to another frequency. */
  function tone(freq, seconds, { type = 'sine', volume = 0.5, delay = 0, glide = 0 } = {}) {
    const ctx = ensure();
    if (!ctx) return;
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (glide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, glide), at + seconds);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    osc.connect(gain).connect(master);
    osc.start(at);
    osc.stop(at + seconds + 0.05);
  }

  /** A short filtered noise puff: water, dust, a cracked pod. */
  function noise(seconds, { volume = 0.25, frequency = 900, q = 1.2, delay = 0, sweep = 0 } = {}) {
    const ctx = ensure();
    if (!ctx) return;
    const at = ctx.currentTime + delay;
    const frames = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, at);
    if (sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(80, sweep), at + seconds);
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    source.connect(filter).connect(gain).connect(master);
    source.start(at);
    source.stop(at + seconds + 0.02);
  }

  const sounds = {
    plant: () => {
      tone(440, 0.1, { type: 'triangle', volume: 0.35, glide: 620 });
      noise(0.08, { volume: 0.1, frequency: 1400 });
    },
    water: () => {
      noise(0.32, { volume: 0.2, frequency: 1500, sweep: 500, q: 0.8 });
      tone(660, 0.16, { type: 'sine', volume: 0.1, delay: 0.05, glide: 420 });
    },
    harvest: () => {
      tone(392, 0.12, { type: 'triangle', volume: 0.3 });
      tone(587, 0.16, { type: 'triangle', volume: 0.26, delay: 0.07 });
    },
    gem: () => {
      [660, 880, 1318].forEach((f, i) => tone(f, 0.22, { type: 'sine', volume: 0.22, delay: i * 0.06 }));
    },
    pod: () => {
      noise(0.14, { volume: 0.22, frequency: 700, sweep: 300 });
      tone(300, 0.1, { type: 'square', volume: 0.12, glide: 180 });
    },
    break: () => noise(0.11, { volume: 0.24, frequency: 420, q: 0.7 }),
    place: () => {
      tone(180, 0.07, { type: 'square', volume: 0.18, glide: 120 });
      noise(0.05, { volume: 0.1, frequency: 500 });
    },
    bloom: () => tone(784, 0.18, { type: 'sine', volume: 0.14, glide: 988 }),
    refill: () => {
      tone(320, 0.28, { type: 'sine', volume: 0.2, glide: 720 });
      noise(0.2, { volume: 0.08, frequency: 1100, sweep: 1900 });
    },
    error: () => tone(150, 0.11, { type: 'sawtooth', volume: 0.12, glide: 110 }),
    win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.32, { type: 'triangle', volume: 0.26, delay: i * 0.12 })),
    lose: () => [330, 262, 196].forEach((f, i) => tone(f, 0.5, { type: 'sine', volume: 0.26, delay: i * 0.18 })),
  };

  return {
    play(name) {
      if (muted) return;
      sounds[name]?.();
    },
    toggleMute() {
      muted = !muted;
      try {
        window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      } catch {
        // Storage can be off; the choice then lasts this visit only.
      }
      if (muted && context) context.suspend().catch(() => {});
      else ensure();
    },
    isMuted: () => muted,
    unlock: () => ensure(),
  };
}
