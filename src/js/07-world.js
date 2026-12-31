/* ───────── world state ───────── */
const VOL = [137, 150, 65, 80],
  REACH = [3.2, 3.4, 2.5, 3.2],
  NAME = ['ball', 'cube', 'pearl', 'bell'];
const GH = [9.2, 7.3, 1.25],
  LIFT = 15.2;
let L_ = LEVELS[0],
  li = 0,
  boxes = [],
  obj = [],
  gates = [],
  clock = 0,
  bell = 0,
  bellHit = 0,
  armed = 0,
  plates = [],
  quiet = 0,
  ringT = 99,
  held = -1,
  won = false,
  playing = false,
  flips = 0,
  spent = 0;
const me = {
  p: [48, 46, 48],
  v: [0, 0, 0],
  yaw: 0,
  pitch: 0,
  roll: 0,
  a: 0,
  ph: 0,
  go: 0,
  pull: 0,
  hands: [0, 0, 0, 0, 0, 0, 0, 0],
};
const mat = (q) => {
  const [x, y, z, w] = q;
  return [
    1 - 2 * (y * y + z * z),
    2 * (x * y + z * w),
    2 * (x * z - y * w),
    2 * (x * y - z * w),
    1 - 2 * (x * x + z * z),
    2 * (y * z + x * w),
    2 * (x * z + y * w),
    2 * (y * z - x * w),
    1 - 2 * (x * x + y * y),
  ];
};
const norm4 = (q) => {
  const l = Math.hypot(...q) || 1;
  return q.map((x) => x / l);
};
/* one Float32Array per recorded frame: solids, gates, clock, swimmer, hands */
const OS = 15,
  RL = NO * OS + 8 + 12;
function pack() {
  const d = new Float32Array(RL);
  for (let i = 0; i < NO; i++) {
    const o = obj[i],
      j = i * OS;
    d[j] = o ? o.k : -1;
    if (o) {
      d.set(o.p, j + 1);
      d.set(o.v, j + 4);
      d.set(o.w, j + 7);
      d.set(o.q, j + 10);
      d[j + 14] = o.live ? 1 : 0;
    }
  }
  const j = NO * OS;
  gates.forEach((g, i) => {
    d[j + i * 2] = g.y;
    d[j + i * 2 + 1] = g.v;
  });
  d[j + 4] = clock;
  d[j + 5] = bell;
  d[j + 6] = armed;
  d.set(me.p, j + 8);
  d[j + 11] = me.a;
  d.set(me.hands, j + 12);
  return d;
}
function unpack(d) {
  obj.forEach((o, i) => {
    const j = i * OS;
    if (i === held || hist.length < o.floor) {
      o.floor = Math.min(o.floor, hist.length);
      return;
    }
    o.p = [...d.slice(j + 1, j + 4)];
    o.v = [...d.slice(j + 4, j + 7)];
    o.w = [...d.slice(j + 7, j + 10)];
    o.q = [...d.slice(j + 10, j + 14)];
    o.live = d[j + 14] > 0;
    o.f = [0, 0, 0];
    o.t = [0, 0, 0];
  });
  const j = NO * OS;
  gates.forEach((g, i) => {
    const y = d[j + i * 2];
    g.moving = Math.abs(y - g.y) > 0.02;
    g.y = y;
    g.v = d[j + i * 2 + 1];
  });
  clock = d[j + 4];
  bell = d[j + 5];
  armed = d[j + 6];
}
const solidU = (d) => {
  const O = [],
    M = [];
  for (let i = 0; i < NO; i++) {
    const j = i * OS;
    O.push(d[j + 1], d[j + 2], d[j + 3], d[j]);
    M.push(...mat(d.slice(j + 10, j + 14)));
  }
  gl.uniform4fv(L('uO'), O);
  gl.uniformMatrix3fv(L('uM'), false, M);
};
const gbox = (g) => [48, FL + 7 + g.y, g.z];
/* sphere against box: how to get out */
function push(p, r, c, h) {
  const d = add(p, c, -1),
    q = d.map((x, i) => clamp(x, -h[i], h[i])),
    e = add(d, q, -1),
    l = Math.hypot(...e);
  if (l >= r) return null;
  if (l > 1e-5) return { n: e.map((x) => x / l), d: r - l };
  let m = 1e9,
    k = 0;
  for (let i = 0; i < 3; i++) {
    const s = h[i] - Math.abs(d[i]);
    if (s < m) {
      m = s;
      k = i;
    }
  }
  const n = [0, 0, 0];
  n[k] = Math.sign(d[k]) || 1;
  return { n, d: m + r };
}
const solid = () => [
  ...boxes.map((b) => ({ c: b.c, h: b.h, ty: b.ty })),
  ...gates.map((g) => ({ c: gbox(g), h: GH, ty: 1 })),
];
function rayT(o, d, mx, grow = 0) {
  let best = mx;
  for (const b of solid()) {
    if (b.ty === 2) continue;
    let a = 0,
      e = best;
    let ok = true;
    for (let i = 0; i < 3 && ok; i++) {
      const h = b.h[i] + grow,
        s = o[i] - b.c[i];
      if (Math.abs(d[i]) < 1e-6) {
        if (Math.abs(s) > h) ok = false;
        continue;
      }
      let t0 = (-h - s) / d[i],
        t1 = (h - s) / d[i];
      if (t0 > t1) [t0, t1] = [t1, t0];
      a = Math.max(a, t0);
      e = Math.min(e, t1);
      if (a > e) ok = false;
    }
    if (ok && a < best) best = a;
  }
  return best;
}
const G0 = 0.0019;
function solids(n) {
  const dt = n * DT,
    sec = n / 240;
  clock += sec;
  ringT += sec;
  const bs = solid();
  let busy = ringT < 7;
  const pressed = plates.map((p) => {
    const o = obj.find(
      (o, i) =>
        o.live &&
        i !== held &&
        o.k < 2 &&
        Math.abs(o.p[0] - p.c[0]) < 6.5 &&
        Math.abs(o.p[2] - p.c[2]) < 6.5 &&
        o.p[1] < FL + 6.2,
    );
    const on = !!o;
    if (on !== !!p.on && on) tone(196, 0.25, 0.3);
    p.on = on;
    return on;
  });
  if (bellHit) {
    bellHit = 0;
    if (bell <= 0 && armed) {
      armed = 0;
      bell = 0.85;
      tone(880, 2.2, 0.3);
      tone(1318, 1.8, 0.14);
    }
  }
  if (bell > 0) {
    bell -= sec;
    busy = true;
  }
  for (const g of gates) {
    const y0 = g.y; /* anything under it props it open */
    let stop = 0;
    obj.forEach((o, i) => {
      if (!o.live || o.k > 2) return;
      if (Math.abs(o.p[2] - g.z) < GH[2] + 2.4 && Math.abs(o.p[0] - 48) < 9.2) {
        const lim = o.p[1] + REACH[o.k] * 0.82 + 0.3 - FL + 0.3;
        if (lim > 0 && lim < g.y + 4) stop = Math.max(stop, Math.min(lim, g.y));
      }
    });
    if (g.k === 'slab') {
      if (clock > g.at) {
        g.v = Math.min(g.v + 46 * sec, 34);
        g.y -= g.v * sec;
      } else busy = true;
      if (g.y <= stop) {
        if (g.v > 6 && y0 > stop) tone(58, 0.5, 0.6);
        g.y = stop;
        g.v = 0;
      }
    } else {
      const open = g.k === 'bell' ? bell > 0 : pressed.every(Boolean);
      if (open) g.y = Math.min(LIFT, g.y + 34 * sec);
      else g.y = Math.max(stop, g.y - 26 * sec);
    }
    if (Math.abs(g.y - y0) > 1e-4) busy = true;
  }
  obj.forEach((o, i) => {
    if (!o.live) {
      if (o.at !== undefined && clock > o.at) {
        o.live = true;
        tone(130, 0.4, 0.25);
      }
      busy = true;
      return;
    }
    if (o.k === 3) return;
    if (i === held) {
      busy = true;
      return;
    }
    const M = VOL[o.k] * (o.track ? 12 : 3),
      In = M * 4.5,
      wet = o.p[1] < YS;
    const s0 = Math.hypot(...o.v);
    for (let a = 0; a < 3; a++) {
      o.v[a] += (wet ? clamp(o.f[a] / M, -0.01, 0.01) : 0) * dt - (a === 1 ? G0 * dt : 0);
      o.w[a] = clamp(o.w[a] + (wet ? clamp(o.t[a] / In, -0.0015, 0.0015) : 0) * dt, -0.07, 0.07);
    }
    if (o.track) {
      o.v[0] += ((o.track[0] - o.p[0]) * 0.004 - o.v[0] * 0.1) * dt;
      o.v[2] += ((o.track[1] - o.p[2]) * 0.004 - o.v[2] * 0.1) * dt;
    }
    const near = plates.find((p) => Math.abs(o.p[0] - p.c[0]) < 8 && Math.abs(o.p[2] - p.c[2]) < 8 && o.p[1] < FL + 16);
    if (near && !o.track) {
      o.v[0] += ((near.c[0] - o.p[0]) * 0.0022 - o.v[0] * 0.06) * dt;
      o.v[2] += ((near.c[2] - o.p[2]) * 0.0022 - o.v[2] * 0.06) * dt;
    }
    /* a weight let go in a doorway settles under the slab */
    const door = gates.find(
      (g) => g.k === 'slab' && Math.abs(o.p[0] - 48) < 9 && Math.abs(o.p[2] - g.z) < 6.5 && o.p[1] < FL + 15,
    );
    if (door && !o.track) o.v[2] += ((door.z - o.p[2]) * 0.006 - o.v[2] * 0.1) * dt;
    const s = Math.hypot(...o.v);
    if (s > 0.55) o.v = o.v.map((x) => (x * 0.55) / s);
    o.p = add(o.p, o.v, dt);
    const m = mat(o.q),
      r = o.k === 1 ? 2.15 * (Math.abs(m[1]) + Math.abs(m[4]) + Math.abs(m[7])) + 0.55 : REACH[o.k];
    let down = false;
    if (o.p[1] < FL + r - 0.5) {
      o.p[1] = FL + r - 0.5;
      down = true;
    }
    for (const b of bs) {
      const h = push(o.p, b.ty === 2 || b.ty === 0 || b.ty === 1 ? r : REACH[o.k], b.c, b.h);
      if (!h) continue;
      if (h.n[1] > 0.7) down = true;
      o.p = add(o.p, h.n, h.d);
      const v = dot(o.v, h.n);
      if (v < 0) o.v = add(o.v, h.n, -v * 1.15);
    }
    o.p[0] = clamp(o.p[0], 1.6 + r, N - 1.6 - r);
    o.p[2] = clamp(o.p[2], 1.6 + r, N - 1.6 - r);
    if (down) {
      if (o.v[1] < 0) {
        if (o.v[1] < -0.15) tone(82, 0.3, 0.45);
        o.v[1] *= -0.12;
      }
      const fr = Math.exp(-0.12 * dt);
      o.v[0] *= fr;
      o.v[2] *= fr;
      o.w = o.w.map((x) => x * Math.exp(-0.09 * dt));
      if (o.k === 1) {
        let ax = [m[3], m[4], m[5]];
        for (const c of [0, 6]) if (Math.abs(m[c + 1]) > Math.abs(ax[1])) ax = [m[c], m[c + 1], m[c + 2]];
        if (ax[1] < 0) ax = ax.map((x) => -x);
        o.w = add(o.w, cross(ax, [0, 1, 0]), 0.006 * dt);
      }
    }
    if (!(down && Math.hypot(...o.v) < 0.02 && Math.hypot(...o.w) < 0.012)) busy = true;
    const [x, y, z, w] = o.q,
      [a, b, c] = o.w.map((v) => v * dt * 0.5);
    o.q = norm4([
      x + a * w + b * z - c * y,
      y + b * w + c * x - a * z,
      z + c * w + a * y - b * x,
      w - a * x - b * y - c * z,
    ]);
  });
  quiet = busy ? 0 : quiet + sec;
}
