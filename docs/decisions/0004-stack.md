# 0004: Stack

- Date: 29 December 2026
- Status: Decided
- Decided by: Chris

## Context

The game runs entirely in the browser and is hosted as a static website, with mobile as a priority (see [0003](0003-table-and-session.md)). The code should be bulletproof, and the download should be as small as possible.

## Decided

- **TypeScript**, so the types give confidence in the code.
- **Test-driven development** for both the game engine and the UI layer. Tests are written first.
- **Smallest practical download.** Every dependency and asset sent to the player has to justify its size.
- **Preact** for the UI. It works like React but is only a few KB. We'll review this as we build.
- **No fixed size limit yet.** Each build reports the compressed download size, and we'll set a limit once there is a working version to measure.

### Code

- TypeScript in strict mode, with type errors failing the build.
- The game engine (rules and bots) is plain TypeScript with no dependencies and no knowledge of the UI.
- Randomness is passed into the engine, so shuffles and bot choices are repeatable in tests.
- Vite to build the static files.
- Plain CSS, with no CSS framework and system fonts only.

### Tests

- Vitest for the engine, including full bot-only games that check the rules always hold.
- Testing Library for UI components, testing what the player sees and does.
- Playwright for a few complete games in a real browser, at phone and desktop sizes. It also compares screenshots, to catch accidental changes to the look.
- None of these are included in the download.

### Keeping it small

- Cards are drawn with HTML and CSS, using four small SVG suit shapes that are reused, instead of 52 separate images.
- The illustrated Jacks, Queens and Kings (see [0005](0005-visual-design.md)) are separate files, only requested on larger screens. Phones never download them.
- Shadows, gradients and card edges are CSS. The felt is one small repeating texture, not a full-size photo.

## Options considered

- **React:** the most examples and help available, but its runtime is many times the size of Preact's.
- **Svelte:** also small, with good built-in animation, but its component files need their own type checker and tooling alongside TypeScript's.
- **No framework:** the smallest download, but we would write and test our own code for keeping the screen in step with the game.
