# How it works

## The water

Each cell of a 96³ grid holds one complex number ψ. Its squared size is the density of the water there, and the slope of its angle is the speed of the flow. It obeys the Gross-Pitaevskii equation, which describes real superfluids:

```
i ∂ψ/∂t = -½∇²ψ + (V + g|ψ|² - μ)ψ
```

`V` is a landscape of hills. Walls, gates, solids, your body and your hands are all hills, so the water flows round them. The orange threads are quantised vortices: a superfluid can only spin around thin threads like these.

The grid is stored as 96 slices tiled across a 2D float texture, because WebGL 2 has no compute shaders. It repeats sideways, but the cistern walls hide that.

One step (`STEP` in `03-shaders-fluid.js`) has three parts, with ψ = R + iI and K = -½∇²:

1. `R += dt · K(I)`
2. `I -= dt · K(R)`
3. turn ψ by the angle `-dt · (V + g|ψ|² - μ)`

There are 240 steps per second at normal speed.

## Reversing time

Each part of a step changes something using only values it leaves alone, so each can be undone exactly. Running the three inverses in the opposite order undoes the step, apart from floating-point rounding.

`V` has to be the same on the way back, so `forward()` in `08-fluid.js` records where every solid, gate, hand and body part was in each frame. `backward()` uses those records twice: to rebuild `V`, and to put the solids, gates, bell and clock back.

**You are never restored.** Neither is anything you have held. Each solid has a `floor`, the length of history when you last held it, and records older than that no longer apply to it. That one line is the whole puzzle mechanic.

Two things are not undone exactly:

- **Idle time.** After 1.5 seconds with nothing moving, recording stops, so a rewind skips straight past the wait. The world clock keeps counting, and jumps back when the rewind starts.
- **Cooling.** If the water gets too turbulent, `world()` adds a little friction. Friction can't be reversed, so the rewind skips it. The water may then differ slightly from the first time round, but solids and gates still follow their records.

A rewind speeds up as it goes on, and slows down whenever a gate is moving, so the player can aim for the moment it opens.

## Solids

The force on a solid is the sum of `|ψ|² ∇V` over the cells near it, worked out on the GPU (`FORCE`) and read back a frame or two later without stalling. Gravity, friction and collisions are ordinary code in `07-world.js`.

Falling solids that a puzzle depends on have a `track`: a spring keeps them over their starting column, and they are treated as heavier, so the water can't knock them off course. Picking one up removes the track.

The bell reads vortex strength near it from the same pass. Each ring you blow can strike it once.

## The picture

`DRAW` in `04-shaders-picture.js` does everything in one pass per pixel: exact ray-box tests for walls and gates, sphere tracing for solids and hands (`hands()` is the glove's shape, `seam()` its stitching), then a march through the water for vortex threads, light shafts and haze. `src/js/09-view.js` works out the hand poses, runs the pass, and adds bloom and tone mapping.

## Debugging

Add these to the address:

| Setting  | Effect                                                             |
| -------- | ------------------------------------------------------------------ |
| `?l=3`   | Start on a level, counting from 0                                  |
| `?q=0.5` | Fix the sharpness, from 0 to 1                                     |
| `?dbg`   | Skip the menu, and expose the game's state as `D` in the console   |
| `?hold`  | Stop the world clock. The bot uses this and steps with `D.frame()` |
