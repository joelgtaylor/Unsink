const $ = (i) => document.getElementById(i),
  Q = new URLSearchParams(location.search);
const fail = (m) => {
  const l = $('load');
  l.hidden = false;
  l.style.opacity = 1;
  $('lmsg').textContent = m;
  l.querySelector('i').hidden = true;
  throw Error(m);
};
const cv = $('c'),
  gl = cv.getContext('webgl2', {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  });
if (!gl) fail('This browser has no WebGL 2, which the simulation needs. Open it in Chrome.');
if (!gl.getExtension('EXT_color_buffer_float'))
  fail('This GPU cannot draw to float textures, which the simulation needs.');
const par = gl.getExtension('KHR_parallel_shader_compile');
try {
  gl.drawingBufferColorSpace = 'display-p3';
} catch (e) {}
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
