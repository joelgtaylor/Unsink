/* ───────── main loop ───────── */
let last = 0,
  hud = 0,
  sub = 0,
  paused = 0,
  revT = 0;
function world(n) {
  if (!n) return;
  if (dir > 0) {
    solids(n);
    forward(n);
    if (heat > 0.03 || len > 1500) cooling = true;
    if (heat < 0.014 && len < 800) cooling = false;
    if (cooling) run(5, 0, 0.045);
    forces();
  } else
    for (let i = 0; i < n; i++)
      if (!backward()) {
        dir = 1;
        paused = 0.8;
        quiet = 0;
        humTo(false);
        say('The very beginning');
        label();
        break;
      }
}
function tick(now) {
  if (dead) return;
  requestAnimationFrame(tick);
  if (document.hidden) {
    last = 0;
    return;
  }
  const ms = last ? now - last : 16.7;
  last = now;
  if (ms < 1) return;
  if (ms < 250) govern(ms);
  ema = mix(ema, ms, 0.06);
  const dt = Math.min(ms, 50) / 1000;
  frame++;
  age += dt;
  time += dt;
  fade = Math.min(1, fade + dt * 0.9);
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.add('off');
  rev = mix(rev, dir < 0 ? 1 : 0, Math.min(1, dt * 6));
  swim(dt);
  const d = Math.min(devicePixelRatio || 1, 3.5),
    w = Math.max(2, Math.round(innerWidth * d)),
    h = Math.max(2, Math.round(innerHeight * d));
  if (w !== W || h !== Hh) {
    W = cv.width = w;
    Hh = cv.height = h;
  }
  handPose(dt);
  if (playing && !Q.has('hold')) {
    spent += dt;
    if (paused > 0) paused -= dt;
    else {
      revT = dir < 0 ? revT + dt : 0;
      const live = dir < 0 && (bell > 0 || gates.some((g) => g.moving));
      if (live) revT = 0;
      sub += dt * 240 * load * (live ? 0.65 : dir < 0 ? Math.min(2.2, 1.2 + revT * 0.3) : 1);
      const n = Math.min(Math.floor(sub), 10);
      sub -= Math.floor(sub);
      world(n);
    }
    if (spent > 75 && spent < 76 && !hinted) {
      hinted = true;
      $('lt').textContent = L_.h;
    }
  }
  render(Q.has('q') ? +Q.get('q') : full ? 1 : q);
  if (frame % 8 === 0) measure();
  if ((hud += ms) > 120) {
    hud = 0;
    $('ct').textContent = clock.toFixed(1);
    const t = held < 0 && playing ? target() : -1;
    $('grab').disabled = held < 0 && t < 0;
    $('grab').textContent = held >= 0 ? 'Let go' : t >= 0 ? 'Grab ' + NAME[obj[t].k] : 'Grab';
    $('info').textContent = Math.round(1000 / ema) + ' fps, ' + R.w + ' × ' + R.h;
  }
}

const keys = Object.keys(P),
  t0 = performance.now();
(function wait() {
  const n = keys.filter((k) => !par || gl.getProgramParameter(P[k].p, par.COMPLETION_STATUS_KHR)).length;
  $('load').style.setProperty('--p', (n / keys.length) * 90 + '%');
  if (n < keys.length && performance.now() - t0 < 45000) return setTimeout(wait, 40);
  for (const k of keys)
    if (!gl.getProgramParameter(P[k].p, gl.LINK_STATUS)) {
      console.error(k, gl.getShaderInfoLog(P[k].f) || gl.getProgramInfoLog(P[k].p));
      fail('A shader failed to compile on this GPU (' + k + ').');
    }
  $('lmsg').textContent = 'Filling the room';
  setTimeout(() => {
    alloc();
    build(clamp(+(Q.get('l') || Object.keys(save.done).length % LEVELS.length), 0, LEVELS.length - 1) | 0);
    $('ln').textContent = li + 1 + '. ' + L_.n;
    $('lt').textContent = L_.t;
    label();
    if (Q.has('dbg')) {
      $('hud').hidden = false;
      playing = true;
    } else menu(true);
    $('load').style.opacity = 0;
    setTimeout(() => {
      if (!dead && $('load').style.opacity === '0') $('load').hidden = true;
    }, 600);
    requestAnimationFrame(tick);
  }, 30);
})();
if (Q.has('dbg'))
  window.D = {
    gl,
    cam,
    me,
    flip,
    grab,
    blow,
    target,
    world,
    view,
    build,
    swim,
    handPose,
    get obj() {
      return obj;
    },
    get gates() {
      return gates;
    },
    get s() {
      return {
        clock: +clock.toFixed(2),
        dir,
        held,
        won,
        hist: hist.length,
        quiet: +quiet.toFixed(1),
        bell: +bell.toFixed(2),
        bellAmt: +bellAmt.toFixed(1),
        heat: +heat.toFixed(4),
        len: +len.toFixed(0),
        flips,
      };
    },
    key,
    setCam,
    rayT,
    frame(n = 1) {
      for (let i = 0; i < n; i++) {
        time += 1 / 60;
        swim(1 / 60);
        handPose(1 / 60);
        if (playing) {
          if (paused > 0) paused -= 1 / 60;
          else world(dir < 0 ? (bell > 0 || gates.some((g) => g.moving) ? 3 : 8) : 4);
        }
        view();
        if (i % 6 === 0) measure();
        gl.finish();
      }
    },
  };
