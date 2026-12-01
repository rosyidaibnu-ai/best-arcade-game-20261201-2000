// All sound is synthesised in code with WebAudio: no audio files, no network.
// Each effect is a short oscillator/noise burst; the wave horn is a two-note call.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    shoot() {
      tone(880, 0.07, 'square', 0.12, 320);
    },
    hitEnemy() {
      noise(0.12, 0.25, 2400);
      tone(220, 0.1, 'triangle', 0.2, 90);
    },
    splitterPop() {
      tone(520, 0.12, 'sine', 0.22, 980);
    },
    playerHit() {
      noise(0.3, 0.4, 900);
      tone(160, 0.3, 'sawtooth', 0.25, 55);
    },
    coreHit() {
      tone(98, 0.5, 'sawtooth', 0.3, 40);
      noise(0.4, 0.35, 700);
    },
    pickup() {
      tone(660, 0.09, 'sine', 0.25, 660);
      setTimeout(() => tone(990, 0.12, 'sine', 0.25, 990), 70);
    },
    overdriveReady() {
      tone(523, 0.1, 'square', 0.2, 523);
      setTimeout(() => tone(784, 0.14, 'square', 0.2, 784), 90);
    },
    overdriveOn() {
      tone(392, 0.12, 'sawtooth', 0.22, 784);
      setTimeout(() => tone(587, 0.2, 'sawtooth', 0.22, 1174), 100);
    },
    waveClear() {
      tone(523, 0.12, 'triangle', 0.25, 523);
      setTimeout(() => tone(659, 0.12, 'triangle', 0.25, 659), 110);
      setTimeout(() => tone(784, 0.2, 'triangle', 0.25, 784), 220);
    },
    waveHorn() {
      tone(220, 0.35, 'sawtooth', 0.18, 220);
      setTimeout(() => tone(330, 0.35, 'sawtooth', 0.18, 330), 160);
    },
    gameOver() {
      tone(392, 0.3, 'triangle', 0.25, 392);
      setTimeout(() => tone(311, 0.3, 'triangle', 0.25, 311), 280);
      setTimeout(() => tone(233, 0.6, 'triangle', 0.25, 233), 560);
    },
  };
}
