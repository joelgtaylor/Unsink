/* ───────── interface ───────── */
let save = { done: {}, full: true, sound: true };
try {
  Object.assign(save, JSON.parse(localStorage.getItem('unsink') || '{}'));
} catch (e) {}
full = Q.has('q') ? false : save.full;
sound = save.sound;
const keep = () => {
  try {
    localStorage.setItem('unsink', JSON.stringify(save));
  } catch (e) {}
};
let sayT = 0,
  hinted = false;
const say = (t, s = 2.4) => {
  $('say').textContent = t;
  $('say').classList.remove('off');
  sayT = s;
};
const opts = () => {
  $('oQ').innerHTML = 'Sharpness <b>' + (full ? 'full' : 'auto') + '</b>';
  $('oS').innerHTML = 'Sound <b>' + (sound ? 'on' : 'off') + '</b>';
  $('lvls').innerHTML = LEVELS.map(
    (l, i) =>
      `<button data-i="${i}" class="${i === li ? 'now' : save.done[i] ? 'done' : ''}">${i + 1}. ${l.n}</button>`,
  ).join('');
};
function menu(on) {
  playing = !on && !won;
  $('menu').hidden = !on;
  $('hud').hidden = on;
  $('win').hidden = true;
  if (on) {
    opts();
    dropPointers();
    humTo(false);
  }
}
function play(i) {
  $('lmsg').textContent = 'Filling the room';
  $('load').querySelector('i').hidden = true;
  $('load').hidden = false;
  $('load').style.opacity = 1;
  $('menu').hidden = true;
  $('win').hidden = true;
  playing = false;
  setTimeout(() => {
    build(i);
    hinted = false;
    $('ln').textContent = i + 1 + '. ' + L_.n;
    $('lt').textContent = L_.t;
    $('hud').hidden = false;
    label();
    fade = 0;
    $('load').style.opacity = 0;
    setTimeout(() => {
      $('load').hidden = true;
    }, 500);
    acc = [];
    last = 0;
    playing = true;
  }, 60);
}
$('lvls').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  wake();
  const i = +b.dataset.i;
  if (i === li && !won && clock > 0) menu(false);
  else play(i);
};
$('menuB').onclick = () => menu(true);
$('oR').onclick = () => {
  wake();
  play(li);
};
$('wM').onclick = () => menu(true);
$('wG').onclick = () => {
  wake();
  play((li + 1) % LEVELS.length);
};
$('oQ').onclick = () => {
  full = !full;
  save.full = full;
  keep();
  opts();
};
$('oS').onclick = () => {
  sound = !sound;
  save.sound = sound;
  keep();
  opts();
  if (sound) {
    wake();
    tone(440, 0.3, 0.3);
  }
};
$('oF').onclick = () => {
  const d = document;
  (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen({ navigationUI: 'hide' }))?.catch?.(
    () => {
      $('oF').textContent = 'Unavailable';
    },
  );
};
if (!document.fullscreenEnabled) $('oF').hidden = true;
const label = () => {
  $('hud').classList.toggle('rev', dir < 0);
  $('rew').textContent = dir < 0 ? 'Play forward' : 'Reverse time';
};
const flip = () => {
  if (!playing) return;
  if (dir > 0 && !hist.length) return;
  dir = -dir;
  events = [];
  if (dir < 0) flips++;
  else quiet = 0;
  humTo(dir < 0);
  label();
};
$('rew').onclick = flip;
const eye = (o) => {
  const d = add(o.p, me.p, -1),
    l = Math.hypot(...d);
  return { d: d.map((x) => x / l), l };
};
function target() {
  let best = -1,
    bs = 1e9;
  obj.forEach((o, i) => {
    if (!o.live || o.k === 3 || o.p[1] > YS + 2) return;
    const e = eye(o);
    if (e.l > 14.5 || dot(e.d, cam.f) < 0.55 || rayT(me.p, e.d, e.l - REACH[o.k]) < e.l - REACH[o.k] - 0.3) return;
    const s = e.l * (2 - dot(e.d, cam.f));
    if (s < bs) {
      bs = s;
      best = i;
    }
  });
  return best;
}
function grab() {
  if (!playing) return;
  if (held >= 0) {
    const o = obj[held];
    o.v = me.v.map((x) => clamp((x / 48) * 0.5, -0.2, 0.2));
    o.w = [0, 0, 0];
    o.floor = hist.length;
    held = -1;
    quiet = 0;
    return;
  }
  const i = target();
  if (i < 0) return;
  held = i;
  const o = obj[i];
  o.track = null;
  o.floor = hist.length;
  quiet = 0;
  tone(330, 0.15, 0.2);
  if (o.k === 2) win();
  else if (li === 3 && !hinted) {
    hinted = true;
    say('Time can’t touch what you hold');
  }
}
$('grab').onclick = grab;
let ringAt = -9;
const blow = () => {
  if (!playing) return;
  if (dir < 0) {
    say('Not while time runs backwards');
    return;
  }
  if (time - ringAt < 0.6) return;
  const c = add(me.p, cam.f, 10);
  if (
    rayT(me.p, cam.f, 14) < 14 ||
    c[1] < FL + 6 ||
    c[1] > YS - 5 ||
    Math.min(c[0], c[2]) < 8 ||
    Math.max(c[0], c[2]) > N - 8
  ) {
    say('Not enough room for a ring');
    return;
  }
  ringAt = time;
  blowT = 1;
  ringT = 0;
  armed = 1;
  quiet = 0;
  events.push(ringEv(c, cam.f, 5));
  tone(150, 0.5, 0.3);
};
$('ring').onclick = blow;
function win() {
  if (won) return;
  won = true;
  playing = false;
  dir = 1;
  humTo(false);
  save.done[li] = 1;
  keep();
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 1.4, 0.25), i * 130));
  dropPointers();
  setTimeout(() => {
    const last = li === LEVELS.length - 1;
    $('wn').textContent = last ? 'That was the last pearl' : 'Pearl found';
    $('wt').textContent =
      `${L_.n}, in ${spent < 60 ? Math.round(spent) + ' seconds' : Math.floor(spent / 60) + ' min ' + Math.round(spent % 60) + ' s'}, reversing time ${flips === 1 ? 'once' : flips === 2 ? 'twice' : flips + ' times'}.`;
    $('wG').textContent = last ? 'Play again' : 'Next room';
    $('hud').hidden = true;
    $('win').hidden = false;
  }, 900);
}

const st = { id: -1, x: 0, y: 0, dx: 0, dy: 0 },
  lk = { id: -1, x: 0, y: 0, vx: 0, vy: 0 },
  key = {};
const dropPointers = () => {
  st.id = lk.id = -1;
  st.dx = st.dy = 0;
  $('stick').style.opacity = 0;
  for (const k in key) key[k] = 0;
};
cv.addEventListener('pointerdown', (e) => {
  if (!playing) return;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch (_) {}
  if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 && st.id < 0) {
    st.id = e.pointerId;
    st.x = e.clientX;
    st.y = e.clientY;
    st.dx = st.dy = 0;
    const s = $('stick');
    s.style.left = e.clientX + 'px';
    s.style.top = e.clientY + 'px';
    s.style.opacity = 1;
    s.firstChild.style.transform = '';
  } else if (lk.id < 0) {
    lk.id = e.pointerId;
    lk.x = e.clientX;
    lk.y = e.clientY;
  }
});
cv.addEventListener('pointermove', (e) => {
  if (e.pointerId === st.id) {
    let x = e.clientX - st.x,
      y = e.clientY - st.y;
    const l = Math.hypot(x, y),
      k = l > 52 ? 52 / l : 1;
    x *= k;
    y *= k;
    st.dx = x / 52;
    st.dy = y / 52;
    $('stick').firstChild.style.transform = `translate(${x}px,${y}px)`;
  } else if (e.pointerId === lk.id) {
    const x = e.clientX - lk.x,
      y = e.clientY - lk.y;
    lk.x = e.clientX;
    lk.y = e.clientY;
    lk.vx += -x * 0.0052;
    lk.vy += -y * 0.0046;
  }
});
const up = (e) => {
  if (e.pointerId === st.id) {
    st.id = -1;
    st.dx = st.dy = 0;
    $('stick').style.opacity = 0;
  }
  if (e.pointerId === lk.id) lk.id = -1;
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  key[e.code] = 1;
  if (e.code === 'KeyR') flip();
  if (e.code === 'KeyE') grab();
  if (e.code === 'KeyF') blow();
  if (e.code === 'Escape' && !won && L_) menu($('menu').hidden);
});
addEventListener('keyup', (e) => {
  key[e.code] = 0;
});
addEventListener('blur', dropPointers);
let dead = false;
cv.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  dead = true;
  $('load').hidden = false;
  $('load').style.opacity = 1;
  $('lmsg').textContent = 'The graphics driver reset. Reload the page to go again.';
});
