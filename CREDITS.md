# Credits

**Designed and built by a team of AI agents orchestrated by Claude**, directed by the repository owner.

Every part of the game in this repository (code, pixel art, music, sound effects, maps, characters, dialogue and
documentation) was created for this project. Art, music and sound are generated from code at build time or in the
browser; there are no third-party assets. All places and people are invented. The trailer was filmed from the
running game by the tools in `tools/trailer/`, with an original score built on the game's main theme.

Licence: [MIT](LICENSE), covering the code and everything generated from it.

## In-game thanks
Mirrored from *Settings → About* on the title screen:

> **With thanks to**
> The Kettlewick Tea Guild, for the first flush.
> Posy, who knows everything nobody wrote down.
> The stone toad by the farmhouse door, for keeping a secret.
> Every keeper who ever climbed to Cloudgate at dusk.
> The Wardens, who are not angry. Only waiting.
> And you, for leaving the ninth furrow.

## Third-party software

The shipped game has **no runtime dependencies**: nothing from `node_modules` is part of what a player's browser runs.
The optional co-op relay server (`server/`) uses one runtime package. Everything else is development tooling.
Licences below are read from each package's own `package.json` in `node_modules` (versions as installed).

| Package | Version | Licence | Used for | Shipped? |
|---|---|---|---|---|
| [ws](https://github.com/websockets/ws) | 8.23.2 | MIT | WebSocket server for the co-op relay | server only (`npm run host`, dev server) |
| [vite](https://vite.dev) | 8.4.2 | MIT | dev server and production bundler | no (tooling) |
| [vite-node](https://github.com/antfu-collective/vite-node) | 6.0.0 | MIT | runs the Node tools with Vite's module graph | no |
| [vitest](https://vitest.dev) | 5.1.2 | MIT | unit and integration tests | no |
| [typescript](https://www.typescriptlang.org/) | 7.0.2 | Apache-2.0 | type checking | no |
| [tsx](https://tsx.hirok.io) | 4.23.15 | MIT | runs TypeScript tools and `npm run host` | no |
| [playwright-core](https://playwright.dev) | 1.65.2 | Apache-2.0 | drives the installed Edge/Chrome for screenshots and smoke tests | no |
| [@types/node](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/node) | 26.6.11 | MIT | Node type definitions | no |
| [@types/ws](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/ws) | 8.18.2 | MIT | `ws` type definitions | no |

These packages bring their own dependencies (see `package-lock.json`); none of them is bundled into the game.

Browsers: the game uses only standard web platform APIs (WebGL2, WebAudio, IndexedDB, localStorage, WebSocket,
DecompressionStream, Web Workers).
