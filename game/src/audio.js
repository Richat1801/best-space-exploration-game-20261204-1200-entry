// Kestrel Run — sound. One job: tiny synthesized WebAudio bleeps.
// No audio files: every sound is an oscillator built at run time.
export function newAudio() {
  return {
    ctx: null,
    muted: false,
    thrustNodes: null,
  };
}

function ensure(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return null;
    audio.ctx = new Ctx();
  } catch {
    return null;
  }
  return audio.ctx;
}

function tone(audio, freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx || ctx.state === 'suspended') return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur + 0.02);
}

export const sfx = {
  scan(audio) { tone(audio, 880, 0.35, 'sine', 0.1, 1760); },
  discover(audio) {
    tone(audio, 523, 0.18, 'triangle', 0.12);
    setTimeout(() => tone(audio, 784, 0.22, 'triangle', 0.12), 110);
    setTimeout(() => tone(audio, 1046, 0.3, 'triangle', 0.1), 230);
  },
  mine(audio) { tone(audio, 220 + Math.random() * 60, 0.07, 'square', 0.045); },
  dock(audio) { tone(audio, 330, 0.25, 'triangle', 0.12, 220); },
  sell(audio) {
    tone(audio, 660, 0.12, 'sine', 0.1);
    setTimeout(() => tone(audio, 990, 0.18, 'sine', 0.1), 90);
  },
  alarm(audio) { tone(audio, 180, 0.3, 'sawtooth', 0.08, 120); },
  hit(audio) { tone(audio, 90, 0.25, 'sawtooth', 0.16, 50); },
  click(audio) { tone(audio, 1200, 0.05, 'sine', 0.06); },
  win(audio) {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(audio, f, 0.35, 'triangle', 0.11), i * 140));
  },
};

// A soft engine hum while thrusting; start/stop with the throttle.
export function setThrustSound(audio, on) {
  if (audio.muted) on = false;
  const ctx = ensure(audio);
  if (!ctx) return;
  if (on && !audio.thrustNodes) {
    if (ctx.state === 'suspended') return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    gain.gain.value = 0.035;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    audio.thrustNodes = { osc, gain };
  } else if (!on && audio.thrustNodes) {
    const { osc, gain } = audio.thrustNodes;
    try {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      osc.stop(ctx.currentTime + 0.2);
    } catch { /* already stopped */ }
    audio.thrustNodes = null;
  }
}
