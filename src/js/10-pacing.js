let q = 0.4,
  load = 1,
  acc = [],
  cool = 0,
  fails = 0,
  ema = 16.7,
  age = 0;
function govern(ms) {
  acc.push(ms);
  if (acc.length < 18) return;
  const v =
    acc
      .sort((x, y) => x - y)
      .slice(2, -2)
      .reduce((x, y) => x + y, 0) /
    (acc.length - 4);
  acc = [];
  if (Q.has('q') || full || age < 0.5) return;
  const T = 1000 / 60;
  cool--;
  if (v > T * 1.1) {
    if (q > 0) q = clamp(q - clamp((v / T - 1) * 0.28, 0.04, 0.25), 0, 1);
    else load = Math.max(0.3, load - 0.12);
    fails = Math.min(fails + 1, 6);
    cool = 3 + fails * 4;
  } else if (v < T * 1.045 && cool <= 0) {
    if (load < 1) load = Math.min(1, load + 0.1);
    else q = clamp(q + (v < T * 0.8 ? 0.08 : 0.035), 0, 1);
  }
}
