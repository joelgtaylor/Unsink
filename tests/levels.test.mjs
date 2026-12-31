// Fast checks on the level data: does every room fit the engine's limits and its own walls?
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (name) => readFileSync(new URL(`../src/js/${name}.js`, import.meta.url), 'utf8');
const { LEVELS, NB, NO, NG, N, FL, YS } = new Function(
  `${read('02-config')}\n${read('06-levels')}\nreturn { LEVELS, NB, NO, NG, N, FL, YS };`,
)();

for (const [index, level] of LEVELS.entries()) {
  test(`level ${index + 1}, ${level.n}`, () => {
    const gates = level.g ?? [];
    const solids = level.o ?? [];
    assert.ok(level.n && level.t && level.h, 'needs a name, a line of text and a hint');
    assert.ok(level.b.length + gates.length <= NB, `at most ${NB} boxes, gates included`);
    assert.ok(solids.length <= NO, `at most ${NO} solids`);
    assert.ok(gates.length <= NG, `at most ${NG} gates`);

    for (const [x0, x1, y0, y1, z0, z1] of level.b) {
      assert.ok(x0 < x1 && y0 < y1 && z0 < z1, 'box corners must be in order');
      assert.ok(
        Math.min(x0, z0) >= 0 && Math.max(x1, z1) <= N && y0 >= 0 && FL + y1 < YS,
        'box must be in the cistern',
      );
    }

    const inBox = ([x, y, z]) =>
      level.b.some(([x0, x1, y0, y1, z0, z1]) => x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1);
    assert.ok(!inBox(level.me), 'the swimmer starts inside stone');

    const falling = solids.some((solid) => solid.k === 2);
    assert.ok(falling !== Boolean(level.pearl), 'needs exactly one pearl: `pearl`, or a solid of kind 2');
    if (level.pearl) assert.ok(!inBox(level.pearl), 'the pearl is inside stone');
    if (gates.some((gate) => gate.k === 'plate'))
      assert.ok(
        level.b.some((box) => box[6] === 2),
        'gate has no plate',
      );
    if (gates.some((gate) => gate.k === 'bell'))
      assert.ok(
        solids.some((solid) => solid.k === 3),
        'gate has no bell',
      );
  });
}
