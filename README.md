# Unsink

A first-person underwater puzzle game about reversing time. Each flooded room hides a glowing pearl, and there is one rule:

**Time runs backwards for the world, but never for you, or for whatever is in your hands.**

Reverse time and fallen slabs lift, shut gates reopen and sunken weights rise, while you keep swimming.

![Swimming towards the pearl in a lit vault](docs/images/vault.png)

The water is a live quantum superfluid, solved on the GPU in a 96 × 96 × 96 grid. Solids push it, its pressure pushes them back, and your strokes stir it. Reversing time isn't a replay of the water: the same equations run backwards.

## Play

Play it at **[unsink.joelgtaylor.workers.dev](https://unsink.joelgtaylor.workers.dev/)**, or open `dist/index.html` in a browser with WebGL 2. The whole game is that one file.

It is built for phones, held sideways. To play your working copy on a phone on the same Wi-Fi:

```sh
npm start
```

That needs only Node 20 or newer. It prints an address to open on the phone, and rebuilds each time you reload.

|                         | Touch                | Keyboard and mouse    |
| ----------------------- | -------------------- | --------------------- |
| Swim                    | Left thumb           | W A S D or arrow keys |
| Look                    | Right thumb          | Drag                  |
| Reverse or play forward | **Reverse time**     | R                     |
| Pick up, let go         | **Grab**, **Let go** | E                     |
| Blow a vortex ring      | **Blow ring**        | F                     |
| Levels and settings     | **Menu**             | Esc                   |

**Sharpness** in the menu is `full` (native resolution) or `auto` (lowers resolution to hold 60 fps). The frame rate and resolution show at the bottom left.

## Develop

```sh
npm install          # Prettier and Playwright, for formatting and tests only
npm run build        # src/ -> dist/index.html
npm test             # build is current, code is formatted, level data is valid (about a second)
npm run format

npx playwright install chromium
npm run test:play          # a bot plays every level; slow, because the GPU is emulated
npm run test:play -- 5     # just level 5
```

`dist/index.html` is committed so the game can be played straight from a checkout. Run `npm run build` before you commit.

Every push to `main` is built and deployed by Cloudflare, using `wrangler.jsonc`. A build that fails the level checks is not deployed.

| Path              | What's there                                                          |
| ----------------- | --------------------------------------------------------------------- |
| `src/page.html`   | Markup, and where the styles and scripts go in                        |
| `src/style/`      | CSS                                                                   |
| `src/js/`         | The game, joined in file-name order into one shared scope             |
| `tools/build.mjs` | Build and development server, no dependencies                         |
| `tests/`          | Level checks and the bot                                              |
| `docs/`           | [How it works](docs/how-it-works.md), [Making levels](docs/levels.md) |

## Status

Seven levels, playable from start to finish. Known gaps:

- Frame rate has not been measured on a phone.
- Difficulty has only been tested by a bot with perfect aim. Levels 5 and 7 have the tightest timing.
- If the frame rate falls below about 24 fps, the world runs in slow motion.
