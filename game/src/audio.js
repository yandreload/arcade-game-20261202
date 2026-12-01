// Tiny synthesized sound effects, straight from the Web Audio API: no audio
// files, no network. A short blip when the guppy snacks, a low buzz when it is
// stung, a bright arpeggio for a power-up, and a descending slide for game over.
// M toggles it; the first user gesture unlocks the audio context.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const Ctor = window.AudioContext ?? window.webkitAudioContext;
        if (!Ctor) return null;
        context = new Ctor();
      } catch {
        return null;
      }
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freq, when, length, type, volume, slideTo) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + when);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + when + length);
    gain.gain.setValueAtTime(volume, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + length);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + length + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    eat() {
      tone(740, 0, 0.09, 'sine', 0.16, 1180);
    },
    hit() {
      tone(160, 0, 0.28, 'sawtooth', 0.2, 70);
    },
    /** The bubble shield popping as it takes a sting for the guppy. */
    shield() {
      tone(520, 0, 0.12, 'sine', 0.18, 180);
      tone(880, 0.05, 0.1, 'sine', 0.1, 1320);
    },
    power() {
      tone(523, 0, 0.1, 'triangle', 0.18);
      tone(659, 0.09, 0.1, 'triangle', 0.18);
      tone(784, 0.18, 0.16, 'triangle', 0.18);
    },
    wave() {
      tone(392, 0, 0.12, 'triangle', 0.14, 523);
    },
    over() {
      tone(392, 0, 0.22, 'triangle', 0.18, 311);
      tone(311, 0.2, 0.22, 'triangle', 0.18, 233);
      tone(233, 0.4, 0.4, 'triangle', 0.18, 155);
    },
  };
}
