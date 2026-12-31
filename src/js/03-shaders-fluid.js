const VS =
  H +
  `
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0, 1);
}
`;
const GR = `
uniform sampler2D uP;
ivec3 cell() {
  ivec2 q = ivec2(gl_FragCoord.xy), t = q / N;
  return ivec3(q - t * N, t.y * TX + t.x);
}
ivec2 at(int x, int y, int z) {
  x = (x + N) % N;
  z = (z + N) % N;
  return ivec2((z % TX) * N + x, (z / TX) * N + y);
}
#define G(x, y, z) texelFetch(uP, at(x, y, z), 0).xy
`;
const STEP =
  H +
  GR +
  `
uniform sampler2D uV;
uniform float uDt, uRot;
uniform vec4 uC, uD;
out vec4 o;
vec2 K(ivec3 c, vec2 s) {
  int x = c.x, y = c.y, z = c.z;
  return 3. * s - .5 * (G(x + 1, y, z) + G(x - 1, y, z) + G(x, y + 1, z) + G(x, y - 1, z) + G(x, y, z + 1) +
                        G(x, y, z - 1));
}
vec2 spin(vec2 s, float a) {
  float c = cos(a), d = sin(a);
  return vec2(s.x * c - s.y * d, s.x * d + s.y * c);
}
void main() {
  ivec3 c = cell();
  if (c.y < 1 || c.y > N - 2) {
    o = vec4(0);
    return;
  }
  ivec2 q = ivec2(gl_FragCoord.xy);
#if M == 6
  float v0 = texelFetch(uV, q, 0).x;
  o = vec4(sqrt(max(0., 1. - v0 / MU)), 0, 0, 1);
  return;
#else
  vec2 s = texelFetch(uP, q, 0).xy;
#define TURN(a) spin(s, -(a) * (texelFetch(uV, q, 0).x + MU * dot(s, s) - MU))
#if M == 0
  s.x += uDt * K(c, s).y;
#elif M == 1
  s.y -= uDt * K(c, s).x;
  s = TURN(uRot);
#elif M == 2
  s.y += uDt * K(c, s).x;
#elif M == 3
  s.x -= uDt * K(c, s).y;
  if (uRot != 0.)
    s = TURN(uRot);
#elif M == 4
  s = TURN(uRot);
#elif M == 5
  s -= uDt * (K(c, s) + (texelFetch(uV, q, 0).x + MU * dot(s, s) - MU) * s);
#else /* 7: stamp or erase a vortex ring by twisting the phase */
  vec3 p = vec3(c) + .5 - uC.xyz;
  p.xz -= Nf * round(p.xz / Nf);
  float r = length(p), z = dot(p, uD.xyz), a = uC.w;
  s = spin(s, uD.w * atan(2. * a * z, r * r - a * a) * smoothstep(40., 24., r));
#endif
  o = vec4(s, 0, 1);
#endif
}
`;
/* density, pseudo-vorticity |∇R×∇I| and ψ, in tiles with a wrapped border so they blend smoothly */
const VIEW =
  H +
  GR +
  `
uniform sampler2D uW;
out vec4 o;
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy), t = q / (N + 2);
  q -= t * (N + 2) + 1;
  int x = q.x, y = clamp(q.y, 1, N - 2), z = t.y * TX + t.x;
  vec2 s = G(x, y, z), a = G(x + 1, y, z) - G(x - 1, y, z), b = G(x, y + 1, z) - G(x, y - 1, z),
       c = G(x, y, z + 1) - G(x, y, z - 1);
  x = (x + N) % N;
  float wd = texelFetch(uW, ivec2((z % TX) * N + x, (z / TX) * N + y), 0)
                 .y; /* hide the thin calm layer that clings to walls */
  o = vec4(mix(1., dot(s, s), smoothstep(2.2, 4.5, wd)),
           .25 * length(cross(vec3(a.x, b.x, c.x), vec3(a.y, b.y, c.y))), s);
}
`;
/* per tile: vortex length and density noise, so the tank can be cooled when it boils */
const SUM =
  H +
  `
uniform sampler2D uS;
out vec4 o;
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * (N + 2) + 1;
  float s = 0., h = 0.;
  for (int j = 12; j < 78; j += 2)
    for (int i = 0; i < N; i += 2) {
      vec4 w = texelFetch(uS, b + ivec2(i, j), 0);
      s += max(w.y - .03, 0.) * 8.;
      h += (w.x - 1.) * (w.x - 1.);
    }
  o = vec4(s, h / 1584., 0, 1);
}
`;
/* solids: 0 ball, 1 cube, 2 pearl, 3 bell */
const SHAPE = `
uniform vec4 uO[NO];
uniform mat3 uM[NO];
float sdf(float k, vec3 q) {
  if (k < .5)
    return length(q) - 3.2;
  if (k < 1.5) {
    vec3 d = abs(q) - 2.15;
    return length(max(d, 0.)) + min(max(d.x, max(d.y, d.z)), 0.) - .55;
  }
  if (k < 2.5)
    return length(q) - 2.5;
  float h = clamp((q.y + 2.2) / 4.6, 0., 1.);
  float d = (length(q.xz) - mix(3.1, 1.35, pow(h, .55))) * .8;
  d = max(d, abs(q.y - .1) - 2.3);
  d = max(d, -(length(q - vec3(0, -2.6, 0)) - 2.2));
  return min(d, length(q - vec3(0, -2.2, 0)) - .75);
}
float hill(float d) {
  return 1.3 * smoothstep(1.1, -1.1, d);
}
float bx(vec3 d, vec3 h) {
  d = abs(d) - h;
  return length(max(d, 0.)) + min(max(d.x, max(d.y, d.z)), 0.);
}
`;
/* walls never move, so their part of V is drawn once per level; y holds distance to the nearest wall */
const STAT =
  H +
  GR +
  SHAPE +
  `
uniform vec4 uBx[NB], uBh[NB];
uniform int uBn;
out vec4 o;
void main() {
  vec3 p = vec3(cell()) + .5;
  float d = min(min(p.x, Nf - p.x), min(p.z, Nf - p.z)) - 1.5;
  for (int i = 0; i < uBn; i++)
    d = min(d, bx(p - uBx[i].xyz, uBh[i].xyz));
  o = vec4(min(hill(d) + 1.2 * (smoothstep(YS - 1., YS + 6., p.y) + smoothstep(FL + 1., FL - 3., p.y)), 1.6),
           clamp(d, -4., 8.), 0, 1);
}
`;
const POT =
  H +
  GR +
  SHAPE +
  `
uniform sampler2D uW;
uniform vec4 uDb[${NG}], uDh[${NG}], uMe, uHd[2];
out vec4 o;
void main() {
  vec3 p = vec3(cell()) + .5;
  float v = texelFetch(uW, ivec2(gl_FragCoord.xy), 0).x;
  for (int i = 0; i < ${NG}; i++)
    if (uDb[i].w > 0.)
      v += hill(bx(p - uDb[i].xyz, uDh[i].xyz));
  for (int i = 0; i < NO; i++)
    if (uO[i].w >= 0.) {
      vec3 d = p - uO[i].xyz;
      if (dot(d, d) < 34.)
        v += hill(sdf(uO[i].w, d * uM[i]));
    }
  vec3 d = p - uMe.xyz;
  v += uMe.w * exp(-dot(d, d) / 6.);
  for (int i = 0; i < 2; i++) {
    d = p - uHd[i].xyz;
    v += uHd[i].w * exp(-dot(d, d) / 2.6);
  }
  o = vec4(min(v, 1.6), 0, 0, 1);
}
`;
const FORCE =
  H +
  GR +
  SHAPE +
  `
uniform sampler2D uS;
layout(location = 0) out vec4 oF;
layout(location = 1) out vec4 oT;
void main() {
  int i = int(gl_FragCoord.x);
  vec4 O = uO[i];
  oF = oT = vec4(0);
  if (O.w < 0.)
    return;
  mat3 m = uM[i];
  ivec3 b = ivec3(floor(O.xyz));
  vec3 f = vec3(0), t = vec3(0);
  float ring = 0.;
  const vec2 e = vec2(.5, 0);
  for (int z = -6; z <= 6; z++)
    for (int y = -6; y <= 6; y++) {
      int cy = b.y + y;
      if (cy < 1 || cy > N - 2)
        continue;
      for (int x = -6; x <= 6; x++) {
        ivec3 c = b + ivec3(x, y, z);
        vec3 d = vec3(c) + .5 - O.xyz;
        if (O.w > 2.5) {
          ivec3 w = (c + N) % N;
          ring +=
              max(texelFetch(uS, ivec2((w.z % TX) * (N + 2) + w.x + 1, (w.z / TX) * (N + 2) + w.y + 1), 0).y -
                      .05,
                  0.);
          continue;
        }
        if (abs(sdf(O.w, d * m)) > 1.9)
          continue;
        vec2 s = G(c.x, c.y, c.z);
        vec3 g = dot(s, s) * vec3(hill(sdf(O.w, (d + e.xyy) * m)) - hill(sdf(O.w, (d - e.xyy) * m)),
                                  hill(sdf(O.w, (d + e.yxy) * m)) - hill(sdf(O.w, (d - e.yxy) * m)),
                                  hill(sdf(O.w, (d + e.yyx) * m)) - hill(sdf(O.w, (d - e.yyx) * m)));
        f += g;
        t += cross(d, g);
      }
    }
  oF = vec4(f, ring);
  oT = vec4(t, 1);
}
`;
