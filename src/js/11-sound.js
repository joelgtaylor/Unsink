/* ───────── sound ───────── */
let ac = null,
  sound = true;
const tone = (f, d, v) => {
  if (!ac || !sound || dir < 0) return;
  try {
    const o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime;
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    if (f < 150) o.frequency.exponentialRampToValueAtTime(f * 0.55, t + d);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v * 0.5, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0004, t + d);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + d);
  } catch (e) {}
};
let hum = null;
function humTo(on) {
  if (!ac || (!sound && on)) return;
  if (!hum) {
    const o = ac.createOscillator(),
      g = ac.createGain(),
      l = ac.createBiquadFilter();
    o.type = 'sawtooth';
    l.type = 'lowpass';
    l.frequency.value = 260;
    g.gain.value = 0;
    o.connect(l).connect(g).connect(ac.destination);
    o.start();
    hum = { o, g };
  }
  const t = ac.currentTime;
  hum.g.gain.setTargetAtTime(on ? 0.1 : 0, t, 0.08);
  hum.o.frequency.setTargetAtTime(on ? 118 : 60, t, 0.5);
}
const wake = () => {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
  } catch (e) {}
};
