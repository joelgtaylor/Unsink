/* ───────── picture ───────── */
const DRAW =
  H +
  SHAPE +
  `
uniform sampler2D uS;
uniform vec2 uRes;
uniform vec3 uCam, uI0, uI1;
uniform mat3 uBasis;
uniform float uTan, uF, uT;
uniform int uSteps, uBn;
uniform vec4 uBx[NB], uBh[NB], uG, uHa[NHC], uHb[NHC], uHs[2];
out vec4 o;
const vec2 AT = 1. / vec2(${TX * (N + 2)}., ${TY * (N + 2)}.);
vec4 S(vec3 p) {
  p.xz = mod(p.xz, Nf);
  float z = p.z - .5, a = floor(z);
  vec2 q = vec2(p.x + 1., clamp(p.y, 1., Nf - 1.) + 1.);
  float a0 = mod(a, Nf), a1 = mod(a + 1., Nf);
  const float X = float(TX), B = Nf + 2.;
  return mix(textureLod(uS, (vec2(mod(a0, X), floor(a0 / X)) * B + q) * AT, 0.),
             textureLod(uS, (vec2(mod(a1, X), floor(a1 / X)) * B + q) * AT, 0.), z - a);
}
float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715))));
}
float h2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
const vec3 SUN = normalize(vec3(.30, 1., .24)), PG = vec3(1., .80, .50);
float ca(vec2 p, float t) {
  p *= .06544985;
  p += .35 * sin(p.yx * 3. + t * .3);
  float a = sin(p.x * 5. + t) + sin(p.y * 6. - t * .8) + sin(p.x * 4. + p.y * 5. + t * .6) +
            sin(p.x * 7. - p.y * 3. - t * .5);
  float r = clamp(1. - abs(a) * .55, 0., 1.);
  return r * r * r;
}
vec3 water(vec3 d) {
  float u = d.y * .5 + .5;
  return mix(vec3(.0015, .010, .020), vec3(.006, .060, .090), smoothstep(.12, .85, u)) +
         vec3(.03, .15, .17) * pow(max(dot(d, SUN), 0.), 9.) * .45;
}
vec3 sky(vec3 d) {
  return vec3(.05, .20, .27) +
         vec3(1.6, 1.4, 1.05) * (pow(max(dot(d, SUN), 0.), 420.) * 5. + pow(max(dot(d, SUN), 0.), 14.) * .07);
}
vec3 pearl(vec2 s) {
  vec2 n = s / max(length(s), 1e-3);
  return max(vec3(.40, .46, .52) + n.x * vec3(.36, -.02, -.18) + n.y * vec3(-.16, .14, .24), .02);
}
float box(vec3 ro, vec3 im, vec3 h) {
  vec3 n = im * ro, k = abs(im) * h, a = -n - k, b = -n + k;
  float t = max(a.x, max(a.y, a.z)), e = min(b.x, min(b.y, b.z));
  return t < e && t > 0. ? t : 1e9;
}
float sunny(vec3 p) {
  vec3 im = 1. / SUN;
  for (int i = 0; i < uBn; i++)
    if (box(p - uBx[i].xyz, im, uBh[i].xyz) < 1e8)
      return 0.;
  return 1.;
}
bool inside(vec3 p) {
  return all(greaterThan(p, uI0)) && all(lessThan(p, uI1));
}
vec3 light(vec3 p, vec3 n, float w) {
  float sh = sunny(p + n * .06), c = ca(p.xz - p.y * SUN.xz, uT), dp = .55 + .45 * exp((p.y - YS) * .02);
  vec3 a = vec3(.13, .29, .34) * (1.1 + .5 * n.y) * (inside(p + n * .3) ? .42 : 1.) * dp;
  vec3 l = a + vec3(1.0, 1.45, 1.3) * max(dot(n, SUN) * (1. - w) + w, 0.) * sh * (.40 + 1.7 * c) * dp;
  if (uG.w > 0.) {
    vec3 d = uG.xyz - p;
    float r = dot(d, d);
    l += PG * 1.9 * max(dot(n, normalize(d)) * .8 + .2, 0.) * uG.w / (1. + r * .022);
  }
  return l;
}
vec3 stone(vec3 p, vec3 n) {
  vec3 a = abs(n);
  vec2 u = a.y > .5 ? p.xz : (a.x > .5 ? p.zy : p.xy);
  vec2 s = a.y > .5 ? vec2(7., 7.) : vec2(8., 4.);
  vec2 g = u / s;
  g.x += .5 * mod(floor(g.y), 2.);
  vec2 i = floor(g), f = (fract(g) - .5) * s;
  vec2 e = s * .5 - abs(f);
  float m = smoothstep(.10, .42, min(e.x, e.y)), t = h2(i + a.xy * 17.),
        v = vn(u * .55) * .6 + vn(u * 2.1) * .4;
  vec3 c = mix(vec3(.30, .31, .28), vec3(.46, .42, .34), t) * (.62 + .62 * v);
  c = mix(c, vec3(.10, .23, .13), smoothstep(.45, .85, vn(u * .21 + 7.) + (a.y > .5 ? .12 : 0.)) * .75);
  return c * mix(.52, 1., m);
}
/* Glove anatomy in view space: a flattened palm and separate articulated digits. */
float handCap(vec3 p, int i) {
  vec3 q = p - uHa[i].xyz, b = uHb[i].xyz - uHa[i].xyz;
  float h = clamp(dot(q, b) / max(dot(b, b), 1e-6), 0., 1.);
  return length(q - b * h) - mix(uHa[i].w, uHb[i].w, h);
}
float handJoin(float a, float b, float width) {
  float k = max(width - abs(a - b), 0.) / width;
  return min(a, b) - k * k * width * .25;
}
/* the palm narrows from the knuckles to the wrist */
float palmTaper(float along) {
  return mix(.74, 1.06, smoothstep(-1., .7, along));
}
float hands(vec3 p, int a, out float sl) {
  vec3 q = p - uHa[a].xyz, f = uHb[a].xyz, n = uHa[a + 1].xyz;
  vec3 local = vec3(dot(q, f), dot(q, cross(n, f)), dot(q, n));
  vec3 r = vec3(uHb[a].w, uHa[a].w, uHa[a + 1].w);
  local.y /= palmTaper(local.x / r.x);
  float k0 = length(local / r), k1 = length(local / (r * r));
  float palm = k1 > 1e-5 ? k0 * (k0 - 1.) / k1 : -r.z;
  palm = handJoin(palm, handCap(p, a + 2), .07);
  float digits = 1e3;
  for (int j = 0; j < 4; j++) {
    int i = a + 3 + j * 3;
    float finger = handJoin(handCap(p, i), handCap(p, i + 1), .025);
    finger = handJoin(finger, handCap(p, i + 2), .025);
    digits = min(digits, finger);
  }
  float thumb = handJoin(handCap(p, a + 15), handCap(p, a + 16), .045);
  float d = handJoin(palm, min(digits, thumb), .045);
  float sleeve = handCap(p, a + ${NH - 1});
  sl = sleeve < d ? 1. : 0.;
  return handJoin(d, sleeve, .065);
}
/* Orange seams on the back of the glove: a panel on the hand, and a line down each side of every digit. */
float seam(vec3 p, int a, float blur) {
  vec3 q = p - uHa[a].xyz, f = uHb[a].xyz, n = uHa[a + 1].xyz;
  vec2 r = vec2(uHb[a].w, uHa[a].w), u = vec2(dot(q, f), dot(q, cross(n, f))) / r;
  u.y /= palmTaper(u.x);
  // a rounded shield rather than an oval, open at the wrist
  vec2 v = abs(vec2(u.x - .04, u.y)) / vec2(.74, .72);
  float k = pow(pow(v.x, 3.) + pow(v.y, 3.), 1. / 3.);
  float line = abs(k - 1.) * .72 * mix(r.y, r.x, smoothstep(.6, 1., v.x)) + .05 * smoothstep(-.45, -.62, u.x), up = -dot(q, n);
  float best = length(vec3(u, up / uHa[a + 1].w)) - 1.;
  best *= uHa[a + 1].w;
  for (int i = a + 3; i < a + ${NH - 1}; i++) {
    float d = handCap(p, i);
    if (d < best) {
      best = d;
      vec3 b = uHb[i].xyz - uHa[i].xyz, w = p - uHa[i].xyz;
      float h = clamp(dot(w, b) / dot(b, b), 0., 1.);
      w -= b * h;
      line = abs(abs(dot(w, normalize(cross(n, b)))) - .66 * mix(uHa[i].w, uHb[i].w, h));
      up = -dot(w, n);
    }
  }
  return smoothstep(.0055 + blur, .0055 - blur * .3, line) * smoothstep(0., .02, up);
}
void main() {
  vec2 u = (2. * gl_FragCoord.xy - uRes) / sqrt(uRes.x * uRes.y) * uTan;
  vec3 rv = normalize(vec3(u, 1.)), rd = normalize(uBasis * rv), ro = uCam;
  rd += vec3(lessThan(abs(rd), vec3(2e-5))) * 4e-5;
  vec3 im = 1. / rd;
  const float far = 68.;
  float tH = far, tE = 1e4, sl = 0.;
  int kind = 0, hit = -1;
  vec3 hq = vec3(0), hn = vec3(0);
  // 1 sand  2 surface  3 cistern wall  4 block  5 solid  6 pearl  7 hand
  if (rd.y < -1e-4) {
    tE = (FL - .6 - ro.y) / rd.y;
    kind = 1;
  } else if (rd.y > 1e-4) {
    tE = (YS + 3. - ro.y) / rd.y;
    kind = 2;
  }
  {
    float x = ((rd.x > 0. ? Nf - 1.6 : 1.6) - ro.x) * im.x, z = ((rd.z > 0. ? Nf - 1.6 : 1.6) - ro.z) * im.z,
          t = min(x, z);
    if (t < tE) {
      tE = t;
      kind = 3;
      hn = x < z ? vec3(-sign(rd.x), 0, 0) : vec3(0, 0, -sign(rd.z));
    }
  }
  for (int i = 0; i < uBn; i++) {
    float t = box(ro - uBx[i].xyz, im, uBh[i].xyz);
    if (t < tE) {
      tE = t;
      kind = 4;
      hit = i;
    }
  }
  for (int i = 0; i < NO; i++) {
    if (uO[i].w < 0.)
      continue;
    vec3 oc = uO[i].xyz - ro;
    float b = dot(oc, rd), r2 = 18. - (dot(oc, oc) - b * b);
    if (r2 < 0. || b < -4.2)
      continue;
    r2 = sqrt(r2);
    float t = max(b - r2, 0.), e = min(b + r2, tE);
    for (int k = 0; k < 30 && t < e; k++) {
      vec3 q = (rd * t - oc) * uM[i];
      float d = sdf(uO[i].w, q);
      if (d < .01 + t * .0006) {
        tE = t;
        kind = 5;
        hit = i;
        hq = q;
        break;
      }
      t += d;
    }
  }
  if (uG.w > 0.) {
    vec3 oc = ro - uG.xyz;
    float b = dot(oc, rd), h = b * b - dot(oc, oc) + 3.6;
    if (h > 0.) {
      float t = -b - sqrt(h);
      if (t > 0. && t < tE) {
        tE = t;
        kind = 6;
      }
    }
  }
  for (int s = 0; s < 2; s++) {
    float b = dot(uHs[s].xyz, rv), r2 = uHs[s].w * uHs[s].w - (dot(uHs[s].xyz, uHs[s].xyz) - b * b);
    if (r2 < 0.)
      continue;
    r2 = sqrt(r2);
    float t = max(b - r2, .35), e = min(b + r2, tE), q;
    for (int k = 0; k < 80 && t < e; k++) {
      float d = hands(rv * t, s * ${NH}, q);
      if (d < .004) {
        tE = t;
        kind = 7;
        hit = s;
        sl = q;
        break;
      }
      t += d * .92;
    }
  }
  tH = min(tE, far);
  vec3 col = vec3(0), wc = water(rd);
  float T = 1.;
  float t = 2.6, g = 2. * far / float(uSteps), jit = fract(ign(gl_FragCoord.xy) + uF * .618034);
  for (int i = 0; i < uSteps; i++) {
    float ds = g * (.42 + 1.16 * t / far);
    float tt = t + ds * jit;
    if (tt > tH || T < .025)
      break;
    vec3 p = ro + rd * tt;
    vec4 s = S(p);
    float near = smoothstep(4., 10., tt);
    float w = smoothstep(.10, .25, s.y) * near;
    if (w > .002) {
      vec3 c = mix(vec3(.80, .09, .008), vec3(1.05, .46, .085), w * w * w);
      col += T * c * w * ds * .50;
      T *= exp(-w * ds * .42);
    }
    float k = (s.x - .30) / .13, band = exp(-k * k) * near;
    if (band > .04) {
      vec3 n = vec3(S(p + vec3(1, 0, 0)).x, S(p + vec3(0, 1, 0)).x, S(p + vec3(0, 0, 1)).x) -
               vec3(S(p - vec3(1, 0, 0)).x, S(p - vec3(0, 1, 0)).x, S(p - vec3(0, 0, 1)).x);
      n = -n / max(length(n), 1e-4);
      float c = abs(dot(n, rd)), rim = pow(1. - c, 2.5), a = band * ds * (.010 + .20 * rim) * (1. - .75 * w);
      col += T * pearl(s.zw) * (.25 + .8 * rim) * a * 1.1;
      T *= exp(-a * .8);
    }
    float dn = s.x - 1., depth = exp((p.y - YS) * .017);
    bool in_ = inside(p);
    col += T * ds *
           (vec3(.06, .42, .80) * clamp(dn - .03, 0., .6) * .055 * near +
            (in_ ? 0. : 1.) * vec3(.10, .42, .44) * ca(p.xz - p.y * SUN.xz, uT) * depth * depth * .0085);
    float f = exp(-ds * .021);
    col += T * (1. - f) * wc * (.45 + .65 * depth) * (in_ ? .5 : 1.);
    T *= f;
    t += ds;
  }
  vec3 p = ro + rd * tE, e = wc;
  if (kind == 2)
    e = sky(rd);
  else if (kind == 1) {
    vec2 q = p.xz * .0655;
    float rp = sin(q.x * 9. + 2.2 * sin(q.y * 4.) + 1.3 * sin(q.y * 7. + q.x * 3.)) * .5 + .5;
    vec3 al = mix(vec3(.24, .22, .17), vec3(.50, .45, .33), rp * .7 + vn(p.xz * 2.3) * .3);
    float sh = 1.;
    for (int i = 0; i < NO; i++)
      if (uO[i].w >= 0.) {
        vec3 d = uO[i].xyz - p;
        d.xz -= d.y * SUN.xz;
        sh *= 1. - .65 * exp(-dot(d.xz, d.xz) / (9. + d.y * d.y * .35)) / (1. + max(d.y - 4., 0.) * .04);
      }
    e = al * light(p, vec3(0, 1, 0), 0.) * sh;
  } else if (kind == 3)
    e = stone(p, hn) * light(p, hn, .12) * .9;
  else if (kind == 4) {
    vec3 c = uBx[hit].xyz, h = uBh[hit].xyz, d = (p - c) / h, a = abs(d);
    vec3 n = a.x > a.y && a.x > a.z ? vec3(sign(d.x), 0, 0)
                                    : (a.y > a.z ? vec3(0, sign(d.y), 0) : vec3(0, 0, sign(d.z)));
    float ty = uBx[hit].w;
    vec3 al = stone(p, n);
    if (ty > .5 && ty < 1.5) {
      vec2 q = abs(n.x) > .5 ? p.zy - c.zy : p.xy - c.xy;
      vec2 r = abs(fract(q / 3.6) - .5) * 3.6;
      al = vec3(.56, .27, .09) * (.72 + .3 * vn(q * 1.7 + p.z));
      al = mix(al, vec3(.86, .62, .30), smoothstep(.5, .35, length(r)));
      al = mix(al, vec3(.16, .42, .34), smoothstep(.55, .9, vn(q * .5 + 3.)) * .6);
    }
    e = al * light(p, n, 0.);
    if (ty > 1.5 && ty < 2.5) {
      vec2 q = p.xz - c.xz;
      float r = length(q);
      al = mix(vec3(.55, .33, .14), vec3(.16), smoothstep(h.x * .80, h.x * .86, max(abs(q.x), abs(q.y))));
      e = al * light(p, n, 0.);
      float rg = smoothstep(.5, .2, abs(r - h.x * .55));
      e += mix(vec3(.02, .16, .18), vec3(2.2, 1.2, .4), uBh[hit].w) * rg * step(.5, n.y);
    }
    if (ty > .5 && ty < 1.5 && dot(n, rd) < 0.)
      e += vec3(.05, .035, .02);
  } else if (kind == 5) {
    vec3 q = hq;
    float kk = uO[hit].w;
    vec2 h = vec2(1, -1) * .01;
    vec3 n = normalize(h.xyy * sdf(kk, q + h.xyy) + h.yyx * sdf(kk, q + h.yyx) + h.yxy * sdf(kk, q + h.yxy) +
                       h.xxx * sdf(kk, q + h.xxx));
    n = uM[hit] * n;
    vec3 al = kk < .5    ? mix(vec3(.80, .085, .03), vec3(.85, .82, .75), smoothstep(.5, .42, abs(q.y)))
              : kk < 1.5 ? vec3(.92, .55, .06)
              : kk < 2.5 ? vec3(.95, .88, .78)
                         : vec3(1., .40, .07);
    if (kk > .5 && kk < 1.5) {
      vec3 a = abs(q);
      float m = max(a.x, max(a.y, a.z));
      vec2 f = a.x == m ? a.yz : (a.y == m ? a.xz : a.xy);
      al = mix(al, vec3(.30, .13, .03), smoothstep(.12, .0, abs(max(f.x, f.y) - 1.75)));
    }
    float me = kk > 2.5 ? .8 : 0., fr = .04 + .96 * pow(1. - max(-dot(n, rd), 0.), 5.);
    vec3 rf = reflect(rd, n);
    float sp = pow(max(dot(rf, SUN), 0.), 90.) * 5.;
    e = al * (1. - me * .6) * light(p, n, .15) * 1.15 +
        (water(rf) * 2.2 + vec3(.5, .9, .9) * smoothstep(.55, 1., rf.y) * .6) * mix(vec3(fr), al, me) + sp;
    if (kk > 2.5)
      e += vec3(.16, .06, .012);
    if (kk > 1.5 && kk < 2.5)
      e = PG * (1.3 + .9 * fr);
  } else if (kind == 6) {
    vec3 n = normalize(p - uG.xyz);
    e = PG * (1.5 + 1.2 * pow(1. - max(-dot(n, rd), 0.), 2.)) +
        pow(max(dot(reflect(rd, n), SUN), 0.), 60.) * 3.;
  } else if (kind == 7) {
    vec3 q = rv * tE;
    float z;
    int a = hit * ${NH};
    vec2 h = vec2(1, -1) * .006;
    vec3 n = normalize(h.xyy * hands(q + h.xyy, a, z) + h.yyx * hands(q + h.yyx, a, z) +
                       h.yxy * hands(q + h.yxy, a, z) + h.xxx * hands(q + h.xxx, a, z));
    float facing = max(-dot(n, rv), 0.), rim = pow(1. - facing, 3.);
    vec3 nw = uBasis * n;
    vec3 al = mix(vec3(.014, .016, .019), vec3(.035, .042, .050), sl);
    float cu = length(q - uHb[a + ${NH - 1}].xyz);
    vec3 lit = light(p, nw, .25) * 1.25 + vec3(.10, .16, .18);
    if (sl > .5) {
      if (cu < .30)
        al = vec3(.70, .13, .035);
      e = al * lit + rim * vec3(.05, .13, .15);
    } else {
      // neoprene: nearly black, with a broad soft sheen from the light above
      float thread = seam(q, a, tE * 1.3 / sqrt(uRes.x * uRes.y));
      float gloss = max(dot(reflect(rd, nw), SUN), 0.);
      vec3 sheen = vec3(.66, .80, .84) * (pow(gloss, 5.) * .06 + pow(gloss, 28.) * .18) +
                   vec3(.12, .17, .19) * pow(1. - facing, 2.) * .40;
      e = mix(al * lit + sheen * (.35 + .65 * min(lit, 1.)), vec3(.80, .14, .018) * min(lit, 1.1), thread);
    }
    o = vec4(col + T * e, 1);
  }
  if (kind != 7)
    e = mix(wc * (.45 + .65 * exp((clamp(p.y, FL, YS) - YS) * .017)), e, exp(-max(tE - far, 0.) * .02));
  col += T * e;
  if (uG.w > 0.) {
    vec3 d = uG.xyz - ro;
    float b = dot(d, rd);
    if (b > 0. && b < tE + 2.5) {
      float r = max(dot(d, d) - b * b, 0.);
      col += PG * uG.w * (.30 / (1. + r * .55) + .05 * exp(-r * .012)) * exp(-b * .012);
    }
  }
  o = vec4(min(col, 30.), 1);
}
`;
const DOWN =
  H +
  `
uniform sampler2D uS;
uniform vec2 uPx;
uniform float uTh;
out vec4 o;
vec3 g(vec2 d) {
  vec3 c = texture(uS, gl_FragCoord.xy * uPx * 2. + d * uPx).rgb;
  if (uTh > 0.) {
    float m = max(c.r, max(c.g, c.b));
    c *= max(m - uTh, 0.) / max(m, 1e-4);
  }
  return c;
}
void main() {
  o = vec4((g(vec2(0)) * 4. + g(vec2(1.)) + g(vec2(-1.)) + g(vec2(1, -1)) + g(vec2(-1, 1))) / 8., 1);
}
`;
const UP =
  H +
  `
uniform sampler2D uS;
uniform vec2 uPx, uOut;
out vec4 o;
vec3 g(float x, float y) {
  return texture(uS, gl_FragCoord.xy * uOut + vec2(x, y) * uPx).rgb;
}
void main() {
  o = vec4((g(-1., -1.) + g(1., -1.) + g(-1., 1.) + g(1., 1.) +
            2. * (g(-1., 0.) + g(1., 0.) + g(0., -1.) + g(0., 1.)) + 4. * g(0., 0.)) /
               16.,
           .8);
}
`;
const POST =
  H +
  `
uniform sampler2D uS, uBl;
uniform vec2 uRes, uPx;
uniform float uE, uF, uRev;
out vec4 o;
vec3 aces(vec3 x) {
  return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.);
}
void main() {
  vec2 u = gl_FragCoord.xy / uRes, d = u - .5;
  vec2 k = d * dot(d, d) * (.006 + .05 * uRev);
  vec3 c = vec3(texture(uS, u + k).r, texture(uS, u).g, texture(uS, u - k).b) + texture(uBl, u).rgb * .07;
  c *= uE * (1. - .35 * smoothstep(.2, 1., dot(d, d) * 2.));
  c = mix(c, vec3(dot(c, vec3(.3, .55, .15))) * vec3(.75, 1., 1.3), uRev * .45);
  c = pow(aces(max(c, 0.)), vec3(1. / 2.2));
  float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uF * 5.588, vec2(.06711056, .00583715)))) - .5;
  o = vec4(c + g * .012, 1);
}
`;
