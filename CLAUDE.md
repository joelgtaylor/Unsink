# Unsink

First-person underwater puzzle game: reversing time affects the world, but not the player or anything they have held. One self-contained WebGL 2 page, tuned for phones.

- Read `docs/how-it-works.md` before changing the fluid, history or rewind code, and `docs/levels.md` before changing levels.
- Edit `src/`, never `dist/`. Then run `npm run format`, `npm run build` and `npm test`, and commit `dist/index.html` with the change.
- Files in `src/js/` share one scope and are joined in file-name order. They are not modules, so top-level names must be unique across all of them.
- No runtime dependencies. The page loads nothing but a web font.
- Rewind must stay exact. Anything that changes ψ in `forward()` needs its inverse, in the opposite order, in `backward()`. Any new world state must be saved in `pack()` and restored in `unpack()`.
- After changing movement, collisions, solids, gates or levels, run `npm run test:play` for the affected levels. It is slow (minutes per level). A new level needs a `solve` and, where there is an obvious shortcut, a `cheat`.
- Pushing to `main` deploys to https://unsink.joelgtaylor.workers.dev/ within a few minutes. Put experiments on a branch.
