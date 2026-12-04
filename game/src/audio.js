// Tiny WebAudio bed: no files, no assets, a few oscillators and a noise buffer. It only
// ever exists after a key or click, so the browser's autoplay rule is never in the way,
// and every call is wrapped so a browser without audio still runs the game.
export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
    } catch {
      context = null;
    }
    return context;
  }

  function tone({ frequency = 440, to = null, duration = 0.12, type = 'sine', volume = 0.4, delay = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, start);
      if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch {
      // Audio is a nicety; a failure here must never stop the flight.
    }
  }

  function noise(duration = 0.2, volume = 0.25, filterFrequency = 900) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < length; index += 1) data[index] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFrequency;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start();
    } catch {
      // ignore
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    setMuted(value) {
      muted = Boolean(value);
    },
    isMuted() {
      return muted;
    },
    ui() {
      tone({ frequency: 520, to: 700, duration: 0.07, type: 'triangle', volume: 0.25 });
    },
    jump() {
      tone({ frequency: 180, to: 70, duration: 0.55, type: 'sawtooth', volume: 0.3 });
      noise(0.5, 0.18, 420);
    },
    scanStart() {
      tone({ frequency: 900, to: 1400, duration: 0.12, type: 'sine', volume: 0.18 });
    },
    scanStop() {
      tone({ frequency: 1400, to: 900, duration: 0.1, type: 'sine', volume: 0.12 });
    },
    survey(isLight) {
      if (isLight) {
        tone({ frequency: 392, duration: 0.18, type: 'sine', volume: 0.3 });
        tone({ frequency: 587, duration: 0.22, type: 'sine', volume: 0.28, delay: 0.12 });
      } else {
        tone({ frequency: 660, to: 880, duration: 0.12, type: 'sine', volume: 0.18 });
      }
    },
    discovery() {
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
        tone({ frequency, duration: 0.5, type: 'sine', volume: 0.24, delay: index * 0.11 });
      });
      noise(0.8, 0.12, 2400);
    },
    bump() {
      noise(0.22, 0.35, 500);
      tone({ frequency: 120, to: 60, duration: 0.22, type: 'sawtooth', volume: 0.22 });
    },
    station() {
      tone({ frequency: 330, to: 440, duration: 0.16, type: 'triangle', volume: 0.2 });
    },
  };
}