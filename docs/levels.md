# Making levels

Levels are plain data in `src/js/06-levels.js`. Distances are in grid cells: the room is 96 × 96, x and z run from 0 to 96, and heights count up from the sand to the surface at 78.

```js
{
  n: 'The slab',                        // name
  t: 'The pearl is in the vault. …',    // shown from the start
  h: 'Get close to the slab, then …',   // replaces the text after 75 seconds
  b: vault(),                           // boxes
  room: ROOM(34),                       // the space that gets indoor lighting
  pearl: [48, 10, 70],                  // where the pearl floats: x, height, z
  me: [48, 26, 7],                      // where you start
  yaw: 0,                               // which way you face: 0 is +z, positive turns towards +x
  g: [{ k: 'slab', z: 49, at: 0.1 }],   // gates
  o: [],                                // solids
}
```

**Boxes** are `[x0, x1, y0, y1, z0, z1, type]`. Types: `0` stone, `2` pressure plate, `3` stone that keeps the player at a distance, for wells and shafts that are too narrow to enter. The helpers build common pieces:

- `vault(depth, inner)` has a doorway at z 47 to 51, and a second one starting at z = `inner` if given. `flipZ()` turns it round.
- `shaft(x, z, radius, height, type)`
- `plate(x, z)`
- `belfry`, the corner room, with `BELL` in it

**Gates** fill the vault doorways, which are always centred on x = 48. `z` is the middle of the doorway.

| `k`       | Behaviour                                                     |
| --------- | ------------------------------------------------------------- |
| `'slab'`  | Starts open and falls at `at` seconds. A solid can prop it up |
| `'plate'` | Open while every plate in the room has a ball or cube on it   |
| `'bell'`  | Opens for 0.85 seconds when a vortex ring strikes the bell    |

**Solids** are `{ k, p: [x, z], y, at, vy }`. Kinds: `0` ball, `1` cube, `2` pearl that wins the level when grabbed, `3` bell. With `at`, the solid drops in at that many seconds. Without it, it is there from the start at height `y`.

The limits are 24 boxes including gates, 4 solids and 2 gates. `npm test` checks them, along with things like a pearl buried in a wall.

## Before you call it done

Swimming is fast, about 23 cells a second, and most first drafts can be won by sprinting. Add the level to `tests/play.mjs` with:

- `solve`, the route you intend. It must win with the expected number of reversals.
- `cheat`, the obvious shortcut. It must lose.

Levels 1, 2 and 5 were all redesigned because the bot found a way round the puzzle.
