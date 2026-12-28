// game/sound.js — the sounds, made on the spot: no file is fetched. A chime climbs with a measured lift, a thump is as
// heavy as the card's number, a crack is a rule that broke. Silent until the first press, and whenever sound is off.
export function createSound() {
  let ac = null, out = null, on = true, noise = null;
  /** open the sound device, silent until a press. The first one on a page holds it up for a quarter of a second: done while the game loads, so no press ever pays for it */
  const open = () => {
    if (!ac) { try { ac = new AudioContext(); } catch { return false; } const comp = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = 0.5; out.connect(comp); comp.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1; }
    return true;
  };
  const start = () => { if (!open()) return false; if (ac.state === 'suspended') ac.resume(); return true; };
  const env = (g, at, a, peak, len) => { g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + a + len); };
  const tone = (f, len, peak, type = 'sine', to = f, delay = 0) => { const at = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + len); env(g, at, 0.004, peak, len); o.connect(g); g.connect(out); o.start(at); o.stop(at + len + 0.06); };
  const hiss = (len, peak, kind, f, to = f, delay = 0) => { const at = ac.currentTime + delay, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = kind; b.Q.value = 1.1; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(to, at + len); env(g, at, 0.006, peak, len); s.connect(b); b.connect(g); g.connect(out); s.start(at, Math.random() * 0.5); s.stop(at + len + 0.06); };
  const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22];
  const kit = {
    lift: () => { hiss(0.1, 0.05, 'highpass', 2600, 5200); tone(520, 0.05, 0.04, 'triangle', 700); },
    back: () => hiss(0.14, 0.06, 'bandpass', 1800, 700),
    over: () => tone(880, 0.05, 0.035, 'sine', 990),
    fly: () => hiss(0.22, 0.09, 'bandpass', 500, 2400),
    land: (power = 0.7) => { tone(150 - power * 60, 0.24, 0.55, 'sine', 38); hiss(0.09, 0.22, 'lowpass', 1500, 260); tone(64, 0.32, 0.3, 'triangle', 34); },
    keep: (power = 0.6) => { const f = 330 * 2 ** (Math.round(24 * Math.max(0, power - 0.5)) / 12); tone(f, 0.3, 0.1, 'triangle'); tone(f * 1.5, 0.22, 0.04, 'sine', f * 1.5, 0.05); },
    count: (up) => tone(up ? 1180 : 620, 0.035, 0.03, 'square'),
    hit: () => { hiss(0.08, 0.2, 'bandpass', 2300, 900); tone(210, 0.1, 0.2, 'sawtooth', 70); },
    crack: () => { hiss(0.13, 0.2, 'highpass', 3400, 1500); tone(1500, 0.07, 0.07, 'triangle', 400); },
    fall: () => { hiss(0.7, 0.16, 'lowpass', 1400, 120); tone(190, 0.6, 0.18, 'sawtooth', 42); },
    turn: () => { tone(392, 0.4, 0.13, 'triangle'); tone(587, 0.5, 0.1, 'triangle', 587, 0.09); },
    press: () => { tone(240, 0.07, 0.2, 'triangle', 120); hiss(0.04, 0.08, 'lowpass', 1800, 600); },
    no: () => { tone(170, 0.1, 0.16, 'square', 140); tone(140, 0.13, 0.13, 'square', 110, 0.1); },
    combo: (lift = 0) => { const n = Math.min(SCALE.length, 4 + Math.floor(lift / 8000)); for (let k = 0; k < n; k++) tone(330 * 2 ** (SCALE[k] / 12), 0.5, 0.12, 'triangle', 330 * 2 ** (SCALE[k] / 12), k * 0.062); hiss(0.9, 0.06, 'highpass', 4200, 8800); },
    win: () => [0, 4, 7, 12, 16].forEach((s, k) => tone(262 * 2 ** (s / 12), 1.1, 0.16, 'triangle', 262 * 2 ** (s / 12), k * 0.11)),
    lose: () => [0, -2, -5, -9].forEach((s, k) => tone(294 * 2 ** (s / 12), 0.9, 0.14, 'triangle', 294 * 2 ** (s / 12), k * 0.17)),
    draw: () => hiss(0.12, 0.07, 'bandpass', 1200, 3200),
  };
  return { open, start, play(name, ...a) { if (!on || !ac || ac.state !== 'running' || document.hidden) return; try { kit[name](...a); } catch { /* a device with no sound plays on */ } }, set(v) { on = v; }, get on() { return on; } };
}
