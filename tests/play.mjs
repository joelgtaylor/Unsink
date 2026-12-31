// Plays the real game in a headless browser: every level must be solvable, and known shortcuts must fail.
//
//   npm run test:play            all levels (slow: the GPU is emulated, so allow about half an hour)
//   npm run test:play -- 1 5     only these levels
//
// Needs a browser once: npx playwright install chromium
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const page_ = new URL('../dist/index.html', import.meta.url).href;
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

async function open(level) {
  const browser = await chromium.launch({ args });
  const page = await browser.newPage({ viewport: { width: 240, height: 120 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/googleapis/, (route) => route.abort());
  // dbg exposes window.D, hold stops the game's own clock, q sets sharpness, l picks the level
  await page.goto(`${page_}?dbg&hold&q=.05&l=${level - 1}`);
  await page.waitForFunction(() => document.getElementById('load').hidden, undefined, { timeout: 120_000 });
  await page.evaluate(helpers);
  return { browser, page, errors };
}

// Runs in the page. The bot uses the same swimming, grabbing and collisions as a player.
function helpers() {
  const yieldToBrowser = () =>
    new Promise((resolve) => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => resolve();
      channel.port2.postMessage(0);
    });
  let frames = 0;
  const wait = async (count = 1) => {
    for (let i = 0; i < count; i++) {
      D.frame(1);
      if (++frames % 3 === 0) await yieldToBrowser();
    }
  };
  const aim = (point) => {
    const d = point.map((x, i) => x - D.me.p[i]);
    D.me.yaw = Math.atan2(d[0], d[2]);
    D.me.pitch = Math.max(-1.35, Math.min(1.35, Math.atan2(d[1], Math.hypot(d[0], d[2]))));
    return Math.hypot(...d);
  };
  const go = async (point, limit = 400, near = 2.5) => {
    D.key.KeyW = 1;
    for (let i = 0; i < limit && aim(point) > near && !D.s.won; i++) await wait();
    D.key.KeyW = 0;
  };
  const until = async (done, limit) => {
    for (let i = 0; i < limit && !done() && !D.s.won; i++) await wait();
  };
  const catchSolid = (index, limit, ready = () => true) =>
    until(() => {
      aim(D.obj[index].p);
      if (D.target() !== index || !ready()) return false;
      D.grab();
      return true;
    }, limit);
  const drop = async (point) => {
    aim(point);
    await wait(12);
    D.grab();
  };
  const ringBell = async () => {
    await go([8, 20, 42], 400, 3);
    await go([8, 19, 33], 200, 3);
    aim([24, 19, 11]);
    await wait(20);
    D.blow();
    await until(() => D.s.bell > 0, 300);
  };
  const reverseUntil = async (done) => {
    D.flip();
    await until(done, 900);
  };
  const playForward = () => {
    if (D.s.dir < 0) D.flip();
  };
  window.bot = { wait, aim, go, until, catchSolid, drop, ringBell, reverseUntil, playForward };
}

// `solve` must win. `cheat` runs first and must not. `reverses` is how many times the solution turns time around.
const LEVELS = {
  1: {
    async cheat() {
      const { go } = bot;
      await go([48, 13, 44], 150);
      await go([48, 14, 70], 90);
    },
    async solve() {
      const { go, reverseUntil } = bot;
      await go([48, 12, 43], 100, 3);
      await reverseUntil(() => D.gates[0].y > 11);
      await go([48, 12, 70], 200);
    },
  },
  2: {
    async cheat() {
      const { aim, wait } = bot;
      for (let i = 0; i < 330 && !D.s.won; i++) {
        aim([48, 50, 62]);
        D.key.KeyW = Math.hypot(48 - D.me.p[0], 62 - D.me.p[2]) > 5 ? 1 : 0;
        await wait();
        if (D.target() >= 0) D.grab();
      }
      D.key.KeyW = 0;
    },
    async solve() {
      const { go, wait, until, catchSolid } = bot;
      await go([48, 51, 55], 300, 1.5);
      await wait(40);
      await go([48, 51, 55], 60, 1);
      await until(() => D.obj[0].p[1] < 16, 200);
      D.flip();
      await catchSolid(0, 900);
    },
  },
  3: {
    reverses: 0,
    async solve() {
      const { go, until, catchSolid, drop } = bot;
      await go([74, 16, 20], 250, 3);
      await catchSolid(0, 30);
      await go([40, 34, 26], 300, 3);
      await go([24, 24, 34], 300, 3);
      await drop([16, 18, 34]);
      await until(() => D.gates[0].y > 14, 300);
      await go([48, 14, 40], 300, 3);
      await go([48, 14, 70], 300);
    },
  },
  4: {
    async solve() {
      const { go, until, catchSolid, drop, reverseUntil } = bot;
      await go([25, 18, 20], 200, 3);
      await catchSolid(0, 900, () => D.obj[0].p[1] < 30);
      await go([48, 20, 40], 300, 3);
      await reverseUntil(() => D.gates[0].y > 12);
      await go([48, 17, 56], 200, 2);
      await drop([48, 9, 60]);
      await until(() => D.gates[1].y > 14, 300);
      await go([48, 14, 69], 200, 2);
      await go([48, 16, 82], 200);
    },
  },
  5: {
    // ring the bell, then race the gate
    async cheat() {
      const { go, ringBell } = bot;
      await go([20, 40, 84], 300, 4);
      await ringBell();
      await go([20, 19, 68], 200, 5);
      await go([26, 16, 84], 200, 4);
      await go([46, 13, 87], 200, 3);
      await go([48, 13, 70], 60);
    },
    async solve() {
      const { go, wait, ringBell, reverseUntil } = bot;
      await go([20, 40, 84], 300, 4);
      await ringBell();
      await go([20, 19, 68], 200, 5);
      await go([26, 16, 84], 200, 4);
      await go([48, 13, 85], 300, 3);
      await wait(60);
      await reverseUntil(() => D.gates[0].y > 11);
      await go([48, 14, 60], 200);
    },
  },
  6: {
    async solve() {
      const { go, wait, until, catchSolid, drop, playForward } = bot;
      await go([15, 48, 60], 500, 3);
      await until(() => D.obj[0].p[1] < 16, 300);
      D.flip();
      await catchSolid(0, 900);
      playForward();
      await go([17, 28, 40], 300, 3);
      await drop([17, 14, 30]);
      await wait(90);
      await go([48, 18, 14], 300, 3);
      await catchSolid(1, 20);
      await go([72, 24, 24], 300, 3);
      await drop([79, 14, 30]);
      await until(() => D.gates[0].y > 14, 300);
      await go([48, 14, 40], 300, 3);
      await go([48, 14, 70], 300);
    },
  },
  7: {
    reverses: 2,
    async solve() {
      const { go, wait, catchSolid, drop, ringBell, reverseUntil, playForward } = bot;
      await go([74, 17, 18], 300, 3);
      await catchSolid(0, 20);
      await go([48, 17, 39], 300, 2.5);
      await reverseUntil(() => D.gates[0].y > 14);
      await go([48, 17, 41], 60, 1);
      await drop([48, 8, 49]);
      playForward();
      await wait(150);
      if (D.gates[0].y < 5) throw Error('the cube did not prop the slab');
      await go([30, 30, 42], 400, 3);
      await ringBell();
      await go([20, 14, 42], 300, 4);
      await go([42, 10, 42], 300, 2.5);
      await go([42, 10, 54], 200, 2.5);
      await go([48, 13, 65], 90, 2.5);
      await wait(60);
      await reverseUntil(() => D.gates[1].y > 11);
      await go([48, 15, 82], 200);
    },
  },
};

async function play(level, name) {
  const { browser, page, errors } = await open(level);
  try {
    await page.evaluate(LEVELS[level][name]);
    const state = await page.evaluate(() => ({ ...D.s, at: D.me.p.map(Math.round), gates: D.gates.map((g) => g.y) }));
    return { ...state, errors };
  } catch (error) {
    return { won: false, errors: [...errors, error.message.split('\n')[0]] };
  } finally {
    await browser.close();
  }
}

const wanted = process.argv.slice(2);
let failed = 0;
for (const level of wanted.length ? wanted : Object.keys(LEVELS)) {
  if (!LEVELS[level]) throw Error(`No level ${level} in ${fileURLToPath(import.meta.url)}`);
  const { cheat, reverses = 1 } = LEVELS[level];
  for (const name of cheat ? ['cheat', 'solve'] : ['solve']) {
    const result = await play(level, name);
    const ok = !result.errors.length && (name === 'cheat' ? !result.won : result.won && result.flips === reverses);
    if (!ok) failed++;
    const what = name === 'cheat' ? 'shortcut fails' : `solved, ${reverses} reversal${reverses === 1 ? '' : 's'}`;
    console.log(`${ok ? 'ok  ' : 'FAIL'} level ${level}: ${what}`);
    if (!ok) console.log(JSON.stringify(result));
  }
}
process.exit(failed ? 1 : 0);
