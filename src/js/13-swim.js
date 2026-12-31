/* ───────── swimming: each stroke surges on the pull and glides on the reach ───────── */
function swim(dt) {
  me.yaw += lk.vx * 0.45;
  me.pitch = clamp(me.pitch + lk.vy * 0.45, -1.35, 1.35);
  lk.vx *= 0.55;
  lk.vy *= 0.55;
  let fx = st.dx + (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0),
    fz = -st.dy + (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0);
  if (!playing) fx = fz = 0;
  const l = Math.max(1, Math.hypot(fx, fz)),
    amt = Math.min(1, Math.hypot(fx, fz));
  me.go = amt;
  if (amt > 0.05) me.ph = (me.ph + dt * (0.55 + 0.35 * amt)) % 1;
  else if (me.ph > 0.03) me.ph = (me.ph + dt * 0.5) % 1;
  const pull = Math.exp(-(((me.ph - 0.58) / 0.17) ** 2)),
    surge = 0.62 + 0.75 * pull;
  setCam();
  const g = add(
      cam.f.map((x) => ((x * fz) / l) * 23 * surge),
      cam.r,
      (fx / l) * 17 * surge,
    ),
    k = Math.min(1, dt * (amt < 0.05 ? 3.4 : pull > 0.3 ? 4.2 : 1.9));
  me.v = me.v.map((x, i) => mix(x, g[i], k));
  me.p = add(me.p, me.v, dt);
  for (let it = 0; it < 2; it++)
    for (const b of solid()) {
      const h = push(me.p, b.ty === 3 ? 5.4 : b.ty === 2 ? 1.6 : 2.1, b.c, b.h);
      if (h) {
        me.p = add(me.p, h.n, h.d);
        const v = dot(me.v, h.n);
        if (v < 0) me.v = add(me.v, h.n, -v);
      }
    }
  obj.forEach((o, i) => {
    if (!o.live || i === held || o.k === 2) return;
    const d = add(me.p, o.p, -1),
      l = Math.hypot(...d),
      r = REACH[o.k] * 0.8 + 1.6;
    if (l < r && l > 0.01) me.p = add(me.p, d, ((r - l) * Math.min(1, dt * 9)) / l);
  });
  me.p = me.p.map((x, i) => (i === 1 ? clamp(x, FL + 2.6, YS - 4) : clamp(x, 4, N - 4)));
  me.roll = mix(me.roll, -clamp(lk.vx * 3 + fx * 0.08, -0.22, 0.22), Math.min(1, dt * 3));
  me.pitchBob = pull;
  setCam();
  me.a = dir > 0 ? mix(me.a, 0.6, Math.min(1, dt * 2)) : 0;
  if (held >= 0) {
    const o = obj[held],
      r = REACH[o.k];
    let t = add(add(me.p, cam.f, 8.6), cam.u, -3.1);
    const d = add(t, me.p, -1),
      L = Math.hypot(...d),
      n = d.map((x) => x / L),
      free = rayT(me.p, n, L + r, 1.2) - r * 0.75;
    t = add(me.p, n, Math.min(L, Math.max(1.5, free)));
    for (const b of solid()) {
      const h = push(t, r * 0.8, b.c, b.h);
      if (h && h.d < 3) t = add(t, h.n, h.d);
    }
    t[1] = Math.max(t[1], FL + r - 0.5);
    const k = Math.min(1, dt * 11);
    o.p = mix3(o.p, t, k);
    o.v = [0, 0, 0];
    o.floor = Math.min(o.floor, 1e9);
  }
  if (playing && L_.pearl) {
    const p = [L_.pearl[0], FL + L_.pearl[1], L_.pearl[2]],
      d = add(p, me.p, -1),
      l = Math.hypot(...d);
    if (
      l < 7.5 &&
      rayT(
        me.p,
        d.map((x) => x / l),
        l,
      ) >=
        l - 0.01
    )
      win();
  }
}
