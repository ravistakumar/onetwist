// Every squeak is made here from plain waves. There are no audio files.
let ctx = null, out = null, muted = false, hiss = null;
const isMuted = () => muted;
function mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 0.8; }
function wake() {
  if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8; const stop = ctx.createDynamicsCompressor(); stop.threshold.value = -12; stop.ratio.value = 12; out.connect(stop).connect(ctx.destination); hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ctx.state === "suspended") ctx.resume();
}
const noise = (t, long, loud, from, to, type = "bandpass", q = 1) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + long); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5, long); };
// Latex sticks and slips: a buzzy tone that chatters while its pitch slides.
function squeak(f = 700, long = 0.2, loud = 0.16, wait = 0, bend = 1.5) {
  if (!ctx) return; const t = ctx.currentTime + wait, o = ctx.createOscillator(), wob = ctx.createOscillator(), deep = ctx.createGain(), chat = ctx.createOscillator(), cut = ctx.createGain(), band = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = "sawtooth"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * bend, t + long * 0.55); o.frequency.exponentialRampToValueAtTime(f * (0.9 + Math.random() * 0.3), t + long); wob.frequency.value = 31 + Math.random() * 14; deep.gain.value = f * 0.07; wob.connect(deep).connect(o.frequency);
  chat.type = "square"; chat.frequency.value = 38 + Math.random() * 20; cut.gain.value = 0.3; const vca = ctx.createGain(); vca.gain.value = 0.7; chat.connect(cut).connect(vca.gain); band.type = "bandpass"; band.frequency.value = f * 2.2; band.Q.value = 1.4;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.015); g.gain.setValueAtTime(loud, t + long * 0.7); g.gain.linearRampToValueAtTime(0, t + long); o.connect(vca).connect(band).connect(g).connect(out); for (const x of [o, wob, chat]) { x.start(t); x.stop(t + long + 0.02); }
}
// Small bubbles squeak higher than long ones.
const twist = (cm) => { const f = 1150 - Math.min(24, cm) * 26; squeak(f, 0.12, 0.13); squeak(f * 1.12, 0.12, 0.13, 0.15); squeak(f * 1.27, 0.17, 0.14, 0.3); };
const lock = () => { [620, 700, 790, 930].forEach((f, i) => squeak(f, 0.13, 0.15, 0.25 + i * 0.13, 1.35)); if (ctx) thump(0.82); };
const thump = (wait) => { const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.12); g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g).connect(out); o.start(t); o.stop(t + 0.2); };
const boing = () => { if (!ctx) return; thump(0); squeak(480 + Math.random() * 500, 0.1, 0.1, 0.02, 1.25); };
const pump = (n = 5) => { if (ctx) for (let i = 0; i < n; i++) { noise(ctx.currentTime + i * 0.27, 0.2, 0.3, 500 + i * 60, 1500 + i * 160); noise(ctx.currentTime + i * 0.27 + 0.19, 0.06, 0.12, 2400, 900); } };
const pop = () => { if (!ctx) return; const t = ctx.currentTime; noise(t, 0.05, 1, 4000, 1800, "lowpass"); noise(t, 0.22, 0.55, 1500, 120, "lowpass"); };
const tada = () => { if (!ctx) return; [523, 659, 784, 1047].forEach((f, i) => { const t = ctx.currentTime + i * 0.09, o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + (i === 3 ? 0.9 : 0.35)); o.connect(g).connect(out); o.start(t); o.stop(t + 1); }); };
export const sound = { isMuted, mute, wake, squeak, twist, lock, boing, pump, pop, tada };
