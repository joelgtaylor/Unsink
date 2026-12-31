/* ───────── fluid and history ───────── */
let a,
  b,
  vt,
  ws,
  vw,
  sm,
  fF,
  fT,
  fB,
  curV = null,
  hist = [],
  turned = true,
  dir = 1,
  events = [];
function setV(r) {
  if (curV === r) return;
  curV = r;
  const d = r.d,
    j = NO * OS;
  to(vt);
  use('pot');
  bind('uW', 2, ws.t);
  solidU(d);
  const B = [],
    Hh = [];
  for (let i = 0; i < NG; i++) {
    const g = gates[i];
    B.push(48, FL + 7 + (g ? d[j + i * 2] : 0), g ? g.z : 0, g ? 1 : 0);
    Hh.push(...GH, 0);
  }
  gl.uniform4fv(L('uDb'), B);
  gl.uniform4fv(L('uDh'), Hh);
  F('uMe', d[j + 8], d[j + 9], d[j + 10], d[j + 11]);
  gl.uniform4fv(L('uHd'), d.slice(j + 12, j + 20));
  tri();
}
function run(m, rot = 0, dt = DT, ev) {
  to(b);
  use('s' + m);
  bind('uP', 0, a.t);
  bind('uV', 1, vt.t);
  F('uDt', dt);
  F('uRot', rot);
  if (ev) {
    F('uC', ...ev.c, ev.a);
    F('uD', ...ev.d, ev.s);
  }
  tri();
  [a, b] = [b, a];
}
/* while nothing in the room is moving, nothing is recorded, so a rewind never makes you sit through idle time */
function forward(n) {
  if (!turned) {
    const r = hist[hist.length - 1];
    if (r) {
      setV(r);
      run(4, DT);
    }
    turned = true;
  }
  const r = { d: pack(), n, left: n, ev: events };
  events = [];
  setV(r);
  for (const e of r.ev) run(7, 0, 0, { ...e, s: 1 });
  for (let i = 0; i < n; i++) {
    run(0);
    run(1, DT);
  }
  if (quiet < 1.5 || r.ev.length) {
    hist.push(r);
    if (held >= 0) obj[held].floor = hist.length;
    if (hist.length > 40000) hist.splice(0, 4000);
  }
}
function backward() {
  const r = hist[hist.length - 1];
  if (!r) return false;
  if (turned) {
    setV(r);
    run(4, -DT);
    turned = false;
  }
  run(2);
  if (--r.left > 0) {
    run(3, -DT);
    return true;
  }
  hist.pop();
  const p = hist[hist.length - 1];
  if (p) {
    setV(p);
    run(3, -DT);
  } else {
    run(3, 0);
    turned = true;
  }
  for (const e of r.ev.slice().reverse()) run(7, 0, 0, { ...e, s: -1 });
  unpack((p || r).d);
  return true;
}
const ringEv = (c, d, a) => ({ c: c.slice(), d: norm(d).map((x) => -x), a });
function alloc() {
  const w = TX * N,
    h = TY * N;
  a = tex(w, h, gl.RG32F, gl.RG, gl.FLOAT);
  b = tex(w, h, gl.RG32F, gl.RG, gl.FLOAT);
  vt = tex(w, h, gl.R16F, gl.RED, gl.HALF_FLOAT);
  ws = tex(w, h, gl.RG16F, gl.RG, gl.HALF_FLOAT);
  vw = tex(TX * (N + 2), TY * (N + 2), gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, true);
  sm = tex(TX, TY, gl.RGBA32F, gl.RGBA, gl.FLOAT);
  fF = tex(NO, 1, gl.RGBA32F, gl.RGBA, gl.FLOAT);
  fT = tex(NO, 1, gl.RGBA32F, gl.RGBA, gl.FLOAT);
  fB = fbo2(fF, fT);
}
const boxU = (n) => {
  const all = [...boxes, ...(n ? gates.map((g) => ({ c: gbox(g), h: GH, ty: 1 })) : [])],
    B = [],
    Hh = [];
  for (let i = 0; i < NB; i++) {
    const x = all[i];
    B.push(...(x ? [...x.c, x.ty] : [0, -99, 0, 0]));
    Hh.push(...(x ? [...x.h, x.on ? 1 : 0] : [0.1, 0.1, 0.1, 0]));
  }
  gl.uniform4fv(L('uBx'), B);
  gl.uniform4fv(L('uBh'), Hh);
  I('uBn', all.length);
};
function build(i) {
  li = i;
  L_ = LEVELS[i];
  boxes = L_.b.map(([x0, x1, y0, y1, z0, z1, ty]) => ({
    c: [(x0 + x1) / 2, FL + (y0 + y1) / 2 - (y0 ? 0 : 0.6), (z0 + z1) / 2],
    h: [(x1 - x0) / 2, (y1 - y0) / 2 + (y0 ? 0 : 0.6), (z1 - z0) / 2],
    ty,
  }));
  plates = boxes.filter((b) => b.ty === 2);
  gates = (L_.g || []).map((g) => ({ ...g, y: g.k === 'slab' ? LIFT : 0, v: 0 }));
  obj = (L_.o || []).map((o) => ({
    k: o.k,
    at: o.at,
    live: o.at === undefined,
    p: [o.p[0], o.y !== undefined ? FL + o.y - 0.4 : N + 7, o.p[1]],
    track: o.at !== undefined ? o.p : null,
    v: [0, o.vy || (o.at !== undefined ? -0.3 : 0), 0],
    w: [0, 0, 0],
    q: o.k === 3 ? [0, 0, 0, 1] : [0, 0.2, 0, 0.98],
    f: [0, 0, 0],
    t: [0, 0, 0],
    floor: 0,
  }));
  clock = 0;
  bell = 0;
  bellHit = 0;
  armed = 0;
  quiet = 0;
  ringT = 99;
  held = -1;
  won = false;
  hist = [];
  events = [];
  turned = true;
  dir = 1;
  rev = 0;
  flips = 0;
  spent = 0;
  paused = 0;
  cooling = false;
  heat = 0;
  curV = null;
  seq++;
  Object.assign(me, {
    p: [L_.me[0], FL + L_.me[1], L_.me[2]],
    v: [0, 0, 0],
    yaw: L_.yaw,
    pitch: L_.pitch || -0.08,
    roll: 0,
    a: 0,
    go: 0,
    ph: 0.1,
    hands: [0, 0, 0, 0, 0, 0, 0, 0],
  });
  to(ws);
  use('stat');
  boxU(0);
  tri();
  setV({ d: pack() });
  run(6);
  for (let i = 0; i < 120; i++) run(5);
  curV = null;
  setCam();
  view();
}
let seq = 0;
const PB = {};
function later(id, t, at, fn) {
  const s = PB[id] || (PB[id] = { b: gl.createBuffer(), f: null, n: t.w * t.h * 4 });
  if (s.f) {
    if (gl.clientWaitSync(s.f, 0, 0) === gl.TIMEOUT_EXPIRED) return;
    gl.deleteSync(s.f);
    s.f = null;
    const d = new Float32Array(s.n);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, s.b);
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, d);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    if (s.q === seq) fn(d);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.f);
  gl.readBuffer(at);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, s.b);
  gl.bufferData(gl.PIXEL_PACK_BUFFER, s.n * 4, gl.STREAM_READ);
  gl.readPixels(0, 0, t.w, t.h, gl.RGBA, gl.FLOAT, 0);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  s.q = seq;
  s.f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
}
let bellAmt = 0;
function forces() {
  gl.bindFramebuffer(gl.FRAMEBUFFER, fB.f);
  gl.viewport(0, 0, NO, 1);
  use('force');
  bind('uP', 0, a.t);
  bind('uS', 3, vw.t);
  solidU(pack());
  tri();
  later('f', fB, gl.COLOR_ATTACHMENT0, (d) =>
    obj.forEach((o, i) => {
      o.f = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
      if (o.k === 3 && dir > 0) {
        bellAmt = d[i * 4 + 3];
        if (bellAmt > 8 && clock > 0.5) bellHit = 1;
      }
    }),
  );
  later('t', fB, gl.COLOR_ATTACHMENT1, (d) =>
    obj.forEach((o, i) => {
      o.t = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
    }),
  );
}
let len = 0,
  heat = 0,
  cooling = false;
function measure() {
  to(sm);
  use('sum');
  bind('uS', 0, vw.t);
  tri();
  later('s', sm, gl.COLOR_ATTACHMENT0, (d) => {
    let s = 0,
      h = 0;
    for (let i = 0; i < d.length; i += 4) {
      s += d[i];
      h += d[i + 1];
    }
    len = (s * 2.06) / Math.PI;
    heat = h / (TX * TY);
  });
}
