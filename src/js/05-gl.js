const src = { stat: STAT, pot: POT, view: VIEW, force: FORCE, sum: SUM, draw: DRAW, down: DOWN, up: UP, post: POST },
  P = {};
for (let i = 0; i < 8; i++)
  src['s' + i] = STEP.replace('precision highp float;', `precision highp float;\n#define M ${i}\n`);
const mk = (t, s) => {
    const h = gl.createShader(t);
    gl.shaderSource(h, s);
    gl.compileShader(h);
    return h;
  },
  vsh = mk(gl.VERTEX_SHADER, VS);
for (const k in src) {
  const p = gl.createProgram(),
    f = mk(gl.FRAGMENT_SHADER, src[k]);
  gl.attachShader(p, vsh);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  P[k] = { p, f, u: {} };
}
let cur;
const use = (k) => {
    cur = P[k];
    gl.useProgram(cur.p);
  },
  L = (n) => (n in cur.u ? cur.u[n] : (cur.u[n] = gl.getUniformLocation(cur.p, n)));
const F = (n, ...v) => gl['uniform' + v.length + 'f'](L(n), ...v),
  I = (n, v) => gl.uniform1i(L(n), v),
  bind = (n, u, t) => {
    gl.activeTexture(gl.TEXTURE0 + u);
    gl.bindTexture(gl.TEXTURE_2D, t);
    I(n, u);
  };
const tex = (w, h, i, f, t, l) => {
  const x = gl.createTexture();
  gl.activeTexture(gl.TEXTURE7);
  gl.bindTexture(gl.TEXTURE_2D, x);
  gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, null);
  const q = l ? gl.LINEAR : gl.NEAREST;
  for (const [a, b] of [
    [gl.TEXTURE_MIN_FILTER, q],
    [gl.TEXTURE_MAG_FILTER, q],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, a, b);
  const b = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, b);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0);
  return {
    t: x,
    f: b,
    w,
    h,
    del() {
      gl.deleteTexture(x);
      gl.deleteFramebuffer(b);
    },
  };
};
const to = (t) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.f);
    gl.viewport(0, 0, t.w, t.h);
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
  },
  tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
gl.bindVertexArray(gl.createVertexArray());
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
  mix = (a, b, t) => a + (b - a) * t;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  add = (a, b, s = 1) => a.map((x, i) => x + b[i] * s),
  norm = (a) => {
    const l = Math.hypot(...a) || 1;
    return a.map((x) => x / l);
  };
const fbo2 = (x, y) => {
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x.t, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, y.t, 0);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  return { f, w: x.w, h: 1 };
};
