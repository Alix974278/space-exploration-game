// All sound is synthesised with WebAudio: no audio files, no network.
// Short oscillator blips for pickups, a rising chime for a discovery, a low
// alarm when fuel runs low, and a soft filtered hum while thrusting.
export function createSound() {
  let ctx = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (muted) return;
    const audio = ensure();
    if (!audio) return;
    try {
      const t0 = audio.currentTime + when;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(audio.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Headless or blocked audio: the game plays on silently.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (!muted) this.blip();
      return muted;
    },
    isMuted() {
      return muted;
    },
    blip() {
      tone(660, 0.09, 'sine', 0.12);
    },
    pickup() {
      tone(520, 0.1, 'sine', 0.14);
      tone(780, 0.14, 'sine', 0.12, 0.07);
    },
    scanTick() {
      tone(920, 0.05, 'square', 0.045);
    },
    discovered() {
      tone(523, 0.16, 'sine', 0.16);
      tone(659, 0.16, 'sine', 0.16, 0.12);
      tone(784, 0.3, 'sine', 0.18, 0.24);
    },
    alarm() {
      tone(220, 0.22, 'sawtooth', 0.08, 0, 160);
    },
    thud() {
      tone(110, 0.18, 'triangle', 0.16, 0, 60);
    },
    victory() {
      tone(523, 0.2, 'sine', 0.16);
      tone(659, 0.2, 'sine', 0.16, 0.15);
      tone(784, 0.2, 'sine', 0.16, 0.3);
      tone(1047, 0.45, 'sine', 0.18, 0.45);
    },
    setThrust(on) {
      if (muted) on = false;
      const audio = ensure();
      if (!audio) return;
      try {
        if (on && !hum) {
          const osc = audio.createOscillator();
          const gain = audio.createGain();
          const filter = audio.createBiquadFilter();
          osc.type = 'sawtooth';
          osc.frequency.value = 55;
          filter.type = 'lowpass';
          filter.frequency.value = 240;
          gain.gain.value = 0.035;
          osc.connect(filter).connect(gain).connect(audio.destination);
          osc.start();
          hum = { osc, gain };
        } else if (!on && hum) {
          const old = hum;
          hum = null;
          old.gain.gain.setTargetAtTime(0.0001, audio.currentTime, 0.05);
          old.osc.stop(audio.currentTime + 0.3);
        }
      } catch {
        hum = null;
      }
    },
  };
}
